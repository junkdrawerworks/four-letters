// Chapter 6 — The match list. Three instruments: what a shared-cM number can and cannot tell you, the
// one thing that separates the two names it most often cannot, and an invented cold case worked by the
// real method, one step at a time, with the reader doing the narrowing.

import { SCP, SCP_ANALYSED, stepsApart, stepsAway, REPORTING_FLOOR, consistentWith, groupsIn }
  from '../shared-cm.js';
import { SAMPLE, DATABASES, MATCHES, TAIL, CLUSTERS, FILTERS, START_POOL, SNAGS } from '../case.js';
import { REACH } from '../consumer.js';
import { MAP, TOTAL_CM, reportedCm } from '../genetic-map.js';
import { rng, siblings } from '../meiosis.js';
import { bar, markBoth } from '../karyo.js';
import { cite } from '../sources.js';
import { commas } from '../format.js';
import { readSetting, writeSetting } from '../address.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';

// How big the pool police may search is, in millions, written once and used twice in the step below and
// again by chapter 9. It comes off the two searchable rows of the kit counts chapter 9 charts, so the two
// chapters cannot drift apart about one pool — which is what they had done.
const POLICE_M = (REACH.policeDbs / 1000000).toFixed(0);

// Instrument A's state: the number in the box. Instrument B's: which step, which databases were picked,
// which matches have been read, and which filters are on.
const DEFAULT_CM = 218;
let cm = DEFAULT_CM;
let step = 0;
let picked = new Set();
// Whether the four databases have been checked. Until they have, the picks are a guess and nothing on
// them says who was right.
let revealed = false;
// Whether the 2019 history under the four cards is open. What the two settings are today stays in the
// open with its sources; the paragraph on how FamilyTreeDNA's used to be set, and the press release
// behind it, go behind the same kind of fold the relationship list above uses — a button that says what
// it opens, carries aria-expanded and aria-controls, and so works under a finger and under the Tab key
// alike. Two of this chapter's own calls landed in that one step and it had grown to three phone
// screens from the top of the cards to the end of its sources.
let showHistory = false;
let read = new Set();
let filters = new Set();
let showAll = false;
let root = null;

// The highest figure the report records against anything, which is the top of a parent and child's range.
// Read off the table rather than typed in beside it, so the two cannot drift apart.
const SCALE_TOP = Math.max(...SCP.map(r => r.max));
// One whole copy of a genome, as a testing company counts it, which is what a parent hands a child. The
// parent row of the card below is the one place on the page that quotes it; the line above the scale used
// to quote it too, next to the 3,720 cM the report records, where the smaller figure read as a ceiling
// below the number it was explaining.
const WHOLE_COPY = Math.round(reportedCm(TOTAL_CM));
// Where the box and the slider stop, which is deliberately past the top of the recorded scale. Every
// whole number from the reporting floor to SCALE_TOP has at least one relationship against it — there is
// no gap, and test/match-list.test.mjs fails if one ever appears — so a control stopping at SCALE_TOP can
// never produce an empty list, and the card's answer for a figure above the scale could not be reached at
// all. It is the one place the chapter says why there is nothing up there: a parent already hands on a
// whole copy, so a bigger number is not more DNA. A round figure past the scale leaves a band of the
// slider, rather than a single step at its very end, that reaches it.
const MAX_CM = 4000;
// How many relationships the list shows before the rest are folded away. The list runs to thirty rows at
// the low end, which is more than a phone should open on.
const TOP_N = 8;
// Small counts are spelled out, the way the rest of the chapter writes them.
const SMALL = ['no', 'one', 'two', 'three', 'four', 'five'];
const up = s => s[0].toUpperCase() + s.slice(1);

// The presets are the numbers worth knowing: a sibling, the figure that makes the chapter's whole point in
// one screen, the middle of the first-cousin range, the number this chapter's case turns on, and the one
// where almost nothing can be said. 1,500 cM is there because it is the shortest list on the scale that
// still cannot be read: exactly three names, at three different distances through a family — three steps
// to an aunt, two in a direct line to a grandparent, two through one shared ancestor to a half sibling —
// all expected to share the same amount, so no amount of DNA separates them. Nothing on the page used to
// take a reader there; they had to find it with the slider. These six are also the only figures that this
// chapter will put in the address, so adding a seventh adds a seventh shareable link (see setCm).
const PRESETS = [
  { cm: 2613, why: 'a full sibling' },
  { cm: 1500, why: 'a grandparent, an aunt or a half sibling' },
  { cm: 866, why: 'the first-cousin average' },
  { cm: 400, why: 'where it gets hard' },
  { cm: 218, why: 'this chapter’s case' },
  { cm: 73, why: 'a third cousin' },
];

// The controls are written once, by mount(), and nothing redraws them afterwards. They used to be part of
// the answer below and were re-created on every input event: each keystroke went back in at the front of the
// number, so 1-7-5-0 read 10, then 710, then 3720, backspace never removed anything, and a drag of the slider
// got one event before the element went out from under the pointer and the drag died with it.
function lookupControls() {
  return `
    <div class="cmrow">
      <label for="cmin">Shared DNA</label>
      <input type="number" id="cmin" min="0" max="${MAX_CM}" step="1" value="${cm}">
      <span class="cmunit">cM</span>
    </div>
    <input type="range" id="cmrange" class="cmslide" min="0" max="${MAX_CM}" step="1" value="${cm}"
      aria-label="Shared DNA">
    <div class="preset-row">
      ${PRESETS.map(p => `<button class="btn small" type="button" data-cm="${p.cm}"
        aria-pressed="${cm === p.cm}">${commas(p.cm)} — ${p.why}</button>`).join('')}
    </div>
    <!-- Above the answer it explains, and below the controls it is about: a line that appears and goes
         between a press going down and coming up would move the slider and the presets out from under the
         finger that was reaching for them, which is how the box's own blur used to eat a press. On a phone
         arrange() puts the examples below the answer and so below this line, but the keypad is up while
         the box is being typed into and comes down before they can be reached, so the two presses are
         never the same press. -->
    <p class="read small" id="cmnote" hidden></p>
    <div id="lookup-out"></div>`;
}

