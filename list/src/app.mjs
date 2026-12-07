// The list: take an address, have it confirmed, remove it when asked.
// Everything outside the function (SES, the table, the clock, chance) is passed in, so each
// rule can be shown by a test with those stood in for.

import { normalizeAddress } from './address.mjs';
import { CONFIRM_SECONDS, RESEND_SECONDS } from './config.mjs';
import { describeError } from './log.mjs';
import { FAILURE_PAGE, confirmationMessage } from './mail.mjs';
import {
  CONFIRM_TOKEN_SHAPE,
  addressKey,
  confirmKey,
  logId,
  newConfirmToken,
  openLeave,
  sealLeave,
} from './tokens.mjs';

const DEFAULT_LANGUAGE = 'en';
const MAX_BODY = 4096;

// The hidden field of the form. A person never sees it; a robot fills it.
export const TRAP_FIELD = 'website';

export function createApp({ config, store, contacts, mailer, log, now = () => Math.floor(Date.now() / 1000), randomBytes }) {
  function pick(language) {
    return config.languages.includes(language) ? language : DEFAULT_LANGUAGE;
  }

  // The only way a redirect is made: the site's address and one of four paths, from the
  // configuration, with a prefix from the allow-list. Nothing in the request names a place.
  function redirect(page, language) {
    const lang = pick(language);
    const prefix = lang === DEFAULT_LANGUAGE ? '' : `/${lang}`;
    return {
      statusCode: 303,
      headers: { Location: `${config.siteBase}${prefix}${config.paths[page]}`, 'Cache-Control': 'no-store' },
      body: '',
    };
  }

  function plain(statusCode, text) {
    return { statusCode, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, body: text };
  }

  function failure() {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
      body: FAILURE_PAGE,
    };
  }

  function formOf(event) {
    if (typeof event.body !== 'string') return null;
    const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
    if (raw.length > MAX_BODY) return null;
    return new URLSearchParams(raw);
  }

  async function take(event) {
    const form = formOf(event);
    if (!form) return redirect('invalid');
    const language = form.get('lang');

    if (form.get(TRAP_FIELD)) {
      // A robot. The answer is the same as for a person, and nothing is kept.
      log('info', 'trap_filled');
      return redirect('sent', language);
    }

    const email = normalizeAddress(form.get('email'));
    if (!email) {
      log('info', 'not_an_address');
      return redirect('invalid', language);
    }

    const who = logId(config.secret, email);
    const key = addressKey(config.secret, email);

    if (await contacts.has(email)) {
      log('info', 'already_on_list', { who });
      return redirect('sent', language);
    }

    const token = newConfirmToken(randomBytes);
    const pendingKey = confirmKey(token);
    const at = now();

    if (!(await store.reserve(key, pendingKey, at, RESEND_SECONDS))) {
      log('info', 'confirmation_recently_sent', { who });
      return redirect('sent', language);
    }

    try {
      await store.putPending(pendingKey, { email, lang: pick(language), expires: at + CONFIRM_SECONDS });
      await mailer.send(
        confirmationMessage({
          config,
          email,
          confirmToken: token,
          leaveToken: sealLeave(config.secret, { email, lang: pick(language) }, randomBytes),
        }),
      );
    } catch (error) {
      // Give the address back its chance to try again, then let the caller report the failure.
      await Promise.allSettled([store.release(key), store.remove(pendingKey)]);
      throw error;
    }

    log('info', 'confirmation_sent', { who });
    return redirect('sent', language);
  }

  async function confirm(event) {
    const token = event.queryStringParameters && event.queryStringParameters.t;
    if (typeof token !== 'string' || !CONFIRM_TOKEN_SHAPE.test(token)) return redirect('invalid');

    const pendingKey = confirmKey(token);
    const pending = await store.getPending(pendingKey);
    if (!pending || pending.expires <= now()) {
      log('info', 'confirm_unknown_or_expired');
      return redirect('invalid');
    }

    if (pending.used) {
      // Followed before, and maybe left since: this changes nothing.
      log('info', 'confirm_again', { who: logId(config.secret, pending.email) });
      return redirect('confirmed', pending.lang);
    }

    await contacts.add(pending.email);
    await store.markUsed(pendingKey, now());
    log('info', 'confirmed', { who: logId(config.secret, pending.email) });
    return redirect('confirmed', pending.lang);
  }

  async function leave(event, oneClick) {
    const token = event.queryStringParameters && event.queryStringParameters.t;
    const sealed = openLeave(config.secret, token);
    if (!sealed || !normalizeAddress(sealed.email)) {
      log('info', 'leave_unknown');
      return oneClick ? plain(400, 'This link was not understood.\n') : redirect('invalid');
    }

    await contacts.remove(sealed.email);
    // A confirmation still waiting for this address is withdrawn, so an old link cannot bring it back.
    await store.cancelPending(addressKey(config.secret, sealed.email));
    log('info', 'left', { who: logId(config.secret, sealed.email) });
    return oneClick ? plain(200, 'You are off the list.\n') : redirect('left', sealed.lang);
  }

  return async function handler(event) {
    const method = ((event.requestContext && event.requestContext.http && event.requestContext.http.method) || event.httpMethod || '').toUpperCase();
    const path = event.rawPath || event.path || '';
    try {
      if (method === 'POST' && path === '/subscribe') return await take(event);
      if (method === 'GET' && path === '/confirm') return await confirm(event);
      if (method === 'GET' && path === '/leave') return await leave(event, false);
      if (method === 'POST' && path === '/leave') return await leave(event, true);
      return plain(404, 'Not found.\n');
    } catch (error) {
      log('error', 'failed', { route: `${method} ${path}`, ...describeError(error) });
      return failure();
    }
  };
}
