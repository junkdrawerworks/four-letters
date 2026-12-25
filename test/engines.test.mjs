// The engines behind the instruments, at the edges the chapters let a reader reach. These are the checks
// that came out of fuzzing every figure a control can be dragged or typed to, kept here so a later change
// does not have to find them again.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCP, GROUPING, REPORTING_FLOOR, consistentWith, groupsIn } from '../js/shared-cm.js';
import { compare } from '../js/codons.js';
import { HBB } from '../js/genes.js';

// The bench in chapter 2: the reader can delete the letter under the cursor and insert an A before it, as
// many times as they like, so these are the sequences compare() actually has to answer for.
const GENE = HBB.cds;
const del = (i, k) => GENE.slice(0, i) + GENE.slice(i + k);
const ins = (i, k) => GENE.slice(0, i) + 'A'.repeat(k) + GENE.slice(i);

test('a whole number of codons that reads a stop into the join is reported as a stop', () => {
  // The frame surviving is not the whole story: three letters put in at letter 29 of the bench's gene leave
  // twenty-one codons and a protein of ten, because a stop turns up at the join. compare() called that
  // 'inframe', and chapter 2 then said one amino acid was missing over a strip that had lost half of them.
  const stopped = compare(GENE, ins(28, 3));
  assert.equal(stopped.after.join(''), 'MVHLTPEEK*');
  assert.equal(stopped.kind, 'nonsense', 'a stop in the join is a stop, whatever the frame did');
  assert.equal(stopped.at, 9, 'and it arrived at protein position 10');

  // Deleting six letters at 46 does the same thing, from the other direction.
  assert.equal(compare(GENE, del(46, 6)).kind, 'nonsense');

  // An in-frame edit that does not reach a stop is still in frame.
  assert.equal(compare(GENE, ins(5, 3)).kind, 'inframe');
  assert.equal(compare(GENE, del(5, 6)).kind, 'inframe');
  assert.equal(compare(GENE, del(GENE.length - 3, 3)).kind, 'inframe');
});

test('nothing shared is not a match list', () => {
  // Chapter 6's box and slider both go down to 0, and twenty-six rows of the Shared cM Project record a
  // pair who shared nothing detectable. `cm >= r.min` let every one of them through, so one drag to the
  // left-hand end answered "27 recorded relationships shared 0 cM" and ranked them on curves whose
  // averages exclude exactly those zeros. 0 cM is the absence of a match, not a reading of one.
  assert.equal(REPORTING_FLOOR, 7, 'the figure js/meiosis.js works to, so chapters 5 and 6 agree');
  for (let cm = 0; cm < REPORTING_FLOOR; cm++) {
    assert.deepEqual(consistentWith(cm), [], `${cm} cM is under every reporting floor`);
  }
  // And the floor is a floor, not a hole: the figure itself still reads.
  assert.ok(consistentWith(REPORTING_FLOOR).length > 0, 'nothing should be lost at the floor itself');
});

test('an in-frame change says how many codons went, and which way', () => {
  // Chapter 2 words its verdict off this count. Without it the bench asserted three letters and one amino
  // acid missing for every in-frame edit, so three taps of "Put one in" read "Three letters went, so the
  // reading frame survived and only one amino acid is missing" over a protein that had grown by one.
  const three = compare(GENE, ins(5, 3));
  assert.equal(three.codons, 1, 'three letters in is one codon added');
  assert.equal(three.after.length, three.before.length + 1);

  const six = compare(GENE, del(5, 6));
  assert.equal(six.codons, -2, 'six letters out is two codons gone');
  assert.equal(six.after.length, six.before.length - 2);

  // Every in-frame edit the bench can reach, both directions: the count is the length change in codons and
  // it agrees with what happened to the protein.
  for (let i = 0; i < GENE.length; i++) {
    for (let k = 3; k <= 12; k += 3) {
      for (const [what, seq] of [['out', i + k <= GENE.length ? del(i, k) : null], ['in', ins(i, k)]]) {
        if (seq === null) continue;
        const r = compare(GENE, seq);
        if (r.kind !== 'inframe') continue;                 // a stop in the join is its own verdict
        const want = what === 'in' ? k / 3 : -k / 3;
        assert.equal(r.codons, want, `${k} letters ${what} at ${i}`);
        assert.equal(r.after.length - r.before.length, want, `${k} letters ${what} at ${i}: protein`);
      }
    }
  }
});

test('the shares add up at every figure a reader can reach', () => {
  // 0 to the top of the input, one at a time: a non-empty answer is always a share of one, always sorted,
  // and never contains a relationship whose own recorded range does not reach the figure.
  let empty = 0;
  for (let cm = 0; cm <= 3720; cm++) {
    const hits = consistentWith(cm);
    if (!hits.length) { empty++; continue; }
    const total = hits.reduce((s, h) => s + h.share, 0);
    assert.ok(Math.abs(total - 1) < 1e-9, `${cm} cM: shares summed to ${total}`);
    for (let i = 1; i < hits.length; i++) assert.ok(hits[i - 1].share >= hits[i].share, `${cm} cM: unsorted`);
    for (const h of hits) assert.ok(cm >= h.min && cm <= h.max, `${cm} cM: ${h.rel} does not reach it`);
  }
  assert.equal(empty, REPORTING_FLOOR, 'the only empty figures in range are the ones under the floor');
});

test('the count of distances never drops a relationship that is in the list', () => {
  // groupsIn() filters out rows with no grouping, and thirteen rows had none, so the chapter's headline
  // count was short at 1,231 figures — including its own first preset, where a parent and a full sibling
  // were reported as one distance. Every row carries a grouping now; this holds that.
  for (const r of SCP) assert.ok(GROUPING[r.grp], `${r.rel}: grouping ${r.grp} has no caption`);
  for (let cm = REPORTING_FLOOR; cm <= 3720; cm++) {
    const hits = consistentWith(cm);
    assert.equal(groupsIn(hits).length, new Set(hits.map(h => h.grp)).size, `${cm} cM: a row was dropped`);
    assert.ok(groupsIn(hits).length > 0, `${cm} cM: ${hits.length} relationships and no distances`);
  }
});