const clampCm = v => Math.max(0, Math.min(MAX_CM, Math.round(Number(v) || 0)));

// On a phone the controls came to 437 px before the answer started, so the keypad that opens to type into
// the box covered the answer the box is for, and a drag of the slider moved a list that was off the bottom
// of the screen. At phone width the slider goes above the box, so dragging keeps the answer in view, and
// the six example figures — which stack one per line there, 320 px of the gap — go below the answer.
// The box stays where it is, for anyone who wants to type an exact figure. Nothing moves on a wider
// screen, and the order is changed in the document rather than by the stylesheet, so what the eye reads
// top to bottom and what the Tab key walks through stay the same list.
const PHONE = matchMedia('(max-width: 560px)');
function arrange() {
  if (!root) return;
  const lookup = root.querySelector('#lookup');
  const [slider, box, note, out, presets] =
    ['#cmrange', '.cmrow', '#cmnote', '#lookup-out', '.preset-row'].map(sel => lookup.querySelector(sel));
  const want = PHONE.matches ? [slider, box, note, out, presets] : [box, slider, presets, note, out];
  // Moving a node is removing it and putting it back, which drops the focus off anything inside it, so
  // the order is only rewritten when it is actually wrong — at mount, and when a phone is turned.
  if (want.every((el, i) => lookup.children[i] === el)) return;
  const had = document.activeElement;
  lookup.append(...want);
  if (had && lookup.contains(had)) had.focus({ preventScroll: true });
}

// The clamp waits until the box is finished with (see bindLookup), so between a keystroke and the blur the
// box and the answer can be about two different numbers with nothing on screen saying so: typing 99999 left
// the box reading 99999 while the page answered "1 recorded relationship shared 3,720 cM", with the slider
// pinned right, for as long as the box kept focus. This says why the answer stopped following what was
// typed. It takes the box's own text, not the clamped figure, and goes the moment the figure is back on
// the scale — including when a preset or the slider puts it back.
function sayRange(typed) {
  const note = root.querySelector('#cmnote');
  const n = typed === '' ? NaN : Number(typed);
  // What this line is for is the clamp, so it names the box's own ceiling. What lies above the recorded
  // scale is the answer's to say, and the answer is now reachable, so it is not said twice.
  const say = !Number.isFinite(n) ? ''
    : n > MAX_CM ? `The box stops at ${commas(MAX_CM)} cM, which is already past the top of the recorded
       scale — ${commas(SCALE_TOP)} cM.`
      : n < 0 ? 'The scale starts at 0 cM: there is no such thing as less than none shared.'
        : '';
  note.textContent = say.replace(/\s+/g, ' ').trim();
  note.hidden = say === '';
}

// `from` is where the number came from: 'box' or 'range' is the control the reader moved, which is left
// exactly as they left it while the other is set to match — a box half way through a number is not
// rewritten under the caret — and 'example' is a press on one of the six example figures, which is the
// only route a figure may take into the address (see the write below).
function setCm(v, from, { note = true } = {}) {
  // A number that has not moved redraws nothing. The box fires `change` when it loses focus if anything
  // was typed into it, so every press on a control inside the answer arrived at an element the blur had
  // already replaced: after typing a figure, the button that unfolds the rest of the list did nothing at
  // all, and the list it had unfolded folded back up.
  const moved = v !== cm;
  cm = v;
  if (moved) showAll = false;
  if (from !== 'box') root.querySelector('#cmin').value = String(v);
  if (from !== 'range') root.querySelector('#cmrange').value = String(v);
  for (const b of root.querySelectorAll('#lookup [data-cm]')) {
    b.setAttribute('aria-pressed', String(Number(b.dataset.cm) === v));
  }
  if (moved) drawLookup();
  // Only one of the six example figures goes in the address after the chapter name (see js/address.js).
  // They are the pictures this chapter is making, and a link to one of them is worth sending. A figure a
  // reader typed or dragged to is their own: the box is the one place on the site where anybody might put
  // a number of theirs in, and the line under the answer says it went nowhere. The address bar is not
  // nowhere — a browser remembers the addresses a page has been at, for Back, for reopening a closed tab
  // and for the bar's own suggestions — so a figure that did not come off an example button never reaches
  // it, and takes any example figure that was still there off with it.
  writeSetting(from === 'example' ? String(cm) : '');
  if (note) sayRange(root.querySelector('#cmin').value);
}

function bindLookup() {
  const box = root.querySelector('#cmin');
  const range = root.querySelector('#cmrange');
  box.addEventListener('input', () => setCm(clampCm(box.value), 'box'));
  // The clamp waits until the box is finished with. Applied to every keystroke it rewrites what is being
  // typed, and a figure above the top of the scale can never be typed through on the way to a smaller one.
  // The out-of-range line is left exactly as it is here. The box fires `change` when it loses focus, and
  // the press that takes focus off it is usually a press on something below it: hiding the line between
  // that press going down and coming up moves the examples up under the finger, the press ends on a
  // different button from the one it started on, and the browser fires the click on neither. Typing -5
  // and then pressing an example figure has always eaten the press that way; with the box's ceiling now
  // above the recorded scale, typing a figure past it does too, because what the clamp leaves behind is a
  // short answer rather than a long one. The line still goes the moment the figure moves — by a preset,
  // the slider or another keystroke — which is a press that has already landed.
  box.addEventListener('change', () => {
    const v = clampCm(box.value);
    box.value = String(v);
    setCm(v, null, { note: false });
  });
  range.addEventListener('input', () => setCm(Number(range.value), 'range'));
  for (const b of root.querySelectorAll('#lookup [data-cm]')) {
    b.addEventListener('click', () => setCm(Number(b.dataset.cm), 'example'));
  }
}

