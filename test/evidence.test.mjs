// The decay table is Allentoft's, typed in by hand, and the chapter makes claims out of it in prose.
// These tests check the table behaves like the physics it came from, and that the prose's numbers are
// the table's numbers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ITEMS, METHODS, HALF_LIFE, LADDER, CELL_PG } from '../js/evidence.js';

test('every item names a method the page can describe, and a sane amount of DNA', () => {
  assert.ok(ITEMS.length >= 8);
  const ids = new Set();
  for (const i of ITEMS) {
    assert.ok(METHODS[i.method], `${i.name}: unknown method ${i.method}`);
    assert.ok(i.yieldPg[0] > 0 && i.yieldPg[0] < i.yieldPg[1], `${i.name}: bad yield range`);
    assert.ok(i.note.length > 60, `${i.name}: no explanation`);
    assert.ok(!ids.has(i.id), `${i.id}: duplicate id`);
    ids.add(i.id);
  }
});

test('every method says both what it can answer and what it cannot', () => {
  for (const [k, m] of Object.entries(METHODS)) {
    assert.ok(m.answers && m.answers.length > 10, `${k}: no answer`);
    assert.ok(m.cant && m.cant.length > 10, `${k}: no limit — a method with no limit is a sales pitch`);
  }
});

test('a rootless hair holds less than a cell’s worth of DNA, which is the whole problem', () => {
  const hair = ITEMS.find(i => i.id === 'hair-wgs');
  assert.ok(hair.yieldPg[1] < CELL_PG * 10, 'a hair should be in the picogram range');
  const blood = ITEMS.find(i => i.id === 'blood');
  assert.ok(blood.yieldPg[0] > hair.yieldPg[1] * 10, 'a bloodstain should dwarf it');
});

test('the decay table behaves like chemistry: colder lasts longer, shorter lasts longer', () => {
  const { temps, lengths, years, gone } = HALF_LIFE;
  assert.equal(years.length, temps.length);
  for (const row of years) assert.equal(row.length, lengths.length);
  // Temperatures are listed warmest first, so each row down should last longer.
  for (let L = 0; L < lengths.length; L++) {
    for (let t = 1; t < temps.length; t++) {
      assert.ok(temps[t] < temps[t - 1], 'temperatures should descend');
      assert.ok(years[t][L] > years[t - 1][L], `${lengths[L]} bp: colder did not last longer`);
    }
  }
  // Lengths ascend, and a longer stretch needs every bond in it, so it goes first.
  for (let t = 0; t < temps.length; t++) {
    for (let L = 1; L < lengths.length; L++) {
      assert.ok(years[t][L] < years[t][L - 1], `${temps[t]}°C: a longer fragment should go sooner`);
    }
  }
  for (let t = 1; t < temps.length; t++) assert.ok(gone[t] > gone[t - 1]);
});

test('the chapter’s headline comparison is the table’s own arithmetic', () => {
  const { temps, lengths, years } = HALF_LIFE;
  const warm = temps.indexOf(25);
  const cold = temps.indexOf(-5);
  const long = lengths.indexOf(500);
  assert.equal(years[warm][long], 30, 'a 500-letter stretch at 25 °C');
  assert.equal(years[cold][long], 9500, 'the same stretch at −5 °C');
  const factor = years[cold][long] / years[warm][long];
  assert.ok(factor > 300 && factor < 330, `the chapter says about 300-fold; the table says ${factor}`);
});

test('no amount of cold brings back a dinosaur', () => {
  // The coldest column's ceiling is where the average fragment is one letter long. Non-avian dinosaurs
  // died out about 66 million years ago, so the ceiling has to fall well short of that.
  assert.ok(HALF_LIFE.gone.at(-1) < 66e6 / 5, 'the ceiling should be far short of the Cretaceous');
});

test('the sensitivity ladder runs from a visible stain to a few cells', () => {
  assert.ok(LADDER.length >= 4);
  assert.match(LADDER[0].when, /1980s/);
  assert.equal(LADDER.at(-1).when, 'today');
});

test('the rootless-hair card carries Kapp’s figures and no others', async () => {
  // Kapp et al. 2026 is a 50-volunteer methods study. The card credited it with "1,437,366 usable
  // positions from one 5 cm hair in a real case" naming a woman 43 years on; the paper has no such number
  // and no casework in it. It also said "387 sequencing runs" where the paper says "This generated a
  // total of 387 libraries".
  const hair = ITEMS.find(i => i.id === 'hair-wgs');
  const chapter = (await readFile(new URL('../js/chapters/a-hair.js', import.meta.url), 'utf8'))
    .replace(/\s+/g, ' ');
  for (const text of [hair.note.replace(/\s+/g, ' '), chapter]) {
    assert.doesNotMatch(text, /1,?437,?366/, 'a number that is not in the paper is back');
    assert.doesNotMatch(text, /sequencing runs/, 'the paper counts libraries, not sequencing runs');
  }
  // What the paper does say, and what the card is allowed to claim.
  assert.match(hair.note, /387 libraries/);
  assert.match(hair.note, /Fifty volunteers/);
  assert.match(hair.rate, /99\.4%/);
  assert.ok(chapter.includes('2.18×') && chapter.includes('387 libraries'));
  // Taking the invented casework tile out left the card saying nobody had used this outside a lab. The
  // paper's own conclusions say otherwise, and say what they have limited it to, so the card says both.
  assert.match(chapter, /investigative leads for criminal investigations/);
  assert.match(chapter, /violent crime cases, and the DNA of people who have died/);
});
