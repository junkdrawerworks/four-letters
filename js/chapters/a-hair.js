// Chapter 7 — What a hair can say. The evidence table: pick a thing somebody left behind, and see how
// much DNA is on it, how broken that DNA is, which method can reach it, and what answer it can give.
// Then the decay arithmetic, and the two things DNA will not tell anybody.

import { ITEMS, METHODS, HALF_LIFE, LADDER, CELL_PG, AGES, survives, band } from '../evidence.js';
import { cite } from '../sources.js';
import { commas } from '../format.js';
import { readSetting, writeSetting } from '../address.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';

const DEFAULT_ITEM = 'hair-wgs';
let item = DEFAULT_ITEM;
let temp = 2;   // index into HALF_LIFE.temps, default 5 °C
let len = 2;    // index into HALF_LIFE.lengths, default 500 bp
let age = 1;    // index into AGES, default 40 years — the petrous bone in the table above
let root = null;

// The CSS block for prefers-reduced-motion zeroes animation and transition durations; a scroll asked for in
// JavaScript is governed by its own argument instead, so it has to be read here, at the moment of the scroll,
// the way chapters 1 and 3 read it.
const still = matchMedia('(prefers-reduced-motion: reduce)');

const cells = pg => {
  const n = pg / CELL_PG;
  if (n < 1) return 'less than one cell’s worth';
  if (n < 1000) return `about ${commas(Math.round(n))} cells’ worth`;
  return `about ${commas(Math.round(n / 1000))},000 cells’ worth`;
};

const amount = ([lo, hi]) => {
  const unit = v => (v >= 1000 ? `${commas(v / 1000, { maximumFractionDigits: 1 })} ng`
    : `${v} pg`);
  return `${unit(lo)}–${unit(hi)}`;
};

const years = y => {
  if (y >= 1e6) return `${commas(y / 1e6, { maximumFractionDigits: 2 })} million years`;
  if (y >= 1000) return `${commas(Math.round(y))} years`;
  return `${y} years`;
};

// Each of these two draws only the card its buttons change, never the buttons: redrawing the block a
// control sits in drops focus to the body, and a reader working by keyboard then has to tab from the top
// of the page again to press the next one.
// `bring` is set when a tap asked for the redraw, not when the chapter is being mounted: on a phone the ten
// choices are taller than the screen, so after a tap the card they fill in started below the fold every time
// — nothing changed on screen but the button going black. Opening the chapter must not jump anywhere.
function drawTable(bring) {
  const el = root.querySelector('#evidence');
  const it = ITEMS.find(i => i.id === item);
  const m = METHODS[it.method];
  for (const b of root.querySelectorAll('[data-i]')) b.setAttribute('aria-pressed', String(b.dataset.i === item));
  el.innerHTML = `
    <div class="evcard">
      <h4>${it.name}</h4>
      <div class="evgrid">
        <div><b>How much DNA</b><span>${amount(it.yieldPg)}</span><small>${cells(it.yieldPg[1])} at best</small></div>
        <div><b>What survives</b><span>${it.frag}</span></div>
        <div><b>How often it works</b><span>${it.rate}</span></div>
      </div>
      <p class="evmethod"><b>${m.name}.</b> ${m.what.replace(/\s+/g, ' ')}</p>
      <div class="evans">
        <p class="can"><b>Can answer:</b> ${m.answers}</p>
        <p class="cant"><b>Cannot:</b> ${m.cant.replace(/\s+/g, ' ')}</p>
      </div>
      <p class="read">${it.note.replace(/\s+/g, ' ')}</p>
      ${it.cites ? cite(...it.cites) : ''}
    </div>`;

  if (bring) el.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
}

const COLS = HALF_LIFE.lengths.length;
const degrees = t => `${String(t).replace('-', '\u2212')}\u00a0°C`;
// What a cell is, for a reader who arrives at it by keyboard or has it read out: the figure it shows,
// then the row and the column a sighted reader takes from the headers.
const cellsay = (t, l) => `${commas(HALF_LIFE.years[t][l])} years at ${degrees(HALF_LIFE.temps[t])}, `
  + `for ${HALF_LIFE.lengths[l]}-letter stretches`;

