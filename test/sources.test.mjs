// Every number on the site carries its source. This checks the wiring: a chapter can't cite a source that
// isn't there, and a source that holds nothing up doesn't sit in the list going stale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from '../js/sources.js';
import { CHAPTERS } from '../js/contents.js';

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

test('every stop in chapter 1 carries a source under it', async () => {
  // Chapter 1 renders one source line per stop out of SRC_FOR, and a stop missing from it renders nothing
  // at all — silently, because `?? ''`. The cheek cell had no entry for months, and the two stops that did
  // have one shared a fact sheet that carries none of their figures.
  const text = await readFile(join(root, 'chapters', 'thread.js'), 'utf8');
  const stops = [...text.matchAll(/id: '([a-z]+)', size:/g)].map(m => m[1]);
  assert.equal(stops.length, 8, 'chapter 1 is eight stops');
  const block = text.match(/const SRC_FOR = \{([\s\S]*?)\n\};/)[1];
  for (const id of stops) {
    assert.match(block, new RegExp(`\\n\\s*${id}: cite\\(`), `chapter 1's "${id}" stop shows no source`);
  }
});

// Which chapter cites which source. sources.html groups the list by it and nothing in a browser can
// read the chapters' source to work it out, so each entry carries it and this keeps it true. A data file
// is counted as the chapter that renders it: three of them hold citations, and each belongs to one
// chapter. A fourth would fail here rather than quietly go uncounted.
const RENDERED_BY = { 'variants.js': 'one-letter', 'evidence.js': 'a-hair', 'phenotype.js': 'a-face' };

test('every source says which chapters cite it, and is right', async () => {
  const order = CHAPTERS.map(c => c.id);
  const real = new Map(Object.keys(SOURCES).map(k => [k, new Set()]));
  for (const file of await allJs(root)) {
    const name = file.slice(root.length + 1);
    const where = name.startsWith('chapters' + sep) ? name.slice(9, -3) : RENDERED_BY[name];
    const text = await readFile(file, 'utf8');
    const keys = [];
    for (const pattern of [/cite\(([^)]*)\)/g, /cites:\s*\[([^\]]*)\]/g]) {
      for (const m of text.matchAll(pattern)) for (const k of m[1].matchAll(/'([^']+)'/g)) keys.push(k[1]);
    }
    if (!keys.length) continue;
    assert.ok(where, `js/${name} cites sources and nothing says which chapter renders it`);
    assert.ok(order.includes(where), `js/${name} is filed under "${where}", which is not a chapter`);
    for (const k of keys) real.get(k)?.add(where);
  }
  for (const [key, s] of Object.entries(SOURCES)) {
    const want = order.filter(id => real.get(key).has(id));
    assert.deepEqual(s.in, want,
      `"${key}" says it is cited in [${s.in}]; it is cited in [${want}]. Set in: `
      + `[${want.map(id => `'${id}'`).join(', ')}] in js/sources.js.`);
  }
});

test('every source says what it is and where it is', () => {
  for (const [key, s] of Object.entries(SOURCES)) {
    assert.ok(s.what?.length > 12, `${key} needs a readable description`);
    assert.match(s.url ?? '', /^https:\/\//, `${key} needs an https URL`);
  }
});
