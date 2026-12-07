// What the function is told by its environment, checked once when it starts.
// Nothing in a request ever changes it: a redirect is built only from these values.

export const DAY = 24 * 60 * 60;

// An address is forgotten this long after its confirmation message was sent.
export const CONFIRM_SECONDS = 7 * DAY;

// An address is sent at most one confirmation message in this long.
export const RESEND_SECONDS = DAY;

const DEFAULT_PATHS = {
  sent: '/list/sent',
  invalid: '/list/invalid',
  confirmed: '/list/confirmed',
  left: '/list/left',
};

function need(env, name) {
  const value = env[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${name} is not set`);
  }
  return value.trim();
}

function whole(value, fallback, name, min, max) {
  if (value === undefined || value === '') return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  }
  return number;
}

function origin(value, name) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} is not an address`);
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error(`${name} must be an https address with no path, such as https://example.org`);
  }
  return url.origin;
}

function sitePath(value, name) {
  // One path on the site: starts with a single slash, no way to name another host.
  if (!/^\/[A-Za-z0-9._~\-/]*$/.test(value) || value.startsWith('//') || value.includes('..')) {
    throw new Error(`${name} must be a path on the site, such as /list/sent`);
  }
  return value.replace(/\/+$/, '') || '/';
}

export function loadConfig(env) {
  const paths = {
    sent: sitePath(env.PATH_SENT || DEFAULT_PATHS.sent, 'PATH_SENT'),
    invalid: sitePath(env.PATH_INVALID || DEFAULT_PATHS.invalid, 'PATH_INVALID'),
    confirmed: sitePath(env.PATH_CONFIRMED || DEFAULT_PATHS.confirmed, 'PATH_CONFIRMED'),
    left: sitePath(env.PATH_LEFT || DEFAULT_PATHS.left, 'PATH_LEFT'),
  };

  // The languages the form may name. "en" has no prefix; any other is a prefix of its own.
  const languages = (env.LANGUAGES || 'en,nl')
    .split(',')
    .map((l) => l.trim())
    .filter(Boolean);
  for (const language of languages) {
    if (!/^[a-z]{2}$/.test(language)) throw new Error('LANGUAGES holds two-letter codes, separated by commas');
  }

  const secret = need(env, 'TOKEN_SECRET');
  if (secret.length < 32) throw new Error('TOKEN_SECRET is too short');

  return {
    apiBase: origin(need(env, 'API_BASE_URL'), 'API_BASE_URL'),
    siteBase: origin(env.SITE_BASE_URL || 'https://themaestro.dev', 'SITE_BASE_URL'),
    paths,
    languages,
    contactList: need(env, 'CONTACT_LIST'),
    topic: need(env, 'TOPIC'),
    table: need(env, 'TABLE'),
    fromAddress: need(env, 'FROM_ADDRESS'),
    configurationSet: need(env, 'CONFIGURATION_SET'),
    secret,
    // At most this many confirmation messages a day, for the whole list.
    dailyCap: whole(env.DAILY_CAP, 200, 'DAILY_CAP', 1, 100000),
    // The form's answer takes at least this long, whatever the address turned out to be.
    responseFloorMs: whole(env.RESPONSE_FLOOR_MS, 1500, 'RESPONSE_FLOOR_MS', 0, 8000),
  };
}
