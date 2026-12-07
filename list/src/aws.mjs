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

// The table holds three kinds of item, all forgotten by DynamoDB's own time to live:
//   t#<hash of token>  an address awaiting confirmation (kept up to seven days)
//   a#<keyed hash>     a mark that messages went to an address: when the last went, and which
//                      confirmations are waiting. It is deleted when the address leaves.
//   c#<day>            how many confirmation messages the list sent that day
// "ttl" is a reserved word in DynamoDB's expressions, so it is always written as #ttl.
export function createStore(client, table) {
  const key = (pk) => ({ pk: { S: pk } });
  const swallow = (type) => (error) => {
    if (!is(error, type)) throw error;
  };

  return {
    // True when this address may be sent a message now, and the mark is set; false when one went
    // to it within the window. One conditional write, so two posts at once send one message.
    async reserve(addressKey, pendingKey, at, windowSeconds, keepSeconds) {
      try {
        await client.send(
          new UpdateItemCommand({
            TableName: table,
            Key: key(addressKey),
            UpdateExpression: 'SET sent_at = :at, #ttl = :ttl ADD pendings :pending',
            ConditionExpression: 'attribute_not_exists(sent_at) OR sent_at <= :cutoff',
            ExpressionAttributeNames: { '#ttl': 'ttl' },
            ExpressionAttributeValues: {
              ':at': { N: String(at) },
              ':ttl': { N: String(at + keepSeconds) },
              ':pending': { SS: [pendingKey] },
              ':cutoff': { N: String(at - windowSeconds) },
            },
          }),
        );
        return true;
      } catch (error) {
        if (is(error, ConditionalCheckFailedException)) return false;
        throw error;
      }
    },

    // Undoes reserve, for a message that was not sent. Other confirmations of the address stay.
    async release(addressKey, pendingKey) {
      await client
        .send(
          new UpdateItemCommand({
            TableName: table,
            Key: key(addressKey),
            UpdateExpression: 'REMOVE sent_at DELETE pendings :pending',
            ConditionExpression: 'attribute_exists(pk)',
            ExpressionAttributeValues: { ':pending': { SS: [pendingKey] } },
          }),
        )
        .catch(swallow(ConditionalCheckFailedException));
    },

    async remove(itemKey) {
      await client.send(new DeleteItemCommand({ TableName: table, Key: key(itemKey) }));
    },

    // The list's count of messages for a day. True while the day is below the cap, and counted.
    async takeSlot(day, cap, at) {
      try {
        await client.send(
          new UpdateItemCommand({
            TableName: table,
            Key: key(`c#${day}`),
            UpdateExpression: 'SET #ttl = :ttl ADD slots :one',
            ConditionExpression: 'attribute_not_exists(slots) OR slots < :cap',
            ExpressionAttributeNames: { '#ttl': 'ttl' },
            ExpressionAttributeValues: { ':ttl': { N: String(at + 2 * DAY) }, ':one': { N: '1' }, ':cap': { N: String(cap) } },
          }),
        );
        return true;
      } catch (error) {
        if (is(error, ConditionalCheckFailedException)) return false;
        throw error;
      }
    },

    async giveBackSlot(day) {
      await client
        .send(
          new UpdateItemCommand({
            TableName: table,
            Key: key(`c#${day}`),
            UpdateExpression: 'ADD slots :minus',
            ConditionExpression: 'attribute_exists(pk)',
            ExpressionAttributeValues: { ':minus': { N: '-1' } },
          }),
        )
        .catch(swallow(ConditionalCheckFailedException));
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

    // Withdraws every confirmation waiting for an address, and the mark itself: nothing is left.
    async withdraw(addressKey) {
      const { Item } = await client.send(new GetItemCommand({ TableName: table, Key: key(addressKey), ConsistentRead: true }));
      if (!Item) return;
      for (const pendingKey of (Item.pendings && Item.pendings.SS) || []) {
        await client.send(new DeleteItemCommand({ TableName: table, Key: key(pendingKey) }));
      }
      await client.send(new DeleteItemCommand({ TableName: table, Key: key(addressKey) }));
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
