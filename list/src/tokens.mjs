// Tokens and keys. Everything here is derived from one secret that lives only in the function's
// environment, so a link cannot be made or changed by anyone who does not hold it.

import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes as nodeRandomBytes } from 'node:crypto';

function derive(secret, label) {
  return createHmac('sha256', secret).update(label).digest();
}

// A confirmation token: 32 random bytes, never stored as it is. The table holds only its hash.
export function newConfirmToken(randomBytes = nodeRandomBytes) {
  return randomBytes(32).toString('base64url');
}

export const CONFIRM_TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

export function confirmKey(token) {
  return `t#${createHash('sha256').update(token).digest('hex')}`;
}

// The key of the marker that says "this address was sent a message". Keyed, so the table
// holds no address and a stolen table cannot be tested against a list of guesses.
export function addressKey(secret, email) {
  return `a#${createHmac('sha256', derive(secret, 'address-key')).update(email).digest('hex')}`;
}

// A short, one-way stand-in for an address, for logs.
export function logId(secret, email) {
  return addressKey(secret, email).slice(2, 10);
}

// The leave link is the same in every message and must work for as long as the address is on
// the list, so it holds the address itself, sealed: unreadable and unchangeable without the secret.
const LEAVE_AAD = Buffer.from('list-leave-v1');
const LEAVE_SHAPE = /^[A-Za-z0-9_-]{40,700}$/;

export function sealLeave(secret, { email, lang }, randomBytes = nodeRandomBytes) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', derive(secret, 'leave-seal'), iv);
  cipher.setAAD(LEAVE_AAD);
  const body = Buffer.concat([cipher.update(`${lang}|${email}`, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

// Returns { email, lang }, or null for anything that was not made by sealLeave with this secret.
export function openLeave(secret, token) {
  if (typeof token !== 'string' || !LEAVE_SHAPE.test(token)) return null;
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 12 + 16 + 3) return null;
    const decipher = createDecipheriv('aes-256-gcm', derive(secret, 'leave-seal'), raw.subarray(0, 12));
    decipher.setAAD(LEAVE_AAD);
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    const bar = text.indexOf('|');
    if (bar < 0) return null;
    return { lang: text.slice(0, bar), email: text.slice(bar + 1) };
  } catch {
    return null;
  }
}
