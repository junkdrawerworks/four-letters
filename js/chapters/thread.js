// Chapter 1 — The thread.
// One zoom, from a person down to a single pair of letters, with the units changing as you go. The last stop
// is the molecule itself: spin it, unzip it, see which letter sits opposite which and what holds them together.

import { BASES, BONDS, FULL_NAME, PAIR, PURINE, palette, sequenceFrom, metres } from '../dna.js';
import { cite } from '../sources.js';
import { term } from '../terms.js';

// Each stop: how wide the thing is, what it's called, and what you're told when you get there.
const STOPS = [
  {
    // The two figures are Bianconi et al. 2013's 3.72 × 10¹³ cells and the NHGRI's six feet of DNA per
    // cell; the distance to the Sun is the astronomical unit, 1.496 × 10¹¹ m by definition. 3.72e13 cells
    // × 1.83 m is 6.8 × 10¹³ m, which is 455 times the astronomical unit, so "roughly 500" is the round
    // number that arithmetic supports and the sentence claims nothing finer.
    id: 'you', size: 1.7, name: 'You',
    line: `About 37 trillion cells, and nearly every one keeps its own complete copy of the instructions.
           Laid end to end, the DNA in one body would run roughly 500 times the distance to the Sun.`,
  },
  {
    id: 'cell', size: 5e-5, name: 'A cheek cell',
    line: `The cell you give away every time you lick a stamp, drink from a glass or rub the inside of your
           cheek with a swab. About 50 micrometres across: twenty of them side by side would span a
           millimetre.`,
  },
  {
    // "A mile of thread in a tennis ball" was wrong by more than tenfold and had nothing behind it. Blow a
    // six-micrometre nucleus up to a tennis ball (6.7 cm across, so 11,000 times) and two metres becomes
    // 22 km, which is fourteen miles. What the two figures here do support is the ratio between them:
    // 2 m ÷ 6 μm is 330,000, and that needs no third number.
    id: 'nucleus', size: 6e-6, name: 'The nucleus',
    line: `The office at the centre of the cell, about six micrometres across, with about two metres of DNA
           folded inside it: a thread three hundred thousand times longer than the room it is folded into,
           and it has to come out again to be read.`,
  },
  {
    id: 'chromosome', size: 1.4e-6, name: 'A chromosome',
    line: `Forty-six of them, in 23 pairs: one of each pair from each parent. The longest, chromosome 1, runs
           to 248 million letters; the whole set comes to just over three billion. The X shape is a chromosome
           caught in the middle of cell division, already copied, the two copies pinned together.`,
  },
  {
    id: 'chromatin', size: 3e-8, name: 'The tangle',
    line: `Thread wound on spools, the spools packed together. The neat 30-nanometre coil in the textbooks is
           what the fibre does in a test tube; inside a living nucleus it looks more like an irregular tangle.`,
  },
  {
    id: 'nucleosome', size: 1.1e-8, name: 'A spool',
    line: `147 letters of DNA wound not quite twice around eight proteins called histones. Wind it tighter and
           the genes there go quiet; let it out and they can be read. That is most of what "epigenetics" means.`,
  },
  {
    id: 'helix', size: 2e-9, name: 'The helix',
    line: `Two nanometres across. The two strands run in opposite directions, like a motorway, and twist around
           each other once every ten and a half letters.`,
  },
  {
    id: 'pair', size: 1.08e-9, name: 'One pair',
    line: `A always sits opposite T, C always opposite G: a big two-ring base against a small one-ring base, so
           the ladder keeps its width. A–T is held by two hydrogen bonds, C–G by three.`,
  },
];

const HELIX = STOPS.findIndex(s => s.id === 'helix');

// The first line of the chapter promises every stop is drawn at the size it really is, and that binds the
// drawings as tightly as the numbers: where a scene shows something another stop names, the two have to be
// in the ratio those two sizes give. These are worked out from the sizes above rather than typed in, so a
// drawing cannot drift away from the figure printed under it. test/thread-scale.test.mjs drives the scenes
// and measures what they draw.
const sizeOf = id => STOPS.find(s => s.id === id).size;

// The slider glides, and between two stops the drawing is on its way from one scale to the next, so the
// size counts its way there with it: a geometric step, because a zoom is. It used to snap to the nearer
// stop, which meant that halfway between the chromosome and the tangle the card said thirty nanometres
// over a half-faded chromosome — the one chapter whose premise is true scale naming a size nothing on
// screen had. At a stop it is exactly that stop's size; the name under it still holds the nearer stop's,
// because the thing being drawn is still that thing.
const sizeAt = t => {
  const lo = Math.max(0, Math.min(STOPS.length - 1, Math.floor(t)));
  const hi = Math.min(lo + 1, STOPS.length - 1), f = t - lo;
  if (!f || hi === lo) return STOPS[lo].size;
  return STOPS[lo].size * (STOPS[hi].size / STOPS[lo].size) ** f;
};

