// The README counts things: eight steps, fifteen variants, seventeen species, four burial temperatures.
// Nothing compared those counts against the data, and one of them was wrong — it called the fifteen
// variants "single-letter changes" when two of them are deletions, three letters and thirty-two. The
// chapter itself was careful and said only "fifteen that have been studied closely enough to say what".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { VARIANTS } from '../js/variants.js';
import { SPECIES } from '../js/species.js';
import { HALF_LIFE } from '../js/evidence.js';
import { _test as thread } from '../js/chapters/thread.js';

const readme = (await readFile(new URL('../README.md', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
const says = phrase => assert.ok(readme.includes(phrase), `the README should say “${phrase}”`);

test('the counts in the README are the counts in the data', () => {
  assert.equal(thread.STOPS.length, 8);
  says('Eight steps from a person to a base pair');
  assert.equal(VARIANTS.length, 15);
  says('Fifteen real variants');
  says('fifteen real variants, and their population frequencies');
  // SPECIES holds the seventeen we are compared against; humans are not one of its rows.
  assert.equal(SPECIES.length, 17);
  assert.ok(!SPECIES.some(s => /^(You|Human)/i.test(s.name)), 'the table is what we are compared against');
  says('seventeen other species');
  assert.equal(HALF_LIFE.temps.length, 4);
  says('four burial temperatures');
});

test('the README does not call all fifteen variants one-letter changes', () => {
  // Thirteen are one base swapped for another; CFTR F508del is three letters deleted and CCR5-Δ32 is
  // thirty-two, which the data says in the entries themselves.
  const oneLetter = VARIANTS.filter(v => /\b[ACGT]→[ACGT]$/.test(v.change));
  const deletions = VARIANTS.filter(v => /letters deleted$/.test(v.change));
  assert.equal(oneLetter.length + deletions.length, VARIANTS.length, 'a variant is neither one nor the other');
  assert.equal(deletions.length, 2);
  assert.equal(oneLetter.length, 13);
  says('thirteen of them a single letter');
  assert.ok(!readme.includes('single-letter changes'), 'the README calls the deletions single-letter changes');
});
