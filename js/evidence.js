// What a thing left behind can be read, and by which method.
//
// `yield` is the order of magnitude of DNA you would expect, in picograms, as a range. One diploid human
// cell holds about 6.6 pg, so a nanogram is roughly 150 cells, and a standard forensic test is designed
// around a nanogram. `frag` is the typical length of what survives, which is what actually decides the
// method: short-repeat typing amplifies stretches of a few hundred letters and simply cannot see anything
// shorter, however much of it there is.

export const CELL_PG = 6.6;

export const METHODS = {
  str: {
    name: 'Short-repeat typing',
    what: `The standard forensic test. Twenty short repeating stretches, amplified and measured. Designed
           for about a nanogram — roughly 150 cells — and wants fragments of a few hundred letters.`,
    answers: 'Is this the same person as that?',
    cant: 'Nothing about relatives beyond a parent, child or sibling.',
  },
  mt: {
    name: 'Mitochondrial sequencing',
    what: `Reads the small separate genome inside mitochondria, which every cell carries many copies of
           rather than two. When almost everything has been destroyed, what is left is likelier to be
           mitochondrial.`,
    answers: 'Is this the same maternal line as that?',
    cant: `Not identity. A mother, her children, her sisters and her sisters’ children all carry the same
           haplotype, and so do unrelated strangers who happen to share it.`,
  },
  short: {
    name: 'Short-amplicon typing',
    what: `The same idea as standard typing but aimed at markers 60 to 125 letters long, short enough to
           survive in badly broken DNA. Roughly 40% of rootless hairs gave a usable profile this way.`,
    answers: 'Is this the same person as that?',
    cant: 'Still fails on the shortest fragments, and gives fewer markers to work with.',
  },
  wgs: {
    name: 'Ancient-DNA sequencing',
    what: `Methods built for bones tens of thousands of years old, turned on forensic samples. Nothing is
           amplified: the ultrashort fragments are captured and sequenced as they are, then the gaps are
           filled in statistically.`,
    answers: 'Is this the same person — and who in a database is related to them?',
    cant: 'Needs a laboratory that does this, and is slower and far more expensive than the standard test.',
  },
};

export const ITEMS = [
  {
    id: 'blood',
    name: 'A visible bloodstain',
    cond: 'fresh, indoors',
    yieldPg: [1000, 100000],
    frag: 'long — intact, hundreds of letters and more',
    method: 'str',
    rate: 'routine',
    note: `The easy case, and the one the standard test was built around. In the 1990s this was close to
           the only case: a sample needed thousands of cells, a stain you could see.`,
  },
  {
    id: 'gum',
    name: 'Chewed gum',
    cond: 'recovered at the scene',
    yieldPg: [1000, 50000],
    frag: 'long',
    method: 'str',
    rate: '100% gave a complete profile',
    note: `In about 2,500 Canadian break-in cases, chewing gum produced a complete profile every single
           time. Cigarette ends managed 94%.`,
  },
  {
    id: 'butt',
    name: 'A cigarette end',
    cond: 'recovered at the scene',
    yieldPg: [500, 20000],
    frag: 'long',
    method: 'str',
    rate: '94% gave a complete profile',
    note: `Saliva-rich and nobody else touches it. One of the best things an investigator can find.`,
  },
  {
    id: 'handle',
    name: 'A door handle somebody touched',
    cond: 'glass or metal',
    yieldPg: [50, 2000],
    frag: 'long but scant',
    method: 'str',
    rate: 'about 9% on glass, 36% on wood',
    note: `A few dozen skin cells, if that. Whether you get anything depends on the surface and on the
           person: people genuinely differ in how much they shed, by a lot. And this is where transfer
           lives — the first paper ever to find DNA on handled objects also found it moving between them.`,
  },
  {
    id: 'clothes',
    name: 'Worn clothing, no visible stain',
    cond: 'cotton',
    yieldPg: [100, 3000],
    frag: 'long but scant',
    method: 'str',
    rate: '32% gave a complete profile',
    note: `Fabric picks skin cells up readily, which is also why it is the end of so many transfer chains:
           the most effective route found is from a hard surface to a soft one, with friction.`,
  },
  {
    id: 'hair-mt',
    name: 'A hair with no root',
    cond: 'the old answer, until about 2019',
    yieldPg: [1, 50],
    frag: 'ultrashort — 30 to 60 letters',
    method: 'mt',
    rate: 'routine, and nearly worthless for identity',
    note: `A shed hair has no follicle and no nuclei. The shaft holds only the wreckage of nuclear DNA,
           cut up by an enzyme as the hair grew, and the pieces are far too short for the standard test to
           amplify. For thirty years that left the mitochondria, and a maternal line.`,
  },
  {
    id: 'hair-wgs',
    name: 'The same hair, read the ancient-DNA way',
    cond: '5 cm of shaft, one strand',
    yieldPg: [1, 50],
    frag: 'ultrashort — 30 to 60 letters',
    method: 'wgs',
    rate: '>99.4% genotype agreement with the donor’s own saliva',
    note: `The change this chapter exists for. Fifty volunteers, 387 libraries: the average single head
           hair covered the whole genome 2.2 times over, and where coverage passed once over, the genotype
           agreed with the donor’s saliva better than 99.4% of the time.`,
  },
  {
    id: 'femur',
    name: 'A femur, buried 20 years',
    cond: 'temperate soil',
    yieldPg: [10, 1000],
    frag: 'broken — tens to low hundreds',
    method: 'mt',
    rate: 'the bone most labs pick, and past a few years it gives nothing',
    note: `Conventional wisdom picks the big weight-bearing bones. The data disagrees: beyond three years
           the femur and tibia produced no complete profiles at all in one study, and past twenty years
           only two bone types of ten produced any.`,
  },
  {
    id: 'petrous',
    name: 'The petrous bone, buried 40 years',
    cond: 'the densest bone in the skull',
    yieldPg: [50, 5000],
    frag: 'broken but plentiful',
    method: 'wgs',
    rate: 'the best bone in the body',
    note: `The dense wedge of skull around the inner ear preserves DNA far better than anything else — in
           ancient samples it has yielded up to 180 times more endogenous DNA than teeth from the same
           skeleton. Seventy-year-old bone is routine work for mitochondrial methods now.`,
    cites: ['pinhasi-2015'],
  },
  {
    id: 'permafrost',
    name: 'A bone from permafrost',
    cond: 'frozen since deposition',
    yieldPg: [100, 10000],
    frag: 'surprisingly long for its age',
    method: 'wgs',
    rate: 'thousands of years, and in extreme cases a million',
    note: `Cold is worth more than youth. At −5 °C a 500-letter fragment has a half-life of about 9,500
           years; at 25 °C the same fragment is half gone in thirty.`,
  },
];

