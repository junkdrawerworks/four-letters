// Chapter 1 opens by promising that every stop is drawn at the size it really is. Two of the drawings
// were not. The cheek cell carried a nucleus a third of its width where the next stop down says six
// micrometres in fifty, and the tangle strung twenty-three spools across a frame labelled thirty
// nanometres, which makes a spool a little over three where the next stop down says eleven. Nothing
// checked a drawing against the numbers printed under it, so this drives the scenes through a recording
// context and measures what they put on the canvas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { _test as thread } from '../js/chapters/thread.js';
import { BONDS, metres } from '../js/dna.js';

const { STOPS, SCENES, SCALE, PURINE, sizeAt, fadeOut } = thread;
const sizeOf = id => STOPS.find(s => s.id === id).size;

// withAlpha keeps a canvas to normalise colours; in node it only ever has to hand back what it was given.
globalThis.document ??= { createElement: () => ({ getContext: () => ({ fillStyle: '#888888' }) }) };

const COLOURS = {
  A: '#2e7d32', C: '#1565c0', G: '#c62828', T: '#ef6c00',
  ink: '#111111', ink2: '#555555', ink3: '#888888', paper: '#ffffff', card: '#ffffff', rule: '#dddddd',
};

// Enough of a 2D context to let a scene draw, remembering the shapes and where they went. The scenes are
// handed s = 100, so one canvas unit is one of the units the scenes are written in.
function recorder() {
  const paths = [];
  const arcs = [];
  const ellipses = [];
  const strokes = [];
  const words = [];
  let path = null;
  const state = { lineWidth: 1 };
  const bez = (p0, p1, p2, p3) => {
    const out = [];
    for (let i = 1; i <= 24; i++) {
      const t = i / 24, m = 1 - t;
      out.push([m ** 3 * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t ** 3 * p3[0],
                m ** 3 * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t ** 3 * p3[1]]);
    }
    return out;
  };
  const ctx = {
    save() {}, restore() {}, scale() {}, rotate() {}, translate() {}, clip() {}, setLineDash() {},
    closePath() {},
    beginPath() { path = { points: [], arcs: [], ellipses: [] }; paths.push(path); },
    moveTo(x, y) { path.points.push([x, y]); },
    lineTo(x, y) { path.points.push([x, y]); },
    bezierCurveTo(x1, y1, x2, y2, x, y) {
      const from = path.points.at(-1) ?? [0, 0];
      path.points.push(...bez(from, [x1, y1], [x2, y2], [x, y]));
    },
    arc(x, y, r) { const a = { x, y, r }; arcs.push(a); path.arcs.push(a); path.points.push([x - r, y - r], [x + r, y + r]); },
    ellipse(x, y, rx, ry) { const e = { x, y, rx, ry }; ellipses.push(e); path.ellipses.push(e); },
    fill() {}, fillRect() {}, measureText: () => ({ width: 10 }),
    fillText(text, x, y) { words.push({ text, x, y, fill: state.fillStyle }); },
    stroke() { strokes.push({ width: state.lineWidth, points: path?.points.slice() ?? [] }); },
  };
  for (const k of ['fillStyle', 'strokeStyle', 'font', 'lineCap', 'lineJoin', 'globalAlpha', 'globalCompositeOperation']) {
    Object.defineProperty(ctx, k, { get: () => state[k], set: v => { state[k] = v; } });
  }
  Object.defineProperty(ctx, 'lineWidth', { get: () => state.lineWidth, set: v => { state.lineWidth = v; } });
  return { ctx, paths, arcs, ellipses, strokes, words };
}

const run = (id, extra) => {
  const r = recorder();
  const view = { rot: 0.6, unzip: 0, labels: false, dragging: false, pair: 'AT', ...extra };
  SCENES[id](r.ctx, COLOURS, 100, view, 'ACGTACGTACGT'.repeat(4));
  return r;
};

const width = points => Math.max(...points.map(p => p[0])) - Math.min(...points.map(p => p[0]));

