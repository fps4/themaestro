// The function with SES and the table stood in for: what they are asked is kept for a test to read.

import { randomBytes } from 'node:crypto';

import { createApp } from '../src/app.mjs';
import { loadConfig } from '../src/config.mjs';
import { createLogger } from '../src/log.mjs';
import { addressKey } from '../src/tokens.mjs';

export const SECRET = 'a-test-secret-of-at-least-thirty-two-characters';

export const ENV = {
  API_BASE_URL: 'https://list.example.org',
  SITE_BASE_URL: 'https://example.org',
  CONTACT_LIST: 'test-list',
  TOPIC: 'news',
  TABLE: 'test-table',
  FROM_ADDRESS: 'The Maestro <list@example.org>',
  CONFIGURATION_SET: 'test-config-set',
  TOKEN_SECRET: SECRET,
};

export const EMAIL = 'reader.one@example.com';

// The table, as the function sees it: items by key, with the same conditional write.
export function fakeStore() {
  const items = new Map();
  const calls = [];
  return {
    items,
    calls,
    async reserve(addressKey, pendingKey, at, windowSeconds) {
      calls.push('reserve');
      const found = items.get(addressKey);
      if (found && found.sent_at > at - windowSeconds) return false;
      items.set(addressKey, { sent_at: at, pending: pendingKey });
      return true;
    },
    async release(key) {
      items.delete(key);
    },
    async remove(key) {
      items.delete(key);
    },
    async putPending(key, item) {
      items.set(key, { ...item, ttl: item.expires });
    },
    async getPending(key) {
      const found = items.get(key);
      return found && found.email ? { email: found.email, lang: found.lang, expires: found.expires, used: Boolean(found.used_at) } : null;
    },
    async markUsed(key, at) {
      const found = items.get(key);
      if (found) found.used_at = at;
    },
    async cancelPending(addressKey) {
      const found = items.get(addressKey);
      if (found && found.pending) items.delete(found.pending);
    },
  };
}

// The SES contact list.
export function fakeContacts() {
  const list = new Set();
  const calls = [];
  return {
    list,
    calls,
    async has(email) {
      return list.has(email);
    },
    async add(email) {
      calls.push(['add', email]);
      list.add(email);
    },
    async remove(email) {
      calls.push(['remove', email]);
      list.delete(email);
    },
  };
}

// SES sending. Set `failWith` to make it refuse.
export function fakeMailer() {
  const sent = [];
  return {
    sent,
    failWith: null,
    async send(message) {
      if (this.failWith) throw this.failWith;
      sent.push(message);
    },
  };
}

export function setup({ start = 1_800_000_000, env = {} } = {}) {
  const clock = { now: start };
  const store = fakeStore();
  const contacts = fakeContacts();
  const mailer = fakeMailer();
  const lines = [];
  const config = loadConfig({ ...ENV, ...env });
  const handler = createApp({
    config,
    store,
    contacts,
    mailer,
    log: createLogger((line) => lines.push(line)),
    now: () => clock.now,
    randomBytes,
  });
  return { clock, store, contacts, mailer, lines, config, handler, key: (email) => addressKey(SECRET, email) };
}

export function post(path, fields) {
  return {
    requestContext: { http: { method: 'POST' } },
    rawPath: path,
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
    isBase64Encoded: false,
  };
}

export function get(path, query = {}) {
  return { requestContext: { http: { method: 'GET' } }, rawPath: path, queryStringParameters: query };
}

// The query value of a link found in a message the list sent.
export function linkIn(message, name) {
  const match = message.text.match(new RegExp(`https://list\\.example\\.org/${name}\\?t=([A-Za-z0-9_-]+)`));
  return match ? match[1] : null;
}

export const SITE = 'https://example.org';
