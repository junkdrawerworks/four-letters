// The genetic code: NCBI translation table 1, the standard code. Three letters of RNA name one amino acid.
// 64 codons, 20 amino acids and three ways to say stop, so most amino acids have more than one spelling —
// which is why plenty of single-letter changes turn out to mean nothing at all.

export const CODE = {
  UUU: 'F', UUC: 'F', UUA: 'L', UUG: 'L', CUU: 'L', CUC: 'L', CUA: 'L', CUG: 'L',
  AUU: 'I', AUC: 'I', AUA: 'I', AUG: 'M', GUU: 'V', GUC: 'V', GUA: 'V', GUG: 'V',
  UCU: 'S', UCC: 'S', UCA: 'S', UCG: 'S', CCU: 'P', CCC: 'P', CCA: 'P', CCG: 'P',
  ACU: 'T', ACC: 'T', ACA: 'T', ACG: 'T', GCU: 'A', GCC: 'A', GCA: 'A', GCG: 'A',
  UAU: 'Y', UAC: 'Y', UAA: '*', UAG: '*', CAU: 'H', CAC: 'H', CAA: 'Q', CAG: 'Q',
  AAU: 'N', AAC: 'N', AAA: 'K', AAG: 'K', GAU: 'D', GAC: 'D', GAA: 'E', GAG: 'E',
  UGU: 'C', UGC: 'C', UGA: '*', UGG: 'W', CGU: 'R', CGC: 'R', CGA: 'R', CGG: 'R',
  AGU: 'S', AGC: 'S', AGA: 'R', AGG: 'R', GGU: 'G', GGC: 'G', GGA: 'G', GGG: 'G',
};

// name: what it is called; short: the three-letter abbreviation; class: how it behaves in water, which is
// most of what decides whether swapping one for another matters.
export const AMINO = {
  A: { name: 'alanine', short: 'Ala', class: 'oily' },
  R: { name: 'arginine', short: 'Arg', class: 'positive' },
  N: { name: 'asparagine', short: 'Asn', class: 'watery' },
  D: { name: 'aspartic acid', short: 'Asp', class: 'negative' },
  C: { name: 'cysteine', short: 'Cys', class: 'watery' },
  Q: { name: 'glutamine', short: 'Gln', class: 'watery' },
  E: { name: 'glutamic acid', short: 'Glu', class: 'negative' },
  G: { name: 'glycine', short: 'Gly', class: 'oily' },
  H: { name: 'histidine', short: 'His', class: 'positive' },
  I: { name: 'isoleucine', short: 'Ile', class: 'oily' },
  L: { name: 'leucine', short: 'Leu', class: 'oily' },
  K: { name: 'lysine', short: 'Lys', class: 'positive' },
  M: { name: 'methionine', short: 'Met', class: 'oily' },
  F: { name: 'phenylalanine', short: 'Phe', class: 'oily' },
  P: { name: 'proline', short: 'Pro', class: 'oily' },
  S: { name: 'serine', short: 'Ser', class: 'watery' },
  T: { name: 'threonine', short: 'Thr', class: 'watery' },
  W: { name: 'tryptophan', short: 'Trp', class: 'oily' },
  Y: { name: 'tyrosine', short: 'Tyr', class: 'watery' },
  V: { name: 'valine', short: 'Val', class: 'oily' },
  '*': { name: 'stop', short: 'Stop', class: 'stop' },
};

export const CLASS_NOTE = {
  oily: 'turns away from water, so it likes to sit inside the protein',
  watery: 'happy in water, so it likes the outside',
  negative: 'carries a negative charge',
  positive: 'carries a positive charge',
  stop: 'the end of the message',
};

export const transcribe = dna => dna.replace(/T/g, 'U');

export function codonsOf(rna) {
  const out = [];
  for (let i = 0; i + 2 < rna.length; i += 3) out.push(rna.slice(i, i + 3));
  return out;
}

// Translation stops at the first stop codon, the way a ribosome does.
export function translate(rna) {
  const chain = [];
  for (const codon of codonsOf(rna)) {
    const aa = CODE[codon];
    if (!aa) break;
    chain.push(aa);
    if (aa === '*') break;
  }
  return chain;
}

// What a change did, judged by comparing the protein before and after.
export function compare(beforeDna, afterDna) {
  const before = translate(transcribe(beforeDna));
  const after = translate(transcribe(afterDna));
  const sameLength = beforeDna.length === afterDna.length;
  const firstDiff = after.findIndex((aa, i) => before[i] !== aa);

  if (firstDiff === -1 && before.length === after.length) {
    return { kind: 'silent', at: null, before, after };
  }
  // A new protein that is simply the old one cut short has no differing position at all, so findIndex says
  // -1 and every caller that reached for after[at] or printed at + 1 got nonsense. Point at the first
  // position that is gone instead: `at` is then always an index into one of the two chains, and a caller
  // can still tell this case apart, because it is the only one where at is past the end of `after`.
  const at = firstDiff === -1 ? Math.min(before.length, after.length) : firstDiff;

  if (!sameLength) {
    const shift = (afterDna.length - beforeDna.length) % 3 !== 0;
    if (shift) return { kind: 'frameshift', at, before, after };
    // The frame survived — but a whole number of codons can still read a stop into the join, and then the
    // protein ends there whatever the frame is doing. Putting three letters in at letter 29 of the bench's
    // gene does exactly that: twenty-one codons, ten amino acids and a stop.
    const expected = before.length + (afterDna.length - beforeDna.length) / 3;
    if (after.length < expected && after[after.length - 1] === '*') {
      return { kind: 'nonsense', at, before, after };
    }
    // Signed, in codons: negative for letters taken out, positive for letters put in. The verdict used to
    // assert three letters and one amino acid whatever the reader had actually done.
    return { kind: 'inframe', at, codons: (afterDna.length - beforeDna.length) / 3, before, after };
  }
  if (after[at] === '*') return { kind: 'nonsense', at, before, after };
  if (before[at] === '*') return { kind: 'stop-lost', at, before, after };
  if (at === 0) return { kind: 'start-lost', at: 0, before, after };
  return { kind: 'missense', at, before, after };
}
