// Every number on this site has a source, and the source sits under the number, not in a bibliography nobody
// opens. Chapters cite by key; test/sources.test.mjs fails if a chapter cites a key that isn't here, or if a
// key here is cited by nothing (a source that holds nothing up is a source that quietly went stale).

export const SOURCES = {
  'watson-crick-1953': {
    what: 'Watson & Crick, “Molecular Structure of Nucleic Acids”, Nature 171, 737–738 (1953)',
    url: 'https://www.nature.com/articles/171737a0',
  },
  'franklin-gosling-1953': {
    what: 'Franklin & Gosling, “Molecular Configuration in Sodium Thymonucleate”, Nature 171, 740–741 (1953)',
    url: 'https://www.nature.com/articles/171740a0',
  },
  'nhgri-dna': {
    what: 'National Human Genome Research Institute, Deoxyribonucleic Acid (DNA) fact sheet',
    url: 'https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet',
  },
  't2t-2022': {
    what: 'Nurk et al., “The complete sequence of a human genome”, Science 376, 44–53 (2022)',
    url: 'https://www.science.org/doi/10.1126/science.abj6987',
  },
  'luger-1997': {
    what: 'Luger et al., “Crystal structure of the nucleosome core particle at 2.8 Å resolution”, Nature 389, 251–260 (1997)',
    url: 'https://www.nature.com/articles/38444',
  },
  'richmond-davey-2003': {
    what: 'Richmond & Davey, “The structure of DNA in the nucleosome core”, Nature 423, 145–150 (2003)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/12736678/',
  },
  'bherer-2017': {
    what: 'Bhérer, Campbell & Auton, “Refined genetic maps reveal sexual dimorphism in human meiotic recombination”, Nature Communications 8, 14994 (2017)',
    url: 'https://doi.org/10.1038/ncomms14994',
  },
  'palsson-2025': {
    what: 'Pálsson et al., “Complete human recombination maps”, Nature 639, 700–707 (2025)',
    url: 'https://doi.org/10.1038/s41586-024-08450-5',
  },
  'shared-cm-v4': {
    what: 'Bettinger, The Shared cM Project, Version 4.0 (March 2020) — 60,000 submitted comparisons between people with known relationships',
    url: 'https://thegeneticgenealogist.com/wp-content/uploads/2020/03/Shared-cM-Project-Version-4.pdf',
  },
  'henn-2012': {
    what: 'Henn et al., “Cryptic distant relatives are common in both isolated and cosmopolitan genetic samples”, PLoS ONE 7(4), e34267 (2012)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3317976/',
  },
  'coop-2013': {
    what: 'Coop, “How much of your genome do you inherit from a particular ancestor?” (2013)',
    url: 'https://gcbias.org/2013/11/04/how-much-of-your-genome-do-you-inherit-from-a-particular-ancestor/',
  },
  'soares-2009': {
    what: 'Soares et al., “Correcting for purifying selection: an improved human mitochondrial molecular clock”, American Journal of Human Genetics 84, 740–759 (2009)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2694979/',
  },
  'poznik-2016': {
    what: 'Poznik et al., “Punctuated bursts in human male demography inferred from 1,244 worldwide Y-chromosome sequences”, Nature Genetics 48, 593–599 (2016)',
    url: 'https://doi.org/10.1038/ng.3559',
  },
  'ou-2017': {
    what: 'Ou et al., “ChromEMT: Visualizing 3D chromatin structure and compaction in interphase and mitotic cells”, Science 357, eaag0025 (2017)',
    url: 'https://www.science.org/doi/10.1126/science.aag0025',
  },
};

// <p class="src">…</p> under a fact, or an inline marker after one.
export function cite(...keys) {
  const parts = keys.map(key => {
    const s = SOURCES[key];
    if (!s) throw new Error(`cited a source that doesn't exist: ${key}`);
    return `<a href="${s.url}" target="_blank" rel="noopener">${s.what}</a>`;
  });
  return `<p class="src">${parts.join(' · ')}</p>`;
}