let gcells = [];  // the twelve, in reading order: temperature * COLS + length
let gfocus = 0;   // which of them holds the grid's one place in the tab order

// Twelve cells would be twelve stops in the tab order of a reader on their way past the card, so the
// grid is one stop and the arrows walk it, the way chapter 5's histogram does.
const stopAt = (i, move) => {
  gfocus = i;
  for (const [j, c] of gcells.entries()) c.tabIndex = j === i ? 0 : -1;
  if (move) gcells[i].focus();
};

// The decay card, built once. What it holds that changes — the headline, the marked cell, the band — is
// filled in by drawDecay below and never rebuilt, because the cells are buttons: redrawing the block a
// control sits in drops focus to the body, the way the note over drawTable describes.
//
// The twelve half-lives are drawn at once, as the table they are: burial temperature down the side, the
// length of fragment a method needs across the top. What was here before drew one of the twelve as a bar
// on a logarithmic scale, which had to carry a ruled axis and a line of prose saying each step along it
// was ten times the last before it could be read at all — and still answered one setting at a time. The
// three-hundred-fold jump from a warm grave to a frozen one is the shape of the table now, rather than a
// claim in the paragraph under it.
function buildDecay() {
  root.querySelector('#decay').innerHTML = `
    <div class="halfbox">
      <p class="halfnum"><b id="halfnum"></b><small id="halfof"></small></p>
      <p class="hgcap">Every temperature against every fragment length, in years. Tap one and the two
        dials above move to it.</p>
      <div class="hgrid" role="table"
        aria-label="Years until half of the stretches are gone, by burial temperature and fragment length">
        <div class="hgrow hghead" role="row">
          <span role="columnheader"><span class="visually-hidden">Burial temperature</span></span>
          ${HALF_LIFE.lengths.map((v, i) => `<span class="hglen" role="columnheader"
            data-lh="${i}">${v}<span class="hgu"> letters</span></span>`).join('')}
        </div>
        ${HALF_LIFE.temps.map((t, ti) => `
          <div class="hgrow" role="row">
            <span class="hgtemp" role="rowheader" data-th="${ti}">${degrees(t)}</span>
            ${HALF_LIFE.lengths.map((L, li) => `<span role="cell"><button class="hgc" type="button"
              data-c="${ti}-${li}" tabindex="-1" aria-pressed="false"
              aria-label="${cellsay(ti, li)}">${commas(HALF_LIFE.years[ti][li])}</button></span>`).join('')}
          </div>`).join('')}
      </div>
      <p class="read small" id="halfgone"></p>
    </div>

    <div class="halfbox survbox">
      <p class="survband"><b></b><small></small></p>
      <p class="read" id="survsay"></p>
      <p class="read small">A band, and not a figure, on purpose. Two of the three sites this rate was
        measured at — less than ${HALF_LIFE.measured.sitesKm} km apart, and picked because they were as
        alike as nature allows — came out at ${HALF_LIFE.measured.sites[0]} years and
        ${HALF_LIFE.measured.sites[1]} years for the same kind of bone, and at the third the decay did not
        show at all. The paper could not call the gap between those two significant, and pooled all three.
        What pooling cannot remove is how much of the difference between one bone and the next the rate
        leaves unexplained, which is what the paragraph below puts a number on: where a thing lay matters
        as much as how long it has lain there. Nothing here is about any particular find.</p>
    </div>

    <p class="read">Thirty degrees of temperature is worth a factor of three hundred. A 500-letter stretch
      is half gone in thirty years in a warm grave and in 9,500 years in a frozen one, which is why a bone
      from permafrost can out-read a bone from a temperate garden fifty times younger — and why no amount
      of technique will ever produce dinosaur DNA. Even at −5 °C the arithmetic runs out at about seven
      million years.</p>
    <p class="read">These are predictions from a measurement: ${HALF_LIFE.measured.n} radiocarbon-dated
      bones from one small area, chosen so that preservation conditions were as nearly identical as nature
      allows. Decay turned out to follow first-order kinetics, so DNA genuinely has a half-life — measured
      at ${HALF_LIFE.measured.halfLife} years for a ${HALF_LIFE.measured.frag}-letter mitochondrial stretch
      at ${HALF_LIFE.measured.temp}\u00a0°C. Even within that one carefully matched set, age explained only
      ${Math.round(HALF_LIFE.measured.explained * 100)}% of how well the DNA had survived. The rest is
      where it lay.</p>
    ${cite('allentoft-2012')}`;

  gcells = [...root.querySelectorAll('.hgc')];
  const grid = root.querySelector('.hgrid');
  grid.addEventListener('click', e => {
    const b = e.target.closest('.hgc');
    if (!b) return;
    const [t, l] = b.dataset.c.split('-').map(Number);
    temp = t;
    len = l;
    stopAt(t * COLS + l, false);
    drawDecay();
  });
  grid.addEventListener('keydown', e => {
    let r = Math.floor(gfocus / COLS), c = gfocus % COLS;
    switch (e.key) {
      case 'ArrowRight': c++; break;
      case 'ArrowLeft': c--; break;
      case 'ArrowDown': r++; break;
      case 'ArrowUp': r--; break;
      case 'Home': c = 0; break;
      case 'End': c = COLS - 1; break;
      default: return;
    }
    e.preventDefault();   // or the page scrolls under the reader as they walk the table
    r = Math.max(0, Math.min(HALF_LIFE.temps.length - 1, r));
    c = Math.max(0, Math.min(COLS - 1, c));
    stopAt(r * COLS + c, true);
  });
}

