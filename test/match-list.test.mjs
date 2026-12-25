// The Shared cM Project table is typed in by hand, so these tests are mostly about catching a typo in it,
// plus the two claims the chapter makes out loud: that a number never names one relationship, and that
// relationships the same distance through the family cannot be told apart at all.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCP, SCP_SUBMITTED, SCP_ANALYSED, GROUPING, consistentWith, groupsIn } from '../js/shared-cm.js';
import { MATCHES, FILTERS, START_POOL, DATABASES } from '../js/case.js';

test('the project’s two counts are the report’s two counts, and chapters 5 and 6 share them', () => {
  // The report gives 59,714 submissions made and 55,418 in the 48 relationships it analyses. Chapter 5 said
  // "60,000 comparisons" and chapter 6 "55,418 comparisons", with the same words after the number, so the
  // site described one dataset two sizes. Both chapters read these now.
  assert.equal(SCP_SUBMITTED, 59_714, 'submissions made to the project, 4 March 2015 to 8 July 2019');
  assert.equal(SCP_ANALYSED, 55_418, 'of those, in the 48 relationships the report analyses');
  assert.ok(SCP_ANALYSED < SCP_SUBMITTED, 'curation only ever removes');
  assert.equal(SCP.length, 48, 'and there are 48 relationships here to match');
  // The rows come to less again, and the report does not say why: nothing may add the column up and call
  // the answer the dataset.
  const summed = SCP.reduce((s, r) => s + r.n, 0);
  assert.ok(summed < SCP_ANALYSED && summed > SCP_ANALYSED * 0.99,
    `the printed rows come to ${summed}, which is close to but not ${SCP_ANALYSED}`);
});

test('every row of the table is internally consistent', () => {
  assert.equal(SCP.length, 48, 'the report analysed 48 relationships');
  for (const r of SCP) {
    assert.ok(r.min <= r.avg, `${r.rel}: min above avg`);
    assert.ok(r.avg <= r.max, `${r.rel}: avg above max`);
    assert.ok(r.sd > 0, `${r.rel}: no spread`);
    assert.ok(r.n > 0, `${r.rel}: no submissions`);
  }
  // Every row with min = 0 is one where a real pair shared nothing detectable — from third cousins out.
  const zeros = SCP.filter(r => r.min === 0);
  assert.ok(zeros.length > 20, 'most distant relationships should have a recorded zero');
  assert.ok(zeros.every(r => r.avg > 0), 'averages exclude the zeros, so none should be zero');
  // And every row has its meiosis distance. Thirteen of them had none — a parent and the twelve
  // cousins past the fourth — which groupsIn() silently dropped, so the headline count was short
  // wherever one of them was in the list. See the grouping test below for what holds the values.
  for (const r of SCP) {
    assert.ok(Number.isInteger(r.grp) && r.grp >= 0, `${r.rel}: no meiosis grouping`);
    assert.ok(GROUPING[r.grp], `${r.rel}: grouping ${r.grp} has no plain-words caption`);
  }
});

test('relationships in one meiosis grouping share an expected amount, which is why they are confusable', () => {
  const byGroup = new Map();
  for (const r of SCP) {
    if (!byGroup.has(r.grp)) byGroup.set(r.grp, []);
    byGroup.get(r.grp).push(r);
  }
  assert.equal(byGroup.size, 18, 'one step apart to eighteen, with nothing in between missing');
  assert.deepEqual([...byGroup.keys()].sort((a, b) => a - b), [...Array(18).keys()]);
  for (const [g, rows] of byGroup) {
    const exp = new Set(rows.map(r => r.exp));
    assert.equal(exp.size, 1, `grouping ${g} has more than one expected value`);
  }
  // The report's expectation column only covers a full sibling out to a fourth cousin, so for the
  // groups past it the check that two relationships really are the same distance is their published
  // averages: within a group they have to agree, and from one group to the next they have to fall.
  const avgs = g => byGroup.get(g).map(r => r.avg);
  for (const [g, rows] of byGroup) {
    const lo = Math.min(...avgs(g)), hi = Math.max(...avgs(g));
    assert.ok(hi <= lo * 1.35,
      `grouping ${g} spans ${lo}–${hi} cM on average: ${rows.map(r => r.rel).join(', ')}`);
  }
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  for (let g = 1; g < byGroup.size; g++) {
    assert.ok(mean(avgs(g)) < mean(avgs(g - 1)),
      `grouping ${g} averages more than ${g - 1}, so one of them is in the wrong place`);
  }
});

