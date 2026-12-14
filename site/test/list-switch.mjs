// The one switch of the signup, `listOpen` in src/lib/list.ts, set in a copy of the site so that
// a test can build the page in either state without touching the source. The source holds it
// off until the list answers; a test that needs the form turns it on in its copy.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Sets `listOpen` in the copy of the site at `dir`; fails if the line is not there. */
export function setListOpen(dir, open) {
  const file = join(dir, 'src/lib/list.ts');
  const source = readFileSync(file, 'utf8');
  const line = /^export const listOpen = (true|false);$/m;
  if (!line.test(source)) throw new Error('src/lib/list.ts has no `export const listOpen = …;` line');
  writeFileSync(file, source.replace(line, `export const listOpen = ${open};`));
}
