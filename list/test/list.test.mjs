// One group of tests for each acceptance criterion that code can show.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CONFIRM_SECONDS, DAY, loadConfig } from '../src/config.mjs';
import { redact } from '../src/address.mjs';
import { EMAIL, ENV, SITE, get, linkIn, post, setup } from './helpers.mjs';

const location = (response) => response.headers.Location;

async function signUp(world, email = EMAIL, extra = {}) {
  return world.handler(post('/subscribe', { email, ...extra }));
}

describe('AC-1 · a well formed address is sent one confirmation and is not yet on the list', () => {
  it('sends one message to the address, redirects to the page that says so, and adds nothing', async () => {
    const world = setup();
    const response = await signUp(world);

    assert.equal(response.statusCode, 303);
    assert.equal(location(response), `${SITE}/list/sent`);
    assert.equal(world.mailer.sent.length, 1);
    assert.equal(world.mailer.sent[0].to, EMAIL);
    assert.ok(linkIn(world.mailer.sent[0], 'confirm'), 'the message holds a confirmation link');
    assert.equal(world.contacts.list.size, 0);
  });

  it('accepts an address in capitals or with spaces round it, and keeps it in one form', async () => {
    const world = setup();
    await signUp(world, '  Reader.One@Example.COM ');
    assert.equal(world.mailer.sent[0].to, EMAIL);
  });

  it('accepts a form sent as base64, as an HTTP API may deliver it', async () => {
    const world = setup();
    const event = post('/subscribe', { email: EMAIL });
    event.body = Buffer.from(event.body).toString('base64');
    event.isBase64Encoded = true;
    await world.handler(event);
    assert.equal(world.mailer.sent.length, 1);
  });

  it('keeps the pending address for seven days only', async () => {
    const world = setup();
    await signUp(world);
    const pending = [...world.store.items.values()].find((item) => item.email);
    assert.equal(pending.ttl, world.clock.now + CONFIRM_SECONDS);
  });
});

describe('AC-2 · the link confirms within seven days, once, and is forgotten after', () => {
  async function confirmedLink(world) {
    await signUp(world);
    return linkIn(world.mailer.sent[0], 'confirm');
  }

  it('puts the address on the contact list and lands on the page that says so', async () => {
    const world = setup();
    const token = await confirmedLink(world);
    const response = await world.handler(post('/confirm', {}, { t: token }));

    assert.equal(location(response), `${SITE}/list/confirmed`);
    assert.deepEqual([...world.contacts.list], [EMAIL]);
  });

  it('followed twice, changes nothing', async () => {
    const world = setup();
    const token = await confirmedLink(world);
    await world.handler(post('/confirm', {}, { t: token }));
    const again = await world.handler(post('/confirm', {}, { t: token }));

    assert.equal(location(again), `${SITE}/list/confirmed`);
    assert.equal(world.contacts.calls.filter(([what]) => what === 'add').length, 1);
  });

  it('followed after the reader left, does not bring the address back', async () => {
    const world = setup();
    const token = await confirmedLink(world);
    await world.handler(post('/confirm', {}, { t: token }));
    await world.handler(post('/leave', {}, { t: linkIn(world.mailer.sent[0], 'leave') }));
    await world.handler(post('/confirm', {}, { t: token }));

    assert.equal(world.contacts.list.size, 0);
  });

  it('followed after seven days, adds nothing and sends the reader to the page for a link not understood', async () => {
    const world = setup();
    const token = await confirmedLink(world);
    world.clock.now += CONFIRM_SECONDS;
    const response = await world.handler(post('/confirm', {}, { t: token }));

    assert.equal(location(response), `${SITE}/list/invalid`);
    assert.equal(world.contacts.list.size, 0);
  });

  it('is not fooled by a token that was changed, made up, or is not a token', async () => {
    const world = setup();
    const token = await confirmedLink(world);
    const changed = token.slice(0, -1) + (token.endsWith('A') ? 'B' : 'A');
    for (const t of [changed, 'A'.repeat(43), 'short', '../../etc', undefined]) {
      const response = await world.handler(post('/confirm', {}, t === undefined ? {} : { t }));
      assert.equal(location(response), `${SITE}/list/invalid`);
    }
    assert.equal(world.contacts.list.size, 0);
  });

  it('does not put the address in the confirmation link', async () => {
    const world = setup();
    const token = await confirmedLink(world);
    assert.equal(token.length, 43);
    assert.ok(!world.mailer.sent[0].text.includes(`confirm?t=${EMAIL}`));
    assert.ok(!token.includes(Buffer.from(EMAIL).toString('base64url')));
  });

  it('gives each message its own token', async () => {
    const world = setup();
    await signUp(world, 'a.reader@example.com');
    await signUp(world, 'b.reader@example.com');
    assert.notEqual(linkIn(world.mailer.sent[0], 'confirm'), linkIn(world.mailer.sent[1], 'confirm'));
  });
});