test('the cheek cell holds a nucleus the size the next stop down gives it', () => {
  const { paths, arcs } = run('cell');
  // The first path the scene draws is the cell's own outline.
  const cell = width(paths[0].points);
  assert.ok(Math.abs(cell - SCALE.cellWidth) < 1,
    `the cell outline measures ${cell.toFixed(1)} units, not the ${SCALE.cellWidth} the scale is worked out from`);
  const nucleus = Math.max(...arcs.map(a => a.r)) * 2;
  const want = sizeOf('nucleus') / sizeOf('cell');
  assert.ok(Math.abs(nucleus / cell - want) / want < 0.02,
    `the nucleus is ${(nucleus / cell * 100).toFixed(0)}% of the cell's width, where ${STOPS.find(s => s.id === 'nucleus').name}`
    + ` and ${STOPS.find(s => s.id === 'cell').name} make it ${(want * 100).toFixed(0)}%`);
  // And nothing else inside the cell may be drawn bigger than the nucleus.
  const specks = arcs.filter(a => a.r * 2 < nucleus).length;
  assert.equal(specks, arcs.length - 1, 'something in the cell is drawn as large as the nucleus');
});

test('the tangle packs its spools, each the size the next stop down gives it', () => {
  const { ellipses, strokes } = run('chromatin');
  // Six or seven: a thirty-nanometre frame is 2.7 spools across, so 2.7² of them fill it. Three strung
  // in a line were the right size but left the card empty above and below and ran off both sides.
  assert.ok(ellipses.length >= 6 && ellipses.length <= 7,
    `the tangle draws ${ellipses.length} spools, where six or seven fill the frame`);
  const spool = ellipses[0].rx * 2;
  assert.ok(ellipses.every(e => e.rx === ellipses[0].rx), 'the spools are not all one size');
  // The frame is the thirty nanometres the stop names, a hundred units across.
  const want = sizeOf('nucleosome') / sizeOf('chromatin');
  assert.ok(Math.abs(spool / 100 - want) / want < 0.02,
    `a spool is ${(spool / 100 * 100).toFixed(0)}% of the tangle's frame, where eleven nanometres in thirty`
    + ` make it ${(want * 100).toFixed(0)}%`);
  // Fewer than three spools fit across the frame at the real size, which is the point of the redraw.
  assert.ok(100 / spool < 3 && 100 / spool > 2, `${(100 / spool).toFixed(1)} spools fit across the frame`);
  // Packed in two directions, not strung in one: the crowd reaches nearly as far down the frame as it
  // does across it, and every spool is centred inside the frame rather than hanging off the edge.
  const spread = v => Math.max(...v) - Math.min(...v);
  const across = spread(ellipses.map(e => e.x)), down = spread(ellipses.map(e => e.y));
  assert.ok(down > across * 0.7,
    `the spools spread ${across.toFixed(0)} units across the frame and only ${down.toFixed(0)} down it`);
  assert.ok(ellipses.every(e => Math.abs(e.x) < 50 && Math.abs(e.y) < 50),
    'a spool is centred outside the thirty-nanometre frame');
  // The DNA running between them is the helix, two nanometres across.
  const strand = strokes.at(-1).width;
  const wantStrand = 100 * sizeOf('helix') / sizeOf('chromatin');
  assert.ok(Math.abs(strand - wantStrand) < 0.01,
    `the strand between the spools is ${strand.toFixed(1)} units wide, not the helix's ${wantStrand.toFixed(1)}`);
});

test('the last stop draws the pair as wide as the number printed under it', () => {
  const { strokes } = run('pair');
  // The two uprights are the backbones. The short stub that leaves each one at the middle of the picture
  // ends at a sugar, and sugar to sugar is what the 1.1 nm under the drawing measures.
  const two = strokes.filter(s => s.points.length === 2);
  const uprights = two.filter(s => s.points[0][0] === s.points[1][0]);
  const stubs = two.filter(s => s.points[0][1] === 0 && s.points[1][1] === 0
    && Math.sign(s.points[0][0]) === Math.sign(s.points[1][0]));
  assert.equal(uprights.length, 2, 'the pair scene should draw two backbones');
  assert.equal(stubs.length, 2, 'each backbone should carry one sugar stub');
  const backbone = width(uprights.flatMap(s => s.points));
  const sugars = width(stubs.map(s => s.points[1]));
  // The stop above calls the helix 2 nm; this one prints 1.1. The widest thing in the picture was the pair
  // itself, drawn a hundred and forty per cent of the width its own number gives it.
  const want = sizeOf('pair') / sizeOf('helix');
  assert.ok(Math.abs(sugars / backbone - want) / want < 0.02,
    `the pair is drawn ${(sugars / backbone * 100).toFixed(0)}% of the gap between the backbones, where`
    + ` ${metres(sizeOf('pair'))} in ${metres(sizeOf('helix'))} makes it ${(want * 100).toFixed(0)}%`);
  // And nothing in the picture reaches wider than the backbones, which is the 2 nm the helix stop names.
  const widest = Math.max(...strokes.flatMap(s => s.points.map(p => Math.abs(p[0])))) * 2;
  assert.ok(widest <= backbone + 1e-9,
    `something in the pair scene is drawn ${widest.toFixed(1)} units wide, past the backbones' ${backbone.toFixed(1)}`);
});

