// What predicting appearance from DNA actually achieves, in the numbers its own authors publish.
//
// This page does not reproduce the prediction model itself. The published coefficients would let anyone
// build a working predictor, and several hobby projects have; but the manual carries an all-rights-reserved
// notice over them, so they are left where they are and the official tool is linked instead. What is here
// is the performance — which the same documentation publishes, and which is the honest subject anyway.
//
//   auc   area under the ROC curve: shown one person with the trait and one without, how often the model
//         ranks them the right way round. 0.5 is a coin toss, 1.0 is perfect. It is the number that gets
//         quoted, and on its own it flatters.
//   sens  sensitivity: of the people who really have this trait, the share the model calls correctly.
//         This is the number that gets left out.
//   spec  specificity: of the people who do not, the share it correctly leaves alone.
//   bal   balanced accuracy, the average of the two. 0.5 means no better than guessing.

import { term } from './terms.js';

export const TRAITS = {
  eye: {
    name: 'Eye colour',
    n: 9466,
    rows: [
      { cat: 'Blue', auc: 0.94, sens: 0.92, spec: 0.88, bal: 0.90, verdict: 'good' },
      { cat: 'Intermediate', auc: 0.74, sens: 0.00, spec: 0.99, bal: 0.50, verdict: 'never' },
      { cat: 'Brown', auc: 0.95, sens: 0.91, spec: 0.88, bal: 0.89, verdict: 'good' },
    ],
    note: `Read the middle row again. The model has never once correctly called an intermediate eye — green,
           hazel, blue-green — and its balanced accuracy for that category is 0.50, which is a coin toss. Yet
           its ${term('auc', 'AUC')} is 0.74, which in a summary table looks like a working predictor.`,
  },
  hair: {
    name: 'Hair colour',
    n: 1878,
    rows: [
      { cat: 'Blond', auc: 0.81, sens: 0.66, spec: 0.78, bal: 0.72, verdict: 'weak' },
      { cat: 'Brown', auc: 0.74, sens: 0.66, spec: 0.67, bal: 0.66, verdict: 'weak' },
      { cat: 'Red', auc: 0.93, sens: 0.62, spec: 0.99, bal: 0.81, verdict: 'good' },
      { cat: 'Black', auc: 0.86, sens: 0.35, spec: 0.98, bal: 0.66, verdict: 'weak' },
      { cat: 'Light or dark', auc: 0.91, sens: 0.59, spec: 0.96, bal: 0.78, verdict: 'good' },
    ],
    note: `Red hair is the one it does well, because red hair is close to a single-gene trait. Everything
           else is built on 1,878 people, and hair colour changes with age and with dye — two of the error
           sources the authors name themselves.`,
  },
  skin: {
    name: 'Skin colour',
    n: 1423,
    rows: [
      { cat: 'Very pale', auc: 0.83, sens: 0.09, spec: 0.99, bal: 0.54, verdict: 'never' },
      { cat: 'Pale', auc: 0.76, sens: 0.67, spec: 0.69, bal: 0.69, verdict: 'weak' },
      { cat: 'Intermediate', auc: 0.78, sens: 0.58, spec: 0.81, bal: 0.69, verdict: 'weak' },
      { cat: 'Dark', auc: 0.98, sens: 0.53, spec: 0.99, bal: 0.76, verdict: 'weak' },
      { cat: 'Dark to black', auc: 0.99, sens: 0.92, spec: 0.99, bal: 0.96, verdict: 'good' },
    ],
    note: `The shape here matters more than any single number. The model is close to perfect at the dark end
           and close to useless at the pale end: &ldquo;very pale&rdquo; has an AUC of 0.83 and catches nine per cent of
           the people who are actually very pale. A system that works best at one end of a range and worst at
           the other is not a neutral instrument.`,
  },
};

// 194 people from the United States, used in no part of building or validating the model. The honest test.
export const TEST_SET = {
  n: 194,
  eye: {
    right: 155,
    note: 'Eye colour: 155 of 194 correct — 80%.',
    excl: { right: 156, of: 162, note: 'Leave out the people with intermediate eyes and it is 96%.' },
    inter: { n: 33, right: 0, blue: 26, brown: 7 },
  },
  hair: { right: 149, note: 'Hair colour: 149 of 194 — 77%.' },
  skin: {
    right: 177, note: 'Skin colour on a three-point scale: 177 of 194 — 91%.',
    five: { right: 156, note: 'On the five-point scale it falls to 80%, and 32 of the errors are shades of pale mistaken for one another.' },
  },
};