function drawLookup() {
  const el = root.querySelector('#lookup-out');
  const hits = consistentWith(cm);
  const grps = groupsIn(hits);
  const shown = showAll ? hits : hits.slice(0, TOP_N);
  const hidden = hits.slice(shown.length);
  // The closest group in a set of rows that carries more than one name, or null if every group here
  // carries one. Several groups with a single name each — a parent against a full sibling, all the way
  // up the top of the scale — is not the interchangeable-names problem the paragraph below describes, and
  // saying so there told a reader the opposite of the truth.
  // Where that group holds two distances, the two it hands back are two of them. The sentence below is
  // that a group holds names at different distances from you; taking the two likeliest names instead
  // made it answer itself at a fifth of the scale, the chapter's own 866 and 73 presets included, where
  // the two likeliest are the same distance and a different one is sitting in the same group on screen.
  const samePair = rows => {
    for (const g of groupsIn(rows)) {
      const m = rows.filter(h => h.grp === g);
      if (m.length > 1) {
        const other = m.find(h => h.steps !== m[0].steps);
        return other ? [m[0], other] : m;
      }
    }
    return null;
  };
  // The two names that paragraph points at, taken from the rows on screen where there is a pair among
  // them, so a reader can check the claim against the list above it. It used to end on the hard-coded
  // sentence "A grandparent and a half sibling are the same number" at every figure, and at this chapter's
  // own default of 218 cM neither of those is in the list — nor can be, a grandparent starting at 984 cM.
  const seen = samePair(shown);
  const pair = seen ?? samePair(hits);
  const confusable = pair != null;
  // Which groups are only among the folded-away rows. The clause under the list used to call them
  // "rarer shapes of the same distances" whatever they were; at this chapter's own default of 218 cM that
  // was false, and said so a line under a headline counting four of them.
  const unseen = groupsIn(hidden).filter(g => !shown.some(h => h.grp === g));
  const moreLine = hidden.length === 0 ? ''
    : hidden.length === 1
      ? `and 1 more, at an expected amount ${unseen.length ? 'not shown above' : 'already in the list'}.`
      : `and ${hidden.length} more, ${unseen.length
        ? `including ${unseen.length} expected amount${unseen.length === 1 ? '' : 's'} not shown above`
        : 'all of them at expected amounts already in the list'}.`;

  el.innerHTML = `
    ${hits.length === 0 ? (cm < REPORTING_FLOOR ? `
      <p class="qsay"><b>There is nothing here to read.</b> Below ${REPORTING_FLOOR} cM nothing counts as
        shared — here, and in ${chapterLink('half-of-each', 'chapter 5’s meiosis')} — because a stretch
        that short cannot be told from
        coincidence. And plenty of real pairs in the project, third cousins and further out, shared nothing
        detectable with each other at all, so this end of the scale is not a distant relationship. It is
        the absence of one.</p>` : `
      <p class="qsay"><b>No recorded relationship shares this much.</b> The most anybody submitted for
        anything is ${commas(SCALE_TOP)} cM, for a parent and child, and nothing was submitted above it:
        a parent hands on one whole copy of a genome, and a whole copy is all there is to hand on. The
        same person twice, or an identical twin, is not more DNA than that. It is the same total in a
        different shape: matching on both copies the whole way along, where a parent and child match on
        one. Shape against amount is the card below.</p>`)
    : `
      <p class="qsay"><b>${hits.length} recorded relationship${hits.length === 1 ? '' : 's'}</b>
        shared ${commas(cm)} cM${hits.length > 1
    ? `, and they fall into <b>${grps.length} genuinely different expected amount${
  grps.length === 1 ? '' : 's'}</b> of shared DNA.`
    : '.'}</p>
      <div class="relrows" id="relrows">
        ${shown.map(h => `
          <div class="relrow">
            <span class="relname">${h.rel}<small>${stepsApart(h)}</small></span>
            <span class="relbar"><b style="--w:${(h.share * 100).toFixed(1)}%"></b></span>
            <span class="relnum">${h.min}–${h.max}<small>avg ${h.avg}</small></span>
          </div>`).join('')}
      </div>
      ${moreLine ? `<p class="read small">${moreLine}</p>` : ''}
      ${hits.length > TOP_N ? `<button class="btn small" type="button" id="showrest"
        aria-expanded="${showAll}" aria-controls="relrows">${showAll
    ? `Show the first ${TOP_N} only`
    : `Show the other ${hidden.length === 1 ? 'one' : hidden.length}`}</button>` : ''}`}

    ${hits.length === 0 ? '' : `
      <p class="read">The bar combines two things: how typical ${commas(cm)} cM is for that relationship, and
        how many pairs of that kind were submitted in the first place — because the rarest relationships
        here also have the narrowest recorded ranges, having been submitted a few dozen times, and without
        the second term they float to the top of every list. It is a way of ordering the list, not a
        probability that the relationship is the right one.</p>
      <p class="read">${confusable ? `This is the problem in one picture. Everything in a group is
        expected to share the same amount, however far apart in the family it sits, so no amount of DNA will
        separate them. ${seen ? 'Here, ' : ''}${pair[0].rel} is ${stepsAway(pair[0])} away and
        ${pair[1].rel} ${stepsAway(pair[1])}, and the same amount is expected of both.`
    : grps.length > 1 ? `These are expected to share different amounts, and here each amount carries a
        single name. That is as sharp as this instrument gets, and it is still a list of genuinely
        different answers that the amount shared does not choose between.`
    : 'Even where one expected amount fits, the names inside it are interchangeable to the DNA.'}
        If the number you typed is one of your own, that is still the answer: this is what it is consistent
        with, not what it is. What narrows it is the rest of a family — and, between the two names this
        list most often cannot choose between, the shape of what is shared rather than the amount, which
        is the card below. The number went nowhere — the page keeps nothing and sends nothing
        anywhere.</p>`}
    ${cite('shared-cm-v4')}`;

  // The button is inside what it rewrites, so the press has to be put back on it afterwards.
  el.querySelector('#showrest')?.addEventListener('click', () => {
    showAll = !showAll;
    drawLookup();
    el.querySelector('#showrest')?.focus();
  });
}

