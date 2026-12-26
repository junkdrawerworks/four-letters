// The Shared cM Project table is typed in by hand, so these tests are mostly about catching a typo in it,
// plus the two claims the chapter makes out loud: that a number never names one relationship, and that
// relationships expected to share the same amount cannot be told apart at all, however far apart in the
// family they sit.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCP, SCP_SUBMITTED, SCP_ANALYSED, stepsApart, stepsAway, consistentWith, groupsIn, REPORTING_FLOOR }
  from '../js/shared-cm.js';
import { MATCHES, FILTERS, START_POOL, DATABASES } from '../js/case.js';
import { DATABASES as CHARTED } from '../js/consumer.js';
import { MAP, TOTAL_CM, reportedCm } from '../js/genetic-map.js';
import { rng, siblings } from '../js/meiosis.js';
import { markBoth } from '../js/karyo.js';
import { readFile } from 'node:fs/promises';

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
  // And every row has its meiosis grouping, and its own step count. Thirteen had no grouping — a parent and the twelve
  // cousins past the fourth — which groupsIn() silently dropped, so the headline count was short
  // wherever one of them was in the list. See the grouping test below for what holds the values.
  for (const r of SCP) {
    assert.ok(Number.isInteger(r.grp) && r.grp >= 0, `${r.rel}: no meiosis grouping`);
    assert.ok(Number.isInteger(r.steps) && r.steps >= 1, `${r.rel}: no step count`);
  }
});

test('relationships in one meiosis grouping share an expected amount, which is why they are confusable', () => {
  const byGroup = new Map();
  for (const r of SCP) {
    if (!byGroup.has(r.grp)) byGroup.set(r.grp, []);
    byGroup.get(r.grp).push(r);
  }
  assert.equal(byGroup.size, 18, 'eighteen groupings, with nothing in between missing');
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

test('every row’s step count is its own parent-to-child links, not its grouping plus one', () => {
  // A step is one parent-to-child link, and the name of a relationship fixes how many there are: a
  // grandparent is two, an aunt three (up to a grandparent and down again), an Nth cousin 2(N+1), and each
  // "removed" adds one. A half relationship has the same number of links as the full one — it shares one
  // of a couple of ancestors instead of both — so it is not one link further out, and nor is a direct
  // ancestor. The captions were one per grouping and so said both were, which put a wrong number under
  // seventeen of the forty-eight names, a grandparent's included.
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8 };
  const REMOVED = { once: 1, twice: 2, 'three times': 3 };
  const fromName = rel => {
    const name = rel.startsWith('Half ') ? rel.slice(5) : rel;
    if (name === 'Parent / child') return 1;
    if (name === 'Full sibling' || name === 'sibling') return 2;
    if (name === 'Grandparent / grandchild') return 2;
    if (name === 'Great-grandparent / great-grandchild') return 3;
    const aunt = name.match(/^((?:great-)*)aunt \/ uncle \/ niece \/ nephew$/i);
    if (aunt) return 3 + (aunt[1].match(/great-/gi) ?? []).length;
    const cousin = name.match(/^(\w+) cousin(?: (once|twice|three times) removed)?$/i);
    if (cousin) return 2 * (ORD[cousin[1].toLowerCase()] + 1) + (cousin[2] ? REMOVED[cousin[2]] : 0);
    throw new Error(`no rule for ${rel}`);
  };
  for (const r of SCP) assert.equal(r.steps, fromName(r.rel), `${r.rel}: step count`);

  // The seventeen that are closer than their grouping, and nothing else, are the halves and the two
  // ancestors in a direct line. Those are exactly the rows whose DNA halves without a generation added.
  const off = SCP.filter(r => r.steps !== r.grp + 1);
  assert.equal(off.length, 17, `${off.length} rows differ from their grouping plus one, not 17`);
  for (const r of off) {
    assert.equal(r.steps, r.grp, `${r.rel}: closer than its grouping by more than one step`);
    assert.ok(r.rel.startsWith('Half ') || /^Great-grandparent|^Grandparent/.test(r.rel),
      `${r.rel} is neither a half relationship nor a direct ancestor, so it should be grp + 1`);
  }

  // And the group this chapter exists to explain: a grandparent two links away, a half sibling two and an
  // aunt three, all expected to share about 1,700 cM. One group, two distances. The list used to print
  // "three steps apart" under all three, which is the one thing it must not say.
  const g2 = SCP.filter(r => r.grp === 2);
  assert.deepEqual(g2.map(r => r.rel).sort(),
    ['Aunt / uncle / niece / nephew', 'Grandparent / grandchild', 'Half sibling']);
  assert.deepEqual([...new Set(g2.map(r => r.exp))], [1700], 'the report expects them all to share 1,700 cM');
  assert.deepEqual([...new Set(g2.map(r => r.steps))].sort(), [2, 3], 'one grouping, two distances');

  // The lines a reader actually sees, spelled out, each saying why a row sits where it does.
  const said = rel => stepsApart(SCP.find(r => r.rel === rel));
  assert.equal(said('Parent / child'), 'one step apart, in a direct line');
  assert.equal(said('Grandparent / grandchild'), 'two steps apart, in a direct line');
  assert.equal(said('Half sibling'), 'two steps apart, through one shared ancestor instead of two');
  assert.equal(said('Aunt / uncle / niece / nephew'), 'three steps apart');
  assert.equal(said('Half first cousin'), 'four steps apart, through one shared ancestor instead of two');
  assert.equal(said('Eighth cousin'), 'eighteen steps apart');
  // The closing paragraph says the distance in prose rather than as a caption, and one step is singular.
  assert.equal(stepsAway(SCP.find(r => r.rel === 'Parent / child')), 'one step');
  assert.equal(stepsAway(SCP.find(r => r.rel === 'Aunt / uncle / niece / nephew')), 'three steps');
  // Every row has words for its number, out to eighteen: a gap in the list would read "undefined steps".
  for (const r of SCP) assert.match(stepsApart(r), /^[a-z]+ steps? apart(,|$)/, `${r.rel}: ${stepsApart(r)}`);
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
    assert.ok(groupsIn(h).length > 0, `${cm} cM: ${h.length} relationships and no groupings`);
  }
});

