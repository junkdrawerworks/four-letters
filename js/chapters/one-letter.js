// Chapter 3 — One letter.
//
// A gallery of real variants, plotted by how common they are, and split by whether a clinical laboratory would
// call them harmful. The point of the picture is the thing people get wrong: rare and harmful are not the same
// axis, and most changes — including inside the genes everyone has heard of — do nothing at all.

import { CODE, AMINO, transcribe } from '../codons.js';
import { VARIANTS, BIGGER, KINDS, carriers } from '../variants.js';
import { FREQ, GROUPS, READ_ON, SOURCE } from '../frequencies.js';
import { cite } from '../sources.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';
import { commas } from '../format.js';

const FLOOR = 1e-7;      // the left-hand end of the scale: one in ten million
const OFF = 0.07;        // everything left of this is off the scale entirely: never seen by anybody
const place = af => OFF + (1 - OFF) * Math.max(0, Math.min(1, (Math.log10(af) - Math.log10(FLOOR)) / -Math.log10(FLOOR)));
// Written the way the number is easiest to feel: a percentage once it is common enough to mean something,
// one-in-so-many below that, and short of a million below that again.
const pct = (af) => {
  if (!af) return 'never';
  if (af >= 0.01) return `${(af * 100).toFixed(af >= 0.1 ? 0 : 1)}%`;
  const one = 1 / af;
  if (one >= 1e6) return `1 in ${(one / 1e6).toFixed(1)}M`;
  const sig = one >= 1e4 ? Math.round(one / 1e3) * 1e3 : Math.round(one / 10) * 10;
  return `1 in ${commas(sig)}`;
};

const freqOf = v => FREQ[v.rs];
const harmful = v => /^Pathogenic/.test(v.clinsig ?? '');
// The scale on this page is in copies. Where a sentence is about people instead, it says so and takes the
// number from here, so the two figures on one card are the same frequency read two ways.
const peoplePct = af => `${Math.round(carriers(af) * 100)}%`;

