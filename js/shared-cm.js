// The Shared cM Project, version 4.0 (Blaine T. Bettinger, March 2020): submissions from people who knew how
// they were related and then compared their test results. Every row here is read off that report.
//
// Two counts, because the report gives two and the site used to quote them as if they were the same number.
// 59,714 submissions were made between 4 March 2015 and 8 July 2019 ("nearly 60,000" on the report's first
// page); 55,418 of those fall in the 48 relationships it analyses, which is the dataset the rows below come
// from. The per-relationship counts printed in the report, and copied into `n` below, add up to 55,307
// rather than 55,418; the report does not say where the other 111 went, so the chapters quote its 55,418
// and nothing here adds the column up and calls the answer the dataset.
//
//   n    how many pairs were submitted for this relationship, after curation
//   min  the least any pair shared, in centimorgans; 0 means at least one real pair shared nothing detectable
//   avg  the average — and for rows where min is 0, the average EXCLUDES those zeros, so it is the average
//        among cousins who shared anything at all, not the average among cousins
//   max  the most any pair shared
//   sd   the standard deviation
//   exp  what the simple arithmetic of inheritance predicts, from the report's own meiosis table, which
//        runs from a full sibling out to a fourth cousin and stops: a parent and the far cousins have none
//   grp  the grouping: relationships in the same group are expected to share the same amount and cannot be
//        told apart by cM at all. It orders the table by that expected amount, 0 being a parent and child.
//        It is not a distance through the family and it is not a step count — see `steps` below.
//   steps how far apart the two people are, counted in parent-to-child links: a grandparent is two, an
//        aunt three, a first cousin four. It is worked out from the relationship, not read off the report,
//        which does not print it. It is NOT grp + 1, which is what this file used to say it was. A step up
//        a direct line of descent halves the DNA, and so does sharing one ancestor instead of two, so a
//        grandparent (two steps, direct line) and a half sibling (two steps, one shared ancestor) sit in
//        the same group as an aunt (three steps, two shared ancestors) — all three expected to share about
//        1,700 cM. That is the chapter's whole point, and the captions used to bury it by giving all three
//        the same number: seventeen of the forty-eight rows read one step too far out.
//
// A genome is about 3,500 cM as the testing companies count it, which is not the same as the 3,346 cM of
// the genetic map in genetic-map.js — the companies' figure includes the X and uses a different map.

// The report's two counts, so chapters 5 and 6 quote one project with one pair of numbers.
export const SCP_SUBMITTED = 59714;
export const SCP_ANALYSED = 55418;