test('the last stop draws the C–G pair and its third bond as well as the A–T', () => {
  // The stop's line says A–T is held by two hydrogen bonds and C–G by three, and the drawing only ever
  // had the A–T, so the three was the one claim in the chapter a reader could not check on the picture.
  const bondsIn = ({ strokes }) => strokes.filter(s => s.points.length === 2
    && s.points[0][1] === s.points[1][1] && s.points[0][0] < 0 && s.points[1][0] > 0);
  const at = run('pair'), cg = run('pair', { pair: 'CG' });
  assert.equal(bondsIn(at).length, BONDS.T, 'the A–T pair should be held by two hydrogen bonds');
  assert.equal(bondsIn(cg).length, BONDS.C, 'the C–G pair should be held by three hydrogen bonds');
  // Same letters as the chapter's own pairings, and the two-ring base on the left in both, which is how
  // the drawing shows the ladder keeping its width whichever pair is in it.
  assert.deepEqual(at.words.map(w => w.text), ['A', 'T']);
  assert.deepEqual(cg.words.map(w => w.text), ['G', 'C']);
  for (const { words } of [at, cg]) {
    const [left, right] = words;
    assert.ok(PURINE[left.text] && !PURINE[right.text],
      `${left.text} is on the left and ${right.text} on the right, so the two-ring base is not the left one`);
    assert.ok(left.x < 0 && right.x > 0, 'the two letters are not one each side of the middle');
  }
  // The bonds are the same distance apart in both, so the third reads as a third rather than the same
  // two shuffled up, and all of them stay between the two bases.
  const rows = r => bondsIn(r).map(s => s.points[0][1]).sort((a, b) => a - b);
  const steps = v => v.slice(1).map((y, i) => (y - v[i]).toFixed(4));
  const spacing = new Set([...steps(rows(at)), ...steps(rows(cg))]);
  assert.equal(spacing.size, 1, `the bonds are ${[...spacing].join(' and ')} units apart in the two pairs`);
  assert.ok(rows(cg).every(y => Math.abs(y) < 11 * SCALE.pairBases), 'a hydrogen bond runs past the bases');
});

test('between two stops the size names where the zoom has got to', () => {
  // At a stop it is exactly that stop's size, or the readout would lie about the eight things the chapter
  // is made of.
  for (const [i, stop] of STOPS.entries()) assert.equal(sizeAt(i), stop.size, `the readout at ${stop.name}`);
  // Between them it counts geometrically, because a zoom does. Halfway from the chromosome to the tangle
  // the card used to say thirty nanometres over a half-faded chromosome forty-seven times wider.
  const half = sizeAt(3.5);
  assert.ok(Math.abs(half - Math.sqrt(sizeOf('chromosome') * sizeOf('chromatin'))) < 1e-12);
  assert.equal(metres(half), '205 nm');
  assert.notEqual(metres(half), metres(sizeOf('chromatin')));
  assert.notEqual(metres(half), metres(sizeOf('chromosome')));
  // And it only ever gets smaller as the slider goes down the scale.
  let last = Infinity;
  for (let t = 0; t <= STOPS.length - 1; t += 0.01) {
    const now = sizeAt(t);
    assert.ok(now < last, `the size goes back up at ${t.toFixed(2)}`);
    last = now;
  }
});

test('the drawing being left behind goes before the one arriving is legible', () => {
  assert.equal(fadeOut(0), 1);
  assert.equal(fadeOut(1), 0);
  // Faster than the straight line it replaced, at every point in between: the outgoing drawing is always
  // the fainter of the two once the incoming one is worth reading.
  for (let f = 0.01; f < 1; f += 0.01) assert.ok(fadeOut(f) < 1 - f, `the fade is no faster at ${f.toFixed(2)}`);
  assert.ok(fadeOut(0.33) < 0.25, 'a third of the way across the old drawing is still legible');
  assert.ok(fadeOut(0.5) < 0.1, 'halfway across the old drawing is still legible');
});
