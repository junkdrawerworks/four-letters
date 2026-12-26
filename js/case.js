// An invented case, worked by the real method.
//
// Nothing here is a real crime. There is no victim, no offender and no family: the names below were made
// up for this page, and the case has no date, no town and no details beyond what the method needs. What is
// real is every step, every threshold and every number — which databases could be searched in 2026 and which
// could not, what a match list looks like, how far the candidate pool falls when you filter it, and what the
// confirmation at the end actually proves.
//
// The match list is built to be a middling case rather than a lucky one: the best match is a second cousin,
// which is roughly the median situation and takes weeks to months of work. A first-cousin match would be
// days. A third-cousin match took one real investigation about 8,000 people and three years.

export const SAMPLE = {
  what: 'A swab from an object left at the scene',
  profile: 'a single-source male profile',
  str: 20,
  snp: 612000,
};

// The four databases people think of, and what each one permitted in 2026. Only two of them could be
// searched — which is the point of the step, and a recent change rather than a permanent fact.
//
// Every size here that names a number is the figure chapter 9 charts, from the same count (The DNA Geek,
// "Autosomal DNA database sizes", 14 March 2026) — 23andMe's says "millions of profiles" and names none.
// The two searchable ones are what the sentence under the picker adds up to about four million, and two
// chapters quoting one pool differently is the bug this wording was written to end. Ancestry's said
// "more than 28 million" — the company's own public figure — while chapter 9 charted the 30 million from
// that post, so the picker mixed two vintages. It is 30 million in both now, and it is written as "about"
// because the post gives it as an expectation: Ancestry "will be at 30 million DNA kits 'any day now'".
// It is still the company's own figure, reported to that post at RootsTech, so chapter 9's chart leaves
// it unmarked; the asterisk there is for GEDmatch's, which the post projects rather than reports.
export const DATABASES = [
  {
    name: 'GEDmatch PRO',
    size: 'about 2.2 million profiles in GEDmatch, of which only those who opted in can be matched',
    allows: true,
    note: `Opt-in since May 2019, and the opt-in is for violent-crime kits. Unidentified remains are a
           separate setting that everybody is in by default.`,
  },
  {
    name: 'FamilyTreeDNA',
    size: 'just under 1.8 million Family Finder profiles',
    allows: true,
    // This note used to read "Opt-OUT, not opt-in: accounts are matchable unless the account holder went
    // and turned it off", which flatly contradicted chapter 9's chart of the same five databases. The
    // company's own current wording settles it the other way: the privacy statement effective 29 July 2025
    // says a profile is viewable through a law-enforcement account only if its holder "opted in to
    // Matching" and "opted in to Investigative Genetic Genealogy Matching", and the help centre calls
    // participation "entirely voluntary" and describes opting in as switching a toggle on. So the note
    // states the rule the company states, and the step's prose states it again where a source line can
    // sit under it, which a note rendered inside a button cannot have. The 2019 arrangement, and the
    // company president's own figure for how few people moved the switch then, live in that prose for the
    // same reason: "in spring 2020 about 3% of users had" was cut from this note because nothing published
    // says it, and the figure that replaces it is from April 2019 and needs its press release under it.
    note: `Opt-in, and two switches deep: a profile reaches a law-enforcement account only if its holder
           turned matching on and then turned investigative genetic genealogy matching on as well.`,
  },
  {
    name: 'Ancestry',
    size: 'about 30 million DNA profiles, and the records everyone builds trees from',
    allows: false,
    note: `Never permitted DNA matching, and on 18 August 2025 extended the ban to its whole platform —
           the trees, the newspapers, the grave records, all of it. That is the records database this
           work runs on, and it is the biggest change the field has had.`,
  },
  {
    name: '23andMe',
    size: 'millions of profiles',
    allows: false,
    note: `Prohibited, and the company says it will spend what it takes to resist requests. Its data
           changed hands in a 2025 bankruptcy, which is its own chapter.`,
  },
];