export const SCP = [
  { rel: 'Parent / child', steps: 1, n: 2412, min: 2376, avg: 3485, max: 3720, sd: 115, exp: null, grp: 0 },
  { rel: 'Full sibling', steps: 2, n: 2465, min: 1613, avg: 2613, max: 3488, sd: 203, exp: 2550, grp: 1 },
  { rel: 'Aunt / uncle / niece / nephew', steps: 3, n: 2695, min: 1201, avg: 1741, max: 2282, sd: 180, exp: 1700, grp: 2 },
  { rel: 'Grandparent / grandchild', steps: 2, n: 1106, min: 984, avg: 1754, max: 2462, sd: 236, exp: 1700, grp: 2 },
  { rel: 'Half sibling', steps: 2, n: 1266, min: 1160, avg: 1759, max: 2436, sd: 207, exp: 1700, grp: 2 },
  { rel: 'First cousin', steps: 4, n: 3337, min: 396, avg: 866, max: 1397, sd: 161, exp: 850, grp: 3 },
  { rel: 'Great-aunt / uncle / niece / nephew', steps: 4, n: 833, min: 330, avg: 850, max: 1467, sd: 118, exp: 850, grp: 3 },
  { rel: 'Great-grandparent / great-grandchild', steps: 3, n: 149, min: 485, avg: 887, max: 1486, sd: 181, exp: 850, grp: 3 },
  { rel: 'Half aunt / uncle / niece / nephew', steps: 3, n: 815, min: 492, avg: 871, max: 1315, sd: 165, exp: 850, grp: 3 },
  { rel: 'First cousin once removed', steps: 5, n: 3700, min: 102, avg: 433, max: 980, sd: 123, exp: 425, grp: 4 },
  { rel: 'Great-great-aunt / uncle / niece / nephew', steps: 5, n: 137, min: 186, avg: 420, max: 713, sd: 121, exp: 425, grp: 4 },
  { rel: 'Half first cousin', steps: 4, n: 691, min: 156, avg: 449, max: 979, sd: 134, exp: 425, grp: 4 },
  { rel: 'Half great-aunt / uncle / niece / nephew', steps: 4, n: 238, min: 184, avg: 431, max: 668, sd: 105, exp: 425, grp: 4 },
  { rel: 'First cousin twice removed', steps: 6, n: 1187, min: 33, avg: 221, max: 471, sd: 83, exp: 213, grp: 5 },
  { rel: 'Second cousin', steps: 6, n: 4172, min: 41, avg: 229, max: 592, sd: 86, exp: 213, grp: 5 },
  { rel: 'Half first cousin once removed', steps: 5, n: 605, min: 62, avg: 224, max: 469, sd: 80, exp: 213, grp: 5 },
  { rel: 'Half great-great-aunt / uncle / niece / nephew', steps: 5, n: 34, min: 103, avg: 208, max: 284, sd: 43, exp: 213, grp: 5 },
  { rel: 'First cousin three times removed', steps: 7, n: 202, min: 25, avg: 117, max: 238, sd: 48, exp: 106, grp: 6 },
  { rel: 'Second cousin once removed', steps: 7, n: 5281, min: 14, avg: 122, max: 353, sd: 59, exp: 106, grp: 6 },
  { rel: 'Half first cousin twice removed', steps: 6, n: 165, min: 16, avg: 125, max: 269, sd: 54, exp: 106, grp: 6 },
  { rel: 'Half second cousin', steps: 6, n: 512, min: 10, avg: 120, max: 325, sd: 62, exp: 106, grp: 6 },
  { rel: 'Second cousin twice removed', steps: 8, n: 1404, min: 0, avg: 71, max: 244, sd: 42, exp: 53, grp: 7 },
  { rel: 'Third cousin', steps: 8, n: 4775, min: 0, avg: 73, max: 234, sd: 43, exp: 53, grp: 7 },
  { rel: 'Half first cousin three times removed', steps: 7, n: 33, min: 0, avg: 60, max: 120, sd: 32, exp: 53, grp: 7 },
  { rel: 'Half second cousin once removed', steps: 7, n: 474, min: 0, avg: 66, max: 190, sd: 39, exp: 53, grp: 7 },
  { rel: 'Second cousin three times removed', steps: 9, n: 163, min: 0, avg: 51, max: 154, sd: 32, exp: 27, grp: 8 },
  { rel: 'Third cousin once removed', steps: 9, n: 4514, min: 0, avg: 48, max: 192, sd: 32, exp: 27, grp: 8 },
  { rel: 'Half second cousin twice removed', steps: 8, n: 98, min: 0, avg: 48, max: 144, sd: 32, exp: 27, grp: 8 },
  { rel: 'Half third cousin', steps: 8, n: 302, min: 0, avg: 48, max: 168, sd: 33, exp: 27, grp: 8 },
  { rel: 'Third cousin twice removed', steps: 10, n: 965, min: 0, avg: 36, max: 166, sd: 27, exp: 13, grp: 9 },
  { rel: 'Fourth cousin', steps: 10, n: 2752, min: 0, avg: 35, max: 139, sd: 23, exp: 13, grp: 9 },
  { rel: 'Half third cousin once removed', steps: 9, n: 249, min: 0, avg: 37, max: 139, sd: 24, exp: 13, grp: 9 },
  { rel: 'Third cousin three times removed', steps: 11, n: 106, min: 0, avg: 27, max: 98, sd: 19, exp: 7, grp: 10 },
  { rel: 'Fourth cousin once removed', steps: 11, n: 2383, min: 0, avg: 28, max: 126, sd: 20, exp: 7, grp: 10 },
  { rel: 'Half third cousin twice removed', steps: 10, n: 55, min: 0, avg: 27, max: 78, sd: 15, exp: 7, grp: 10 },
  { rel: 'Half fourth cousin', steps: 10, n: 89, min: 0, avg: 30, max: 74, sd: 18, exp: 7, grp: 10 },
  { rel: 'Fourth cousin twice removed', steps: 12, n: 603, min: 0, avg: 22, max: 93, sd: 16, exp: null, grp: 11 },
  { rel: 'Fifth cousin', steps: 12, n: 1130, min: 0, avg: 25, max: 117, sd: 18, exp: null, grp: 11 },
  { rel: 'Fourth cousin three times removed', steps: 13, n: 89, min: 0, avg: 19, max: 60, sd: 12, exp: null, grp: 12 },
  { rel: 'Fifth cousin once removed', steps: 13, n: 975, min: 0, avg: 21, max: 80, sd: 15, exp: null, grp: 12 },
  { rel: 'Fifth cousin twice removed', steps: 14, n: 242, min: 0, avg: 18, max: 65, sd: 12, exp: null, grp: 13 },
  { rel: 'Sixth cousin', steps: 14, n: 441, min: 0, avg: 18, max: 71, sd: 13, exp: null, grp: 13 },
  { rel: 'Fifth cousin three times removed', steps: 15, n: 34, min: 0, avg: 13, max: 30, sd: 7, exp: null, grp: 14 },
  { rel: 'Sixth cousin once removed', steps: 15, n: 441, min: 0, avg: 15, max: 56, sd: 9, exp: null, grp: 14 },
  { rel: 'Sixth cousin twice removed', steps: 16, n: 161, min: 0, avg: 13, max: 45, sd: 8, exp: null, grp: 15 },
  { rel: 'Seventh cousin', steps: 16, n: 258, min: 0, avg: 14, max: 57, sd: 9, exp: null, grp: 15 },
  { rel: 'Seventh cousin once removed', steps: 17, n: 330, min: 0, avg: 12, max: 50, sd: 7, exp: null, grp: 16 },
  { rel: 'Eighth cousin', steps: 18, n: 239, min: 0, avg: 11, max: 42, sd: 5, exp: null, grp: 17 },
];