test('a shared-cM figure never names one relationship', () => {
  for (const cm of [218, 141, 96, 73, 433, 866]) {
    const hits = consistentWith(cm);
    assert.ok(hits.length > 1, `${cm} cM resolved to a single relationship`);
  }
  // The chapter's case turns on 218 cM. It should be ambiguous across several groupings, not just names.
  const at218 = consistentWith(218);
  assert.ok(at218.length >= 10, `218 cM: only ${at218.length} relationships`);
  assert.ok(groupsIn(at218).length >= 3, '218 cM should span several expected amounts, not only names');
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

test('the recorded scale has no gap in it, which is what the card above it rests on', () => {
  // Chapter 6's answer for a figure with nothing against it says, in one line, the thing the instrument
  // is finally about: above the top of the recorded scale you are not looking at a relative at all. That
  // line is only ever reachable above the scale, because every whole number from the reporting floor to
  // the top of the scale has at least one relationship against it. If a row of the table ever changed
  // and opened a hole in the middle, the card would answer a figure inside the scale with a sentence
  // about identical twins, so the hole has to fail here instead.
  const top = Math.max(...SCP.map(r => r.max));
  assert.equal(top, 3720, 'the top of the recorded scale is a parent and child’s maximum');
  const gaps = [];
  for (let cm = REPORTING_FLOOR; cm <= top; cm++) if (consistentWith(cm).length === 0) gaps.push(cm);
  assert.deepEqual(gaps, [], `${gaps.length} whole figures inside the scale have nothing against them`);
  // And nothing is recorded above it, so the line is right where it is reachable.
  for (const cm of [top + 1, top + 100, 4000]) {
    assert.equal(consistentWith(cm).length, 0, `${cm} cM is above the scale and still lists a relationship`);
  }
  // Below the floor nothing counts as shared at all, which is a different answer again.
  for (let cm = 0; cm < REPORTING_FLOOR; cm++) {
    assert.equal(consistentWith(cm).length, 0, `${cm} cM is below the reporting floor and lists something`);
  }
});

test('a parent and a sibling overlap on the scale, which is what the second card is for', () => {
  // The second instrument answers the one question the first raises: a figure can fit both a parent and
  // a full sibling, and only the shape chooses. It is worth the card only while the two ranges overlap.
  const parent = SCP.find(r => r.rel === 'Parent / child');
  const sibling = SCP.find(r => r.rel === 'Full sibling');
  assert.ok(sibling.max > parent.min, 'a parent and a full sibling no longer overlap at all');
  assert.ok(sibling.max - parent.min > 1000, 'the overlap is no longer a thousand cM wide');
  assert.notEqual(parent.grp, sibling.grp, 'the two are expected to share the same amount after all');
  // And inside it the list really does name both, which is the claim under the picture.
  for (const cm of [parent.min, 2613, 3000, sibling.max]) {
    const names = consistentWith(cm).map(h => h.rel);
    assert.ok(names.includes('Parent / child') && names.includes('Full sibling'),
      `${cm} cM is inside the overlap and the list names ${names.join(', ')}`);
  }
});

test('markBoth cuts the stretches to draw without adding or dropping any of them', () => {
  // The sibling row of chapter 6's picture draws what two siblings share and, inside it, the part they
  // share on both copies at once, which carries the hatch. The cutting must keep the stretches exactly:
  // a bar that quietly gained or lost a few centimorgans would disagree with the figure printed under it.
  const len = segs => segs.reduce((t, s) => t + (s.to - s.from), 0);
  const cases = [
    [[{ from: 0, to: 100 }], [{ from: 20, to: 50 }]],
    [[{ from: 0, to: 100 }], []],
    [[{ from: 0, to: 100 }], [{ from: 0, to: 100 }]],
    [[{ from: 10, to: 40 }, { from: 60, to: 90 }], [{ from: 30, to: 70 }]],
    [[{ from: 0, to: 50 }], [{ from: 40, to: 80 }]],      // an inner stretch running off the end
    [[{ from: 0, to: 60 }], [{ from: 5, to: 15 }, { from: 15, to: 25 }]],   // two that meet
  ];
  for (const [outer, inner] of cases) {
    const cut = markBoth(outer, inner);
    const said = JSON.stringify([outer, inner]);
    assert.ok(Math.abs(len(cut) - len(outer)) < 1e-9, `${said}: the cut pieces come to a different length`);
    for (let i = 1; i < cut.length; i++) {
      assert.ok(cut[i].from >= cut[i - 1].to - 1e-9, `${said}: the cut pieces overlap each other`);
    }
    for (const c of cut) assert.ok(c.to > c.from, `${said}: an empty piece came out of the cut`);
    // What is marked is exactly the part of `outer` that `inner` covers.
    const want = outer.reduce((t, s) => t + inner.reduce(
      (u, b) => u + Math.max(0, Math.min(s.to, b.to) - Math.max(s.from, b.from)), 0), 0);
    assert.ok(Math.abs(len(cut.filter(c => c.both)) - want) < 1e-9,
      `${said}: the hatched part is not the overlap`);
  }
});

test('a parent’s row is the whole genome and a sibling’s is a patchwork of it', () => {
  // The two rows of the picture, as numbers, over enough runs that the claims under them have to hold:
  // a parent and child share every chromosome end to end and nothing twice over, and two siblings share
  // about three quarters of the genome in dozens of pieces, about a quarter of it on both copies.
  assert.equal(Math.round(reportedCm(TOTAL_CM)), 3475, 'a whole genome, as a testing company counts it');
  assert.equal(MAP.length, 22, 'the picture says 22 stretches, one whole chromosome each');
  const rand = rng('match-list-test');
  const len = segs => segs.reduce((t, s) => t + (s.to - s.from), 0);
  let cover = 0, both = 0, pieces = 0, inBand = 0;
  const runs = 300;
  const parent = SCP.find(r => r.rel === 'Parent / child');
  const sibling = SCP.find(r => r.rel === 'Full sibling');
  for (let i = 0; i < runs; i++) {
    const pair = siblings(rand);
    cover += pair.totalCm / TOTAL_CM;
    both += pair.perChr.reduce((t, c) => t + len(c.bothSides), 0) / TOTAL_CM;
    pieces += pair.perChr.reduce((n, c) => n + c.shared.length, 0);
    const cm = Math.round(reportedCm(pair.totalCm));
    if (cm >= parent.min && cm <= sibling.max) inBand++;
    // Every stretch they share on both copies is inside one they share at all, which is what the cutting
    // for the hatch assumes.
    for (const c of pair.perChr) {
      for (const b of c.bothSides) {
        assert.ok(c.shared.some(s => s.from <= b.from + 1e-9 && s.to >= b.to - 1e-9),
          `chromosome ${c.chr}: a both-copies stretch is not inside a shared one`);
      }
    }
  }
  const pct = x => (x / runs) * 100;
  assert.ok(Math.abs(pct(cover) - 75) < 2, `siblings cover ${pct(cover).toFixed(1)}% of the genome, not three quarters`);
  assert.ok(Math.abs(pct(both) - 25) < 2, `${pct(both).toFixed(1)}% is shared on both copies, not a quarter`);
  assert.ok(pieces / runs > 20, `a sibling pair shares ${(pieces / runs).toFixed(0)} stretches, which is not dozens`);
  // Most runs land where the amount cannot choose between a parent and a sibling, which is the card's
  // point; the ones that do not say so on the page instead, so both branches have to be reachable.
  assert.ok(inBand / runs > 0.8, `only ${Math.round((inBand / runs) * 100)}% of pairs land inside the overlap`);
  assert.ok(inBand < runs, 'no run ever falls below the overlap, so the page says so for nothing');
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

test('the “What goes wrong” card credits the three things it rests on', async () => {
  // It was the only card in chapter 6 with no source line at all, and it carries three sourceable claims:
  // the Idaho search that returned four brothers and the one who declined a reference sample, the 7%
  // genotyping error at a tenth of a nanogram with segment matching failing above 1%, and the count of
  // catalogued relationship types.
  const chapter = await readFile(new URL('../js/chapters/match-list.js', import.meta.url), 'utf8');
  const card = chapter.slice(chapter.indexOf('<h3>What goes wrong</h3>'));
  const upToEnd = card.slice(0, card.indexOf('</section>'));
  for (const key of ['kohberger-order-2025', 'zang-2024', 'shared-cm-v4']) {
    assert.ok(upToEnd.includes(`'${key}'`), `the card does not credit ${key}`);
  }
});

test('the database notes state policy, not uncited statistics', () => {
  // The notes render inside the buttons of the case walkthrough, where no source line can follow them,
  // so a figure there is a figure the reader cannot check. FamilyTreeDNA's said "in spring 2020 about 3%
  // of users had" opted out, and no such figure exists that I could find: the published ones are both
  // 2019. Dates and policy belong here; percentages and counts do not.
  for (const d of DATABASES) {
    assert.doesNotMatch(d.note, /\d+\s*(%|per cent)/i, `${d.name}'s note gives a statistic with no source`);
  }
});

// Chapter 6's four databases, named as chapter 9's chart of five names the same companies. Written out
// rather than derived, so renaming one in either chapter fails here instead of quietly dropping it.
const SAME = {
  'GEDmatch PRO': 'GEDmatch',
  FamilyTreeDNA: 'FamilyTreeDNA',
  Ancestry: 'AncestryDNA',
  '23andMe': '23andMe',
};

test('chapters 6 and 9 state one law-enforcement setting per database', async () => {
  // Chapter 6's note read "Opt-OUT, not opt-in: accounts are matchable unless the account holder went and
  // turned it off", while chapter 9's chart of the same companies said police may search FamilyTreeDNA only
  // if you opt in. Both were on the site at once, four screens apart. The company's own current wording
  // settles it: the privacy statement effective 29 July 2025 requires an opt in to Matching and a second
  // one to Investigative Genetic Genealogy Matching, and the help centre calls taking part "entirely
  // voluntary". GEDmatch has required an opt-in since May 2019.
  const charted = new Map(CHARTED.map(d => [d.name, d]));
  for (const d of DATABASES) {
    const name = SAME[d.name];
    assert.ok(name, `chapter 6 lists ${d.name}, which this test has no chapter 9 name for`);
    const also = charted.get(name);
    assert.ok(also, `chapter 9 no longer charts ${name}`);
    assert.equal(d.allows, Boolean(also.police),
      `${d.name}: chapter 6 says searchable ${d.allows}, chapter 9 says ${also.police}`);
    if (also.police === 'opt-in') {
      assert.match(d.note, /opt-in/i, `${d.name}: chapter 9 calls it an opt-in, so chapter 6's note must`);
      assert.doesNotMatch(d.note, /opt[\s-]?out/i,
        `${d.name}: chapter 6's note still calls an opt-in setting an opt-out`);
    }
  }
  // And neither chapter may state the setting without the companies' own pages under it: this is the one
  // claim on the site that a third-party guide is not good enough for, because several of them disagree.
  const ch6 = await readFile(new URL('../js/chapters/match-list.js', import.meta.url), 'utf8');
  const ch9 = await readFile(new URL('../js/chapters/your-own.js', import.meta.url), 'utf8');
  for (const [which, text] of [['chapter 6', ch6], ['chapter 9', ch9]]) {
    for (const key of ['gedmatch-privacy', 'ftdna-privacy', 'ftdna-iggm']) {
      assert.ok(text.includes(`'${key}'`), `${which} states the setting without citing ${key}`);
    }
  }
});

test('the figure cut out of a database note is back, dated, and under a source line', async () => {
  // The note on FamilyTreeDNA used to end "in spring 2020 about 3% of users had" turned police matching
  // off, and nothing published says that, so it was cut and the point was left without a number. The
  // figure that replaces it is the company president's own, from April 2019: 99 per cent of customers
  // stayed in after being given the option to opt out. It cannot go back in the note - a note renders
  // inside a button, where no source line can follow it - so it sits in the step's prose instead, and it
  // has to say which year it belongs to, because the arrangement it describes is not today's.
  const chapter = await readFile(new URL('../js/chapters/match-list.js', import.meta.url), 'utf8');
  const step = chapter.slice(chapter.indexOf("if (s.id === 'upload')"));
  const upload = step.slice(0, step.indexOf("if (s.id === 'matches')"));
  const at = upload.indexOf('99%');
  assert.ok(at > 0, 'the 2019 opt-out figure is not in the step');
  const opens = upload.lastIndexOf('<p class="read">', at);
  const said = upload.slice(opens, upload.indexOf('</p>', at));
  assert.ok(opens > 0 && said.length > 80, 'the figure is not in a paragraph of the step\'s prose');
  assert.ok(said.indexOf('2019') >= 0 && said.indexOf('2019') < said.indexOf('99%'),
    'the paragraph has to name the year before it gives the figure');
  assert.doesNotMatch(said, /\b(now|today|currently|presently)\b/i,
    'and must not read as a count of whose setting is which at the moment');
  assert.ok(upload.includes("'ftdna-2019-optout'"),
    'the step states the figure without the press release it comes from');
  for (const d of DATABASES) {
    assert.ok(!d.note.includes('99'), `${d.name}'s note carries the figure again, where no source can follow it`);
  }
});
