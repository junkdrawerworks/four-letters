// Chapter 9 — Your own. The last chapter: what a consumer test reads, who else it speaks for, and
// what is left when you ask for it back. Nothing here asks for anybody's genotype, and nothing is stored.

import { TESTS, DATABASES, DATABASES_AS_OF, REACH, relatives, FOUND, PANEL, DELETION, GENOME_BP } from '../consumer.js';
import { cite } from '../sources.js';
import { commas } from '../format.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';

let test = 'array';
let kids = 2;
let root = null;
let canvas = null;

const share = bp => {
  const p = (bp / GENOME_BP) * 100;
  if (p >= 10) return `${p.toFixed(0)}%`;
  if (p >= 1) return `${p.toFixed(1)}%`;
  return `${p.toFixed(3)}%`;
};

// Which of the ten thousand cells are lit. They used to be the first N, so the array's two sat jammed in
// the top-left corner where the grid meets the card edge, and targeted sequencing's 875 filled eight and
// three-quarter solid rows across the top, reading as one contiguous slab of genome. The page says the
// opposite: the array's own text says everything between the probed positions is filled in statistically,
// and chapter 6 says the profile is positions scattered across the genome. So they are spread: one cell
// per even slice of the grid, nudged within its own slice so that two marks never line up in a column.
// The nudge comes off a fixed hash of the slice number, so the picture is the same every visit, and the
// slices do not overlap, so the count is exactly right — which it has to be: it is the whole point.
export function litCells(lit) {
  const on = new Uint8Array(10000);
  if (lit <= 0) return on;
  if (lit >= 10000) return on.fill(1);
  const slot = 10000 / lit;
  const within = Math.floor(slot);
  for (let k = 0; k < lit; k++) {
    const h = Math.imul((k + 1) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    on[Math.floor(k * slot) + (within > 1 ? h % within : 0)] = 1;
  }
  return on;
}

// A hundred by a hundred: ten thousand cells, each one hundredth of one per cent of the genome. It is the
// only honest way to draw a share this small — a bar would round it to nothing.
function paint() {
  if (!canvas) return;
  const lit = Math.round((TESTS.find(t => t.id === test).bp / GENOME_BP) * 10000);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  canvas.width = w * dpr;
  canvas.height = w * dpr;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, w);
  const cell = w / 100;
  const css = getComputedStyle(document.documentElement);
  const off = css.getPropertyValue('--grid').trim() || '#e3e3dc';
  const on = css.getPropertyValue('--A').trim() || '#1f8f52';
  const marks = litCells(lit);
  for (let i = 0; i < 10000; i++) {
    const x = (i % 100) * cell;
    const y = Math.floor(i / 100) * cell;
    g.fillStyle = marks[i] ? on : off;
    g.fillRect(x + 0.5, y + 0.5, Math.max(1, cell - 1), Math.max(1, cell - 1));
  }
  // Two cells in ten thousand are three pixels across on a phone, and spreading them does not make them
  // easier to find. A ring round each one does, without making the mark itself look bigger than it is.
  if (lit > 0 && lit <= 20) {
    g.strokeStyle = on;
    g.lineWidth = 1;
    for (let i = 0; i < 10000; i++) {
      if (!marks[i]) continue;
      g.beginPath();
      g.arc((i % 100) * cell + cell / 2, Math.floor(i / 100) * cell + cell / 2, cell * 3.2, 0, Math.PI * 2);
      g.stroke();
    }
  }
}

// Neither of these redraws the buttons that drive it, and the canvas stays where it is: redrawing the
// block a control sits in drops focus to the body, and a reader working by keyboard then has to tab from
// the top of the page again to press the next one.
function drawTests() {
  const el = root.querySelector('#tests');
  const t = TESTS.find(x => x.id === test);
  const lit = Math.round((t.bp / GENOME_BP) * 10000);
  for (const b of root.querySelectorAll('[data-t]')) b.setAttribute('aria-pressed', String(b.dataset.t === test));
  paint();
  el.innerHTML = `
    <p class="gcap">Ten thousand squares, one hundredth of one per cent of the genome each.
      <b>${lit === 0 ? 'Fewer than one' : commas(lit)}</b> ${lit === 1 ? 'is' : 'are'} lit:
      ${share(t.bp)} of your DNA.</p>
    <div class="tcard">
      <h4>${t.name}</h4>
      <p class="tmeta">${t.when}</p>
      <p>${t.how.replace(/\s+/g, ' ')}</p>
      <p class="read"><b>What it misses.</b> ${t.limit.replace(/\s+/g, ' ')}</p>
    </div>`;
}

