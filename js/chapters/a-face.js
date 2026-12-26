// Chapter 8 — The face it won't give you. Prediction of appearance from DNA, in the numbers its own
// authors publish, and then the list of things it does not do at all.
//
// This chapter deliberately contains no predictor. The eye and hair coefficients are published and could
// be implemented; the manual over them reserves all rights, so they are left alone and the official tool
// is linked instead. It would also be the wrong page: a working toy here would teach that the thing works.

import { TRAITS, TEST_SET, CANNOT, INCIDENTS } from '../phenotype.js';
import { cite } from '../sources.js';
import { commas } from '../format.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';

let trait = 'eye';
let showInter = false;
let root = null;

const pct = v => `${Math.round(v * 100)}%`;

// The two columns of the board. The AUC track runs 0 to 1, so half of it is below a coin toss and means
// nothing: the halfway mark is drawn on it and named here, because the intermediate-eye row — the row the
// whole card exists for — shows 0.74 as three-quarters full beside a sensitivity bar of nothing, and the
// note underneath has to say in words that its balanced accuracy is 0.50.
const COL = { auc: 'Ranks pairs right', sens: 'Finds the people who have it' };
const COIN = '0.5 is a coin toss';

// The buttons that drive these two blocks live outside the block they redraw, so pressing one leaves the
// focus on it: redrawing the container a control sits in drops focus to the body, and a reader working by
// keyboard then has to tab from the top of the page again.
function drawBoard() {
  const el = root.querySelector('#board');
  const t = TRAITS[trait];
  for (const b of root.querySelectorAll('[data-tr]')) b.setAttribute('aria-pressed', String(b.dataset.tr === trait));
  // Each bar carries its own column name. On a phone the heading row cannot line up with anything — the
  // row stacks — so the name is printed above the bar there; on a wider screen the heading row says it and
  // the name is only read out, which is the one place it was missing before either way.
  el.innerHTML = `
    <!-- The board looks like a table and reads like one, and underneath it was a stack of unlabelled
         boxes: the card tells the reader to "read the middle row again", which cannot be done without
         rows. The roles make it the table it looks like, and the heading row is no longer hidden from a
         reader being read to, because it is now the thing that names each column. The roles go on the
         boxes rather than on a <table> element because the layout is a CSS grid that stacks each row on a
         phone, and a grid display takes a real table's own roles away again. -->
    <div class="pboard" role="table" aria-label="${t.name}, category by category">
      <div class="phead" role="row">
        <span role="columnheader"><span class="visually-hidden">Category</span></span>
        <span role="columnheader">${COL.auc}<small>${COIN}</small></span>
        <span role="columnheader">${COL.sens}</span>
      </div>
      ${t.rows.map((r, i) => `
        <div class="prow pv-${r.verdict}" role="row">
          <span class="pcat" role="rowheader">${r.cat}</span>
          <span class="pbar pauc" role="cell">
            <small class="pwhat">${COL.auc}${i === 0 ? ` — ${COIN}` : ''}</small>
            <span class="ptrack"><b class="pfill auc" style="--w:${(r.auc * 100).toFixed(0)}%"></b><i class="pmid"></i></span>
            <em>${r.auc.toFixed(2)}</em>
          </span>
          <span class="pbar psens" role="cell">
            <small class="pwhat">${COL.sens}</small>
            <span class="ptrack"><b class="pfill sens" style="--w:${(r.sens * 100).toFixed(0)}%"></b></span>
            <em>${pct(r.sens)}</em>
          </span>
        </div>`).join('')}
    </div>
    <p class="read">${t.note.replace(/\s+/g, ' ')}</p>
    <p class="read small">Built and measured on ${commas(t.n)} people.</p>`;
}

