// The inheritance engine is the one part of this site that makes claims by simulation rather than by citation,
// so the simulation is held to the arithmetic it is supposed to reproduce. Every expected value below comes from
// first principles, not from a table: if the model drifts, these fail.

import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP, TOTAL_CM, MALE_TOTAL_CM, FEMALE_TOTAL_CM, REPORTED_TOTAL_CM, reportedCm } from '../js/genetic-map.js';
import { rng, recombine, gamete, siblings, halfSiblings, fromAncestor, cousins } from '../js/meiosis.js';

const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const runs = (n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(f(i)); return out; };
const near = (got, want, tol, what) =>
  assert.ok(Math.abs(got - want) <= tol, `${what}: got ${got.toFixed(1)}, expected ${want.toFixed(1)} ± ${tol}`);

test('the map adds up to the published totals', () => {
  assert.equal(MAP.length, 22);
  // The table is published to a tenth of a centimorgan, so these are the sums of the table as printed. Bhérer's
  // own totals off the unrounded map are 3,346.3 and 2,606.0: a rounding difference, worth nothing but worth knowing.
  assert.equal(TOTAL_CM, 3346.1);
  assert.equal(MALE_TOTAL_CM, 2605.9);
  assert.equal(FEMALE_TOTAL_CM, 4086.6);
  // Every chromosome is longer through a mother than through a father, which is the point of carrying both.
  for (const c of MAP) assert.ok(c.femaleCm > c.maleCm, `chr ${c.name}`);
  // Sex-averaged really is the average.
  for (const c of MAP) near(c.cm, (c.maleCm + c.femaleCm) / 2, 0.06, `chr ${c.name} average`);
  near(reportedCm(TOTAL_CM), REPORTED_TOTAL_CM, 0.001, 'a whole genome, as a test would report it');
});

test('a chromosome is cut about as often as its length says', () => {
  // 100 cM is defined as one crossover per meiosis on average. Count the cuts and the definition should come back.
  const rand = rng('cuts');
  const cuts = mean(runs(4000, () => recombine(100, rand).length - 1));
  near(cuts, 1, 0.06, 'crossovers in 100 cM');
  // And a whole gamete gets the number of crossovers the whole map implies.
  const whole = mean(runs(400, () => gamete(rand).reduce((n, c) => n + c.segments.length - 1, 0)));
  near(whole, TOTAL_CM / 100, 0.6, 'crossovers in one sex-averaged meiosis');
});

test('segments tile the chromosome with no gaps and no overlaps', () => {
  const rand = rng('tiling');
  for (let i = 0; i < 200; i++) {
    const segs = recombine(180, rand);
    assert.equal(segs[0].from, 0);
    assert.equal(segs[segs.length - 1].to, 180);
    for (let j = 1; j < segs.length; j++) {
      assert.equal(segs[j].from, segs[j - 1].to);
      assert.notEqual(segs[j].copy, segs[j - 1].copy);   // a cut always switches copy
    }
  }
});

test('full siblings share three quarters of the genome, half-identically', () => {
  // At any spot, two siblings match on the father's side with chance 1/2 and on the mother's with chance 1/2,
  // independently, so one side or the other matches three times in four.
  const rand = rng('sibs');
  const got = mean(runs(120, () => siblings(rand).totalCm));
  near(got, 0.75 * TOTAL_CM, 60, 'full siblings');
  // Quoted the way a testing company counts, that lands on the Shared cM Project's observed average of 2,613 cM.
  near(reportedCm(got), 2613, 70, 'full siblings as a test would report');
});

test('half siblings share half of it, and only through the one shared parent', () => {
  const rand = rng('half');
  const got = mean(runs(120, () => halfSiblings(rand).totalCm));
  near(got, 0.5 * TOTAL_CM, 50, 'half siblings');
  near(reportedCm(got), 1759, 60, 'half siblings as the Shared cM Project has them');
});

test('each generation back halves what an ancestor left you', () => {
  const rand = rng('back');
  for (const g of [1, 2, 3, 4]) {
    const got = mean(runs(200, () => fromAncestor(g, rand).share));
    near(got, 0.5 ** g, 0.5 ** g * 0.12, `${g} generations back`);
  }
});

test('far enough back, an ancestor can leave you nothing at all', () => {
  const rand = rng('nothing');
  // Nothing is lost in the first few generations: every grandparent is in you somewhere.
  assert.ok(runs(60, () => fromAncestor(2, rand).any).every(Boolean), 'a grandparent always shows up');
  // By nine generations most of the people in the tree are not in the genome. (Coop's result; here it is derived.)
  const silent = runs(300, () => fromAncestor(9, rand).any).filter(x => !x).length / 300;
  assert.ok(silent > 0.3 && silent < 0.8, `nine generations back, ${(silent * 100).toFixed(0)}% left nothing`);
});

test('cousins come out where the arithmetic says, and segments too short to trust are dropped', () => {
  const rand = rng('cousins');
  // An nth cousin shares a quarter, a sixteenth, a sixty-fourth… of the genome: (1/4)^n.
  for (const n of [1, 2, 3]) {
    const got = mean(runs(150, () => cousins(n, 0, rand).rawCm));
    near(got, TOTAL_CM * 0.25 ** n, TOTAL_CM * 0.25 ** n * 0.18, `${n} cousins, every scrap counted`);
  }
  // First cousins, quoted as a test reports them, sit on the Shared cM Project's 866 cM average.
  near(reportedCm(mean(runs(150, () => cousins(1, 0, rand).rawCm))), 866, 80, 'first cousins');
  // First cousins match in a couple of dozen long stretches, which is what a real match list shows.
  const segs = mean(runs(150, () => cousins(1, 0, rand).segments.length));
  assert.ok(segs > 20 && segs < 36, `first cousins match in ${segs.toFixed(1)} stretches`);
  // The 7 cM floor costs a little at every distance, and more of what is left the further out you go.
  const kept = n => {
    const rows = runs(300, () => cousins(n, 0, rand)).filter(r => r.rawCm > 0);
    return mean(rows.map(r => r.totalCm / r.rawCm));
  };
  assert.ok(kept(1) > 0.93, `first cousins keep ${kept(1).toFixed(3)} of what they really share`);
  assert.ok(kept(5) < 0.88, `fifth cousins keep ${kept(5).toFixed(3)}`);
});

test('distant cousins often share nothing a test can see', () => {
  const rand = rng('distant');
  const none = n => runs(200, () => cousins(n, 0, rand).totalCm).filter(cm => cm === 0).length / 200;
  assert.equal(none(1), 0, 'first cousins always match');
  assert.equal(none(2), 0, 'second cousins always match');
  // Henn et al. 2012 detected a 7 cM-or-longer segment in 45.9% of fourth cousins and 14.9% of fifth, so 54% and
  // 85% of them share nothing a test would report. The simulation has never been shown those numbers.
  assert.ok(Math.abs(none(4) - 0.54) < 0.09, `fourth cousins: ${(none(4) * 100).toFixed(0)}% share nothing (Henn: 54%)`);
  assert.ok(Math.abs(none(5) - 0.85) < 0.08, `fifth cousins: ${(none(5) * 100).toFixed(0)}% share nothing (Henn: 85%)`);
});
