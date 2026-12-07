// The rules added after review: leaving leaves nothing, a cap on the day, an answer in fixed time,
// links that only show a button, and the log's level.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createLogger } from '../src/log.mjs';
import { DAY } from '../src/config.mjs';
import { EMAIL, SITE, get, linkIn, post, setup } from './helpers.mjs';

const location = (response) => response.headers.Location;
const signUp = (world, email = EMAIL, extra = {}) => world.handler(post('/subscribe', { email, ...extra }));

describe('AC-5 · leaving withdraws every confirmation and keeps no record of the address', () => {
  it('withdraws all the confirmations waiting for the address, not only the latest', async () => {
    const world = setup();
    await signUp(world);
    world.clock.now += DAY;
    await signUp(world);
    world.clock.now += DAY;
    await signUp(world);
    assert.equal(world.mailer.sent.length, 3);

    await world.handler(post('/leave', {}, { t: linkIn(world.mailer.sent[2], 'leave') }));

    for (const message of world.mailer.sent) {
      const response = await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
      assert.equal(location(response), `${SITE}/list/invalid`);
    }
    assert.equal(world.contacts.list.size, 0);
  });

  it('leaves nothing in the table that says the address was there', async () => {
    const world = setup();
    await signUp(world);
    const message = world.mailer.sent[0];
    await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
    await world.handler(post('/leave', {}, { t: linkIn(message, 'leave') }));

    assert.equal(world.store.items.size, 0);
    assert.equal(world.contacts.list.size, 0);
  });

  it('sends one new confirmation when the address is entered again after it left', async () => {
    const world = setup();
    await signUp(world);
    await world.handler(post('/leave', {}, { t: linkIn(world.mailer.sent[0], 'leave') }));
    await signUp(world);
    assert.equal(world.mailer.sent.length, 2);
    await signUp(world);
    assert.equal(world.mailer.sent.length, 2, 'and only one');
  });

  it('says in the message what is true: removed, not kept, one new confirmation if entered again', async () => {
    const world = setup();
    await signUp(world);
    const text = world.mailer.sent[0].text;
    assert.match(text, /remove this address and get nothing more/);
    assert.match(text, /not kept anywhere/);
    assert.match(text, /one new confirmation message/);
    assert.ok(!/never written to/.test(text));
  });
});

describe('a cap on confirmation messages for the whole list, a day at a time', () => {
  it('sends no more than the cap in a day, answers as before, gives the address its chance back, and warns', async () => {
    const world = setup({ env: { DAILY_CAP: '2' } });
    const answers = [];
    for (const n of [1, 2, 3, 4]) answers.push(await signUp(world, `reader${n}@example.com`));

    assert.equal(world.mailer.sent.length, 2);
    assert.deepEqual(new Set(answers.map(location)), new Set([`${SITE}/list/sent`]));
    assert.equal(world.levels.filter((level) => level === 'warn').length, 2);
    assert.ok(world.lines.some((line) => JSON.parse(line).event === 'daily_cap_reached'));

    // The addresses refused today were not marked as sent: tomorrow they are sent a message.
    world.clock.now += DAY;
    await signUp(world, 'reader3@example.com');
    assert.equal(world.mailer.sent.length, 3);
  });

  it('counts only messages sent, not refusals, repeats, or failures', async () => {
    const world = setup({ env: { DAILY_CAP: '2' } });
    await signUp(world, 'not an address');
    await signUp(world, EMAIL, { website: 'x' });
    await signUp(world);
    await signUp(world);
    world.mailer.failWith = new Error('refused');
    await signUp(world, 'two@example.com');
    world.mailer.failWith = null;
    await signUp(world, 'two@example.com');
    await signUp(world, 'three@example.com');

    assert.equal(world.mailer.sent.length, 2);
  });

  it('is low by default, and refuses a cap that is not a whole number', async () => {
    assert.equal(setup().config.dailyCap, 200);
    assert.throws(() => setup({ env: { DAILY_CAP: '0' } }));
    assert.throws(() => setup({ env: { DAILY_CAP: 'many' } }));
  });
});

