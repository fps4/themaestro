// The look of the pages against the design they were rebuilt to: the fermata mark, the icon and
// its fallback, the three typefaces served from this site, the picture's ten cards, the colours,
// and nothing on any page that is not true or not there yet.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setListOpen } from './list-switch.mjs';

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'dist', '.astro']);

let work;
let dist;

before(() => {
  work = mkdtempSync(join(tmpdir(), 'themaestro-design-test-'));
  cpSync(siteDir, work, {
    recursive: true,
    filter: (src) => !SKIP.has(src.slice(siteDir.length + 1).split('/')[0]),
  });
  symlinkSync(join(siteDir, 'node_modules'), join(work, 'node_modules'), 'dir');
  // The first screen is checked with its form, so the switch is on in this copy; test/signup.test.mjs builds both states.
  setListOpen(work, true);
  execFileSync(process.execPath, [join(work, 'node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: work,
    stdio: 'pipe',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  dist = join(work, 'dist');
});
after(() => {
  if (work) rmSync(work, { recursive: true, force: true });
});

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const pages = () => walk(dist).filter((f) => f.endsWith('.html'));
const stylesheets = () => walk(dist).filter((f) => f.endsWith('.css'));
const home = () => readFileSync(join(dist, 'index.html'), 'utf8');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const part = (html, tag) => html.match(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`))[0];

const CARDS = [
  ['build', ['Strategy', 'Goal', 'Use case', 'Story', 'Pull request', 'Deploy']],
  ['run', ['Signal', 'Incident', 'Cause analysis', 'Follow-up story']],
];

test('every page has the fermata mark in its header, beside the wordmark, hidden from assistive technology', () => {
  assert.ok(pages().length >= 6);
  for (const file of pages()) {
    const header = part(readFileSync(file, 'utf8'), 'header');
    assert.match(header, /<svg class="mark"[^>]*viewBox="0 0 48 48"[^>]*aria-hidden="true"/, `${file} has the mark`);
    assert.match(header, /<path d="M7 33 A17 17 0 0 1 41 33"[^>]*stroke="#14171A"[^>]*stroke-width="5"[^>]*stroke-linecap="round"/);
    assert.match(header, /<circle cx="24" cy="31" r="4\.5" fill="#1D3FA8"/);
    assert.match(text(header), /The Maestro/, 'the wordmark is beside it');
    assert.match(header, /<a class="brand" href="\/">\s*<svg/, 'mark and wordmark are one link to the first page');
  }
});

test('every page links the SVG icon and an .ico fallback, and both are served', () => {
  for (const file of pages()) {
    const html = readFileSync(file, 'utf8');
    assert.match(html, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml"/, `${file} links the SVG icon`);
    assert.match(html, /<link rel="icon" href="\/favicon\.ico" sizes="32x32"/, `${file} links the fallback`);
  }
  const svg = readFileSync(join(dist, 'favicon.svg'), 'utf8');
  assert.match(svg, /M7 33 A17 17 0 0 1 41 33/);
  assert.match(svg, /stroke-width="5\.5"/, 'the heavier stroke of the 32 pixel icon');
  const ico = readFileSync(join(dist, 'favicon.ico'));
  assert.equal(ico.readUInt16LE(0), 0, 'an icon file: reserved word');
  assert.equal(ico.readUInt16LE(2), 1, 'an icon file: type 1');
  assert.ok(ico.readUInt16LE(4) >= 2, 'with more than one size in it');
});

test('the three typefaces are served from the site, with their licences, and nothing is fetched from another host', () => {
  const css = stylesheets().map((f) => readFileSync(f, 'utf8')).join('\n');
  const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]);
  const have = faces.map((f) => `${f.match(/font-family:\s*'?([^;']+)'?/)[1]} ${f.match(/font-weight:\s*(\d+)/)[1]}`).sort();
  assert.deepEqual(have, [
    'Inter 400', 'Inter 500', 'Inter 600',
    'JetBrains Mono 400', 'JetBrains Mono 500',
    'Space Grotesk 500', 'Space Grotesk 600', 'Space Grotesk 700',
  ]);
  for (const face of faces) {
    assert.match(face, /font-display:\s*swap/);
    const url = face.match(/url\(['"]?([^'")]+)['"]?\)/)[1];
    assert.match(url, /^\/fonts\/[a-z0-9-]+\.woff2$/, 'a path on this site');
    assert.ok(existsSync(join(dist, url)), `${url} is served`);
  }
  for (const name of ['space-grotesk', 'inter', 'jetbrains-mono']) {
    const licence = readFileSync(join(dist, 'fonts', `OFL-${name}.txt`), 'utf8');
    assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/i);
  }
  assert.doesNotMatch(css, /https?:|\/\/[a-z]/i, 'the stylesheet names no host');
  assert.doesNotMatch(css, /googleapis|gstatic|typekit|cdn/i);
  for (const file of pages()) {
    const html = readFileSync(file, 'utf8');
    assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)/i);
    assert.doesNotMatch(html, /<link[^>]*(preconnect|dns-prefetch)/i);
    assert.doesNotMatch(html, /(src|href)="http:/i, `${file} has no http: address`);
    assert.doesNotMatch(html, /<link[^>]*href="https?:\/\/(?!themaestro\.dev\/)/i, `${file} links no resource from another host`);
  }
});

test('the policy allows fonts from the site itself and nothing new beyond that', () => {
  const headers = readFileSync(join(siteDir, 'public', '_headers'), 'utf8');
  const csp = headers.match(/Content-Security-Policy: (.+)/)[1];
  const directives = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  assert.deepEqual(directives['font-src'], ["'self'"]);
  assert.deepEqual(Object.keys(directives).sort(), [
    'base-uri', 'default-src', 'font-src', 'form-action', 'frame-ancestors', 'img-src', 'style-src',
  ]);
  assert.deepEqual(directives['style-src'], ["'self'"]);
  assert.deepEqual(directives['img-src'], ["'self'"]);
});

test('no page has an inline style attribute or a style element, and none has a script', () => {
  for (const file of pages()) {
    const html = readFileSync(file, 'utf8');
    assert.doesNotMatch(html, /\sstyle\s*=/i, `${file}: no style attribute`);
    assert.doesNotMatch(html, /<style/i, `${file}: no style element`);
    assert.doesNotMatch(html, /<script/i, `${file}: no script`);
  }
});

test('the picture shows its ten cards, each with label, name, sentence and gate, the Deploy card dark', () => {
  const html = home();
  const picture = html.slice(html.indexOf('id="picture"'));
  for (const [kind, names] of CARDS) {
    const row = picture.match(new RegExp(`<ol class="cards cards-${kind}">([\\s\\S]*?)</ol>`))[1];
    const cards = [...row.matchAll(/<li class="(card[^"]*)">([\s\S]*?)<\/li>/g)];
    assert.deepEqual(cards.map((c) => c[2].match(/<h4 class="card-name">([^<]+)<\/h4>/)[1]), names);
    for (const c of cards) {
      assert.match(c[2], /<p class="card-label">[^<]+<\/p>/);
      assert.match(c[2], /<p class="card-text">[^<]{10,}<\/p>/);
      assert.match(c[2], /<p class="card-gate">[^<]+<\/p>/);
    }
    const dark = cards.filter((c) => c[1].includes('card-dark')).map((c) => c[2].match(/card-name">([^<]+)</)[1]);
    assert.deepEqual(dark, kind === 'build' ? ['Deploy'] : []);
  }
  assert.match(html, /Governance runs through both/);
  for (const s of [
    'Only a person passes a gate',
    'Agents and people act under separate identities',
    'A decision is versioned, never edited',
    'Standards are checked, not assumed',
  ]) {
    assert.match(html, new RegExp(`<li>${s}</li>`));
  }
  assert.match(html, /<strong>decision<\/strong> records a choice/);
});

test('the first screen reads in the design’s order, the signup field and button included', () => {
  const html = home();
  const hero = part(html, 'section');
  const order = [
    'class="eyebrow"',
    '<h1>',
    'class="lead"',
    'class="proof"',
    '<form',
    'type="submit"',
    'class="signup-line"',
  ].map((needle) => hero.indexOf(needle));
  assert.ok(order.every((i) => i >= 0), 'every part is in the first section');
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.match(text(hero), /From idea to live\. Compliant by design\. Yours to keep\./);
  assert.match(text(hero), /People decide\. Agents build\. One record shows both\./);
});

test('the design’s colours are in the stylesheet, and the page says where it stands in two lists, with the labels one link away', () => {
  const css = stylesheets().map((f) => readFileSync(f, 'utf8')).join('\n').toLowerCase();
  for (const hex of ['#fafaf8', '#14171a', '#1d3fa8', '#e2e4e8', '#c9cdd4', '#0b5d3b', '#e3f3eb', '#7a4a00', '#fbefd5', '#3a4150']) {
    assert.ok(css.includes(hex), `${hex} is used`);
  }
  const html = home();
  assert.match(html, /id="stands"/);
  assert.match(text(html), /Runs today/);
  assert.match(text(html), /Not there yet/);
  assert.match(html, /href="https:\/\/github\.com\/themaestro-dev\/themaestro#how-much-to-trust-each-part"/, 'the labels are one link away');
  assert.doesNotMatch(html, /<table/, 'the table of labels is not on the page');
});

test('nothing is published that does not exist yet: no placeholder, no empty section, no link to one', () => {
  for (const file of pages()) {
    const html = readFileSync(file, 'utf8');
    const t = text(html);
    assert.doesNotMatch(t, /\[[A-Z .]{3,}\]|PLACEHOLDER|\[DATE\]|\[YEAR\]|\[AUTHOR\]|\[LICENCE\]|\[NO\.\]/, `${file}: no placeholder`);
    for (const gone of ['Published so far', 'Templates to copy', 'One example, end to end', 'Trace the example', 'Watch the field notes', 'In use since']) {
      assert.ok(!t.includes(gone), `${file} does not show "${gone}"`);
    }
    for (const id of ['model', 'principles', 'templates', 'example', 'notes']) {
      assert.ok(!html.includes(`href="#${id}"`) && !html.includes(`href="/#${id}"`), `${file} does not link to #${id}`);
    }
  }
  const t = text(home());
  assert.match(t, /What is open/);
  assert.match(t, /The software that runs it is not published here/);
});

test('the privacy page and the four list pages have the same header and footer as the first page', () => {
  const first = home();
  const header = part(first, 'header');
  const footer = part(first, 'footer');
  assert.match(footer, /© 2026 Farid Gurbanov/);
  assert.match(footer, /CC BY-SA 4\.0/);
  assert.match(footer, /href="https:\/\/github\.com\/themaestro-dev\/themaestro"/);
  assert.match(footer, /<a href="\/privacy\/">Privacy<\/a>/);
  for (const path of ['privacy', 'list/sent', 'list/invalid', 'list/confirmed', 'list/left']) {
    const html = readFileSync(join(dist, path, 'index.html'), 'utf8');
    assert.equal(part(html, 'header'), header, `${path}: the header`);
    assert.equal(part(html, 'footer'), footer, `${path}: the footer`);
    assert.match(html, /<link rel="stylesheet" href="\/_astro\/[^"]+\.css"/, `${path}: the same stylesheet`);
    assert.match(html, /<h1>/);
  }
});

test('the header names only places that exist', () => {
  const nav = part(part(home(), 'header'), 'nav');
  const hrefs = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, [
    '/#how', '/#picture', '/#stands', '/#open', 'https://github.com/themaestro-dev/themaestro', 'https://faridgurbanov.com',
  ]);
  const html = home();
  for (const id of ['how', 'picture', 'stands', 'open']) assert.match(html, new RegExp(`id="${id}"`));
});
