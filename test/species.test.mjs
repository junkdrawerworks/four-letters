// The comparative figures are typed in from two databases, so the tests here are about internal sense:
// that nothing is out of range, that the chapter's central claim is actually what the data says, and that
// every guessing-game pair has an answer and a source.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SPECIES, PAIRS, GENE_COUNTS } from '../js/species.js';
import { _test as quiz } from '../js/chapters/not-just-us.js';
import { SOURCES } from '../js/sources.js';

const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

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

test('the gene counts are the ones their own sources give, and the card credits them', async () => {
  // The card carried five counts and no source at all. Each is now the figure its own genome paper or
  // RefSeq annotation states, and the fruit fly's was 13,968, which is no release's number.
  const by = Object.fromEntries(GENE_COUNTS.map(g => [g.name, g.genes]));
  assert.deepEqual(by, {
    You: 19969,                 // Nurk et al. 2022, T2T-CHM13 annotation
    'A banana': 36542,          // D'Hont et al. 2012
    'A bladderwort': 28500,     // Ibarra-Laclette et al. 2013
    'A fruit fly': 13962,       // NCBI RefSeq GCF_000001215.4, FlyBase Release 6.54
    'E. coli': 4290,            // NCBI RefSeq GCF_000005845.2
  });
  const chapter = (await readFile(new URL('../js/chapters/not-just-us.js', import.meta.url), 'utf8'));
  const card = chapter.slice(chapter.indexOf('not the gene count either'));
  for (const key of ['t2t-2022', 'dhont-2012', 'ibarra-laclette-2013', 'ncbi-refseq-counts']) {
    assert.ok(card.slice(0, card.indexOf('</section>')).includes(`'${key}'`), `the card drops ${key}`);
  }
});

test('the codebook card and its citation agree on how many genetic codes there are', async () => {
  // NCBI's The Genetic Codes lists tables 1–6, 9–16 and 21–33: the standard code and 26 variants. The card
  // and the citation line printed under it both said "about three dozen", which is 36, and no table 34 to
  // 36 exists. Both places state the count, so both are held to one phrase.
  const tables = [...nums(1, 6), ...nums(9, 16), ...nums(21, 33)];
  assert.equal(tables.length, 27, 'the standard code and 26 variants');
  const phrase = 'twenty-six documented variants';
  // The card's copy is wrapped across lines in the source, so compare it as the reader sees it.
  const chapter = (await readFile(new URL('../js/chapters/not-just-us.js', import.meta.url), 'utf8'))
    .replace(/\s+/g, ' ');
  assert.ok(chapter.includes(phrase), `chapter 4 should say “${phrase}”`);
  assert.ok(SOURCES['ncbi-codes'].what.includes(phrase), `the citation line should say “${phrase}” too`);
  assert.ok(!/three dozen/.test(chapter), 'chapter 4 still says three dozen');
});

test('the quiz calls nothing at or below chance better than chance', () => {
  // Seven two-way questions, so guessing averages three and a half. The middle band started at 3 and
  // told a reader who had scored below a coin "Better than chance, which means you had already heard
  // one or two of these." Every score at or under chance gets the guessing line now.
  assert.equal(quiz.CHANCE, quiz.PER_RUN / 2, 'chance is half the questions in a run');
  assert.equal(quiz.CHANCE, 3.5, 'seven two-way questions');
  assert.equal(quiz.CHANCE_SAID, 'three and a half', 'and the copy has to spell the same figure');
  for (let right = 0; right <= quiz.PER_RUN; right++) {
    const said = quiz.verdict(right);
    if (right <= quiz.CHANCE) {
      assert.match(said, /what guessing gets you/, `${right} of ${quiz.PER_RUN} is not above chance`);
      assert.doesNotMatch(said, /Better than chance/, `${right} of ${quiz.PER_RUN} is not better than chance`);
    } else {
      assert.doesNotMatch(said, /what guessing gets you/, `${right} of ${quiz.PER_RUN} beats guessing`);
    }
    if (/chance/.test(said)) {
      assert.ok(said.includes(quiz.CHANCE_SAID), `${right} of ${quiz.PER_RUN}: chance is named but not said`);
    }
  }
  // The full-score line used to read "You have met the onion before", which only worked while every run
  // was every question. A run is drawn from the pool now and need not hold the onion at all.
  assert.doesNotMatch(quiz.verdict(quiz.PER_RUN), /onion|bladderwort|axolotl|pufferfish/,
    'the closing line names a species a drawn run need not contain');
});

test('a run is drawn from a longer pool, so going again is going again', () => {
  // Seven pairs, seven questions a run: a reader who went again met the same seven in a new order and
  // scored seven out of seven from memory, landing on the most congratulatory line for the least
  // interesting reason. The pool has to stay longer than a run for that to stop being true.
  assert.equal(quiz.PER_RUN, 7, 'a run is seven questions');
  assert.equal(quiz.PER_RUN_SAID, 'Seven', 'and the card has to spell the same figure');
  assert.ok(PAIRS.length > quiz.PER_RUN,
    `the pool holds ${PAIRS.length} pairs and a run uses ${quiz.PER_RUN}: every run is every question`);

  const seen = new Set();
  const runs = new Set();
  for (let run = 0; run < 400; run++) {
    const drawn = quiz.shuffled();
    assert.equal(drawn.length, quiz.PER_RUN, 'a run is not the length the card promises');
    const idx = drawn.map(d => d.i);
    assert.equal(new Set(idx).size, idx.length, 'a run asked the same question twice');
    for (const i of idx) {
      assert.ok(PAIRS[i], `a run drew pair ${i}, which is not in the data`);
      seen.add(i);
    }
    runs.add([...idx].sort((x, y) => x - y).join(','));
  }
  assert.equal(seen.size, PAIRS.length, 'some pair in the data never comes up at all');
  assert.ok(runs.size > 1, 'every run drew the same questions');
});
