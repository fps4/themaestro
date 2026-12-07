// The list: take an address, have it confirmed, remove it when asked.
// Everything outside the function (SES, the table, the clock, chance) is passed in, so each
// rule can be shown by a test with those stood in for.

import { normalizeAddress } from './address.mjs';
import { CONFIRM_SECONDS, RESEND_SECONDS } from './config.mjs';
import { describeError } from './log.mjs';
import { FAILURE_PAGE, buttonPage, confirmationMessage } from './mail.mjs';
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

const dayOf = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 10);

export function createApp({
  config,
  store,
  contacts,
  mailer,
  log,
  now = () => Math.floor(Date.now() / 1000),
  randomBytes,
  clock = () => performance.now(),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}) {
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

  const NO_STORE = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' };
  const NO_SCRIPT = { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'", ...NO_STORE };

  function plain(statusCode, text) {
    return { statusCode, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...NO_STORE }, body: text };
  }

  function html(statusCode, body) {
    return { statusCode, headers: NO_SCRIPT, body };
  }

  const failure = () => html(503, FAILURE_PAGE);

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
    const day = dayOf(at);

    if (!(await store.reserve(key, pendingKey, at, RESEND_SECONDS, CONFIRM_SECONDS))) {
      log('info', 'confirmation_recently_sent', { who });
      return redirect('sent', language);
    }

    // The cap stands in for a limit on each visitor, which an HTTP API cannot tell apart.
    // At the cap the answer is the same, nothing is sent, and the alarm is told.
    if (!(await store.takeSlot(day, config.dailyCap, at))) {
      await store.release(key, pendingKey);
      log('warn', 'daily_cap_reached', { cap: config.dailyCap });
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
      // Give the address and the day's count back, then let the caller report the failure.
      await Promise.allSettled([store.release(key, pendingKey), store.remove(pendingKey), store.giveBackSlot(day)]);
      throw error;
    }

    log('info', 'confirmation_sent', { who });
    return redirect('sent', language);
  }

  // However the address turned out, the answer to the form takes at least this long, so the time
  // it takes does not say whether the address is on the list. (A send is far quicker than this.)
  async function takeInFixedTime(event) {
    const started = clock();
    const response = await take(event);
    const wait = config.responseFloorMs - (clock() - started);
    if (wait > 0) await sleep(wait);
    return response;
  }

  function tokenOf(event) {
    return event.queryStringParameters && event.queryStringParameters.t;
  }

  // GET: the page with the button. Nothing changes.
  function askToConfirm(event) {
    const token = tokenOf(event);
    if (typeof token !== 'string' || !CONFIRM_TOKEN_SHAPE.test(token)) return redirect('invalid');
    return html(
      200,
      buttonPage({
        title: 'Confirm your address',
        text: 'Press the button to be told when a part of The Maestro is added or changed.',
        action: `/confirm?t=${token}`,
        button: 'Yes, keep me posted',
      }),
    );
  }

  // POST: the address goes on the list.
  async function confirm(event) {
    const token = tokenOf(event);
    if (typeof token !== 'string' || !CONFIRM_TOKEN_SHAPE.test(token)) return redirect('invalid');

    const pendingKey = confirmKey(token);
    const pending = await store.getPending(pendingKey);
    if (!pending || pending.expires <= now()) {
      log('info', 'confirm_unknown_or_expired');
      return redirect('invalid');
    }

    if (pending.used) {
      // Pressed before, and maybe left since: this changes nothing.
      log('info', 'confirm_again', { who: logId(config.secret, pending.email) });
      return redirect('confirmed', pending.lang);
    }

    await contacts.add(pending.email);
    await store.markUsed(pendingKey, now());
    log('info', 'confirmed', { who: logId(config.secret, pending.email) });
    return redirect('confirmed', pending.lang);
  }

  // GET: the page with the button. Nothing changes.
  function askToLeave(event) {
    const sealed = openLeave(config.secret, tokenOf(event));
    if (!sealed || !normalizeAddress(sealed.email)) return redirect('invalid');
    return html(
      200,
      buttonPage({
        title: 'Leave the list',
        text: 'Press the button to remove your address. It is not kept anywhere afterwards.',
        action: `/leave?t=${tokenOf(event)}`,
        button: 'Remove my address',
      }),
    );
  }

  // POST: the address comes off. A mail program's one-click post says so in its body and gets a
  // plain answer; the button gets the redirect.
  async function leave(event) {
    const form = formOf(event);
    const oneClick = Boolean(form) && form.get('List-Unsubscribe') === 'One-Click';
    const sealed = openLeave(config.secret, tokenOf(event));
    if (!sealed || !normalizeAddress(sealed.email)) {
      log('info', 'leave_unknown');
      return oneClick ? plain(400, 'This link was not understood.\n') : redirect('invalid');
    }

    await contacts.remove(sealed.email);
    // Every confirmation still waiting for this address is withdrawn, and the mark that one was
    // sent goes with them: nothing is left that says the address was here.
    await store.withdraw(addressKey(config.secret, sealed.email));
    log('info', 'left', { who: logId(config.secret, sealed.email) });
    return oneClick ? plain(200, 'You are off the list.\n') : redirect('left', sealed.lang);
  }

  return async function handler(event) {
    const method = ((event.requestContext && event.requestContext.http && event.requestContext.http.method) || event.httpMethod || '').toUpperCase();
    const path = event.rawPath || event.path || '';
    try {
      if (method === 'POST' && path === '/subscribe') return await takeInFixedTime(event);
      if (method === 'GET' && path === '/confirm') return askToConfirm(event);
      if (method === 'POST' && path === '/confirm') return await confirm(event);
      if (method === 'GET' && path === '/leave') return askToLeave(event);
      if (method === 'POST' && path === '/leave') return await leave(event);
      return plain(404, 'Not found.\n');
    } catch (error) {
      log('error', 'failed', { route: `${method} ${path}`, ...describeError(error) });
      return failure();
    }
  };
}
