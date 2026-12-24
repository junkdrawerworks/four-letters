// How long each chromosome is in centimorgans — the unit crossovers are counted in.
//
// A centimorgan is not a length of DNA. It is a 1% chance that a crossover falls between two points in one
// meiosis, so a chromosome's length in centimorgans is a hundred times the average number of crossovers it gets.
// That is why the simulator works in these units and not in base pairs: crossovers land evenly in centimorgans,
// and very unevenly along the DNA itself.
//
// The numbers are the Bhérer et al. 2017 refined pedigree maps, built from 3.3 million crossovers in 104,246
// meioses, read as the highest cumulative centimorgan value on each chromosome. Physical lengths are GRCh38.
//
// Two honest wrinkles, both of which the chapter says out loud:
//
//  - Men and women do not recombine alike. The whole set runs to 4,087 cM through a mother and 2,606 cM through
//    a father: a mother's egg is cut about 41 times, a father's sperm about 26. Hence `maleCm` and `femaleCm`.
//  - Published totals for "the genome" disagree, because they depend on sex, on the mapping function, and on how
//    far the map reaches into the ends of the chromosomes. Bhérer's sex-averaged total is 3,346 cM. The genealogy
//    world counts on about 3,475 (AncestryDNA) to 3,500. Shares are what the simulation gets right, so a share is
//    what it computes; `reportedCm` turns a share into the number a testing company would print.

export const MAP = [
  { name: '1',  cm: 261.7, maleCm: 195.6, femaleCm: 327.9, mb: 248.96 },
  { name: '2',  cm: 248.7, maleCm: 186.7, femaleCm: 310.7, mb: 242.19 },
  { name: '3',  cm: 216.8, maleCm: 164.5, femaleCm: 269.2, mb: 198.30 },
  { name: '4',  cm: 200.2, maleCm: 144.1, femaleCm: 256.3, mb: 190.21 },
  { name: '5',  cm: 196.3, maleCm: 145.8, femaleCm: 246.8, mb: 181.54 },
  { name: '6',  cm: 183.8, maleCm: 135.3, femaleCm: 232.4, mb: 170.81 },
  { name: '7',  cm: 176.0, maleCm: 133.4, femaleCm: 218.7, mb: 159.35 },
  { name: '8',  cm: 160.0, maleCm: 117.1, femaleCm: 202.9, mb: 145.14 },
  { name: '9',  cm: 154.2, maleCm: 122.0, femaleCm: 186.3, mb: 138.39 },
  { name: '10', cm: 165.6, maleCm: 127.3, femaleCm: 203.9, mb: 133.80 },
  { name: '11', cm: 153.5, maleCm: 118.0, femaleCm: 189.1, mb: 135.09 },
  { name: '12', cm: 162.6, maleCm: 129.2, femaleCm: 196.1, mb: 133.28 },
  { name: '13', cm: 125.1, maleCm:  99.7, femaleCm: 150.5, mb: 114.36 },
  { name: '14', cm: 115.9, maleCm:  96.3, femaleCm: 135.6, mb: 107.04 },
  { name: '15', cm: 118.4, maleCm:  98.2, femaleCm: 138.6, mb: 101.99 },
  { name: '16', cm: 125.1, maleCm:  99.5, femaleCm: 150.6, mb:  90.34 },
  { name: '17', cm: 125.2, maleCm: 101.0, femaleCm: 149.4, mb:  83.26 },
  { name: '18', cm: 116.4, maleCm:  94.7, femaleCm: 138.2, mb:  80.37 },
  { name: '19', cm: 103.6, maleCm:  91.7, femaleCm: 115.4, mb:  58.62 },
  { name: '20', cm: 106.8, maleCm:  94.5, femaleCm: 119.1, mb:  64.44 },
  { name: '21', cm:  61.5, maleCm:  50.3, femaleCm:  72.6, mb:  46.71 },
  { name: '22', cm:  68.7, maleCm:  61.0, femaleCm:  76.3, mb:  50.82 },
];

const sum = (key) => MAP.reduce((t, c) => t + c[key], 0);

export const TOTAL_CM = +sum('cm').toFixed(1);              // 3,346.3 — the map this site simulates on
export const MALE_TOTAL_CM = +sum('maleCm').toFixed(1);     // 2,606.0 — a father's meiosis
export const FEMALE_TOTAL_CM = +sum('femaleCm').toFixed(1); // 4,086.6 — a mother's
export const TOTAL_MB = +sum('mb').toFixed(1);

// What the testing companies count the genome as, so a simulated share can be quoted in the numbers people see
// in their own match lists. AncestryDNA: 3,475 cM. 23andMe: 7,074.6 for both copies, so 3,537 for one.
export const REPORTED_TOTAL_CM = 3475;

export const reportedCm = (cm) => cm * REPORTED_TOTAL_CM / TOTAL_CM;

// The X is here for the chapter that follows the lines that skip generations; it is not in MAP, because it does
// not recombine in a father at all (he has one, and passes it whole to a daughter).
export const X_FEMALE_CM = 176.3;
