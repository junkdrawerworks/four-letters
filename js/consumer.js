// The consumer side: what a spit test reads, who else it reads, and where the file ends up.

export const GENOME_BP = 3_200_000_000;

export const TESTS = [
  {
    id: 'array',
    name: 'A genotyping array',
    when: 'what almost every consumer test used, from the beginning until 2026',
    reads: 700000,
    bp: 700000,
    how: `A chip with a fixed list of positions printed on it. It checks each one and reports which letter
          you carry there. It is cheap, fast, and the reason a test costs what a dinner costs.`,
    limit: `It cannot find a variant it was not built to look for. The positions were chosen in advance,
            and they are the common ones — a rare change found in one family in the world is simply not on
            the chip. Everything between the probed positions is filled in statistically, from the patterns
            other people carry.`,
  },
  {
    id: 'targeted',
    name: 'Targeted sequencing',
    when: 'FamilyTreeDNA moved Family Finder to this in March 2026',
    reads: 280000000,
    bp: 280000000,
    how: `Instead of probing fixed points, pull out a chosen 280 million letters of the genome and read
          them properly. The old array’s 700,000 positions are inside it, so old matches still work.`,
    limit: `Still a selected slice — a large one, but chosen. About nine per cent of the genome instead of
            two hundredths of a per cent.`,
  },
  {
    id: 'wgs',
    name: 'Whole-genome sequencing',
    when: 'MyHeritage’s DNA 360°, and the clinical standard',
    reads: GENOME_BP,
    bp: GENOME_BP,
    how: `Read all 3.2 billion letters, about thirty times over so that errors average out. This is what
          the research papers in the earlier chapters were built on.`,
    limit: `Nothing technical — it is the real thing. What it costs you is that the file now contains
            everything, including every answer nobody has thought to ask for yet.`,
  },
];

// When the five figures below were collected. It is exported rather than left in this comment because the
// chapter prints it in the caption: five database sizes with no date on them are a claim with a shelf life,
// and a reader in 2028 has no way to tell how old they are. js/frequencies.js does the same with READ_ON.
export const DATABASES_AS_OF = 'March 2026';

// Database sizes in kits, collected from the companies. Kits, not people: many testers appear in more than
// one, and these count everyone ever tested rather than active accounts.
//
// `police: 'opt-in'` is the companies' own current wording, not an inference. GEDmatch has required an
// opt-in since May 2019. FamilyTreeDNA's privacy statement (effective 29 July 2025) says a profile is
// viewable through a law-enforcement account only if its holder has opted in to Matching and opted in to
// Investigative Genetic Genealogy Matching, and its help centre calls taking part "entirely voluntary".
// Chapter 6 said the opposite about FamilyTreeDNA from the day the site went up; both chapters now cite
// those two pages, so neither can state a policy the other contradicts.
//
// `est: true` marks a figure the count's own author projected rather than took from the company, and the
// chapter puts an asterisk beside it. Only GEDmatch's is one: "I'm still waiting on updated numbers from
// GEDmatch. Based on prior growth rates, I project that they're at about 2.2 million." Ancestry's is not,
// although it is written "about 30 million" in chapter 6: the post opens by saying it got new numbers at
// RootsTech "particularly from AncestryDNA", puts the company's "any day now" in quotation marks, and
// then measures its own forecast against the figure — "AncestryDNA outpaced my prediction by about 4%".
// It is the company's number for a milestone it said in March 2026 it was days from reaching.
export const DATABASES = [
  { name: 'AncestryDNA', kits: 30000000, police: false },
  { name: '23andMe', kits: 14000000, police: false },
  { name: 'MyHeritage DNA', kits: 9600000, police: false },
  { name: 'GEDmatch', kits: 2200000, police: 'opt-in', est: true },
  { name: 'FamilyTreeDNA', kits: 1800000, police: 'opt-in' },
];

