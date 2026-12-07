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

// The table, as the function sees it: items by key, with the same conditional writes.
export function fakeStore() {
  const items = new Map();
  const calls = [];
  const slots = new Map();
  return {
    items,
    calls,
    slots,
    async reserve(addressKey, pendingKey, at, windowSeconds, keepSeconds) {
      calls.push('reserve');
      const found = items.get(addressKey);
      if (found && found.sent_at !== undefined && found.sent_at > at - windowSeconds) return false;
      const pendings = new Set(found ? found.pendings : []);
      pendings.add(pendingKey);
      items.set(addressKey, { sent_at: at, pendings, ttl: at + keepSeconds });
      return true;
    },
    async release(addressKey, pendingKey) {
      const found = items.get(addressKey);
      if (!found) return;
      delete found.sent_at;
      found.pendings.delete(pendingKey);
    },
    async remove(key) {
      items.delete(key);
    },
    async takeSlot(day, cap) {
      const used = slots.get(day) || 0;
      if (used >= cap) return false;
      slots.set(day, used + 1);
      return true;
    },
    async giveBackSlot(day) {
      slots.set(day, Math.max(0, (slots.get(day) || 0) - 1));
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
    async withdraw(addressKey) {
      const found = items.get(addressKey);
      if (!found) return;
      for (const pendingKey of found.pendings) items.delete(pendingKey);
      items.delete(addressKey);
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
      if (this.delay) await this.delay(50);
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
      if (this.delay) await this.delay(400);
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
  const levels = [];
  // A second clock for how long things take: the fakes advance it, and sleeping advances it too.
  const time = { ms: 0, slept: [] };
  const delay = async (ms) => {
    time.ms += ms;
  };
  contacts.delay = delay;
  mailer.delay = delay;
  const config = loadConfig({ ...ENV, ...env });
  const handler = createApp({
    config,
    store,
    contacts,
    mailer,
    log: createLogger((line, level) => {
      lines.push(line);
      levels.push(level);
    }),
    now: () => clock.now,
    randomBytes,
    clock: () => time.ms,
    sleep: async (ms) => {
      time.slept.push(ms);
      time.ms += ms;
    },
  });
  return { clock, time, store, contacts, mailer, lines, levels, config, handler, key: (email) => addressKey(SECRET, email) };
}

export function post(path, fields, query) {
  return {
    requestContext: { http: { method: 'POST' } },
    rawPath: path,
    queryStringParameters: query,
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
