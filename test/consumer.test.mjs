// The last chapter does arithmetic in front of the reader, so the arithmetic has to be right, and its
// centimorgan figures have to be the same ones chapter 6 uses rather than numbers typed in twice.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { TESTS, DATABASES, REACH, relatives, FOUND, PANEL, DELETION, GENOME_BP } from '../js/consumer.js';
import { SCP } from '../js/shared-cm.js';

test('a family of one child has no siblings, cousins, nieces or nephews', () => {
  const only = relatives(1);
  const names = only.map(r => r.rel);
  assert.ok(names.includes('Parents') && names.includes('Grandparents'));
  for (const gone of ['Siblings', 'Aunts and uncles', 'First cousins', 'Second cousins']) {
    assert.ok(!names.includes(gone), `an only child in a tree of only children has no ${gone}`);
  }
  assert.equal(only.reduce((s, r) => s + r.n, 0), 7, '2 parents, 1 child, 4 grandparents');
});

test('the tree counts are the combinatorics, not a guess', () => {
  for (const k of [2, 3, 4]) {
    const r = Object.fromEntries(relatives(k).map(x => [x.rel, x.n]));
    assert.equal(r.Parents, 2);
    assert.equal(r.Grandparents, 4);
    assert.equal(r.Children, k);
    assert.equal(r.Siblings, k - 1);
    // Two grandparent couples; each had k children, one of whom is your parent.
    assert.equal(r['Aunts and uncles'], 2 * (k - 1));
    assert.equal(r['First cousins'], 2 * (k - 1) * k);
    // Four great-grandparent couples; each had k children, one of whom is your grandparent.
    assert.equal(r['Second cousins'], 4 * (k - 1) * k * k);
  }
  const totals = [1, 2, 3, 4].map(k => relatives(k).reduce((s, x) => s + x.n, 0));
  assert.deepEqual(totals, [7, 41, 141, 343]);
  for (let i = 1; i < totals.length; i++) assert.ok(totals[i] > totals[i - 1]);
});

test('every relationship carries a centimorgan figure chapter 6 would recognise', () => {
  const avgs = new Set(SCP.map(r => r.avg));
  for (const r of relatives(3)) {
    assert.ok(avgs.has(r.cm), `${r.rel}: ${r.cm} cM is not any Shared cM Project average`);
  }
  // And closer relatives must share more than further ones, all the way down the list.
  const rows = relatives(3);
  const order = ['Parents', 'Siblings', 'Grandparents', 'First cousins', 'Second cousins'];
  const cm = order.map(name => rows.find(r => r.rel === name).cm);
  for (let i = 1; i < cm.length; i++) assert.ok(cm[i] < cm[i - 1], `${order[i]} should share less`);
});

test('the three kinds of test are in order, and the array really is a thousandth', () => {
  for (let i = 1; i < TESTS.length; i++) assert.ok(TESTS[i].bp > TESTS[i - 1].bp);
  const array = TESTS.find(t => t.id === 'array');
  assert.ok(array.bp / GENOME_BP < 0.001, 'an array reads under a thousandth of the genome');
  assert.equal(TESTS.at(-1).bp, GENOME_BP, 'whole-genome means whole');
  for (const t of TESTS) assert.ok(t.how.length > 60 && t.limit.length > 60, `${t.name}: thin`);
});

test('the grid can show the array at all', () => {
  // Ten thousand cells; if the array rounded to zero the chapter's central picture would be blank.
  const lit = Math.round((TESTS[0].bp / GENOME_BP) * 10000);
  assert.ok(lit >= 1 && lit <= 5, `the array should light a couple of cells, not ${lit}`);
});

test('the databases are listed largest first, and the largest are the closed ones', () => {
  for (let i = 1; i < DATABASES.length; i++) {
    assert.ok(DATABASES[i].kits <= DATABASES[i - 1].kits, 'largest first');
  }
  assert.equal(DATABASES[0].police, false, 'the biggest is closed to police');
  assert.equal(DATABASES[1].police, false);
  const open = DATABASES.filter(d => d.police).reduce((s, d) => s + d.kits, 0);
  assert.ok(open < DATABASES[0].kits / 5, 'the searchable pool is a small fraction of the biggest alone');
});

