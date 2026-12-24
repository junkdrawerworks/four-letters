// Real human sequence, with the accession it came from, so anyone can check it. Nothing here is invented.

export const HBB = {
  gene: 'HBB',
  protein: 'haemoglobin subunit beta',
  accession: 'NM_000518.5',
  // The first 20 codons of the coding sequence (the CDS at 51..494 of NM_000518.5), exactly as NCBI has them.
  cds: 'ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAAC',
  about: `Half of haemoglobin, the protein that carries oxygen around your blood. One letter changed in the
          seventh codon of this gene is sickle-cell disease, so the first twenty codons here are a stretch of
          DNA that millions of people's lives turn on.`,
};

export const GENES = { HBB };
