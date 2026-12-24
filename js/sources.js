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