// The three rows that are a line of descent rather than two relatives either side of a shared ancestor.
// A step up a direct line halves the DNA on its own, which is why a grandparent sits with an aunt.
const DIRECT_LINE = new Set([
  'Parent / child', 'Grandparent / grandchild', 'Great-grandparent / great-grandchild',
]);

const IN_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'];

// The small line under a name in chapter 6's list: how far apart the two people are, and — where the row
// needs it — why a row that close sits in a group with rows further out. This used to be one caption per
// grouping, which gave a grandparent, a half sibling and an aunt the same number of steps, and the one
// thing the list is for is that those three cannot be told apart by cM despite being different distances.
export const stepsAway = r => `${IN_WORDS[r.steps]} step${r.steps === 1 ? '' : 's'}`;

export function stepsApart(r) {
  const far = `${stepsAway(r)} apart`;
  if (r.rel.startsWith('Half ')) return `${far}, through one shared ancestor instead of two`;
  if (DIRECT_LINE.has(r.rel)) return `${far}, in a direct line`;
  return far;
}

// A normal curve. The submitted distributions are not exactly normal — they lean right — but the report
// publishes a mean and a standard deviation and nothing else, so this is the most that can honestly be
// made of them, and it is only ever used to rank relationships against each other, never as a probability.
const density = (x, mean, sd) =>
  Math.exp(-((x - mean) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));

// The shortest stretch this site counts as shared: the same figure js/meiosis.js works to, so chapters 5
// and 6 agree about what counts as shared at all. Nothing shorter can be told from coincidence.
//
// It has to be a floor here as well as there. Twenty-six rows of the table have min 0 — they record real
// pairs who shared nothing detectable — so `cm >= r.min` alone answered 0 cM with twenty-seven
// relationships and ranked them by curves whose averages, as the note at the top of this file says,
// exclude exactly those zeros. Nothing shared is the absence of a match, not a reading of one.
export const REPORTING_FLOOR = 7;

// Every relationship whose observed range contains this many centimorgans, likeliest first.
//
// `share` weights each relationship's curve at this figure by `n`, how many pairs of that kind were
// actually submitted. The weight matters: the rarest relationships in the table also have the narrowest
// recorded spreads, because only a few dozen pairs were ever submitted for them, and a narrow curve has a
// tall peak. Rank on the curve alone and a half great-great-aunt — 34 submissions — comes out above a
// second cousin at the second cousin's own average, which is nonsense in a real family.
//
// Submission counts are a rough stand-in for how common a relationship is, not a true one: people submit
// the relationships they can name, which over-represents the close ones. So `share` is a way of ordering
// the list and sizing a bar. It is not a probability that the relationship is the right one, and the page
// says so.
export function consistentWith(cm) {
  if (cm < REPORTING_FLOOR) return [];
  const hits = SCP
    .filter(r => cm >= r.min && cm <= r.max)
    .map(r => ({ ...r, d: density(cm, r.avg, r.sd) * r.n }));
  const total = hits.reduce((s, r) => s + r.d, 0) || 1;
  return hits
    .map(r => ({ ...r, share: r.d / total }))
    .sort((a, b) => b.share - a.share);
}

// The distinct meiosis groupings among a set of candidates: how many genuinely different amounts the
// number could be an instance of, as against how many names it could carry. Not distances — see `steps`
// at the top of this file, which is what a reader is told under each name.
export function groupsIn(hits) {
  return [...new Set(hits.map(h => h.grp).filter(g => g != null))].sort((a, b) => a - b);
}
