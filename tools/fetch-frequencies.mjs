// Pulls allele frequencies from gnomAD and writes js/frequencies.js with the date they were read.
//
// The frequencies on this site are not typed in from a paper. They are read from gnomAD v4.1 — the largest
// public collection of human variation — and stamped with the day they were read, because they move with every
// release. Run `node tools/fetch-frequencies.mjs` to refresh them.
//
// Genomes only, on purpose: one denominator, 76,156 people, no exome-capture bias, and a clean "not seen in
// any of them" for the rare ones.

import { writeFile } from 'node:fs/promises';

const WANT = [
  ['rs334', '11-5227002-T-A', 'HBB sickle'],
  ['rs113993960', '7-117559590-ATCT-A', 'CFTR F508del'],
  ['rs4988235', '2-135851076-G-A', 'MCM6 lactase persistence (European)'],
  ['rs12913832', '15-28120472-A-G', 'HERC2 blue eyes'],
  ['rs1805007', '16-89919709-C-T', 'MC1R R151C'],
  ['rs3827760', '2-108897145-A-G', 'EDAR V370A'],
  ['rs671', '12-111803962-G-A', 'ALDH2*2'],
  ['rs333', '3-46373452-TACAGTCAGTATCAATTCTGGAAGAATTTCCAG-T', 'CCR5-delta32'],
  ['rs67608943', '1-55046549-C-G', 'PCSK9 Y142X'],
  ['rs1801406', '13-32337751-A-G', 'BRCA2 K1132K'],
  ['rs58596362', '1-156138613-C-T', 'LMNA progeria'],
  ['rs1421085', '16-53767042-T-C', 'FTO'],
  ['rs17822931', '16-48224287-C-T', 'ABCC11 dry earwax'],
  ['rs121908909', '2-166277133-C-T', 'SCN9A W908X'],
  ['rs121908668', '11-68357673-G-T', 'LRP5 G171V'],
];

// gnomAD's own names for the groups it reports.
const GROUPS = {
  afr: 'African / African-American',
  amr: 'Admixed American',
  eas: 'East Asian',
  nfe: 'European (non-Finnish)',
  fin: 'European (Finnish)',
  sas: 'South Asian',
  asj: 'Ashkenazi Jewish',
  mid: 'Middle Eastern',
};

const query = id => `{ variant(variantId: "${id}", dataset: gnomad_r4) {
  variant_id rsids
  genome { ac an populations { id ac an } }
  exome { ac an populations { id ac an } } } }`;

const out = {};
for (const [rsid, id, label] of WANT) {
  const res = await fetch('https://gnomad.broadinstitute.org/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: query(id) }),
  });
  const body = await res.json();
  const v = body?.data?.variant;
  if (!v) {
    // Not in gnomAD at all. For a variant that causes a severe childhood condition that is not inherited,
    // that absence is the finding, so it is recorded rather than dropped.
    out[rsid] = { id, label, absent: true };
    console.log(`${label.padEnd(36)} not in gnomAD`);
    continue;
  }
  // Genomes first: one clean denominator. Exomes only where a variant is too rare to have been seen in them.
  const set = v.genome ?? v.exome;
  const from = v.genome ? 'genomes' : 'exomes';
  const by = {};
  for (const p of set.populations) if (GROUPS[p.id] && p.an) by[p.id] = +(p.ac / p.an).toFixed(5);
  out[rsid] = { id, label, from, ac: set.ac, an: set.an, af: +(set.ac / set.an).toFixed(7), by };
  console.log(`${label.padEnd(36)} ${(out[rsid].af * 100).toFixed(4)}%  (${set.ac}/${set.an}, ${from})`);
  await new Promise(r => setTimeout(r, 400));
}

const today = new Date().toISOString().slice(0, 10);
await writeFile('js/frequencies.js', `// Written by tools/fetch-frequencies.mjs. Do not edit by hand: run the tool.
//
// gnomAD v4.1. \`from\` says which set each row was read from: genomes (76,156 people, so about 152,000 copies of
// each autosomal spot) wherever the variant appears there, exomes (730,947 people) for the ones too rare to have
// turned up in the genomes. \`af\` is how often the changed letter is seen among those copies; \`by\` breaks it
// down by the groups gnomAD reports; \`absent\` means gnomAD has no record of it at all. Read ${today}.

export const READ_ON = '${today}';
export const SOURCE = 'gnomAD v4.1';
export const GROUPS = ${JSON.stringify(GROUPS, null, 2).replace(/"([a-z]+)":/g, '$1:').replace(/"/g, "'")};
export const FREQ = ${JSON.stringify(out, null, 2).replace(/"([a-z_0-9]+)":/g, '$1:').replace(/"/g, "'")};
`);
console.log(`\nwrote js/frequencies.js, read on ${today}`);