// ---------------------------------------------------------------------------------------------------
// Instrument A2: a parent against a sibling, which is the one pair of names this chapter's first
// instrument raises and cannot settle.
//
// The two recorded ranges overlap over a thousand centimorgans wide, so inside that band the list above
// names both and the total chooses neither. What does choose is the shape: a parent hands a child one
// complete copy of every chromosome, and two siblings get a patchwork of the four copies their parents
// carried. Chapter 5 already simulates exactly that, on the same published genetic map, so this draws
// both out of the same engine rather than illustrating them.

const PARENT = SCP.find(r => r.rel === 'Parent / child');
const SIBLING = SCP.find(r => r.rel === 'Full sibling');
// Its own stream, seeded per visit like chapter 5's, so the pair is a run and not a picture.
const rand = rng(`match-list:${Math.random()}`);
let shapePair = null;

const lengthOf = segs => segs.reduce((t, x) => t + (x.to - x.from), 0);

// A parent and child, which needs no simulation: the child carries one of the parent's two copies of
// every chromosome, whole. That is the whole point of the row.
const parentRow = () => MAP.map(c => ({
  chr: c.name, cm: c.cm, segs: [{ from: 0, to: c.cm, both: false }],
}));

const siblingRow = pair => pair.perChr.map(c => ({
  chr: c.chr, cm: c.cm, segs: markBoth(c.shared, c.bothSides),
}));

// `hatch` is off for the parent row: nothing there is doubled, and asking for the hatch would lay three
// background layers on every bar to show none of it.
function shapeRow(name, cells, hatch, say) {
  const width = MAP[0].cm;
  return `
    <div class="shaperow">
      <h4>${name}</h4>
      <div class="karyo" role="img" aria-label="The 22 numbered chromosomes as bars, longest first, with
        the stretches ${name.toLowerCase()} share marked along them. The figures are in the sentence
        below.">${cells.map(c => `
        <div class="chrow"><span class="chrn">${c.chr}</span>
          ${bar(c.cm, c.segs, () => 'var(--match)', width, 'var(--grid)',
    hatch ? x => x.both : null)}</div>`).join('')}
      </div>
      <p class="read small">${say}</p>
    </div>`;
}

function drawShapes() {
  const el = root.querySelector('#shapes');
  const pair = shapePair;
  const sibCm = Math.round(reportedCm(pair.totalCm));
  const sibSegs = pair.perChr.reduce((n, c) => n + c.shared.length, 0);
  const sibBoth = pair.perChr.reduce((t, c) => t + lengthOf(c.bothSides), 0);
  const sibLong = Math.max(...pair.perChr.flatMap(c => c.shared.map(x => x.to - x.from)), 0);
  const parentLong = Math.round(reportedCm(MAP[0].cm));
  // Where this run falls against the band in which the list above names both. Most land inside it; the
  // ones that do not are worth saying out loud, because there the number does settle it.
  const inside = sibCm >= PARENT.min && sibCm <= PARENT.max;

  el.innerHTML = `
    <p class="legend"><span><b class="key s-match"></b>the same stretch</span>
      <span><b class="key s-both"></b>the same stretch on both copies, hatched</span></p>
    <div class="shapes">
      ${shapeRow('A parent and child', parentRow(), false, `<strong>${commas(WHOLE_COPY)} cM</strong> — one
        whole copy of the genome, as a testing company counts it — in ${MAP.length} stretches: one whole
        chromosome each, end to end, with no gaps and the longest ${commas(parentLong)} cM. None of it
        matches on both copies, because the child’s other copy of every chromosome came from the other
        parent. This row never changes.`)}
      ${shapeRow('Two full siblings', siblingRow(pair), true, `<strong>${commas(sibCm)} cM</strong>, in
        ${commas(sibSegs)} stretches with gaps between them, the longest ${commas(Math.round(reportedCm(sibLong)))} cM.
        <strong>${Math.round((sibBoth / TOTAL_CM) * 100)}%</strong> of the genome matches on both copies at
        once, where these two happened to be handed the same stretch by both parents.`)}
    </div>
    <p class="read">${inside
    ? `This pair shares ${commas(sibCm)} cM, and the list above names a parent and child at that figure
       too: the least any recorded parent and child shared is ${commas(PARENT.min)} cM, and the most any
       recorded pair of siblings shared is ${commas(SIBLING.max)}, so over those
       ${commas(SIBLING.max - PARENT.min)} cM the amount settles nothing.`
    : `This pair shares ${commas(sibCm)} cM, which is under the ${commas(PARENT.min)} cM that the lowest
       recorded parent and child shared — so this is one of the runs where the amount does settle it.
       Most land in the band between ${commas(PARENT.min)} and ${commas(SIBLING.max)} cM, where it does
       not. Run another pair.`}
      The shapes are not alike at any figure. A parent hands on one complete copy of every chromosome, so
      the match runs from one end of each to the other, in one piece, and is never doubled. Two siblings
      are handed a patchwork of the four copies their parents carried: a match covers about three
      quarters of the genome, cut into dozens of stretches with gaps between them, and on about a quarter
      of it — on average; this run is its own — they match on both copies at once, which is the part
      where two siblings are as alike as identical twins.</p>
    <p class="read">Both rows are run here, by the engine
      ${chapterLink('half-of-each', 'chapter 5')} uses, on the same published genetic map; that chapter
      is where the three quarters and the quarter come from. The amount shared is one number taken off a
      picture like these. The second figure on the case’s match list further down this chapter — the
      longest unbroken stretch — is one more, and it is as much of the shape as a match list ever
      prints.</p>
    <div class="runrow">
      <button class="btn" type="button" id="again-sib">Another pair</button>
    </div>
    ${cite('shared-cm-v4', 'bherer-2017')}`;

  el.querySelector('#again-sib').addEventListener('click', () => {
    shapePair = siblings(rand);
    drawShapes();
    root.querySelector('#again-sib').focus({ preventScroll: true });
  });
}

