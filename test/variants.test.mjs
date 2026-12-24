// Chapter 3's scale is in copies of a letter, and its prose is sometimes about people. The two readings of
// one frequency are nearly a factor of two apart for anything common, and reading one as the other is the
// easiest mistake on the page to make — it was made three times.

import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS, carriers } from '../js/variants.js';
import { FREQ } from '../js/frequencies.js';

test('carriers() turns a frequency of copies into a share of people', () => {
  assert.equal(carriers(0), 0, 'a letter nobody carries');
  assert.equal(carriers(1), 1, 'a letter everybody carries twice');
  // Hardy–Weinberg: one copy (2pq) plus two copies (q²).
  for (const af of [0.001, 0.05, 0.2841225, 0.4, 0.9]) {
    const hw = 2 * af * (1 - af) + af * af;
    assert.ok(Math.abs(carriers(af) - hw) < 1e-12, `${af}: should be 2pq + q²`);
    // And always more people than copies, which is the whole reason the helper exists.
    assert.ok(carriers(af) > af, `${af}: more people carry it than the frequency says`);
  }
});

test('the BRCA2 synonymous variant is the trap, so pin both readings of it', () => {
  // The card prints the copy frequency; the two sentences beside it are about people. They said "three
  // people in ten" — the copy frequency, with "copies" changed to "people".
  const af = FREQ.rs1801406.af;
  assert.equal(Math.round(af * 100), 28, 'the copy frequency gnomAD reports');
  assert.equal(Math.round(carriers(af) * 100), 49, 'the share of people with at least one copy');
  const v = VARIANTS.find(x => x.rs === 'rs1801406');
  assert.doesNotMatch(v.lesson, /three in ten|three people in ten/i,
    'the lesson read the allele frequency as a headcount');
});

test('no variant lesson quotes a share of people that is really the allele frequency', () => {
  // A lesson is data, so it cannot compute; if one states a percentage of people, that percentage must not
  // be the frequency of copies wearing the wrong label.
  for (const v of VARIANTS) {
    const f = FREQ[v.rs];
    if (!f || f.absent || !v.lesson) continue;
    const asFreq = `${Math.round(f.af * 100)}%`;
    const claimsPeople = /\b(people|person|carriers?|of us)\b/i.test(v.lesson);
    if (claimsPeople && v.lesson.includes(asFreq)) {
      assert.fail(`${v.rs}: the lesson says ${asFreq} about people, which is its copy frequency`);
    }
  }
});