// The 2018 projection, and what the pool actually looks like now. enough is Erlich et al. 2018's own
// figure: “a database size of ~3 million U.S. individuals of European descent (2% of the adults of this
// population)” puts a third cousin within reach of more than 99% of them. Chapter 6 states the same
// paper's 2% beside it, so this is the other half of one sentence and not a second estimate.
// total is added up from the rows above rather than typed in a second time: the chapter draws the bar
// chart and the sentence under it from the same arithmetic, so neither can drift away from the other.
//
// policeDbs is added up the same way, from the rows police may search. It replaced a typed-in 2,000,000
// described as what police "can actually search", which no source supports: the companies do not publish
// how many of their profiles are opted in to law-enforcement matching, and the public estimates for
// GEDmatch alone run from about 200,000 (March 2020) through 280,000 (July 2020) to roughly 700,000
// (August 2023), all one genealogist's or one reporter's, none a company figure. So the site states the
// ceiling, which is countable, and says in both chapters that the pool inside it is not published. Chapter
// 6 prints this figure first and chapter 9 reuses it, both out of this one line.
export const REACH = {
  enough: 3000000,
  enoughNote: 'what the 2018 model said would give virtually any white American a third cousin in the database',
  total: DATABASES.reduce((s, d) => s + d.kits, 0),
  policeDbs: DATABASES.filter(d => d.police).reduce((s, d) => s + d.kits, 0),
  policeNote: 'the kits in the two databases police may search at all — the ceiling, not the searchable pool, which neither company publishes',
};

// A family tree of your own shape. Give it the number of children per couple and it counts the living
// relatives one test speaks for. The cM figures are the Shared cM Project averages, from shared-cm.js.
export function relatives(k) {
  const k1 = Math.max(0, k - 1);
  return [
    { rel: 'Parents', n: 2, cm: 3485 },
    { rel: 'Children', n: k, cm: 3485 },
    { rel: 'Siblings', n: k1, cm: 2613 },
    { rel: 'Grandparents', n: 4, cm: 1754 },
    { rel: 'Aunts and uncles', n: 2 * k1, cm: 1741 },
    { rel: 'Nieces and nephews', n: k1 * k, cm: 1741 },
    { rel: 'First cousins', n: 2 * k1 * k, cm: 866 },
    { rel: 'First cousins once removed', n: 2 * k1 * k * k, cm: 433 },
    { rel: 'Second cousins', n: 4 * k1 * k * k, cm: 229 },
  ].filter(r => r.n > 0);
}

// Guerrini et al. 2022: 23,196 people who had used a relative-finder service, asked what they found.
// One email from FamilyTreeDNA to about a million of its own customers and contacts, open eight days in
// October 2020, so the people in it chose to be in it. Shares are shares of the whole sample; `notParentN`
// is a head count, because three per cent of 23,196 rounds to 696 and the paper's figure is 646.
export const FOUND = {
  n: 23196,
  learned: 0.82,
  newThing: 0.61,
  grandparent: 0.10,
  sibling: 0.10,
  father: 0.07,
  notParent: 0.03,
  notParentN: 646,
  newSibs: 0.05,
};

// What an ethnicity estimate is made of, using the clearest documented example.
export const PANEL = {
  before: { samples: 185000, regions: 146, year: '2025' },
  after: { samples: 295000, regions: 302, year: '2026' },
};

export const DELETION = [
  { q: 'Is the account gone?', a: 'Yes.' },
  {
    q: 'Is the genetic data gone?',
    a: `Not all of it. One company states that it keeps genetic information, date of birth and sex after
        deletion, to meet laboratory regulations — with no stated period.`,
  },
  {
    q: 'Is the saliva sample destroyed?',
    a: `Only if you asked for that, and the choice cannot be reversed afterwards. Destruction is still
        subject to what the laboratory is required to keep.`,
  },
  {
    q: 'Is the research undone?',
    a: `No. Work already performed or published before you withdrew is not reversed, undone or withdrawn,
        and cannot be.`,
  },
  {
    q: 'Are your relatives un-matched?',
    a: `Your own matches go. What your test already told other people about themselves — that they have a
        half-sibling, that a grandparent is not who they thought — does not come back.`,
  },
];
