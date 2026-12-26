// The decay table is Allentoft's, typed in by hand, and the chapter makes claims out of it in prose.
// These tests check the table behaves like the physics it came from, and that the prose's numbers are
// the table's numbers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ITEMS, METHODS, HALF_LIFE, LADDER, CELL_PG, AGES, survives, band, BANDS }
  from '../js/evidence.js';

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

// The third dial. The card used to report a half-life and stop there, leaving the question the chapter is
// built around — can you still read a thing that has been in the ground this long — to be done in the
// reader's head with an exponent. These are the arithmetic behind the sentence that answers it.

test('the decay is first-order: one half-life halves it, two quarter it', () => {
  for (const h of [30, 1200, 158000]) {
    assert.equal(survives(0, h), 1, 'nothing has gone before any time has passed');
    assert.ok(Math.abs(survives(h, h) - 0.5) < 1e-12, `one half-life at ${h} is not a half`);
    assert.ok(Math.abs(survives(2 * h, h) - 0.25) < 1e-12, `two half-lives at ${h} is not a quarter`);
    assert.ok(survives(10 * h, h) < 0.002, `ten half-lives at ${h} should be all but gone`);
  }
});

test('the bands cover every share there is, and descend', () => {
  assert.equal(BANDS.at(-1).at, 0, 'the last band has to catch everything left');
  for (let i = 1; i < BANDS.length; i++) {
    assert.ok(BANDS[i].at < BANDS[i - 1].at, `band ${i} does not sit below the one above it`);
  }
  for (const b of BANDS) {
    assert.ok(b.say && b.range, 'a band with nothing to say');
    // The answer is a band, never a figure: no band may read as a single number.
    assert.doesNotMatch(b.range, /^\s*\d+(\.\d+)?%/, `"${b.range}" reads as one figure`);
  }
  for (const share of [0, 0.0005, 0.005, 0.05, 0.3, 0.7, 0.95, 0.995, 1]) {
    assert.ok(band(share), `no band holds ${share}`);
    assert.ok(share >= band(share).at, `${share} landed in a band above it`);
  }
});

test('every setting of the three dials lands somewhere, and longer never looks better', () => {
  for (let t = 0; t < HALF_LIFE.temps.length; t++) {
    for (let L = 0; L < HALF_LIFE.lengths.length; L++) {
      const half = HALF_LIFE.years[t][L];
      let last = 1;
      for (const years of AGES) {
        const share = survives(years, half);
        assert.ok(share >= 0 && share <= 1, `${years} y at ${HALF_LIFE.temps[t]}°C gives ${share}`);
        assert.ok(share <= last, `${years} y left more behind than the setting before it`);
        assert.ok(band(share), `${years} y at ${HALF_LIFE.temps[t]}°C, ${HALF_LIFE.lengths[L]} bp: no band`);
        last = share;
      }
    }
  }
});

test('the dial opens on the chapter’s own exhibit, and on an answer worth reading', () => {
  // 5 °C, 500 letters, 40 years: the petrous bone in the table above, in a temperate grave, read by a
  // method that wants what the standard forensic test wants. If this ever came out "Effectively none" the
  // card would open by contradicting the row it was built from.
  assert.deepEqual(AGES.slice(0, 2), [20, 40], 'the first two settings are the two buried bones above');
  for (let i = 1; i < AGES.length; i++) assert.ok(AGES[i] > AGES[i - 1], 'the ages should ascend');
  for (const [id, y] of [['femur', 20], ['petrous', 40]]) {
    assert.match(ITEMS.find(i => i.id === id).name, new RegExp(`buried ${y} years`),
      `the ${id} row no longer says ${y} years, so the dial no longer matches the table`);
  }
  const half = HALF_LIFE.years[HALF_LIFE.temps.indexOf(5)][HALF_LIFE.lengths.indexOf(500)];
  assert.equal(band(survives(40, half)).say, 'Most of them');
  // And the warm end of the same dial is the other half of the lesson.
  const warm = HALF_LIFE.years[HALF_LIFE.temps.indexOf(25)][HALF_LIFE.lengths.indexOf(500)];
  assert.equal(band(survives(20, warm)).say, 'More than half of them');
  assert.equal(band(survives(100, warm)).say, 'A few in every hundred');
  assert.equal(band(survives(10000, warm)).say, 'Effectively none');
});

test('the two sites the card quotes are the paper’s own, and differ enough to be worth quoting', () => {
  // Allentoft et al. 2012: "The average molecular half-lives for DNA in bones from PV and Rosslea were
  // 506 years and 389 years, respectively", at three sites less than 5 km apart. The card uses the pair
  // to say that where a thing lay matters as much as how long, beside the 38.6% of the difference between
  // bones that their age explained.
  const { sites, sitesKm, halfLife, explained } = HALF_LIFE.measured;
  assert.deepEqual(sites, [506, 389]);
  assert.equal(sitesKm, 5);
  assert.ok(sites[0] < halfLife && sites[1] < halfLife, 'both sites sit under the whole set’s average');
  assert.ok(sites[0] / sites[1] > 1.2, 'two sites this alike would not be worth quoting');
  assert.ok(explained < 0.4, 'the caveat rests on age explaining under 40% of it');
});
