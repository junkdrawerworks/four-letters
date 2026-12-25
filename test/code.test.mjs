// The arithmetic the chapters rest on, checked without a browser:  node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { CODE, AMINO, compare, codonsOf, transcribe, translate } from '../js/codons.js';
import { PAIR, BONDS, complement, reverseComplement, metres } from '../js/dna.js';
import { readFile, readdir } from 'node:fs/promises';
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
  // Just under ten, the figure rounds to ten and has to be spelt the way ten is. Chapter 1's zoom reads
  // out every size between its stops now, and this band printed "10.0 µm" one notch after "10 µm".
  assert.equal(metres(9.97e-6), '10 µm');
  assert.equal(metres(9.94e-6), '9.9 µm');
});

test('every field of HBB reaches a reader, and the prose one is written for the page', async () => {
  // HBB.about — the one line that says why this gene and not another — was written, carried a straight
  // apostrophe, and was rendered by nothing: grep found `about` referenced nowhere outside this file, so
  // chapter 2 opened with the only chapter intro that gave the reader no reason to care. Any field that
  // is only ever read here is the same bug waiting to happen.
  const dir = new URL('../js/', import.meta.url);
  const names = await readdir(dir, { recursive: true });
  const src = (await Promise.all(names.filter(n => n.endsWith('.js') && n !== 'genes.js')
    .map(n => readFile(new URL(n, dir), 'utf8')))).join('\n');
  for (const field of Object.keys(HBB)) {
    assert.match(src, new RegExp(`HBB\\.${field}\\b`), `nothing outside genes.js renders HBB.${field}`);
  }
  // It is read as a sentence now, so it is punctuated like the rest of the page.
  const about = HBB.about.replace(/\s+/g, ' ');
  assert.doesNotMatch(about, /'/, `a straight apostrophe in reader-facing copy: ${about}`);
  assert.match(about, /\.$/, 'the sentence has to end in a full stop: it is followed by another');
  // And it names the seventh codon, which is the one the bench's sickle-cell preset changes.
  assert.equal(codonsOf(transcribe(HBB.cds))[6], 'GAG', 'the seventh codon of HBB is GAG');
  assert.match(about, /seventh codon/, 'the line about the gene no longer names the codon it turns on');
});
