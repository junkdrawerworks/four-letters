// The comparative figures are typed in from two databases, so the tests here are about internal sense:
// that nothing is out of range, that the chapter's central claim is actually what the data says, and that
// every guessing-game pair has an answer and a source.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, PAIRS, GENE_COUNTS } from '../js/species.js';

const GROUPS = ['ape', 'primate', 'mammal', 'vertebrate', 'animal', 'plant', 'fungus', 'bacterium'];

test('every species is in range and in a group the chapter knows how to label', () => {
  for (const s of SPECIES) {
    assert.ok(s.name, 'a species with no name');
    assert.ok(GROUPS.includes(s.group), `${s.name}: unknown group ${s.group}`);
    for (const k of ['aligns', 'genes']) {
      if (s[k] == null) continue;
      assert.ok(s[k] > 0 && s[k] <= 100, `${s.name}: ${k} out of range (${s[k]})`);
    }
  }
});

test('the chapter’s claim holds: the gene column never falls below the alignment column', () => {
  // "The letters stop matching long before the parts list runs out." If this ever reverses for a species,
  // the chapter is making a claim its own table contradicts.
  for (const s of SPECIES) {
    if (s.aligns == null || s.genes == null) continue;
    assert.ok(s.genes >= s.aligns, `${s.name}: genes ${s.genes}% below aligns ${s.aligns}%`);
  }
});

test('alignment collapses across the vertebrates and orthology does not', () => {
  const by = Object.fromEntries(SPECIES.map(s => [s.name, s]));
  assert.ok(by.Chimpanzee.aligns > 90);
  assert.ok(by.Mouse.aligns < 40);
  assert.ok(by.Zebrafish.aligns < 2);
  assert.equal(by.Banana.aligns, null, 'no human–banana whole-genome alignment exists');
  // Meanwhile the gene column is still well off the floor at the same distance.
  assert.ok(by.Zebrafish.genes > 55);
  assert.ok(by.Banana.genes > 15);
});

test('every guessing-game pair has a winner, a lesson and a source', () => {
  assert.ok(PAIRS.length >= 5);
  for (const p of PAIRS) {
    assert.notEqual(p.a.size, p.b.size, `${p.a.name} vs ${p.b.name}: a tie has no answer`);
    assert.ok(p.a.size > 0 && p.b.size > 0);
    assert.ok(p.note && p.note.length > 40, `${p.a.name} vs ${p.b.name}: no lesson`);
    assert.match(p.url, /^https:\/\/|^http:\/\//);
  }
});

test('the human is not the biggest genome in the game, which is the point of playing it', () => {
  const human = PAIRS.map(p => [p.a, p.b]).flat().find(o => o.name === 'You');
  const beaten = PAIRS.filter(p => (p.a.name === 'You' ? p.b.size : p.a.size) > human.size);
  assert.ok(beaten.length >= 4, 'most pairs should go against the intuition');
});

test('a banana has more protein-coding genes than a human', () => {
  const by = Object.fromEntries(GENE_COUNTS.map(g => [g.name, g.genes]));
  assert.ok(by['A banana'] > by.You);
  assert.ok(by['A bladderwort'] > by.You);
  assert.ok(by['E. coli'] < by.You);
});
