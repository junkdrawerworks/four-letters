// Chapter 5 — Half of each.
//
// Five instruments, all driven by js/meiosis.js, which knows nothing except how a chromosome is cut. Nothing
// here is a stored answer: the numbers on screen are counted off a simulation that runs in front of you, and
// the published figures they land on are printed beside them, so you can see whether they land.

import { MAP, TOTAL_CM, MALE_TOTAL_CM, FEMALE_TOTAL_CM, reportedCm } from '../genetic-map.js';
import { SCP_SUBMITTED, SCP_ANALYSED } from '../shared-cm.js';
import { rng, gamete, siblings, ancestry, cousins } from '../meiosis.js';
import { cite } from '../sources.js';

const rand = rng(`half-of-each:${Math.random()}`);
const sum = segs => segs.reduce((t, s) => t + (s.to - s.from), 0);

// A chromosome drawn as a bar: a CSS gradient with hard stops, so it stays crisp at any size and costs nothing.
// Gradient stops have to run in order or the browser clamps them, so the gaps between segments are filled in here
// rather than left to the bar's own background.
function bar(cm, segs, colourOf, width, gap = 'transparent') {
  const pct = x => `${((x / cm) * 100).toFixed(3)}%`;
  const stops = [];
  let at = 0;
  for (const s of [...segs].sort((a, b) => a.from - b.from)) {
    if (s.to <= at) continue;
    if (s.from > at) stops.push(`${gap} ${pct(at)}`, `${gap} ${pct(s.from)}`);
    const c = colourOf(s);
    stops.push(`${c} ${pct(Math.max(at, s.from))}`, `${c} ${pct(s.to)}`);
    at = s.to;
  }
  if (at < cm) stops.push(`${gap} ${pct(at)}`, `${gap} 100%`);
  return `<span class="chrbar" style="--w:${((cm / width) * 100).toFixed(3)}%;
    background-image: linear-gradient(90deg, ${stops.join(', ')})"></span>`;
}