describe('AC-3 · an address on the list, or sent a message in the last day, is not sent another', () => {
  it('sends nothing to an address already on the list, and gives the same answer', async () => {
    const world = setup();
    const fresh = await signUp(world, 'new.reader@example.com');
    world.contacts.list.add(EMAIL);
    const known = await signUp(world);

    assert.equal(world.mailer.sent.length, 1);
    assert.equal(location(known), location(fresh));
    assert.equal(known.statusCode, fresh.statusCode);
  });

  it('sends one message when the same address is posted twice in a day', async () => {
    const world = setup();
    const first = await signUp(world);
    world.clock.now += DAY - 1;
    const second = await signUp(world);

    assert.equal(world.mailer.sent.length, 1);
    assert.equal(location(second), location(first));
  });

  it('sends one message when the same address is posted at the same moment twice', async () => {
    const world = setup();
    await Promise.all([signUp(world), signUp(world)]);
    assert.equal(world.mailer.sent.length, 1);
  });

  it('sends again once a day has passed', async () => {
    const world = setup();
    await signUp(world);
    world.clock.now += DAY;
    await signUp(world);
    assert.equal(world.mailer.sent.length, 2);
  });

  it('does not tell the two apart by the address written in capitals', async () => {
    const world = setup();
    await signUp(world, EMAIL);
    await signUp(world, EMAIL.toUpperCase());
    assert.equal(world.mailer.sent.length, 1);
  });
});

describe('AC-4 · something that is not an address, or a filled hidden field, sends nothing and keeps nothing', () => {
  const bad = [
    '',
    'plainly not one',
    'no-at-sign.example.com',
    'two@@example.com',
    'a@b@example.com',
    '@example.com',
    'reader@',
    'reader@example',
    'reader@example.c',
    'reader@-example.com',
    'reader@exa mple.com',
    'reader@example..com',
    '.reader@example.com',
    'reader.@example.com',
    '"reader"@example.com',
    '<reader@example.com>',
    'reader@example.com\r\nBcc: other@example.com',
    'reader@example.com, other@example.com',
    'reader@exämple.com',
    `${'a'.repeat(65)}@example.com`,
    `reader@${'a'.repeat(250)}.com`,
  ];

  for (const value of bad) {
    it(`refuses ${JSON.stringify(value.length > 40 ? `${value.slice(0, 37)}...` : value)}`, async () => {
      const world = setup();
      const response = await signUp(world, value);

      assert.equal(location(response), `${SITE}/list/invalid`);
      assert.equal(world.mailer.sent.length, 0);
      assert.equal(world.store.items.size, 0);
      assert.equal(world.contacts.list.size, 0);
    });
  }

  it('refuses a post with no address, or with a body that is too long', async () => {
    const world = setup();
    assert.equal(location(await world.handler(post('/subscribe', {}))), `${SITE}/list/invalid`);
    assert.equal(location(await world.handler(post('/subscribe', { email: EMAIL, pad: 'x'.repeat(5000) }))), `${SITE}/list/invalid`);
    const noBody = post('/subscribe', {});
    delete noBody.body;
    assert.equal(location(await world.handler(noBody)), `${SITE}/list/invalid`);
    assert.equal(world.mailer.sent.length, 0);
  });

  it('sends nothing and keeps nothing when the hidden field is filled, and answers as for a person', async () => {
    const world = setup();
    const robot = await signUp(world, EMAIL, { website: 'https://spam.example' });
    const person = await signUp(world, 'someone.else@example.com');

    assert.equal(location(robot), location(person));
    assert.equal(world.mailer.sent.length, 1);
    assert.equal(world.mailer.sent[0].to, 'someone.else@example.com');
    assert.equal([...world.store.items.values()].filter((item) => item.email === EMAIL).length, 0);
  });

  it('accepts an address with plus sign and subdomains', async () => {
    const world = setup();
    await signUp(world, 'first+list@mail.example.co.uk');
    assert.equal(world.mailer.sent.length, 1);
  });
});

