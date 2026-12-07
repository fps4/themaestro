import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkLinks } from '../scripts/check-links.mjs';

function site(files) {
  const dir = mkdtempSync(join(tmpdir(), 'themaestro-links-'));
  for (const [name, body] of Object.entries(files)) {
    const file = join(dir, name);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, body);
  }
  return dir;
}

test('a site whose internal links resolve passes', () => {
  const dir = site({
    'index.html': '<a href="/other/">x</a><a href="#top" >y</a><h1 id="top">t</h1><a href="https://example.org/nowhere">z</a>',
    'other/index.html': '<a href="/#top">back</a><link href="/style.css">',
    'style.css': 'a{}',
  });
  assert.deepEqual(checkLinks(dir), []);
  rmSync(dir, { recursive: true, force: true });
});

test('a broken internal link or fragment is reported', () => {
  const dir = site({
    'index.html': '<a href="/missing/">x</a><a href="#nope">y</a><a href="/other/#nope">z</a>',
    'other/index.html': '<p>other</p>',
  });
  const problems = checkLinks(dir);
  assert.equal(problems.length, 3, problems.join('\n'));
  rmSync(dir, { recursive: true, force: true });
});
