// The things every chapter needs: the four letters, what pairs with what, and the colours they are drawn in.
// One source of truth, so an A is the same green on the helix, in a codon, in a variant and in a match list.

export const BASES = ['A', 'C', 'G', 'T'];

export const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };

// Hydrogen bonds holding each pair together. A–T two, G–C three: the reason GC-rich DNA takes more heat to melt.
export const BONDS = { A: 2, T: 2, C: 3, G: 3 };

export const FULL_NAME = {
  A: 'adenine', C: 'cytosine', G: 'guanine', T: 'thymine', U: 'uracil',
};

// Purines are the big two-ring bases, pyrimidines the small one-ring ones. Every pair is one of each, which is
// why the ladder keeps the same width all the way down.
export const PURINE = { A: true, G: true, C: false, T: false, U: false };

const CSS_VAR = { A: '--A', C: '--C', G: '--G', T: '--T', U: '--U' };

// Canvas needs a resolved colour, not a var(). Read them once per draw from an element that is in the document.
export function palette(el = document.body) {
  const style = getComputedStyle(el);
  const out = {};
  for (const [base, name] of Object.entries(CSS_VAR)) out[base] = style.getPropertyValue(name).trim() || '#888';
  out.ink = style.getPropertyValue('--ink').trim() || '#111';
  out.ink2 = style.getPropertyValue('--ink-2').trim() || '#555';
  out.ink3 = style.getPropertyValue('--ink-3').trim() || '#888';
  out.paper = style.getPropertyValue('--paper').trim() || '#fff';
  out.card = style.getPropertyValue('--card').trim() || '#fff';
  out.rule = style.getPropertyValue('--rule').trim() || '#ddd';
  return out;
}

export const complement = seq => [...seq].map(b => PAIR[b] || b).join('');

// The other strand runs the other way, so its 5'→3' reading is the reverse complement.
export const reverseComplement = seq => [...seq].reverse().map(b => PAIR[b] || b).join('');

// A sequence that looks like DNA for drawing: a fixed one, so the page is the same every visit and in every
// screenshot. Real human sequence belongs in the chapters that name which gene it is.
export function sequenceFrom(seed, length) {
  let a = 2166136261;
  for (const ch of seed) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  const out = [];
  for (let i = 0; i < length; i++) {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    out.push(BASES[((t ^ t >>> 14) >>> 0) % 4]);
  }
  return out.join('');
}

// Spell a length in the unit a person can hold: 0.34 nm, 2 µm, 1.7 m.
export function metres(m) {
  const steps = [
    [1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm'],
  ];
  for (const [size, unit] of steps) {
    if (m >= size) {
      const v = m / size;
      // The band is chosen from the rounded figure, not the raw one: chapter 1's zoom now reads out every
      // size between its stops, and 9.97 µm picked the one-decimal band and printed "10.0 µm" one notch
      // after "10 µm" — the same number spelt two ways, half a digit apart, in the chapter about exact
      // sizes. Under ten it keeps the decimal: 9.9 µm, 2.0 nm.
      return `${v.toFixed(v >= 9.95 ? 0 : 1)} ${unit}`;
    }
  }
  return `${(m / 1e-12).toFixed(0)} pm`;
}
