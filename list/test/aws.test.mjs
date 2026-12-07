// The adapters, against a client that records what it is asked and answers as AWS does.
// The commands are the SDK's own, so a name that is not an SDK command fails to import.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { AlreadyExistsException, NotFoundException } from '@aws-sdk/client-sesv2';

import { createContacts, createMailer, createStore } from '../src/aws.mjs';

function fakeClient(answer = () => ({})) {
  const asked = [];
  return {
    asked,
    async send(command) {
      asked.push({ name: command.constructor.name, input: command.input });
      return answer(command);
    },
  };
}

const refusal = (Type) => new Type({ message: 'refused', $metadata: {} });

describe('AC-6 · a message is sent through the configuration set that suppresses bounces and complaints', () => {
  it('names the configuration set, the sender, and the list-leave headers in the send', async () => {
    const client = fakeClient();
    const mailer = createMailer(client, { fromAddress: 'List <list@example.org>', configurationSet: 'test-config-set' });
    await mailer.send({
      to: 'reader@example.com',
      subject: 'Hello',
      text: 'Body',
      headers: [{ Name: 'List-Unsubscribe', Value: '<https://list.example.org/leave?t=x>' }],
    });

    assert.equal(client.asked.length, 1);
    const { name, input } = client.asked[0];
    assert.equal(name, 'SendEmailCommand');
    assert.equal(input.ConfigurationSetName, 'test-config-set');
    assert.equal(input.FromEmailAddress, 'List <list@example.org>');
    assert.deepEqual(input.Destination.ToAddresses, ['reader@example.com']);
    assert.equal(input.Content.Simple.Headers[0].Name, 'List-Unsubscribe');
    assert.equal(input.ListManagementOptions, undefined, 'a confirmation goes to someone not yet on the list');
  });
});

describe('the contact list', () => {
  const options = { contactList: 'test-list', topic: 'news' };

  it('adds an address opted in to the topic, and treats one already there as added', async () => {
    const client = fakeClient();
    await createContacts(client, options).add('reader@example.com');
    assert.deepEqual(client.asked[0], {
      name: 'CreateContactCommand',
      input: {
        ContactListName: 'test-list',
        EmailAddress: 'reader@example.com',
        UnsubscribeAll: false,
        TopicPreferences: [{ TopicName: 'news', SubscriptionStatus: 'OPT_IN' }],
      },
    });

    const there = fakeClient(() => {
      throw refusal(AlreadyExistsException);
    });
    await createContacts(there, options).add('reader@example.com');
  });

  it('knows an address is on the list, or is not, and passes on any other failure', async () => {
    assert.equal(await createContacts(fakeClient(), options).has('reader@example.com'), true);

    const missing = fakeClient(() => {
      throw refusal(NotFoundException);
    });
    assert.equal(await createContacts(missing, options).has('reader@example.com'), false);

    const broken = fakeClient(() => {
      throw Object.assign(new Error('throttled'), { name: 'TooManyRequestsException' });
    });
    await assert.rejects(createContacts(broken, options).has('reader@example.com'), /throttled/);
  });

  it('removes an address by deleting the contact, and does not mind one that is not there', async () => {
    const client = fakeClient();
    await createContacts(client, options).remove('reader@example.com');
    assert.deepEqual(client.asked[0], {
      name: 'DeleteContactCommand',
      input: { ContactListName: 'test-list', EmailAddress: 'reader@example.com' },
    });

    const missing = fakeClient(() => {
      throw refusal(NotFoundException);
    });
    await createContacts(missing, options).remove('reader@example.com');
  });
});