function drawPeople() {
  const el = root.querySelector('#people');
  const { n, eye } = TEST_SET;
  // 194 marks: right, wrong, and — when asked — the 33 whose eyes were intermediate, every one of them
  // called wrong. The intermediate 33 are a subset of the 39 wrong, so they are drawn over them.
  const wrong = n - eye.right;
  const marks = [];
  for (let i = 0; i < n; i++) {
    if (i < eye.inter.n) marks.push(showInter ? 'inter' : 'wrong');
    else if (i < wrong) marks.push('wrong');
    else marks.push('right');
  }
  el.innerHTML = `
    <div class="people" role="img" aria-label="${n} marks, one for each person in the test set, coloured by
      whether their eye colour was called correctly. The counts are in the key under it.">${
  marks.map(m => `<i class="person ${m}"></i>`).join('')}</div>
    <div class="plegend">
      <span><i class="person right"></i> called correctly — ${eye.right} of ${n}</span>
      ${showInter
    // With the highlight on, 33 of the 39 wrong calls are drawn in the intermediate colour, so six grey
    // marks are left: a legend that still said 39 beside six squares gave the reader two answers.
    ? `<span><i class="person wrong"></i> the other wrong calls — ${wrong - eye.inter.n}</span>
         <span><i class="person inter"></i> intermediate eyes, every one called wrong — ${eye.inter.n}</span>`
    : `<span><i class="person wrong"></i> called wrong — ${wrong}</span>`}
    </div>`;

  const hl = root.querySelector('#hl');
  hl.setAttribute('aria-pressed', String(showInter));
  hl.textContent = `${showInter ? 'Hide' : 'Show'} the intermediate eyes`;

  root.querySelector('#people-say').textContent = (showInter
    ? `Every one of the ${eye.inter.n} people with intermediate eyes was called wrong: ${eye.inter.blue}
       were called blue and ${eye.inter.brown} brown. They are not spread through the errors — they are
       almost all of them. Take them out and the same model is right 96% of the time.`
    : `Eighty per cent correct. That is the number that gets quoted, and it is true. Now ask which
       twenty per cent.`).replace(/\s+/g, ' ');
}

