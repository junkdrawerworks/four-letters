// The chapters point at each other in the prose, and those mentions are links now (js/contents.js,
// chapterLink). A link is the one thing in the writing that can rot without anybody noticing: rename a
// chapter and the sentence still reads perfectly while the link goes nowhere. So the wiring is checked
// here the way citations are checked in test/sources.test.mjs — both directions, out of the source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHAPTERS } from '../js/contents.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'js');
const chapterDir = join(root, 'chapters');

// Comments are not prose: they talk about chapter 2's class names and chapter 5's meiosis all day, and
// none of that is on the page. Whole-line // comments only, so a URL mid-line survives.
const prose = text => text
  .replace(/<!--[\s\S]*?-->/g, '')
  .split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

const files = (await readdir(chapterDir)).filter(f => f.endsWith('.js')).sort();
const byId = new Map(CHAPTERS.map(c => [c.id, c]));
// Which chapter file belongs to which entry in the list: the module names are the ids.
const chapterOf = file => byId.get(basename(file, '.js'));

const sources = new Map();
for (const f of files) sources.set(f, prose(await readFile(join(chapterDir, f), 'utf8')));

// Every chapterLink('id', …) in a file, as the id it names.
const linksIn = text => [...text.matchAll(/chapterLink\(\s*'([^']+)'/g)].map(m => m[1]);
// Every "chapter 6" or "Chapter 6" left in the prose, as the number it names.
const mentionsIn = text => [...text.matchAll(/[Cc]hapter (\d)\b/g)].map(m => Number(m[1]));

test('every file in js/chapters is a chapter the list knows about', () => {
  assert.equal(files.length, CHAPTERS.length);
  for (const f of files) assert.ok(chapterOf(f), `js/chapters/${f} is not in the chapter list`);
});

test('no chapter links to one that does not exist, or to itself', () => {
  for (const [f, text] of sources) {
    for (const id of linksIn(text)) {
      assert.ok(byId.has(id), `js/chapters/${f} links to "${id}", which is not a chapter`);
      assert.notEqual(id, chapterOf(f).id, `js/chapters/${f} links to itself`);
    }
  }
});

test('a chapter named by number in the prose is a chapter you can get to', () => {
  for (const [f, text] of sources) {
    const linked = new Set(linksIn(text).map(id => Number(byId.get(id).n)));
    for (const n of new Set(mentionsIn(text))) {
      assert.equal(n, Number(n), 'a mention that is not a number');
      assert.ok(linked.has(n),
        `js/chapters/${f} tells the reader about chapter ${n} and gives them no way to get there`);
    }
  }
});

test('chapter 9 ends by linking back to all eight chapters before it', () => {
  // Its opening sentence names them — a molecule, a code, a variant, a species, a meiosis, a match list,
  // a hair, a face — which is the only place in the piece the whole argument is listed at once.
  const linked = linksIn(sources.get('your-own.js'));
  for (const c of CHAPTERS.slice(0, 8)) {
    assert.ok(linked.includes(c.id), `chapter 9's recap does not reach "${c.title}"`);
  }
});
