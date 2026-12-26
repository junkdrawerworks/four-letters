// Chapter 5 — Half of each.
//
// Five instruments, all driven by js/meiosis.js, which knows nothing except how a chromosome is cut. Nothing
// here is a stored answer: the numbers on screen are counted off a simulation that runs in front of you, and
// the published figures they land on are printed beside them, so you can see whether they land.

import { MAP, TOTAL_CM, MALE_TOTAL_CM, FEMALE_TOTAL_CM, reportedCm } from '../genetic-map.js';
import { SCP, SCP_SUBMITTED, SCP_ANALYSED, REPORTING_FLOOR } from '../shared-cm.js';
import { rng, gamete, siblings, ancestry, cousins } from '../meiosis.js';
import { bar } from '../karyo.js';
import { cite } from '../sources.js';
import { commas } from '../format.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';

const rand = rng(`half-of-each:${Math.random()}`);
const sum = segs => segs.reduce((t, s) => t + (s.to - s.from), 0);

// The two rows the chapter quotes outside the table, so that the figures come out of the report's own rows
// rather than being typed in beside them.
const FIRST_COUSIN = SCP.find(r => r.rel === 'First cousin');
const SIB = SCP.find(r => r.rel === 'Full sibling');

export function mount(root) {
  let pending = null;                     // an animation frame, cancelled on the way out
  let pendingRel = null;                  // the relationship table's own, so the two never cancel each other

  // ---- A. one gamete -----------------------------------------------------------------------------------
  let parent = 'mother';
  let egg = null;
  const makeGamete = () => {
    const map = MAP.map(c => ({ ...c, cm: parent === 'mother' ? c.femaleCm : c.maleCm }));
    egg = { map, cells: gamete(rand, map) };
  };
  makeGamete();

  // ---- B. two children ---------------------------------------------------------------------------------
  let pair = siblings(rand);
  // 1,600 to 3,520 cM, as a testing company would report them: wide enough for the whole range the Shared
  // cM Project records for full siblings, 1,613 to 3,488, which the chart invites a comparison with. The
  // axis used to stop at 1,900 and 3,100, so a real sibling pair at either end of the recorded range had
  // nowhere to be drawn.
  const BIN0 = 1600, BINW = 80, NBINS = 24;
  const bins = new Array(NBINS).fill(0);
  let runCount = 0, runTotal = 0, offAxis = 0;
  const record = cm => {
    // A pair outside the axis is dropped and counted, not filed into an end bin: the clamp that used to be
    // here put it in the first or last bar and the tooltip then reported it as "1,900–1,950 cM". It never
    // fired in 4,000 runs on the old axis and is further from firing on this one, but a figure the chart
    // cannot draw should say so rather than be drawn somewhere else.
    const i = Math.floor((reportedCm(cm) - BIN0) / BINW);
    if (i < 0 || i >= NBINS) offAxis++;
    else bins[i]++;
    runCount++;
    runTotal += cm;
  };
  record(pair.totalCm);

  // ---- C. the tree -------------------------------------------------------------------------------------
  let back = 7;
  let tree = ancestry(back, rand);

  root.innerHTML = `
    <h2>Half of each</h2>
    <p class="intro">You got exactly half of your DNA from each of your biological parents. Your sister got
      exactly half too — a different half. Everything below is simulated here, in your browser, out of one
      rule: a chromosome handed on is a patchwork of the two the parent carried, cut at points thrown down
      at random along its length.</p>

    <section class="card inst">
      <h3>One cell, one shuffle</h3>
      <p>A single egg or sperm: all 22 numbered chromosomes, each one a patchwork of the pair this parent
        carries.</p>
      <p class="legend"><span><b class="key s-a"></b>from their mother</span>
        <span><b class="key s-b"></b>from their father, hatched</span></p>
      <div id="gam"></div>
      <div class="runrow">
        <button class="btn" type="button" id="again-a">Make another</button>
        <span class="seg" id="seg-a">
          <button class="btn small" type="button" data-parent="mother">An egg</button>
          <button class="btn small" type="button" data-parent="father">A sperm</button>
        </span>
      </div>
      <p class="read" id="read-a"></p>
      ${cite('bherer-2017', 'palsson-2025')}
    </section>

    <section class="card inst">
      <h3>Two children of the same two parents</h3>
      <p>Green is where these two siblings were handed the same stretch by the same grandparent — the thing a DNA
        test actually sees. Grey is where they were not.</p>
      <p class="legend"><span><b class="key s-match"></b>the same stretch, from the same grandparent</span></p>
      <div id="sib"></div>
      <p class="read" id="read-b"></p>
      <div class="runrow">
        <button class="btn" type="button" id="again-b">Another pair</button>
        <button class="btn small" type="button" id="many-b">Run 200 pairs</button>
      </div>
      <div class="hist" id="hist"></div>
      <p class="read small" id="read-hist"></p>
      ${cite('shared-cm-v4')}
    </section>

    <section class="card inst">
      <h3>The ancestors who gave you nothing</h3>
      <p>Going back, the family tree doubles every generation. Your DNA does not. Trace every piece of your
        genome back far enough and some of the people in the tree turn out to have left no trace at all.</p>
      <label class="slider"><span>Generations back</span>
        <input type="range" id="back" min="2" max="12" step="1" value="${back}">
        <output id="back-out"></output></label>
      <!-- Which ancestors reach you is thrown, not settled: the same setting gives a different answer every
           time. The only way to see that was to nudge the slider off its setting and back, which is a
           control meant for something else, so this is the same roll without the detour. It sits with the
           slider rather than under the strip of dots, because the strip is two screens tall at the top of
           the slider's range and a button below it would be off the bottom of the screen. -->
      <div class="runrow run-again">
        <button class="btn" type="button" id="again-c">Run it again</button>
      </div>
      <!-- The sentence comes before the dots, not after them. One dot per ancestor is 4,096 of them at the
           top of the slider's own range: on a phone that strip is 1,821px tall, so the figure the slider
           produces sat 1,839px — two and a bit screens — below the slider that produced it, and drifted
           further off with every generation added. Above the strip it stays under the reader's thumb at
           every setting, and the wall of dots runs on below it. -->
      <p class="read" id="read-c"></p>
      <!-- The line one dot gives back. It rides down the screen with the reader rather than sitting still
           above four thousand dots, for the same reason the sentence above it is here and not under the
           strip: at the top of the slider's range the strip is two and a bit phone screens tall. -->
      <p class="dotsay" id="dotsay"></p>
      <div class="dots" id="dots" role="group"></div>
      ${cite('coop-2013')}
    </section>

    <section class="card inst">
      <h3>Two lines that never shuffle</h3>
      <p>Almost everything above is cut and mixed every generation. Two pieces are not.</p>
      <div class="lines">
        <div class="line">
          <h4>Mitochondrial DNA</h4>
          <p>16,569 letters in the cell’s power plants, handed down by mothers only, to sons and daughters alike.
            It does not ${term('recombine')}, so it reaches you as a near-copy of your mother’s mother’s
            mother’s.</p>
          <p class="read">A change lands somewhere in the whole molecule about once every
            <strong>3,600 years</strong>. So two people whose mitochondrial DNA matches share a mother’s-side
            ancestor somewhere in the last few thousand years: almost no help in a family tree, and a great deal
            of help in a case where nothing else survived.</p>
          ${cite('soares-2009')}
        </div>
        <div class="line">
          <h4>The Y chromosome</h4>
          <p>Passed father to son, and over most of its length it has nothing to pair with, so most of it does
            not recombine either. It travels with the surname, where surnames travel that way.</p>
          <p class="read">Across the 10.3 million letters that can be read reliably, a new change turns up about
            once every <strong>130 years</strong> — four or five generations. That is why an older Y test can
            say two men share a line without saying how far back, and why sequencing the whole thing can.</p>
          ${cite('poznik-2016')}
        </div>
      </div>
      <p class="read small">Between them these two lines are a fraction of a percent of your DNA, and they trace
        two paths out of thousands: your mother’s mother’s mother’s, and your father’s father’s father’s. Everyone
        else in the tree is in the shuffle above.</p>
    </section>

    <section class="card inst">
      <h3>What this means for a match list</h3>
      <p>${chapterLink('match-list', 'The next chapter')} is a match list. These are the numbers it
        rests on — counted from the same
        simulation rather than copied off a chart, with what inheritance predicts and what real relatives
        report beside them.</p>
      <div class="tablewrap"><table class="rel" id="rel"></table></div>
      <p class="read small">The simulated column is counted here, from <strong id="rel-n">0</strong> pairs of
        each relationship, run when this page opened. The
        expected column is what the arithmetic of inheritance predicts, out of the same report. The reported
        column is what people sent in: ${commas(SCP_ANALYSED)} comparisons between people who already
        knew how they were related, the ones that fell in the 48 relationships the project analyses, of
        ${commas(SCP_SUBMITTED)} sent in over four years.</p>
      <p class="read small">The simulation lands on what is expected, and a little under it the further out
        you go, because it throws away every shared stretch below ${REPORTING_FLOOR}
        ${term('centimorgan', 'cM')}, the way the next
        chapter does: without that floor the simulated column sits on the expected one, and with it these
        are the figures a test would actually report. What people report sits above both, and
        the reason is different at each end of the table. Out at fourth cousins, those averages leave out
        everyone who matched nothing at all, and each row says how many of its pairs that was: most of them.
        At first cousins nobody matches nothing, so the missing zeros explain none of that gap: there the
        report’s own two columns simply disagree, by ${FIRST_COUSIN.avg - FIRST_COUSIN.exp} cM
        in ${FIRST_COUSIN.avg}.</p>
      ${cite('shared-cm-v4', 'henn-2012')}
    </section>
  `;

  const $ = id => root.querySelector(`#${id}`);

  // ---- rendering ---------------------------------------------------------------------------------------

  function renderA() {
    const colourOf = s => (s.copy === 0 ? 'var(--side-a)' : 'var(--side-b)');
    const width = egg.map[0].cm;
    // One line for a reader being read to: the bars themselves are twenty-two empty boxes with a number
    // beside each, and the figures that follow are in the sentence under them.
    $('gam').setAttribute('role', 'img');
    $('gam').setAttribute('aria-label', 'The 22 numbered chromosomes as bars, longest first, each cut into '
      + "stretches: plain for what came from this parent's mother, hatched for their father. The counts "
      + 'are in the sentence below.');
    $('gam').innerHTML = `<div class="karyo">${egg.cells.map(c => `
      <div class="chrow"><span class="chrn">${c.chr}</span>
        ${bar(c.cm, c.segments, colourOf, width, 'transparent', s => s.copy === 1)}</div>`).join('')}</div>`;

    const cuts = egg.cells.reduce((n, c) => n + c.segments.length - 1, 0);
    const held = egg.cells.reduce((t, c) => t + c.cm, 0);
    const share = egg.cells.reduce((t, c) => t + sum(c.segments.filter(s => s.copy === 0)), 0) / held;
    // Both figures come off the map, so the average quoted at the top of the sentence and the pair quoted at
    // the end of it are the same arithmetic. They were typed in separately once and disagreed by one, two
    // sentences apart on the same screen.
    const eggCuts = Math.round(FEMALE_TOTAL_CM / 100);
    const spermCuts = Math.round(MALE_TOTAL_CM / 100);
    const avg = parent === 'mother' ? eggCuts : spermCuts;
    $('read-a').innerHTML = `This one was cut <strong>${cuts}</strong> times, against an average of about
      <strong>${avg}</strong> for ${parent === 'mother' ? 'an egg' : 'a sperm'}. Of what ended up in it,
      <strong>${Math.round(share * 100)}%</strong> came from this parent’s mother and
      <strong>${100 - Math.round(share * 100)}%</strong> from their father: it was never going to be
      fifty-fifty. Eggs are cut about ${eggCuts} times and sperm about ${spermCuts} — the same chromosomes,
      two different maps, which is why the bars change length when you switch.`;
    for (const b of root.querySelectorAll('[data-parent]')) {
      b.classList.toggle('on', b.dataset.parent === parent);
      b.setAttribute('aria-pressed', String(b.dataset.parent === parent));
    }
  }

  function renderB() {
    const width = MAP[0].cm;
    $('sib').setAttribute('role', 'img');
    $('sib').setAttribute('aria-label', 'The 22 numbered chromosomes as bars, longest first, with the '
      + 'stretches these two siblings were handed by the same grandparent marked along them. The figures '
      + 'are in the sentence below.');
    $('sib').innerHTML = `<div class="karyo">${pair.perChr.map(c => `
      <div class="chrow"><span class="chrn">${c.chr}</span>
        ${bar(c.cm, c.shared, () => 'var(--match)', width, 'var(--grid)')}</div>`).join('')}</div>`;

    const longest = Math.max(...pair.perChr.flatMap(c => c.shared.map(s => s.to - s.from)), 0);
    const both = pair.perChr.reduce((t, c) => t + sum(c.bothSides), 0);
    $('read-b').innerHTML = `These two share <strong>${commas(Math.round(reportedCm(pair.totalCm)))} cM</strong> — the
      number a testing company would print — in stretches up to ${commas(Math.round(longest))} cM long. On
      <strong>${Math.round((both / TOTAL_CM) * 100)}%</strong> of it they match on both sides at once, having
      been handed the same stretch by both parents: that is the part of the genome where two siblings are as
      alike as identical twins.`;
    renderHist();
  }

  // One stop in the tab order for a strip of controls, with the arrows moving along it. Twenty-four bars and
  // up to four thousand dots would otherwise be that many stops for a reader on their way past the card.
  const roving = (list, i, move) => {
    const at = Math.max(0, Math.min(list.length - 1, i));
    for (const [j, el] of list.entries()) el.tabIndex = j === at ? 0 : -1;
    if (move) list[at].focus();
    return at;
  };

  // ---- the histogram's own controls --------------------------------------------------------------------
  // The count in a bar was in a hover tooltip and nowhere else: on a phone there was no way to read any bar
  // of the twenty-four, and by keyboard no way to reach one. Each bar is a button now, with the figure in a
  // readout under the chart that fills on hover, on focus and on tap. The tooltip stays — it costs nothing
  // on a mouse — it is simply no longer the only route to the number.
  let hbars = [];
  let hfocus = 0;                         // which bar is in the tab order
  let picked = null;                      // the bar the readout is holding on to, or null
  let shown = null;                       // what the readout is showing now: picked, or whatever is hovered

  const HIST_HINT = 'Tap any bar to read it.';
  const binSay = i => `${commas(BIN0 + i * BINW)}–${commas(BIN0 + (i + 1) * BINW)} cM: `
    + `${commas(bins[i])} pair${bins[i] === 1 ? '' : 's'}`;
  const histSay = () => { $('hsay').textContent = shown === null ? HIST_HINT : binSay(shown); };

  const focusBar = (i, move) => { hfocus = roving(hbars, i, move); };

  function buildHist() {
    const at = cm => ((cm - BIN0) / (NBINS * BINW)) * 100;
    $('hist').innerHTML = `
      <div class="histy"><span class="histtop" id="htop"></span>
        <span class="histunit">pairs</span><span>0</span></div>
      <div class="histplot">
        <span class="histtick"></span>
        <div class="bars" role="group" aria-label="Simulated sibling pairs, by the centimorgans they share">
          ${bins.map((_, i) => `<button class="hbar" type="button" data-b="${i}"
            tabindex="${i === 0 ? 0 : -1}" aria-pressed="false"><b></b></button>`).join('')}
        </div>
        <span class="mark edge" style="--x:${at(SIB.min)}%"><span>${commas(SIB.min)}</span></span>
        <span class="mark" style="--x:${at(SIB.avg)}%"><span>real siblings: ${commas(SIB.avg)}</span></span>
        <span class="mark edge flip" style="--x:${at(SIB.max)}%"><span>${commas(SIB.max)}</span></span>
        <div class="axis"><span>${commas(BIN0)} cM</span><span>${commas(BIN0 + NBINS * BINW)} cM</span></div>
      </div>
      <p class="histsay" id="hsay">${HIST_HINT}</p>`;

    hbars = [...root.querySelectorAll('.hbar')];
    const bars = root.querySelector('.hist .bars');
    const enter = e => {
      const b = e.target.closest('.hbar');
      if (!b) return;
      shown = Number(b.dataset.b);
      histSay();
    };
    const leave = () => { shown = picked; histSay(); };
    bars.addEventListener('pointerover', enter);
    bars.addEventListener('focusin', enter);
    bars.addEventListener('pointerout', leave);
    bars.addEventListener('focusout', leave);
    bars.addEventListener('click', e => {
      const b = e.target.closest('.hbar');
      if (!b) return;
      const i = Number(b.dataset.b);
      picked = picked === i ? null : i;    // a second press on the same bar lets it go again
      shown = picked === null ? i : picked;
      for (const [j, h] of hbars.entries()) h.setAttribute('aria-pressed', String(j === picked));
      focusBar(i, false);
      histSay();
    });
    bars.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      focusBar(e.key === 'Home' ? 0 : e.key === 'End' ? NBINS - 1 : hfocus + step, true);
    });
  }

  function renderHist() {
    if (!hbars.length) buildHist();
    // The top of the scale, which the tallest bar reaches and which nothing on the chart used to name.
    const top = Math.max(...bins, 1);
    for (const [i, b] of hbars.entries()) {
      b.firstElementChild.style.setProperty('--h', `${(bins[i] / top) * 100}%`);
      const say = binSay(i);
      b.title = say;
      b.setAttribute('aria-label', say);
    }
    $('htop').textContent = commas(top);
    histSay();
    $('read-hist').innerHTML = runCount < 3
      ? 'Run a few more pairs and the shape appears.'
      : `<strong>${commas(runCount)}</strong> pairs so far, averaging
         <strong>${commas(Math.round(reportedCm(runTotal / runCount)))} cM</strong>.
         ${offAxis ? `${commas(offAxis)} of them landed off the ends of this axis and are not drawn. ` : ''}The
         ${commas(SIB.n)} real sibling pairs in the Shared cM Project average
         ${commas(SIB.avg)} cM, and the dashed marks at the ends are the least and the most any of
         them shared. Real siblings spread wider than this model does, at both ends. Three quarters of the genome is what the model is aiming at: at any one spot two siblings match on
         their father’s side half the time and on their mother’s side half the time, so one side or the
         other matches three times in four.`;
  }

  // ---- the ancestors' own controls ---------------------------------------------------------------------
  // What one ancestor was handed was in a hover tooltip and nowhere else, the same as the histogram's bars:
  // on a phone there was no way to read a dot and by keyboard no way to reach one. Each dot is a button now
  // and its figure goes in a readout above the strip, which rides down the screen with the reader — at the
  // top of the slider's range the strip is 1,821px tall, so a line fixed above four thousand dots would be
  // two screens from whichever one was tapped.
  let ddots = [];
  let dfocus = 0;
  let dpicked = null;
  let dshown = null;
  let perRow = 0;                         // how many dots fit across, for the up and down arrows

  const DOTS_HINT = 'Tap any dot to read what that ancestor was handed.';
  const dotSay = i => {
    const share = tree.share(i);
    return `Ancestor ${commas(i + 1)} of ${commas(tree.total)}: `
      + (share > 0 ? `${(share * 100).toFixed(2)}% of the genome in this run` : 'nothing');
  };
  const saySelected = () => { $('dotsay').textContent = dshown === null ? DOTS_HINT : dotSay(dshown); };

  function wireDots() {
    const strip = $('dots');
    const enter = e => {
      const d = e.target.closest('.dot');
      if (!d) return;
      dshown = Number(d.dataset.d);
      saySelected();
    };
    const leave = () => { dshown = dpicked; saySelected(); };
    strip.addEventListener('pointerover', enter);
    strip.addEventListener('focusin', enter);
    strip.addEventListener('pointerout', leave);
    strip.addEventListener('focusout', leave);
    strip.addEventListener('click', e => {
      const d = e.target.closest('.dot');
      if (!d) return;
      const i = Number(d.dataset.d);
      dpicked = dpicked === i ? null : i;
      dshown = dpicked === null ? i : dpicked;
      for (const [j, o] of ddots.entries()) o.setAttribute('aria-pressed', String(j === dpicked));
      dfocus = roving(ddots, i, false);
      saySelected();
    });
    // The dots wrap, so up and down move a row rather than a dot. How long a row is is measured off the
    // strip itself: it is 29 dots across a phone and 97 across a desk, and it changes with the window.
    strip.addEventListener('keydown', e => {
      if (!perRow) {
        const top = ddots[0].offsetTop;
        perRow = Math.max(1, ddots.findIndex(d => d.offsetTop !== top));
      }
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perRow, ArrowUp: -perRow }[e.key];
      if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      dfocus = roving(ddots, e.key === 'Home' ? 0 : e.key === 'End' ? ddots.length - 1 : dfocus + step, true);
    });
  }

  function renderC() {
    const n = tree.total;
    // A fresh roll is a fresh set of shares, so whatever was picked off the last one is let go with it.
    dpicked = null;
    dshown = null;
    perRow = 0;
    $('dots').setAttribute('aria-label', `One dot for each of the ${commas(n)} ancestors ${back} `
      + 'generations back, and what each of them was handed in this run');
    $('dots').innerHTML = Array.from({ length: n }, (_, i) => {
      const share = tree.share(i);
      const say = dotSay(i);
      return `<button class="dot${share > 0 ? '' : ' off'}" type="button" data-d="${i}"
                      tabindex="${i === 0 ? 0 : -1}" aria-pressed="false"
                      style="--s:${Math.min(1, share * n).toFixed(3)}"
                      title="${say}" aria-label="${say}"></button>`;
    }).join('');
    ddots = [...$('dots').children];
    dfocus = 0;
    saySelected();
    $('back-out').textContent = back;
    const dp = n > 500 ? 2 : 1;
    // The tree is true of everybody; the run is not. Everything the simulation decided is voiced as the
    // run's, and only the two sentences that hold for any reader are in the second person.
    $('read-c').innerHTML = `${back} generations back you have <strong>${commas(n)}</strong> ancestors.
      This run gave <strong>${commas(tree.present)}</strong> of them a piece of the genome and
      <strong>${commas(tree.silent)}</strong> of them none at all
      (${Math.round((tree.silent / n) * 100)}%). An even split would be
      ${(100 / n).toFixed(dp)}% each; the largest share here is
      <strong>${(tree.biggest * 100).toFixed(dp)}%</strong>. ${back < 6
        ? `This close in there are still too few of them to lose one: run it again and the shares move,
           but nobody drops out.`
        : `Every one of them is your ancestor. Only some of them are your genetic ancestors. Which
           ones is thrown rather than settled: run it again at this setting and the count changes.`}`;
  }

  // The Shared cM Project publishes two columns and this table used to print one of them. `exp` is what the
  // arithmetic of inheritance predicts; `avg` is what people sent in, and for the rows with zeros in them it
  // is the average among the pairs who matched at all. The simulation reproduces the first and was being
  // printed beside the second, so the chapter blamed the whole gap on the missing zeros — which explains
  // part of it at fourth cousins and none of it at first, where nobody matches nothing.
  const REL = [
    ['Full siblings', 'Full sibling', () => siblings(rand).totalCm],
    ['First cousins', 'First cousin', () => cousins(1, 0, rand).totalCm],
    ['Second cousins', 'Second cousin', () => cousins(2, 0, rand).totalCm],
    ['Third cousins', 'Third cousin', () => cousins(3, 0, rand).totalCm],
    ['Fourth cousins', 'Fourth cousin', () => cousins(4, 0, rand).totalCm],
  ].map(([name, rel, run]) => {
    const row = SCP.find(r => r.rel === rel);
    return { name, run, exp: row.exp, avg: row.avg, n: 0, total: 0, zero: 0 };
  });

  // Forty pairs a row was quick but nowhere near steady: over 300 mounts the fourth-cousin figure ran from
  // 5 to 21 cM and the third-cousin figure from 33 to 64, beside published numbers that never move and a
  // caption asking the reader to compare them. Four hundred holds still. It is about a quarter of a second
  // of arithmetic for the whole table, which is why it runs in animation-frame slices instead of all at
  // once: the chapter is readable immediately and the figures land over the next few frames.
  const REL_RUNS = 400;
  const REL_CHUNK = 12;                   // a dozen pairs of all five relationships is about 5 ms

  function runRel() {
    let left = REL_RUNS;
    const step = () => {
      for (let i = 0; i < REL_CHUNK && left > 0; i++, left--) {
        for (const r of REL) {
          const cm = r.run();
          r.n++;
          r.total += cm;
          if (!cm) r.zero++;
        }
      }
      renderRel();
      // Its own handle, not the histogram's: sharing one would leave "Run 200 pairs" inert for as long as
      // the table was still filling. mount() cancels both on the way out.
      pendingRel = left > 0 ? requestAnimationFrame(step) : null;
    };
    step();                               // the first slice now, so the table is never drawn empty
  }

  function renderRel() {
    const rows = REL.map(({ name, n, total, zero, exp, avg }) => {
      // How many of them matched nothing belongs with the relationship, not in a fifth column: three
      // numeric columns and a row heading already fill a 390px screen.
      return `<tr><th>${name}<small>${Math.round((zero / n) * 100)}% matched nothing</small></th>
        <td>${commas(Math.round(reportedCm(total / n)))}</td>
        <td>${commas(exp)}</td><td>${commas(avg)}</td></tr>`;
    }).join('');
    $('rel').innerHTML = `<thead><tr><th>Relationship</th><th>Simulated<small>cM</small></th>
      <th>Expected<small>cM</small></th><th>Reported<small>cM</small></th></tr></thead>
      <tbody>${rows}</tbody>`;
    $('rel-n').textContent = commas(REL[0].n);
  }

  // ---- events ------------------------------------------------------------------------------------------

  $('again-a').addEventListener('click', () => { makeGamete(); renderA(); });
  $('seg-a').addEventListener('click', e => {
    const b = e.target.closest('[data-parent]');
    if (!b || b.dataset.parent === parent) return;
    parent = b.dataset.parent;
    makeGamete();
    renderA();
  });

  $('again-b').addEventListener('click', () => { pair = siblings(rand); record(pair.totalCm); renderB(); });
  $('many-b').addEventListener('click', () => {
    if (pending) return;
    let left = 200;
    const step = () => {
      for (let i = 0; i < 20 && left > 0; i++, left--) record(siblings(rand).totalCm);
      renderHist();
      pending = left > 0 ? requestAnimationFrame(step) : null;
    };
    pending = requestAnimationFrame(step);
  });

  $('back').addEventListener('input', e => {
    back = Number(e.target.value);
    tree = ancestry(back, rand);
    renderC();
  });
  // The same roll again at the same setting. It leaves the slider alone: this is the one control on the
  // card that changes nothing but the dice.
  $('again-c').addEventListener('click', () => { tree = ancestry(back, rand); renderC(); });

  renderA();
  renderB();
  wireDots();
  renderC();
  runRel();

  return () => {
    if (pending) cancelAnimationFrame(pending);
    if (pendingRel) cancelAnimationFrame(pendingRel);
  };
}
