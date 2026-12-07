// Checks the internal links of a built site: every href and src that points inside the
// site must name a file that exists, and every #fragment must name an id on its page.
// External links (https://...) are not fetched: the check runs offline and needs no network.
//
// Usage: node scripts/check-links.mjs [dist]

import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative, dirname, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : extname(e.name) === '.html' ? [p] : [];
  });
}

function attributes(html) {
  const out = [];
  const re = /\s(href|src)\s*=\s*("([^"]*)"|'([^']*)')/gi;
  let m;
  while ((m = re.exec(html))) out.push(m[3] ?? m[4]);
  return out;
}

function ids(html) {
  const out = new Set();
  const re = /\sid\s*=\s*("([^"]*)"|'([^']*)')/gi;
  let m;
  while ((m = re.exec(html))) out.add(m[2] ?? m[3]);
  return out;
}

/** The file a path inside the site is served from, or undefined. */
function target(root, path) {
  const file = join(root, path);
  if (existsSync(file) && statSync(file).isFile()) return file;
  const index = join(file, 'index.html');
  if (existsSync(index)) return index;
  return undefined;
}

export function checkLinks(distDir) {
  const root = resolve(distDir);
  if (!existsSync(root)) return [`${distDir} does not exist: build the site first`];
  const problems = [];
  const files = htmlFiles(root);
  if (files.length === 0) problems.push(`${distDir} holds no page`);
  const cache = new Map();
  const read = (f) => {
    if (!cache.has(f)) cache.set(f, readFileSync(f, 'utf8'));
    return cache.get(f);
  };

  for (const file of files) {
    const pageUrl = '/' + relative(root, file).split('\\').join('/');
    const html = read(file);
    for (const raw of attributes(html)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('//')) continue; // external, mailto:, ...
      const [pathPart, fragment] = raw.split('#');
      let dest = file;
      if (pathPart !== '') {
        const url = new URL(pathPart.split('?')[0], 'http://site.invalid' + pageUrl);
        const found = target(root, decodeURIComponent(url.pathname));
        if (!found) {
          problems.push(`${pageUrl}: ${raw} does not exist`);
          continue;
        }
        dest = found;
      }
      if (fragment && extname(dest) === '.html' && !ids(read(dest)).has(fragment)) {
        problems.push(`${pageUrl}: ${raw} names no id on ${relative(root, dest)}`);
      }
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] ?? 'dist';
  const problems = checkLinks(dir);
  if (problems.length > 0) {
    console.error(`Broken internal links in ${dir}:`);
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`Internal links in ${dir}: all resolve.`);
}
