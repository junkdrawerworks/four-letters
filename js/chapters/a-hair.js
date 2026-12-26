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

// The scale the decay bar is drawn on: one year to ten million, by decade. Logarithmic, because the
// half-lives in the table run from 30 years to 158,000 and the ceilings to 6.8 million — a linear scale
// would be a dot and a stripe. It is the same scale at every setting, which is the point: the bar for
// thirty years in a warm grave and the bar for 9,500 in a frozen one have to be comparable, because the
// paragraph under them compares exactly those two. Against an unruled bar with no end, scaled to a
// hard-coded 200,000, that range of 5,267 to one moved the bar by a factor of 3.5.
const DECADES = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7];
const DECADE_NAME = ['1 y', '10', '100', '1k', '10k', '100k', '1M', '10M'];
const SPAN = Math.log10(DECADES[DECADES.length - 1]);
const along = y => `${(Math.log10(y) / SPAN * 100).toFixed(2)}%`;
// A label sitting over its own mark, pulled in at the two ends so it cannot hang off the track.
const anchor = y => {
  const p = Math.log10(y) / SPAN * 100;
  return p > 86 ? 'translateX(-100%)' : p < 14 ? 'none' : 'translateX(-50%)';
};

function drawDecay() {
  const el = root.querySelector('#decay');
  const t = HALF_LIFE.temps[temp];
  const L = HALF_LIFE.lengths[len];
  const half = HALF_LIFE.years[temp][len];
  const gone = HALF_LIFE.gone[temp];

  for (const b of root.querySelectorAll('[data-t]')) b.setAttribute('aria-pressed', String(Number(b.dataset.t) === temp));
  for (const b of root.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', String(Number(b.dataset.l) === len));
  for (const b of root.querySelectorAll('[data-y]')) b.setAttribute('aria-pressed', String(Number(b.dataset.y) === age));

  // The chapter's own question, which a half-life on its own leaves the reader to do in their head: after
  // this long, at this temperature, how much of what your method needs is still there. It is the
  // first-order decay the card already cites, and the answer is a band rather than a figure.
  const buried = AGES[age];
  const left = band(survives(buried, half));
  const temps = String(t).replace('-', '\u2212');

  el.innerHTML = `
    <div class="halfbox">
      <p class="halfnum"><b>${years(half)}</b><small>until half of the ${L}-letter stretches are gone</small></p>
      <div class="halfbar">
        <b style="--w:${along(half)}"></b>
        ${DECADES.slice(1, -1).map(d => `<i style="--at:${along(d)}"></i>`).join('')}
        <u style="--at:${along(gone)}"></u>
      </div>
      <div class="halfticks">
        ${DECADES.map((d, i) => `<span style="--at:${along(d)};transform:${anchor(d)}">${DECADE_NAME[i]}</span>`).join('')}
      </div>
      <div class="halfticks halfgone">
        <i style="--at:${along(gone)}"></i>
        <span style="--at:${along(gone)};transform:${anchor(gone)}">nothing readable left</span>
      </div>
      <p class="read small">Each step along the scale is ten times longer than the last. At
        ${temps}\u00a0°C, nothing readable is left after about ${years(gone)}.</p>
    </div>

    <div class="halfbox survbox">
      <p class="survband"><b>${left.say}.</b>
        <small>${left.range} of the ${L}-letter stretches, after ${years(buried)} at
          ${temps}\u00a0°C</small></p>
      <p class="read">At ${temps}\u00a0°C half of the ${L}-letter stretches are gone in ${years(half)}, and
        the dial above is set to ${years(buried)}. What is left of them is this chapter\u2019s question
        asked the other way round, because a method that needs ${L}-letter stretches can read nothing
        else: however much DNA is on a thing, the pieces shorter than that are invisible to it.</p>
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
              aria-pressed="${i === temp}">${String(v).replace('-', '\u2212')}\u00a0°C</button>`).join('')}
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
  drawDecay();
}

export function leave() {
  root = null;
}
