// The signup (the form, the line under it, the privacy page and the four pages the list
// redirects to) against what the list's README says it expects, and against the site's own rules:
// no script, no inline style, nothing from another host.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks } from '../scripts/check-links.mjs';

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const listReadme = readFileSync(join(siteDir, '..', 'list', 'README.md'), 'utf8');
const SKIP = new Set(['node_modules', 'dist', '.astro']);

let work;
let dist;

before(() => {
  work = mkdtempSync(join(tmpdir(), 'themaestro-signup-test-'));
  cpSync(siteDir, work, {
    recursive: true,
    filter: (src) => !SKIP.has(src.slice(siteDir.length + 1).split('/')[0]),
  });
  symlinkSync(join(siteDir, 'node_modules'), join(work, 'node_modules'), 'dir');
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

const read = (...p) => readFileSync(join(dist, ...p, 'index.html'), 'utf8');
const allPages = (dir = dist) =>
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
  for (const file of allPages()) {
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

test('the links resolve', () => {
  assert.deepEqual(checkLinks(dist), []);
});
