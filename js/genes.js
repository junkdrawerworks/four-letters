// Real human sequence, with the accession it came from, so anyone can check it. Nothing here is invented.

export const HBB = {
  gene: 'HBB',
  protein: 'haemoglobin subunit beta',
  accession: 'NM_000518.5',
  // The first 20 codons of the coding sequence (the CDS at 51..494 of NM_000518.5), exactly as NCBI has them.
  cds: 'ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAAC',
  // Rendered into chapter 2's intro: the one line that says why this gene and not another. It used to
  // end "sickle-cell disease, so the first twenty codons here are a stretch of DNA that millions of
  // people's lives turn on", which nothing on the site sources, and which chapter 3 corrects — two
  // copies cause the disease, one copy mostly does not. It names the change, which is also what the
  // bench's own preset calls it, and leaves the zygosity to the chapter that has the frequencies.
  about: `Half of haemoglobin, the protein that carries oxygen around your blood — and one letter changed
          in the seventh codon of this gene is the sickle-cell change.`,
};

export const GENES = { HBB };