test('chapter 9’s paragraph says “the three largest are closed”, so three of them must be', () => {
  // The sentence under the bar chart counts the closed rows in words. A word can't be derived from the
  // data the way a figure can, so the data has to be held to the word instead: if a database opens, or
  // another closed one is added, this fails and the sentence gets rewritten with it.
  const closed = DATABASES.filter(d => !d.police);
  assert.equal(closed.length, 3, 'three closed to police — chapter 9 says “the three largest”');
  assert.deepEqual(closed, DATABASES.slice(0, 3), 'and they have to be the three largest, in that order');
});

test('the kit total under the chart is the chart added up', () => {
  // Chapter 9 prints the five rows and then a total in the next paragraph. They were typed in separately
  // once, and disagreed by 3.6 million on one screen.
  const sum = DATABASES.reduce((s, d) => s + d.kits, 0);
  assert.equal(REACH.total, sum, 'REACH.total must be the rows added up, not a number of its own');
  // Both places the chapter rounds it for the reader have to land on the same million.
  assert.equal((REACH.total / 1e6).toFixed(0), (sum / 1e6).toFixed(0));
});

test('the reach figures carry the chapter’s point: passed in total, not in practice', () => {
  // Erlich et al. 2018 (Science 362, 690–694) projected “a database size of ~3 million U.S. individuals
  // of European descent (2% of the adults of this population)”. Chapter 6 prints the 2% from the same
  // sentence, so if this drifts the two chapters start disagreeing about one paper.
  assert.equal(REACH.enough, 3_000_000, 'the 2018 projection is three million, not a rounder number');
  assert.ok(REACH.total > REACH.enough * 10, 'the 2018 threshold has been passed many times over');
  assert.ok(REACH.policeDbs < REACH.total * 0.1, 'the databases police may search hold a tenth of the kits');
});

test('the pool police may search is the open rows added up, not a number of its own', () => {
  // It was a typed-in 2,000,000 called what police "can actually search", which no source supports: the
  // searchable share is not published, and the public estimates for GEDmatch alone run 200,000 to 700,000.
  // The site now states the ceiling, which is countable, so the ceiling has to be the count: both chapters
  // print this one figure, and a kit count that moves has to move it.
  const open = DATABASES.filter(d => d.police).reduce((s, d) => s + d.kits, 0);
  assert.equal(REACH.policeDbs, open, 'REACH.policeDbs must be the searchable rows added up');
  assert.ok(REACH.policeDbs > 0 && REACH.policeDbs < REACH.total, 'and some of the kits, not all of them');
  assert.ok(!('police' in REACH), 'the unsourced “what police can actually search” figure is gone');
});

test('the survey numbers are shares, and the disruptive one is the small one', () => {
  const counts = ['n', 'notParentN'];
  for (const [k, v] of Object.entries(FOUND)) {
    if (counts.includes(k)) continue;
    assert.ok(v > 0 && v < 1, `${k} should be a fraction`);
  }
  assert.ok(FOUND.learned > FOUND.newThing, 'more people found a relative than found a surprise');
  assert.ok(FOUND.notParent < 0.05, 'and the hardest discovery is the rarest — say so, do not inflate it');
  // The head count is the paper's own, not the rounded share times the sample: 646, not 696.
  assert.ok(FOUND.notParentN < FOUND.n * FOUND.notParent, 'the count is the paper\'s, not the share rounded up');
  assert.equal(Math.round((FOUND.notParentN / FOUND.n) * 100), Math.round(FOUND.notParent * 100));
  assert.ok(PANEL.after.samples > PANEL.before.samples && PANEL.after.regions > PANEL.before.regions);
});

test('the deletion list starts with the thing that does work', () => {
  assert.equal(DELETION[0].a, 'Yes.');
  assert.ok(DELETION.length >= 4);
  const kept = DELETION.slice(1).filter(d => /not|no\b|only if/i.test(d.a));
  assert.ok(kept.length >= 3, 'the rest of the list is what deletion does not reach');
});

