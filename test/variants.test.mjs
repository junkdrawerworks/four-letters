// Chapter 3's scale is in copies of a letter, and its prose is sometimes about people. The two readings of
// one frequency are nearly a factor of two apart for anything common, and reading one as the other is the
// easiest mistake on the page to make — it was made three times.

import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS, BIGGER, carriers } from '../js/variants.js';
import { SOURCES } from '../js/sources.js';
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

test('the CCR5 lesson claims no count, and carries a source', () => {
  // It said "The two people considered cured of HIV were both given marrow from donors with two copies",
  // uncited. The count had moved on, and the "both" was wrong: Sáez-Cirión et al. 2024 report a durable
  // remission after a transplant from a wild-type CCR5 donor, and open by counting five earlier cures
  // with homozygous donors. A count on this page goes stale, so the lesson does not give one.
  const v = VARIANTS.find(x => x.rs === 'rs333');
  const lesson = v.lesson.replace(/\s+/g, ' ');
  assert.doesNotMatch(lesson, /\b(two|three|four|five|six|seven|eight|nine|ten|\d+) people\b/i,
    'a count of cured people will be out of date before anyone notices');
  assert.doesNotMatch(lesson, /\bboth\b/, 'and "both" was the part that was actually wrong');
  assert.ok(v.cites?.includes('saez-cirion-2024'), 'the claim about donors needs its source');
});

test('every tile in the “not one letter” card carries its own source', () => {
  // The card closes chapter 3 with four tiles, and only the height one was cited. The other three gave a
  // chromosome length, two Huntington's thresholds, a frequency and a copy-number range off no source at
  // all, and two of those numbers were wrong: chromosome 21 is 45 million letters, not 50, and the
  // published AMY1 range is 2–18, not 2–17.
  for (const b of BIGGER) {
    assert.ok(b.cites?.length, `"${b.name}" has no source`);
    for (const key of b.cites) assert.ok(SOURCES[key], `"${b.name}" cites ${key}, which is not a source`);
  }
  const htt = BIGGER.find(b => /stutter/.test(b.name));
  // The thresholds and the frequency are the guideline's and Kay's; they are the whole claim of the tile.
  assert.ok(htt.cites.includes('losekoot-2013') && htt.cites.includes('kay-2016'));
  // And it stays a population statement: nothing here reads a repeat count back at the person reading it.
  assert.doesNotMatch(`${htt.what} ${htt.lesson}`, /\byou\b|your|age of onset/i,
    'chapter 3 teaches variants, it does not report them');
});
