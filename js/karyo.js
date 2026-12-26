// One chromosome drawn as a bar, and the twenty-two of them as a block.
//
// Chapters 5 and 6 both draw a set of chromosomes with stretches marked along them — chapter 5 for what
// one parent handed on and what two children share, chapter 6 for what separates a parent from a sibling
// at the same number of shared centimorgans. It is one drawing, so it is in one file: the gradient below
// is fiddly enough that a second copy of it would drift from the first.
//
// The bar is a CSS gradient with hard stops, so it stays crisp at any size and costs nothing. Gradient
// stops have to run in order or the browser clamps them, so the gaps between segments are filled in here
// rather than left to the bar's own background.
//
// hatchOf marks the stretches that carry a diagonal hatch as well as their colour. In chapter 5 that is
// the father's side, which was told from the mother's by a blue against an amber and nothing else —
// 1.75:1 apart in light, 1.31:1 in dark, and 1.11:1 under the commonest kind of colour blindness. The
// hatch is laid on in three background layers, because a background layer cannot be clipped to part of
// another: the full bar at the bottom, the hatch over the whole width above it, and on top a copy of the
// bar with the hatched stretches cut out, which lets the hatch through only there. (Background layers
// paint first-on-top.)
export function bar(cm, segs, colourOf, width, gap = 'transparent', hatchOf = null) {
  const pct = x => `${((x / cm) * 100).toFixed(3)}%`;
  const stops = [];
  const over = [];          // the same bar with the hatched stretches left out
  let at = 0;
  for (const s of [...segs].sort((a, b) => a.from - b.from)) {
    if (s.to <= at) continue;
    if (s.from > at) {
      stops.push(`${gap} ${pct(at)}`, `${gap} ${pct(s.from)}`);
      over.push(`${gap} ${pct(at)}`, `${gap} ${pct(s.from)}`);
    }
    const c = colourOf(s);
    const o = hatchOf?.(s) ? 'transparent' : c;
    stops.push(`${c} ${pct(Math.max(at, s.from))}`, `${c} ${pct(s.to)}`);
    over.push(`${o} ${pct(Math.max(at, s.from))}`, `${o} ${pct(s.to)}`);
    at = s.to;
  }
  if (at < cm) {
    stops.push(`${gap} ${pct(at)}`, `${gap} 100%`);
    over.push(`${gap} ${pct(at)}`, `${gap} 100%`);
  }
  const layers = [`linear-gradient(90deg, ${stops.join(', ')})`];
  if (hatchOf) layers.unshift(`linear-gradient(90deg, ${over.join(', ')})`, 'var(--hatch-lines)');
  return `<span class="chrbar" style="--w:${((cm / width) * 100).toFixed(3)}%;
    background-image: ${layers.join(', ')}"></span>`;
}

// Cut a list of stretches wherever a second list overlaps it, marking the overlapping parts `both`, so
// one bar can draw a stretch and a stretch-inside-a-stretch in one pass: chapter 6 draws what two
// siblings share, and inside it the part they share on both copies at once, which carries the hatch.
// `inner` is expected to lie inside `outer` — what matches on both sides is always part of what matches
// on one — so this only ever splits a stretch. It never adds or drops any of it.
export function markBoth(outer, inner) {
  const out = [];
  for (const s of outer) {
    let at = s.from;
    for (const b of inner.filter(x => x.to > s.from && x.from < s.to).sort((x, y) => x.from - y.from)) {
      const from = Math.max(b.from, s.from), to = Math.min(b.to, s.to);
      if (from > at) out.push({ from: at, to: from, both: false });
      if (to > at) out.push({ from: Math.max(at, from), to, both: true });
      at = Math.max(at, to);
    }
    if (at < s.to) out.push({ from: at, to: s.to, both: false });
  }
  return out;
}