// Chapter 9's grid: ten thousand squares, and how many of them each test lights. The lit ones used to be
// the first N, so the array's two sat jammed in the corner of the canvas and targeted sequencing's 875
// filled eight and three-quarter solid rows across the top — one contiguous slab, which is the opposite
// of what the chapter's own text says a test reads. The count is the whole point of the picture, so
// spreading them must not cost a single cell.
const { litCells } = await import('../js/chapters/your-own.js');
const countOf = t => Math.round((t.bp / GENOME_BP) * 10000);

test('every test lights exactly as many of the ten thousand squares as its share', () => {
  for (const t of TESTS) {
    const want = countOf(t);
    const on = litCells(want);
    assert.equal(on.reduce((s, v) => s + v, 0), want, `${t.name} lights the wrong number of squares`);
  }
});

test('the lit squares are spread across the grid, not filled from the corner', () => {
  // Targeted sequencing: 875 squares. Filled from index 0 they are nine rows and nothing below; spread,
  // every row of the hundred has one or two, and no column is empty either.
  const many = litCells(countOf(TESTS.find(t => t.id === 'targeted')));
  const rows = new Set(), cols = new Set();
  let run = 0, longest = 0;
  for (let i = 0; i < 10000; i++) {
    if (!many[i]) { run = 0; continue; }
    rows.add(Math.floor(i / 100));
    cols.add(i % 100);
    longest = Math.max(longest, ++run);
  }
  assert.equal(rows.size, 100, `the lit squares reach ${rows.size} of the 100 rows`);
  assert.equal(cols.size, 100, `the lit squares reach ${cols.size} of the 100 columns`);
  assert.ok(longest <= 2, `${longest} lit squares run together, which reads as one piece of genome`);

  // The array: two squares. They must not share a row or a column, and neither may be in the corner.
  const few = litCells(countOf(TESTS.find(t => t.id === 'array')));
  const at = [...few.keys()].filter(i => few[i]);
  assert.equal(at.length, 2);
  assert.notEqual(Math.floor(at[0] / 100), Math.floor(at[1] / 100), 'both lit squares are in one row');
  assert.notEqual(at[0] % 100, at[1] % 100, 'both lit squares are in one column');
  for (const i of at) assert.ok(i > 100, `a lit square is in the top row of the grid, at the edge of the card`);
});

test('whole-genome sequencing lights all ten thousand, and nothing lights none', () => {
  assert.equal(litCells(10000).reduce((s, v) => s + v, 0), 10000);
  assert.equal(litCells(0).reduce((s, v) => s + v, 0), 0);
  assert.equal(litCells(1).reduce((s, v) => s + v, 0), 1);
});

test('the same squares light every visit', () => {
  for (const n of [2, 875, 4321]) {
    assert.deepEqual([...litCells(n)], [...litCells(n)]);
  }
});

test('the closing paragraph’s two metres is the whole set, not one strand', async () => {
  // The last factual sentence of the nine chapters used to read "The strand in one of your cells is two
  // metres long and two nanometres wide", which attaches the figure to a single molecule. Two metres is
  // the 46 of them laid end to end: 3.2 billion letters, two copies of each, at the 0.34 nm per letter
  // chapter 1's helix is drawn to. The longest single one, chromosome 1 at 248 million letters, is 8.4 cm.
  const metres = bp => bp * 0.34e-9;
  assert.ok(Math.abs(metres(GENOME_BP * 2) - 2) < 0.2, 'a diploid genome end to end is about two metres');
  assert.ok(metres(248e6) < 0.1, 'the longest single molecule is under ten centimetres');
  const ch9 = (await readFile(new URL('../js/chapters/your-own.js', import.meta.url), 'utf8'))
    .replace(/\s+/g, ' ');
  const ch1 = (await readFile(new URL('../js/chapters/thread.js', import.meta.url), 'utf8'))
    .replace(/\s+/g, ' ');
  assert.ok(ch1.includes('two metres of DNA folded'),
    'chapter 1 no longer states the figure chapter 9 calls back to');
  const says = ch9.match(/[^.]*two metres[^.]*\./g) ?? [];
  assert.equal(says.length, 1, 'chapter 9 should state the two-metre figure exactly once');
  assert.doesNotMatch(says[0], /\bstrand\b|\bmolecule\b|\bchromosome\b|\bhelix\b/,
    `two metres is the whole set, not one of them: ${says[0]}`);
  assert.match(says[0], /end to end/, 'and it is two metres only laid end to end');
});

