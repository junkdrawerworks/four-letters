// The arithmetic the chapters rest on, checked without a browser:  node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { CODE, AMINO, compare, codonsOf, transcribe, translate } from '../js/codons.js';
import { PAIR, BONDS, complement, reverseComplement, metres } from '../js/dna.js';
import { HBB } from '../js/genes.js';

test('the genetic code is the standard one, whole', () => {
  assert.equal(Object.keys(CODE).length, 64, 'there are 64 codons');
  assert.equal(Object.values(CODE).filter(a => a === '*').length, 3, 'three stop codons');
  assert.equal(new Set(Object.values(CODE)).size, 21, '20 amino acids and a stop');
  assert.equal(CODE.AUG, 'M', 'AUG is methionine, the start');
  for (const aa of Object.values(CODE)) assert.ok(AMINO[aa], `${aa} needs a name`);
});

test('bases pair the way they do in the molecule', () => {
  assert.deepEqual(PAIR, { A: 'T', T: 'A', C: 'G', G: 'C' });
  assert.equal(BONDS.A + BONDS.T, 4, 'A–T is held by two hydrogen bonds each way');
  assert.equal(BONDS.C + BONDS.G, 6, 'C–G is held by three');
  assert.equal(complement('ACGT'), 'TGCA');
  assert.equal(reverseComplement('ACGT'), 'ACGT', 'this one reads the same both ways');
  assert.equal(reverseComplement('AAGGTT'), 'AACCTT');
});

test('HBB translates to the start of haemoglobin', () => {
  assert.equal(HBB.cds.length % 3, 0, 'a coding sequence comes in whole codons');
  assert.equal(translate(transcribe(HBB.cds)).join(''), 'MVHLTPEEKSAVTALWGKVN');
  assert.equal(codonsOf(transcribe(HBB.cds)).length, 20);
});

test('each kind of change is called what it is', () => {
  const s = HBB.cds;
  assert.equal(compare(s, s).kind, 'silent', 'no change at all');
  // c.20A>T, the sickle-cell change: the seventh codon, GAG to GTG.
  const sickle = s.slice(0, 19) + 'T' + s.slice(20);
  const m = compare(s, sickle);
  assert.equal(m.kind, 'missense');
  assert.equal(m.at, 6, 'the seventh amino acid, counting the initial methionine');
  assert.equal(m.before[6], 'E');
  assert.equal(m.after[6], 'V');
  assert.equal(compare(s, s.slice(0, 11) + 'A' + s.slice(12)).kind, 'silent', 'CTG and CTA both mean leucine');
  assert.equal(compare(s, s.slice(0, 18) + 'T' + s.slice(19)).kind, 'nonsense');
  assert.equal(compare(s, s.slice(0, 12) + s.slice(13)).kind, 'frameshift');
  assert.equal(compare(s, s.slice(0, 12) + s.slice(15)).kind, 'inframe');
  assert.equal(compare(s, 'C' + s.slice(1)).kind, 'start-lost');
});

test('a ribosome stops at the first stop codon', () => {
  assert.deepEqual(translate('AUGUAAAUG'), ['M', '*'], 'nothing is read past a stop');
});

test('lengths are spelled in the unit a person can hold', () => {
  assert.equal(metres(1.7), '1.7 m');
  assert.equal(metres(6e-5), '60 µm');
  assert.equal(metres(2e-9), '2.0 nm');
});
