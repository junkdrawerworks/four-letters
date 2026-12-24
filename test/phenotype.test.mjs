// The accuracy figures are typed in from the system's own manual, and the chapter builds its argument on
// the gap between two of them. These check the table is internally consistent, so a typo can't quietly
// become a claim.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { TRAITS, TEST_SET, CANNOT, INCIDENTS } from '../js/phenotype.js';

test('balanced accuracy is the average of the other two, in every row', () => {
  for (const [k, t] of Object.entries(TRAITS)) {
    for (const r of t.rows) {
      const bal = (r.sens + r.spec) / 2;
      assert.ok(Math.abs(bal - r.bal) < 0.015,
        `${k}/${r.cat}: published ${r.bal}, but (${r.sens} + ${r.spec}) / 2 is ${bal.toFixed(3)}`);
      for (const v of [r.auc, r.sens, r.spec, r.bal]) assert.ok(v >= 0 && v <= 1);
    }
  }
});

test('the two rows the chapter calls out are the rows that earn it', () => {
  const inter = TRAITS.eye.rows.find(r => r.cat === 'Intermediate');
  assert.equal(inter.sens, 0, 'the intermediate eye has never been correctly called');
  assert.ok(inter.auc > 0.7, 'and yet its AUC looks like a working predictor — that is the whole point');
  assert.equal(inter.verdict, 'never');

  const vpale = TRAITS.skin.rows.find(r => r.cat === 'Very pale');
  assert.ok(vpale.sens < 0.1 && vpale.auc > 0.8, 'high AUC, almost no sensitivity');
  const dark = TRAITS.skin.rows.find(r => r.cat === 'Dark to black');
  assert.ok(dark.bal - vpale.bal > 0.4, 'the model should be far better at one end than the other');
});

test('a row marked never is never a row the page could call usable', () => {
  for (const t of Object.values(TRAITS)) {
    for (const r of t.rows) {
      if (r.verdict === 'never') assert.ok(r.bal < 0.6, `${r.cat}: marked never but balanced ${r.bal}`);
      if (r.verdict === 'good') assert.ok(r.bal >= 0.75, `${r.cat}: marked good but balanced ${r.bal}`);
    }
  }
});

test('the 194-person test set adds up', () => {
  const { n, eye, hair, skin } = TEST_SET;
  assert.equal(eye.inter.blue + eye.inter.brown, eye.inter.n, 'the intermediate eyes are all accounted for');
  assert.equal(eye.inter.right, 0);
  const wrong = n - eye.right;
  assert.ok(eye.inter.n <= wrong, 'there cannot be more intermediate eyes than errors');
  assert.ok(eye.inter.n / wrong > 0.8, 'the chapter says they are almost all of the errors');
  // Leaving the intermediate eyes out has to leave the rest of the set behind.
  assert.equal(eye.excl.of, n - eye.inter.n + 1, 'the excluded-set size should be the rest of the 194');
  for (const t of [hair, skin]) assert.ok(t.right > 0 && t.right <= n);
  assert.ok(skin.five.right < skin.right, 'five categories should be harder than three');
});

test('everything on the cannot list says what the best attempt achieved', () => {
  assert.ok(CANNOT.length >= 5);
  const face = CANNOT[0];
  assert.match(face.trait, /face/i, 'the face goes first — it is what everyone pictures');
  assert.ok(face.quote && face.who, 'and it carries the quote');
  for (const c of CANNOT) {
    assert.ok(c.best && c.why.length > 50, `${c.trait}: no evidence`);
  }
});

test('both incidents are dated and sourced', () => {
  assert.equal(INCIDENTS.length, 2);
  for (const i of INCIDENTS) {
    assert.ok(i.where && i.when && i.what.length > 80);
    assert.ok(i.cites.length > 0, `${i.where}: unsourced`);
  }
});

test('the Edmonton quotation is the one both sources print', async () => {
  // The card quoted “describes way too many people in our community” and attributed it to the service's
  // chief. Neither cited source contains that phrase; both print Enyinnah Okere, chief operating officer
  // of the Community Safety and Well-being Bureau, saying this instead. A quotation has to be verbatim, so
  // it is pinned here, and so is the chapter's closing line, which repeated the invented one.
  const quoted = 'the potential that a visual profile can provide far too broad a characterization from '
    + 'within a racialized community and in this case, Edmonton’s Black community, was not something I '
    + 'adequately considered';
  const edmonton = INCIDENTS.find(i => /Edmonton/.test(i.where));
  const said = edmonton.what.replace(/\s+/g, ' ');
  assert.ok(said.includes(`“${quoted}”`), `the Edmonton quotation is not the sources' sentence: ${said}`);
  assert.doesNotMatch(said, /way too many/, 'the invented quotation is back');
  assert.doesNotMatch(said, /No tips came in/i, 'neither source says anything about tips');
  const close = (await readFile(new URL('../js/chapters/a-face.js', import.meta.url), 'utf8'))
    .replace(/\s+/g, ' ');
  assert.doesNotMatch(close, /way too many/, 'the chapter still closes on the invented quotation');
  assert.ok(close.includes('far too broad a characterization'), 'the chapter should close on the real one');
});
