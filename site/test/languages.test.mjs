// The proof that a second language is an addition, not a rebuild (AC-8).
//
// The test copies the site, adds a made-up language, "xx", as one line in the list and one
// texts file, builds the copy, and checks the page under /xx/ and English at `/`. It also
// checks that no file outside src/i18n was touched to do it, so that no layout, component
// or page had to change.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync, mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks } from '../scripts/check-links.mjs';
import { setListOpen } from './list-switch.mjs';

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'dist', '.astro']);

let work;

function copySite(to) {
  cpSync(siteDir, to, {
    recursive: true,
    filter: (src) => !SKIP.has(src.slice(siteDir.length + 1).split('/')[0]),
  });
  symlinkSync(join(siteDir, 'node_modules'), join(to, 'node_modules'), 'dir');
  // The signup is part of what a language brings; it is built with the switch on.
  setListOpen(to, true);
}

function hashes(root) {
  const out = {};
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else out[relative(root, p)] = createHash('sha256').update(readFileSync(p)).digest('hex');
    }
  };
  walk(root);
  return out;
}

function build(dir) {
  execFileSync(process.execPath, [join(dir, 'node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: dir,
    stdio: 'pipe',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
}

const page = (dir, ...p) => readFileSync(join(dir, 'dist', ...p, 'index.html'), 'utf8');

before(() => {
  work = mkdtempSync(join(tmpdir(), 'themaestro-site-test-'));
});
after(() => {
  if (work) rmSync(work, { recursive: true, force: true });
});

test('with English alone: one page at /, no other-language versions named', () => {
  const dir = join(work, 'one');
  copySite(dir);
  build(dir);
  const html = page(dir);
  assert.match(html, /<html lang="en"/);
  assert.doesNotMatch(html, /rel="alternate"/, 'the place for other versions is empty');
  assert.deepEqual(checkLinks(join(dir, 'dist')), []);
  const top = readdirSync(join(dir, 'dist')).filter((n) => statSync(join(dir, 'dist', n)).isDirectory());
  assert.deepEqual(top.filter((n) => n.length === 2), [], 'no language folder besides the default');
});

test('adding a made-up language builds its page under its prefix and changes no layout', () => {
  const dir = join(work, 'two');
  copySite(dir);
  const before = hashes(dir);

  // The whole addition: a line in the list, and the texts of the language.
  const listFile = join(dir, 'src/i18n/languages.json');
  const list = JSON.parse(readFileSync(listFile, 'utf8'));
  list.languages.push({ code: 'xx', name: 'Xxish' });
  writeFileSync(listFile, JSON.stringify(list, null, 2) + '\n');

  mkdirSync(join(dir, 'src/i18n/texts'), { recursive: true });
  writeFileSync(
    join(dir, 'src/i18n/texts/xx.ts'),
    `import en from './en';
import type { Texts } from '../types';
const xx: Texts = {
  ...en,
  meta: { ...en.meta, title: 'XX-TITLE made up', description: 'XX-DESCRIPTION made up' },
  hero: { ...en.hero, headline: 'XX-HEADLINE made up', proof: ['XX-PROOF one.', 'XX-PROOF two.'] },
  picture: {
    ...en.picture,
    build: en.picture.build.map((card, i) => (i === 0 ? { ...card, name: 'XX-STRATEGY', text: 'XX-STRATEGY-TEXT' } : card)),
  },
};
export default xx;
`,
  );

  const after = hashes(dir);
  const changed = Object.keys({ ...before, ...after })
    .filter((f) => before[f] !== after[f])
    .sort();
  assert.deepEqual(changed, ['src/i18n/languages.json', 'src/i18n/texts/xx.ts'], 'only the list and the texts changed');

  build(dir);

  // The new language: at its own prefix, in its own texts, declared from the list.
  assert.ok(existsSync(join(dir, 'dist/xx/index.html')), 'the page exists at /xx/');
  const xx = page(dir, 'xx');
  assert.match(xx, /<html lang="xx"/);
  assert.match(xx, /<title>XX-TITLE made up<\/title>/);
  assert.match(xx, /content="XX-DESCRIPTION made up"/);
  assert.match(xx, /XX-HEADLINE made up/);
  assert.match(xx, /XX-STRATEGY-TEXT/, 'the labels of the picture come from the language');
  assert.doesNotMatch(xx, /Build and run products with agents/, 'no English left in the page');
  assert.match(xx, /<a class="brand" href="\/xx\/">/, 'links go through the helper and stay in the language');

  // English: still at the address it had.
  const en = page(dir);
  assert.match(en, /<html lang="en"/);
  assert.match(en, /Build and run products with agents, under governance\./);
  assert.match(en, /<a class="brand" href="\/">/);

  // The other versions are named, in both pages.
  for (const html of [en, xx]) {
    assert.match(html, /<link rel="alternate" hreflang="en" href="https:\/\/themaestro\.dev\/"/);
    assert.match(html, /<link rel="alternate" hreflang="xx" href="https:\/\/themaestro\.dev\/xx\/"/);
    assert.match(html, /<link rel="alternate" hreflang="x-default" href="https:\/\/themaestro\.dev\/"/);
  }

  // The signup and its pages come with the language, with no layout change: the form carries
  // the page's language, and the privacy page and the list's four pages exist under the prefix.
  assert.match(xx, /<input type="hidden" name="lang" value="xx">/);
  assert.match(en, /<input type="hidden" name="lang" value="en">/);
  assert.match(xx, /<a href="\/xx\/privacy\/">/, 'the signup line links to the privacy page of its language');
  for (const path of ['privacy', 'list/sent', 'list/invalid', 'list/confirmed', 'list/left']) {
    const file = join(dir, 'dist/xx', path, 'index.html');
    assert.ok(existsSync(file), `the page exists at /xx/${path}/`);
    const html = readFileSync(file, 'utf8');
    assert.match(html, /<html lang="xx"/);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://themaestro\\.dev/xx/${path}/"`));
    assert.match(html, /<a class="brand" href="\/xx\/">/);
    assert.match(html, /<link rel="alternate" hreflang="en" href="https:\/\/themaestro\.dev\//);
    assert.ok(existsSync(join(dir, 'dist', path, 'index.html')), `and at /${path}/ in English`);
  }
  assert.match(page(dir, 'xx', 'list', 'sent'), /<a href="\/xx\/#signup">/);

  assert.deepEqual(checkLinks(join(dir, 'dist')), []);
});
