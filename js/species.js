// What we share with everything else alive, measured two ways, because the two ways disagree and the
// disagreement is the point.
//
//   `aligns`  — the share of the human reference genome that lines up, letter for letter, against that
//               species' genome. Ensembl's pairwise alignments, human GRCh38 as the reference. Null where no
//               whole-genome alignment to a human exists at all: past the fish there is nothing left to line up.
//   `genes`   — the share of human protein-coding genes with an identifiable counterpart in that species. The
//               OMA orthology database, counted as distinct human genes rather than pairs, because a plant that
//               has duplicated its whole genome several times has several counterparts for one of ours.
//
// Read 24 December 2026. OMA is deliberately strict, so `genes` is a floor, not a ceiling: looser methods give
// higher numbers, which is exactly how one comparison with a banana became several different famous figures.

export const SPECIES = [
  { name: 'Chimpanzee', group: 'ape', aligns: 91.4, genes: 93.3 },
  { name: 'Gorilla', group: 'ape', aligns: 90.3, genes: 91.0 },
  { name: 'Orangutan', group: 'ape', aligns: 89.1, genes: 92.4 },
  { name: 'Rhesus macaque', group: 'primate', aligns: 82.0, genes: null },
  { name: 'Mouse', group: 'mammal', aligns: 32.5, genes: 90.6 },
  { name: 'Cow', group: 'mammal', aligns: 46.5, genes: 87.3 },
  { name: 'Cat', group: 'mammal', aligns: 51.9, genes: 85.4 },
  { name: 'Dog', group: 'mammal', aligns: 51.3, genes: 83.8 },
  { name: 'Chicken', group: 'vertebrate', aligns: 2.5, genes: 67.8 },
  { name: 'Zebrafish', group: 'vertebrate', aligns: 1.1, genes: 61.8 },
  { name: 'Fruit fly', group: 'animal', aligns: null, genes: 27.3 },
  { name: 'Nematode worm', group: 'animal', aligns: null, genes: 24.7 },
  { name: 'Thale cress', group: 'plant', aligns: null, genes: 18.6 },
  { name: 'Banana', group: 'plant', aligns: null, genes: 18.4 },
  { name: 'Rice', group: 'plant', aligns: null, genes: 16.9 },
  { name: 'Baker’s yeast', group: 'fungus', aligns: null, genes: 11.3 },
  { name: 'E. coli', group: 'bacterium', aligns: null, genes: 3.2 },
];

// Two of these are proxies, and saying so is cheaper than being wrong: Ensembl has no human-against-dog or
// human-against-cat alignment in the release read here, so the dingo and the lion stand in for the alignment
// column. The gene column is the real domestic dog and the real domestic cat.
export const ALIGN_NOTE = `Dog and cat alignments are measured against the dingo and the lion, their closest
  relatives with a published human alignment; their gene counts are the domestic animals themselves.`;

// "Which has more DNA?" The answer is almost never the one people expect, and that is the whole lesson:
// how much DNA a thing has says close to nothing about how complicated it is.
export const PAIRS = [
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'An onion', size: 16.4 },
    note: `An onion carries more than five times your DNA. Nobody knows what most of it is for.`,
    url: 'https://cvalues.science.kew.org/',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A loaf of bread', size: 16 },
    note: `Bread wheat is hexaploid: it has three whole ancestral genomes stacked up inside it, from three
           different grasses. Your sandwich out-genomes you five to one.`,
    url: 'https://doi.org/10.1126/science.aar7191',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'An axolotl', size: 32 },
    note: `Ten times your DNA, two thirds of it repeats. The first assembly of it was missing an entire gene
           that everyone knew had to be there.`,
    url: 'https://doi.org/10.1038/nature25458',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A fern you could step on', size: 160.45 },
    note: `Tmesipteris oblanceolata, a few centimetres of fork fern on a New Caledonian forest floor, holds
           the largest genome ever measured: fifty-two times yours.`,
    url: 'https://doi.org/10.1016/j.isci.2024.109889',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A pufferfish', size: 0.4 },
    note: `A whole vertebrate — brain, spine, immune system, the lot — in an eighth of your DNA. Which rather
           asks what the other seven eighths of yours are doing.`,
    url: 'https://www.nature.com/articles/366265a0',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A South American lungfish', size: 91 },
    note: `The largest genome ever assembled in an animal. Eighteen of its nineteen chromosomes are each
           bigger than your entire genome.`,
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/11514621/',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A carnivorous bladderwort', size: 0.082 },
    note: `One thirty-seventh of your DNA — and more genes than you have. Nearly all of the padding has been
           thrown away, which tells you the padding is not what makes a thing complicated.`,
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4972453/',
  },
  // The three below are C-values — DNA weighed in a cell, in picograms — from the Animal Genome Size
  // Database, read 26 December 2026 and converted at the 978 megabases to the picogram the database itself
  // uses. A C-value runs a little above an assembly, because an assembly leaves out repeats it cannot
  // resolve, so none of the three is strictly like-for-like with the 3.05 above; none of them is close
  // enough for that to turn an answer round. Where the database holds several measurements that disagree by
  // more than a few per cent, the species is left out rather than averaged into a figure nobody published:
  // that is why there is no honeybee here, whose six records run from 0.17 to 0.35 picograms.
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A chicken', size: 1.22 },
    note: `A whole bird in two fifths of your DNA: skeleton, nervous system, immune system, a brain that
           runs a body, all of it on rather less than half the letters you carry.`,
    url: 'https://genomesize.com/result_species.php?id=906',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'An African elephant', size: 4.34 },
    note: `The largest animal that walks, and about two fifths ahead of you. How big a thing is and how big
           its genome is have almost nothing to do with each other. The database holds three measurements of
           this one, from 4.11 to 4.45 picograms; this is the middle of them.`,
    url: 'https://genomesize.com/result_species.php?id=5750',
  },
  {
    a: { name: 'You', size: 3.05 }, b: { name: 'A mountain grasshopper', size: 16.56 },
    note: `A flightless alpine insect a few centimetres long, carrying five and a half times your DNA. Of the
           1,450 insect records in that database, every single one above 15 picograms is a grasshopper.`,
    url: 'https://genomesize.com/result_species.php?id=4128',
  },
];

// Protein-coding genes, each from the count its own genome paper or annotation gives:
//   You            Nurk et al. 2022, the T2T-CHM13 annotation: "19,969 genes ... predicted to be protein
//                  coding".
//   A banana       D'Hont et al. 2012: 36,542 protein-coding gene models in Musa acuminata.
//   A bladderwort  Ibarra-Laclette et al. 2013: Utricularia gibba "accommodates about 28,500 genes".
//   A fruit fly    NCBI RefSeq for GCF_000001215.4 (FlyBase Release 6.54): 13,962 protein coding. It said
//                  13,968, which is no release's figure that I could find.
//   E. coli        NCBI RefSeq for GCF_000005845.2 (K-12 MG1655): 4,290 protein coding. Blattner et al.
//                  1997 counted 4,288 in the same sequence; the annotation has moved twice since.
// The two RefSeq figures were read on 25 December 2026 and are the ones that can move, which is why the
// source says so. The other three are fixed in their papers.
export const GENE_COUNTS = [
  { name: 'You', genes: 19969, note: 'T2T-CHM13 annotation' },
  { name: 'A banana', genes: 36542, note: 'nearly twice your count' },
  { name: 'A bladderwort', genes: 28500, note: 'in one thirty-seventh of your DNA' },
  { name: 'A fruit fly', genes: 13962, note: '' },
  { name: 'E. coli', genes: 4290, note: '' },
];