test('the family rows come back furthest-last, which is what the headline reads', () => {
  // The headline over the table takes its reach off the last row — "out to second cousins", "out to
  // grandparents" — so the order has to mean that. Every row carries its Shared cM Project average, and
  // they have to fall from the top of the list to the bottom at every setting of the dial.
  for (const k of [1, 2, 3, 4]) {
    const rows = relatives(k);
    for (let i = 1; i < rows.length; i++) {
      assert.ok(rows[i].cm <= rows[i - 1].cm,
        `${k} per couple: ${rows[i].rel} (${rows[i].cm} cM) is listed after ${rows[i - 1].rel} (${rows[i - 1].cm} cM)`);
    }
    assert.ok(rows.at(-1).n > 0, 'the last row has to be a relative the tree actually has');
  }
  assert.equal(relatives(1).at(-1).rel, 'Grandparents', 'an only-child tree reaches grandparents and stops');
  assert.equal(relatives(2).at(-1).rel, 'Second cousins');
});

test('chapter 9’s two bare numbers carry sources now', async () => {
  // "About one American in five has done it" sat in the intro with nothing behind it, and the family tile
  // quoted centimorgan averages without saying whose. The poll had been in the registry crediting a card
  // that took nothing from it; this is the sentence that needs it.
  const chapter = await readFile(new URL('../js/chapters/your-own.js', import.meta.url), 'utf8');
  const intro = chapter.slice(chapter.indexOf('<p class="intro">'));
  assert.match(intro.slice(0, intro.indexOf('<section')), /cite\('yougov-2025'\)/,
    'the one-in-five claim needs the poll it comes from');
  const family = chapter.slice(chapter.indexOf('The counts are the arithmetic'));
  assert.match(family.slice(0, 400), /cite\('shared-cm-v4'\)/,
    'the centimorgan averages need the project they are from');
});

test('a projected kit count is marked as one, wherever it is printed', async () => {
  // The chart's footnote carried one asterisk, GEDmatch's, although by the same count Ancestry's 30
  // million is the same kind of number: the post says Ancestry "will be at 30 million DNA kits 'any day
  // now'" and that it projects GEDmatch "at about 2.2 million". Either both are marked or the footnote is
  // telling the reader that one of them is a company figure when it is not.
  const chapter = await readFile(new URL('../js/chapters/your-own.js', import.meta.url), 'utf8');
  const foot = chapter.slice(chapter.indexOf('Kits, not people'));
  const note = foot.slice(0, foot.indexOf('</p>')).replace(/\s+/g, ' ');
  assert.ok(note.includes('*'), 'the footnote no longer explains the asterisk');
  for (const d of DATABASES) {
    assert.equal(note.includes(d.name), Boolean(d.est),
      `${d.name}: the footnote and the est flag disagree about whether its figure is a projection`);
  }
  assert.ok(DATABASES.some(d => d.est) && DATABASES.some(d => !d.est),
    'the asterisk only says anything if some rows carry it and some do not');
});

test('chapters 6 and 9 give each database one size', async () => {
  // Chapter 6's picker described Ancestry as "more than 28 million DNA profiles" while chapter 9's chart
  // of the same count showed 30.0 million, four screens apart and about the same company. The picker's
  // sizes are prose, so the figure in them is read back out and held to the chart.
  const { DATABASES: PICKER } = await import('../js/case.js');
  const SAME = { 'GEDmatch PRO': 'GEDmatch', FamilyTreeDNA: 'FamilyTreeDNA', Ancestry: 'AncestryDNA' };
  const charted = new Map(DATABASES.map(d => [d.name, d]));
  for (const d of PICKER) {
    const also = charted.get(SAME[d.name]);
    if (!also) continue;  // 23andMe is described in the picker without a figure.
    const m = d.size.match(/([\d.]+)\s*million/);
    assert.ok(m, `${d.name}: the picker gives no figure to check against the chart`);
    assert.equal(Number(m[1]), Number((also.kits / 1e6).toFixed(1)),
      `${d.name}: the picker says ${m[1]} million and chapter 9 charts ${(also.kits / 1e6).toFixed(1)}`);
  }
});