export function mount(el) {
  root = el;
  trait = 'eye';
  showInter = false;

  root.innerHTML = `
    <h2>The face it won’t give you</h2>
    <p class="intro">${chapterLink('match-list', 'Chapter 6')} found a stranger through their cousins,
      and ${chapterLink('a-hair', 'chapter 7')} said what a sample
      can be read from and what it still cannot say. This chapter is about the other
      promise made on the same programmes: that the DNA itself will describe the person — eyes, hair,
      skin, a face. Some of that is real. The part everybody pictures is not, and the gap between the two
      is the most instructive thing on this page.</p>

    <section class="card inst">
      <h3>What it gets right, measured honestly</h3>
      <p>There are two numbers for any predictor and they tell different stories. The first asks: shown
        one person who has the trait and one who doesn’t, how often does the model rank them the right way
        round? That is the number that gets published. The second asks: of the people who actually have
        this trait, how many does it find? That is the number that matters, and it is usually further
        down the page.</p>
      <div class="preset-row">
        ${Object.entries(TRAITS).map(([k, v]) => `<button class="btn" type="button" data-tr="${k}"
          aria-pressed="${k === trait}">${v.name}</button>`).join('')}
      </div>
      <div id="board"></div>
      ${cite('hirisplex-manual')}
    </section>

    <section class="card inst">
      <h3>One hundred and ninety-four people</h3>
      <p>The fairest test the authors ran: 194 people in the United States, used in no part of building
        or checking the model. Each mark is one person, and their eye colour.</p>
      <div id="people"></div>
      <div class="preset-row">
        <button class="btn small" type="button" id="hl" aria-pressed="false"></button>
      </div>
      <p class="read" id="people-say"></p>
      <p class="read">Hair came out at 77% and skin at 91% on a three-point scale — but only 80% on the
        five-point one, where 32 of the errors are pale shades confused with other pale shades. Averages
        hide which questions a model cannot answer at all.</p>
      ${cite('hirisplex-manual')}
    </section>

    <section class="card inst">
      <h3>Why this page has no predictor in it</h3>
      <p>Everything above describes a real, working, published system, and the coefficients that drive it
        are in a supplementary file anyone can download. This page does not reproduce them: the manual
        over them reserves all rights, and asking first is cheaper than assuming. The official tool is a
        search away and runs in your browser too.</p>
      <p class="read">It would also teach the wrong lesson. A working box that turns letters into an eye
        colour makes the thing look solved. The honest subject is the table above — and the list below.</p>
    </section>

    <section class="card inst">
      <h3>What it will not give you</h3>
      <div class="cannots">
        ${CANNOT.map(c => `
          <div class="cannot">
            <h4>${c.trait}</h4>
            <p class="cbest">${c.best}</p>
            <p class="read">${c.why.replace(/\s+/g, ' ')}</p>
            ${c.quote ? `<blockquote class="cq">${c.quote.replace(/\s+/g, ' ')}
              <cite>— ${c.who}</cite></blockquote>` : ''}
            ${c.cites ? cite(...c.cites) : ''}
          </div>`).join('')}
      </div>
    </section>

    <section class="card inst">
      <h3>The face, specifically</h3>
      <p>Facial shape is strongly ${term('heritable')}. Families look alike; identical twins look very
        alike. None of
        that is in dispute, and it is exactly what makes the claim sound reasonable.</p>
      <p>What heritability does not give you is prediction. The variation is spread across an enormous
        number of positions, each contributing almost nothing, and a genome-wide study of facial shape has
        revealed few causative ones. Against that, sexual dimorphism — taking ancestry into account —
        explains 13% of the total shape variation in the face, and ancestry, taking sex into account,
        explains 10%.</p>
      <p class="read">Which means a predicted face is mostly those two things. When one group claimed in
        2017 to have identified people from their genomes by predicting their faces, voices and heights,
        a reanalysis found that a plain look-up of age, sex and self-reported ethnicity did the same job
        slightly better — and that of the height prediction’s accuracy, about four-fifths came from the
        sex markers and most of the rest from ancestry. Its verdict: “It is like the author needed to get
        to the supermarket and decided to build a spacecraft to make the trip.”</p>
      ${cite('erlich-2017', 'hallgrimsson-2014')}
    </section>

    <section class="card inst">
      <h3>Two things that happened</h3>
      ${INCIDENTS.map(i => `
        <div class="incident">
          <h4>${i.where}</h4>
          <p class="iwhen">${i.when}</p>
          <p>${i.what.replace(/\s+/g, ' ')}</p>
          <p class="read">${i.why.replace(/\s+/g, ' ')}</p>
          ${cite(...i.cites)}
        </div>`).join('')}
      <p class="read">There is a last thing worth saying plainly, because it is hard to find out. Nobody
        has independently audited how often these composites are wrong. The company that makes them
        publishes dozens of cases where an identification was later made and offers them as the evidence —
        but that is a set chosen after the fact, from the cases that worked. The Edmonton composite’s
        accuracy will never be known, because nobody was ever identified.</p>
      ${cite('intercept-2025')}
    </section>

    <section class="card inst">
      <h3>Where that leaves it</h3>
      <p>Prediction from DNA is a real investigative tool with a narrow edge. It can say this person had
        brown eyes, or red hair, or dark skin, with genuine confidence; it earns its keep most clearly on
        unidentified remains, where any description at all is better than none. It is a lead, never an
        identification.</p>
      <p>Everything beyond colour is either weak or absent. And the one trait that works best — age — is
        not read from the sequence at all, but from marks laid on top of it.</p>
      <p class="read">${chapterLink('match-list', 'Chapter 6')} and this chapter answer the same question
        from opposite ends. Asked who
        left this DNA, genealogy says: not this person, but somebody related to them, here is the family
        it came from. Prediction says: somebody who looks roughly like this. One of those narrowed a pool
        of 850 to one or two. The other gives, in the words of the chief operating officer whose force
        withdrew its own composite and apologised for it, far too broad a characterization.</p>
    </section>
  `;

  for (const b of root.querySelectorAll('[data-tr]')) {
    b.addEventListener('click', () => { trait = b.dataset.tr; drawBoard(); });
  }
  root.querySelector('#hl').addEventListener('click', () => { showInter = !showInter; drawPeople(); });

  drawBoard();
  drawPeople();
}

export function leave() {
  root = null;
}