// What it will not give you, and the best published attempt at each. Ordered worst-to-best is not the
// point; ordered by how often people assume it works is.
export const CANNOT = [
  {
    trait: 'A face',
    best: 'no published model predicts one',
    why: `Facial shape is spread across a great many positions, each contributing almost nothing, and the
          genome-wide studies have turned up few causative ones. Against that, sexual dimorphism — taking
          ancestry into account — explains 13% of the total shape variation in the face, and ancestry,
          taking sex into account, explains 10%. So a predicted face is mostly a population average wearing
          a sex and an ancestry.`,
    quote: `Claims to currently be able to predict facial appearance from forensic DNA specimens are
            spurious, being largely based on sex and genomic ancestry rather than actual genetic variables
            that determine facial shape, and thus are far from any reliable application.`,
    who: 'a final technical report to the US National Institute of Justice',
    cites: ['spritz-nij', 'hallgrimsson-2014'],
  },
  {
    trait: 'Height',
    best: 'about ±5 cm, from the best-powered polygenic score in human genetics',
    why: `Twelve thousand positions, found in 5.4 million people, account for roughly 40% of height
          variation among Europeans. In practice a score alone predicts a child’s adult height to about
          5 cm either way — a window that covers most of the adult population. Even a perfect score would
          leave around 3 cm, and accuracy roughly halves outside European ancestry.`,
    cites: ['yengo-2022'],
  },
  {
    trait: 'Age',
    best: '±3 to 4 years from blood, ±5 to 6 from saliva',
    why: `The one thing on this list that works — and it is not read from the sequence at all. It is read
          from methylation, a chemical mark laid on top of DNA that changes through life. It also degrades:
          the decades-old bone that gives you an eye colour may give you no age at all.`,
    cites: ['horvath-clock'],
  },
  {
    trait: 'Hair texture',
    best: 'AUC 0.66',
    why: `Shown one curly-haired person and one straight-haired person, the model picks correctly about two
          times in three. A coin picks correctly one time in two.`,
    cites: ['pospiech-2018'],
  },
  {
    trait: 'Freckles',
    best: 'AUC 0.75 for present or absent',
    why: `Marginal, and freckling changes with sun and with age anyway.`,
    cites: ['kuklabartoszek-2019'],
  },
  {
    // Three figures sat here with nothing behind them, and two of them were loose. Body mass was "under a
    // fifth", which is true of 6% but says something much bigger: Yengo et al. 2018's genome-wide
    // significant SNPs explain ~6.0% of BMI variance in an independent sample, so the tile says 6.
    // Handedness was "about six per cent", which is one of the two estimates Cuellar-Partida et al. 2021
    // report and the paper itself calls the disparity large: 3.45% by LD score regression, 5.87% by REML.
    // Voice pitch's 17% was right — the highest SNP heritability in Gísladóttir et al. 2023, measured
    // while reading aloud, 95% CI 9 to 24.
    trait: 'Baldness, body mass, handedness, voice',
    best: 'nothing usable',
    why: `Baldness needs an age the DNA cannot give. For body mass, the variants found in 700,000
          Europeans cover about 6% of the variation in it. Left-handedness, 3 to 6% of the liability,
          depending on the method. Voice pitch, 17% at best.`,
    cites: ['yengo-2018', 'cuellar-partida-2021', 'gisladottir-2023'],
  },
];

// Two incidents, often conflated, which are different cases in different countries.
export const INCIDENTS = [
  {
    where: 'East Bay Regional Park District, California',
    when: '2020, first reported in 2024',
    what: `A detective asked for a predicted face — generated from crime-scene DNA for a 1990 case — to be
           run through facial recognition software. It is not established whether anyone did it. The
           company that made the prediction has prohibited exactly this in its terms since 2016, and has
           acknowledged it has no way to enforce that.`,
    why: `A predicted face is not a photograph of anybody. Matching it against a database of real faces is
          a search for people who resemble a statistical average.`,
    cites: ['eff-2024'],
  },
  {
    where: 'Edmonton, Alberta',
    when: 'October 2022',
    what: `A police service released a predicted composite in a 2019 assault case: a Black man, rendered at
           age 25 with a body mass index of 22. Both of those were defaults, because DNA gives neither.
           Two days later the service withdrew the image and apologised. The chief operating officer of its
           community safety and well-being bureau said that “the potential that a visual profile can provide
           far too broad a characterization from within a racialized community and in this case, Edmonton’s
           Black community, was not something I adequately considered”. A police spokesman later said that
           no suspect has been arrested in the case.`,
    why: `The composite stayed on the vendor’s site as a featured case for nearly two years afterwards,
          removed only when a journalist asked.`,
    cites: ['edmonton-2022', 'intercept-2025'],
  },
];