// How much of the outgoing drawing is left, f of the way towards the next stop. A fourth power, where it
// used to be the straight line 1 - f: a fifth of it is left a third of the way across and a sixteenth at
// the halfway point, so the two drawings are never both legible at once and the size above the card
// always names the one there is to read.
const fadeOut = f => (1 - f) ** 4;

// The last stop's frame, in the units the scenes are drawn in. See SCALE.backboneX below.
const BACKBONE_X = 44;
const SUGAR_X = BACKBONE_X * sizeOf('pair') / sizeOf('helix');

const SCALE = {
  // The cheek-cell outline in the cell scene measures 80.5 units across the frame's hundred, so a nucleus
  // of six micrometres in a cell of fifty comes to a radius of 4.8 — it was drawn at 13, a third of the
  // cell's width, where the next stop down says a little under an eighth.
  cellWidth: 80.5,
  nucleusRadius: (80.5 / 2) * sizeOf('nucleus') / sizeOf('cell'),
  // The tangle's frame holds the thirty nanometres the stop names, so an eleven-nanometre spool is 36.7
  // units across and not quite three of them cross it. The drawing used to string twenty-three, each a
  // little over three nanometres, which made the spool at the next stop down three times bigger than the
  // zoom allows.
  spoolRadius: (100 / 2) * sizeOf('nucleosome') / sizeOf('chromatin'),
  // The DNA running between the spools is the helix itself, two nanometres across.
  strandWidth: 100 * sizeOf('helix') / sizeOf('chromatin'),
  // The last stop prints 1.1 nm, which is a pair measured from the sugar on one side to the sugar on the
  // other — and the drawing also carries the two backbones the pair hangs between, which really stand
  // about twice that apart: the two nanometres the stop above it calls the helix. So the backbones sit 44
  // units out from the middle, which puts a nanometre at 44 units and the sugars at a little over half of
  // that. The widest thing in the picture used to be the pair itself, drawn to sugars at 34 units — wider
  // than the number printed underneath measures. pairBases shrinks that layout onto the real sugars.
  backboneX: BACKBONE_X,
  sugarX: SUGAR_X,
  pairBases: SUGAR_X / 34,
};

