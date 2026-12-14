// The signup (the form, the line under it, the privacy page and the four pages the list
// redirects to) against what the list's README says it expects, and against the site's own rules:
// no script, no inline style, nothing from another host.
//
// The signup has one switch, `listOpen` in src/lib/list.ts, off until the list answers. The site is
// built twice: with the switch on, where the signup is as it was built, and as the source holds it
// (off), where the first page shows no form and says the list is not open yet.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks } from '../scripts/check-links.mjs';
import { setListOpen } from './list-switch.mjs';

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const listReadme = readFileSync(join(siteDir, '..', 'list', 'README.md'), 'utf8');
const SKIP = new Set(['node_modules', 'dist', '.astro']);

let root;
let dist; // built with the switch on
let distClosed; // built as the source holds it
let openSource; // the copy that was built with the switch on, for the diff against the source

/** Copies the site, sets the switch if asked to, builds it, and returns the copy's folder. */
function buildCopy(name, open) {
  const dir = join(root, name);
  cpSync(siteDir, dir, {
    recursive: true,
    filter: (src) => !SKIP.has(src.slice(siteDir.length + 1).split('/')[0]),
  });
  symlinkSync(join(siteDir, 'node_modules'), join(dir, 'node_modules'), 'dir');
  if (open !== undefined) setListOpen(dir, open);
  execFileSync(process.execPath, [join(dir, 'node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: dir,
    stdio: 'pipe',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  return dir;
}

before(() => {
  root = mkdtempSync(join(tmpdir(), 'themaestro-signup-test-'));
  openSource = buildCopy('open', true);
  dist = join(openSource, 'dist');
  distClosed = join(buildCopy('closed', undefined), 'dist');
});
after(() => {
  if (root) rmSync(root, { recursive: true, force: true });
});

const read = (...p) => readFileSync(join(dist, ...p, 'index.html'), 'utf8');
const readClosed = (...p) => readFileSync(join(distClosed, ...p, 'index.html'), 'utf8');
const allPages = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? allPages(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );

// What the list says: the address of the form, and the paths of its four pages.
const formExample = listReadme.match(/```html\n(<form[\s\S]*?<\/form>)\n```/)[1];
const listAction = formExample.match(/action="([^"]+)"/)[1];
const listPaths = Object.fromEntries(
  [...listReadme.matchAll(/^\| `(sent|invalid|confirmed|left)` \| `(\/[^`]+)` \|/gm)].map((m) => [m[1], m[2]]),
);

test('the list names four pages, and the site has each at the path the list defaults to', () => {
  assert.deepEqual(Object.keys(listPaths).sort(), ['confirmed', 'invalid', 'left', 'sent']);
  for (const path of Object.values(listPaths)) {
    assert.ok(existsSync(join(dist, path, 'index.html')), `${path} is built`);
  }
});

test('the first page has the form the list describes, with a visible label', () => {
  const html = read();
  const form = html.match(/<form[\s\S]*?<\/form>/)[0];
  assert.match(form, new RegExp(`<form[^>]*method="post"`));
  assert.ok(form.includes(`action="${listAction}"`), 'posts to the address the list names');
  assert.match(form, /<label for="signup-email">[^<]+<\/label>/, 'the field has a label with words in it');
  assert.match(form, /<input[^>]*id="signup-email"[^>]*type="email"[^>]*name="email"[^>]*required/);
  assert.match(form, /<input[^>]*name="website"[^>]*tabindex="-1"[^>]*autocomplete="off"[^>]*aria-hidden="true"/);
  assert.match(form, /<input type="hidden" name="lang" value="en">/);
  assert.match(form, /<button[^>]*type="submit"[^>]*>Keep me posted<\/button>/);
  assert.doesNotMatch(form, /style=/, 'the honeypot is hidden by a class, not an inline style the policy refuses');
});

test('the line under the form says what the address is for, who keeps it, and how to leave', () => {
  const html = read();
  const line = html.match(/<p class="signup-line">([\s\S]*?)<\/p>/)[1];
  assert.match(line, /nothing else/);
  assert.match(line, /The author keeps it, in Amazon Web Services in the EU/);
  assert.match(line, /link to leave/);
  assert.match(line, /<a href="\/privacy\/">/);
});

test('the privacy page says what the list shows to be true', () => {
  const html = read('privacy');
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /Amazon SES, in a region in the EU/);
  assert.match(text, /seven days/);
  assert.match(text, /not even a code made from it/);
  assert.match(text, /No script runs on the site, no third party sets a cookie/);
  assert.doesNotMatch(html, /name="robots"/, 'the privacy page may be indexed');
});

test('the four pages are not indexed, say their one thing, and link on', () => {
  const says = { sent: /A message is on its way/, invalid: /not understood/, confirmed: /on the list/, left: /off the list/ };
  for (const [name, path] of Object.entries(listPaths)) {
    const html = read(...path.split('/').filter(Boolean));
    assert.match(html, /<meta name="robots" content="noindex"/, `${name} is not indexed`);
    assert.match(html, says[name], `${name} says its line`);
    assert.match(html, /<a href="\/#signup">/);
    assert.match(html, /<a href="\/privacy\/">/);
  }
});

test('no page has a script, an inline style or anything from another host but the author’s own', () => {
  for (const file of [...allPages(dist), ...allPages(distClosed)]) {
    const html = readFileSync(file, 'utf8');
    assert.doesNotMatch(html, /<script/i, `${file} has no script`);
    assert.doesNotMatch(html, /\sstyle\s*=/i, `${file} has no inline style`);
    assert.doesNotMatch(html, /<(iframe|object|embed)/i);
    assert.doesNotMatch(
      html,
      /<link[^>]*rel="(stylesheet|icon|preload|prefetch|modulepreload)"[^>]*href="(https?:)?\/\//i,
      `${file} loads no stylesheet or icon from another host`,
    );
    assert.doesNotMatch(html, /<(img|source|video|audio)[^>]*src="(https?:)?\/\//i, `${file} loads no media from another host`);
  }
});

test('the policy lets the form post to the list’s origin and nothing script-like', () => {
  const headers = readFileSync(join(siteDir, 'public', '_headers'), 'utf8');
  const csp = headers.match(/Content-Security-Policy: (.+)/)[1];
  const directive = (name) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `));
  const origin = new URL(listAction).origin;
  assert.ok(directive('form-action').split(' ').slice(1).includes(origin), 'form-action names the list');
  // 'self' is there because the list answers with a redirect to this site, and a browser checks
  // the policy again for the redirect.
  assert.deepEqual(directive('form-action').split(' ').slice(1).sort(), [origin, "'self'"].sort());
  assert.ok(!directive('script-src'), 'no script is allowed');
  assert.match(directive('default-src'), /'none'/);
});

