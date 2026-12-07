// The Lambda entry point. The AWS SDK it imports is the one the Node.js runtime provides.

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { SESv2Client } from '@aws-sdk/client-sesv2';

import { createApp } from './app.mjs';
import { createContacts, createMailer, createStore } from './aws.mjs';
import { loadConfig } from './config.mjs';
import { createLogger } from './log.mjs';

const config = loadConfig(process.env);
const ses = new SESv2Client({});

export const handler = createApp({
  config,
  store: createStore(new DynamoDBClient({}), config.table),
  contacts: createContacts(ses, config),
  mailer: createMailer(ses, config),
  log: createLogger(),
});