describe('the table', () => {
  it('marks an address with one conditional write that holds for a day, and says no when the condition fails', async () => {
    const client = fakeClient();
    const store = createStore(client, 'test-table');
    assert.equal(await store.reserve('a#k', 't#p', 1000, 86400, 604800), true);

    const { name, input } = client.asked[0];
    assert.equal(name, 'UpdateItemCommand');
    assert.equal(input.TableName, 'test-table');
    assert.equal(input.UpdateExpression, 'SET sent_at = :at, #ttl = :ttl ADD pendings :pending');
    assert.equal(input.ConditionExpression, 'attribute_not_exists(sent_at) OR sent_at <= :cutoff');
    assert.deepEqual(input.ExpressionAttributeNames, { '#ttl': 'ttl' });
    assert.deepEqual(input.ExpressionAttributeValues[':cutoff'], { N: String(1000 - 86400) });
    assert.deepEqual(input.ExpressionAttributeValues[':ttl'], { N: String(1000 + 604800) });
    assert.deepEqual(input.ExpressionAttributeValues[':pending'], { SS: ['t#p'] });
    assert.ok(!JSON.stringify(input).includes('@'), 'the mark holds no address');

    const held = fakeClient(() => {
      throw refusal(ConditionalCheckFailedException);
    });
    assert.equal(await createStore(held, 'test-table').reserve('a#k', 't#p', 1000, 86400, 604800), false);
  });

  it('gives a mark back by taking out only the one confirmation, and does not make an item of its own', async () => {
    const client = fakeClient();
    await createStore(client, 'test-table').release('a#k', 't#p');
    const { name, input } = client.asked[0];
    assert.equal(name, 'UpdateItemCommand');
    assert.equal(input.UpdateExpression, 'REMOVE sent_at DELETE pendings :pending');
    assert.equal(input.ConditionExpression, 'attribute_exists(pk)');

    const gone = fakeClient(() => {
      throw refusal(ConditionalCheckFailedException);
    });
    await createStore(gone, 'test-table').release('a#k', 't#p');
  });

  it('counts the day’s messages with a conditional add, and says no at the cap', async () => {
    const client = fakeClient();
    assert.equal(await createStore(client, 'test-table').takeSlot('2026-12-07', 200, 1000), true);
    const { input } = client.asked[0];
    assert.equal(input.Key.pk.S, 'c#2026-12-07');
    assert.equal(input.UpdateExpression, 'SET #ttl = :ttl ADD slots :one');
    assert.equal(input.ConditionExpression, 'attribute_not_exists(slots) OR slots < :cap');
    assert.deepEqual(input.ExpressionAttributeValues[':cap'], { N: '200' });

    const full = fakeClient(() => {
      throw refusal(ConditionalCheckFailedException);
    });
    assert.equal(await createStore(full, 'test-table').takeSlot('2026-12-07', 200, 1000), false);

    const back = fakeClient();
    await createStore(back, 'test-table').giveBackSlot('2026-12-07');
    assert.deepEqual(back.asked[0].input.ExpressionAttributeValues, { ':minus': { N: '-1' } });
  });

  it('keeps a pending address with a time to live of its expiry, and reads it back', async () => {
    const client = fakeClient(() => ({ Item: { pk: { S: 't#p' }, email: { S: 'reader@example.com' }, lang: { S: 'nl' }, expires: { N: '2000' } } }));
    const store = createStore(client, 'test-table');
    await store.putPending('t#p', { email: 'reader@example.com', lang: 'nl', expires: 2000 });
    assert.equal(client.asked[0].input.Item.ttl.N, '2000');

    assert.deepEqual(await store.getPending('t#p'), { email: 'reader@example.com', lang: 'nl', expires: 2000, used: false });
    assert.equal(client.asked[1].input.ConsistentRead, true);
    assert.equal(await createStore(fakeClient(() => ({})), 'test-table').getPending('t#p'), null);
  });

  it('marks a pending address used only if it is still there', async () => {
    const client = fakeClient();
    await createStore(client, 'test-table').markUsed('t#p', 1500);
    assert.equal(client.asked[0].name, 'UpdateItemCommand');
    assert.equal(client.asked[0].input.ConditionExpression, 'attribute_exists(pk)');
  });

  it('withdraws every pending address the mark names, then the mark itself', async () => {
    const client = fakeClient((command) =>
      command.constructor.name === 'GetItemCommand' ? { Item: { pk: { S: 'a#k' }, pendings: { SS: ['t#p1', 't#p2', 't#p3'] } } } : {},
    );
    await createStore(client, 'test-table').withdraw('a#k');
    assert.deepEqual(
      client.asked.map(({ name, input }) => [name, input.Key.pk.S]),
      [['GetItemCommand', 'a#k'], ['DeleteItemCommand', 't#p1'], ['DeleteItemCommand', 't#p2'], ['DeleteItemCommand', 't#p3'], ['DeleteItemCommand', 'a#k']],
    );
  });

  it('does nothing for an address it holds no mark of', async () => {
    const client = fakeClient(() => ({}));
    await createStore(client, 'test-table').withdraw('a#k');
    assert.equal(client.asked.length, 1);
  });
});
