// Every number on the site carries its source. This checks the wiring: a chapter can't cite a source that
// isn't there, and a source that holds nothing up doesn't sit in the list going stale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from '../js/sources.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'js');

async function allJs(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await allJs(path));
    else if (entry.name.endsWith('.js')) out.push(path);
  }
  return out;
}

test('every source is real, and every citation points at one', async () => {
  const cited = new Set();
  for (const file of await allJs(root)) {
    const text = await readFile(file, 'utf8');
    // Both ways a source gets used: cite('key') written out, and a data file's `cites: ['key']`, which a
    // chapter spreads into cite() at render time.
    for (const pattern of [/cite\(([^)]*)\)/g, /cites:\s*\[([^\]]*)\]/g]) {
      for (const m of text.matchAll(pattern)) {
        for (const k of m[1].matchAll(/'([^']+)'/g)) cited.add(k[1]);
      }
    }
  }
  for (const key of cited) assert.ok(SOURCES[key], `a chapter cites "${key}", which is not in sources.js`);
  for (const key of Object.keys(SOURCES)) assert.ok(cited.has(key), `sources.js has "${key}", which nothing cites`);
});

test('every source says what it is and where it is', () => {
  for (const [key, s] of Object.entries(SOURCES)) {
    assert.ok(s.what?.length > 12, `${key} needs a readable description`);
    assert.match(s.url ?? '', /^https:\/\//, `${key} needs an https URL`);
  }
});