export function mount(root) {
  root.innerHTML = `
    <h2>The thread</h2>
    <p class="intro">Eight stops between a whole person and one pair of letters, each drawn at the size it
      really is. It opens on the helix, two ${term('nanometre', 'nanometres')} across; zoom out to get
      back to the person.</p>

    <div class="thread-grid">
      <div class="card figure">
        <canvas id="thread-canvas" aria-label="A drawing of the current scale, from a person down to one pair of DNA letters"></canvas>
        <div class="readout">
          <span class="scale" id="thread-scale"></span>
          <span class="name" id="thread-name"></span>
        </div>
      </div>

      <div class="controls">
        <label class="zoom">
          <span class="zoom-label">Zoom</span>
          <input type="range" id="thread-zoom" min="0" max="${STOPS.length - 1}" step="0.01" value="${HELIX}"
                 aria-label="Zoom, from a whole person to one pair of letters">
        </label>
        <div class="stops" id="thread-stops" role="group" aria-label="Jump to a scale"></div>

        <p class="line" id="thread-line"></p>
        <div class="src-slot" id="thread-src"></div>

        <!-- Which colour is which letter. At the helix the four bases are drawn in colour and nothing
             else, and the chapter's own line says A sits opposite T and C opposite G — with no key there
             was no way to check either claim against the picture. .legend and .key are chapter 2's. -->
        <p class="legend" id="thread-key" hidden>
          ${BASES.map(b => `<span><b class="key b-${b}"></b>${b} ${FULL_NAME[b]}</span>`).join('')}
        </p>

        <div class="helix-only" id="thread-helix-controls" hidden>
          <button class="btn" id="thread-unzip" aria-pressed="false">Unzip it</button>
          <button class="btn" id="thread-labels" aria-pressed="false">Show the measurements</button>
          <p class="hint">Drag the drawing to turn it.</p>
        </div>

        <!-- The last stop's own control. Its line says A–T is held by two hydrogen bonds and C–G by
             three, and the drawing only ever showed the A–T and its two, so the three was the one claim
             in the chapter a reader had to take on trust. The two-ring base stays on the left in both,
             which is how you can see the ladder keep its width. .pair-only is chapter 1's. -->
        <div class="pair-only" id="thread-pair-controls" hidden>
          <button class="btn" id="thread-swap">Show the C–G pair</button>
        </div>
      </div>
    </div>
  `;

  const canvas = root.querySelector('#thread-canvas');
  const ctx = canvas.getContext('2d');
  const zoom = root.querySelector('#thread-zoom');
  const stopsEl = root.querySelector('#thread-stops');
  const scaleEl = root.querySelector('#thread-scale');
  const nameEl = root.querySelector('#thread-name');
  const lineEl = root.querySelector('#thread-line');
  const srcEl = root.querySelector('#thread-src');
  const helixControls = root.querySelector('#thread-helix-controls');
  const keyEl = root.querySelector('#thread-key');
  const unzipBtn = root.querySelector('#thread-unzip');
  const labelsBtn = root.querySelector('#thread-labels');
  const pairControls = root.querySelector('#thread-pair-controls');
  const swapBtn = root.querySelector('#thread-swap');

  stopsEl.innerHTML = STOPS.map((s, i) =>
    `<button class="stop" data-i="${i}" type="button">${s.name}</button>`).join('');

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const seq = sequenceFrom('four-letters', 40);

  const view = {
    t: HELIX,          // where the zoom is, as a fraction between stops
    rot: 0.6,          // how far the molecule has turned
    spin: still.matches ? 0 : 0.004,
    unzip: 0,          // 0 closed, 1 fully apart
    wantUnzip: false,
    labels: false,
    dragging: false,
    pair: 'AT',        // which pair the last stop draws: 'AT' or 'CG'
  };

  let raf = 0, last = 0;

  function sizeCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const ro = new ResizeObserver(() => { sizeCanvas(); draw(); });
  ro.observe(canvas);

  function updateText() {
    const i = Math.round(view.t);
    const stop = STOPS[i];
    scaleEl.textContent = metres(sizeAt(view.t));
    nameEl.textContent = stop.name;
    lineEl.textContent = stop.line.replace(/\s+/g, ' ').trim();
    srcEl.innerHTML = SRC_FOR[stop.id] ?? '';
    // Without this the control is read out as the bare number it holds — "6" — so the eight scale names and
    // the sizes the chapter is about were in the caption and nowhere in the instrument that sets them.
    zoom.setAttribute('aria-valuetext', `${stop.name}, ${metres(sizeAt(view.t))}`);
    for (const b of stopsEl.querySelectorAll('.stop')) {
      b.setAttribute('aria-current', String(Number(b.dataset.i) === i));
    }
    // The window is closed at both ends. Below it there is no molecule to unzip or measure; above it the
    // pair scene ignores the view these controls change, so both buttons were there and inert while the
    // hint went on saying the drawing could be turned.
    helixControls.hidden = !(view.t > HELIX - 0.5 && view.t < HELIX + 0.5);
    // And the swap belongs to the one stop that draws a pair of letters on its own.
    pairControls.hidden = !(view.t > HELIX + 0.5);
    // The key belongs to the two stops where the drawing is bases. Above them the four colours are the
    // nucleus's territories and the tangle's spools, which are not letters and must not be read as them.
    keyEl.hidden = !(view.t > HELIX - 0.5);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(now - last, 50) || 16;
    last = now;
    if (!view.dragging && view.spin) view.rot += view.spin * dt / 16;
    const want = view.wantUnzip ? 1 : 0;
    if (view.unzip !== want) {
      const step = dt / 700;
      view.unzip = want > view.unzip ? Math.min(want, view.unzip + step) : Math.max(want, view.unzip - step);
    }
    draw();
  }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const c = palette(canvas);
    ctx.clearRect(0, 0, w, h);

    // The scene you are at, and the one you are heading towards, cross-faded and scaled so it reads as a zoom.
    const lo = Math.floor(view.t), hi = Math.min(lo + 1, STOPS.length - 1), f = view.t - lo;
    if (f < 1) drawScene(lo, fadeOut(f), 1 + f * 1.6, c, w, h);
    if (f > 0 && hi !== lo) drawScene(hi, f, 0.35 + f * 0.65, c, w, h);
  }

  function drawScene(i, alpha, scale, c, w, h) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    SCENES[STOPS[i].id](ctx, c, Math.min(w, h), view, seq);
    ctx.restore();
  }

  // Dragging turns the molecule (and the spools and the chromosome, which are drawn with the same angle).
  let pointer = null;
  const onDown = e => {
    pointer = e.clientX;
    view.dragging = true;
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = e => {
    if (!view.dragging || pointer === null) return;
    view.rot += (e.clientX - pointer) * 0.012;
    pointer = e.clientX;
    draw();
  };
  const onUp = () => { view.dragging = false; pointer = null; };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  zoom.addEventListener('input', () => { view.t = Number(zoom.value); updateText(); draw(); });
  stopsEl.addEventListener('click', e => {
    const b = e.target.closest('.stop');
    if (!b) return;
    view.t = Number(b.dataset.i);
    zoom.value = String(view.t);
    updateText();
    draw();
  });

  unzipBtn.addEventListener('click', () => {
    view.wantUnzip = !view.wantUnzip;
    unzipBtn.setAttribute('aria-pressed', String(view.wantUnzip));
    unzipBtn.textContent = view.wantUnzip ? 'Let it close' : 'Unzip it';
    if (still.matches) view.unzip = view.wantUnzip ? 1 : 0;
    draw();
  });

  // The button says what pressing it will do, and once pressed it says how to get back — the same way
  // Unzip it does, so a reader who cannot see the drawing is still told which pair is on it.
  swapBtn.addEventListener('click', () => {
    view.pair = view.pair === 'AT' ? 'CG' : 'AT';
    swapBtn.textContent = view.pair === 'AT' ? 'Show the C–G pair' : 'Show the A–T pair';
    draw();
  });

  labelsBtn.addEventListener('click', () => {
    view.labels = !view.labels;
    labelsBtn.setAttribute('aria-pressed', String(view.labels));
    draw();
  });

  // The setting can be turned on while the chapter is open, and the molecule spins until it is told. The
  // unzip is snapped to wherever it was heading, the way the button does it when the setting is already on.
  const onStill = () => {
    view.spin = still.matches ? 0 : 0.004;
    if (still.matches) view.unzip = view.wantUnzip ? 1 : 0;
    draw();
  };
  still.addEventListener('change', onStill);

  sizeCanvas();
  updateText();
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    still.removeEventListener('change', onStill);
  };
}

