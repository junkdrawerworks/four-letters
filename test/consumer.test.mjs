// The last chapter does arithmetic in front of the reader, so the arithmetic has to be right, and its
// centimorgan figures have to be the same ones chapter 6 uses rather than numbers typed in twice.

import { test } from 'node:test';
import assert from 'node:assert/strict';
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
  assert.ok(REACH.police < REACH.total * 0.05, 'and the pool police can search is under a twentieth of it');
  assert.ok(REACH.police < REACH.enough, 'which leaves it below what the model said was enough');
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