test('the links resolve, with the switch on and off', () => {
  assert.deepEqual(checkLinks(dist), []);
  assert.deepEqual(checkLinks(distClosed), []);
});

// The switch off: the state of the source in this pull request.

const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the switch is one value beside the list’s address, and the source holds it off', () => {
  const source = readFileSync(join(siteDir, 'src/lib/list.ts'), 'utf8');
  assert.match(source, /^export const listOpen = false;$/m, 'the source holds the signup off');
  assert.equal(source.match(/^export const listOpen\b/gm).length, 1, 'one switch');
  assert.ok(source.indexOf('listFormAction =') < source.indexOf('listOpen ='), 'beside the address');
});

test('turning the switch on changes src/lib/list.ts and no other file', () => {
  const list = (dir) => {
    const walk = (d) =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        SKIP.has(e.name) ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)],
      );
    return walk(dir).map((f) => f.slice(dir.length + 1));
  };
  const files = list(siteDir).filter((f) => !f.startsWith('test/'));
  const changed = files.filter((f) => readFileSync(join(siteDir, f), 'utf8') !== readFileSync(join(openSource, f), 'utf8'));
  assert.deepEqual(changed, ['src/lib/list.ts']);
});

test('switch off: the first page has no form, no field and no button, and one line says the list is not open', () => {
  const html = readClosed();
  assert.doesNotMatch(html, /<form/i);
  assert.doesNotMatch(html, /<input/i);
  assert.doesNotMatch(html, /<button/i);
  assert.doesNotMatch(html, /<label/i);
  assert.doesNotMatch(html, /class="signup-line"/);
  const line = html.match(/<p class="signup-closed">([^<]*)<\/p>/)[1];
  assert.match(line, /not open yet/);
  assert.match(line, /Nothing is collected/);
  assert.match(html, /id="signup"/, 'the place the other pages link to stays');
});

test('switch off: the rest of the hero is as it is with the switch on', () => {
  const hero = (html) => html.match(/<section class="hero wrap">([\s\S]*?)<div class="signup"/)[1];
  assert.equal(hero(readClosed()), hero(read()));
  const after = (html) => html.slice(html.indexOf('</section>'));
  assert.equal(after(readClosed()), after(read()), 'everything below the hero is the same');
});

test('switch off: no page holds a form that posts to the list, and none links to one', () => {
  const host = new URL(listAction).host;
  for (const file of allPages(distClosed)) {
    const html = readFileSync(file, 'utf8');
    assert.doesNotMatch(html, /<form/i, `${file} has no form`);
    assert.doesNotMatch(html, new RegExp(`(href|src|action)="[^"]*${host.replace(/\./g, '\\.')}`), `${file} links nowhere to the list`);
  }
});

test('switch off: the privacy page opens by saying the list is not open and no address is collected', () => {
  const html = readClosed('privacy');
  const article = html.match(/<article[\s\S]*?<\/article>/)[0];
  const firstLines = textOf(article.slice(0, article.indexOf('<section')));
  assert.match(firstLines, /not open yet/);
  assert.match(firstLines, /no address is collected/);
  const text = textOf(html);
  assert.match(text, /Amazon SES, in a region in the EU/, 'the rest still says what will happen to an address');
  assert.match(text, /seven days/);
  assert.match(text, /not even a code made from it/);
});

test('switch off: the four pages the list sends a visitor to are still built, and link on', () => {
  for (const path of Object.values(listPaths)) {
    const html = readClosed(...path.split('/').filter(Boolean));
    assert.match(html, /<a href="\/#signup">/);
    assert.match(html, /<a href="\/privacy\/">/);
  }
});

test('switch on: the texts of the closed state are not on the pages', () => {
  assert.doesNotMatch(read(), /not open yet/);
  assert.doesNotMatch(read('privacy'), /not open yet/);
});

test('the line shown in place of the form is a text of the language, and the page runs no script', () => {
  const en = readFileSync(join(siteDir, 'src/i18n/texts/en.ts'), 'utf8');
  assert.match(en, /closed: '[^']*not open yet[^']*'/, 'kept with the texts');
  for (const file of ['src/components/Home.astro', 'src/components/Privacy.astro', 'src/layouts/Base.astro']) {
    assert.doesNotMatch(readFileSync(join(siteDir, file), 'utf8'), /not open yet/, `${file} holds no sentence`);
  }
  for (const file of allPages(distClosed)) assert.doesNotMatch(readFileSync(file, 'utf8'), /<script/i);
});