// ---------------------------------------------------------------------------------------------------
// Instrument B: the case, as a stepper.

const STEPS = [
  { id: 'sample', title: 'The sample' },
  { id: 'codis', title: 'The police database' },
  { id: 'snp', title: 'Reading it again' },
  { id: 'upload', title: 'Where you can search' },
  { id: 'matches', title: 'The match list' },
  { id: 'trees', title: 'Two trees' },
  { id: 'narrow', title: 'Narrowing' },
  { id: 'confirm', title: 'Confirmation' },
];

const poolAfter = () => {
  let n = START_POOL;
  for (const f of FILTERS) if (filters.has(f.id)) n = f.to;
  return n;
};
// The last filter's result is a range in the paper, not a count, so the readout says what the paper says.
// Everything before it is a count, and reads as one.
const poolWord = () => {
  let t = null;
  for (const f of FILTERS) if (filters.has(f.id)) t = f.toText ?? null;
  return t;
};

function body() {
  const s = STEPS[step];

  if (s.id === 'sample') {
    return `
      <p>${SAMPLE.what}. The laboratory reads the standard forensic markers and gets ${SAMPLE.profile}:
        one person, male, nobody else’s DNA mixed in. That is the good case. A mixture of two people would
        have ended this chapter at the first step.</p>
      <p class="read">A forensic profile is ${SAMPLE.str} short repeating stretches of DNA, chosen because
        they vary a lot between people and survive in bad samples. It is enough to say whether two samples
        came from the same person, and almost nothing else. It carries no health information and is not a
        genome.</p>`;
  }

  if (s.id === 'codis') {
    return `
      <p>The profile goes into the national offender database. If this man has been convicted of a
        qualifying offence, it ends here, today.</p>
      <p class="hit">No match.</p>
      <p class="read">That is the ordinary outcome, and it is where tens of thousands of cases have stopped
        for decades: roughly 242,000 unsolved homicides and 40,000 sets of unidentified remains in the
        United States alone. Those markers are also nearly useless for finding a <em>relative</em> — with
        twenty of them you can reliably recognise a parent, a child or a sibling, and that is the end of
        the reach.</p>
      <p class="read">So the question changes. Not “is this man in a police database?” but “is anybody he
        is related to in <em>any</em> database?”</p>`;
  }

  if (s.id === 'snp') {
    return `
      <p>The sample is sent to a private laboratory and read again, differently. Instead of twenty markers,
        about ${commas(SAMPLE.snp)} single-letter positions scattered across the genome — the same kind of
        reading a consumer ancestry test does.</p>
      <div class="two">
        <div><b>${SAMPLE.str}</b><span>markers in the police profile. Enough to recognise a sibling.</span></div>
        <div><b>${commas(SAMPLE.snp)}</b><span>positions in the genealogy profile. Enough to recognise a third
          cousin, eight steps away through the family.</span></div>
      </div>
      <p class="read">This is the whole technical leap, and it is not subtle: it is the difference between
        a fingerprint and a family. The same shift also means the profile now carries ancestry and health
        information that the forensic one never did, which is why the rules around it are argued about.</p>
      <p class="read">${chapterLink('a-hair', 'Chapter 7')} is about what you can read this from —
        because “a swab from an object” is
        doing a lot of work in this sentence, and a rootless hair takes picograms and an entirely different
        laboratory.</p>`;
  }

  if (s.id === 'upload') {
    // Both counts come off the data. The verdict read "Two of four.", which is the shape of a score —
    // the reader has just been asked to guess — and it is not one: it says how many of the four could be
    // searched, which is the whole point of the step. It says that now.
    const ok = DATABASES.filter(d => d.allows).length;
    const all = SMALL[DATABASES.length];
    // How the reader did. A database is right when what they said about it is what was true: picked and
    // searchable, or left alone and not permitted. Leaving one alone is an answer, and the line under the
    // picker says so, because a reader who thinks it is "not yet looked at" is being scored on silence.
    //
    // The step used to reveal each database the moment it was picked, so the answer to the second was on
    // screen before the guess at the third, and nothing ever said how the guess had gone — chapter 4's
    // quiz, two chapters earlier, says "Right" or "No" to every question. The picks are the guess now and
    // the button below them is the reveal, which is also the only thing that ends the guessing: until it
    // is pressed every card still toggles.
    const right = DATABASES.filter(d => picked.has(d.name) === d.allows).length;
    const score = right === DATABASES.length ? `All ${all} right.`
      : right === 0 ? `None of the ${all} right.`
        : `${up(SMALL[right])} right, ${SMALL[DATABASES.length - right]} wrong.`;
    return `
      <p>Now choose where to search. Pick the databases you think could be searched in 2026.</p>
      <div class="dbs">
        ${DATABASES.map(d => `
          <button class="db" type="button" data-db="${d.name}" aria-pressed="${picked.has(d.name)}"
            ${revealed ? 'aria-disabled="true"' : ''}>
            <span class="dbname">${d.name}</span>
            <span class="dbsize">${d.size}</span>
            ${!revealed && picked.has(d.name) ? '<span class="dbsaid">you say searchable</span>' : ''}
            ${revealed ? `<span class="dbverdict ${d.allows ? 'yes' : 'no'}">
              ${d.allows ? 'Searchable' : 'Not permitted'}</span>
              ${picked.has(d.name) === d.allows ? '' : '<span class="dbsaid">not what you said</span>'}
              <span class="dbnote">${d.note.replace(/\s+/g, ' ')}</span>` : ''}
          </button>`).join('')}
      </div>
      ${revealed ? `
        <p class="qsay"><b>${score}</b> ${up(SMALL[ok])} of the ${all} could be searched.
          The two biggest databases in the world are closed to this, and the whole method runs on the two
          that are left. Between them they hold about ${POLICE_M} million kits, out of the tens of millions
          that have been taken.</p>
        <p class="read">That is the ceiling, though, and not the pool. In both of these a profile is
          matched by police only if its own setting allows it, and neither company publishes how many
          profiles that leaves — so what can actually be searched is smaller than ${POLICE_M} million by an
          amount nobody outside the two companies knows. ${chapterLink('your-own', 'Chapter 9')} charts
          all five databases and comes back
          to this.</p>
        <p class="read">Both settings point the same way, and it is worth saying which way, because the
          two companies are often described as opposites. GEDmatch has required an opt-in since May 2019.
          FamilyTreeDNA’s privacy statement says a profile is visible through a law-enforcement account
          only if its holder has opted in to matching <em>and</em> opted in to investigative genetic
          genealogy matching — two separate switches — and its help centre calls taking part “entirely
          voluntary”.</p>
        ${cite('gedmatch-privacy', 'ftdna-privacy', 'ftdna-iggm')}
        <button class="btn small" type="button" id="showhist" aria-expanded="${showHistory}"
          aria-controls="dbhist">${showHistory
    ? 'Hide how it used to be set' : 'Show how it used to be set'}</button>
        <div id="dbhist"${showHistory ? '' : ' hidden'}>
          <p class="read">It has not always run that way, and the history is why a default is worth a
            paragraph of its own. In 2019 FamilyTreeDNA’s setting pointed the other way: customers were
            given the option to opt <em>out</em>, which is to say it was already on for them. That April
            the company’s president said that “99% of our customers have chosen to remain in our database
            after being given the option to opt-out of law enforcement (LE) matching”, and read it as
            public support for the method. About one customer in a hundred had gone and moved the switch.
            It is a 2019 figure about a 2019 arrangement and not a count of anybody’s setting since — but
            it is the plainest thing on this page about what a default does. Almost nobody moves it,
            whichever way it is set.</p>
          ${cite('ftdna-2019-optout')}
        </div>
        <p class="read">The August 2025 change is the one that stung. Ancestry was never a matching
          database for police, but it is where the <em>records</em> are — the censuses, the newspapers, the
          grave listings — and building a family tree is what this method mostly is. A Toronto cold-case
          detective put it plainly: every public library can buy that data, and every person in the world
          has access to it except police officers.</p>
        ${cite('ancestry-le', 'thednageek-2026')}`
    : `<p class="read small">Leaving one unpicked is an answer too: it says you think it could not be
         searched. Nothing is revealed until you check.</p>
       <div class="runrow">
         <button class="btn" type="button" id="dbcheck">See what each one allowed</button>
       </div>`}`;
  }

  if (s.id === 'matches') {
    return `
      <p>The profile is uploaded, and overnight it is compared against every profile in both databases.
        This is what comes back: for each match the total shared across the whole genome, and beside it
        the longest single unbroken stretch of it. Tap a match to see what a genealogist does with it.</p>
      <div class="mlist">
        ${MATCHES.map((m, i) => `
          <button class="mrow" type="button" data-m="${i}" aria-pressed="${read.has(i)}">
            <span class="mn">${i + 1}</span>
            <span class="malias">${m.alias}${m.cluster
              ? `<i class="clu c-${m.cluster}"><span class="visually-hidden">cluster </span>${m.cluster}</i>`
              : ''}</span>
            <span class="mcm">${m.cm}<small>cM</small></span>
            <span class="mseg">${m.seg} cM<small>longest</small></span>
            ${read.has(i) ? `<span class="msays">${m.says.replace(/\s+/g, ' ')}</span>` : ''}
          </button>`).join('')}
      </div>
      <p class="mtail">${TAIL.near.count} more between ${TAIL.near.from} and ${TAIL.near.to} cM —
        fourth and fifth cousins, mostly ignored.<br>
        ${TAIL.far.count} more between ${TAIL.far.from} and ${TAIL.far.to} cM. Below about 10 cM a shared
        stretch is as likely to be coincidence as inheritance. Noise.</p>
      <p class="read">That threshold is on the second number, not the first. One long unbroken stretch is
        hard to come by through chance alone and a scatter of short ones is not, so towards the bottom of
        a match list the longest stretch is what separates a real cousin from a stranger — and it means
        two people can share the same total in quite different shapes.</p>
      <p class="read">Nobody on this list is a suspect. Not one of them has done anything, and most of them
        have never heard of the case or of each other. The top match is a second cousin: someone whose
        great-grandparents were the same as this man’s great-grandparents, and who has very probably never
        met him.</p>
      <p class="read">Notice that two of them share a surname with two others. That is the opening.</p>
      ${cite('doj-fgg-2019')}`;
  }

  if (s.id === 'trees') {
    return `
      <p>The named matches fall into two clusters, A and B, that have no surnames in common — the letter
        beside a name on the last step says which. Each cluster is built
        <em>upwards</em> from documents — births, marriages, deaths, censuses — until the people in it
        meet at one couple.</p>
      <div class="trees">
        ${Object.entries(CLUSTERS).map(([k, c]) => `
          <div class="tree t-${k}">
            <b><i class="clu c-${k}" aria-hidden="true">${k}</i>${c.name}</b>
            <span>${MATCHES.filter(m => m.cluster === k).map(m => m.alias).join(' · ')}</span>
            <i>↓</i>
            <span class="couple">${c.couple}</span>
          </div>`).join('')}
      </div>
      <p class="qsay">Then both couples are worked <b>downwards</b> instead, through every child and
        grandchild and great-grandchild, living and dead. The man the sample came from is the person who
        descends from <em>both</em>.</p>
      <p class="read">That is the entire trick, and it is why this is genealogy rather than genetics. The
        DNA told you which two families to build. It will not tell you which person, and from here the work
        is in record offices.</p>
      <p class="read">How much work depends entirely on how close the best match was. A first cousin means
        a shared grandparent couple and a handful of grandchildren: days. A second cousin, as here, means
        two great-grandparent couples: weeks to months. In one Toronto case the best match was a third
        cousin, the tree reached about 8,000 people, and it took two years to get back to the
        great-grandparents and another year to an arrest.</p>`;
  }

  if (s.id === 'narrow') {
    const n = poolAfter();
    const pct = Math.max(0.6, (n / START_POOL) * 100);
    // What the pool started at is only worth saying once something has come off it. With no filter on,
    // the readout said "850 people left — of 850 to begin with", which is how the step opened.
    return `
      <p>Descending from both couples gives a pool of living relatives. Now apply the ordinary facts any
        investigation already has. Switch them on in order.</p>
      <div class="poolbox">
        <div class="poolbar"><b style="--w:${pct.toFixed(2)}%"></b></div>
        <p class="poolnum"><b>${poolWord() ?? n}</b> ${!poolWord() && n === 1 ? 'person' : 'people'} left
          ${filters.size ? `<small>of ${START_POOL} to begin with</small>` : ''}</p>
      </div>
      <div class="filters">
        ${FILTERS.map((f, i) => {
    const prior = FILTERS.slice(0, i).every(p => filters.has(p.id));
    return `<button class="filt" type="button" data-f="${f.id}" ${prior ? '' : 'disabled'}
            aria-pressed="${filters.has(f.id)}">
            <span class="fl">${f.label}</span>
            <span class="fs">${f.sub}</span>
            <span class="fc">${f.cuts == null ? f.shows : `−${Math.round(f.cuts * 100)}%`}</span>
          </button>`;
  }).join('')}
      </div>
      ${filters.size === FILTERS.length ? `
        <p class="qsay"><b>One or two people.</b> From ${START_POOL} to one or two, using nothing but where
          somebody lives, roughly when they were born, and that they are male.</p>
        <p class="read">This arithmetic is from the paper that showed the method would work on almost
          anybody. Its authors projected that about 60% of searches for a person of European descent in the
          United States would already turn up a third cousin or closer — and that a database holding 2% of
          that population would find one for virtually everybody in it. Their conclusion was not that the
          genetics is hard. It was that the genetics is the easy part: “the main barrier is not finding a
          match or theoretical power to prune the search space.”</p>
        ${cite('erlich-2018')}`
    : `<p class="read small">The first three figures are the paper’s own, for how much of the pool each fact
         removes. For the last it gives no percentage — only what all four together leave.</p>`}`;
  }

  // confirm
  return `
    <p>One name. At this point the genetic genealogy is finished and, in US federal practice, it is treated
      as a tip and nothing more — kept out of the warrant application entirely. It is not evidence and has
      never been offered as evidence.</p>
    <p>What happens next is ordinary police work: something the man discarded is collected, or a warrant is
      obtained for a cheek swab. Then the laboratory runs the original twenty-marker comparison — the one
      that failed at the second step of this chapter, because there was nothing to compare against.</p>
    <p class="hit ok">Same profile.</p>
    <p class="read">That comparison is what goes to a court, and the number attached to it is
      astronomical — in the Idaho case, the profile was reported as octillions of times more likely to have
      come from the defendant than from an unrelated person. The genealogy produced a name to test. The
      test is the old method, unchanged.</p>
    <p class="read">It is worth being exact about who made this possible. Not the man. Ten or so of his
      cousins, who tested for their own reasons, ticked a box most of them will not remember ticking, and
      thereby made every one of their relatives findable — including relatives not yet born. There is no
      way to consent to that on anyone’s behalf, and no way to withdraw it for them.</p>
    ${cite('kohberger-order-2025')}`;
}