// The sources that belong to each stop, rendered under its line.
const SRC_FOR = {
  // The first two stops used to cite the NHGRI's DNA fact sheet, which carries neither the cell count nor
  // the two metres nor the size of a nucleus: it gives the genome's three billion bases and its twenty
  // thousand genes, and nothing else these lines say. Each figure now carries the thing it came from.
  you: cite('bianconi-2013', 'nhgri-chromosomes'),
  cell: cite('jaiswal-2023'),
  nucleus: cite('bionumbers-nucleus', 'nhgri-chromosomes'),
  chromosome: cite('t2t-2022'),
  chromatin: cite('ou-2017'),
  nucleosome: cite('luger-1997', 'richmond-davey-2003'),
  // The last two stops cited the 1953 paper for numbers it does not carry. It gives the two nanometres and
  // the strands running opposite ways, and the pairing itself, so it stays on both; but it says ten letters
  // to a turn, not ten and a half, and two hydrogen bonds to every pair, not three to C–G. Both figures on
  // the page are right — they are later measurements — so the words are unchanged and the credit is not.
  helix: cite('watson-crick-1953', 'franklin-gosling-1953', 'wang-1979', 'rhodes-klug-1980'),
  pair: cite('watson-crick-1953', 'pauling-corey-1956'),
};

/* The scenes ------------------------------------------------------------------------------------------- */