describe('the form is answered in the same time whatever the address turned out to be', () => {
  async function timeOf(world, email, extra) {
    const before = world.time.ms;
    await signUp(world, email, extra);
    return world.time.ms - before;
  }

  it('takes the floor for a new address, one already on the list, one sent a message today, a robot and a non-address', async () => {
    const world = setup();
    world.contacts.list.add('listed@example.com');
    const floor = world.config.responseFloorMs;

    const times = [
      await timeOf(world, 'new@example.com'),
      await timeOf(world, 'listed@example.com'),
      await timeOf(world, 'new@example.com'),
      await timeOf(world, 'another@example.com', { website: 'x' }),
      await timeOf(world, 'not an address'),
    ];
    assert.deepEqual(times, [floor, floor, floor, floor, floor]);
  });

  it('does not wait when the work itself took longer', async () => {
    const world = setup({ env: { RESPONSE_FLOOR_MS: '100' } });
    assert.equal(await timeOf(world, 'new@example.com'), 450);
    assert.deepEqual(world.time.slept, []);
  });
});

describe('a link in a message only shows a page; the button changes the list', () => {
  async function asked(world) {
    await signUp(world);
    return world.mailer.sent[0];
  }

  it('shows a page with one button that posts, for a confirmation link, and changes nothing', async () => {
    const world = setup();
    const token = linkIn(await asked(world), 'confirm');
    const response = await world.handler(get('/confirm', { t: token }));

    assert.equal(response.statusCode, 200);
    assert.match(response.body, new RegExp(`<form method="post" action="/confirm\\?t=${token}">`));
    assert.equal((response.body.match(/<button/g) || []).length, 1);
    assert.equal(world.contacts.list.size, 0);

    // Even when a scanner opens it, again and again.
    await world.handler(get('/confirm', { t: token }));
    assert.equal(world.contacts.list.size, 0);
  });

  it('shows a page with one button that posts, for a leave link, and changes nothing', async () => {
    const world = setup();
    const message = await asked(world);
    await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
    const response = await world.handler(get('/leave', { t: linkIn(message, 'leave') }));

    assert.equal(response.statusCode, 200);
    assert.match(response.body, /<form method="post" action="\/leave\?t=/);
    assert.equal(world.contacts.list.size, 1);
  });

  it('has no script on the pages, and says so to the browser', async () => {
    const world = setup();
    const message = await asked(world);
    for (const response of [
      await world.handler(get('/confirm', { t: linkIn(message, 'confirm') })),
      await world.handler(get('/leave', { t: linkIn(message, 'leave') })),
    ]) {
      assert.ok(!/<script|javascript:|\son[a-z]+=/i.test(response.body));
      assert.match(response.headers['Content-Security-Policy'], /default-src 'none'/);
      assert.equal(response.headers['Cache-Control'], 'no-store');
    }
  });

  it('sends a link that is not understood to the page that says so, without showing a button', async () => {
    const world = setup();
    assert.equal(location(await world.handler(get('/confirm', { t: 'nonsense' }))), `${SITE}/list/invalid`);
    assert.equal(location(await world.handler(get('/leave', { t: 'nonsense' }))), `${SITE}/list/invalid`);
    assert.equal(location(await world.handler(get('/confirm'))), `${SITE}/list/invalid`);
  });

  it('keeps one-click leaving by post, as a mail program sends it, and answers it plainly', async () => {
    const world = setup();
    const message = await asked(world);
    await world.handler(post('/confirm', {}, { t: linkIn(message, 'confirm') }));
    const response = await world.handler(post('/leave', { 'List-Unsubscribe': 'One-Click' }, { t: linkIn(message, 'leave') }));

    assert.equal(response.statusCode, 200);
    assert.match(response.headers['Content-Type'], /text\/plain/);
    assert.equal(world.contacts.list.size, 0);
  });

  it('sends the button’s post to the page that says the address left', async () => {
    const world = setup();
    const message = await asked(world);
    const response = await world.handler(post('/leave', {}, { t: linkIn(message, 'leave') }));
    assert.equal(location(response), `${SITE}/list/left`);
  });
});

describe('AC-9 · the log’s level is the console method, since Lambda’s JSON format reads it from there', () => {
  it('writes errors with console.error, warnings with console.warn, and the rest with console.info', () => {
    const calls = [];
    const original = { error: console.error, warn: console.warn, info: console.info };
    for (const name of Object.keys(original)) console[name] = (line) => calls.push([name, line]);
    try {
      const log = createLogger();
      log('error', 'failed');
      log('warn', 'daily_cap_reached');
      log('info', 'confirmed');
    } finally {
      Object.assign(console, original);
    }
    assert.deepEqual(calls.map(([name]) => name), ['error', 'warn', 'info']);
  });
});