// Which control in the case block had focus, written as a selector that will find it again after the
// redraw. The step buttons, the databases, the mistakes and the filters all sit inside the block their
// own press rewrites, so without this focus falls to the body and a reader working by keyboard has to tab
// from the top of the page again at every step.
function focusedControl(el) {
  const a = document.activeElement;
  if (!a || !el.contains(a)) return null;
  if (a.id) return `#${a.id}`;
  for (const k of ['s', 'db', 'm', 'f']) {
    if (a.dataset[k] != null) return `[data-${k}="${CSS.escape(a.dataset[k])}"]`;
  }
  return null;
}

// `moved` says the redraw came from a step change — Back, Next or a step button — and from nothing else.
// A tap on a database, a match or a filter redraws the same panel and must leave the page where it is.
// `focus` names where focus should land instead of where it was, for the one press whose own control
// does not survive the redraw: checking the four databases replaces the button with the answers.
function drawCase({ moved = false, focus = null } = {}) {
  const el = root.querySelector('#case');
  const had = focus ?? focusedControl(el);
  el.innerHTML = `
    <ol class="steps">
      ${STEPS.map((s, i) => `<li class="${i === step ? 'on' : i < step ? 'done' : ''}">
        <button type="button" data-s="${i}"${i === step ? ' aria-current="step"' : ''}>${s.title}${
  i < step ? '<span class="visually-hidden">, done</span>' : ''}</button></li>`).join('')}
    </ol>
    <div class="stepbody">
      <h4 tabindex="-1">${step + 1}. ${STEPS[step].title}
        <span class="chip">invented case</span></h4>
      ${body()}
    </div>
    <div class="stepnav">
      <button class="btn small" type="button" id="prev" ${step === 0 ? 'disabled' : ''}>Back</button>
      <button class="btn small" type="button" id="next"
        ${step === STEPS.length - 1 ? 'disabled' : ''}>Next</button>
    </div>`;

  for (const b of el.querySelectorAll('[data-s]')) {
    b.addEventListener('click', () => { step = Number(b.dataset.s); drawCase({ moved: true }); });
  }
  el.querySelector('#prev').addEventListener('click', () => {
    step = Math.max(0, step - 1);
    drawCase({ moved: true });
  });
  el.querySelector('#next').addEventListener('click', () => {
    step = Math.min(STEPS.length - 1, step + 1);
    drawCase({ moved: true });
  });
  // A press used to only ever add, so a database could not be un-picked and the verdict, which waits for
  // all four, could not be got rid of once it was up. These are aria-pressed buttons: they toggle, the
  // way the match rows below them do.
  for (const b of el.querySelectorAll('[data-db]')) {
    b.addEventListener('click', () => {
      // aria-disabled still takes clicks; this is what ignores them. Once the answers are up, a press on
      // a card would change the guess the score was counted from.
      if (revealed) return;
      const db = b.dataset.db;
      if (picked.has(db)) picked.delete(db); else picked.add(db);
      drawCase();
    });
  }
  // The guess is scored and the answers go up together. Focus goes to the first card rather than to the
  // heading, which is where it would land with the button it was on gone.
  el.querySelector('#dbcheck')?.addEventListener('click', () => {
    revealed = true;
    drawCase({ focus: '.dbs .db' });
  });
  // The fold's own button survives the redraw it causes, so focusedControl() finds it again by its id and
  // the press stays where it was — the same contract the relationship list's fold works to.
  el.querySelector('#showhist')?.addEventListener('click', () => {
    showHistory = !showHistory;
    drawCase();
  });
  for (const b of el.querySelectorAll('[data-m]')) {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.m);
      if (read.has(i)) read.delete(i); else read.add(i);
      drawCase();
    });
  }
  for (const b of el.querySelectorAll('[data-f]')) {
    b.addEventListener('click', () => {
      const id = b.dataset.f;
      if (filters.has(id)) {
        // Turning one off turns off everything after it, so the count never shows an impossible order.
        const from = FILTERS.findIndex(f => f.id === id);
        for (const f of FILTERS.slice(from)) filters.delete(f.id);
      } else {
        filters.add(id);
      }
      drawCase();
    });
  }

  if (had) {
    // Next on the last step and Back on the first are disabled, and a disabled button cannot hold focus.
    // The step's own heading takes it instead — not the other button, which would walk a reader pressing
    // Enter back the way they came. On a step change the scroll below does the moving, so focus does not.
    const again = el.querySelector(had);
    (again && !again.disabled ? again : el.querySelector('.stepbody h4'))?.focus({ preventScroll: moved });
  }

  // The panel redraws in place and used to leave the page exactly where it was, so on a phone four presses
  // of Next left the new heading above the top of the screen, and with it the line saying that none of the
  // case is real. 'nearest' means a reader who is already looking at the stepper is not moved at all; the
  // 86px of scroll-padding on <html> keeps it clear of the chapter rail.
  if (moved) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.querySelector('.steps').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }
}