function drawDecay() {
  const t = degrees(HALF_LIFE.temps[temp]);
  const L = HALF_LIFE.lengths[len];
  const half = HALF_LIFE.years[temp][len];
  const gone = HALF_LIFE.gone[temp];

  for (const b of root.querySelectorAll('[data-t]')) b.setAttribute('aria-pressed', String(Number(b.dataset.t) === temp));
  for (const b of root.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', String(Number(b.dataset.l) === len));
  for (const b of root.querySelectorAll('[data-y]')) b.setAttribute('aria-pressed', String(Number(b.dataset.y) === age));

  // The marker: the cell the two dials point at, and the row and column names it sits under, which go
  // dark and heavy with it — a fill is a colour and nothing else, and a reader who cannot tell one
  // background from another still has the headers.
  const at = `${temp}-${len}`;
  for (const c of gcells) c.setAttribute('aria-pressed', String(c.dataset.c === at));
  for (const h of root.querySelectorAll('[data-th]')) h.classList.toggle('on', Number(h.dataset.th) === temp);
  for (const h of root.querySelectorAll('[data-lh]')) h.classList.toggle('on', Number(h.dataset.lh) === len);
  // The tab order follows the marker, so a reader tabbing into the grid lands on the cell that is set —
  // unless they are standing in the grid already, in which case it stays under their feet.
  if (!root.querySelector('.hgrid').contains(document.activeElement)) stopAt(temp * COLS + len, false);

  root.querySelector('#halfnum').textContent = years(half);
  root.querySelector('#halfof').textContent = `until half of the ${L}-letter stretches are gone`;
  root.querySelector('#halfgone').textContent = `At ${t}, nothing readable is left after about `
    + `${years(gone)} — by then the average surviving piece is a single letter long.`;

  // The chapter's own question, which a half-life on its own leaves the reader to do in their head: after
  // this long, at this temperature, how much of what your method needs is still there. It is the
  // first-order decay the card already cites, and the answer is a band rather than a figure.
  const buried = AGES[age];
  const left = band(survives(buried, half));
  root.querySelector('.survband b').textContent = `${left.say}.`;
  root.querySelector('.survband small').textContent =
    `${left.range} of the ${L}-letter stretches, after ${years(buried)} at ${t}`;
  root.querySelector('#survsay').textContent =
    `At ${t} half of the ${L}-letter stretches are gone in ${years(half)}, and the dial above is set to `
    + `${years(buried)}. What is left of them is this chapter\u2019s question asked the other way round, `
    + `because a method that needs ${L}-letter stretches can read nothing else: however much DNA is on a `
    + `thing, the pieces shorter than that are invisible to it.`;
}

export function mount(el) {
  root = el;
  // The thing the reader picked is the one setting in this chapter worth sending to somebody, so it goes
  // in the address after the chapter name and is read back out of it here (see js/address.js). An address
  // naming nothing this chapter has — mistyped, or kept from an older version — opens the default and is
  // tidied out of the bar rather than left there to be re-shared still wrong.
  const asked = readSetting();
  item = ITEMS.some(i => i.id === asked) ? asked : DEFAULT_ITEM;
  if (asked && asked !== item) writeSetting('');
  temp = 2;
  len = 2;
  age = 1;

  root.innerHTML = `
    <h2>What a hair can say</h2>
    <p class="intro">This chapter is the one the whole project came from: the claim, repeated on every
      true-crime programme, that they can now get DNA from a hair with no root and from bones that have
      been in the ground for decades. Both are true. The honest version is stranger than the television
      one, and it ends somewhere television rarely goes.</p>

    <section class="card inst">
      <h3>What is on it, and what can read it</h3>
      <p>Pick something somebody left behind.</p>
      <div class="things">
        ${ITEMS.map(i => `<button class="thing" type="button" data-i="${i.id}"
          aria-pressed="${i.id === item}">
          <span class="thname">${i.name}</span>
          <span class="thcond">${i.cond}</span>
        </button>`).join('')}
      </div>
      <div id="evidence"></div>
      ${cite('kapp-2026', 'grisedale-2018', 'doj-mtdna-2022')}
    </section>

    <section class="card inst">
      <h3>The hair, properly</h3>
      <p>A shed hair has no ${term('follicle')} and no living cells. What is in the shaft is the
        wreckage of nuclear DNA: an enzyme cuts it up as the hair is made, and the pieces stay where they
        fall, embedded in ${term('keratin')}. They are 30 to 60 letters long — shorter than the 147
        letters that wrap one ${term('nucleosome')},
        so not even a complete turn of the spool survives.</p>
      <p>The standard forensic test amplifies stretches several hundred letters long. It is not that there
        is too little DNA in a rootless hair. It is that every piece is shorter than the shortest thing the
        test can see. For thirty years that left one option: the mitochondria, which gives a maternal line
        and not a person.</p>
      <p>What changed is that somebody pointed the tools built for 40,000-year-old bones at it. Ancient-DNA
        laboratories had spent two decades learning to sequence ultrashort fragments without amplifying
        anything, because that is all a Neanderthal finger bone offers. Turned on a single 5 cm hair, the
        same methods cover the whole genome twice over.</p>
      <div class="three">
        <div><b>2.18×</b><span>average coverage of the whole genome from one head hair, across 50
          volunteers and 387 libraries</span></div>
        <div><b>99.4%</b><span>agreement with the same person’s saliva, for every hair that reached
          one-fold coverage</span></div>
      </div>
      <p class="read">Most single-hair extractions yield so little DNA that it cannot be measured before
        sequencing: the instruments that quantify DNA cannot see it. You find out how much you had by
        reading it.</p>
      <p class="read">That it has left the laboratory is in the paper too, in its own last paragraph. The
        authors write that they have used this approach to help generate investigative leads for criminal
        investigations and to identify human remains — and that so far they have used it for nothing else:
        violent crime cases, and the DNA of people who have died. Any other use would break the terms of
        service of the databases the method needs, and they write that stronger disincentives should be
        considered.</p>
      ${cite('kapp-2026')}
    </section>

    <section class="card inst">
      <h3>How fast it goes</h3>
      <p>DNA breaks down by a chemical reaction, and chemical reactions go faster when warm. Set a burial
        temperature, the length of fragment your method needs, and how long the thing has been in the
        ground.</p>
      <div class="dials">
        <div class="dial">
          <label>Burial temperature</label>
          <div class="preset-row">
            ${HALF_LIFE.temps.map((v, i) => `<button class="btn small" type="button" data-t="${i}"
              aria-pressed="${i === temp}">${degrees(v)}</button>`).join('')}
          </div>
        </div>
        <div class="dial">
          <label>Fragment you need</label>
          <div class="preset-row">
            ${HALF_LIFE.lengths.map((v, i) => `<button class="btn small" type="button" data-l="${i}"
              aria-pressed="${i === len}">${v} letters</button>`).join('')}
          </div>
        </div>
        <div class="dial">
          <label>How long it has been there</label>
          <div class="preset-row">
            ${AGES.map((v, i) => `<button class="btn small" type="button" data-y="${i}"
              aria-pressed="${i === age}">${years(v)}</button>`).join('')}
          </div>
        </div>
      </div>
      <div id="decay"></div>
    </section>

    <section class="card inst">
      <h3>How little it now takes</h3>
      <div class="ladder">
        ${LADDER.map(s => `<div class="rung"><b>${s.when}</b><span>${s.what}</span></div>`).join('')}
      </div>
      <p class="read">That is the sentence to sit with: in the 1990s a sample needed thousands of cells,
        a stain somebody could see. Now a profile comes off the few skin cells left on a handled object.
        Every bit of that sensitivity is also the subject of the next card.</p>
      ${cite('nist-8351')}
    </section>

    <section class="card inst">
      <h3>What it will not tell you</h3>
      <p>Two limits, both firm, both routinely elided.</p>

      <h4 class="lim">It cannot tell you when the DNA got there.</h4>
      <p>There is no court-ready method for dating a biological stain. Attempts have been made for twenty
        years, using the way RNA decays; the results have been inconsistent, non-linear, or demonstrated
        only on young stains in a laboratory at fixed temperature. The US standards body puts it flatly:
        a DNA statistic says nothing about how or when DNA was transferred, or whether it has anything to
        do with the case.</p>

      <h4 class="lim">It cannot tell you that the person was ever there.</h4>
      <p>In November 2012 a man was murdered in California, and DNA under his fingernails matched Lukis
        Anderson, who was charged with capital murder. He had been in a hospital bed since 10.45 that
        evening, unconscious, brought there by paramedics. The same two paramedics attended the murder
        scene three hours later. Nobody can say exactly what carried his DNA — a pulse oximeter clipped to
        both men’s fingers is the prosecutor’s guess. He spent five months in jail before the charges were
        dropped, and received nothing for them.</p>
      <p class="read">The crime laboratory’s own account calls it probably the first documented case of an
        innocent person’s DNA arriving at a crime scene second-hand. In a controlled experiment, after two
        minutes of hand-to-hand contact, DNA from the person who never touched the knife showed up on it
        85% of the time — and in five samples that person was the only contributor the test found. Two
        minutes is a long handshake, and the study was criticised for it; a later ten-second version still
        made the non-toucher the major source about once in every fourteen tries.</p>
      <p class="read">None of which makes DNA evidence weak. The same standards body says so in the same
        document: that DNA can transfer does not negate its value, and in the very case above, the DNA
        evidence against the three men who were convicted held up. What it means is that the question
        “whose DNA is this?” and the question “what happened here?” are different questions, and the
        second one is not answered by a laboratory.</p>
      ${cite('nist-8351', 'anderson-frontline', 'vanoorschot-1997')}
    </section>

    <section class="card inst">
      <h3>And mixtures</h3>
      <p>One person’s DNA on an object is the easy case. Two or more is where the argument is. The US
        standards body spent four years reviewing it and concluded, among other things, that a
        ${term('likelihood-ratio', 'likelihood ratio')} is <em>assigned</em> and not measured — that different analysts, using the same software on
        the same evidence, may assign different values, and that for any given sample there is no single
        true likelihood ratio.</p>
      <p class="read">Its other finding is quieter and harder: the proficiency tests that certify analysts
        are built mostly around single-source samples and simple two-person mixtures with plenty of DNA,
        which are not the samples that cause the trouble. And the matching step at the heart of
        ${chapterLink('match-list', 'chapter 6')} does not accept mixtures at all.</p>
      ${cite('nist-8351')}
    </section>
  `;

  for (const b of root.querySelectorAll('[data-i]')) {
    b.addEventListener('click', () => { item = b.dataset.i; writeSetting(item); drawTable(true); });
  }
  for (const b of root.querySelectorAll('[data-t]')) {
    b.addEventListener('click', () => { temp = Number(b.dataset.t); drawDecay(); });
  }
  for (const b of root.querySelectorAll('[data-l]')) {
    b.addEventListener('click', () => { len = Number(b.dataset.l); drawDecay(); });
  }
  for (const b of root.querySelectorAll('[data-y]')) {
    b.addEventListener('click', () => { age = Number(b.dataset.y); drawDecay(); });
  }

  drawTable();
  buildDecay();
  drawDecay();
}

export function leave() {
  root = null;
  gcells = [];
  gfocus = 0;
}
