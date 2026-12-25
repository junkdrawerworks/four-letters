// Making an egg or a sperm, and what two people end up sharing.
//
// The model is the standard one, and it is simple enough to say in a sentence: each chromosome you pass on is a
// patchwork of the two you carry, cut at points thrown down at random along the chromosome's genetic length. A
// centimorgan is defined so that one crossover happens per 100 cM per meiosis, so the number of cuts in a
// chromosome is a Poisson draw with mean (its length in cM)/100, and where they fall is uniform along that length.
//
// Everything downstream — why full siblings share about 2,600 cM, why some ancestors give you nothing, why half
// siblings and grandparents can't be told apart — falls out of this, rather than being typed in from a table.

import { MAP, TOTAL_CM } from './genetic-map.js';

// A reproducible stream, so a page looks the same each visit and a screenshot can be trusted.
export function rng(seed) {
  let a = 2166136261;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const poisson = (mean, rand) => {
  // Knuth's method; the means here are small (a chromosome is 0.5 to 3 crossovers on average).
  const limit = Math.exp(-mean);
  let k = 0, p = 1;
  do { k++; p *= rand(); } while (p > limit);
  return k - 1;
};

// One chromosome handed on: a list of switch points along it, and which copy it starts with.
// Represented as segments [{ from, to, copy }] in centimorgans, copy 0 or 1.
export function recombine(lengthCm, rand) {
  const cuts = [];
  for (let i = 0, n = poisson(lengthCm / 100, rand); i < n; i++) cuts.push(rand() * lengthCm);
  cuts.sort((a, b) => a - b);
  const segments = [];
  let copy = rand() < 0.5 ? 0 : 1, at = 0;
  for (const cut of cuts) {
    if (cut > at) segments.push({ from: at, to: cut, copy });
    at = cut;
    copy = 1 - copy;
  }
  segments.push({ from: at, to: lengthCm, copy });
  return segments;
}

// A whole gamete: one chromosome from each pair, each a patchwork of the two the parent carries.
export function gamete(rand, map = MAP) {
  return map.map(chr => ({ chr: chr.name, cm: chr.cm, segments: recombine(chr.cm, rand) }));
}

// Where two patchworks of the same parent's chromosomes agree: the stretches two children got from the same
// grandparent, which is exactly what a DNA test sees as a shared segment.
export function sharedWith(a, b) {
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    const from = Math.max(a[i].from, b[j].from);
    const to = Math.min(a[i].to, b[j].to);
    if (to > from && a[i].copy === b[j].copy) {
      const last = out[out.length - 1];
      if (last && Math.abs(last.to - from) < 1e-9) last.to = to;      // join segments that meet
      else out.push({ from, to });
    }
    if (a[i].to < b[j].to) i++; else j++;
  }
  return out;
}

const totalOf = segments => segments.reduce((sum, s) => sum + (s.to - s.from), 0);

// Merge two lists of stretches: a DNA test counts a stretch once, whether one side matches or both.
function union(a, b) {
  const all = [...a, ...b].sort((x, y) => x.from - y.from);
  const out = [];
  for (const s of all) {
    const last = out[out.length - 1];
    if (last && s.from <= last.to) last.to = Math.max(last.to, s.to);
    else out.push({ ...s });
  }
  return out;
}

// Two children of the same two parents. Each gets one gamete from each parent; what they share is where those
// gametes came from the same grandparent — on either side, counted once.
export function siblings(rand, map = MAP) {
  const fromDad = [gamete(rand, map), gamete(rand, map)];
  const fromMum = [gamete(rand, map), gamete(rand, map)];
  const perChr = map.map((chr, i) => {
    const dad = sharedWith(fromDad[0][i].segments, fromDad[1][i].segments);
    const mum = sharedWith(fromMum[0][i].segments, fromMum[1][i].segments);
    return {
      chr: chr.name,
      cm: chr.cm,
      shared: union(dad, mum),
      bothSides: dad.length && mum.length ? sharedWith(dad.map(s => ({ ...s, copy: 0 })), mum.map(s => ({ ...s, copy: 0 }))) : [],
    };
  });
  return {
    children: { fromDad, fromMum },
    perChr,
    totalCm: perChr.reduce((sum, c) => sum + totalOf(c.shared), 0),
  };
}

// Half siblings: same father, different mothers, so only the father's side can match.
export function halfSiblings(rand, map = MAP) {
  const fromDad = [gamete(rand, map), gamete(rand, map)];
  const perChr = map.map((chr, i) => ({
    chr: chr.name,
    cm: chr.cm,
    shared: sharedWith(fromDad[0][i].segments, fromDad[1][i].segments),
  }));
  return { perChr, totalCm: perChr.reduce((sum, c) => sum + totalOf(c.shared), 0) };
}