function drawFamily() {
  const el = root.querySelector('#family');
  const rows = relatives(kids);
  const total = rows.reduce((s, r) => s + r.n, 0);
  const max = Math.max(...rows.map(r => r.n));
  for (const b of root.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', String(Number(b.dataset.k) === kids));
  // relatives() drops every row the tree has nobody for and comes back furthest-last, so the last row is
  // how far the list really reaches. The caption said "out to second cousins" at every setting, and at
  // one child per couple there are no cousins of any degree in it: the tree is parents, one child and
  // four grandparents, and the headline described a reach the table underneath it did not have.
  el.innerHTML = `
    <p class="bignum"><b>${total}</b><small>living blood relatives your one test would match, out to
      ${rows.at(-1).rel.toLowerCase()}</small></p>
    <div class="fam">
      ${rows.map(r => `<div class="famrow">
        <span class="famrel">${r.rel}</span>
        <span class="fambar"><b style="--w:${(r.n / max) * 100}%"></b></span>
        <span class="famn">${r.n}</span>
        <span class="famcm">~${commas(r.cm)} cM</span>
      </div>`).join('')}
    </div>
    <p class="read">This is the asymmetry that makes genetic data unlike every other kind. Your address
      is yours. Your messages are yours. Your genome is half your mother’s, half your father’s, and a
      quarter of each grandparent’s — so consenting to a test is consenting on behalf of people who were
      never asked, including ones who would say no, and including everybody who comes after you.</p>
    <p class="read small">The counts are the arithmetic of a tree of that shape; the centimorgan figures
      are the Shared cM Project averages from ${chapterLink('match-list', 'chapter 6')}. Real families
      are messier in both directions.</p>
    ${cite('shared-cm-v4')}`;
}

export function mount(el) {
  root = el;
  test = 'array';
  kids = 2;

  // The eight things the opening sentence names are the eight chapters before it, in order, so that
  // sentence is the contents page the piece never had: the one place the whole argument is listed at
  // once, and now the one place a reader can go back to any part of it from.
  const recap = [
    chapterLink('thread', 'a molecule'),
    chapterLink('reading', 'a code'),
    chapterLink('one-letter', 'a variant'),
    chapterLink('not-just-us', 'a species'),
    chapterLink('half-of-each', 'a meiosis'),
    chapterLink('match-list', 'a match list'),
    chapterLink('a-hair', 'a hair'),
    chapterLink('a-face', 'a face'),
  ].join(', ');

  root.innerHTML = `
    <h2>Your own</h2>
    <p class="intro">Eight chapters of other people’s DNA: ${recap}. This one is about the test in the
      drawer, or the one in the advertisement, and what it is actually doing. About ${(REACH.total / 1000000).toFixed(0)} million
      kits have been taken. About one American in five has done it.</p>
    <!-- The one-in-five is the only number in this chapter that no card below restates, so its source
         sits here rather than under a card. The 58 million is the five databases added up, and the card
         that charts them cites where their sizes come from. -->
    ${cite('yougov-2025')}

    <section class="card inst">
      <h3>How much of you it reads</h3>
      <p>The first thing worth knowing is the smallest and the least advertised.</p>
      <div class="preset-row">
        ${TESTS.map(x => `<button class="btn" type="button" data-t="${x.id}"
          aria-pressed="${x.id === test}">${x.name}</button>`).join('')}
      </div>
      <div class="gridwrap"><canvas id="gcanvas" aria-hidden="true"></canvas></div>
      <div id="tests"></div>
      ${cite('ftdna-ngs', 'myheritage-360')}
    </section>

    <section class="card inst">
      <h3>Why your percentages changed</h3>
      <p>An ancestry estimate is not a measurement. It is a comparison: your DNA set against a panel of
        people whose origins are known, window by window, and scored. Change the panel, or the maths, and
        the answer changes while your DNA sits exactly where it was.</p>
      <div class="three">
        <div><b>${(PANEL.before.samples / 1000).toFixed(0)}k → ${(PANEL.after.samples / 1000).toFixed(0)}k</b>
          <span>people in one company’s reference panel, between ${PANEL.before.year} and ${PANEL.after.year}</span></div>
        <div><b>${PANEL.before.regions} → ${PANEL.after.regions}</b>
          <span>regions it reports, after one of them was split into fourteen</span></div>
        <div><b>0</b><span>letters of your DNA that changed</span></div>
      </div>
      <p class="read">This is not a scandal; it is the method working. The estimate is a model output with
        a confidence interval, handed to you as a tidy pie chart. The pie chart is the part that lies.
        ${chapterLink('not-just-us', 'Chapter 4’s lesson')} applies here too: a percentage is only as
        meaningful as the thing it is
        measured against.</p>
      ${cite('ancestry-regions-2026')}
    </section>

    <section class="card inst">
      <h3>Who else you are testing</h3>
      <p>One person spits in a tube. How many people does that speak for?</p>
      <div class="dial">
        <label>Children per couple, through the whole tree</label>
        <div class="preset-row">
          ${[1, 2, 3, 4].map(k => `<button class="btn small" type="button" data-k="${k}"
            aria-pressed="${k === kids}">${k}</button>`).join('')}
        </div>
      </div>
      <div id="family"></div>
    </section>

    <section class="card inst">
      <h3>What people actually find</h3>
      <p>The largest survey of relative-finder users — people who volunteered to answer one company’s
        email — asked ${commas(FOUND.n)} of them what happened.</p>
      <div class="three">
        <div><b>${Math.round(FOUND.learned * 100)}%</b><span>learned the identity of at least one genetic relative they had not known</span></div>
        <div><b>${Math.round(FOUND.newThing * 100)}%</b><span>learned something new about themselves or their family, “including potentially disruptive information”</span></div>
        <div><b>${Math.round(FOUND.notParent * 100)}%</b><span>learned that the person they believed was their biological parent was not</span></div>
      </div>
      <p class="read">Three per cent sounds small until you put it against the number of kits: in this one
        survey it is ${commas(FOUND.notParentN)} people. And it is one survey — a single email from
        FamilyTreeDNA to about a million of its own customers and contacts, open for eight days in October
        2020, answered by whoever chose to answer it.</p>
      <p class="read">Its own headline is the calmer one. Across everyone who learned something new, three
        quarters called the consequences for themselves positive or neutral; among the people who learned
        that a parent was not their biological parent, 72 per cent still did. Regret was measured on a
        scale from 0 to 100: the mean was 10 across all the discoveries and 15 in that group, with
        standard deviations of 14.0 and 19.9. Two groups scored above the rest — that one, and the people
        who learned they were donor-conceived. Highest, in a survey where regret was low almost
        everywhere.</p>
      <p class="read">And the thing that is almost never said in the advertisement: you cannot choose to
        receive only the pleasant version. The match list is the product.</p>
      <p class="read small">If a line in this chapter is about you rather than about a survey, the people
        who do this for a living are genetic counsellors.</p>
      ${cite('guerrini-2022')}
    </section>

    <section class="card inst">
      <h3>Where the files are</h3>
      <div class="kdbs">
        ${DATABASES.map(d => `<div class="kdbrow">
          <span class="kdbname">${d.name}</span>
          <span class="kdbbar"><b style="--w:${(d.kits / 30000000) * 100}%"></b></span>
          <span class="kdbn">${(d.kits / 1000000).toFixed(1)}m${d.est ? '*' : ''}</span>
          <span class="kdbpol ${d.police ? 'yes' : 'no'}">${d.police ? 'police may search, if you opt in' : 'closed to police'}</span>
        </div>`).join('')}
      </div>
      <p class="read small">Kits, not people, and as they stood in ${DATABASES_AS_OF}: many testers are in
        more than one, and these count everyone ever tested rather than active accounts. *GEDmatch’s figure
        is an outside projection, not a company number.</p>
      <p class="read">${chapterLink('match-list', 'Chapter 6’s arithmetic')} lands here. The 2018
        projection was that about
        ${(REACH.enough / 1000000).toFixed(0)} million people of one ancestry would be enough to put a third
        cousin within reach of almost anybody in that group. There are now
        ${(REACH.total / 1000000).toFixed(0)} million kits. But they
        are not one pool: the three largest are closed to law enforcement, and genealogists working with
        police are left with the ${(REACH.policeDbs / 1000000).toFixed(0)} million kits in the other two,
        about ${Math.round((REACH.policeDbs / REACH.total) * 100)} per cent of the kits that exist. And
        that, as chapter 6 says, is the ceiling and not the pool: in both of them a profile is matched only
        if its own setting allows it, and neither company publishes how many profiles that leaves. The gap
        is a policy, not a law of nature, and policies move in both directions.</p>
      ${cite('thednageek-2026', 'erlich-2018', 'gedmatch-privacy', 'ftdna-privacy', 'ftdna-iggm')}
    </section>

    <section class="card inst">
      <h3>If you ask for it back</h3>
      <div class="qa">
        ${DELETION.map(d => `<div class="qrow">
          <span class="q">${d.q}</span>
          <span class="a">${d.a.replace(/\s+/g, ' ')}</span>
        </div>`).join('')}
      </div>
      <p class="read">None of that is hidden. It is in the privacy statement, in order, in plain words.
        It is simply not what people picture when they click delete.</p>
      <p class="read">What is still yours to decide, while the account exists: whether the laboratory keeps
        the sample, whether research that has not been done yet may use your data, and whether you appear
        on anybody’s match list. All three are settings. The time to read them is before, not after.</p>
      ${cite('23andme-privacy')}
    </section>

    <section class="card inst">
      <h3>The part that is straightforwardly good</h3>
      <p>It would be easy to end this on the alarming note, and that would be its own kind of dishonesty.
        The same databases and the same arithmetic identified nineteen people in a single year who had been
        unknown for an average of twenty-seven years — somebody’s mother, somebody’s son, buried under a
        number. There are tens of thousands more.</p>
      <p>And the ordinary case: people find the half-sibling they suspected, the grandfather nobody
        talked about, the branch that went to another country and was never heard from again. Most of the
        time, the thing it does is tell someone true about where they came from.</p>
      ${cite('ddp-2025')}
    </section>

    <section class="card inst last">
      <h3>Four letters</h3>
      <p>Everything in these nine chapters is one molecule doing one thing: a sequence of four letters,
        copied, with the copying imperfect. The imperfections are what make a species, what make a face,
        what make an illness, what make you findable through a cousin you have never met.</p>
      <p>The DNA in one of your cells is two metres long end to end and two nanometres wide. The same
        four letters spell out a banana, a bacterium and the person who left a hair at a crime scene in
        1977. The parts that look like magic on television are, every one of them, arithmetic — and the
        arithmetic has edges, which is the most useful thing to know about it.</p>
      <p class="read">Nothing you did on this page was recorded. There is nowhere here to enter a real
        ${term('genotype')}, and no result that belongs to anybody. That was deliberate: the point was never to tell
        you about you. It was to show you what the machinery can and cannot do, so that the next time
        somebody on television says the DNA told them who it was, you know which part of that is true.</p>
    </section>
  `;

  canvas = root.querySelector('#gcanvas');
  for (const b of root.querySelectorAll('[data-t]')) {
    b.addEventListener('click', () => { test = b.dataset.t; drawTests(); });
  }
  for (const b of root.querySelectorAll('[data-k]')) {
    b.addEventListener('click', () => { kids = Number(b.dataset.k); drawFamily(); });
  }

  drawTests();
  drawFamily();
  window.addEventListener('resize', paint);
}

export function leave() {
  window.removeEventListener('resize', paint);
  canvas = null;
  root = null;
}