test('a parent and a full sibling are two different distances, not one', () => {
  // The chapter's own first preset. 2,613 cM is a full sibling's average and inside a parent's range,
  // and those are one step and two steps apart — the one distinction in the whole table that everybody
  // already knows is real. The page said "1 genuinely different distance" because the parent row, like
  // twelve far-cousin rows, carried no grouping at all and groupsIn() dropped it.
  const hits = consistentWith(2613);
  assert.deepEqual(hits.map(h => h.rel).sort(), ['Full sibling', 'Parent / child']);
  assert.deepEqual(groupsIn(hits), [0, 1]);
  // And the low end, where the twelve far cousins live: 0 cM used to claim four distances over
  // twelve ungrouped rows, 73 cM six. Neither may count fewer groups than it has rows reaching.
  for (const cm of [7, 11, 22, 73, 100, 2400, 3400]) {
    const h = consistentWith(cm);
    assert.equal(groupsIn(h).length, new Set(h.map(r => r.grp)).size,
      `${cm} cM: a row was dropped from the count`);
    assert.ok(groupsIn(h).length > 0, `${cm} cM: ${h.length} relationships and no distances`);
  }
});

test('a shared-cM figure never names one relationship', () => {
  for (const cm of [218, 141, 96, 73, 433, 866]) {
    const hits = consistentWith(cm);
    assert.ok(hits.length > 1, `${cm} cM resolved to a single relationship`);
  }
  // The chapter's case turns on 218 cM. It should be ambiguous across several distances, not just names.
  const at218 = consistentWith(218);
  assert.ok(at218.length >= 10, `218 cM: only ${at218.length} relationships`);
  assert.ok(groupsIn(at218).length >= 3, '218 cM should span several distances through the family');
});

test('the ranking is a share of one, ordered, and only over relationships that recorded the figure', () => {
  const hits = consistentWith(229);
  const total = hits.reduce((s, h) => s + h.share, 0);
  assert.ok(Math.abs(total - 1) < 1e-9, `shares summed to ${total}`);
  for (let i = 1; i < hits.length; i++) assert.ok(hits[i - 1].share >= hits[i].share, 'out of order');
  for (const h of hits) assert.ok(229 >= h.min && 229 <= h.max, `${h.rel} does not reach 229`);
  // Second cousin averages 229 and is the commonest relationship in that part of the table, so it should
  // come out on top. Before the submission-count weighting, a half great-great-aunt did — on 34 submissions
  // against 4,172, purely because so few of them were recorded that the curve came out narrow.
  assert.equal(hits[0].rel, 'Second cousin');
  const rare = hits.find(h => h.rel.startsWith('Half great-great-aunt'));
  assert.ok(rare && rare.share < hits[0].share / 10, 'a 34-submission relationship should not outrank it');
});

test('the extremes behave', () => {
  assert.deepEqual(consistentWith(4000), [], 'nothing shares more than a parent');
  const parent = consistentWith(3600);
  assert.equal(parent.length, 1);
  assert.equal(parent[0].rel, 'Parent / child');
});

test('the case list is a plausible one: ordered, led by a second cousin, two clusters', () => {
  for (let i = 1; i < MATCHES.length; i++) {
    assert.ok(MATCHES[i - 1].cm >= MATCHES[i].cm, 'match list out of order');
    assert.ok(MATCHES[i].seg < MATCHES[i].cm, 'longest segment cannot exceed the total');
  }
  const top = consistentWith(MATCHES[0].cm).map(h => h.rel);
  assert.ok(top.includes('Second cousin'), 'the top match should be in second-cousin territory');
  for (const k of ['A', 'B']) {
    assert.ok(MATCHES.filter(m => m.cluster === k).length >= 2, `cluster ${k} needs two matches to anchor`);
  }
});

test('exactly two of the four databases could be searched', () => {
  assert.equal(DATABASES.filter(d => d.allows).length, 2);
  assert.equal(DATABASES.length, 4);
});

test('the narrowing falls monotonically to one person', () => {
  let last = START_POOL;
  for (const f of FILTERS) {
    assert.ok(f.to < last, `${f.id} did not reduce the pool`);
    if (f.cuts != null) assert.ok(f.cuts > 0 && f.cuts < 1);
    last = f.to;
  }
  assert.equal(FILTERS.at(-1).to, 1);
});

test('only the steps Erlich gives a percentage for show one', () => {
  // The paper publishes 57%, 91% and "halve". For year of birth it publishes no percentage, only that the
  // four facts together leave "just one to two individuals". A fourth percentage was on the page, worked
  // backwards from 16 → 1, under two lines saying the percentages were the paper's.
  const withPct = FILTERS.filter(f => f.cuts != null);
  assert.deepEqual(withPct.map(f => f.id), ['place', 'age', 'sex'], 'three published percentages, no more');
  assert.deepEqual(withPct.map(f => f.cuts), [0.57, 0.91, 0.5], 'and they are the paper’s own');
  const last = FILTERS.at(-1);
  assert.equal(last.cuts, null, 'the year-of-birth step has no published percentage');
  assert.ok(last.shows && last.toText, 'so it has to say what the paper does say instead');
  // Each published percentage has to land on the count the next step starts from, or the chapter is doing
  // arithmetic the paper would not recognise.
  let n = START_POOL;
  for (const f of withPct) {
    n = Math.round(n * (1 - f.cuts));
    assert.ok(Math.abs(n - f.to) <= 1, `${f.id}: ${f.cuts} of ${START_POOL} does not reach ${f.to}`);
    n = f.to;
  }
});