export function mount(root) {
  // The chapter opens on the change that makes its point: a letter in the middle of BRCA2, the gene
  // everyone has heard of, that an expert panel has called benign and that millions of people carry.
  // It used to open on progeria, so the first thing a reader met was a fatal childhood disease under a
  // heading about how little most changes do. Progeria is one tap away in the lane below.
  let picked = VARIANTS.find(v => v.rs === 'rs1801406');

  // Harmless first, for the same reason: ten of the fifteen are, and the lesson of the page is that the
  // harmful ones are the exception. The harmful lane used to be the one at the top.
  const lanes = [
    { label: 'Benign, or not a clinical matter at all', rows: VARIANTS.filter(v => !harmful(v)) },
    { label: 'A clinical laboratory would call it harmful', rows: VARIANTS.filter(harmful) },
  ];
  // One axis, one shape. The five labels were written by hand in three styles — "one in ten million",
  // "1 in 100,000", "1 in 1,000", "1 in 10", "everyone" — and on a phone the stylesheet hides the second
  // and the fourth, which left the three odd ones out side by side. Every ratio is written the same way
  // now, off the figure it marks; "everyone" is the only label that is not a ratio and is left alone.
  const ticks = [1e-7, 1e-5, 1e-3, 0.1, 1].map(f =>
    [f, f === 1 ? 'everyone' : `1 in ${commas(Math.round(1 / f))}`]);

  const row = v => {
    const f = freqOf(v);
    const absent = !f || f.absent;
    const at = absent ? 0 : place(f.af);
    return `<button class="vrow" type="button" data-rs="${v.rs}" aria-pressed="${v.rs === picked.rs}">
      <span class="vname">${v.name}</span>
      <span class="vtrack"><b class="vdot${absent ? ' none' : ''}" style="--at:${(at * 100).toFixed(2)}%"></b></span>
      <span class="vnum">${absent ? 'never' : pct(f.af)}</span>
    </button>`;
  };

  root.innerHTML = `
    <h2>One letter</h2>
    <p class="intro">Your ${term('genome')} differs from the next person’s in millions of places. Almost every one of those
      differences does nothing whatsoever. Here are fifteen that have been studied closely enough to say what
      they do — laid out by how common they are, which is not the same question as how much they matter.</p>

    <section class="card inst">
      <div class="scale" id="scale">
        ${lanes.map(l => `
          <p class="lane-label">${l.label}</p>
          <div class="lane">${l.rows
    .slice()
    .sort((a, b) => (freqOf(a)?.af ?? 0) - (freqOf(b)?.af ?? 0))
    .map(row).join('')}</div>`).join('')}
        <div class="scale-axis">
          <span class="vname"></span>
          <span class="vtrack">${ticks.map(([f, label]) =>
    `<i style="--at:${(place(f) * 100).toFixed(2)}%">${label}</i>`).join('')}</span>
          <span class="vnum"></span>
        </div>
      </div>
      <p class="read small">How often the changed letter turns up, across every copy gnomAD has read. Each step
        along the scale is ten times more common than the last; the ring on its own at the far left is a change
        gnomAD has never seen in anybody. Pick one.</p>
      ${cite('gnomad-v4')}
    </section>

    <section class="card inst" id="card"></section>

    <section class="card inst">
      <h3>Two changes that leave the protein exactly as it was</h3>
      <p>${chapterLink('reading', 'Chapter 2’s bench')} has a preset for this — a change that does
        nothing. Both of these swap one
        letter for another and the cell builds precisely the same ${term('amino-acid', 'amino acid')}. One of
        them is carried by about ${peoplePct(FREQ.rs1801406.af)} of people and does nothing — the scale above
        counts copies and everybody has two, so ${pct(FREQ.rs1801406.af)} of copies is that many people with
        at least one. The other causes a disease that ages a child.</p>
      <div class="pairs2" id="pairs2"></div>
      <p class="read">The protein is not the whole story. Between the gene and the protein the cell has to cut
        the message up and paste it back together, and it decides where to cut by reading signals in the
        sequence itself. The progeria change strengthens a signal the cell was never meant to use: 150 letters
        are cut out of the message, 50 amino acids go missing from the middle of the protein, and what is left
        keeps an oily tail it was supposed to shed, so it sticks to the wall of the nucleus and will not let
        go.</p>
      ${cite('eriksson-2003')}
    </section>

    <section class="card inst">
      <h3>And most of it is not one letter</h3>
      <p>“A mutation” suggests a single misspelling. Plenty of what matters is not one.</p>
      <div class="bigger">
        ${BIGGER.map(b => `
          <div class="big">
            <h4>${b.name}</h4>
            <p class="scaleline">${b.scale}</p>
            <p>${b.what.replace(/\s+/g, ' ')}</p>
            <p class="read">${b.lesson.replace(/\s+/g, ' ')}</p>
            ${b.cites ? cite(...b.cites) : ''}
          </div>`).join('')}
      </div>
      <p class="read small">Nothing on this page is a test result or advice about anybody’s health. If a
        question here is a real one for you or your family, the people to ask are a doctor and a genetic
        counsellor, who can look at your actual family and your actual results.</p>
    </section>
  `;

  const cardEl = root.querySelector('#card');
  // The CSS block for prefers-reduced-motion zeroes animation and transition durations; a scroll asked for
  // in JavaScript is governed by its own argument instead, so it has to be asked here. Read at the moment
  // of the scroll, not at mount, so turning the setting on mid-chapter takes effect, as chapter 1's does.
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function renderCard() {
    const v = picked;
    const f = freqOf(v);
    const groups = f?.by ? Object.entries(f.by).sort((a, b) => b[1] - a[1]) : [];
    const top = groups.length ? Math.max(...groups.map(g => g[1])) : 1;
    const links = [
      v.clinvar && [`ClinVar ${v.clinsig}`, `https://www.ncbi.nlm.nih.gov/clinvar/variation/${v.clinvar}/`],
      [`dbSNP ${v.rs}`, `https://www.ncbi.nlm.nih.gov/snp/${v.rs}`],
      f && !f.absent && ['gnomAD', `https://gnomad.broadinstitute.org/variant/${f.id}?dataset=gnomad_r4`],
    ].filter(Boolean);

    cardEl.innerHTML = `
      <h3>${v.name} <span class="chip">${KINDS[v.kind]}</span></h3>
      <p class="vline"><strong>${v.gene}</strong> · ${v.rs} · ${v.change}</p>
      <p class="vline dim">In the protein: ${v.protein}</p>
      <p>${v.what.replace(/\s+/g, ' ')}</p>
      <p class="read">${v.lesson.replace(/\s+/g, ' ')}</p>
      <div class="freq">
        <p class="freq-head">${f?.absent
      ? 'gnomAD has no record of this change in anybody.'
      : `Seen in <strong>${pct(f.af)}</strong> of the ${commas(f.an)} copies gnomAD has read${
        f.from === 'exomes' ? ' (from its exomes: too rare to have turned up in the genomes)' : ''}.`}</p>
        ${groups.length ? `<div class="grp">${groups.map(([g, af]) => `
          <div class="grp-row"><span class="grp-name">${GROUPS[g]}</span>
            <span class="grp-bar"><b style="--w:${((af / top) * 100).toFixed(1)}%"></b></span>
            <span class="grp-num">${af > 0 ? `${(af * 100).toFixed(af >= 0.1 ? 1 : 2)}%` : '0'}</span></div>`).join('')}</div>` : ''}
      </div>
      <p class="src">${links.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}
        · frequencies from ${SOURCE}, read ${READ_ON}</p>
      ${v.cites ? cite(...v.cites) : ''}
    `;
    for (const b of root.querySelectorAll('.vrow')) b.setAttribute('aria-pressed', String(b.dataset.rs === v.rs));
  }

  // The silent pair, worked out rather than asserted: the codon before and after, translated by the same table
  // chapter 2 uses.
  function renderPair() {
    const pairs = [
      { rs: 'rs1801406', from: 'AAA', to: 'AAG', at: 1132, note: `Carried by about ${peoplePct(FREQ.rs1801406.af)} of people. Benign, and an expert panel says so.` },
      { rs: 'rs58596362', from: 'GGC', to: 'GGT', at: 608, note: 'Hutchinson–Gilford progeria. Not inherited: it happens afresh, in one child.' },
    ];
    root.querySelector('#pairs2').innerHTML = pairs.map(p => {
      const v = VARIANTS.find(x => x.rs === p.rs);
      // The table is written in RNA, as the ribosome reads it, so the DNA codon is transcribed first.
      const code = dna => CODE[transcribe(dna)];
      const before = AMINO[code(p.from)], after = AMINO[code(p.to)];
      const same = code(p.from) === code(p.to);
      return `
        <div class="pair">
          <h4>${v.gene} — ${v.name}</h4>
          <div class="codonswap">
            <span class="codon">${[...p.from].map(b => `<b class="b-${b}">${b}</b>`).join('')}</span>
            <span class="arrow">→</span>
            <span class="codon">${[...p.to].map((b, i) => `<b class="b-${b}${b !== p.from[i] ? ' moved' : ''}">${b}</b>`).join('')}</span>
          </div>
          <p class="vline">codon ${p.at}: ${before.name} → ${after.name}
            ${same ? '<strong>— the same amino acid</strong>' : ''}</p>
          <p class="read">${p.note}</p>
        </div>`;
    }).join('');
  }

  root.querySelector('#scale').addEventListener('click', e => {
    const b = e.target.closest('.vrow');
    if (!b) return;
    picked = VARIANTS.find(v => v.rs === b.dataset.rs);
    renderCard();
    cardEl.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });

  renderCard();
  renderPair();
}
