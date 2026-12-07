// The three things the function does with AWS, each behind a small set of methods the rules
// in app.mjs call. The clients are passed in; a test passes one that records what it is asked.

import {
  ConditionalCheckFailedException,
  DeleteItemCommand,
  GetItemCommand,
  PutItemCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';
import {
  AlreadyExistsException,
  CreateContactCommand,
  DeleteContactCommand,
  GetContactCommand,
  NotFoundException,
  SendEmailCommand,
} from '@aws-sdk/client-sesv2';

import { DAY } from './config.mjs';

const is = (error, type) => error instanceof type || (error && error.name === type.name);

// The table holds two kinds of item, both forgotten by DynamoDB's own time to live:
//   t#<hash of token>  an address awaiting confirmation (kept up to seven days)
//   a#<keyed hash>     a mark that a message went to an address (kept two days; the rule is one day)
export function createStore(client, table) {
  const key = (pk) => ({ pk: { S: pk } });

  return {
    // True when this address may be sent a message now, and the mark is set; false when one went
    // to it within the window. One conditional write, so two posts at once send one message.
    async reserve(addressKey, pendingKey, at, windowSeconds) {
      try {
        await client.send(
          new PutItemCommand({
            TableName: table,
            Item: { ...key(addressKey), sent_at: { N: String(at) }, pending: { S: pendingKey }, ttl: { N: String(at + 2 * DAY) } },
            ConditionExpression: 'attribute_not_exists(pk) OR sent_at <= :cutoff',
            ExpressionAttributeValues: { ':cutoff': { N: String(at - windowSeconds) } },
          }),
        );
        return true;
      } catch (error) {
        if (is(error, ConditionalCheckFailedException)) return false;
        throw error;
      }
    },

    async release(addressKey) {
      await client.send(new DeleteItemCommand({ TableName: table, Key: key(addressKey) }));
    },

    async remove(itemKey) {
      await client.send(new DeleteItemCommand({ TableName: table, Key: key(itemKey) }));
    },

    async putPending(pendingKey, { email, lang, expires }) {
      await client.send(
        new PutItemCommand({
          TableName: table,
          Item: {
            ...key(pendingKey),
            email: { S: email },
            lang: { S: lang },
            expires: { N: String(expires) },
            ttl: { N: String(expires) },
          },
        }),
      );
    },

    async getPending(pendingKey) {
      const { Item } = await client.send(new GetItemCommand({ TableName: table, Key: key(pendingKey), ConsistentRead: true }));
      if (!Item || !Item.email) return null;
      return { email: Item.email.S, lang: Item.lang.S, expires: Number(Item.expires.N), used: Boolean(Item.used_at) };
    },

    async markUsed(pendingKey, at) {
      await client.send(
        new UpdateItemCommand({
          TableName: table,
          Key: key(pendingKey),
          UpdateExpression: 'SET used_at = :at',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeValues: { ':at': { N: String(at) } },
        }),
      ).catch((error) => {
        if (!is(error, ConditionalCheckFailedException)) throw error;
      });
    },

    // Withdraws the confirmation waiting for an address, if one is.
    async cancelPending(addressKey) {
      const { Item } = await client.send(new GetItemCommand({ TableName: table, Key: key(addressKey), ConsistentRead: true }));
      if (Item && Item.pending) {
        await client.send(new DeleteItemCommand({ TableName: table, Key: key(Item.pending.S) }));
      }
    },
  };
}

// The SES contact list: the one place an address is kept once confirmed.
export function createContacts(client, { contactList, topic }) {
  return {
    async has(email) {
      try {
        await client.send(new GetContactCommand({ ContactListName: contactList, EmailAddress: email }));
        return true;
      } catch (error) {
        if (is(error, NotFoundException)) return false;
        throw error;
      }
    },

    async add(email) {
      try {
        await client.send(
          new CreateContactCommand({
            ContactListName: contactList,
            EmailAddress: email,
            UnsubscribeAll: false,
            TopicPreferences: [{ TopicName: topic, SubscriptionStatus: 'OPT_IN' }],
          }),
        );
      } catch (error) {
        if (!is(error, AlreadyExistsException)) throw error;
      }
    },

    async remove(email) {
      try {
        await client.send(new DeleteContactCommand({ ContactListName: contactList, EmailAddress: email }));
      } catch (error) {
        if (!is(error, NotFoundException)) throw error;
      }
    },
  };
}

// Sends through a configuration set, whose suppression settings keep an address that bounced or
// complained from being written to again.
export function createMailer(client, { fromAddress, configurationSet }) {
  return {
    async send({ to, subject, text, headers }) {
      await client.send(
        new SendEmailCommand({
          FromEmailAddress: fromAddress,
          Destination: { ToAddresses: [to] },
          ConfigurationSetName: configurationSet,
          Content: {
            Simple: {
              Subject: { Data: subject, Charset: 'UTF-8' },
              Body: { Text: { Data: text, Charset: 'UTF-8' } },
              Headers: headers,
            },
          },
        }),
      );
    },
  };
}