const SCENES = {
  you(ctx, c, s) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    // A person, drawn in a few filled shapes rather than sticks.
    ctx.fillStyle = c.ink;
    ctx.beginPath();
    ctx.arc(0, -27, 7.5, 0, Math.PI * 2);                       // head
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9, -17);                                        // shoulders and torso
    ctx.bezierCurveTo(-11, -14, -12, -2, -10, 6);
    ctx.lineTo(10, 6);
    ctx.bezierCurveTo(12, -2, 11, -14, 9, -17);
    ctx.bezierCurveTo(5, -19.5, -5, -19.5, -9, -17);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();                                            // arms
    ctx.moveTo(-9.5, -15); ctx.lineTo(-14.5, 2); ctx.lineTo(-11.5, 3); ctx.lineTo(-7, -13);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9.5, -15); ctx.lineTo(14.5, 2); ctx.lineTo(11.5, 3); ctx.lineTo(7, -13);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();                                            // legs
    ctx.moveTo(-10, 6); ctx.lineTo(-8.5, 30); ctx.lineTo(-3.5, 30); ctx.lineTo(-1.2, 6);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, 6); ctx.lineTo(8.5, 30); ctx.lineTo(3.5, 30); ctx.lineTo(1.2, 6);
    ctx.closePath(); ctx.fill();

    // Where the next stop comes from: a swab's worth of cheek, out to one side so the face stays clear.
    ctx.strokeStyle = c.C;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(26, -30, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16.5, -29.2);
    ctx.lineTo(6.5, -27.6);
    ctx.stroke();
    ctx.fillStyle = withAlpha(c.C, .18);
    ctx.beginPath();
    ctx.arc(26, -30, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  cell(ctx, c, s) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    // A rounded, slightly irregular cell.
    ctx.beginPath();
    ctx.moveTo(-40, -6);
    ctx.bezierCurveTo(-42, -30, -16, -40, 4, -36);
    ctx.bezierCurveTo(30, -31, 43, -12, 40, 8);
    ctx.bezierCurveTo(37, 30, 12, 40, -8, 36);
    ctx.bezierCurveTo(-30, 32, -38, 14, -40, -6);
    ctx.closePath();
    ctx.fillStyle = withAlpha(c.C, .12);
    ctx.fill();
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Bits and pieces, so it doesn't read as an egg. They are a micrometre or so of mitochondria and
    // vesicles, which at this scale is smaller than the nucleus — the way round a cell really is.
    ctx.fillStyle = withAlpha(c.ink3, .5);
    for (const [x, y, r] of [[-24, 12, 1.2], [20, -20, 1], [26, 16, .8], [-14, -24, .9], [8, 24, 1.1]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // The nucleus, at the six micrometres the next stop down gives it.
    ctx.beginPath();
    ctx.arc(0, -2, SCALE.nucleusRadius, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(c.ink, .18);
    ctx.fill();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  },

  nucleus(ctx, c, s, view) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(c.ink, .06);
    ctx.fill();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Chromosome territories: loose tangles, each in one of the four colours, drawn the same way every visit.
    const colours = [c.A, c.C, c.G, c.T];
    for (let k = 0; k < 8; k++) {
      ctx.beginPath();
      const a0 = k * 0.785 + view.rot * 0.1;
      const cx = Math.cos(a0) * 17, cy = Math.sin(a0 * 1.3) * 16;
      ctx.moveTo(cx, cy);
      for (let j = 1; j <= 26; j++) {
        const a = a0 + j * 0.9, r = 4 + (j % 7) * 1.5;
        ctx.lineTo(cx + Math.cos(a) * r + j * 0.1, cy + Math.sin(a * 1.1) * r);
      }
      ctx.strokeStyle = withAlpha(colours[k % 4], .55);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  },

  chromosome(ctx, c, s, view) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    ctx.rotate(Math.sin(view.rot * 0.2) * 0.08);
    const arm = (sx, sy) => {
      ctx.beginPath();
      ctx.moveTo(sx * 3, sy * 4);
      ctx.bezierCurveTo(sx * 9, sy * 16, sx * 10, sy * 26, sx * 7, sy * 34);
      ctx.lineTo(sx * 1.5, sy * 34);
      ctx.bezierCurveTo(sx * 3.5, sy * 26, sx * 3.5, sy * 15, sx * 0.5, sy * 5);
      ctx.closePath();
      ctx.fillStyle = withAlpha(c.C, .9);
      ctx.fill();
    };
    arm(-1, -1); arm(1, -1); arm(-1, 1); arm(1, 1);
    // Bands, the stripes a stain leaves.
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = withAlpha(c.ink, .28);
    for (const [y, hgt] of [[-30, 4], [-22, 3], [-14, 5], [12, 3], [19, 5], [28, 3]]) {
      ctx.fillRect(-11, y, 22, hgt);
    }
    ctx.restore();
    // The waist.
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = c.paper;
    ctx.fill();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  },

  chromatin(ctx, c, s, view) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    // The crowd rocks rather than spins, the way the spool at the next stop down does, so that dragging
    // the drawing still turns it.
    ctx.rotate(Math.sin(view.rot * .15) * .09);
    // A crowd of spools, each one the eleven nanometres the next stop down gives it, so a little over
    // two and a half cross the thirty-nanometre frame and a square of it holds about seven side by side
    // and front to back. Three strung in a line were the right size but the wrong picture: on a phone
    // the two outer ones ran off the edges of the card and the card was empty above and below them,
    // where the words under the drawing say the spools are packed together and that inside a living
    // nucleus it looks like an irregular tangle. The fibre runs out of the frame at both ends, because
    // this is a window on it, and the strand between the spools is the helix's two nanometres.
    const rx = SCALE.spoolRadius, ry = rx * 0.78;
    const spools = [[-19, -31], [19, -31], [7, -3], [-31, -3], [-7, 24], [31, 24]];
    ctx.strokeStyle = withAlpha(c.ink2, .85);
    ctx.lineWidth = SCALE.strandWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-62, -56);
    for (const [x, y] of spools) ctx.lineTo(x, y);
    ctx.lineTo(64, 52);
    ctx.stroke();
    for (const [j, [x, y]] of spools.entries()) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, Math.sin(j * 1.6) * .5, 0, Math.PI * 2);
      // Over the card first, so the strand runs behind the spool instead of showing through it: the
      // colour that lands is the same translucent one, and the DNA is wound round the spool, not past it.
      ctx.fillStyle = c.card;
      ctx.fill();
      ctx.fillStyle = withAlpha([c.A, c.C, c.G, c.T][j % 4], .85);
      ctx.fill();
    }
    ctx.restore();
  },

  nucleosome(ctx, c, s, view) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    ctx.rotate(Math.sin(view.rot * .15) * .12);
    // The spool itself.
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(c.ink3, .35);
    ctx.fill();
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // 1.65 turns of DNA around it, drawn as a ribbon that passes behind and in front.
    const turn = (from, to, colour, width) => {
      ctx.beginPath();
      for (let a = from; a <= to; a += .06) {
        const r = 26 + Math.sin(a * 2) * 1.5;
        const x = Math.cos(a) * r, y = Math.sin(a) * r * .78 + (a - from) * 1.1 - 6;
        a === from ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();
    };
    turn(-0.4, Math.PI * 1.1, withAlpha(c.C, .45), 5.5);
    turn(Math.PI * 1.1, Math.PI * 2.6, c.C, 5.5);
    ctx.restore();
  },

  helix: drawHelix,

  pair(ctx, c, s, view) {
    const u = s / 100;
    ctx.save();
    ctx.scale(u, u);
    ctx.lineWidth = 2;
    // Which of the two pairs is on screen. The purine — the big two-ring base — is on the left in both,
    // so swapping shows the ladder keeping its width, and shows the third hydrogen bond the line under
    // the drawing promises and the drawing used never to have.
    const small = view?.pair === 'CG' ? 'C' : 'T';   // the one-ring base, on the right
    const big = PAIR[small];                         // its two-ring partner, on the left
    // Backbone stubs, one each side, running opposite ways, each ending at the sugar the base hangs off.
    // The two backbones stand the helix's 2 nm apart and the sugars the 1.1 nm printed under the drawing.
    const back = SCALE.backboneX, sugar = SCALE.sugarX, k = SCALE.pairBases;
    ctx.strokeStyle = c.ink3;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * back, -26);
      ctx.lineTo(sx * back, 26);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx * back, 0);
      ctx.lineTo(sx * sugar, 0);
      ctx.stroke();
    }
    // A purine (two rings) on the left, a pyrimidine (one ring) on the right — the same drawing as before,
    // k times the size, so that all of it fits between the two sugars.
    ring(ctx, -22 * k, 0, 11 * k, 6, withAlpha(c[big], .9), c.ink, 1.2 * k);
    ring(ctx, -33 * k, 0, 8 * k, 5, withAlpha(c[big], .9), c.ink, 1.2 * k);
    ring(ctx, 24 * k, 0, 11 * k, 6, withAlpha(c[small], .9), c.ink, 1.2 * k);
    // The hydrogen bonds between them: two for A–T, three for C–G, the same distance apart in both, so
    // the third one is plainly a third and not the same picture drawn closer together.
    const bonds = BONDS[small];
    ctx.strokeStyle = c.ink2;
    ctx.setLineDash([3 * k, 3 * k]);
    ctx.lineWidth = 1.6 * k;
    for (let b = 0; b < bonds; b++) {
      const dy = (b - (bonds - 1) / 2) * 8 * k;
      ctx.beginPath();
      ctx.moveTo(-11 * k, dy);
      ctx.lineTo(13 * k, dy);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = c.ink;
    ctx.font = `600 ${(11 * k).toFixed(2)}px 'Plex Mono', ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(big, -27 * k, -18 * k);
    ctx.fillText(small, 24 * k, -18 * k);
    ctx.restore();
  },
};

function ring(ctx, cx, cy, r, sides, fill, stroke, width = 1.2) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

// The molecule. Drawn to scale: two nanometres across, one turn every 10.5 pairs, 0.34 nm from one pair to
// the next. Three dimensions, sorted back to front, so the strand in front crosses over the one behind it.
function drawHelix(ctx, c, s, view, seq) {
  const N = 17;                        // pairs on screen
  const RISE_NM = 0.34, WIDTH_NM = 2;
  const px = (s * 0.76) / (N * RISE_NM);   // pixels per nanometre, so the whole thing fits the frame
  const rise = RISE_NM * px;
  const radius = (WIDTH_NM / 2) * px;
  const twist = (2 * Math.PI) / 10.5;
  const strandGap = 2.42;              // radians between the backbones: why one groove is wider than the other
  const cam = radius * 9;
  // The words on the drawing are read off a screen, so their type is sized in screen pixels. Sized by
  // pixels-per-nanometre instead, as they were, they came out around 50px on a phone, clipped by the edge
  // of the card, and every offset went with them: the 2 nm bar landed below the bottom of the canvas.
  const fs = Math.max(10, Math.min(14, s / 28));

  const project = (x, y, z) => {
    const k = cam / (cam + z);
    return [x * k, y * k, k];
  };

  const rows = [];
  for (let i = 0; i < N; i++) {
    const open = Math.max(0, Math.min(1, view.unzip * (N + 6) - i));   // the fork runs down from the top
    const y = (i - (N - 1) / 2) * rise;
    const a1 = i * twist + view.rot - open * 0.45;
    const a2 = a1 + strandGap + open * 0.9;
    const r = radius * (1 + open * 1.3);
    const base = seq[i % seq.length];
    rows.push({
      i, y, base, open,
      p1: project(Math.cos(a1) * r, y, Math.sin(a1) * r),
      p2: project(Math.cos(a2) * r, y, Math.sin(a2) * r),
      z: (Math.sin(a1) + Math.sin(a2)) / 2,
    });
  }

  const depth = k => Math.max(.28, Math.min(1, (k - .72) * 2.6));
  const bone = (from, to, width, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.ink2;
    ctx.beginPath();
    ctx.moveTo(from[0], from[1]);
    ctx.lineTo(to[0], to[1]);
    ctx.stroke();
  };

  // Back half of each backbone, then the rungs, then the front half: the crossings come out right.
  const half = (wantFront) => {
    for (const key of ['p1', 'p2']) {
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1][key], b = rows[i][key];
        const k = (a[2] + b[2]) / 2;
        const front = k > 1;
        if (front !== wantFront) continue;
        bone(a, b, (0.8 + 1.5 * (k - .7)) * px * 0.17, depth(k));
      }
    }
    ctx.globalAlpha = 1;
  };

  half(false);

  for (const row of [...rows].sort((a, b) => a.z - b.z)) {
    if (row.open > .98) continue;
    const [x1, y1, k1] = row.p1, [x2, y2, k2] = row.p2;
    const k = (k1 + k2) / 2;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    ctx.globalAlpha = (1 - row.open) * depth(k);
    ctx.lineWidth = Math.max(1.5, 0.2 * px * k);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = c[row.base];
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(mx, my); ctx.stroke();
    ctx.strokeStyle = c[PAIR[row.base]];
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(x2, y2); ctx.stroke();

    // The hydrogen bonds in the middle: two for A–T, three for C–G.
    if (view.labels) {
      const n = BONDS[row.base];
      const dx = (x2 - x1), dy = (y2 - y1), len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;              // along the rung
      const nx = -uy, ny = ux;                         // across it
      ctx.strokeStyle = c.paper;
      ctx.lineWidth = Math.max(1, 0.05 * px);
      for (let b = 0; b < n; b++) {
        const o = (b - (n - 1) / 2) * 0.1 * px * k;
        ctx.beginPath();
        ctx.moveTo(mx - ux * 0.16 * px + nx * o, my - uy * 0.16 * px + ny * o);
        ctx.lineTo(mx + ux * 0.16 * px + nx * o, my + uy * 0.16 * px + ny * o);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  half(true);

  // Which way each strand runs. They run opposite ways, which is why one end of a gene is the start.
  if (view.labels) {
    ctx.save();
    ctx.font = `600 ${fs}px 'Plex Mono', ui-monospace, monospace`;
    ctx.fillStyle = c.ink3;
    ctx.textAlign = 'center';
    const top = rows[0], bottom = rows[rows.length - 1];
    ctx.fillText("5'", top.p1[0], top.p1[1] - fs * 0.9);
    ctx.fillText("3'", bottom.p1[0], bottom.p1[1] + fs * 1.5);
    ctx.fillText("3'", top.p2[0], top.p2[1] - fs * 0.9);
    ctx.fillText("5'", bottom.p2[0], bottom.p2[1] + fs * 1.5);
    ctx.restore();
  }

  if (view.labels) drawHelixLabels(ctx, c, fs, radius, rise, s);
}

// The three measurements the chapter is about, all of them inside the frame: two nanometres across, one
// turn every 10.5 letters, and the 0.34 nm from one rung to the next that the whole drawing is built on
// and that nothing used to show.
function drawHelixLabels(ctx, c, fs, radius, rise, s) {
  ctx.save();
  ctx.font = `600 ${fs}px 'Plex Sans', system-ui, sans-serif`;
  ctx.fillStyle = c.ink2;
  ctx.lineCap = 'butt';
  const tick = fs * 0.36;        // half an end tick
  const gap = fs * 0.7;          // between a bar and its words
  const half = s / 2;            // the narrower half of the frame: s is the smaller of its two sides

  // A bar is drawn twice: once broad in the colour of the card, so it is not lost in the backbone it
  // crosses, then once in ink. The hydrogen bonds between the rungs are drawn the same way.
  const bar = lines => {
    const trace = () => {
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of lines) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    };
    trace();
    ctx.strokeStyle = withAlpha(c.card, .85);
    ctx.lineWidth = Math.max(3.5, fs / 2.6);
    ctx.stroke();
    trace();
    ctx.strokeStyle = withAlpha(c.ink2, .85);
    ctx.lineWidth = Math.max(1, fs / 11);
    ctx.stroke();
  };

  // How far out the two upright bars can stand and still leave their words room on the canvas.
  const widest = Math.max(ctx.measureText('10.5 letters').width, ctx.measureText('0.34 nm').width);
  const x = Math.max(radius * 1.25, Math.min(radius * 1.7, half - 2 - gap - widest));

  // Across: 2 nm. Drawn between the rungs, because below them is past the bottom of the canvas.
  const y = rise * 7.5, end = fs * 0.5;
  bar([[-radius, y, radius, y], [-radius, y - end, -radius, y + end], [radius, y - end, radius, y + end]]);
  ctx.textAlign = 'center';
  word(ctx, c, '2 nm across', 0, y - fs * 1.2, fs);   // above the bar: below it are the 3' marks

  // Along: one full turn, every 10.5 letters.
  const t = rise * 5.25;
  bar([[x, -t, x, t], [x - tick, -t, x + tick, -t], [x - tick, t, x + tick, t]]);
  ctx.textAlign = 'left';
  word(ctx, c, 'one turn', x + gap, -fs * 0.3, fs);
  word(ctx, c, '10.5 letters', x + gap, fs * 0.95, fs);

  // And one step down the ladder: the rise between two neighbouring rungs.
  const r = rise / 2;
  bar([[-x, -r, -x, r], [-x - tick, -r, -x + tick, -r], [-x - tick, r, -x + tick, r]]);
  ctx.textAlign = 'right';
  word(ctx, c, '0.34 nm', -x - gap, fs * 0.35, fs);
  ctx.restore();
}

// A word printed over the molecule needs its own ground to stand on: the rungs behind it are four strong
// colours. The hydrogen bonds are drawn the same way, in the colour of the card.
function word(ctx, c, text, x, y, fs) {
  const w = ctx.measureText(text).width, pad = fs * 0.3;
  const left = ctx.textAlign === 'right' ? x - w : ctx.textAlign === 'center' ? x - w / 2 : x;
  ctx.save();
  ctx.fillStyle = withAlpha(c.card, .85);
  ctx.fillRect(left - pad, y - fs * 0.85, w + pad * 2, fs * 1.15);
  ctx.restore();
  ctx.fillText(text, x, y);
}

function withAlpha(colour, alpha) {
  // The palette is hex or a colour name; this keeps the drawing code from caring which.
  const el = withAlpha.probe ||= document.createElement('canvas').getContext('2d');
  el.fillStyle = colour;
  const hex = el.fillStyle;
  if (hex.startsWith('#') && hex.length === 7) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${n >> 16 & 255} ${n >> 8 & 255} ${n & 255} / ${alpha})`;
  }
  return hex;
}

export const _test = { STOPS, SCALE, SCENES, sizeAt, fadeOut, BASES, FULL_NAME, PURINE };
