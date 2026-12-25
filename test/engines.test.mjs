// The engines behind the instruments, at the edges the chapters let a reader reach. These are the checks
// that came out of fuzzing every figure a control can be dragged or typed to, kept here so a later change
// does not have to find them again.
//
// The fuzzing itself is not in here, because the suite should not pay for thousands of seeds on every run.
// It was done out of tree and is worth repeating rather than reading: recombine() tiling every chromosome
// with no gap, no overlap and no cM lost over ~15,000 runs; crossover counts against the Poisson model at
// every chromosome length; gamete() conserving 3,346.1 cM; sharedBetween() symmetric, never over the map
// total, never letting a segment under the reporting floor through, never putting a segment outside its
// chromosome; ancestry() conserving twice the map at generations 1 to 12; cousins(n) never exceeding the
// Shared cM Project's recorded maximum. Everything that failed is a test below; nothing else did.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCP, REPORTING_FLOOR, consistentWith, groupsIn } from '../js/shared-cm.js';
import { compare } from '../js/codons.js';
import { HBB } from '../js/genes.js';
import { rng, ancestry, siblings, cousins } from '../js/meiosis.js';
import { MAP, reportedCm } from '../js/genetic-map.js';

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

test('the bench can be emptied a letter at a time without compare() losing its footing', () => {
  // "Take it out" can be pressed until there is nothing left. Below one codon there is no protein to
  // compare, and the lengths stop being a multiple of three on the way down, so every kind the chapter
  // knows how to word has to come back — and nothing may throw.
  const KINDS = new Set(['silent', 'missense', 'nonsense', 'frameshift', 'inframe', 'start-lost', 'stop-lost']);
  for (const where of ['front', 'back']) {
    let seq = GENE;
    while (seq.length > 0) {
      seq = where === 'front' ? seq.slice(1) : seq.slice(0, -1);
      const r = compare(GENE, seq);
      assert.ok(KINDS.has(r.kind), `${seq.length} letters from the ${where}: kind ${r.kind}`);
      assert.ok(Array.isArray(r.after), `${seq.length} letters from the ${where}: no protein`);
      if (r.at !== null) {
        assert.ok(r.at >= 0 && r.at <= Math.max(r.before.length, r.after.length),
          `${seq.length} letters from the ${where}: at ${r.at}`);
      }
      if (r.kind === 'inframe') {
        assert.equal(r.codons, (seq.length - GENE.length) / 3, `${seq.length} letters: codon count`);
      }
    }
    // Three, two, one and none: the last three have no whole codon in them, and the protein is empty.
    for (const n of [3, 2, 1, 0]) {
      const r = compare(GENE, where === 'front' ? GENE.slice(GENE.length - n) : GENE.slice(0, n));
      assert.equal(r.after.length, n === 3 ? 1 : 0, `${n} letters left: protein length`);
    }
  }
});