// Your genome, traced back. Start with the two chromosomes of each pair, one labelled as your mother's and one
// as your father's, and keep splitting: at each step back, a parent's piece came from one or other of *their*
// parents, decided by one meiosis per ancestor per chromosome. After g steps the labels are the 2^g ancestors in
// that generation, and the pieces add up to your whole genome — so the shares are consistent, and the ancestors
// who gave you nothing are simply the labels that never appear.
export function ancestry(generations, rand, map = MAP) {
  // One step back is the first generation there is: the two chromosomes you start with are your parents'.
  // Asked for zero, the loop never ran and the function still handed back those two labels, against a
  // total of 2^0 = 1 — two ancestors present out of one, and minus one who left nothing.
  generations = Math.max(1, Math.floor(generations));
  let pieces = map.map(chr => [{ from: 0, to: chr.cm, who: 0 }, { from: 0, to: chr.cm, who: 1 }]);
  for (let g = 1; g < generations; g++) {
    pieces = pieces.map((list, i) => {
      const meioses = new Map();          // each ancestor recombines once per chromosome, however many pieces they left
      const out = [];
      for (const piece of list) {
        if (!meioses.has(piece.who)) meioses.set(piece.who, recombine(map[i].cm, rand));
        for (const s of meioses.get(piece.who)) {
          const from = Math.max(piece.from, s.from), to = Math.min(piece.to, s.to);
          if (to > from) out.push({ from, to, who: piece.who * 2 + s.copy });
        }
      }
      return out;
    });
  }
  const shares = new Map();
  pieces.flat().forEach(p => shares.set(p.who, (shares.get(p.who) ?? 0) + (p.to - p.from)));
  const total = 2 ** generations;
  return {
    generations, total, pieces, shares,
    present: shares.size,
    silent: Math.max(0, total - shares.size),
    // Shares are measured against both copies of the genome, because that is what an ancestor divides up: one
    // parent gives you a whole copy, which is half of the DNA you carry.
    share: who => (shares.get(who) ?? 0) / (2 * TOTAL_CM),
    biggest: Math.max(...shares.values()) / (2 * TOTAL_CM),
  };
}

export { TOTAL_CM };

/* Cousins ------------------------------------------------------------------------------------------------
   Two cousins share a couple somewhere back. What they share today is the stretches where they happen to
   carry the same one of that couple's four chromosome copies. Label those four copies and follow them down:
   everything a match list says about second and third cousins comes out of this, including how often distant
   cousins share nothing at all. */

const LABELS = [[0, 1], [2, 3]];   // the couple's four copies: his two, hers two

// The couple's child: one chromosome from him, one from her, each a patchwork of the two that parent carried.
function childOfCouple(rand, map) {
  return map.map(chr => ({
    name: chr.name,
    cm: chr.cm,
    haps: LABELS.map(pair => recombine(chr.cm, rand).map(s => ({ from: s.from, to: s.to, label: pair[s.copy] }))),
  }));
}

// A generation on: the person passes a patchwork of their two chromosomes; their partner is unrelated, so the
// other chromosome their child gets carries none of the couple's DNA (label null).
function pass(person, rand, map) {
  return person.map(chr => {
    const pattern = recombine(chr.cm, rand);
    const out = [];
    for (const s of pattern) {
      for (const piece of chr.haps[s.copy]) {
        const from = Math.max(s.from, piece.from), to = Math.min(s.to, piece.to);
        if (to > from && piece.label !== null) out.push({ from, to, label: piece.label });
      }
    }
    return { name: chr.name, cm: chr.cm, haps: [out, []] };
  });
}

// A descendant n generations below the couple's child: n = 1 is a grandchild of the couple (so two of these
// are first cousins), n = 2 a great-grandchild (second cousins), and so on.
export function descendant(n, rand, map = MAP) {
  let person = childOfCouple(rand, map);
  for (let i = 0; i < n; i++) person = pass(person, rand, map);
  return person;
}

// What two descendants of the same couple share: the same copy, in the same place.
export function sharedBetween(a, b, { minCm = 7 } = {}) {
  let total = 0, raw = 0;
  const segments = [];
  for (let i = 0; i < a.length; i++) {
    const pieces = [];
    for (const x of a[i].haps.flat()) {
      for (const y of b[i].haps.flat()) {
        if (x.label !== y.label) continue;
        const from = Math.max(x.from, y.from), to = Math.min(x.to, y.to);
        if (to > from) pieces.push({ from, to });
      }
    }
    pieces.sort((p, q) => p.from - q.from);
    const merged = [];
    for (const p of pieces) {
      const last = merged[merged.length - 1];
      if (last && p.from <= last.to + 1e-9) last.to = Math.max(last.to, p.to);
      else merged.push({ ...p });
    }
    for (const m of merged) {
      const cm = m.to - m.from;
      raw += cm;
      // A testing company only reports a stretch once it is long enough to tell from coincidence.
      if (cm >= minCm) { total += cm; segments.push({ chr: a[i].name, ...m, cm }); }
    }
  }
  return { totalCm: total, rawCm: raw, segments, longest: segments.reduce((m, s) => Math.max(m, s.cm), 0) };
}

// Two cousins, each `degree` steps below the couple's children, with `removed` extra generations on one side.
export function cousins(degree, removed = 0, rand, map = MAP, opts) {
  const a = descendant(degree, rand, map);
  const b = descendant(degree + removed, rand, map);
  return sharedBetween(a, b, opts);
}