// Allentoft et al. 2012: 158 radiocarbon-dated moa bones from one small area of New Zealand, chosen so
// that preservation conditions were as near identical as nature allows. DNA decay turned out to follow
// first-order kinetics — it genuinely has a half-life — and the rate depends on temperature in the way
// chemistry says it should. These are their predicted half-lives, in years, by burial temperature and
// fragment length.
export const HALF_LIFE = {
  temps: [25, 15, 5, -5],
  lengths: [30, 100, 500],
  // years[temperature index][length index]
  years: [
    [500, 150, 30],
    [3000, 900, 180],
    [20000, 6000, 1200],
    [158000, 47000, 9500],
  ],
  // The hard ceiling: years until the average surviving fragment is a single letter long.
  gone: [22000, 131000, 882000, 6830000],
  measured: {
    halfLife: 521,
    frag: 242,
    temp: 13.1,
    n: 158,
    explained: 0.386,
    // Two of the three sites, less than 5 km apart in North Canterbury, worked out separately: 506 years
    // (PV) and 389 years (Rosslea) for the same kind of bone under the same sky. The third, BHV, was not
    // the small one — it held about fifty bones to Rosslea's nine — but no decay signal showed in it at
    // all (R² = 0.058, p = 0.10). The paper then tested PV against Rosslea, could not call the difference
    // significant (p = 0.36), and pooled all three. So the pair is the spread between places, not a
    // demonstrated effect of place: what the card rests on is the 38.6% of the difference between bones
    // that their age explained, and the 61.4% it did not.
    sites: [506, 389],
    sitesKm: 5,
  },
};

// How long a thing has been there. The first two are the two buried bones in the table above, so the dial
// opens on the chapter's own exhibit; the rest are decades of the scale the half-lives run on.
export const AGES = [20, 40, 100, 1000, 10000, 100000];

// First-order decay, which is what the measurement above established: the share of stretches of a given
// length still whole after so many years is a half to the power of however many half-lives have passed.
export const survives = (years, halfLife) => 2 ** (-years / halfLife);

// The answer is a band and never a single figure. The rate it comes from explained under 40 per cent of
// the difference between bones in the one carefully matched set that produced it, so a share printed to
// the nearest per cent would be a precision the measurement does not have.
export const BANDS = [
  { at: 0.99, say: 'Almost all of them', range: 'more than 99 in every 100' },
  { at: 0.9, say: 'Most of them', range: 'between 9 in 10 and 99 in 100' },
  { at: 0.5, say: 'More than half of them', range: 'between half and 9 in 10' },
  { at: 0.1, say: 'A minority of them', range: 'between 1 in 10 and half' },
  { at: 0.01, say: 'A few in every hundred', range: 'between 1 in 100 and 1 in 10' },
  { at: 0.001, say: 'A few in every thousand', range: 'between 1 in 1,000 and 1 in 100' },
  { at: 0, say: 'Effectively none', range: 'fewer than 1 in 1,000' },
];

export const band = share => BANDS.find(b => share >= b.at);

// How little it has come to take. Each step is a real published milestone, not a vibe.
export const LADDER = [
  { when: 'mid-1980s', what: 'A stain about the size of a quarter — hundreds of nanograms, tens of thousands of cells.' },
  { when: 'early 1990s', what: 'Amplification arrives. Far less material will do, but you still generally need a stain you can see.' },
  { when: '1997', what: 'DNA profiles from the cells left on a pen and a set of car keys. And, in the same year, from a single cell.' },
  { when: 'today', what: 'A few skin cells off a handled object. Thirty-one picograms has produced most of a profile in a laboratory study.' },
];