export function mount(root) {
  let pending = null;                     // an animation frame, cancelled on the way out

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
  const BIN0 = 1900, BINW = 50, NBINS = 24;        // 1,900 to 3,100 cM, as a testing company would report them
  const bins = new Array(NBINS).fill(0);
  let runCount = 0, runTotal = 0;
  const record = cm => {
    const i = Math.min(NBINS - 1, Math.max(0, Math.floor((reportedCm(cm) - BIN0) / BINW)));
    bins[i]++;
    runCount++;
    runTotal += cm;
  };
  record(pair.totalCm);

  // ---- C. the tree -------------------------------------------------------------------------------------
  let back = 7;
  let tree = ancestry(back, rand);

  root.innerHTML = `
    <h2>Half of each</h2>
    <p class="intro">You got exactly half of your DNA from each parent. Your sister got exactly half too — a
      different half. Everything below is simulated here, in your browser, out of one rule: a chromosome handed
      on is a patchwork of the two the parent carried, cut at points thrown down at random along its length.</p>

    <section class="card inst">
      <h3>One cell, one shuffle</h3>
      <p>A single egg or sperm: all 22 numbered chromosomes, each one a patchwork of the pair this parent
        carries.</p>
      <p class="legend"><span><b class="key s-a"></b>from their mother</span>
        <span><b class="key s-b"></b>from their father</span></p>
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
      <div class="dots" id="dots"></div>
      <p class="read" id="read-c"></p>
      ${cite('coop-2013')}
    </section>

    <section class="card inst">
      <h3>Two lines that never shuffle</h3>
      <p>Almost everything above is cut and mixed every generation. Two pieces are not.</p>
      <div class="lines">
        <div class="line">
          <h4>Mitochondrial DNA</h4>
          <p>16,569 letters in the cell’s power plants, handed down by mothers only, to sons and daughters alike.
            It does not recombine, so it reaches you as a near-copy of your mother’s mother’s mother’s.</p>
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
      <p>The next chapter is a match list. These are the numbers it rests on — counted from the same simulation
        rather than copied off a chart, with what real relatives report beside them.</p>
      <div class="tablewrap"><table class="rel" id="rel"></table></div>
      <p class="read small">The simulated column is what people would share if every relationship were exactly
        what it says it is. The reported column is ${SCP_ANALYSED.toLocaleString()} comparisons between people
        who already knew how they were related: the ones that fell in the 48 relationships the project
        analyses, of ${SCP_SUBMITTED.toLocaleString()} sent in over four years. The two drift apart as the
        relationship gets more distant, and the reason matters: those averages leave out everyone who matched
        nothing at all, and by fourth cousins that is half of them.</p>
      ${cite('shared-cm-v4', 'henn-2012')}
    </section>
  `;

  const $ = id => root.querySelector(`#${id}`);

  // ---- rendering ---------------------------------------------------------------------------------------

  function renderA() {
    const colourOf = s => (s.copy === 0 ? 'var(--side-a)' : 'var(--side-b)');
    const width = egg.map[0].cm;
    $('gam').innerHTML = `<div class="karyo">${egg.cells.map(c => `
      <div class="chrow"><span class="chrn">${c.chr}</span>${bar(c.cm, c.segments, colourOf, width)}</div>`).join('')}</div>`;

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
    $('sib').innerHTML = `<div class="karyo">${pair.perChr.map(c => `
      <div class="chrow"><span class="chrn">${c.chr}</span>
        ${bar(c.cm, c.shared, () => 'var(--match)', width, 'var(--grid)')}</div>`).join('')}</div>`;

    const longest = Math.max(...pair.perChr.flatMap(c => c.shared.map(s => s.to - s.from)), 0);
    const both = pair.perChr.reduce((t, c) => t + sum(c.bothSides), 0);
    $('read-b').innerHTML = `These two share <strong>${Math.round(reportedCm(pair.totalCm))} cM</strong> — the
      number a testing company would print — in stretches up to ${Math.round(longest)} cM long. On
      <strong>${Math.round((both / TOTAL_CM) * 100)}%</strong> of it they match on both sides at once, having
      been handed the same stretch by both parents: that is the part of the genome where two siblings are as
      alike as identical twins.`;
    renderHist();
  }

  function renderHist() {
    const top = Math.max(...bins, 1);
    $('hist').innerHTML = `
      <div class="bars">${bins.map((n, i) => `
        <span class="hbar" style="--h:${(n / top) * 100}%"
              title="${BIN0 + i * BINW}–${BIN0 + (i + 1) * BINW} cM: ${n} pair${n === 1 ? '' : 's'}"></span>`).join('')}</div>
      <span class="mark" style="--x:${((2613 - BIN0) / (NBINS * BINW)) * 100}%"><span>real siblings: 2,613</span></span>
      <div class="axis"><span>${BIN0.toLocaleString()} cM</span><span>${(BIN0 + NBINS * BINW).toLocaleString()} cM</span></div>`;
    $('read-hist').innerHTML = runCount < 3
      ? 'Run a few more pairs and the shape appears.'
      : `<strong>${runCount}</strong> pairs so far, averaging
         <strong>${Math.round(reportedCm(runTotal / runCount))} cM</strong>. The 2,465 real sibling pairs in the
         Shared cM Project average 2,613 cM. Three quarters of the genome is what the model is aiming at: at any
         one spot two siblings match on their father’s side half the time and on their mother’s side half the
         time, so one side or the other matches three times in four.`;
  }

  function renderC() {
    const n = tree.total;
    $('dots').innerHTML = Array.from({ length: n }, (_, i) => {
      const share = tree.share(i);
      return `<span class="dot${share > 0 ? '' : ' off'}" style="--s:${Math.min(1, share * n).toFixed(3)}"
                    title="${share > 0 ? `${(share * 100).toFixed(2)}% of the genome in this run` : 'nothing'}"></span>`;
    }).join('');
    $('back-out').textContent = back;
    const dp = n > 500 ? 2 : 1;
    // The tree is true of everybody; the run is not. Everything the simulation decided is voiced as the
    // run's, and only the two sentences that hold for any reader are in the second person.
    $('read-c').innerHTML = `${back} generations back you have <strong>${n.toLocaleString()}</strong> ancestors.
      This run gave <strong>${tree.present.toLocaleString()}</strong> of them a piece of the genome and
      <strong>${tree.silent.toLocaleString()}</strong> of them none at all
      (${Math.round((tree.silent / n) * 100)}%). An even split would be
      ${(100 / n).toFixed(dp)}% each; the largest share here is
      <strong>${(tree.biggest * 100).toFixed(dp)}%</strong>. ${back < 6
        ? 'This close in there are still too few of them to lose one.'
        : 'Every one of them is your ancestor. Only some of them are your genetic ancestors.'}`;
  }

  function renderRel() {
    // Every row is simulated on the spot. Forty runs is enough to make the point and quick enough not to be felt.
    const over = (f, n = 40) => {
      let total = 0, zero = 0;
      for (let i = 0; i < n; i++) { const cm = f(); total += cm; if (!cm) zero++; }
      return { avg: total / n, zero: zero / n };
    };
    const rows = [
      ['Full siblings', () => siblings(rand).totalCm, '2,613'],
      ['First cousins', () => cousins(1, 0, rand).totalCm, '866'],
      ['Second cousins', () => cousins(2, 0, rand).totalCm, '229'],
      ['Third cousins', () => cousins(3, 0, rand).totalCm, '73'],
      ['Fourth cousins', () => cousins(4, 0, rand).totalCm, '35'],
    ].map(([name, f, reported]) => {
      const { avg, zero } = over(f);
      return `<tr><th>${name}</th><td>${Math.round(reportedCm(avg)).toLocaleString()} cM</td>
        <td>${reported} cM</td><td>${zero === 0 ? 'none' : `${Math.round(zero * 100)}%`}</td></tr>`;
    }).join('');
    $('rel').innerHTML = `<thead><tr><th>Relationship</th><th>Simulated</th><th>Reported</th>
      <th>Matched nothing</th></tr></thead><tbody>${rows}</tbody>`;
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

  renderA();
  renderB();
  renderC();
  renderRel();

  return () => { if (pending) cancelAnimationFrame(pending); };
}