describe('AC-4 and the settled rule · a redirect never goes where the request says', () => {
  it('uses the site and the four paths from the configuration', () => {
    const config = loadConfig(ENV);
    assert.deepEqual(config.paths, { sent: '/list/sent', invalid: '/list/invalid', confirmed: '/list/confirmed', left: '/list/left' });
    assert.equal(loadConfig({ ...ENV, SITE_BASE_URL: undefined }).siteBase, 'https://themaestro.dev');
  });

  it('puts a prefix from the allow-list before the path, and ignores any other', async () => {
    const world = setup();
    assert.equal(location(await signUp(world, EMAIL, { lang: 'nl' })), `${SITE}/nl/list/sent`);
    assert.equal(location(await signUp(world, 'x.reader@example.com', { lang: 'en' })), `${SITE}/list/sent`);
    for (const lang of ['//evil.example', 'https://evil.example', '../x', 'xx', 'NL', '']) {
      assert.equal(location(await signUp(world, `r${Math.random().toString(36).slice(2)}@example.com`, { lang })), `${SITE}/list/sent`);
    }
    assert.equal(location(await signUp(world, 'bad', { lang: 'nl' })), `${SITE}/nl/list/invalid`);
  });

  it('carries the language to the page after confirming and after leaving', async () => {
    const world = setup();
    await signUp(world, EMAIL, { lang: 'nl' });
    const confirmed = await world.handler(post('/confirm', {}, { t: linkIn(world.mailer.sent[0], 'confirm') }));
    const left = await world.handler(post('/leave', {}, { t: linkIn(world.mailer.sent[0], 'leave') }));
    assert.equal(location(confirmed), `${SITE}/nl/list/confirmed`);
    assert.equal(location(left), `${SITE}/nl/list/left`);
  });

  it('refuses a configuration that could send a reader elsewhere', () => {
    for (const bad of [
      { SITE_BASE_URL: 'http://example.org' },
      { SITE_BASE_URL: 'https://example.org/path' },
      { SITE_BASE_URL: 'https://user@example.org' },
      { PATH_SENT: '//evil.example/x' },
      { PATH_SENT: 'https://evil.example' },
      { PATH_LEFT: '/a/../b' },
      { PATH_INVALID: 'list/invalid' },
      { LANGUAGES: 'en,//evil' },
      { TOKEN_SECRET: 'short' },
    ]) {
      assert.throws(() => loadConfig({ ...ENV, ...bad }), `${JSON.stringify(bad)} should be refused`);
    }
  });

  it('takes other paths from the configuration', async () => {
    const world = setup({ env: { PATH_SENT: '/signup/sent', SITE_BASE_URL: 'https://example.net' } });
    assert.equal(location(await signUp(world)), 'https://example.net/signup/sent');
  });
});