test('compare() never points at a position that is not in either protein', () => {
  // When the new protein is the old one cut short, nothing in it differs, and findIndex answers -1 — which
  // chapter 2 printed as position 0 and read as after[-1]. Deleting letter 57 of the bench's gene does it
  // (a frameshift past the last whole codon), and so does deleting the last three (an in-frame loss).
  const tail = compare(GENE, del(56, 1));
  assert.equal(tail.kind, 'frameshift');
  assert.equal(tail.at, tail.after.length, 'the first position that is gone, not -1');

  const last = compare(GENE, del(GENE.length - 3, 3));
  assert.equal(last.kind, 'inframe');
  assert.equal(last.at, last.after.length);

  // Every edit the bench can make: `at` is an index into one of the two chains, never negative.
  for (let i = 0; i < GENE.length; i++) {
    for (let k = 1; k <= 12; k++) {
      const seqs = [ins(i, k)];
      if (i + k <= GENE.length) seqs.push(del(i, k));
      for (const seq of seqs) {
        if (seq.length < 3) continue;
        const { at, before, after } = compare(GENE, seq);
        if (at === null) continue;                          // silent has no position, and says so
        assert.ok(at >= 0, `${seq.length} bases: at ${at}`);
        assert.ok(at <= Math.max(before.length, after.length), `${seq.length} bases: at ${at}`);
      }
    }
  }
  // And a letter swapped still points inside the new protein, which is what the bench reads for the name.
  for (const b of ['A', 'C', 'G', 'T']) {
    const r = compare(GENE, GENE.slice(0, 19) + b + GENE.slice(20));
    if (r.at === null) continue;
    assert.ok(r.at >= 0 && r.at < r.after.length, `swap to ${b}: at ${r.at}`);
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

test('the count of expected amounts never drops a relationship that is in the list', () => {
  // groupsIn() filters out rows with no grouping, and thirteen rows had none, so the chapter's headline
  // count was short at 1,231 figures — including its own first preset, where a parent and a full sibling
  // were counted as one grouping. Every row carries a grouping now; this holds that.
  for (const r of SCP) assert.ok(Number.isInteger(r.grp), `${r.rel}: grouping ${r.grp} is not a number`);
  for (let cm = REPORTING_FLOOR; cm <= 3720; cm++) {
    const hits = consistentWith(cm);
    assert.equal(groupsIn(hits).length, new Set(hits.map(h => h.grp)).size, `${cm} cM: a row was dropped`);
    assert.ok(groupsIn(hits).length > 0, `${cm} cM: ${hits.length} relationships and no groupings`);
  }
});

test('a generation of ancestors is never more people than it has room for', () => {
  // ancestry(0) walked no generations, so the two chromosome copies you start with were still labelled 0
  // and 1 — two ancestors present in a generation of 2^0 = 1, and minus one who left nothing. Chapter 5's
  // slider starts at 2, so this was one attribute away from printing "-1 of them left nothing at all
  // (-100%)". One step back is the first generation there is, and that is what 0 now means.
  const zero = ancestry(0, rng('zero'));
  assert.equal(zero.generations, 1);
  assert.equal(zero.total, 2);
  assert.equal(zero.present, 2);
  assert.equal(zero.silent, 0);

  for (let g = 1; g <= 12; g++) {
    const a = ancestry(g, rng(`gen-${g}`));
    assert.equal(a.total, 2 ** g, `${g} back: the tree doubles`);
    assert.ok(a.present > 0 && a.present <= a.total, `${g} back: ${a.present} of ${a.total} present`);
    assert.equal(a.silent, a.total - a.present, `${g} back: present and silent are the whole generation`);
    assert.ok(a.silent >= 0, `${g} back: ${a.silent} silent`);
    for (const who of a.shares.keys()) {
      assert.ok(who >= 0 && who < a.total, `${g} back: ancestor ${who} is outside the generation`);
    }
    // Every piece of the genome belongs to somebody in that generation, so the shares are a whole genome.
    const whole = [...a.shares.keys()].reduce((s, who) => s + a.share(who), 0);
    assert.ok(Math.abs(whole - 1) < 1e-9, `${g} back: shares summed to ${whole}`);
    assert.ok(a.biggest > 0 && a.biggest <= 1, `${g} back: biggest share ${a.biggest}`);
  }
});

test('the simulation lands on the report\'s expected column, not its reported one', () => {
  // Chapter 5 prints the simulation beside the Shared cM Project. The project publishes two columns: `exp`,
  // what inheritance predicts, and `avg`, what people sent in — and for the rows that contain zeros, `avg`
  // is the average among the pairs who matched at all. The engine reproduces `exp`. The chapter used to
  // print it beside `avg` and blame the whole difference on the missing zeros, which at first cousins
  // explains none of it: nobody matches nothing there.
  //
  // The gap to `avg` is held open on purpose below. It is the thing the chapter points at, and an engine
  // "fixed" to close it would be wrong.
  const rand = rng('expected-column');
  const n = 400;
  const avgOf = f => {
    let total = 0, zero = 0;
    for (let i = 0; i < n; i++) { const cm = f(); total += cm; if (!cm) zero++; }
    return { cm: reportedCm(total / n), zero: zero / n };
  };
  const rows = [
    ['Full sibling', () => siblings(rand).totalCm, 0.06],
    ['First cousin', () => cousins(1, 0, rand).totalCm, 0.08],
    ['Second cousin', () => cousins(2, 0, rand).totalCm, 0.12],
    ['Third cousin', () => cousins(3, 0, rand).totalCm, 0.25],
    ['Fourth cousin', () => cousins(4, 0, rand).totalCm, 0.40],
  ];
  for (const [rel, run, tol] of rows) {
    const { exp, avg } = SCP.find(r => r.rel === rel);
    const got = avgOf(run);
    assert.ok(Math.abs(got.cm - exp) <= exp * tol,
      `${rel}: simulated ${got.cm.toFixed(0)} cM against an expected ${exp}`);
    // And the reported average really is the higher of the two, everywhere: that is the chapter's point.
    assert.ok(avg > exp, `${rel}: reported ${avg} is not above expected ${exp}`);
  }

  // The zeros explain the distant end of the gap and not the close end, which is what the caption now says.
  assert.equal(avgOf(() => cousins(1, 0, rand).totalCm).zero, 0, 'first cousins always match');
  assert.ok(avgOf(() => cousins(4, 0, rand).totalCm).zero > 0.4, 'most simulated fourth cousins do not');
});

test('the reporting floor is the whole of the gap between simulated and expected', () => {
  // Chapter 5's caption says the simulated column sits a little under the expected one the further out
  // you go, because it throws away every stretch under the reporting floor, and that without the floor it
  // sits on the expected column. Both halves are claims about the engine, so both are held here.
  //
  // rawCm is the same pairs counted without the floor, so the two numbers in a row come off one run and
  // the difference between them is the floor alone. The count is 2,000 at fourth cousins because that row
  // is skewed: over six seeds at 600 pairs its unfloored mean ran from 13.0 to 15.3 cM, which is noise
  // the size of the effect. At 2,000 the same six seeds ran 13.1 to 13.8.
  const runs = d => (d === 4 ? 2000 : 800);
  const shortfall = [];
  for (const [degree, rel] of [[2, 'Second cousin'], [3, 'Third cousin'], [4, 'Fourth cousin']]) {
    const { exp } = SCP.find(r => r.rel === rel);
    const r = rng(`floor-${degree}`);
    const n = runs(degree);
    let floored = 0, whole = 0;
    for (let i = 0; i < n; i++) { const x = cousins(degree, 0, r); floored += x.totalCm; whole += x.rawCm; }
    const f = reportedCm(floored / n), w = reportedCm(whole / n);
    assert.ok(Math.abs(w - exp) <= exp * 0.1,
      `${rel}: without the floor the simulation is ${w.toFixed(1)} cM against an expected ${exp}`);
    assert.ok(f < w, `${rel}: the floor took nothing off, so the caption's reason is not the reason`);
    shortfall.push([rel, 1 - f / w]);
  }
  // And it bites harder the further out you go, which is the shape the caption describes.
  for (let i = 1; i < shortfall.length; i++) {
    assert.ok(shortfall[i][1] > shortfall[i - 1][1],
      `${shortfall[i][0]} loses less to the floor than ${shortfall[i - 1][0]}`);
  }
});

test('chapter 5 and chapter 6 throw away the same short stretches', () => {
  // The caption in chapter 5 names REPORTING_FLOOR for a floor that lives in js/meiosis.js as a default
  // argument. If one moves without the other the sentence is wrong, so pin them to each other: asking
  // for the floor by name has to give the same answer as not asking at all.
  for (const degree of [2, 3, 4]) {
    const a = rng(`pin-${degree}`), b = rng(`pin-${degree}`);
    for (let i = 0; i < 40; i++) {
      assert.equal(cousins(degree, 0, a).totalCm,
        cousins(degree, 0, b, MAP, { minCm: REPORTING_FLOOR }).totalCm,
        `the meiosis floor is not ${REPORTING_FLOOR} cM, so chapter 5's caption names the wrong number`);
    }
  }
});