// What comes back. Total shared cM, longest single segment, and the relationship range the cM is
// consistent with — which, as the first instrument on this page shows, is never one relationship.
export const MATCHES = [
  {
    alias: 'M. Harlowe', cm: 218, seg: 48, cluster: 'A',
    says: `The anchor. A public tree of 340 people going back to the 1840s. Everything starts here.`,
  },
  {
    alias: 'J. Okonjo-Reed', cm: 141, seg: 39, cluster: 'B',
    says: `The second anchor — and shares no surname with the first, which suggests the other side of
           the family. If these two lines meet at one couple, that couple is the answer.`,
  },
  {
    alias: 'ktrimble52', cm: 96, seg: 31, cluster: null,
    says: `Tree is private. The email bounced. A dead end unless a shared match opens it, and most of
           the list looks like this.`,
  },
  {
    alias: 'R. Vance', cm: 88, seg: 26, cluster: null,
    says: `Eleven people in the tree and two living generations. Usable, but it has to be built from
           birth, marriage and death records first.`,
  },
  {
    alias: 'DNAfan1961', cm: 74, seg: 22, cluster: null,
    says: `No tree at all. The username probably contains a birth year, which is a real and
           routinely used clue.`,
  },
  {
    alias: 'L. Okonjo', cm: 71, seg: 25, cluster: 'B',
    says: `Shares a surname with the second anchor. Confirms that branch and gives a second reading
           on it.`,
  },
  {
    alias: 'A. Harlowe-Pike', cm: 63, seg: 19, cluster: 'A',
    says: `Shares a surname with the first anchor. Same logic, other side.`,
  },
  {
    alias: 'P. Dunleavy', cm: 52, seg: 18, cluster: null,
    says: `Useful for triangulating against the others, too distant to anchor anything by itself.`,
  },
  {
    alias: 'sierra_m', cm: 47, seg: 15, cluster: null,
    says: `Marginal.`,
  },
  {
    alias: 'T. Brassington', cm: 41, seg: 14, cluster: null,
    says: `Marginal.`,
  },
];

export const TAIL = {
  near: { count: 28, from: 38, to: 21 },
  far: { count: 172, from: 20, to: 7 },
};

export const CLUSTERS = {
  A: { name: 'the Harlowe line', couple: 'a couple married in the 1880s', found: 'great-great-grandparents' },
  B: { name: 'the Okonjo line', couple: 'a couple married in the 1890s', found: 'great-great-grandparents' },
};

// Erlich et al. 2018, Science: the worked example that gives this chapter its arithmetic. Starting from a
// third-cousin-or-closer match, how far the candidate pool falls as each ordinary demographic fact is
// applied.
//
// The first three percentages are the paper's own words: within 160 km "will exclude 57% of the candidates
// on average"; an age to within five years "will exclude 91% of the remaining candidates"; sex "will halve
// the list to just around 16 to 17 individuals". The fourth has no percentage in the paper. What the paper
// gives there is the outcome of all four together — the search space is "expected to reduce to just one to
// two individuals" — so that is what the fourth step shows. A `cuts` of null means exactly that: no
// published percentage, and nothing worked backwards from the counts to stand in for one.
export const FILTERS = [
  {
    id: 'place', label: 'Lives within 100 miles',
    sub: 'about the land area of Maine', cuts: 0.57, to: 366,
  },
  {
    id: 'age', label: 'Born within a 10-year window',
    sub: 'an age range a witness could give', cuts: 0.91, to: 33,
  },
  {
    id: 'sex', label: 'Male',
    sub: 'the profile said so at the first step', cuts: 0.5, to: 16,
  },
  {
    id: 'year', label: 'Born in one particular year',
    sub: 'which US health-privacy law permits researchers to publish',
    cuts: null, shows: 'to 1–2', to: 1, toText: 'one or two',
  },
];

export const START_POOL = 850;

// What goes wrong, from documented cases. These are not decoration: each one has stalled or ended a real
// investigation, and a walkthrough without them is a sales pitch.
export const SNAGS = [
  {
    what: 'The match you need says no.',
    real: `In the Idaho case, the first search returned four brothers, all weak matches. Investigators
           asked one of them for a reference sample to sharpen the tree. He declined, and that line of
           work stopped there.`,
  },
  {
    what: 'The two trees collapse onto a couple with nine children.',
    real: `Then four of their grandsons fit the profile equally well, and the genetic work is finished
           while the investigation is not.`,
  },
  {
    what: 'The paper trail says this man is the father. The DNA says otherwise.',
    real: `A documented tree and a biological one are different objects. Where they part company, the
           genealogy silently stops working and nothing announces it.`,
  },
  {
    what: 'Everybody in this community is related to everybody six ways.',
    real: `In a population that has married within itself for generations, shared DNA overstates
           closeness — sometimes by a whole relationship step — and the match list stops meaning what
           the table says it means.`,
  },
  {
    what: 'The sample is a mixture.',
    real: `The matching algorithms take single-source profiles only. Two people’s DNA on one object has
           to be separated first, or the search cannot be run at all.`,
  },
  {
    what: 'The sample was too small and the profile is 7% wrong.',
    real: `At a tenth of a nanogram of input, genotyping error runs as high as 7%, and the segment-matching
           methods start to break above 1%.`,
  },
];