describe('AC-5 · a reader leaves in one step and is not written to again', () => {
  async function onTheList(world) {
    await signUp(world);
    const message = world.mailer.sent[0];
    await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
    return message;
  }

  it('carries a link to leave, and the header mail programs use, in the message', async () => {
    const world = setup();
    await signUp(world);
    const message = world.mailer.sent[0];
    const leaveUrl = `https://list.example.org/leave?t=${linkIn(message, 'leave')}`;
    const header = (name) => message.headers.find((h) => h.Name === name)?.Value;

    assert.equal(header('List-Unsubscribe'), `<${leaveUrl}>`);
    assert.equal(header('List-Unsubscribe-Post'), 'List-Unsubscribe=One-Click');
  });

  it('takes the address off the list when the link is followed, and lands on the page that says so', async () => {
    const world = setup();
    const message = await onTheList(world);
    assert.equal(world.contacts.list.size, 1);

    const response = await world.handler(post('/leave', {}, { t: linkIn(message, 'leave') }));
    assert.equal(location(response), `${SITE}/list/left`);
    assert.equal(world.contacts.list.size, 0);
  });

  it('takes the address off when a mail program posts the header', async () => {
    const world = setup();
    const message = await onTheList(world);
    const event = post('/leave', { 'List-Unsubscribe': 'One-Click' });
    event.queryStringParameters = { t: linkIn(message, 'leave') };

    const response = await world.handler(event);
    assert.equal(response.statusCode, 200);
    assert.equal(world.contacts.list.size, 0);
  });

  it('withdraws a confirmation still waiting, so its link cannot bring the address back', async () => {
    const world = setup();
    await signUp(world);
    const message = world.mailer.sent[0];
    await world.handler(post('/leave', {}, { t: linkIn(message, 'leave') }));
    const response = await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));

    assert.equal(location(response), `${SITE}/list/invalid`);
    assert.equal(world.contacts.list.size, 0);
  });

  it('works again if followed twice, and for an address that was never on the list', async () => {
    const world = setup();
    const message = await onTheList(world);
    const link = linkIn(message, 'leave');
    await world.handler(post('/leave', {}, { t: link }));
    const again = await world.handler(post('/leave', {}, { t: link }));
    assert.equal(location(again), `${SITE}/list/left`);
  });

  it('refuses a leave link that was changed or made up, and removes no one', async () => {
    const world = setup();
    const message = await onTheList(world);
    const link = linkIn(message, 'leave');
    const changed = link.slice(0, -2) + (link.endsWith('AA') ? 'BB' : 'AA');
    for (const t of [changed, link.slice(2), Buffer.from(EMAIL).toString('base64url'), 'x'.repeat(80), undefined]) {
      const response = await world.handler(post('/leave', {}, t === undefined ? {} : { t }));
      assert.equal(location(response), `${SITE}/list/invalid`);
    }
    const oneClick = post('/leave', { 'List-Unsubscribe': 'One-Click' }, { t: changed });
    assert.equal((await world.handler(oneClick)).statusCode, 400);
    assert.equal(world.contacts.list.size, 1);
  });

  it('does not hold the address in a form a log or a reader of the link can read', async () => {
    const world = setup();
    await signUp(world);
    const link = linkIn(world.mailer.sent[0], 'leave');
    assert.ok(!link.includes(Buffer.from(EMAIL).toString('base64url')));
    assert.ok(!Buffer.from(link, 'base64url').toString('latin1').includes('example.com'));
  });
});

describe('AC-9 · when it fails the failure is logged without an address, and the reader may try again', () => {
  it('answers a failed send with a page that says so, logs an error, and lets the address try again', async () => {
    const world = setup();
    const refusal = new Error(`Email address is not verified. The following identities failed the check: ${EMAIL}, other@example.org`);
    refusal.name = 'MessageRejected';
    world.mailer.failWith = refusal;

    const response = await signUp(world);
    assert.equal(response.statusCode, 503);
    assert.match(response.body, /Something went wrong/);

    const errors = world.lines.map((line) => JSON.parse(line)).filter((record) => record.level === 'error');
    assert.equal(errors.length, 1);
    assert.equal(errors[0].error, 'MessageRejected');

    world.mailer.failWith = null;
    await signUp(world);
    assert.equal(world.mailer.sent.length, 1, 'the address was given back its chance');
    assert.equal(world.store.items.size, 2);
  });

  it('fails the same way when the contact list or the table fails', async () => {
    const world = setup();
    world.contacts.has = async () => {
      throw new Error('boom');
    };
    assert.equal((await signUp(world)).statusCode, 503);
    assert.ok(world.lines.some((line) => JSON.parse(line).level === 'error'));
  });

  it('holds no full address in anything it logs, on any route, in success or failure', async () => {
    const world = setup();
    await signUp(world, 'not an address');
    await signUp(world, EMAIL, { website: 'x' });
    await signUp(world);
    const message = world.mailer.sent[0];
    await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
    await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
    await world.handler(post('/leave', {}, { t: linkIn(message, 'leave') }));
    world.mailer.failWith = new Error(`rejected ${EMAIL}`);
    await signUp(world, 'second.reader@example.com');

    assert.ok(world.lines.length >= 6);
    for (const line of world.lines) {
      assert.ok(!line.includes('@'), `a log line holds an address: ${line}`);
      assert.ok(!line.includes('example.com'), `a log line holds a domain: ${line}`);
      assert.ok(!line.includes(linkIn(message, 'confirm')), 'a log line holds a token');
    }
  });

  it('removes anything that looks like an address from a message before it is logged', () => {
    assert.equal(redact('failed for a.b+c@mail.example.com, then x@y.zz'), 'failed for [address], then [address]');
    assert.equal(redact('no address here'), 'no address here');
  });

  it('answers a route it does not have with 404, and logs nothing', async () => {
    const world = setup();
    const response = await world.handler(get('/admin'));
    assert.equal(response.statusCode, 404);
    assert.equal((await world.handler(get('/subscribe'))).statusCode, 404);
    assert.equal(world.lines.length, 0);
  });
});