export function mount(el) {
  root = el;
  // The figure the address was opened with, if it names one of the six examples. Those are the only
  // figures this chapter ever puts there, so anything else — junk, a figure kept from an older version, a
  // figure somebody typed into the bar by hand — opens the chapter's own 218 cM and is tidied out of the
  // bar rather than left there to be re-shared, the same way chapter 7 drops a thing it does not know.
  const asked = readSetting();
  const example = PRESETS.some(p => String(p.cm) === asked);
  cm = example ? Number(asked) : DEFAULT_CM;
  if (asked && !example) writeSetting('');
  showAll = false;
  step = 0;
  shapePair = siblings(rand);
  picked = new Set();
  revealed = false;
  showHistory = false;
  read = new Set();
  filters = new Set();

  root.innerHTML = `
    <h2>The match list</h2>
    <p class="intro">${chapterLink('half-of-each', 'Chapter 5')} showed how DNA moves between people.
      This one is about what that makes
      findable. A number of shared ${term('centimorgan', 'centimorgans')} is the only thing a database
      gives you about a stranger,
      and the first instrument here is about how little that number says on its own. The second answers
      the one question it leaves standing most often. The third is a cold case, invented, worked by the
      method exactly as it is really done.</p>

    <section class="card inst">
      <h3>What does a number mean?</h3>
      <p>Type in an amount of shared DNA and see every relationship that has actually been recorded at that
        figure, from ${commas(SCP_ANALYSED)} comparisons between people who already knew how they
        were related.</p>
      <div id="lookup">${lookupControls()}</div>
    </section>

    <section class="card inst">
      <h3>A parent, or a sibling?</h3>
      <p>That is the hardest pair on the whole scale. A parent and a full sibling are expected to share
        different amounts, but the ranges people have actually reported overlap by more than a thousand
        cM, and inside the overlap the list above names both and the total chooses neither. The shape
        does, every time. Here are the two of them drawn chromosome by chromosome.</p>
      <div id="shapes"></div>
    </section>

    <section class="card inst">
      <h3>A case</h3>
      <p>Nothing below is real. There is no victim, no offender and no family — the names were invented for
        this page and the case has no town and no date. What is real is the method: every step, every
        threshold, which databases could be searched in 2026 and which could not, and how far a pool of
        candidates falls when you filter it.</p>
      <div id="case"></div>
    </section>

    <section class="card inst">
      <h3>What goes wrong</h3>
      <p>The walkthrough above is a case that works. Most do not, and the ways they fail are documented.</p>
      <div class="snags">
        ${SNAGS.map(s => `
          <div class="snag">
            <b>${s.what}</b>
            <span>${s.real.replace(/\s+/g, ' ')}</span>
          </div>`).join('')}
      </div>
      <p class="read small">Roughly ${commas(SCP.length)} relationship types have been catalogued by shared DNA
        and not one of them can be identified from the number alone. Everything above rests on that: the
        DNA narrows, and people do the rest.</p>
      ${cite('kohberger-order-2025', 'zang-2024', 'shared-cm-v4')}
    </section>
  `;

  bindLookup();
  drawLookup();
  arrange();
  PHONE.addEventListener('change', arrange);
  drawShapes();
  drawCase();
}

export function leave() {
  PHONE.removeEventListener('change', arrange);
  root = null;
  showAll = false;
  shapePair = null;
  picked = new Set();
  revealed = false;
  showHistory = false;
  read = new Set();
  filters = new Set();
}
