// Uses the app in Chromium through the real page:  node test/e2e.mjs  (needs Playwright)
// Skeleton from the junkdrawer skill: the checks at the bottom are the ones every project wants;
// add the ones that prove this app does its job.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
// The relationship table, so the checks on chapter 6's list can ask which grouping a name on screen is
// in and what line belongs under it, rather than counting the lines and hoping they mean a grouping.
import { SCP, stepsApart } from '../js/shared-cm.js';
// The citation registry, so the sources page can be checked against the same list the chapters cite from.
import { SOURCES } from '../js/sources.js';
// The words the piece teaches, so the check below can ask for them by name rather than by what they say.
import { TERMS } from '../js/terms.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// The list of files sw.js keeps for offline, read here rather than typed out again: the SHELL check further
// down compares it against what the nine chapters really load, and the FILES fingerprint at the very bottom
// is taken over the same list.
const sw = await readFile(join(root, 'sw.js'), 'utf8');
const shell = [...sw.match(/SHELL = \[([^\]]*)\]/)[1].replace(/\/\/.*/g, '').matchAll(/'([^']*)'/g)].map(m => m[1]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
// The server answers the way GitHub Pages does: a browser may keep each file for ten minutes, and asks again by its
// ETag. `net` is the connection: 'up', 'down' (the server drops every connection), 'stalled' (a train, a captive
// wifi: it takes each request and holds on to it), 'files stalled' (it answers for a page, then holds on to the files
// the page loads) or 'scripts stalled' (it holds on to the scripts only). With `release` set it serves the next
// release (see the end); with `release` 'files', a next release that changes the css and js but not index.html.
let net = 'up', release = false, lastAsked = 0;
// When this is a Set, every path the server is asked for goes in it: that is how the SHELL check below
// sees which files the nine chapters actually load, rather than which ones somebody remembered to list.
let asked = null;
const held = [];
const server = createServer((req, res) => {
  lastAsked = Date.now();
  const path = new URL(req.url, 'http://x').pathname;
  if (asked) asked.add(path);
  if (net === 'down') { req.socket.destroy(); return; }
  if (net === 'stalled' || (net === 'files stalled' && !/(\/|\.html)$/.test(path)) || (net === 'scripts stalled' && path.endsWith('.js'))) {
    held.push([req, res]);
    return;
  }
  serve(req, res);
}).listen(0);
async function serve(req, res) {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  let body;
  try { body = await readFile(join(root, path)); } catch { res.writeHead(404); res.end(); return; }
  if (release && path === '/sw.js') body = Buffer.from(String(body).replace(/const FILES = '[0-9a-f]*'/, "const FILES = 'next'"));
  else if (release && /\.(css|js)$/.test(path)) body = Buffer.concat([body, Buffer.from('\n/* the next release */\n')]);
  if (release === true && path === '/index.html') body = Buffer.concat([body, Buffer.from('<!-- the next release -->\n')]);
  const etag = `"${createHash('sha1').update(body).digest('hex').slice(0, 16)}"`;
  const head = { etag, 'cache-control': 'max-age=600', 'content-type': TYPES[extname(path)] || 'text/html' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); res.end(); return; }
  res.writeHead(200, head);
  res.end(body);
}
const base = `http://localhost:${server.address().port}/`;
// The connection comes back: the held requests are answered (as things are now, before `release` next changes).
const unstall = async () => {
  net = 'up';
  await Promise.all(held.splice(0).map(([req, res]) => serve(req, res)));
  // And then until the page has stopped asking, so one check's queued requests can't take the next check's
  // connections (plain HTTP/1.1 here gives a page six at a time).
  for (const end = Date.now() + 10000; Date.now() - lastAsked < 500 && Date.now() < end;) await new Promise(r => setTimeout(r, 100));
};
// Waits for ok() to come true, for up to ms, or fails saying what didn't happen.
const until = async (ok, ms, what) => {
  for (const end = Date.now() + ms; !(await ok());) { assert.ok(Date.now() < end, what); await new Promise(r => setTimeout(r, 100)); }
};

// The nine chapters, in the order the bar has them.
const ids = ['thread', 'reading', 'one-letter', 'not-just-us', 'half-of-each', 'match-list', 'a-hair', 'a-face', 'your-own'];

const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
// A chapter that has been left must stop drawing. Chapter 9 repaints its grid on every resize, so a resize
// after leaving it shows up here as a draw on a canvas that is no longer in the page.
await ctx.addInitScript(() => {
  window.__detachedPaints = [];
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    if (!this.isConnected) window.__detachedPaints.push(this.id || '(no id)');
    return real.apply(this, a);
  };
});
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', e => problems.push(e.message));
page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
// The checks at the bottom cut the connection on purpose, so failures there are the point; everywhere
// else a request that fails, or an answer of 400 or more, is a problem. Collecting failed requests and
// then filtering every one of them back out of the assertion, which is what this did, meant a request
// that genuinely failed could never fail the run — and nothing watched the status code at all.
let networkTroubleOnPurpose = false;
page.on('requestfailed', r => {
  if (!networkTroubleOnPurpose) problems.push(`failed: ${r.url()} (${r.failure()?.errorText})`);
});
page.on('response', r => {
  if (!networkTroubleOnPurpose && r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
});
page.on('request', r => { if (!r.url().startsWith(base)) problems.push('left the site: ' + r.url()); });

await page.goto(base);
await page.evaluate(() => document.fonts.ready);

// What this app has to do -------------------------------------------------------------------------------

// The first chapter opens on the molecule, drawn at its real width.
await page.waitForSelector('#thread-canvas');
assert.equal(await page.textContent('#thread-scale'), '2.0 nm', 'the thread chapter did not open on the helix');

// Zooming all the way out gets you back to a person, in metres.
await page.evaluate(() => { const z = document.getElementById('thread-zoom'); z.value = '0'; z.dispatchEvent(new Event('input')); });
assert.equal(await page.textContent('#thread-scale'), '1.7 m', 'zooming out did not reach a person');
assert.equal(await page.textContent('#thread-name'), 'You');

// Every scale has something drawn at it: no blank frames between the stops.
for (let i = 0; i <= 7; i += 0.5) {
  await page.evaluate(v => { const z = document.getElementById('thread-zoom'); z.value = String(v); z.dispatchEvent(new Event('input')); }, i);
  const painted = await page.evaluate(() => {
    const c = document.getElementById('thread-canvas');
    const g = c.getContext('2d');
    const { data } = g.getImageData(0, 0, c.width, c.height);
    let on = 0;
    for (let p = 3; p < data.length; p += 4 * 97) if (data[p] > 8) on++;
    return on;
  });
  assert.ok(painted > 20, `nothing is drawn at zoom ${i}`);
}

// The second chapter has the real gene on the bench, and reads it the way a ribosome would.
await page.click('a[href="#reading"]');
await page.waitForSelector('#strip .base');
const protein = () => page.$$eval('#verdict .bead', els => els.map(e => e.textContent).join(''));
assert.equal(await protein(), 'MVHLTPEEKSAVTALWGKVN', 'HBB does not translate to the protein it makes');

// Nothing has been changed yet, and the card has to say so: it used to open on the silent-change copy,
// "Nothing changed — the letters are different but the protein is identical", about an untouched gene.
const untouched = async where => {
  assert.match(await page.textContent('#verdict h3'), /The gene as it is/,
    `chapter 2 does not say the gene is untouched ${where}`);
  assert.doesNotMatch(await page.textContent('#verdict p'), /letters are different/,
    `chapter 2 says the letters are different ${where}`);
};
await untouched('when it opens');

// Twelve of the sixty letters fit across a phone, so after a change the letter that changed has to be
// brought into the strip's own window.
const inTheStrip = sel => page.evaluate(s => {
  const b = document.querySelector(s), box = document.querySelector('.strip-scroll');
  if (!b) return 'no ' + s;
  const t = b.getBoundingClientRect(), r = box.getBoundingClientRect();
  return t.left >= r.left - 0.5 && t.right <= r.right + 0.5 ? 'in'
    : `${s} is at ${Math.round(t.left)}, outside ${Math.round(r.left)}–${Math.round(r.right)}`;
}, sel);
// Opening the chapter is the one case where nothing has been asked for, so the strip must not be moved.
// It used to be: the editor opens on letter 20, the sickle-cell letter, and centring that put the strip at
// scrollLeft 345 of 1,560 at 390px — thirteen letters in, mid-codon, with the amino acids cut to "hr" and
// "Ly" at the two edges, directly under an intro reading "These are the first twenty codons of a real
// human gene". The gene starts where the gene starts, and the fade on the right says there is more.
assert.equal(await page.evaluate(() => document.querySelector('.strip-scroll').scrollLeft), 0,
  'chapter 2 opens part-way along the gene');
assert.equal(await inTheStrip('.base[data-i="0"]'), 'in', 'chapter 2 does not open on the first letter');
assert.equal(await page.evaluate(() => document.querySelector('.strip-scroll').classList.contains('more-right')), true,
  'nothing says there is more gene to the right of what is on screen');

// The sickle-cell change swaps the seventh amino acid, and nothing else.
await page.click('[data-id="sickle"]');
assert.equal(await protein(), 'MVHLTPVEKSAVTALWGKVN', 'the sickle-cell change did not land on the seventh codon');
assert.match(await page.textContent('#verdict h3'), /One amino acid swapped/);
assert.equal(await inTheStrip('.base.changed'), 'in', 'the letter the sickle-cell change swapped is off screen');

// A change that lands on a spare spelling changes nothing.
await page.click('[data-id="silent"]');
assert.equal(await protein(), 'MVHLTPEEKSAVTALWGKVN', 'a silent change changed the protein');
assert.match(await page.textContent('#verdict h3'), /Nothing changed/);

// Taking one letter out throws the rest of the gene out of step; taking three keeps the frame.
await page.click('[data-id="frameshift"]');
assert.match(await page.textContent('#verdict h3'), /read wrong/, 'a one-letter deletion was not read as a frameshift');
await page.click('[data-id="inframe"]');
assert.match(await page.textContent('#verdict h3'), /One amino acid missing/, 'a three-letter deletion was read as a frameshift');
assert.equal((await protein()).length, 19, 'a three-letter deletion should leave one amino acid fewer');
// Letters taken out leave nothing to mark, so the place they went is marked and brought into the window.
assert.equal(await page.$$eval('.base.cut', els => els.length), 1, 'a deletion left nothing marked on the strip');
assert.equal(await inTheStrip('.base.cut'), 'in', 'the place the letters went is off screen');

// Editing by hand works too: put it back, then break the start codon.
await page.click('#reset');
await untouched('after Put the gene back');
await page.click('#strip .base[data-i="0"]');
await page.click('.letter[data-set="C"]');
assert.match(await page.textContent('#verdict h3'), /The start is gone/, 'breaking ATG was not noticed');
await page.click('#reset');

// And the bench can be emptied: taking out all sixty letters printed "Letter 0" and "pairs with
// undefined" in the editor, under a verdict about one amino acid going missing.
await page.click('#strip .base[data-i="0"]');
await page.evaluate(() => { for (let i = 0; i < 60; i++) document.querySelector('[data-act="delete"]')?.click(); });
{
  const said = (await page.textContent('#stage')).replace(/\s+/g, ' ');
  assert.equal(await page.$$eval('#strip .base', els => els.length), 0, 'the bench did not empty');
  assert.doesNotMatch(said, /undefined/, 'the empty bench prints undefined');
  assert.doesNotMatch(said, /Letter 0\b/, 'the empty bench prints Letter 0');
  assert.match(await page.textContent('#verdict h3'), /Nothing left to read/,
    'an empty bench is still judged as a change to a gene');
}
await page.click('#reset');
assert.equal(await protein(), 'MVHLTPEEKSAVTALWGKVN', 'Put the gene back did not put the gene back');

// The chain under the verdict was twenty bare capitals with the amino acid each one stands for in a hover
// tooltip and nowhere else, which on a phone is no readout at all. Every bead is a button now, with its
// full name in a line under the chain, and the outline that marks the position a change landed on is the
// selection: it starts there and follows a tap.
{
  const bead = i => `#verdict .bead[data-p="${i}"]`;
  const kinds = await page.$$eval('#verdict .bead', els => els.map(e => e.tagName));
  assert.equal(kinds.length, 20, `the chain drew ${kinds.length} beads`);
  assert.deepEqual([...new Set(kinds)], ['BUTTON'], 'the chain is still not made of controls');
  // Nothing has changed, so nothing is marked and the line says how to use it.
  assert.equal(await page.$$eval('#verdict .bead[aria-pressed="true"]', els => els.length), 0,
    'an untouched gene marks a bead');
  assert.equal(await page.textContent('#beadsay'), 'Tap any bead to name it.');

  // Tapping names it, and the name is the amino acid rather than the letter already on the bead.
  await page.click(bead(0));
  assert.equal(await page.textContent('#beadsay'), 'Position 1: methionine, oily.',
    'tapping the first bead does not name it');
  assert.equal(await page.getAttribute(bead(0), 'aria-pressed'), 'true', 'the tapped bead is not marked');
  assert.equal(await page.getAttribute(bead(0), 'aria-label'), 'Position 1: methionine, oily.',
    'the bead has no name of its own for a reader being read to');
  await page.hover(bead(2));
  assert.equal(await page.textContent('#beadsay'), 'Position 3: histidine, positive.',
    'hovering a bead does not fill the line');
  await page.hover('#verdict h3');
  assert.equal(await page.textContent('#beadsay'), 'Position 1: methionine, oily.',
    'the name left with the pointer');
  await page.click(bead(0));
  await page.hover('#verdict h3');
  assert.equal(await page.textContent('#beadsay'), 'Tap any bead to name it.',
    'a picked bead cannot be let go');
  assert.equal(await page.getAttribute(bead(0), 'aria-pressed'), 'false', 'the mark stayed on it');

  // The tooltip is still there for whoever has a mouse: it was kept, it just stopped being the only route.
  assert.equal(await page.getAttribute(bead(0), 'title'), 'methionine');

  // A change marks the position it landed on and names it, without being asked.
  await page.click('[data-id="sickle"]');
  assert.deepEqual(await page.$$eval('#verdict .bead[aria-pressed="true"]',
    els => els.map(e => e.dataset.p)), ['6'], 'the sickle-cell change does not mark the bead it changed');
  assert.equal(await page.textContent('#beadsay'), 'Position 7: valine, oily.',
    'the chain does not say what the seventh bead became');

  // A stop bead is named as what it is rather than as "stop, stop".
  await page.click('[data-id="nonsense"]');
  assert.equal(await page.textContent('#beadsay'), 'Position 7: a stop, the end of the message.',
    'an early stop is not named as the end of the message');

  // The key under the chain and the line that names a bead come from the same list of five.
  await page.click('#reset');
  assert.deepEqual(await page.$$eval('#verdict .legend span', els => els.map(e => e.textContent.trim())),
    ['oily', 'water-loving', 'negative', 'positive', 'stop'], 'the key is not the five kinds of bead');
}

// Every chapter opens, none of them leaves an error behind, and none of them runs off the side of a phone —
// at the narrowest width phones come in as well as a common one.
for (const width of [390, 320]) {
  await page.setViewportSize({ width, height: 844 });
  for (const id of ['one-letter', 'not-just-us', 'half-of-each', 'match-list', 'a-hair', 'a-face', 'your-own', 'thread']) {
    await page.click(`a[href="#${id}"]`);
    await page.waitForFunction(() => document.querySelector('#stage')?.children.length > 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
      `${id} scrolls sideways at ${width}px`);
  }
}
await page.setViewportSize({ width: 390, height: 844 });

// Chapter 3 is a dot plot, so the track has to be most of the row rather than whatever three fixed columns
// leave over, and no two frequency labels may print on top of each other.
await page.click('a[href="#one-letter"]');
await page.waitForSelector('.vrow');
for (const width of [320, 390, 768, 1280]) {
  await page.setViewportSize({ width, height: 844 });
  const { track, row, over, drift } = await page.evaluate(() => {
    const r = document.querySelector('.vrow').getBoundingClientRect();
    const t = document.querySelector('.vrow .vtrack').getBoundingClientRect();
    // The printed scale and the dots read against it have to be the same box, to the pixel.
    const a = document.querySelector('.scale-axis .vtrack').getBoundingClientRect();
    const drift = { left: +(a.left - t.left).toFixed(2), width: +(a.width - t.width).toFixed(2) };
    const ticks = [...document.querySelectorAll('.scale-axis i')]
      .filter(i => getComputedStyle(i).display !== 'none')
      .map(i => ({ text: i.textContent, box: i.getBoundingClientRect() }));
    let over = null;
    for (let a = 0; a < ticks.length; a++) for (let b = a + 1; b < ticks.length; b++) {
      const x = Math.min(ticks[a].box.right, ticks[b].box.right) - Math.max(ticks[a].box.left, ticks[b].box.left);
      const y = Math.min(ticks[a].box.bottom, ticks[b].box.bottom) - Math.max(ticks[a].box.top, ticks[b].box.top);
      if (x > 0 && y > 0) over = `${ticks[a].text} over ${ticks[b].text} by ${Math.round(x)}px`;
    }
    return { track: t.width, row: r.width, over, drift };
  });
  assert.ok(track > row / 2, `at ${width}px the variant track is ${Math.round(track)}px of a ${Math.round(row)}px row`);
  assert.equal(over, null, `at ${width}px two frequency labels overlap: ${over}`);
  // The rows are buttons and carry 2px of side padding; the axis under them carried none, so its track
  // started 2px to the left of theirs and ran 4px wider — at every width, in the one chapter whose whole
  // instrument is reading a dot's position against a printed scale.
  assert.deepEqual(drift, { left: 0, width: 0 },
    `at ${width}px the frequency axis is ${drift.left}px off the dots it labels and ${drift.width}px wider`);
}
// And the five labels on that axis are one shape. They were written by hand in three — "one in ten
// million", "1 in 100,000", "1 in 1,000", "1 in 10", "everyone" — and the stylesheet hides the second and
// the fourth below 1080px, so a phone was left with exactly the three odd ones out next to each other.
{
  await page.setViewportSize({ width: 1280, height: 844 });
  const ticks = await page.$$eval('.scale-axis i', is => is.map(i => i.textContent.trim()));
  assert.equal(ticks.length, 5, 'the frequency axis lost a label');
  assert.equal(ticks.at(-1), 'everyone', 'the right-hand end of the axis is the only label that is not a ratio');
  for (const t of ticks.slice(0, -1)) {
    assert.match(t, /^1 in \d{1,3}(,\d{3})*$/, `“${t}” is not written the way the rest of the axis is`);
  }
  assert.deepEqual(ticks, ['1 in 10,000,000', '1 in 100,000', '1 in 1,000', '1 in 10', 'everyone']);
}

// Chapter 3 used to open on Hutchinson–Gilford progeria, a fatal childhood disease, under an intro
// saying that almost every difference between two genomes does nothing — and it listed the five harmful
// changes above the ten harmless ones. It opens on the benign BRCA2 letter instead, whose own note says
// most variants in most genes do nothing including in the frightening ones, with the harmless lane first.
{
  await page.setViewportSize({ width: 1280, height: 844 });
  const card = (await page.textContent('#card')).replace(/\s+/g, ' ');
  assert.match(card, /K1132K/, 'chapter 3 no longer opens on the benign BRCA2 change');
  assert.match(card, /BRCA2/, 'the chapter’s opening card does not name the gene it is in');
  assert.ok(!/progeria/i.test(card), 'chapter 3 still opens on progeria');
  const lanes = await page.$$eval('.lane-label', ps => ps.map(p => p.textContent.trim()));
  assert.equal(lanes.length, 2, 'chapter 3 lost one of its two lanes');
  assert.match(lanes[0], /^Benign/, 'chapter 3 lists the harmful changes above the harmless ones');
  assert.match(lanes[1], /harmful$/, 'the harmful lane is no longer the second one');
  const counts = await page.$$eval('.lane', ls => ls.map(l => l.querySelectorAll('.vrow').length));
  assert.deepEqual(counts, [10, 5], 'the two lanes no longer hold ten harmless and five harmful changes');
  // And progeria is still one tap away, in the lane below.
  assert.equal(await page.$$eval('.lane', ls => ls[1].querySelectorAll('[data-rs="rs58596362"]').length), 1,
    'progeria is no longer in the harmful lane');
}
await page.setViewportSize({ width: 390, height: 844 });

// Chapter 6's first instrument is a number you type in, so typing a number has to leave that number in the
// box, and the slider has to survive being dragged: a redraw that replaced both controls on every input event
// put each keystroke back at the front of the number and killed the drag at its first move.
await page.click('a[href="#match-list"]');
await page.waitForSelector('#cmin');
await page.fill('#cmin', '');
await page.type('#cmin', '1750');
assert.equal(await page.inputValue('#cmin'), '1750', 'typing 1750 into the shared-DNA box did not leave 1750 in it');
assert.equal(await page.inputValue('#cmrange'), '1750', 'the shared-DNA slider did not follow the box');
await page.evaluate(() => { window.__range = document.getElementById('cmrange'); });
for (const v of [100, 420, 900, 1600, 2613]) {
  await page.evaluate(n => {
    const r = document.getElementById('cmrange');
    r.value = String(n);
    r.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
}
assert.equal(await page.evaluate(() => document.getElementById('cmrange') === window.__range && window.__range.isConnected), true,
  'the shared-DNA slider was replaced while it was being dragged');
assert.equal(await page.inputValue('#cmin'), '2613', 'the shared-DNA box did not follow the slider');
assert.match(await page.textContent('#lookup-out'), /full sibling/i, 'at 2,613 cM the list did not name a full sibling');
// A preset moves both, and the clamp still holds at the top of the scale.
await page.click('[data-cm="73"]');
assert.equal(await page.inputValue('#cmin'), '73', 'a preset did not set the box');
assert.equal(await page.inputValue('#cmrange'), '73', 'a preset did not set the slider');
await page.fill('#cmin', '99999');
// The clamp waits for the box to be finished with, so a figure above the top of the scale can be typed
// through on the way to a smaller one. Until then the box and the answer are about two different numbers:
// 99999 in the box, "1 recorded relationship shared 3,720 cM" under it, and nothing saying why. A quiet
// line says so, and goes as soon as the figure is back on the scale — by typing, by a preset or by the
// slider. It sits above the answer rather than under the box: a line appearing between a press going down
// and coming up would move the slider and the presets out from under the finger reaching for them.
{
  const note = () => page.evaluate(() => {
    const n = document.getElementById('cmnote');
    return n.hidden ? null : n.textContent.replace(/\s+/g, ' ').trim();
  });
  assert.match(await note() ?? '', /3,720 cM/, 'nothing says why the answer stopped following the box');
  assert.match(await page.textContent('#lookup-out'), /3,720 cM/, 'the answer is not about the top of the scale');
  await page.click('[data-cm="866"]');
  assert.equal(await page.inputValue('#cmin'), '866', 'a preset could not be pressed while the box was out of range');
  assert.equal(await note(), null, 'the out-of-range line stayed up after the figure came back on the scale');
  await page.fill('#cmin', '4000');
  assert.equal(await note(), null, 'the top of the box itself is read as past it');
  await page.fill('#cmin', '');
  assert.equal(await note(), null, 'an empty box is read as a figure off the scale');
  await page.fill('#cmin', '99999');
}
await page.press('#cmin', 'Tab');
assert.equal(await page.inputValue('#cmin'), '4000', 'a number past the top of the box was not brought back to it');
// The line stays up through the clamp, and has to: the press that takes focus off the box is usually a
// press on something below it, and taking the line away between that press going down and coming up
// moves the examples up under the finger — the press lands on two different buttons and the browser
// fires the click on neither. Typing -5 and reaching for an example figure has always eaten the press
// that way. The line goes on the next figure, which is a press that has already landed.
assert.equal(await page.evaluate(() => document.getElementById('cmnote').hidden), false,
  'the line explaining the clamp went at the moment the clamp happened');
{
  const landed = async typed => {
    await page.click('[data-cm="218"]');
    await page.fill('#cmin', typed);
    assert.equal(await page.evaluate(() => document.getElementById('cmnote').hidden), false,
      `${typed} in the box put no line up, so this proves nothing`);
    await page.click('[data-cm="866"]');
    return page.inputValue('#cmin');
  };
  for (const typed of ['99999', '-5']) {
    assert.equal(await landed(typed), '866',
      `after typing ${typed}, the press on an example figure was eaten by the line going`);
  }
  assert.equal(await page.evaluate(() => document.getElementById('cmnote').hidden), true,
    'the line stayed up after an example figure put the box back on the scale');
}

// The best line this instrument has — what it means that nothing is recorded past the top of the scale —
// could not be reached. Every whole number from 7 cM to 3,720 has a relationship against it
// (test/match-list.test.mjs checks there is no gap), and the box and the slider stopped at 3,720, so the
// answer for a figure with nothing against it was written and unreachable. The controls go past the scale
// now, by a band wide enough to drag onto rather than a single step at the very end.
//
// What the line says matters as much as reaching it. It used to say that above about 3,720 cM "you are
// looking at the same person twice, or identical twins", and the Shared cM Project it cites says no such
// thing: 3,720 is the highest figure anyone submitted for a parent and child, the report has no entry for
// twins anywhere in it, and whether twins report above a parent and child depends on a matching
// convention the page cannot source. It rests instead on what a parent has to hand on — one whole copy of
// a genome, and a whole copy is all there is — and points at the card below, which is the picture of a
// total in two different shapes. It does not price that copy in cM here. It used to, as "about 3,475 cM,
// as a testing company counts it", and 3,475 is smaller than the 3,720 in the same sentence, so the aside
// read as a ceiling below the figure it was explaining; the two are measured differently and the page
// cannot source why. The 3,475 cM figure still sits on the parent row of the shapes card below (checked
// further down this file), where no larger number sits beside it.
{
  const bounds = await page.evaluate(() => ({
    box: document.getElementById('cmin').max,
    slider: document.getElementById('cmrange').max,
  }));
  assert.equal(bounds.box, '4000', `the box stops at ${bounds.box} cM`);
  assert.equal(bounds.slider, bounds.box, 'the slider and the box stop at different figures');
  const answer = async cm => {
    await page.$eval('#cmrange', (el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, cm);
    return (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
  };
  // At the top of the recorded scale there is still a relationship: a parent and child.
  const atTop = await answer(3720);
  assert.match(atTop, /1 recorded relationship/, `3,720 cM answers "${atTop.slice(0, 120)}"`);
  assert.match(atTop, /Parent \/ child/, '3,720 cM is a parent and child’s own maximum');
  // One above it, and at the far end of the slider, there is not.
  for (const cm of [3721, 4000]) {
    const said = await answer(cm);
    assert.match(said, /No recorded relationship shares this much\./, `${cm} cM answers "${said.slice(0, 120)}"`);
    assert.match(said, /The most anybody submitted for anything is 3,720 cM/,
      `${cm} cM does not say what the top of the recorded scale is: ${said.slice(0, 200)}`);
    assert.match(said, /a parent hands on one whole copy of a genome, and a whole copy is all there is to hand on/,
      `${cm} cM does not say why nothing is recorded above the scale: ${said.slice(0, 200)}`);
    assert.match(said, /the same total in a different shape/,
      `${cm} cM does not say what an identical twin is: ${said.slice(0, 200)}`);
    assert.doesNotMatch(said, /Above about 3,720 cM you are looking at/,
      `${cm} cM is back to claiming twins share more than the report records`);
    // The aside that priced a whole copy at 3,475 cM in the same sentence as 3,720, where the smaller
    // figure read as a ceiling below the number it was explaining.
    assert.doesNotMatch(said, /3,475|as a testing company counts it/,
      `${cm} cM is back to pricing a whole copy next to 3,720 cM: ${said.slice(0, 200)}`);
    assert.doesNotMatch(said, /collected nothing at this figure/,
      `${cm} cM answers with a line that nothing on the scale can reach`);
  }
  // And the same line by dragging the slider, which is how a reader gets there. A press on the thumb and
  // a pull past the right-hand end: the band past 3,720 cM is only reachable because MAX_CM sits above it.
  {
    await page.click('[data-cm="73"]');
    // The rect is in viewport coordinates and page.mouse is too, so the track has to be on screen before
    // it is read: by this point in the run the page is scrolled somewhere else entirely.
    const track = await page.$eval('#cmrange', el => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y + r.height / 2, w: r.width };
    });
    const at = Number(await page.inputValue('#cmrange')) / 4000;
    await page.mouse.move(track.x + track.w * at, track.y);
    await page.mouse.down();
    await page.mouse.move(track.x + track.w + 80, track.y, { steps: 20 });
    await page.mouse.up();
    assert.equal(await page.inputValue('#cmrange'), '4000',
      'dragging the shared-DNA slider off its right-hand end did not reach the top');
    const dragged = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
    assert.match(dragged, /No recorded relationship shares this much\./,
      `dragging to the top answers "${dragged.slice(0, 160)}"`);
    assert.match(dragged, /not more DNA than that/,
      `the top of the scale does not say an identical twin is not more DNA: ${dragged.slice(0, 220)}`);
    assert.match(dragged, /the card below/,
      'the top of the scale does not point at the parent-against-sibling card');
  }
  // The band is wide enough to land on by dragging, not one step at the end of the track.
  const band = await page.evaluate(() => {
    const r = document.getElementById('cmrange');
    return r.getBoundingClientRect().width * (1 - 3720 / Number(r.max));
  });
  assert.ok(band > 14, `only ${Math.round(band)}px of the slider reaches past the recorded scale`);
  await page.click('[data-cm="218"]');
}

// The chapter's whole argument fits on one screen at 1,500 cM: three names, three different distances
// through a family, one expected amount, and nothing in the DNA that tells them apart. No button took a
// reader there — they had to drag the slider onto it or type it — and each of the other five presets
// opens a longer, muddier list. There is a sixth now.
{
  const presets = await page.$$eval('.preset-row [data-cm]',
    bs => bs.map(b => [Number(b.dataset.cm), b.textContent.replace(/\s+/g, ' ').trim()]));
  assert.equal(presets.length, 6, 'the shared-DNA instrument does not offer six example figures');
  assert.deepEqual(presets.map(p => p[0]), [2613, 1500, 866, 400, 218, 73],
    'the example figures are no longer in order down the scale');
  assert.equal(presets[1][1], '1,500 — a grandparent, an aunt or a half sibling',
    'the 1,500 cM button does not name the three relationships it opens on');
  await page.click('[data-cm="1500"]');
  assert.equal(await page.inputValue('#cmin'), '1500', 'the 1,500 cM button did not set the box');
  assert.equal(await page.inputValue('#cmrange'), '1500', 'the 1,500 cM button did not set the slider');
  const rows = await page.$$eval('.relrow .relname', ns => ns.map(n => n.textContent.replace(/\s+/g, ' ').trim()));
  assert.equal(rows.length, 3, `1,500 cM no longer opens on exactly three names: ${rows.join(' / ')}`);
  assert.deepEqual(rows.slice().sort(), [
    'Aunt / uncle / niece / nephewthree steps apart',
    'Grandparent / grandchildtwo steps apart, in a direct line',
    'Half siblingtwo steps apart, through one shared ancestor instead of two',
  ].sort(), 'the three names at 1,500 cM, or the distances under them, have changed');
  const said = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
  assert.match(said, /1 genuinely different expected amount\b/,
    'the three names at 1,500 cM no longer fall into one expected amount');
  assert.match(said, /no amount of DNA will separate them/,
    'the list at 1,500 cM does not say that the DNA cannot separate the three');
  assert.ok(!/more,/.test(said), 'the list at 1,500 cM folds some of itself away');
}

// On a phone the box, the slider and the six example figures came to 437 px of controls above the answer,
// so the keypad that opens to type into the box covered the answer, and a drag of the slider moved a list
// that was off the bottom of the screen. The slider goes first there and the examples go below the answer.
// Nothing moves on a computer. The order is changed in the document, not by the stylesheet, so what the
// eye reads top to bottom and what the Tab key walks through have to be the same list at both widths.
{
  // settle() is declared further down this file, so this stage has its own two-frame wait.
  const twoFrames = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const where = () => page.evaluate(() => {
    const lookup = document.getElementById('lookup');
    const id = el => el.id || el.className.split(' ')[0];
    const top = s => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY);
    return {
      order: [...lookup.children].map(id),
      tops: { slider: top('#cmrange'), box: top('.cmrow'), out: top('#lookup-out'), presets: top('.preset-row') },
      card: Math.round(lookup.getBoundingClientRect().top + scrollY),
    };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await twoFrames();
  const phone = await where();
  assert.deepEqual(phone.order, ['cmrange', 'cmrow', 'cmnote', 'lookup-out', 'preset-row'],
    `on a phone the shared-DNA instrument reads ${phone.order.join(', ')}`);
  assert.ok(phone.tops.slider < phone.tops.box, 'on a phone the slider is still below the box it mirrors');
  assert.ok(phone.tops.presets > phone.tops.out, 'on a phone the example figures are still above the answer');
  assert.ok(phone.tops.out - phone.card < 160,
    `on a phone the answer still starts ${phone.tops.out - phone.card}px below the top of the instrument`);
  // Visual order and focus order are the same order, at both widths.
  const tabbed = async () => {
    // Start the walk on the paragraph above the instrument, so the first Tab lands on its first control.
    await page.evaluate(() => {
      const before = document.querySelector('#lookup').previousElementSibling;
      before.setAttribute('tabindex', '-1');
      before.focus();
    });
    const seen = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => {
        const a = document.activeElement;
        return document.getElementById('lookup').contains(a)
          ? { id: a.id || a.dataset.cm || a.tagName, y: Math.round(a.getBoundingClientRect().top + scrollY) } : null;
      });
      if (!at) break;
      seen.push(at);
    }
    await page.evaluate(() => document.querySelector('#lookup').previousElementSibling.removeAttribute('tabindex'));
    return seen;
  };
  const walk = await tabbed();
  assert.ok(walk.length >= 8, `the Tab key reaches only ${walk.length} of the instrument's controls on a phone`);
  for (let i = 1; i < walk.length; i++) {
    assert.ok(walk[i].y >= walk[i - 1].y,
      `on a phone the Tab key goes from ${walk[i - 1].id} up the page to ${walk[i].id}`);
  }

  await page.setViewportSize({ width: 1280, height: 844 });
  await twoFrames();
  const desk = await where();
  assert.deepEqual(desk.order, ['cmrow', 'cmrange', 'preset-row', 'cmnote', 'lookup-out'],
    `on a computer the shared-DNA instrument reads ${desk.order.join(', ')}`);
  assert.ok(desk.tops.box < desk.tops.slider && desk.tops.slider < desk.tops.presets
    && desk.tops.presets < desk.tops.out, 'the instrument no longer reads box, slider, examples, answer');
  const deskWalk = await tabbed();
  for (let i = 1; i < deskWalk.length; i++) {
    assert.ok(deskWalk[i].y >= deskWalk[i - 1].y,
      `on a computer the Tab key goes from ${deskWalk[i - 1].id} up the page to ${deskWalk[i].id}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await twoFrames();

  // The out-of-range line now sits above the examples rather than below them, so its going has to not
  // take an example out from under the finger reaching for it. Typed, scrolled to and tapped where a
  // finger would, with no retry: the press has to land on the button that was there.
  await page.click('[data-cm="218"]');
  await page.fill('#cmin', '99999');
  await twoFrames();
  const aim = await page.evaluate(() => {
    const b = document.querySelector('[data-cm="866"]');
    document.scrollingElement.scrollTop += b.getBoundingClientRect().top - 400;
    const r = b.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2),
      note: !document.getElementById('cmnote').hidden };
  });
  assert.equal(aim.note, true, 'the out-of-range line is not up, so this proves nothing');
  await page.touchscreen.tap(aim.x, aim.y);
  await twoFrames();
  assert.equal(await page.inputValue('#cmin'), '866',
    'the out-of-range line going took the example figure out from under the finger');
}
await page.evaluate(() => { document.scrollingElement.scrollTop = 0; });

// The card promises "every relationship that has actually been recorded at that figure" and the list shows
// eight. At the chapter's own default of 218 cM the eight visible rows held three of the four groupings the
// headline counts, and the line under them called the hidden six "all rarer shapes of the same distances" —
// so the card contradicted its own headline in one screenful, with no way to see the rest.
const GRP = new Map(SCP.map(r => [r.rel, r.grp]));
const STEPS = new Map(SCP.map(r => [r.rel, r.steps]));
const CAPTION = new Map(SCP.map(r => [r.rel, stepsApart(r)]));
{
  await page.click('[data-cm="218"]');
  const names = () => page.$$eval('.relrows .relname', es => es.map(e => e.textContent));
  const named = () => page.$$eval('.relrows .relname', es => es.map(e => e.firstChild.textContent.trim()));
  const groups = async () => [...new Set((await named()).map(r => GRP.get(r)))];
  assert.equal((await names()).length, 8, 'the list does not open on eight relationships');
  const headline = (await page.textContent('#lookup-out')).match(/into (\d+) genuinely different/)[1];
  assert.equal(headline, '4', 'at 218 cM the headline should count four expected amounts');
  assert.ok((await groups()).length < Number(headline), 'the first eight rows already show every grouping');
  assert.match(await page.textContent('#lookup-out'),
    /and 6 more, including 1 expected amount not shown above/,
    'the line under the list does not say an expected amount is missing from it');
  await page.click('#showrest');
  assert.equal((await names()).length, 14, 'showing the rest did not show the rest');
  assert.equal((await groups()).length, Number(headline), 'the full list still hides one of its groupings');
  assert.ok((await groups()).includes(7), 'the farthest of the four groupings is still not on screen');
  // And the line under each name is that relationship's own, not its grouping's. At 218 cM the full list
  // holds a second cousin six parent-to-child links away beside a second cousin once removed at seven, and
  // five half relationships whose lines all used to read one link further out than they are.
  {
    const on = await named();
    const under = await page.$$eval('.relrows .relname small', es => es.map(e => e.textContent));
    assert.equal(under.length, on.length, 'a row in the list has no line under its name');
    for (let i = 0; i < on.length; i++) assert.equal(under[i], CAPTION.get(on[i]), `${on[i]}: the line under it`);
    assert.ok(new Set(under.filter((_, i) => GRP.get(on[i]) === 5)).size > 1,
      'one grouping at 218 cM still shows one distance under every name in it');
  }
  assert.doesNotMatch(await page.textContent('#lookup-out'), /\bmore,/, 'the list says rows are hidden when none are');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'showrest',
    'expanding the list threw the press away');
  await page.click('#showrest');
  assert.equal((await names()).length, 8, 'the list did not fold up again');
  // Moving the number folds it back: eight rows is the default a reader meets, at every figure.
  await page.click('#showrest');
  await page.click('[data-cm="73"]');
  assert.equal((await names()).length, 8, 'a new figure opened with the list already expanded');
  // And typing a figure must not disarm the button. The box fires `change` when it loses focus if
  // anything was typed into it, so the press that took focus off the box redrew the answer first and
  // landed on an element that was no longer there: after typing, the button did nothing at all.
  await page.fill('#cmin', '');
  await page.type('#cmin', '100');
  await page.click('#showrest');
  const opened = (await names()).length;
  assert.ok(opened > 8, `after typing a figure, the button opened ${opened} rows`);
  await page.click('.cmunit');
  assert.equal((await names()).length, opened, 'clicking away from the number box folded the list up');
  await page.click('[data-cm="218"]');
  // The left-hand end of the slider is one drag away, and twenty-six rows of the table record a pair who
  // shared nothing: it used to answer 0 cM with twenty-seven relationships and a ranked bar chart.
  await page.$eval('#cmrange', el => { el.value = '0'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal((await names()).length, 0, '0 cM still lists relationships');
  const nil = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
  assert.match(nil, /There is nothing here to read/, '0 cM does not say why there is nothing to read');
  assert.doesNotMatch(nil, /The bar combines two things/, 'the bars are explained under a result with no bars');
  await page.click('[data-cm="218"]');
}

// The paragraph that lands the whole instrument ends by naming two relationships the amount shared cannot
// separate. It used to name the same two at every figure — "A grandparent and a half sibling are the same
// number" — and at the chapter's own default of 218 cM neither is in the list, nor can be: a grandparent
// starts at 984 cM and a half sibling at 1,160. So the names have to come off the list on screen.
{
  const rels = () => page.$$eval('.relrows .relname', es => es.map(e => e.firstChild.textContent.trim()));
  for (const at of [218, 73, 400, 866, 1500, 2613]) {
    await page.$eval('#cmrange', (el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, at);
    const said = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
    assert.doesNotMatch(said, /A grandparent and a half sibling/,
      `${at} cM: the closing paragraph still names a fixed pair`);
    // "...will separate them. Here, <name> is three steps away and <name> two steps, and the same..."
    const names = /will separate them\. (?:Here, )?(.+?) is ([a-z]+) steps? away and (.+?) ([a-z]+) steps?, and/;
    const m = said.match(names);
    if (!m) {
      assert.doesNotMatch(said, /the same amount is expected of both/,
        `${at} cM: an example that cannot be read back`);
      continue;
    }
    const on = await rels();
    for (const rel of [m[1], m[3]]) {
      assert.ok(on.includes(rel), `${at} cM: the paragraph names ${rel}, which is not in the list above it`);
    }
    assert.notEqual(m[1], m[3], `${at} cM: the paragraph names one relationship twice`);
    // And where the group on screen holds two distances, the two names are two of them. The sentence
    // they close says a group holds names at different distances from you, so naming the two likeliest —
    // both four steps at 866 cM, the chapter's own first-cousin preset, with a half aunt three steps in
    // the same group two rows below — left it answering itself.
    const band = [...new Set(on.filter(r => GRP.get(r) === GRP.get(m[1])).map(r => STEPS.get(r)))];
    if (band.length > 1) {
      assert.notEqual(m[2], m[4],
        `${at} cM: the example names two at ${m[2]} steps, and its group on screen holds ${band.join(' and ')}`);
    }
  }
  // 1,500 cM is the part of the scale the fixed sentence was written for: all three rows there are the
  // same distance, so a half sibling really is in the list and the example says so off the list.
  await page.$eval('#cmrange', el => { el.value = '1500'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const high = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
  assert.match(high, /Here, .*Half sibling.*the same amount is expected of both/,
    'at 1,500 cM, where all three rows are one grouping, the example does not name the half sibling');

  // And 1,500 cM is the picture the whole instrument is for: an aunt three parent-to-child links away, a
  // grandparent two and a half sibling two, all expected to share about 1,700 cM and so not separable by
  // any amount of DNA. The line under each name came from the grouping rather than the relationship, so
  // all three read "three steps apart" — wrong under two of them, and it buried the chapter's own point.
  const lines = await page.$$eval('.relrows .relname', es => es.map(e => e.textContent));
  assert.deepEqual(lines.sort(), [
    'Aunt / uncle / niece / nephewthree steps apart',
    'Grandparent / grandchildtwo steps apart, in a direct line',
    'Half siblingtwo steps apart, through one shared ancestor instead of two',
  ], 'at 1,500 cM the three rows do not each carry their own distance');
  assert.match(high, /fall into 1 genuinely different expected amount of shared DNA/,
    'the headline does not call those three rows one expected amount');
  await page.click('[data-cm="218"]');
}

// The box is the one place on the site a reader puts a number of their own in — someone staring at an
// unexplained match on a testing site is exactly who types here — and the chapter only talked about
// strangers. The closing paragraph now says what the answer means for their own number, and that the
// number went nowhere, so the claim has to hold: type 1,750, leave the chapter, come back.
{
  // The press on 218 that closes the block above is a press on an example, so the bar is carrying a figure
  // before anything is typed. Waiting for it here is what makes the check below a check: the write is
  // coalesced to the end of a gesture, so without this the typing cancels the press's write before it
  // lands and an empty bar would prove nothing about what typing takes off.
  await until(async () => await page.evaluate(() => location.hash) === '#match-list/218', 5000,
    'pressing an example figure did not reach the address');
  await page.fill('#cmin', '');
  await page.type('#cmin', '1750');
  const said = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
  assert.match(said, /If the number you typed is one of your own/,
    'nothing in the lookup is addressed to the reader who typed their own number');
  assert.match(said, /keeps nothing and sends nothing anywhere/, 'the page does not say where the number went');
  assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [[], []],
    'the number a reader typed was written down');
  // Nowhere includes the address bar, which is the one part of a page a browser does remember: Back, the
  // reopening of a closed tab and the bar's own suggestions all run on the addresses a page has been at.
  // The press on 218 above put that example figure there, and it was there a moment ago (see the wait at
  // the top of this block); typing takes it off and puts nothing back.
  await page.waitForTimeout(500);   // a write to the bar is coalesced to the end of a gesture: 300 ms
  assert.equal(await page.evaluate(() => location.hash), '#match-list',
    'the number a reader typed went into the address bar, where the browser remembers it');
  await page.click('a[href="#thread"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
  await page.click('a[href="#match-list"]');
  await page.waitForSelector('#cmin');
  assert.equal(await page.inputValue('#cmin'), '218', 'a number a reader typed came back to them on their return');
}

// The list leaves one question standing that it cannot answer: 2,600 cM fits a full sibling and a parent
// equally well, and no total separates them anywhere in the 1,112 cM the two recorded ranges share. The
// shape does. The card under the list draws both out of chapter 5's own meiosis, on the same published
// map — a parent and child matching along every chromosome end to end and nothing twice over, two
// siblings a patchwork with gaps and about a quarter of it doubled.
{
  const { SCP: TABLE } = await import('../js/shared-cm.js');
  const parent = TABLE.find(r => r.rel === 'Parent / child');
  const sibling = TABLE.find(r => r.rel === 'Full sibling');
  await page.waitForSelector('#shapes .shaperow');
  // The colour a bar paints where there is no match, resolved off a bar rather than named here: it is
  // the bar's own background colour, under the gradient.
  const gap = await page.$eval('#shapes .chrbar', b => getComputedStyle(b).backgroundColor);
  const read = async () => page.$$eval('#shapes .shaperow', rs => rs.map(r => ({
    name: r.querySelector('h4').textContent.trim(),
    bars: [...r.querySelectorAll('.chrbar')].map(b => getComputedStyle(b).backgroundImage),
    said: r.querySelector('.read').textContent.replace(/\s+/g, ' ').trim(),
  })));
  const first = await read();
  assert.equal(first.length, 2, `chapter 6's second card draws ${first.length} rows`);
  const [par, sib] = first;
  assert.match(par.name, /^A parent and child$/, `the first row is "${par.name}"`);
  assert.match(sib.name, /^Two full siblings$/, `the second row is "${sib.name}"`);
  for (const r of first) assert.equal(r.bars.length, 22, `${r.name} drew ${r.bars.length} chromosomes`);
  // A parent's row is one colour from end to end on every chromosome: no gap colour in it, and no hatch,
  // because none of it is shared twice over. That is the whole claim the row makes.
  for (const [i, bg] of par.bars.entries()) {
    assert.doesNotMatch(bg, /repeating-linear-gradient/, `the parent's chromosome ${i + 1} carries a hatch`);
    assert.ok(!bg.includes(gap), `the parent's chromosome ${i + 1} has a gap in it: ${bg}`);
  }
  assert.ok(sib.bars.filter(b => /repeating-linear-gradient/.test(b)).length > 5,
    'almost none of the siblings’ chromosomes carry the hatch that marks a doubled stretch');
  assert.ok(sib.bars.filter(b => b.includes(gap)).length > 5,
    'almost none of the siblings’ chromosomes have a gap in them');
  assert.match(par.said, /3,475 cM/, `the parent row's figure reads "${par.said.slice(0, 80)}"`);
  assert.match(par.said, /22 stretches/, 'the parent row does not say it is 22 stretches');
  assert.match(par.said, /None of it matches on both copies/, 'the parent row does not say nothing is doubled');
  assert.match(sib.said, /matches on both copies at once/, 'the sibling row does not say what the hatch is');
  const sibCm = Number(sib.said.match(/^([\d,]+) cM/)[1].replace(/,/g, ''));
  assert.ok(sibCm > sibling.min && sibCm < sibling.max,
    `the simulated pair shares ${sibCm} cM, outside what the project records for full siblings`);
  // And the card says where the overlap is, in the table's own figures. Which figures it names depends on
  // where the run landed: a pair inside the band the list above cannot tell apart gets the width of that
  // band, and a pair below it — about one run in fourteen, measured over 300 — is told the amount settles
  // it instead. Checking only for the first wording failed the whole suite on those runs.
  const says = (n) => n.toLocaleString('en-GB');
  const cardSays = async () => {
    const t = (await page.textContent('section.inst:has(#shapes) .read:not(.small)')).replace(/\s+/g, ' ');
    const cm = Number(t.match(/This pair shares ([\d,]+) cM/)[1].replace(/,/g, ''));
    const within = cm >= parent.min && cm <= parent.max;
    for (const n of within ? [parent.min, sibling.max, sibling.max - parent.min] : [parent.min, sibling.max]) {
      assert.ok(t.includes(says(n)), `the card does not name ${n} cM: ${t.slice(0, 200)}`);
    }
    if (within) {
      assert.match(t, /the amount settles nothing/, `a pair at ${cm} cM is inside the band: ${t.slice(0, 160)}`);
      assert.doesNotMatch(t, /does settle it/, `a pair at ${cm} cM is inside the band: ${t.slice(0, 160)}`);
    } else {
      assert.ok(cm < parent.min, `a pair at ${cm} cM is above the band, and the card says it is under it`);
      assert.match(t, /the amount does settle it/, `a pair at ${cm} cM is outside the band: ${t.slice(0, 160)}`);
    }
    return within;
  };
  let within = await cardSays();
  // "Another pair" is another run of the meiosis. The parent's row cannot move: there is nothing in it
  // to throw.
  const seen = new Set([sib.said]);
  for (let i = 0; i < 8; i++) {
    await page.click('#again-sib');
    const [p2, s2] = await read();
    assert.equal(p2.said, par.said, 'the parent row changed between runs, and there is nothing in it to change');
    seen.add(s2.said);
    within = (await cardSays()) || within;
  }
  assert.ok(seen.size > 1, '"Another pair" gave the same pair nine times: it is redrawing, not re-running');
  // Nine runs and not one of them inside the band would mean the engine no longer produces the overlap the
  // card is about: about 93 in 100 land there, so this is not a throw of the dice.
  assert.ok(within, 'none of nine simulated sibling pairs landed in the band the list above cannot resolve');
  // The list above hands off to it rather than closing the question itself.
  const closing = (await page.textContent('#lookup-out')).replace(/\s+/g, ' ');
  assert.doesNotMatch(closing, /nothing narrows it but the rest of a family/,
    'the list still says nothing narrows a figure, with the card that narrows one underneath it');
  assert.match(closing, /the shape of what is shared rather than the amount/,
    'the list does not point at the card that answers it');
}

// Walking forward through the chapters must not park the one you are on flush against the right edge of the
// rail, with the one before it cut in half: scrollIntoView stops as soon as the link is inside the box.
await page.click('a[href="#thread"]');
await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
for (const id of ['reading', 'one-letter', 'not-just-us', 'half-of-each', 'match-list', 'a-hair', 'a-face', 'your-own']) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i, id);
  const gap = await page.evaluate(i => {
    const a = document.querySelector(`.rail a[href="#${i}"]`);
    return document.querySelector('.rail-scroll').getBoundingClientRect().right - a.getBoundingClientRect().right;
  }, id);
  assert.ok(gap >= 8, `the rail parks chapter ${id} ${Math.round(gap)}px from its right edge`);
}

// The same, for a chapter opened from a link rather than from the bar — which is what a chapter address
// is for. The bar is laid out in the fallback font for the first frames, so the entry it parks on is
// parked against the wrong widths: at 390px a link straight to chapter 9 left its own entry hanging
// 31px past the right-hand edge of the bar, cut in half, with the whole bar scrolled short.
//
// In a context of its own each time, because the font has to be cold for the bug to exist at all. The
// page above has loaded this site dozens of times by now, so the web font is already in its memory and
// the first layout of the bar is in the real widths — which is the case that was never broken. Run on
// that page, this check passes with the fix taken straight back out again.
for (const id of ['your-own', 'a-face', 'match-list']) {
  const cold = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
  const coldPage = await cold.newPage();
  await coldPage.goto(base + '#' + id);
  await coldPage.waitForFunction(i => document.getElementById('stage').dataset.chapter === i, id);
  await coldPage.evaluate(() => document.fonts.ready);
  await until(async () => (await coldPage.evaluate(i => {
    const a = document.querySelector(`.rail a[href="#${i}"]`);
    return document.querySelector('.rail-scroll').getBoundingClientRect().right - a.getBoundingClientRect().right;
  }, id)) >= 8, 5000, `opened straight from a link, the bar cuts chapter ${id}'s own entry off`);
  await cold.close();
}

// Typography, read off the page rather than out of the source, so a comment cannot set it off and a
// chapter cannot quietly drift. The piece is set with curly apostrophes — there were fifty-odd of them
// against nine straight ones, all in chapters 6, 7 and 8 — and a degree sign is spaced from its number
// everywhere but one line. Both are a visible wobble in a piece whose whole claim is care.
for (const id of ids) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i, id);
  const said = (await page.textContent('#stage')).replace(/\s+/g, ' ');
  assert.deepEqual([...said.matchAll(/.{0,30}'.{0,20}/g)].map(m => m[0]), [],
    `chapter ${id} prints a straight apostrophe`);
  // 360° in chapter 9 is a product name and takes no space; a temperature does.
  assert.deepEqual([...said.matchAll(/.{0,20}[0-9]°C.{0,10}/g)].map(m => m[0]), [],
    `chapter ${id} prints a degree sign jammed against its number`);
}

// Chapters 1, 2 and 3 named no other chapter anywhere in them, so the first third of the piece was three
// standalone exhibits and the argument only began at chapter 4. Chapter 8 skipped over chapter 7 in both
// the places it looked back. Every chapter from the third on hands back to one before it now, by number
// or as "the next chapter", the way chapter 5 does. (Chapters 1 and 2 are left as they are: chapter 1's
// first sentence is a question with the owner.)
for (const [id, n] of [['one-letter', 3], ['not-just-us', 4], ['half-of-each', 5], ['match-list', 6],
  ['a-hair', 7], ['a-face', 8], ['your-own', 9]]) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i, id);
  const said = (await page.textContent('#stage')).replace(/\s+/g, ' ');
  assert.match(said, /[Cc]hapter \d|next chapter|chapter before|last chapter/,
    `chapter ${n} names no other chapter: it stands on its own`);
  const named = [...said.matchAll(/[Cc]hapter (\d)/g)].map(m => Number(m[1]));
  assert.ok(named.every(k => k !== n), `chapter ${n} refers to itself by number`);
  // The three seams this round added, read off the page rather than the source.
  if (id === 'one-letter') assert.ok(named.includes(2), 'chapter 3 re-teaches chapter 2 without naming it');
  if (id === 'a-face') assert.ok(named.includes(7), 'chapter 8 steps over chapter 7 on its way to chapter 6');
}

// And those mentions are links. There was no link between chapters anywhere in the piece: a reader on
// chapter 9 told that chapter 6's arithmetic lands here had to find the bar, scroll it sideways, find
// six and come back by hand. Chapter 9's opening sentence names all eight chapters before it, which in
// eight links is the contents page the piece never had.
{
  await page.click('a[href="#your-own"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'your-own'
    && document.querySelector('#stage h2'));
  const recap = await page.evaluate(() =>
    [...document.querySelectorAll('.intro .chapref')].map(a => `${a.getAttribute('href')} ${a.textContent}`));
  assert.deepEqual(recap, ['#thread a molecule', '#reading a code', '#one-letter a variant',
    '#not-just-us a species', '#half-of-each a meiosis', '#match-list a match list', '#a-hair a hair',
    '#a-face a face'], "chapter 9's opening sentence does not link the eight chapters it names");
  // A mention inside a sentence must not be dressed as a link out to a paper: those are the small quiet
  // ones under a fact, and telling the two apart is the whole reason .chapref exists.
  const inks = await page.evaluate(() => ({
    inText: getComputedStyle(document.querySelector('#stage .chapref')).color,
    toPaper: getComputedStyle(document.querySelector('#stage .src a')).color,
  }));
  assert.notEqual(inks.inText, inks.toPaper, 'an in-text chapter link is drawn like a link out to a paper');
  // And it goes where it says. Scrolled down, so the chapter it opens has to come up at its own top.
  await page.evaluate(() => scrollTo(0, 2000));
  await page.click('#stage .intro a[href="#match-list"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'match-list'
    && document.querySelector('#cmin'));
  assert.equal(await page.evaluate(() => Math.round(scrollY)), 0,
    'a chapter opened from a mention in the prose did not start at its top');
}
{
  await page.click('a[href="#reading"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'reading');
  const intro = (await page.textContent('.intro')).replace(/\s+/g, ' ');
  assert.match(intro, /sickle-cell change/,
    `chapter 2's intro gives no reason to care which gene this is: ${intro}`);
}

// All nine chapters shared one page title, "Four Letters": nine identical tabs, nine identical entries in
// the history, and a chapter saved to a reading list under the name of the whole site. A reader being read
// to heard nothing at all when the chapter changed. (WCAG 2.2 SC 2.4.2 Page Titled, level A — in a
// hash-routed app the chapter on screen is the page.)
const titles = new Set();
for (const [id, name] of [['thread', 'The thread'], ['reading', 'Reading it'], ['one-letter', 'One letter'],
  ['not-just-us', 'Not just us'], ['half-of-each', 'Half of each'], ['match-list', 'The match list'],
  ['a-hair', 'What a hair can say'], ['a-face', 'The face it won\u2019t give you'], ['your-own', 'Your own']]) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i, id);
  const got = await page.title();
  assert.equal(got, `${name} — Four Letters`, `the page title while chapter ${id} is on screen`);
  titles.add(got);
}
assert.equal(titles.size, 9, 'two chapters answer to the same page title');

// The skip link is the one control on the page built for keyboard users, and its target is a fragment like
// every other: while it pointed at an id the router did not know, pressing it threw the reader back to
// chapter 1 and left that id in the address bar.
await page.click('a[href="#a-hair"]');
await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'a-hair');
await page.evaluate(() => document.querySelector('.skip').focus());
await page.keyboard.press('Enter');
await page.waitForFunction(() => location.hash === '#a-hair', null, { timeout: 5000 }).catch(() => {});
assert.equal(await page.evaluate(() => document.getElementById('stage').dataset.chapter), 'a-hair',
  'the skip link threw the reader out of the chapter they were in');
assert.equal(await page.evaluate(() => document.activeElement.id), 'main',
  'the skip link did not put focus on the chapter');
assert.equal(await page.evaluate(() => location.hash), '#a-hair',
  'the skip link left its own target in the address bar');

// Tapping the chapter you are already on in the bar used to do nothing: the address does not change, so no
// hashchange fires, and show() takes its "already on screen" exit anyway. Six of the nine chapters are five
// to nine and a half screens tall at 390x844 and the bar is the only control always within reach. Driven
// with a real touchscreen tap, because a driver click scrolls the target into view on its own and would
// pass whatever the page did.
for (const id of ['match-list', 'your-own']) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i, id);
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
  await until(async () => (await page.evaluate(() => scrollY)) > 2000, 5000, `${id} is not tall enough to test this`);
  const at = await page.evaluate(i => {
    const r = document.querySelector(`#rail a[data-id="${i}"]`).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, id);
  await page.touchscreen.tap(at.x, at.y);
  await until(async () => (await page.evaluate(() => scrollY)) === 0, 8000,
    `tapping ${id} in the bar while already in ${id} did not go back to the top of it`);
  assert.equal(await page.evaluate(() => location.hash), '#' + id,
    `tapping the current chapter in the bar changed the address`);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'main',
    `tapping the current chapter in the bar did not put focus on the chapter`);
}

// And a held modifier still belongs to the browser. The handler above answers every click on the entry for
// the chapter on screen, so a ctrl- or cmd-click on it stopped opening a new tab: the one entry in the bar
// that could not be opened in a tab of its own was the chapter you were reading. Every other entry could.
{
  // Clicks the current chapter's entry, says whether the browser opened a tab for it, and closes any it did.
  const newTab = async (how, expect) => {
    await page.click('#rail a[data-id="match-list"]', how);
    // Wait for a tab if one is expected, and give one that should not come a moment to turn up anyway.
    if (expect) { try { await ctx.waitForEvent('page', { timeout: 8000 }); } catch { /* none came */ } }
    else { await page.waitForTimeout(800); }
    const extra = ctx.pages().filter(p => p !== page);
    for (const p of extra) await p.close();
    return extra.length > 0;
  };
  await page.goto(base + '#match-list');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'match-list'
    && document.querySelector('#stage h2'));
  assert.equal(await newTab({ modifiers: ['Control'] }, true), true,
    'ctrl-clicking the chapter you are on in the bar no longer opens it in a tab of its own');
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
  await until(async () => (await page.evaluate(() => scrollY)) > 2000, 5000, 'chapter 6 is not tall enough');
  assert.equal(await newTab({}, false), false, 'a plain click on the current chapter opened a tab of its own');
  await until(async () => (await page.evaluate(() => scrollY)) === 0, 8000,
    'a plain click on the current chapter stopped taking the reader back to the top of it');
}

// An address that names no chapter opens chapter 1, which is the right thing to show — but the bar kept the
// junk, so a mistyped link was re-shared still broken. A capital letter or a trailing slash is read through.
await page.goto(base + '#A-Face');
await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'a-face');
assert.equal(await page.evaluate(() => location.hash), '#a-face', 'a capitalised address was not read through');
await page.goto(base + '#nonsense');
await page.waitForFunction(() => location.hash === '#a-face', null, { timeout: 5000 }).catch(() => {});
assert.equal(await page.evaluate(() => document.getElementById('stage').dataset.chapter), 'a-face',
  'an address naming no chapter took the reader out of the chapter they were in');
assert.equal(await page.evaluate(() => location.hash), '#a-face', 'an unknown address stayed in the bar');
// And opened cold on one: replaceState puts the junk in the bar without firing a hashchange, so the reload
// is the first thing the router sees.
await page.evaluate(() => history.replaceState(null, '', '#nonsense'));
await page.reload();
await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
assert.equal(await page.evaluate(() => location.hash), '#thread',
  'opened cold on an unknown address, the bar still says something the page is not showing');

// Chapter addresses worked, but nothing inside a chapter had one: a link could land somebody on chapter 7
// and not on the thing you were looking at. The address now takes a second part after the chapter name
// for the two instruments that have a setting worth sending — chapter 7's evidence picker and chapter 6's
// shared-DNA box. It is written with replaceState, so Back still means the chapter before and a drag of
// the slider does not fill the history up. The other seven chapters are left alone.
{
  const hash = () => page.evaluate(() => location.hash);
  // A fragment-only goto keeps the document, so a cold open has to be a reload.
  const open = async (at, ready) => { await page.goto(base + at); await page.reload(); await page.waitForSelector(ready); };

  await open('#a-hair/petrous', '.evcard h4');
  assert.equal(await page.textContent('.evcard h4'), 'The petrous bone, buried 40 years',
    'a link naming a piece of evidence did not open chapter 7 on it');
  assert.equal(await page.$eval('[data-i="petrous"]', e => e.getAttribute('aria-pressed')), 'true',
    'the thing a link named is not the one shown as picked');
  assert.equal(await hash(), '#a-hair/petrous', 'the address lost the thing it named');

  // Picking another one puts it in the bar, without a history entry per press.
  const before = await page.evaluate(() => history.length);
  await page.click('[data-i="gum"]');
  await until(async () => await hash() === '#a-hair/gum', 5000, 'picking a thing did not reach the address');
  assert.equal(await page.textContent('.evcard h4'), 'Chewed gum', 'the card did not follow the press');
  assert.equal(await page.evaluate(() => history.length), before,
    'picking a thing in chapter 7 left a history entry behind');

  // A setting the chapter does not know — mistyped, or kept from an older version — opens the default
  // and is tidied out of the bar rather than left there to be re-shared still wrong.
  await open('#a-hair/nonsense', '.evcard h4');
  await until(async () => await hash() === '#a-hair', 5000, 'junk after the chapter name stayed in the bar');
  assert.equal(await page.$eval('[data-i="hair-wgs"]', e => e.getAttribute('aria-pressed')), 'true',
    'an address naming nothing this chapter has did not open the chapter\u2019s own default');

  // A capital letter is read through the chapter name and the setting survives it.
  await open('#A-Hair/femur', '.evcard h4');
  assert.equal(await page.textContent('.evcard h4'), 'A femur, buried 20 years',
    'a capitalised chapter name lost the setting after it');
  await until(async () => await hash() === '#a-hair/femur', 5000, 'the capitalised address was not read through');

  // Chapter 6, the same way, but for its six example figures only. The box there is the one place on the
  // site where anybody might put a number of their own in, and the line under the answer says the number
  // went nowhere. The address bar is not nowhere: a browser remembers the addresses a page has been at,
  // for Back, for reopening a closed tab and for the bar's own suggestions. So an example figure may go
  // there, because that is a picture worth sending, and a figure a reader typed or dragged to may not.
  await open('#match-list/1500', '#cmin');
  assert.equal(await page.inputValue('#cmin'), '1500', 'a link naming an example figure did not open chapter 6 on it');
  assert.equal(await page.inputValue('#cmrange'), '1500', 'the slider did not open on the figure the link named');
  assert.equal((await page.$$('.relrow')).length, 3, 'the answer is not the one the link asked for');
  assert.equal(await hash(), '#match-list/1500', 'the address lost the example figure it named');

  // A figure that is not one of the six — off the ends of the scale, typed into the bar by hand, or kept
  // from an older version — opens the chapter's own 218 cM and comes out of the bar, and so does junk.
  for (const at of ['#match-list/99999', '#match-list/911', '#match-list/nonsense']) {
    await open(at, '#cmin');
    await until(async () => await hash() === '#match-list', 5000,
      `${at} left something after the chapter name that is not one of the six examples`);
    assert.equal(await page.inputValue('#cmin'), '218',
      `${at} did not open the chapter\u2019s own figure`);
  }

  // Pressing the examples puts them in the bar, without a history entry per press.
  {
    const h0 = await page.evaluate(() => history.length);
    await page.click('#lookup [data-cm="866"]');
    await until(async () => await hash() === '#match-list/866', 5000,
      'pressing an example figure did not reach the address');
    await page.click('#lookup [data-cm="73"]');
    await until(async () => await hash() === '#match-list/73', 5000,
      'pressing a second example figure did not reach the address');
    assert.equal(await page.evaluate(() => history.length), h0,
      'pressing the example figures left history entries behind');
  }

  // A figure typed into the box does not, and it takes the example that was in the bar off on its way.
  await page.fill('#cmin', '1234');
  await until(async () => await hash() === '#match-list', 5000,
    'typing a figure did not take the example figure out of the address');
  await page.waitForTimeout(500);   // the writes are coalesced to the end of a gesture: 300 ms
  assert.equal(await hash(), '#match-list', 'a figure typed into the box reached the address');
  assert.equal(await page.inputValue('#cmin'), '1234', 'the box lost the figure that was typed into it');

  // Nor does a drag of the slider, however far it is dragged, and the history stays where it was.
  {
    await page.click('#lookup [data-cm="400"]');
    await until(async () => await hash() === '#match-list/400', 5000,
      'pressing an example figure did not reach the address');
    const h0 = await page.evaluate(() => history.length);
    for (let v = 100; v < 900; v += 20) {
      await page.$eval('#cmrange', (el, x) => {
        el.value = String(x); el.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    }
    await until(async () => await hash() === '#match-list', 5000,
      'dragging the slider did not take the example figure out of the address');
    await page.waitForTimeout(500);
    assert.equal(await hash(), '#match-list', 'a figure the slider was dragged to reached the address');
    assert.equal(await page.inputValue('#cmin'), '880', 'the box did not follow the slider');
    assert.equal(await page.evaluate(() => history.length), h0,
      'dragging the slider filled the history with entries');
  }

  // The skip link puts a fragment that names no chapter in the bar. Putting the chapter's address back
  // must put the setting back with it, or jumping to the content throws away what you were looking at.
  await page.click('#lookup [data-cm="2613"]');
  await until(async () => await hash() === '#match-list/2613', 5000,
    'pressing an example figure did not reach the address');
  await page.evaluate(() => { location.hash = '#main'; });
  await until(async () => await hash() === '#match-list/2613', 5000, 'the skip link wiped the setting');
  assert.equal(await page.inputValue('#cmin'), '2613', 'the skip link moved the instrument');

  // A link into the chapter already on screen, set to something else, is a request to see that setting.
  await page.evaluate(() => { location.hash = '#match-list/73'; });
  await until(async () => await page.inputValue('#cmin') === '73', 5000,
    'a link into the chapter on screen did not take it to the figure it named');
  assert.equal(await hash(), '#match-list/73', 'the address did not keep the figure the link named');

  // Leaving takes the setting with it, and the seven chapters with no setting never gain one.
  for (const id of ['thread', 'reading', 'one-letter', 'not-just-us', 'half-of-each', 'a-face', 'your-own']) {
    await page.click(`a[href="#${id}"]`);
    await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i
      && document.querySelector('#stage h2'), id);
    assert.equal(await hash(), '#' + id, `chapter ${id} put something after its own name in the address`);
  }

  // Nor do they keep one that arrives. The router used to read "#thread/zzz" as naming no chapter at all
  // and put "#thread" back in the bar; once the part after the slash became a chapter's own business, a
  // chapter that has no settings had nothing to say about it and the junk stayed there to be re-shared.
  for (const [at, want] of [['#thread/zzz', '#thread'], ['#reading/9/9', '#reading']]) {
    await open(at, '#stage h2');
    await until(async () => await hash() === want, 5000,
      `${at} left what came after the chapter's name in the bar`);
    assert.equal(await page.evaluate(() => document.getElementById('stage').dataset.chapter),
      want.slice(1), `${at} did not open the chapter it names`);
  }

  // A chapter that does not load offers Try again. The address still names what the reader asked for, so
  // the second go has to ask for the same thing: it used to come back on the chapter's own default and
  // take the thing the link named out of the bar on the way.
  {
    const cold = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await cold.newPage();
    await p.route('**/js/chapters/a-hair.js', r => r.abort());
    await p.goto(base + '#a-hair/petrous');
    await p.waitForSelector('#retry');
    await p.unroute('**/js/chapters/a-hair.js');
    await p.click('#retry');
    await p.waitForSelector('.evcard h4');
    assert.equal(await p.$eval('[data-i="petrous"]', e => e.getAttribute('aria-pressed')), 'true',
      'Try again opened the chapter on its own default, not on the thing the link named');
    assert.equal(await p.evaluate(() => location.hash), '#a-hair/petrous',
      'Try again took the thing the link named out of the address');
    await cold.close();
  }
}

// Leaving a chapter has to stop it. Five of the nine export a named leave(); the shell only ever used the
// function mount() returned, so those five never ran, and chapter 9 went on repainting its own detached
// canvas on every resize for the rest of the visit. Walk all nine forwards and back, then prove it stops.
const settle = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
// A smooth scroll outlasts two frames: wait until the page has stopped moving.
const stillScrolling = () => page.waitForFunction(() => new Promise(done => {
  let last = -1, same = 0;
  const tick = () => {
    if (Math.round(scrollY) === last) same++; else { same = 0; last = Math.round(scrollY); }
    if (same > 4) done(true); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}), null, { timeout: 5000 });
for (const id of [...ids, ...[...ids].reverse()]) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i
    && document.querySelector('#stage h2'), id);
}
await page.click('a[href="#your-own"]');
await page.waitForSelector('#gcanvas');
await page.click('a[href="#reading"]');
await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'reading');
await page.evaluate(() => { window.__detachedPaints = []; });
for (const width of [360, 420, 390]) {
  await page.setViewportSize({ width, height: 844 });
  await settle();
}
assert.deepEqual(await page.evaluate(() => window.__detachedPaints), [],
  'a chapter that has been left is still drawing: its cleanup never ran');

// A listener on a media query outlives the page, not the chapter: it is hung on an object the chapter
// made, and nothing takes it off when the chapter goes. Chapter 1 keeps one, to notice a reader turning
// motion off while it is open, and chapter 6 keeps one to notice a phone being turned, which is when its
// slider and its example figures change places. Walk in and out of both twenty times and the count has to
// come back to where it started, or every visit leaves another copy behind for the rest of the session.
await page.evaluate(() => {
  window.__mqListeners = 0;
  const proto = Object.getPrototypeOf(matchMedia('(min-width: 1px)'));
  const add = proto.addEventListener, drop = proto.removeEventListener;
  proto.addEventListener = function (...a) { window.__mqListeners++; return add.apply(this, a); };
  proto.removeEventListener = function (...a) { window.__mqListeners--; return drop.apply(this, a); };
});
for (let visit = 0; visit < 20; visit++) {
  for (const id of ['thread', 'match-list']) {
    await page.click(`a[href="#${id}"]`);
    await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i
      && document.querySelector('#stage h2'), id);
  }
}
// Leave the last of the twenty behind too: the chapter still on screen is allowed to be holding its own.
await page.click('a[href="#reading"]');
await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'reading'
  && document.querySelector('#stage h2'));
assert.equal(await page.evaluate(() => window.__mqListeners), 0,
  'twenty visits to chapters 1 and 6 left listeners on a media query behind');

// And a chapter opened from the rail starts at its own top: the rail is sticky, so reading one to the end
// and tapping the next used to open it thousands of pixels in, with its heading and intro off the top.
for (const [from, to] of [['match-list', 'a-face'], ['your-own', 'thread'], ['a-hair', 'not-just-us']]) {
  await page.click(`a[href="#${from}"]`);
  await page.waitForFunction(f => document.getElementById('stage').dataset.chapter === f, from);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await settle();
  assert.ok(await page.evaluate(() => scrollY) > 100, `chapter ${from} is too short to prove anything`);
  await page.click(`a[href="#${to}"]`);
  await page.waitForFunction(t => document.getElementById('stage').dataset.chapter === t, to);
  await settle();
  assert.equal(await page.evaluate(() => Math.round(scrollY)), 0,
    `opened from the foot of ${from}, chapter ${to} did not start at its top`);
}

// A chapter used to end at its sources line and then the site footer: the only way to the next one was to
// scroll a whole chapter back to the top and work a sideways strip nearly nine hundred pixels wider than a
// phone screen. The shell draws a way onward at the foot of every chapter out of its own chapter list.
{
  const names = ['1. The thread', '2. Reading it', '3. One letter', '4. Not just us', '5. Half of each',
    '6. The match list', '7. What a hair can say', '8. The face it won\u2019t give you', '9. Your own'];
  for (const [i, id] of ids.entries()) {
    await page.click(`a[href="#${id}"]`);
    await page.waitForFunction(c => document.getElementById('stage').dataset.chapter === c, id);
    const feet = await page.evaluate(() => [...document.querySelectorAll('#onward a')].map(a => ({
      cls: a.className, text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'),
      // It has to be at the foot of the chapter, under everything the chapter drew, not beside it.
      below: a.getBoundingClientRect().top > document.getElementById('stage').getBoundingClientRect().bottom - 1,
    })));
    const next = feet.find(f => f.cls === 'onward-next');
    const prev = feet.find(f => f.cls === 'onward-prev');
    assert.ok(next, `chapter ${i + 1} has no way onward at its foot`);
    assert.ok(feet.every(f => f.below), `chapter ${i + 1}'s way onward is not below the chapter`);
    if (i === ids.length - 1) {
      // The last chapter is the recap, so its way on is back to the first rather than nothing at all.
      assert.equal(next.text, `Start again — ${names[0]}`);
      assert.equal(next.href, '#thread');
    } else {
      assert.equal(next.text, `Next — ${names[i + 1]}`, `chapter ${i + 1}'s next link`);
      assert.equal(next.href, `#${ids[i + 1]}`);
    }
    if (i === 0) assert.equal(prev, undefined, 'chapter 1 offers a previous chapter');
    else {
      assert.equal(prev.text, `Previous — ${names[i - 1]}`, `chapter ${i + 1}'s previous link`);
      assert.equal(prev.href, `#${ids[i - 1]}`);
    }
  }
  // And it works: pressing it from the foot of one chapter opens the next one at its own top.
  await page.click('a[href="#not-just-us"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'not-just-us');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await settle();
  await page.click('#onward .onward-next');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'half-of-each');
  await settle();
  assert.equal(await page.evaluate(() => Math.round(scrollY)), 0,
    'the way onward opened the next chapter part way down');
}

// The words the piece teaches are defined once, in prose, in the chapter they first turn up in — and a
// chapter address is a link somebody sends, so a reader could land on chapter 6 and meet "centimorgans"
// with the definition four chapters behind them and nothing to look it up in. The word is marked now and
// the definition opens in place. It must work for a finger and for a keyboard, it must say what it is to
// a reader being read to, and on a phone it must move nothing on the page.
{
  await page.setViewportSize({ width: 390, height: 844 });
  const marked = {};
  for (const id of ids) {
    await page.click(`a[href="#${id}"]`);
    await page.waitForFunction(c => document.getElementById('stage').dataset.chapter === c
      && document.querySelector('#stage h2'), id);
    marked[id] = await page.evaluate(() => [...document.querySelectorAll('#stage .term')].map(t => ({
      word: t.querySelector('.termword').textContent,
      key: t.querySelector('.termdef').id.replace(/^def-/, ''),
      said: t.querySelector('.termword').getAttribute('aria-describedby'),
      role: t.querySelector('.termword').getAttribute('role'),
      focusable: t.querySelector('.termword').tabIndex === 0,
      shut: getComputedStyle(t.querySelector('.termdef')).display === 'none',
    })));
  }
  const all = Object.values(marked).flat();
  // Every word in the list is used, and every mark names a word in the list.
  assert.deepEqual([...new Set(all.map(t => t.key))].sort(), Object.keys(TERMS).sort(),
    'a word the piece defines is marked nowhere, or a mark names a word that is not defined');
  for (const t of all) {
    assert.equal(t.role, 'button', `"${t.word}" cannot be pressed`);
    assert.equal(t.focusable, true, `"${t.word}" cannot be reached by keyboard`);
    assert.equal(t.said, `def-${t.key}`, `"${t.word}" is not described by its own definition`);
    assert.equal(t.shut, true, `"${t.word}" starts with its definition already open`);
  }
  // Twice in one chapter would be two elements with one id, and the second would describe the first.
  for (const [id, ts] of Object.entries(marked)) {
    assert.equal(new Set(ts.map(t => t.key)).size, ts.length, `chapter ${id} marks one word twice`);
  }

  // Chapter 6's own: the one the question is actually asked about.
  await page.click('a[href="#match-list"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'match-list'
    && document.querySelector('.term'));
  const where = () => page.evaluate(() => {
    const t = document.querySelector('#stage .term');
    const def = t.querySelector('.termdef');
    const box = def.getBoundingClientRect();
    return {
      open: getComputedStyle(def).display !== 'none',
      says: t.querySelector('.termword').getAttribute('aria-expanded'),
      // Where the sentence under the marked word sits: opening a definition must not move it.
      below: Math.round(document.querySelector('#stage section').getBoundingClientRect().top),
      inside: box.left >= -0.5 && box.right <= innerWidth + 0.5,
      text: def.textContent.trim(),
    };
  });
  const before = await where();
  assert.equal(before.open, false);
  await page.click('#stage .termword');
  await settle();
  let now = await where();
  assert.equal(now.open, true, 'tapping a marked word opened nothing');
  assert.equal(now.says, 'true', 'the marked word does not say it is open');
  assert.equal(now.text, TERMS.centimorgan, 'the definition is not the one the registry holds');
  assert.equal(now.below, before.below, 'opening a definition moved the page under it');
  assert.equal(now.inside, true, 'the definition hangs off the side of a 390px screen');
  // Escape puts it away and leaves you on the word.
  await page.keyboard.press('Escape');
  await settle();
  now = await where();
  assert.equal(now.open, false, 'Escape did not close the definition');
  assert.equal(await page.evaluate(() => document.activeElement?.className), 'termword',
    'Escape left the reader nowhere');
  // And a keyboard opens it: Enter, then Space, on the word the Tab key reached.
  for (const key of ['Enter', ' ']) {
    await page.keyboard.press(key);
    await settle();
    assert.equal((await where()).open, true, `${key === ' ' ? 'Space' : key} did not open the definition`);
    await page.keyboard.press(key);
    await settle();
    assert.equal((await where()).open, false, `${key === ' ' ? 'Space' : key} did not close it again`);
  }
  // A press anywhere else puts it away.
  await page.click('#stage .termword');
  await settle();
  await page.click('#stage h2');
  await settle();
  assert.equal((await where()).open, false, 'the definition stayed open after a press elsewhere');
  // Near the right-hand edge of a phone it is nudged back on screen rather than cut off by overflow.
  await page.click('a[href="#a-hair"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'a-hair'
    && document.querySelectorAll('.term').length > 2);
  const edges = await page.evaluate(async () => {
    const out = [];
    for (const t of document.querySelectorAll('#stage .term')) {
      t.querySelector('.termword').click();
      await new Promise(r => requestAnimationFrame(r));
      const b = t.querySelector('.termdef').getBoundingClientRect();
      out.push([t.querySelector('.termword').textContent, Math.round(b.left), Math.round(b.right)]);
      t.querySelector('.termword').click();
    }
    return out;
  });
  for (const [word, left, right] of edges) {
    assert.ok(left >= 0 && right <= 390, `"${word}" opens its definition from ${left} to ${right} on a 390px screen`);
  }
}

// Nothing a reader could see said how many chapters there were, which one they were in, or how much of
// the one they were in was left. Three answers: a count in the opening lines, a position readout in the
// bar, and a line along the bottom of the bar that follows how far down the chapter you are.
{
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal((await page.textContent('#howmany')).trim(), `${['no', 'one', 'two', 'three', 'four',
    'five', 'six', 'seven', 'eight', 'nine'][ids.length]} chapters, in order.`
    .replace(/^./, c => c.toUpperCase()), 'the opening lines do not say how many chapters there are');

  for (const [i, id] of ids.entries()) {
    await page.click(`a[href="#${id}"]`);
    await page.waitForFunction(c => document.getElementById('stage').dataset.chapter === c, id);
    assert.equal((await page.textContent('#rail-at')).trim(), `${i + 1} of ${ids.length}`,
      `the bar does not say where chapter ${i + 1} is in the nine`);
  }

  // The bar is wider than the screen and says so at whichever edge has more beyond it.
  await page.click('a[href="#thread"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
  await settle();
  const ends = () => page.evaluate(() => {
    const el = document.querySelector('.rail-scroll');
    return { left: el.classList.contains('more-left'), right: el.classList.contains('more-right'),
      over: el.scrollWidth > el.clientWidth + 1 };
  });
  let edge = await ends();
  assert.ok(edge.over, 'the chapter bar fits a 390px screen, so this check proves nothing');
  assert.deepEqual([edge.left, edge.right], [false, true], 'the bar at chapter 1 does not fade its right edge');
  await page.click('a[href="#your-own"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'your-own');
  await settle();
  edge = await ends();
  assert.deepEqual([edge.left, edge.right], [true, false], 'the bar at chapter 9 does not fade its left edge');

  // And the line under the bar. Chapter 6 is several screens tall on a phone.
  await page.click('a[href="#match-list"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'match-list'
    && document.querySelector('#stage h2'));
  await settle();
  const line = () => page.evaluate(() => {
    const el = document.getElementById('rail-progress');
    const r = el.getBoundingClientRect();
    return { hidden: el.hidden, at: parseFloat(getComputedStyle(el).getPropertyValue('--at')),
      onScreen: r.top >= 0 && r.bottom <= innerHeight };
  });
  let bar = await line();
  assert.equal(bar.hidden, false, 'chapter 6 shows no progress line');
  assert.ok(bar.at < 2, `at the top of chapter 6 the progress line is already ${bar.at}% along`);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await settle();
  bar = await line();
  assert.ok(bar.at > 98, `at the foot of chapter 6 the progress line reached only ${bar.at}%`);
  assert.equal(bar.onScreen, true, 'the progress line is not on screen at the foot of a chapter');
  await page.evaluate(() => scrollTo(0, 0));
  await settle();
}

// Pressing a control must not throw focus away. Four chapters redrew the block the pressed control sat
// in, so focus landed on BODY and a reader working by keyboard had to tab from the top of the page again
// after every step of a nine-step walkthrough.
for (const [id, sel] of [
  ['match-list', '#next'], ['match-list', '[data-s="3"]'],
  ['a-face', '[data-tr="hair"]'], ['a-face', '#hl'],
  ['a-hair', '[data-i="gum"]'], ['a-hair', '[data-t="0"]'], ['a-hair', '[data-l="0"]'],
  ['a-hair', '[data-y="0"]'], ['a-hair', '.hgc'],
  ['your-own', '[data-t="wgs"]'], ['your-own', '[data-k="4"]'],
  ['not-just-us', '.opt'],
]) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(([i, s]) => document.getElementById('stage').dataset.chapter === i
    && document.querySelector(s), [id, sel]);
  await page.evaluate(s => document.querySelector(s).focus(), sel);
  await page.keyboard.press('Enter');
  await settle();
  const where = await page.evaluate(() => {
    const a = document.activeElement;
    return { tag: a.tagName, inStage: document.getElementById('stage').contains(a) };
  });
  assert.equal(where.inStage, true,
    `pressing ${sel} in chapter ${id} dropped focus to ${where.tag}`);
}

// A reader who has asked their machine for no motion must not be given an animated scroll. The CSS block
// for that setting zeroes animation and transition durations only; a JavaScript scrollIntoView is governed
// by its own `behavior` argument, so chapter 3's jump to the variant card ran its full animated scroll
// whatever the setting said. Chapter 1 already reads the query for its spin and its unzip.
await page.addInitScript(() => {
  window.__scrollBehaviours = [];
  const real = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (opts) {
    window.__scrollBehaviours.push(typeof opts === 'object' ? opts?.behavior ?? 'auto' : 'auto');
    return real.call(this, opts);
  };
});
for (const [setting, banned] of [['reduce', 'smooth'], ['no-preference', null]]) {
  await page.emulateMedia({ reducedMotion: setting });
  await page.goto(base + '#one-letter');
  await page.reload();     // a goto that only changes the fragment keeps the document, and the stub with it
  await page.waitForSelector('.vrow');
  await page.evaluate(() => { window.__scrollBehaviours = []; });
  await page.click('.vrow[data-rs="rs334"]');
  await settle();
  const used = await page.evaluate(() => window.__scrollBehaviours);
  assert.ok(used.length, 'chapter 3 did not bring the card it had just filled into view');
  if (banned) assert.ok(!used.includes(banned),
    `with motion turned off, chapter 3 still scrolled with behavior '${banned}'`);
  else assert.ok(used.includes('smooth'),
    'with motion allowed, chapter 3 stopped scrolling smoothly to the card');
}
// And a reader who turns the setting on part-way through has to be heard too: chapter 1 read the query
// once, at mount, so the molecule went on spinning for the rest of the visit.
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.goto(base + '#thread');
await page.reload();
await page.waitForSelector('#thread-canvas');
const frame = () => page.evaluate(() => new Promise(r =>
  requestAnimationFrame(() => requestAnimationFrame(() => r(document.querySelector('#thread-canvas').toDataURL())))));
const apart = async () => {
  const a = await frame();
  await page.waitForTimeout(250);
  return a !== await frame();
};
assert.equal(await apart(), true, 'chapter 1 is not spinning, so this check proves nothing');
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.waitForTimeout(250);
assert.equal(await apart(), false,
  'chapter 1 kept spinning after the reader turned motion off part-way through');
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.waitForTimeout(250);
assert.equal(await apart(), true, 'chapter 1 never started again after motion was turned back on');

// Every word chapter 1 prints on its drawing has to be inside the drawing. "Show the measurements" sized
// its type by pixels-per-nanometre rather than by the screen, so on a phone it printed "one tu…" and
// "10.5 le…" in about 50px type cut off by the edge of the card, and put the 2 nm bar — the chapter's
// headline figure — 21px below the bottom of the canvas with its caption 98px below that.
await page.addInitScript(() => {
  window.__words = [];
  const real = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
    const m = this.getTransform();
    const w = this.measureText(text).width;
    const size = parseFloat(this.font.match(/([\d.]+)px/)?.[1] ?? '16');
    const left = this.textAlign === 'right' ? x - w : this.textAlign === 'center' ? x - w / 2 : x;
    const at = (px, py) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f];
    window.__words.push({
      text,
      size: size * m.a / (this.canvas.width / this.canvas.clientWidth),
      corners: [at(left, y - size), at(left + w, y - size), at(left, y + size * 0.3), at(left + w, y + size * 0.3)],
      frame: [this.canvas.width, this.canvas.height],
    });
    return real.call(this, text, x, y, ...rest);
  };
});
for (const width of [320, 390, 1280]) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(base + '#thread');
  await page.reload();
  await page.waitForSelector('#thread-canvas');
  await page.evaluate(() => {
    window.__words = [];
    document.querySelector('#thread-labels').click();
  });
  await settle();
  const words = await page.evaluate(() => window.__words);
  const measures = words.filter(w => /nm|turn|letters/.test(w.text)).map(w => w.text);
  for (const want of ['2 nm across', 'one turn', '10.5 letters', '0.34 nm']) {
    assert.ok(measures.includes(want), `at ${width}px the drawing never printed "${want}"`);
  }
  for (const w of words) {
    for (const [cx, cy] of w.corners) {
      assert.ok(cx >= 0 && cx <= w.frame[0] && cy >= 0 && cy <= w.frame[1],
        `at ${width}px "${w.text}" is drawn at ${Math.round(cx)},${Math.round(cy)}, `
        + `outside the ${w.frame[0]}x${w.frame[1]} canvas`);
    }
  }
  for (const w of words.filter(w => /nm|turn|letters/.test(w.text))) {
    assert.ok(w.size >= 9 && w.size <= 17,
      `at ${width}px "${w.text}" is set in ${w.size.toFixed(0)}px type, not the size of the caption`);
  }
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + '#thread');
await page.reload();
await page.waitForSelector('#thread-canvas');

// The two helix buttons and the "drag to turn it" hint belong to the helix stop and nowhere else. The
// chapter set `hidden` on them; `.helix-only { display: flex }` in this one shared stylesheet beat the
// browser's own [hidden] rule, so at the first stop they stood under a drawing of a person offering to
// unzip it, and at the last stop they showed and did nothing at all — the pair scene ignores the view
// they change, so both presses left the canvas byte for byte the same.
for (const stop of [0, 1, 2, 3, 4, 5, 6, 7]) {
  await page.evaluate(v => {
    const z = document.querySelector('#thread-zoom');
    z.value = String(v);
    z.dispatchEvent(new Event('input', { bubbles: true }));
  }, stop);
  const on = await page.evaluate(() => {
    const el = document.querySelector('#thread-helix-controls');
    return { seen: el.getBoundingClientRect().height > 0, display: getComputedStyle(el).display };
  });
  assert.equal(on.seen, stop === 6,
    `at zoom stop ${stop} the helix controls are ${on.seen ? 'on' : 'off'} the screen (display: ${on.display})`);
}
// And the last stop really is one where they would do nothing: pressing either leaves the drawing alone.
await page.evaluate(() => {
  const z = document.querySelector('#thread-zoom');
  z.value = '7';
  z.dispatchEvent(new Event('input', { bubbles: true }));
});
await settle();
const pairBefore = await page.evaluate(() => document.querySelector('#thread-canvas').toDataURL());
await page.evaluate(() => {
  document.querySelector('#thread-unzip').click();
  document.querySelector('#thread-labels').click();
});
await settle();
assert.equal(await page.evaluate(() => document.querySelector('#thread-canvas').toDataURL()), pairBefore,
  'the pair scene now answers the helix controls, so hiding them there is the wrong call');
await page.evaluate(() => {
  document.querySelector('#thread-unzip').click();
  document.querySelector('#thread-labels').click();
});

// The last stop's line says A–T is held by two hydrogen bonds and C–G by three, and then the drawing only
// ever showed the A–T and its two: the three was the one claim in the chapter nobody could check on the
// picture. The swap belongs to that stop and no other, and pressing it really does redraw the pair.
for (const stop of [0, 3, 5, 6, 7]) {
  await page.evaluate(v => {
    const z = document.querySelector('#thread-zoom');
    z.value = String(v);
    z.dispatchEvent(new Event('input', { bubbles: true }));
  }, stop);
  const on = await page.evaluate(() => document.querySelector('#thread-pair-controls').getBoundingClientRect().height > 0);
  assert.equal(on, stop === 7, `at zoom stop ${stop} the pair swap is ${on ? 'on' : 'off'} the screen`);
}
await settle();
const atPair = await page.evaluate(() => document.querySelector('#thread-canvas').toDataURL());
assert.equal(await page.textContent('#thread-swap'), 'Show the C–G pair');
await page.click('#thread-swap');
await settle();
const cgPair = await page.evaluate(() => document.querySelector('#thread-canvas').toDataURL());
assert.notEqual(cgPair, atPair, 'pressing the swap left the pair drawing byte for byte the same');
assert.equal(await page.textContent('#thread-swap'), 'Show the A–T pair',
  'the swap does not say how to get back to the pair it started on');
await page.click('#thread-swap');
await settle();
assert.equal(await page.evaluate(() => document.querySelector('#thread-canvas').toDataURL()), atPair,
  'pressing the swap twice did not come back to the A–T pair');
assert.equal(await page.textContent('#thread-swap'), 'Show the C–G pair');

// At the helix the four bases are drawn in colour and nothing else, and the chapter's own line says A
// sits opposite T and C opposite G, but there was no key anywhere in the chapter — so neither claim could
// be checked against the picture. The key belongs to the two stops that draw bases and to no stop above
// them: at the tangle and the nucleus the same four colours are territories and spools, not letters.
for (const [stop, want] of [[2, false], [4, false], [5, false], [6, true], [7, true]]) {
  await page.evaluate(v => {
    const z = document.querySelector('#thread-zoom');
    z.value = String(v);
    z.dispatchEvent(new Event('input', { bubbles: true }));
  }, stop);
  const key = await page.evaluate(() => {
    const el = document.querySelector('#thread-key');
    return {
      on: el.getBoundingClientRect().height > 0,
      text: el.textContent.replace(/\s+/g, ' ').trim(),
      swatches: [...el.querySelectorAll('.key')].map(k => getComputedStyle(k).backgroundColor),
    };
  });
  assert.equal(key.on, want, `at zoom stop ${stop} the key to the four letters is ${key.on ? 'on' : 'off'} the screen`);
  if (!want) continue;
  for (const said of ['A adenine', 'C cytosine', 'G guanine', 'T thymine']) {
    assert.ok(key.text.includes(said), `the key does not name ${said}: it says "${key.text}"`);
  }
  assert.equal(new Set(key.swatches).size, 4,
    `the key gives four letters ${new Set(key.swatches).size} colours: ${key.swatches.join(', ')}`);
  for (const colour of key.swatches) {
    assert.ok(!/rgba\(0, 0, 0, 0\)|transparent/.test(colour), `a key swatch has no colour (${colour})`);
  }
}

// Chapter 1's zoom is the whole of the chapter and the first thing in its tab order, and it announced "6":
// with no aria-valuetext the browser reads the raw number out, so the eight scale names and the sizes the
// chapter exists to teach were in the caption and nowhere in the control. What it says now is what the
// readout on the drawing says. (WCAG 2.2 SC 4.1.2 Name, Role, Value, level A.)
for (const stop of [6, 0, 3, 7]) {
  await page.evaluate(v => {
    const z = document.querySelector('#thread-zoom');
    z.value = String(v);
    z.dispatchEvent(new Event('input', { bubbles: true }));
  }, stop);
  const said = await page.evaluate(() => ({
    text: document.querySelector('#thread-zoom').getAttribute('aria-valuetext'),
    readout: document.querySelector('#thread-name').textContent + ', '
      + document.querySelector('#thread-scale').textContent,
  }));
  assert.equal(said.text, said.readout, `the zoom slider at stop ${stop} does not say what the drawing says`);
}
await page.evaluate(() => {
  const z = document.querySelector('#thread-zoom');
  z.value = '6';
  z.dispatchEvent(new Event('input', { bubbles: true }));
});
assert.equal(await page.evaluate(() => document.querySelector('#thread-zoom').getAttribute('aria-valuetext')),
  'The helix, 2.0 nm', 'the zoom slider at the stop the chapter opens on');

// The zoom glides, so between two stops the size has to describe where it has got to. It used to snap to
// the nearer stop: halfway between the chromosome and the tangle the card read "30 nm" over a half-faded
// chromosome 47 times wider than that, in the one chapter whose whole premise is true scale. The number
// now counts geometrically from one stop to the next — 1.4 µm and 30 nm meet at 205 nm — while the name
// holds the nearer stop's, because the thing being drawn is still that thing.
for (const [at, scale, name] of
     [[3, '1.4 µm', 'A chromosome'], [3.5, '205 nm', 'The tangle'], [4, '30 nm', 'The tangle'],
      [0.5, '9.2 mm', 'A cheek cell'], [6.5, '1.5 nm', 'One pair']]) {
  await page.evaluate(v => {
    const z = document.querySelector('#thread-zoom');
    z.value = String(v);
    z.dispatchEvent(new Event('input', { bubbles: true }));
  }, at);
  const said = await page.evaluate(() => ({
    scale: document.querySelector('#thread-scale').textContent,
    name: document.querySelector('#thread-name').textContent,
    valuetext: document.querySelector('#thread-zoom').getAttribute('aria-valuetext'),
  }));
  assert.equal(said.scale, scale, `at zoom ${at} the drawing is labelled ${said.scale}, not ${scale}`);
  assert.equal(said.name, name, `at zoom ${at} the drawing is named ${said.name}, not ${name}`);
  assert.equal(said.valuetext, `${name}, ${scale}`, `at zoom ${at} the slider says "${said.valuetext}"`);
}

// Chapter 6's two controls set one number, and they gave it two different names: the box was "Shared DNA"
// and the slider beside it "shared centimorgans".
await page.goto(base + '#match-list');
await page.waitForSelector('#cmrange');
const named = await page.evaluate(() => {
  const box = document.querySelector('#cmin');
  return {
    box: document.querySelector(`label[for="${box.id}"]`).textContent.trim(),
    slider: document.querySelector('#cmrange').getAttribute('aria-label'),
  };
});
assert.equal(named.slider, named.box,
  `chapter 6 calls the same number "${named.box}" and "${named.slider}"`);

// Chapter 7's twelve half-lives were drawn one at a time, as a bar on a logarithmic scale: it needed a
// ruled axis and a line of prose saying each step along it was ten times the last before it could be read
// at all, and it still answered one setting of the dials at a time, under a paragraph comparing two of
// the twelve. They are a table — four burial temperatures against three fragment lengths — and they are
// drawn as one now, with the pair the dials are set to filled in. The bar is gone rather than kept beside
// it: one picture of the twelve numbers, not two.
const { HALF_LIFE } = await import('../js/evidence.js');
const { commas } = await import('../js/format.js');
const degrees = t => `${String(t).replace('-', '\u2212')}\u00a0°C`;
await page.goto(base + '#a-hair');
await page.waitForSelector('.hgrid');
assert.equal(await page.$$eval('.halfbar', els => els.length), 0,
  'the bar is still drawn beside the grid, so the same twelve numbers are pictured twice');

// Every one of the twelve is on the page, in the table's own shape, and the rows and columns say what
// they are: a cell is read as its own figure plus the headers above and beside it.
const table = [];
for (let t = 0; t < HALF_LIFE.temps.length; t++) {
  for (let l = 0; l < HALF_LIFE.lengths.length; l++) table.push([`${t}-${l}`, commas(HALF_LIFE.years[t][l])]);
}
assert.deepEqual(await page.$$eval('.hgc', els => els.map(e => [e.dataset.c, e.textContent.trim()])), table,
  'the grid is not the decay table');
assert.deepEqual(await page.$$eval('.hgtemp', els => els.map(e => e.textContent.trim())),
  HALF_LIFE.temps.map(degrees), 'the rows do not name the four burial temperatures');
assert.deepEqual(await page.$$eval('.hglen', els => els.map(e => e.textContent.trim())),
  HALF_LIFE.lengths.map(v => `${v} letters`),
  'the columns do not name the three fragment lengths — below 430px the word is there for a reader being '
  + 'read to and hidden from the rest, so it has to be in the markup either way');

// The dials move the marker across it: one cell marked, always the one the two dials point at, with its
// row and its column named in heavy type beside and above it, and the headline reading the same figure.
for (let t = 0; t < HALF_LIFE.temps.length; t++) {
  for (let l = 0; l < HALF_LIFE.lengths.length; l++) {
    await page.click(`[data-t="${t}"]`);
    await page.click(`[data-l="${l}"]`);
    const seen = await page.evaluate(() => ({
      marked: [...document.querySelectorAll('.hgc[aria-pressed="true"]')].map(e => e.dataset.c),
      rows: [...document.querySelectorAll('.hgtemp.on')].map(e => e.textContent.trim()),
      cols: [...document.querySelectorAll('.hglen.on')].map(e => e.textContent.trim()),
      stops: [...document.querySelectorAll('.hgc')].filter(e => e.tabIndex === 0).map(e => e.dataset.c),
      head: document.querySelector('#halfnum').textContent.trim(),
      gone: document.querySelector('#halfgone').textContent.replace(/\s+/g, ' '),
    }));
    const where = `${HALF_LIFE.temps[t]} °C and ${HALF_LIFE.lengths[l]} letters`;
    assert.deepEqual(seen.marked, [`${t}-${l}`], `at ${where} the grid marks ${seen.marked.join(', ') || 'nothing'}`);
    assert.deepEqual(seen.rows, [degrees(HALF_LIFE.temps[t])], `at ${where} the marked row is ${seen.rows}`);
    assert.deepEqual(seen.cols, [`${HALF_LIFE.lengths[l]} letters`], `at ${where} the marked column is ${seen.cols}`);
    assert.deepEqual(seen.stops, [`${t}-${l}`],
      `at ${where} the grid's place in the tab order is on ${seen.stops.join(', ') || 'no cell'}`);
    assert.equal(seen.head, `${commas(HALF_LIFE.years[t][l])} years`,
      `at ${where} the headline reads "${seen.head}" over a marked cell of ${commas(HALF_LIFE.years[t][l])}`);
    // The ceiling the bar used to carry a mark for follows the temperature, and says what it means.
    assert.match(seen.gone, new RegExp(`^At ${degrees(HALF_LIFE.temps[t]).replace('\u00a0', ' ')}, nothing readable is left`),
      `at ${where} the line under the grid reads "${seen.gone}"`);
    assert.ok(seen.gone.includes('a single letter long'),
      'the line under the grid no longer says what "nothing readable" means');
  }
}
// The whole table has to be takeable in one look on a phone, which is the point of drawing all twelve.
const tall = await page.evaluate(() => document.querySelector('.hgrid').getBoundingClientRect().height);
assert.ok(tall < 844 / 2, `the twelve numbers are ${Math.round(tall)}px tall on a 844px phone screen`);

// And the grid is an instrument, not a picture of one: a finger on a cell moves both dials to it.
{
  await page.goto(base + '#a-hair');
  await page.reload();
  await page.waitForSelector('.hgrid');
  await page.evaluate(() => document.querySelector('.hgrid').scrollIntoView({ block: 'center' }));
  await settle();
  const cell = await page.evaluate(() => {
    const r = document.querySelector('.hgc[data-c="0-2"]').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
  });
  assert.ok(cell.h >= 44, `a cell in the decay grid is ${cell.h.toFixed(1)}px tall, under the 44px a finger needs`);
  await page.touchscreen.tap(cell.x, cell.y);
  await until(async () => (await page.$$eval('.hgc[aria-pressed="true"]', els => els.map(e => e.dataset.c)))
    .join() === '0-2', 5000, 'tapping a cell of the decay grid did not mark it');
  assert.deepEqual(await page.$$eval('[data-t][aria-pressed="true"], [data-l][aria-pressed="true"]',
    els => els.map(e => e.textContent.trim())), ['25\u00a0°C', '500 letters'],
    'tapping the 25 °C, 500-letter cell did not move the two dials to it');

  // Twelve cells would be twelve stops in the tab order of a reader on their way past the card, so the
  // grid is one stop — on the cell that is set — and the arrows walk it from there. Walking does not
  // move the marker; Enter on the cell they are standing on does.
  await page.evaluate(() => document.querySelector('.hgc[tabindex="0"]').focus());
  assert.equal(await page.evaluate(() => document.activeElement.dataset.c), '0-2',
    'tabbing into the decay grid does not land on the cell the dials are set to');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  let seen = await page.evaluate(() => ({
    on: document.activeElement.dataset.c,
    marked: [...document.querySelectorAll('.hgc[aria-pressed="true"]')].map(e => e.dataset.c),
    stops: [...document.querySelectorAll('.hgc')].filter(e => e.tabIndex === 0).map(e => e.dataset.c),
  }));
  assert.equal(seen.on, '1-1', `down then left from the 25 °C, 500-letter cell stands on ${seen.on}`);
  assert.deepEqual(seen.marked, ['0-2'], 'walking the decay grid moved the marker as well as the focus');
  assert.deepEqual(seen.stops, ['1-1'], `the grid has ${seen.stops.length} places in the tab order`);
  await page.keyboard.press('Enter');
  seen = await page.evaluate(() => ({
    marked: [...document.querySelectorAll('.hgc[aria-pressed="true"]')].map(e => e.dataset.c),
    dials: [...document.querySelectorAll('[data-t][aria-pressed="true"], [data-l][aria-pressed="true"]')]
      .map(e => e.textContent.trim()),
  }));
  assert.deepEqual(seen.marked, ['1-1'], 'Enter on a cell of the decay grid did not set it');
  assert.deepEqual(seen.dials, ['15\u00a0°C', '100 letters'], 'Enter on a cell did not move the two dials to it');
  // The ends of the table hold: the arrows stop there rather than wrapping round to the other side.
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'Home', 'ArrowLeft']) await page.keyboard.press(key);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.c), '0-0',
    'the arrows walk off the top-left corner of the decay grid');
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'End', 'ArrowRight'])
    await page.keyboard.press(key);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.c), '3-2',
    'the arrows walk off the bottom-right corner of the decay grid');
}
// The card reported a half-life and stopped there. The question the chapter is built around — can you
// still read a thing that has been in the ground this long — was left to the reader to do in their head,
// with a half-life and an exponent. A third dial asks it, and the answer is a band rather than a figure,
// because the rate it comes from explained under 40% of the difference between bones.
{
  const { AGES, survives, band } = await import('../js/evidence.js');
  // A fragment-only goto keeps the document, and the block above left the dials at −5 °C: the opening
  // state is only the opening state after a reload.
  await page.goto(base + '#a-hair');
  await page.reload();
  await page.waitForSelector('.survband');
  assert.deepEqual(await page.$$eval('[data-y]', els => els.map(e => e.textContent.trim())),
    ['20 years', '40 years', '100 years', '1,000 years', '10,000 years', '100,000 years'],
    'the third dial does not offer the ages the chapter is about');

  // It opens on the petrous bone's forty years, in a temperate grave, at the length the standard test
  // wants — the row in the table at the top of this chapter.
  assert.deepEqual(await page.$$eval('[data-y][aria-pressed="true"]', els => els.map(e => e.textContent.trim())),
    ['40 years'], 'the third dial does not open on the row the table above is about');
  assert.equal(await page.textContent('.survband b'), 'Most of them.');
  assert.match((await page.textContent('.survband small')).replace(/\s+/g, ' '),
    /between 9 in 10 and 99 in 100 of the 500-letter stretches, after 40 years at 5 °C/);

  // Every setting of the three dials is the first-order decay the card cites, read into a band.
  const seen = await page.evaluate(() => {
    const out = [];
    for (let t = 0; t < 4; t++) {
      for (let l = 0; l < 3; l++) {
        for (let y = 0; y < 6; y++) {
          document.querySelector(`[data-t="${t}"]`).click();
          document.querySelector(`[data-l="${l}"]`).click();
          document.querySelector(`[data-y="${y}"]`).click();
          out.push({ t, l, y,
            say: document.querySelector('.survband b').textContent.trim(),
            sub: document.querySelector('.survband small').textContent.replace(/\s+/g, ' ').trim() });
        }
      }
    }
    return out;
  });
  assert.equal(seen.length, 72);
  for (const r of seen) {
    const want = band(survives(AGES[r.y], HALF_LIFE.years[r.t][r.l]));
    assert.equal(r.say, `${want.say}.`,
      `${AGES[r.y]} y at ${HALF_LIFE.temps[r.t]} °C, ${HALF_LIFE.lengths[r.l]} letters: the card says `
      + `"${r.say}" and the rate it cites says "${want.say}"`);
    assert.ok(r.sub.startsWith(want.range), `the line under it reads "${r.sub}"`);
    // Never a single figure: the whole point of the band is that the measurement cannot carry one.
    assert.doesNotMatch(r.say, /\d/, `the answer printed a number: "${r.say}"`);
  }
  // It really does move: the warmest, longest, oldest setting cannot say what the coldest, shortest,
  // youngest one says.
  assert.ok(new Set(seen.map(r => r.say)).size >= 5,
    `the third dial only ever gave ${new Set(seen.map(r => r.say)).size} answers`);

  // And it carries the paper's own caveat, in plain words, with the two sites it rests on.
  const caveat = (await page.textContent('.survbox .read.small')).replace(/\s+/g, ' ');
  assert.match(caveat, /506 years and 389 years/, 'the band does not say what it is a band because of');
  assert.match(caveat, /[Ww]here a thing lay matters as much as how long it has lain there/);
  assert.match(caveat, /Nothing here is about any particular find/,
    'the card does not say it is about the published measurements rather than a find');
  // The paper tested those two sites against each other, could not call the difference significant, and
  // pooled all three. Quoting the pair without that would claim it had shown an effect of place that it
  // had not: the band rests on how much of the difference between bones the rate leaves unexplained.
  assert.match(caveat, /could not call the gap between those two significant, and pooled all three/,
    'the card quotes the two sites without what the paper concluded about the difference between them');
  assert.match(caveat, /at the third the decay did not show at all/,
    'the card names two of three sites and says nothing about the third');
  assert.doesNotMatch(caveat, /proves|shows that where/, 'the caveat claims the pair demonstrates something');
}

// Chapter 7's ten choices are 706px of a 844px phone screen, so the card they fill in opened below the fold
// whatever was pressed: measured with a real touch tap on each of the ten, with the option itself scrolled
// into view first, the card had nothing on screen at all after five of them and never more than half after
// any. The only feedback was the button going black. Every tap now brings the card to where the reader is.
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + '#a-hair');
await page.waitForSelector('.thing');
{
  const n = await page.$$eval('.thing', es => es.length);
  assert.equal(n, 10, 'chapter 7 does not offer ten things somebody left behind');
  for (let i = 0; i < n; i++) {
    await page.evaluate(i => document.querySelectorAll('.thing')[i].scrollIntoView({ block: 'center' }), i);
    await page.waitForTimeout(120);
    const at = await page.evaluate(i => {
      const r = document.querySelectorAll('.thing')[i].getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, i);
    await page.touchscreen.tap(at.x, at.y);
    await until(async () => (await page.evaluate(() => {
      const r = document.querySelector('.evcard').getBoundingClientRect();
      return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    })) > 0, 5000, `after tapping thing ${i} of ${n}, chapter 7's answer card is still off screen`);
  }
}

// Chapter 9 lights its squares for the test on the bench, and it used to light the first N: the array's
// two sat jammed in the top-left corner of the canvas where the grid meets the card edge, and targeted
// sequencing's 875 filled eight and three-quarter solid rows across the top, reading as one contiguous
// ninth of the genome — which is the opposite of what the chapter's own text says a test reads.
await page.goto(base + '#your-own');
await page.waitForSelector('#gcanvas');
for (const [id, want] of [['array', 2], ['targeted', 875], ['wgs', 10000]]) {
  await page.click(`[data-t="${id}"]`);
  await settle();
  // Read the picture itself: a cell counts as lit when a 3x3 block at its centre is green all through,
  // which the 2px ring drawn round a lonely mark cannot fake.
  const lit = await page.evaluate(() => {
    const c = document.querySelector('#gcanvas');
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const cell = c.width / 100, out = [];
    // The exact colour a lit square is filled with, so a half-covered pixel of the ring is not mistaken
    // for one. The fill carries no alpha, so a lit square's middle is this colour and nothing else is.
    const probe = document.createElement('canvas').getContext('2d');
    probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--A').trim();
    probe.fillRect(0, 0, 1, 1);
    const [ar, ag, ab] = probe.getImageData(0, 0, 1, 1).data;
    const green = (x, y) => {
      const o = (y * c.width + x) * 4;
      return Math.abs(px[o] - ar) < 18 && Math.abs(px[o + 1] - ag) < 18 && Math.abs(px[o + 2] - ab) < 18;
    };
    for (let i = 0; i < 10000; i++) {
      const cx = Math.round((i % 100) * cell + cell / 2), cy = Math.round(Math.floor(i / 100) * cell + cell / 2);
      let all = true;
      for (let dx = -1; dx <= 1 && all; dx++) for (let dy = -1; dy <= 1 && all; dy++) all = green(cx + dx, cy + dy);
      if (all) out.push(i);
    }
    return out;
  });
  assert.equal(lit.length, want, `${id} lights ${lit.length} squares on the canvas, not ${want}`);
  if (want === 10000) continue;
  const rows = new Set(lit.map(i => Math.floor(i / 100)));
  let run = 1, longest = 1;
  for (let k = 1; k < lit.length; k++) { run = lit[k] === lit[k - 1] + 1 ? run + 1 : 1; longest = Math.max(longest, run); }
  assert.ok(longest <= 2, `${id} draws ${longest} lit squares in a row, which reads as one piece of genome`);
  assert.ok(rows.size >= Math.min(want, 90) || want < 10,
    `${id} spreads its squares over ${rows.size} of the hundred rows`);
  if (want === 2) {
    assert.notEqual(Math.floor(lit[0] / 100), Math.floor(lit[1] / 100), 'both array squares are in one row');
    assert.ok(lit[0] > 100, 'an array square is in the top row, against the edge of the card');
  }
}

// Five database sizes are the most perishable numbers on the site, and the chart printed them with no date
// at all — the one date anywhere on the page was the gnomAD read date in chapter 3. The caption says when
// they were collected, out of the same constant the figures sit beside, so the two cannot drift apart.
{
  const { DATABASES_AS_OF } = await import('../js/consumer.js');
  await page.goto(base + '#your-own');
  await page.waitForSelector('.kdbs');
  const caption = (await page.textContent('.kdbs + p')).replace(/\s+/g, ' ');
  assert.ok(caption.includes(DATABASES_AS_OF),
    `chapter 9's database chart does not say when its figures are from: ${caption}`);
}

// The headline over chapter 9's family table says how far the test reaches, and it said "out to second
// cousins" at every setting of the dial. At one child per couple the table is parents, one child and four
// grandparents — no cousins of any degree — so the headline named a reach the rows underneath did not
// have. It is taken off the last row now, at all four settings.
{
  await page.goto(base + '#your-own');
  await page.waitForSelector('#family');
  for (const k of ['1', '2', '3', '4']) {
    await page.click(`[data-k="${k}"]`);
    const said = (await page.textContent('.bignum')).replace(/\s+/g, ' ').trim();
    const rows = await page.$$eval('.fam .famrel', es => es.map(e => e.textContent.trim()));
    const last = rows.at(-1).toLowerCase();
    assert.match(said, new RegExp(`out to ${last}$`),
      `${k} child per couple: the headline reads “${said}” over a table ending at ${rows.at(-1)}`);
    if (k === '1') {
      assert.doesNotMatch(said, /cousin/, 'an only-child tree has no cousins to reach out to');
      assert.deepEqual(rows, ['Parents', 'Children', 'Grandparents']);
    }
  }
}

// Chapter 4's quiz put "You" on the left in every question of every run: all seven pairs in the data have
// humans as `a` and the quiz drew ['a', 'b'] every time. Five of the seven answers are the other species,
// so pressing the right-hand button straight through scored 5 out of 7, in a quiz whose whole lesson is
// that the answer is not the one that feels right. Each question's sides are now thrown separately.
//
// And the pool held exactly seven pairs, so every run was every question: "Shuffle and go again" shuffled
// the order and nothing else, and a reader who went again scored seven out of seven from memory. A run is
// seven drawn from a longer pool now, so two runs are two runs.
let onLeft = 0, onRight = 0;
const runs = new Set();
const everSeen = new Set();
for (let run = 0; run < 10; run++) {
  await page.click('a[href="#thread"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
  await page.click('a[href="#not-just-us"]');
  await page.waitForSelector('.opt');
  const drawn = [];
  for (let q = 0; q < 7; q++) {
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('.opt .optname')].map(n => n.textContent.trim()));
    assert.equal(names.length, 2, `question ${q + 1} offers ${names.length} answers`);
    assert.ok(names.includes('You'), `question ${q + 1} does not offer "You": ${names.join(' / ')}`);
    if (names[0] === 'You') onLeft++; else onRight++;
    const other = names.find(n => n !== 'You');
    assert.ok(!drawn.includes(other), `run ${run + 1} asked about ${other} twice`);
    drawn.push(other);
    everSeen.add(other);
    await page.click('.opt');
    await page.click('#next');
  }
  runs.add([...drawn].sort().join(' | '));
}
assert.ok(onLeft > 0 && onRight > 0,
  `over ${onLeft + onRight} questions "You" was on the left ${onLeft} times and on the right ${onRight}`);
assert.ok(Math.min(onLeft, onRight) / (onLeft + onRight) > 0.25,
  `the sides are thrown ${onLeft} left to ${onRight} right, which is not a coin`);
assert.ok(runs.size > 1, 'ten runs of the guessing game drew the same seven questions every time');
assert.ok(everSeen.size > 7,
  `ten runs between them asked about only ${everSeen.size} species, so the pool is no longer than a run`);

// The card has to say what it now does, and credit the two databases the sizes are read out of.
const quizCard = await page.evaluate(() => {
  const h = [...document.querySelectorAll('.card h3')].find(x => x.textContent.includes('Which has more DNA'));
  return h.closest('.card').textContent.replace(/\s+/g, ' ');
});
assert.match(quizCard, /Seven questions, drawn fresh each time from a longer list/,
  `the guessing-game card does not say a run is drawn: ${quizCard.slice(0, 160)}`);
assert.match(quizCard, /Plant DNA C-values Database/, 'the guessing-game card drops the plant database');
assert.match(quizCard, /Animal Genome Size Database/, 'the guessing-game card drops the animal database');

// Chapter 8's board hid its whole heading row below 560px and tacked " pairs" and " found" onto the two
// numbers instead, so on a phone — the device this is read on — the chapter's main instrument read
// "0.94 pairs / 92% found" with nothing to say what either column was. And an AUC track runs 0 to 1, so
// half of it is below a coin toss: the intermediate-eye row, the row the card exists for, showed 0.74 as
// three-quarters full while the note underneath had to say in words that it is no better than guessing.
for (const width of [390, 1280]) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(base + '#a-face');
  await page.waitForSelector('.pboard');
  for (const trait of ['eye', 'hair', 'skin']) {
    await page.click(`[data-tr="${trait}"]`);
    await page.waitForFunction(t => document.querySelector(`[data-tr="${t}"]`).getAttribute('aria-pressed') === 'true', trait);
    const board = await page.evaluate(() => [...document.querySelectorAll('.prow')].map(row => ({
      cat: row.querySelector('.pcat').textContent.trim(),
      bars: [...row.querySelectorAll('.pbar')].map(b => {
        const track = b.querySelector('.ptrack').getBoundingClientRect();
        const mid = b.querySelector('.pmid');
        const name = b.querySelector('.pwhat');
        return {
          auc: b.classList.contains('pauc'),
          named: name ? name.textContent.trim() : null,
          shown: name ? name.getBoundingClientRect().height > 0 : false,
          mid: mid ? (mid.getBoundingClientRect().left + mid.getBoundingClientRect().width / 2
            - track.left) / track.width : null,
        };
      }),
    })));
    // Only the heading row's own cells, and only what each one calls its column: the AUC heading carries
    // "0.5 is a coin toss" under the name, and the first heading now holds a name for a reader being read
    // to, so neither the whole text of a heading nor every span inside the row is the thing to compare.
    const headShown = await page.evaluate(() => {
      const h = document.querySelector('.phead');
      return h.getBoundingClientRect().height > 0
        ? [...h.querySelectorAll(':scope > span')].map(s => s.firstChild?.textContent.trim() ?? '')
        : null;
    });
    assert.ok(board.length >= 2, `${trait} draws ${board.length} rows`);
    for (const row of board) {
      assert.equal(row.bars.length, 2, `${row.cat} has ${row.bars.length} bars`);
      for (const bar of row.bars) {
        const want = bar.auc ? 'Ranks pairs right' : 'Finds the people who have it';
        assert.ok(bar.named?.startsWith(want),
          `at ${width}px the ${bar.auc ? 'first' : 'second'} bar of ${row.cat} is named "${bar.named}"`);
        // Named on the screen, either by the heading row above it or on the bar itself.
        assert.ok(bar.shown || headShown?.some(h => h === want),
          `at ${width}px nothing on the screen says the ${row.cat} ${bar.auc ? 'first' : 'second'} bar is "${want}"`);
        if (bar.auc) {
          assert.ok(bar.mid !== null && Math.abs(bar.mid - 0.5) < 0.02,
            `the coin-toss mark on ${row.cat}'s AUC track is at ${bar.mid === null ? 'nowhere' : (bar.mid * 100).toFixed(1) + '%'}`);
        } else {
          assert.equal(bar.mid, null, `the sensitivity track for ${row.cat} has a halfway mark, which means nothing there`);
        }
      }
    }
  }
}
await page.setViewportSize({ width: 390, height: 844 });

// Chapter 8's plot is 194 marks, one per person, and the 33 people with intermediate eyes are a subset of
// the 39 called wrong, so with the highlight on they are drawn over 33 of them — leaving six grey squares
// under a legend that still read "called wrong — 39". A reader who counts and a reader who reads got
// different answers off the same picture. Every number in that legend has to be what is on the screen.
await page.goto(base + '#a-face');
await page.waitForSelector('.people .person');
for (const highlight of [false, true]) {
  if (highlight) { await page.click('#hl'); await settle(); }
  const seen = await page.evaluate(() => {
    const kind = el => [...el.classList].find(c => c !== 'person') ?? 'right';
    const drawn = {};
    for (const p of document.querySelectorAll('.people .person')) drawn[kind(p)] = (drawn[kind(p)] ?? 0) + 1;
    return {
      drawn,
      legend: [...document.querySelectorAll('.plegend span')].map(s => ({
        kind: kind(s.querySelector('.person')),
        n: Number(s.textContent.match(/—\s*([\d,]+)/)[1].replace(/,/g, '')),
      })),
    };
  });
  const total = Object.values(seen.drawn).reduce((a, b) => a + b, 0);
  assert.equal(total, 194, `the plot draws ${total} people, not 194`);
  for (const { kind, n } of seen.legend) {
    assert.equal(n, seen.drawn[kind] ?? 0,
      `with the highlight ${highlight ? 'on' : 'off'}, the legend says ${n} ${kind} marks `
      + `and ${seen.drawn[kind] ?? 0} are drawn`);
  }
  assert.equal(seen.legend.reduce((a, b) => a + b.n, 0), 194,
    `with the highlight ${highlight ? 'on' : 'off'}, the legend's own numbers do not come to 194`);
}

// Chapter 5's ancestor card states a dice roll as a fact about the reader's own genome, and the roll comes
// out differently every time the slider moves: "120 of them left something in your DNA … here the luckiest
// one gave you 2.6%", then 124 and 3.3%, then 121 and 3.0%. The run is the run's; only what is true of
// everybody is in the second person.
await page.click('a[href="#half-of-each"]');
await page.waitForSelector('#read-c');
{
  const runs = [];
  for (const v of [7, 8, 7, 8, 7, 8, 7]) {
    await page.evaluate(n => {
      const r = document.getElementById('back');
      r.value = String(n);
      r.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
    if (v === 7) runs.push((await page.textContent('#read-c')).replace(/\s+/g, ' '));
  }
  for (const said of runs) {
    for (const first of [/gave you/, /% of you\b/, /in your DNA/, /the luckiest one gave/]) {
      assert.doesNotMatch(said, first, `chapter 5 tells the reader about their own genome: ${said}`);
    }
    assert.match(said, /This run gave/, 'the run should be voiced as the run');
    assert.match(said, /Only some of them are your genetic ancestors\./,
      'the closing line is true of everybody and stays in the second person');
  }
  // And it really does differ between runs, which is why stating it as a fact about the reader was wrong.
  assert.ok(new Set(runs).size > 1, 'the ancestor run did not vary, so this check proves nothing');
  const titles = await page.$$eval('.dots .dot[title]', els => els.map(e => e.title));
  assert.deepEqual(titles.filter(t => /your DNA/.test(t)), [], 'a dot still claims a share of the reader');
}

// That variation is the card's whole lesson, and the only way to see it twice was to nudge the slider off
// its setting and back — a control meant for something else. There is a button for the roll itself now. It
// must leave the setting, and the number of ancestors, exactly where they are and change nothing but the
// dice: if it moved the slider it would be the same detour with a new label.
{
  await page.evaluate(() => {
    const r = document.getElementById('back');
    r.value = '7';
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const reading = () => page.evaluate(() => ({
    back: document.getElementById('back').value,
    out: document.getElementById('back-out').textContent.trim(),
    dots: document.querySelectorAll('.dots .dot').length,
    said: document.getElementById('read-c').textContent.replace(/\s+/g, ' ').trim(),
  }));
  const seen = [await reading()];
  for (let i = 0; i < 12; i++) {
    await page.click('#again-c');
    seen.push(await reading());
  }
  for (const r of seen) {
    assert.equal(r.back, '7', `"Run it again" moved the generations slider to ${r.back}`);
    assert.equal(r.out, '7', `the slider's own readout says ${r.out}`);
    assert.equal(r.dots, 128, `7 generations back is 128 ancestors, and the strip drew ${r.dots}`);
    assert.match(r.said, /^7 generations back you have 128 ancestors\./, `the sentence reads "${r.said.slice(0, 60)}"`);
    assert.match(r.said, /run it again at this setting and the count changes/,
      'nothing on the card says the figures move between runs');
  }
  // Thirteen rolls of 128 ancestors that all came out identical would mean the button re-rendered the same
  // tree rather than running another meiosis.
  assert.ok(new Set(seen.map(r => r.said)).size > 1,
    '"Run it again" gave the same run thirteen times: it is redrawing, not re-running');
}

// What one ancestor was handed was in a hover tooltip and nowhere else, the same as the histogram's bars.
// Each dot is a button now, with its figure in a readout that rides down the screen with the reader: at the
// top of the slider's range the strip is 1,821px tall, so a line fixed above four thousand dots would be two
// screens away from whichever one was tapped.
{
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const r = document.getElementById('back');
    r.value = '4';
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const kinds = await page.$$eval('.dots .dot', els => els.map(e => e.tagName));
  assert.equal(kinds.length, 16, `4 generations back is 16 ancestors, and the strip drew ${kinds.length}`);
  assert.deepEqual([...new Set(kinds)], ['BUTTON'], 'the ancestor dots are still not controls');
  assert.equal(await page.$$eval('.dots .dot', els => els.filter(e => e.tabIndex === 0).length), 1,
    'the strip is not one stop in the tab order');
  assert.match(await page.textContent('#dotsay'), /^Tap any dot/);

  const dot = i => `.dot[data-d="${i}"]`;
  const want = await page.getAttribute(dot(5), 'title');
  assert.match(want, /^Ancestor 6 of 16: /, `a dot says "${want}"`);
  assert.equal(await page.getAttribute(dot(5), 'aria-label'), want, 'a dot has no name of its own');
  await page.hover(dot(5));
  assert.equal(await page.textContent('#dotsay'), want, 'hovering a dot does not fill the readout');
  await page.click(dot(5));
  assert.equal(await page.getAttribute(dot(5), 'aria-pressed'), 'true', 'a tapped dot is not marked');
  await page.hover('#read-c');
  assert.equal(await page.textContent('#dotsay'), want, 'the figure left with the pointer');

  // The arrows walk the strip: right by one, down by a row, and whatever they land on is read out.
  await page.focus(dot(5));
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => Number(document.activeElement.dataset.d)), 6,
    'the right arrow did not move along the strip');
  assert.equal(await page.textContent('#dotsay'), await page.getAttribute(dot(6), 'title'),
    'the dot the arrows landed on is not read out');
  const row = await page.evaluate(() => {
    const d = [...document.querySelectorAll('.dots .dot')];
    const top = d[0].offsetTop;
    return Math.max(1, d.findIndex(e => e.offsetTop !== top));
  });
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => Number(document.activeElement.dataset.d)), Math.min(15, 6 + row),
    `the down arrow did not move a row of ${row}`);
  await page.keyboard.press('End');
  assert.equal(await page.evaluate(() => Number(document.activeElement.dataset.d)), 15,
    'End did not reach the last ancestor');

  // A fresh roll is a fresh set of shares, so what was picked off the last one goes with it.
  await page.click('#again-c');
  assert.match(await page.textContent('#dotsay'), /^Tap any dot/, 'the readout survived a new run');
  assert.equal(await page.$$eval('.dots .dot[aria-pressed="true"]', els => els.length), 0,
    'a dot from the last run is still marked');

  // The line sits above the strip, and at the top of the slider's range a named ancestor is two lines on
  // a phone where the hint is one. If it grew on the first tap the whole wall of dots would drop a row,
  // out from under the finger that had just tapped one, so it keeps two lines' worth either way.
  await page.evaluate(() => {
    const r = document.getElementById('back');
    r.value = '12';
    r.dispatchEvent(new Event('input', { bubbles: true }));
    document.scrollingElement.scrollTop = 0;
  });
  const stripTop = () => page.evaluate(() => Math.round(
    document.getElementById('dots').getBoundingClientRect().top + document.scrollingElement.scrollTop));
  const beforeTap = await stripTop();
  assert.match(await page.textContent('#dotsay'), /^Tap any dot/, 'the readout is not on its hint');
  // The last ancestor that was handed something: "nothing" is a short line, and so is a low number, and
  // neither would wrap. The longest reading on this strip is a four-figure ancestor with a share.
  const gave = await page.$$eval('.dots .dot',
    els => els.reduce((last, e, i) => (e.classList.contains('off') ? last : i), -1));
  assert.ok(gave > 999, `the deepest ancestor handed anything in this run is number ${gave + 1}`);
  await page.click(`.dot[data-d="${gave}"]`);
  const deep = await page.textContent('#dotsay');
  assert.match(deep, new RegExp(`^Ancestor ${(gave + 1).toLocaleString('en-GB')} of 4,096: \\d`),
    `the readout reads "${deep}"`);
  // Measured, not assumed: this only means something while the reading really is too wide for the line.
  assert.ok(await page.evaluate(() => {
    const s = document.getElementById('dotsay');
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    probe.style.font = getComputedStyle(s).font;
    probe.textContent = s.textContent;
    s.appendChild(probe);
    const over = probe.getBoundingClientRect().width > s.clientWidth;
    probe.remove();
    return over;
  }), 'the reading fits on one line here, so this check proves nothing');
  const afterTap = await stripTop();
  assert.equal(afterTap, beforeTap,
    `tapping a dot moved the strip ${afterTap - beforeTap}px, out from under the finger that tapped it`);

  // And the line stays under the chapter rail while four thousand dots scroll past it.
  const where = await page.evaluate(() => {
    const strip = document.getElementById('dots');
    const box = strip.getBoundingClientRect();
    document.scrollingElement.scrollTop += box.top + box.height / 2;
    return null;
  });
  void where;
  const seen2 = await page.evaluate(() => ({
    say: document.getElementById('dotsay').getBoundingClientRect().top,
    rail: document.querySelector('.rail').getBoundingClientRect().bottom,
    strip: document.getElementById('dots').getBoundingClientRect(),
  }));
  assert.ok(seen2.strip.top < 0 && seen2.strip.bottom > 844,
    'the strip is not tall enough here for the check to mean anything');
  assert.ok(seen2.say >= seen2.rail - 1 && seen2.say < seen2.rail + 12,
    `the readout sat at ${Math.round(seen2.say)}px with the rail ending at ${Math.round(seen2.rail)}px: `
    + 'it is not riding under the rail while the dots scroll past');
  await page.evaluate(() => { document.scrollingElement.scrollTop = 0; });
  await page.evaluate(() => {
    const r = document.getElementById('back');
    r.value = '7';
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// And the sentence has to be where the slider that produces it is. One dot per ancestor is 4,096 of them at
// the top of the slider's own range, which on a phone is a strip 1,821px tall: with the sentence under the
// strip it sat 1,839px — two and a bit screens — below the control, and walked further off with every
// generation added. It goes above the strip, so the gap is the same at 2 as at 12.
{
  await page.setViewportSize({ width: 390, height: 844 });
  for (const g of [2, 7, 12]) {
    await page.evaluate(n => {
      const r = document.getElementById('back');
      r.value = String(n);
      r.dispatchEvent(new Event('input', { bubbles: true }));
    }, g);
    const gap = await page.evaluate(() =>
      document.getElementById('read-c').getBoundingClientRect().top
      - document.getElementById('back').getBoundingClientRect().bottom);
    assert.ok(gap < 400,
      `at ${g} generations chapter 5's answer is ${Math.round(gap)}px below the slider that produced it`);
  }
}

// Which parent a stretch came from was told by a blue against an amber and nothing else. Measured, the
// two are 1.75:1 apart in light and 1.31:1 in dark, and under the commonest kind of colour blindness the
// dark pair comes out at 1.11:1 — the same shade. The father's stretches carry a fine diagonal hatch as
// well now, and so does the swatch in the key that names them, while the bars that are all one colour
// carry none. (WCAG 2.2 SC 1.4.1 Use of Colour, level A.)
{
  await page.click('a[href="#half-of-each"]');
  await page.waitForSelector('#gam .chrbar');
  const bars = await page.$$eval('#gam .chrbar', els => els.map(e => getComputedStyle(e).backgroundImage));
  assert.equal(bars.length, 22, `chapter 5 drew ${bars.length} chromosome bars`);
  for (const bg of bars) assert.match(bg, /repeating-linear-gradient/, 'a gamete bar has no hatch on it');
  const shared = await page.$$eval('#sib .chrbar', els => els.map(e => getComputedStyle(e).backgroundImage));
  assert.equal(shared.length, 22);
  for (const bg of shared) {
    assert.doesNotMatch(bg, /repeating-linear-gradient/,
      'the shared-with-a-sibling bars are one colour and have nothing to tell apart');
  }
  const key = await page.evaluate(() => ({
    mother: getComputedStyle(document.querySelector('.key.s-a')).backgroundImage,
    father: getComputedStyle(document.querySelector('.key.s-b')).backgroundImage,
    words: document.querySelector('.legend').textContent.replace(/\s+/g, ' ').trim(),
  }));
  assert.match(key.father, /repeating-linear-gradient/, "the key's father swatch is not hatched like the bars");
  assert.doesNotMatch(key.mother, /repeating-linear-gradient/, "the key's mother swatch is hatched");
  assert.match(key.words, /from their father, hatched/, 'the key does not say the father’s side is hatched');
}

// The sibling histogram answered a mouse and nothing else: twenty-four bars with the count in each one in a
// hover tooltip, no vertical scale and no number anywhere on the chart. On a phone there was no way to read
// a bar; by keyboard there was no way to reach one. Every bar is a button now, with a readout under the
// chart that fills on hover, on focus and on tap, and the tooltip still there for whoever has a mouse.
{
  await page.click('a[href="#half-of-each"]');
  await page.waitForSelector('.hist .hbar');
  await page.click('#many-b');
  await until(async () => /\b201\b/.test(await page.textContent('#read-hist')), 10000, 'the 200 pairs never ran');

  const kinds = await page.$$eval('.hist .hbar', els => els.map(e => e.tagName));
  assert.equal(kinds.length, 24, `the histogram drew ${kinds.length} bars`);
  assert.deepEqual([...new Set(kinds)], ['BUTTON'], 'the histogram bars are still not controls');
  // One stop in the tab order for the chart, not twenty-four on the way past the card.
  assert.equal(await page.$$eval('.hist .hbar', els => els.filter(e => e.tabIndex === 0).length), 1,
    'the chart is not one stop in the tab order');
  assert.equal(await page.textContent('#hsay'), 'Tap any bar to read it.');

  // The scale has a top, and it is the fullest bar's own count.
  const counts = await page.$$eval('.hist .hbar',
    els => els.map(e => Number(e.title.match(/: ([\d,]+) pairs?$/)[1].replace(/,/g, ''))));
  const most = Math.max(...counts);
  assert.ok(most > 1, `the chart never filled: the fullest bar holds ${most}`);
  assert.equal(Number((await page.textContent('#htop')).replace(/,/g, '')), most,
    `the scale's top and the fullest bar disagree (the bar holds ${most})`);

  // Hover, focus and tap each put the bar's own figure somewhere it can be read, and a label says the
  // same thing to a reader being read to.
  const bar = counts.indexOf(most);
  const at = i => `.hist .hbar[data-b="${i}"]`;
  const want = await page.getAttribute(at(bar), 'title');
  assert.equal(await page.getAttribute(at(bar), 'aria-label'), want, 'a bar has no name of its own');
  await page.hover(at(bar));
  assert.equal(await page.textContent('#hsay'), want, 'hovering a bar does not fill the readout');
  await page.click(at(bar));
  assert.equal(await page.getAttribute(at(bar), 'aria-pressed'), 'true', 'a tapped bar is not marked');
  // And the figure stays once the pointer has gone, which is the whole of it on a phone.
  await page.hover('#read-hist');
  assert.equal(await page.textContent('#hsay'), want, 'the figure left with the pointer');

  // The arrows walk along the chart and whatever they land on is read out.
  await page.focus(at(bar));
  await page.keyboard.press('ArrowRight');
  const now = await page.evaluate(() => Number(document.activeElement.dataset.b));
  assert.equal(now, bar + 1, `the right arrow landed on bar ${now}`);
  assert.equal(await page.textContent('#hsay'), await page.getAttribute(at(now), 'title'),
    'the bar the arrows landed on is not read out');
  await page.keyboard.press('Home');
  assert.equal(await page.evaluate(() => Number(document.activeElement.dataset.b)), 0,
    'Home did not reach the first bar');

  // Another 200 pairs while a bar is picked: the counts move, the readout moves with them, and the bar a
  // keyboard reader was standing on is still the one in the tab order.
  const before = await page.evaluate(() => document.querySelectorAll('.hist .hbar')[0].tabIndex);
  assert.equal(before, 0, 'Home did not move the tab stop with it');
  await page.click('#many-b');
  await until(async () => /\b401\b/.test(await page.textContent('#read-hist')), 10000, 'the second 200 never ran');
  assert.equal(await page.$$eval('.hist .hbar', els => els.filter(e => e.tabIndex === 0).length), 1,
    'the redraw left the chart with more than one tab stop');
  assert.equal(await page.textContent('#hsay'), await page.getAttribute(at(bar), 'title'),
    'the readout went stale while the chart filled up under it');

  // A second press lets the bar go again.
  await page.click(at(bar));
  await page.hover('#read-hist');
  assert.equal(await page.textContent('#hsay'), 'Tap any bar to read it.', 'a picked bar cannot be let go');
  assert.equal(await page.getAttribute(at(bar), 'aria-pressed'), 'false', 'the mark stayed on it');
}

// A match's cluster was a seven-pixel dot, blue or amber, with no text in it and no key anywhere on the
// page: two colours a third of a per cent apart in lightness, and nothing else. Each dot carries its
// cluster's letter now, the card for that cluster's family carries the same letter, and the step that
// introduces them says which letters they are.
{
  // What a letter on a dot actually comes out as, once the whole stylesheet has had its say. Measured in
  // the browser rather than off the tokens: .tree i, which greys the arrow under each family card, is one
  // step more specific than .clu and so took the letter in that card's chip with it — --ink-3 on the
  // dot's own colour, 1.20:1 on the blue one, which is no letter at all. The token on its own passed.
  const letters = () => page.$$eval('.clu', els => els.map(e => {
    const s = getComputedStyle(e);
    const rgb = t => t.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const [hi, lo] = [lum(rgb(s.color)), lum(rgb(s.backgroundColor))].sort((a, b) => b - a);
    return { where: e.closest('.tree') ? 'a family card' : 'the match list', ink: s.color,
      ratio: (hi + 0.05) / (lo + 0.05) };
  }));
  const reads = seen => {
    assert.ok(seen.length, 'no cluster dots to measure');
    assert.equal(new Set(seen.map(d => d.ink)).size, 1,
      `the cluster letters are painted in more than one ink: ${JSON.stringify(seen)}`);
    for (const d of seen) {
      assert.ok(d.ratio >= 4.5,
        `the letter on a cluster dot in ${d.where} is ${d.ink}, ${d.ratio.toFixed(2)}:1 on the dot, under 4.5:1`);
    }
  };

  await page.click('a[href="#match-list"]');
  await page.waitForSelector('.steps');
  await page.click('[data-s="4"]');
  const dots = await page.$$eval('.mlist .clu', els => els.map(e => ({
    letter: e.className.match(/c-([AB])/)?.[1], text: e.textContent.replace(/\s+/g, ' ').trim() })));
  assert.equal(dots.length, 4, `the match list marks ${dots.length} matches with a cluster`);
  for (const d of dots) {
    assert.equal(d.text, `cluster ${d.letter}`, `a cluster dot reads "${d.text}"`);
  }
  const onList = await letters();
  assert.equal(onList.length, 4);
  reads(onList);
  await page.click('[data-s="5"]');
  const trees = await page.$$eval('.tree', els => els.map(e => ({
    letter: e.className.match(/t-([AB])/)?.[1], text: e.textContent.replace(/\s+/g, ' ').trim() })));
  assert.equal(trees.length, 2);
  for (const t of trees) {
    assert.ok(t.text.startsWith(t.letter), `the ${t.letter} cluster's card does not carry its letter: ${t.text}`);
  }
  const onCards = await letters();
  assert.equal(onCards.length, 2);
  reads(onCards);
  assert.equal(onCards[0].ink, onList[0].ink,
    'the letter on a family card is not the ink the letter beside a name is');
  const said = (await page.textContent('.stepbody')).replace(/\s+/g, ' ');
  assert.match(said, /two clusters, A and B,/, 'nothing on the page says what the letters on the dots mean');
}

// Chapter 4's seventeen species and chapter 8's accuracy board look like tables and read like tables,
// and underneath they were unlabelled boxes: a reader being read to was handed "Chimpanzee, another ape,
// 91.4%, 93.3%" with nothing tying either number to the question it answers, and chapter 8's card tells
// the reader to "read the middle row again", which cannot be done without rows. Chapter 5's relationship
// table was already built properly and these two now match it. Read out of the accessibility tree the
// browser really builds, because a CSS grid takes a real table's own roles away and these carry theirs.
{
  await page.setViewportSize({ width: 1280, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  const axOf = async id => {
    await page.goto(base + '#' + id);
    await page.waitForSelector('#stage .card');
    await settle();
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const seen = { table: [], columnheader: [], rowheader: [], image: [], cell: 0, row: 0 };
    for (const n of nodes) {
      const r = n.role?.value;
      if (r === 'cell' || r === 'row') seen[r] += 1;
      else if (Array.isArray(seen[r])) seen[r].push(n.name?.value ?? '');
    }
    return seen;
  };

  const four = await axOf('not-just-us');
  assert.ok(four.table.includes('Seventeen species, each against both measures'),
    `chapter 4's species comparison is not a table: ${JSON.stringify(four.table)}`);
  assert.deepEqual(four.columnheader,
    ['Species', 'How much of your genome lines up with theirs', 'How many of your genes have a counterpart'],
    'chapter 4 does not name its two columns, which is the whole lesson of the chapter');
  assert.equal(four.rowheader.length, 17, `chapter 4 gives ${four.rowheader.length} species a row heading`);
  assert.match(four.rowheader[0], /^Chimpanzee/);
  assert.equal(four.cell, 34, `chapter 4 has ${four.cell} cells, not two for each of seventeen species`);

  const eight = await axOf('a-face');
  assert.ok(eight.table.some(t => t.startsWith('Eye colour')),
    `chapter 8's board is not a table: ${JSON.stringify(eight.table)}`);
  assert.equal(eight.columnheader.length, 3, 'chapter 8 does not name its columns');
  assert.deepEqual(eight.rowheader, ['Blue', 'Intermediate', 'Brown'],
    'chapter 8 has no row headings, so "the middle row" still cannot be read again');
  assert.equal(eight.cell, 6);
  assert.ok(eight.image.some(l => /194 marks/.test(l)),
    'chapter 8\u2019s 194 marks are still a box with no words in it');

  const five = await axOf('half-of-each');
  assert.equal(five.image.filter(l => /22 numbered chromosomes/.test(l)).length, 2,
    'chapter 5\u2019s two sets of chromosome bars do not both say what they are');

  // On a phone the heading row cannot line up with a row that has stacked, so it is off and each bar says
  // what it is for itself. Whichever way round, nothing is left unnamed.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '#a-face');
  await page.waitForSelector('.pboard');
  await settle();
  const said = await page.$$eval('.prow .pbar', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  for (const cell of said) {
    assert.match(cell, /Ranks pairs right|Finds the people who have it/,
      `on a phone a bar in chapter 8's board names no column: "${cell}"`);
  }
  await page.setViewportSize({ width: 1280, height: 844 });
}

// Windows High Contrast, and every other forced-colours mode: the browser throws away the colours the
// page sets and paints everything in four or five system ones. Chapter 5's twenty-two chromosomes came
// out as blank paper, all 194 of chapter 8's marks vanished and chapter 4's seventeen bars went from
// under their own numbers, because nothing in the stylesheet said which of its colours are the drawing.
{
  const hc = await browser.newContext({ viewport: { width: 1280, height: 900 }, forcedColors: 'active' });
  const hcPage = await hc.newPage();
  try {
    await hcPage.goto(base + '#not-just-us');
    await hcPage.waitForSelector('.spfill');
    const four = await hcPage.evaluate(() => {
      const bg = sel => getComputedStyle(document.querySelector(sel)).backgroundColor;
      return { aligns: bg('.spfill.a'), genes: bg('.spfill.g'), track: bg('.sptrack'),
        prose: getComputedStyle(document.querySelector('.read')).forcedColorAdjust };
    });
    assert.notEqual(four.aligns, four.genes,
      `in forced colours chapter 4 paints both measures ${four.aligns}`);
    assert.notEqual(four.aligns, four.track,
      'in forced colours chapter 4 paints a bar the colour of the track it sits in');
    assert.equal(four.prose, 'auto', 'the prose should take the system colours, which is the point of the mode');

    await hcPage.goto(base + '#half-of-each');
    await hcPage.waitForSelector('#gam .chrbar');
    const five = await hcPage.evaluate(() => getComputedStyle(document.querySelector('#gam .chrbar')).backgroundImage);
    assert.match(five, /linear-gradient/, 'in forced colours a chromosome is drawn as nothing at all');

    await hcPage.goto(base + '#a-face');
    await hcPage.waitForSelector('.person');
    const eight = await hcPage.evaluate(() => {
      const bg = sel => getComputedStyle(document.querySelector(sel)).backgroundColor;
      return { right: bg('.person.right'), wrong: bg('.person.wrong'), fill: bg('.pfill.auc'), track: bg('.ptrack') };
    });
    assert.notEqual(eight.right, eight.wrong, 'in forced colours a right call and a wrong one are the same mark');
    assert.notEqual(eight.fill, eight.track, 'in forced colours chapter 8 fills a track with the track');
  } finally {
    await hc.close();
  }
}

// Chapter 6 says "Nothing below is real" once, at the top of the case, and the stepper then redraws in
// place without ever scrolling — so four presses of Next left a reader on a phone looking at ten invented
// names in a chapter about a murder with the heading and the flag both above the top of the screen.
{
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('a[href="#match-list"]');
  await page.waitForSelector('.steps button');
  for (const i of [0, 3, 5, 7]) {
    await page.click(`.steps button[data-s="${i}"]`);
    assert.match((await page.textContent('.stepbody h4')).replace(/\s+/g, ' '), /invented case$/,
      `step ${i + 1} does not carry the flag in its own heading`);
  }
  // Read to the foot of a long step, the way somebody would, then press Next.
  await page.click('.steps button[data-s="4"]');
  await page.$eval('#next', e => e.scrollIntoView({ block: 'end' }));
  await settle();
  const above = await page.evaluate(() => document.querySelector('.stepbody h4').getBoundingClientRect().top);
  assert.ok(above < 0, 'the test did not get the step heading off the screen to begin with');
  await page.click('#next');
  await stillScrolling();
  const seen = await page.evaluate(() => {
    const h = document.querySelector('.stepbody h4').getBoundingClientRect();
    return { top: Math.round(h.top), vh: innerHeight, y: Math.round(scrollY) };
  });
  assert.ok(seen.top > 0 && seen.top < seen.vh / 2,
    `after Next the new step's heading is at ${seen.top} of ${seen.vh}`);
  // But a tap on something inside a step redraws the same panel, and must not move the page under it.
  await page.click('.steps button[data-s="3"]');
  await settle();
  const before = await page.evaluate(() => Math.round(scrollY));
  await page.click('.db');
  await settle();
  assert.equal(await page.evaluate(() => Math.round(scrollY)), before,
    'picking a database inside a step scrolled the panel out from under the reader');
}
await page.setViewportSize({ width: 390, height: 844 });

// Chapter 6's eight-step walkthrough said which step you were on with a class on the <li> and nothing
// else: all eight buttons reported aria-current, aria-pressed and aria-selected as null, and done against
// still-to-come was colour alone. A reader being read to heard eight identical buttons.
{
  await page.click('a[href="#match-list"]');
  await page.waitForSelector('.steps button');
  await page.click('.steps button[data-s="3"]');
  const marks = await page.$$eval('.steps button', bs => bs.map(b => ({
    current: b.getAttribute('aria-current'),
    name: b.textContent.replace(/\s+/g, ' ').trim(),
  })));
  assert.deepEqual(marks.map(m => m.current), [null, null, null, 'step', null, null, null, null],
    'the current step is not the one and only button marked, or the rest say "false" out loud');
  assert.deepEqual(marks.map(m => / , done$|, done$/.test(m.name)), [true, true, true, false, false, false, false, false],
    'the steps already walked do not say so in their name');
  assert.match(marks[3].name, /^Where you can search$/, 'the current step picked up a suffix of its own');
  // And the suffix is for the ear only: it must not be on the screen.
  const painted = await page.$$eval('.steps button', bs => bs.map(b => b.getBoundingClientRect().width));
  assert.ok(painted.every(w => w > 20 && w < 260), `a step button is ${Math.max(...painted)}px wide`);
}

// Chapter 6's four databases ask the reader to guess which could be searched in 2026, and the step never
// told them how they had done: picking a database revealed its own answer on the spot, so the answer to
// the second was on screen before the guess at the third, and the only line at the end said how many
// could be searched, which is not a score. Chapter 4's quiz says "Right" or "No" to every question. The
// picks are the guess now, a button is the reveal, and the guess is scored before the answers go up.
{
  const { DATABASES } = await import('../js/case.js');
  // Off the chapter and back, so the step is the one a reader meets: leave() empties the picks.
  const freshStep = async () => {
    await page.click('a[href="#thread"]');
    await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
    await page.click('a[href="#match-list"]');
    await page.waitForSelector('.steps');
    const i = await page.$$eval('.steps button', bs => bs.findIndex(b => /where you can search/i.test(b.textContent)));
    assert.ok(i > 0, 'chapter 6 has no database step');
    await page.click(`.steps button[data-s="${i}"]`);
    await page.waitForSelector('.dbs .db');
  };
  await freshStep();
  const pressed = () => page.$$eval('.dbs .db', bs => bs.map(b => b.getAttribute('aria-pressed')));
  const body = async () => (await page.textContent('.stepbody')).replace(/\s+/g, ' ');
  assert.deepEqual(await pressed(), DATABASES.map(() => 'false'), 'the step opens with a database picked');
  // Nothing is revealed by guessing, and a guess can be taken back — a mis-tap used to give an answer away
  // with no way to undo it.
  await page.click('.dbs .db');
  assert.equal((await pressed())[0], 'true', 'pressing a database did not pick it');
  assert.match(await page.textContent('.dbs .db'), /you say searchable/i,
    'a picked database does not show on the card what the reader said about it');
  assert.doesNotMatch(await body(), /Searchable|Not permitted/, 'a pick gave the answer away before the check');
  await page.click('.dbs .db');
  assert.equal((await pressed())[0], 'false', 'a database cannot be un-picked');
  // A wrong guess on purpose: pick the first two, which are the two that could be searched, and the last,
  // which could not. Three right of four.
  const want = [0, 1, 3];
  for (const i of want) await page.click(`.dbs .db:nth-child(${i + 1})`);
  assert.doesNotMatch(await body(), /right|wrong/i, 'the guess was scored before the reveal was asked for');
  await page.click('#dbcheck');
  const said = await body();
  const ok = DATABASES.filter(d => d.allows).length;
  assert.equal(ok, 2, 'two of the four could be searched');
  const right = DATABASES.filter((d, i) => want.includes(i) === d.allows).length;
  assert.equal(right, 3, 'picking the first two and the last should be three of the four right');
  assert.match(said, /Three right, one wrong\./, `the guess was not scored: ${said.slice(0, 200)}`);
  assert.match(said, /Two of the four could be searched\./,
    `the count of what could be searched is gone, or reads as the score: ${said.slice(0, 200)}`);
  assert.doesNotMatch(said, /Two of four\./, 'the old verdict is back');
  // Every card says what it allowed, and only the one the reader got wrong says so.
  const cards = await page.$$eval('.dbs .db', bs => bs.map(b => b.textContent.replace(/\s+/g, ' ')));
  assert.equal(cards.length, 4);
  for (const [i, c] of cards.entries()) {
    assert.match(c, DATABASES[i].allows ? /Searchable/ : /Not permitted/, `card ${i} does not say what it allowed`);
    assert.equal(/not what you said/i.test(c), !want.includes(i) !== !DATABASES[i].allows,
      `card ${i} marks the reader's guess wrongly: ${c.slice(0, 120)}`);
  }
  // And the cards stop toggling, so the score cannot drift away from the guess it counted. aria-disabled
  // keeps the card focusable and still takes a click, so this presses it the way the DOM would.
  await page.$eval('.dbs .db', el => el.click());
  assert.deepEqual(await pressed(), ['true', 'true', 'false', 'true'], 'a card still toggles after the reveal');
  assert.match(await body(), /Three right, one wrong\./, 'the score moved after the answers were up');
  // All four right reads as all four right, not as "four right, no wrong".
  await freshStep();
  for (const i of [0, 1]) await page.click(`.dbs .db:nth-child(${i + 1})`);
  await page.click('#dbcheck');
  const perfect = await body();
  assert.match(perfect, /All four right\./, `a perfect guess reads "${perfect.slice(0, 120)}"`);
  assert.doesNotMatch(perfect, /not what you said/i, 'a perfect guess was marked wrong somewhere');
  // And guessing nothing is still a guess: the two that could not be searched are right by silence.
  await freshStep();
  await page.click('#dbcheck');
  assert.match(await body(), /Two right, two wrong\./, 'picking nothing is not scored as an answer');
}

// Two of this round's calls landed in the one step and were written as prose under the four cards, because
// a note inside a card has nowhere for a source link to sit: FamilyTreeDNA's setting in the company's own
// words, and the 2019 figure put back with its press release. On a phone the step ran about three screens
// from the top of the cards to the end of its sources, where it had been about two, and the row of source
// links came to about twenty lines. What the two settings are today stays in the open with its sources;
// the 2019 history and the one press release that holds it up go behind the same kind of fold the
// relationship list in the first instrument uses, which has to open under a finger and under the keyboard
// alike.
{
  const freshStep = async () => {
    await page.click('a[href="#thread"]');
    await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
    await page.click('a[href="#match-list"]');
    await page.waitForSelector('.steps');
    const i = await page.$$eval('.steps button',
      bs => bs.findIndex(b => /where you can search/i.test(b.textContent)));
    await page.click(`.steps button[data-s="${i}"]`);
    await page.waitForSelector('.dbs .db');
    await page.click('#dbcheck');
    await page.waitForSelector('#showhist');
  };
  // What a reader can actually read: innerText leaves out what is folded away, where textContent does not.
  const seen = () => page.$eval('.stepbody', el => el.innerText.replace(/\s+/g, ' '));
  const tall = () => page.$eval('.stepbody', el => Math.round(el.getBoundingClientRect().height));
  const TODAY = /its help centre calls taking part .entirely\s+voluntary/;
  const HISTORY = /99% of our customers have chosen to remain in our database/;
  const RELEASE = /FamilyTreeDNA press release, 11 April 2019/;

  await freshStep();
  const shut = await seen();
  assert.match(shut, TODAY, 'what the two settings are today is no longer in the open');
  assert.match(shut, /GEDmatch, Privacy and Security/,
    'the sources for what the settings are today went behind the fold with the history');
  assert.doesNotMatch(shut, HISTORY, 'the 2019 history is not folded away: the step opens on all of it');
  assert.doesNotMatch(shut, RELEASE, 'the press release behind the 2019 figure is still in the open row');
  assert.equal(await page.getAttribute('#showhist', 'aria-expanded'), 'false',
    'the fold says it is open before anybody has opened it');
  assert.equal(await page.getAttribute('#showhist', 'aria-controls'), 'dbhist',
    'the fold does not say what it opens');
  const shutTall = await tall();

  // By finger.
  await page.tap('#showhist');
  const open = await seen();
  assert.match(open, HISTORY, 'tapping the fold did not open the 2019 history');
  assert.match(open, RELEASE, 'the press release did not come with the paragraph it holds up');
  assert.match(open, TODAY, 'opening the history took away what the settings are today');
  assert.equal(await page.getAttribute('#showhist', 'aria-expanded'), 'true',
    'the fold is open and does not say so');
  assert.ok(await tall() > shutTall,
    `the step is no taller with the history open (${await tall()}px against ${shutTall}px shut)`);
  // The button rewrites the panel it sits in, so the press has to come back to it.
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'showhist',
    'the press fell off the fold when it opened');

  // And by keyboard, which is the half a re-render usually breaks.
  await page.focus('#showhist');
  await page.keyboard.press('Enter');
  assert.doesNotMatch(await seen(), HISTORY, 'Enter on the fold did not shut it again');
  await page.keyboard.press(' ');
  assert.match(await seen(), HISTORY, 'Space on the fold did not open it');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'showhist',
    'the keyboard lost the fold between presses');

  // Nothing folded away is reachable by Tab while it is shut: `hidden` takes it out of the order.
  await page.keyboard.press('Enter');
  assert.equal(await page.$$eval('#dbhist a', as => as.filter(a => a.offsetParent !== null).length), 0,
    'a link inside the shut fold is still on the page');

  // Off the chapter and back leaves it shut, the way the picks and the reveal are left.
  await page.tap('#showhist');
  assert.match(await seen(), HISTORY, 'the fold would not open again');
  await freshStep();
  assert.doesNotMatch(await seen(), HISTORY, 'the fold stayed open after leaving the chapter and coming back');
}

// Chapters 6 and 9 both tell the reader how big the pool police can search is, and they told them two
// different things: six said "somewhere between three and four million people", nine said "under 2 million
// profiles, about 3 per cent of the kits that exist". The 2 million was typed in and no source supports it.
// Both now print one figure — the kits in the two databases police may search at all, added up from the
// rows chapter 9 charts — and both say that figure is the ceiling and not the pool, because what is inside
// it is not published.
{
  const { DATABASES } = await import('../js/case.js');
  const { REACH } = await import('../js/consumer.js');
  const m = (REACH.policeDbs / 1000000).toFixed(0);
  // Off the chapter and back, so leave() empties the picks the block above left behind.
  await page.click('a[href="#thread"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'thread');
  await page.click('a[href="#match-list"]');
  await page.waitForSelector('.steps');
  const where = await page.$$eval('.steps button',
    bs => bs.findIndex(b => /where you can search/i.test(b.textContent)));
  await page.click(`.steps button[data-s="${where}"]`);
  await page.waitForSelector('.dbs .db');
  await page.click('#dbcheck');
  const six = (await page.textContent('.stepbody')).replace(/\s+/g, ' ');
  assert.match(six, new RegExp(`about ${m} million kits`),
    `chapter 6 does not quote the ${m} million kits: ${six.slice(0, 200)}`);
  assert.match(six, /ceiling, though, and not the pool/, 'chapter 6 no longer says the pool is smaller');
  assert.doesNotMatch(six, /three and four million/, 'chapter 6 is back to a range of its own');

  await page.click('a[href="#your-own"]');
  await page.waitForFunction(() => document.getElementById('stage').dataset.chapter === 'your-own');
  const nine = (await page.textContent('#stage')).replace(/\s+/g, ' ');
  assert.match(nine, new RegExp(`${m} million kits in the other two`),
    'chapter 9 quotes a different pool from chapter 6');
  assert.match(nine, /the ceiling and not the pool/, 'chapter 9 no longer says the pool is smaller');
  assert.doesNotMatch(nine, /under \d+ million profiles/, 'the unsourced searchable figure is back');
}

// Chapter 6's match list prints a second number under the caption "longest" for all ten matches, and
// nothing on the site said what it was: grepping js/ for "longest" found the template and a comment in
// case.js and nothing else. It is the half of the chapter that explains why the tail is thrown away.
{
  await page.click('a[href="#match-list"]');
  await page.waitForSelector('.steps');
  const matches = await page.$$eval('.steps button', bs => bs.findIndex(b => /match list/i.test(b.textContent)));
  assert.ok(matches > 0, 'chapter 6 has no match-list step');
  await page.click(`.steps button[data-s="${matches}"]`);
  await page.waitForSelector('.mlist .mrow');
  const said = (await page.textContent('.stepbody')).replace(/\s+/g, ' ');
  assert.match(said, /longest single unbroken stretch/,
    'the second number on every row of the match list is never named');
  assert.match(said, /same total in quite different shapes/,
    'nothing says two people can share one total in different shapes');
  // And the number itself has to be on the screen at phone width, where the stylesheet used to hide the
  // whole column — so the step talked about a second number a reader on a phone could not see.
  const seg = await page.$$eval('.mlist .mseg', es => es.map(e => {
    const r = e.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), text: e.textContent.replace(/\s+/g, ' ') };
  }));
  assert.equal(seg.length, 10, 'the match list lost its longest-stretch column');
  for (const c of seg) assert.ok(c.w > 20 && c.h > 10, `the longest-stretch column is ${c.w}x${c.h}`);
  assert.match(seg[0].text, /^48 cMlongest$|^48 cM ?longest$/, `the top match reads "${seg[0].text}"`);
  // Nothing may be pushed out of its row to make space for it.
  const spill = await page.$$eval('.mlist .mrow', rows => rows.filter(r => {
    const rr = r.getBoundingClientRect();
    return [...r.children].some(c => c.getBoundingClientRect().right > rr.right + 0.5);
  }).length);
  assert.equal(spill, 0, 'a match row overflows its own width');
}

// Chapter 6's narrowing step quotes Erlich et al. 2018 inside quotation marks, and four words went missing
// from inside them. A quotation has to be the sentence the paper prints, so the e2e walks to the end of the
// narrowing and reads it. The last filter shows the paper's own outcome, not a percentage worked backwards.
{
  const { FILTERS, START_POOL } = await import('../js/case.js');
  await page.click('a[href="#match-list"]');
  await page.waitForSelector('.steps');
  const narrow = await page.$$eval('.steps button', bs => bs.findIndex(b => /Narrow/i.test(b.textContent)));
  assert.ok(narrow > 0, 'chapter 6 has no narrowing step');
  await page.click(`.steps button[data-s="${narrow}"]`);
  await page.waitForSelector('.filters .filt');
  const chips = await page.$$eval('.filters .fc', els => els.map(e => e.textContent.trim()));
  assert.deepEqual(chips, ['−57%', '−91%', '−50%', 'to 1–2'],
    'the narrowing shows a percentage for a step the paper gives no percentage for');
  // The step used to open on "850 people left — of 850 to begin with": what the pool started at is only
  // worth saying once a filter has taken something off it.
  const pool = async () => (await page.textContent('.poolnum')).replace(/\s+/g, ' ').trim();
  assert.doesNotMatch(await pool(), /to begin with/,
    `the step opens on "${await pool()}", with nothing switched on`);
  await page.click(`.filt[data-f="${FILTERS[0].id}"]`);
  assert.match(await pool(), new RegExp(`of ${START_POOL} to begin with`),
    'with a filter on, the readout no longer says what the pool started at');
  for (const f of FILTERS.slice(1)) await page.click(`.filt[data-f="${f.id}"]`);
  const after = (await page.textContent('.stepbody')).replace(/\s+/g, ' ');
  assert.match(after, /one or two people left/i, 'the paper says one to two individuals, not one');
  assert.ok(after.includes('“the main barrier is not finding a match or theoretical power to prune the search space.”'),
    `the Erlich quotation is not the sentence the paper prints: ${after.slice(-400)}`);
}

// Chapter 4's table is two columns of percentages to one decimal, and the two whole numbers in the data
// (gorilla 91, rhesus 82) printed as "91%" and "82%" among "91.4%" and "90.3%", because JavaScript drops a
// trailing zero. Every figure in a column has to be written to the same precision.
await page.click('a[href="#not-just-us"]');
await page.waitForSelector('.sprow');
{
  const odd = await page.$$eval('.sprow em', els => els.map(e => e.textContent.trim())
    .filter(t => /%$/.test(t) && !/^\d+\.\d%$/.test(t)));
  assert.deepEqual(odd, [], 'chapter 4 prints percentages at two different precisions');
}

// And the two column headings have to fit above the table rather than stand in front of it. The grid that
// makes room for a number beside each bar was being reused for heading cells, which have no number in
// them, so each heading had the 1fr track and 2.6em of nothing: "How much of your genome lines up with
// theirs" wrapped to seven one-word lines and the header stood 138px tall at 320px and 109px at 390px.
for (const [width, most] of [[390, 70], [320, 95]]) {
  await page.setViewportSize({ width, height: 844 });
  await page.waitForTimeout(100);
  const tall = await page.evaluate(() => {
    const h = document.querySelector('.sphead');
    return getComputedStyle(h).display === 'none' ? 0 : h.getBoundingClientRect().height;
  });
  assert.ok(tall <= most,
    `at ${width}px chapter 4's two column headings are ${Math.round(tall)}px tall before a row of data`);
}

// And the bars have to be wide enough to carry the comparison the chapter is built on. Three columns at
// 320px left each track 11.6px — Chimpanzee's 91.4% was 10.6px of fill against Mouse's 3.8px, the whole
// story in seven pixels. Below 376px the row stacks and each bar names its own measure; at 390px, where
// 46.6px of track still reads, the two columns stay.
for (const [width, least] of [[320, 60], [360, 90]]) {
  await page.setViewportSize({ width, height: 844 });
  await page.waitForTimeout(100);
  const seen = await page.evaluate(() => {
    const row = [...document.querySelectorAll('.sprow')].find(r => /Chimpanzee/.test(r.textContent));
    const bars = [...row.querySelectorAll('.spbar')];
    return {
      track: row.querySelector('.sptrack').getBoundingClientRect().width,
      labels: bars.map(b => getComputedStyle(b, '::before').content),
      stacked: new Set(bars.map(b => Math.round(b.getBoundingClientRect().top))).size === bars.length,
      wide: document.documentElement.scrollWidth - innerWidth,
    };
  });
  assert.ok(seen.track >= least,
    `at ${width}px chapter 4's species bars are ${Math.round(seen.track)}px wide`);
  assert.ok(seen.stacked, `at ${width}px chapter 4's two bars are still side by side`);
  assert.deepEqual(seen.labels, ['"genome"', '"genes"'],
    `at ${width}px chapter 4's stacked bars do not say which measure each one is`);
  assert.equal(seen.wide, 0, `chapter 4's stacked table runs off the side at ${width}px`);
}
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(100);
{
  const sideBySide = await page.evaluate(() => {
    const row = [...document.querySelectorAll('.sprow')].find(r => /Chimpanzee/.test(r.textContent));
    const tops = [...row.querySelectorAll('.spbar')].map(b => Math.round(b.getBoundingClientRect().top));
    return new Set(tops).size === 1;
  });
  assert.ok(sideBySide, 'chapter 4 stacked its table at 390px, where the two columns still read');
}

// Chapter 3's scale is in copies of a letter. Two sentences on it are about people instead, and both said
// "three people in ten" — the 28% copy frequency with the word changed. Under Hardy–Weinberg it is 49%.
{
  const { carriers } = await import('../js/variants.js');
  const { FREQ } = await import('../js/frequencies.js');
  const people = `${Math.round(carriers(FREQ.rs1801406.af) * 100)}%`;
  await page.click('a[href="#one-letter"]');
  await page.waitForSelector('.pairs2 .pair');
  const said = (await page.textContent('#stage')).replace(/\s+/g, ' ');
  assert.doesNotMatch(said, /three (people )?in ten/i, 'chapter 3 still reads a copy frequency as a headcount');
  for (const where of ['.pairs2', '#stage']) {
    const text = (await page.textContent(where)).replace(/\s+/g, ' ');
    assert.match(text, new RegExp(`about ${people} of people`),
      `${where} does not quote the carrier share the frequency implies (${people})`);
  }
}

// Chapter 5's gamete readout says how many times this run was cut, the average for that parent, and then the
// average for both parents, in one paragraph. The last pair was typed in by hand and said 42 where the map
// says 41, two sentences under the 41. All three figures have to come off the same map.
{
  const { MALE_TOTAL_CM, FEMALE_TOTAL_CM } = await import('../js/genetic-map.js');
  const egg = Math.round(FEMALE_TOTAL_CM / 100), sperm = Math.round(MALE_TOTAL_CM / 100);
  await page.click('a[href="#half-of-each"]');
  await page.waitForSelector('#read-a');
  for (const [who, avg] of [['mother', egg], ['father', sperm]]) {
    await page.click(`[data-parent="${who}"]`);
    const said = (await page.textContent('#read-a')).replace(/\s+/g, ' ');
    assert.match(said, new RegExp(`average of about ${avg} for an? (egg|sperm)`),
      `chapter 5's ${who} readout does not quote the map's average of ${avg}: ${said}`);
    assert.match(said, new RegExp(`Eggs are cut about ${egg} times and sperm about ${sperm}\\b`),
      `chapter 5's closing sentence disagrees with the map (${egg} and ${sperm}): ${said}`);
  }
}

// Every slider on the site is a 44px tap target, which is the call chapter 1 made and chapters 5 and 6 then
// missed: both of theirs were the browser's own 16px.
for (const id of ['half-of-each', 'match-list', 'thread']) {
  await page.click(`a[href="#${id}"]`);
  await page.waitForFunction(i => document.getElementById('stage').dataset.chapter === i
    && document.querySelector('#stage input[type="range"]'), id);
  const short = await page.$$eval('#stage input[type="range"]',
    els => els.map(e => [e.id, Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 44));
  assert.deepEqual(short, [], `a slider in chapter ${id} is under 44px tall`);
}

// Chapter 1's zoom is the whole instrument, so it gets the column it sits in rather than a slice of it. A
// `.controls` rule written for another chapter once made the label a flex item, and the input's `width: 100%`
// then resolved against the label's own 133px — at every width, desktop included.
await page.click('a[href="#thread"]');
await page.waitForSelector('#thread-zoom');
for (const width of [390, 1280]) {
  await page.setViewportSize({ width, height: 844 });
  const { zoom, column } = await page.evaluate(() => {
    const z = document.getElementById('thread-zoom');
    return { zoom: z.getBoundingClientRect().width, column: z.closest('.controls').getBoundingClientRect().width };
  });
  assert.ok(zoom >= column * 0.8,
    `at ${width}px the zoom slider is ${Math.round(zoom)}px of a ${Math.round(column)}px column`);
}
await page.setViewportSize({ width: 390, height: 844 });


// Fits a phone: nothing scrolls sideways.
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'the page scrolls sideways on a phone');

// Nothing is stored. It is the project's first promise, so it is checked rather than only written down:
// after a run through every chapter there is nothing in localStorage, nothing in sessionStorage, no
// cookie and no database. The service worker's copy of the files is in CacheStorage, and is the file
// list, not anything the reader did.
assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage), document.cookie]),
  [[], [], ''], 'something was stored in the browser');
assert.deepEqual(await ctx.cookies(), [], 'a cookie was set');
assert.deepEqual(await page.evaluate(async () => (await indexedDB.databases?.() ?? []).map(d => d.name)), [],
  'a database was opened');

// The offline copy has to be the whole app, and it has to open: both checks below need the worker installed.
await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 10000 });

// "Works offline and installs to a phone's home screen" is the one promise in the README nothing checked.
// Chromium reads the manifest the same way a phone does, and hands back what it got; what it needs to offer
// an install is a manifest that resolves and parses, a name, a display mode that is not a browser tab, and an
// icon of at least 144px that is really there. (Page.getInstallabilityErrors is not used: in this headless
// build it answers [] for a page with no manifest and no worker at all, so it could never fail.)
{
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Page.enable');
  const got = await cdp.send('Page.getAppManifest');
  await cdp.detach();
  assert.deepEqual(got.errors, [], 'the manifest did not parse cleanly');
  assert.match(got.url, /\/manifest\.webmanifest$/, `the page links no manifest: "${got.url}"`);
  const m = JSON.parse(got.data || '{}');
  assert.equal(m.name, 'Four Letters', 'the manifest does not name the app');
  assert.ok(['fullscreen', 'standalone', 'minimal-ui'].includes(m.display),
    `a manifest with display "${m.display}" installs as a browser tab, not an app`);
  assert.ok(m.icons?.some(i => i.sizes === 'any' || i.sizes.split(' ').some(z => parseInt(z, 10) >= 144)),
    'the manifest has no icon big enough to install with');
  const icons = await page.evaluate(srcs => Promise.all(srcs.map(async src => {
    const r = await fetch(src);
    return `${src} ${r.status} ${r.headers.get('content-type')}`;
  })), m.icons.map(i => i.src));
  assert.deepEqual(icons.filter(i => !/ 200 image\//.test(i)), [], 'the manifest names an icon that is not an image');
}

// The sources page: the same registry in one place, grouped by the chapter that cites each source, so
// that checking the piece does not mean walking nine chapters and copying links out of forty cards. It
// is an index, not a replacement — the chapters' own citations are untouched — and it is reached from
// the footer rather than from the chapter bar, so the piece is still nine chapters.
{
  const sourcePage = await ctx.newPage();
  const threw = [];
  sourcePage.on('pageerror', e => threw.push(e.message));
  sourcePage.on('request', r => { if (!r.url().startsWith(base)) problems.push('sources left the site: ' + r.url()); });
  await sourcePage.goto(base + 'sources.html');
  await sourcePage.waitForSelector('.biblio-list a');
  assert.deepEqual(threw, [], 'the sources page threw');

  // The nine chapters, in order, each one a link back into the piece.
  const names = ['The thread', 'Reading it', 'One letter', 'Not just us', 'Half of each',
    'The match list', 'What a hair can say', 'The face it won\u2019t give you', 'Your own'];
  assert.deepEqual(await sourcePage.evaluate(() =>
    [...document.querySelectorAll('.biblio-chapter h2 a')].map(a => `${a.getAttribute('href')} ${a.textContent}`)),
  ids.map((id, i) => `index.html#${id} ${i + 1}. ${names[i]}`),
  'the sources page is not the nine chapters in order');

  // Every source in the registry is on it, under each chapter that cites it, and nothing else is.
  const listed = await sourcePage.evaluate(() => [...document.querySelectorAll('.biblio-chapter')].map(sec => [
    sec.querySelector('h2 a').getAttribute('href').replace('index.html#', ''),
    [...sec.querySelectorAll('.biblio-list li')].map(li => li.id.replace(/^src-/, '')),
  ]));
  const want = ids.map(id => [id, Object.entries(SOURCES).filter(([, v]) => v.in.includes(id)).map(([k]) => k)]);
  assert.deepEqual(listed, want, 'the sources page is not the registry grouped by the chapter that cites it');
  const n = Object.keys(SOURCES).length;
  assert.equal((await sourcePage.evaluate(() => [...document.querySelectorAll('.biblio-list li')].length)),
    want.reduce((t, [, keys]) => t + keys.length, 0));
  assert.match((await sourcePage.textContent('#howmany')).replace(/\s+/g, ' '),
    new RegExp(`^${n} sources, under the chapter that cites each one\\.`),
    'the sources page does not say how many sources there are');
  // Each link goes where the registry says, and opens away from the page.
  const hrefs = await sourcePage.evaluate(() =>
    [...document.querySelectorAll('.biblio-list li')].map(li =>
      [li.id.replace(/^src-/, ''), li.querySelector('a').href, li.querySelector('a').target]));
  for (const [key, href, target] of hrefs) {
    assert.equal(href, SOURCES[key].url, `the sources page sends "${key}" somewhere else`);
    assert.equal(target, '_blank', `"${key}" on the sources page opens over the page`);
  }
  // And the footer of the piece is how you reach it.
  await sourcePage.close();
  assert.equal(await page.evaluate(() =>
    document.querySelector('.jd-foot a[href="sources.html"]')?.textContent), 'Sources',
  'nothing in the footer reaches the sources page');
}

// Every file the nine chapters load has to be in SHELL, or the copy is not the app. A file left out of SHELL
// fails silently: offline() answers index.html for anything the copy hasn't got, so a missing chapter module
// comes back 200 as the whole HTML page, the import throws, and the reader gets the "didn't load" card. The
// server records every path it is asked for; a fresh page, because a module already imported in this one is
// never fetched again, and under the worker every fetch goes to the server (no-cache) rather than to the
// browser's own ten-minute copies.
{
  asked = new Set();
  const walk = await ctx.newPage();
  const threw = [];
  walk.on('pageerror', e => threw.push(e.message));
  await walk.goto(base);
  for (const id of ids) {
    await walk.evaluate(i => { location.hash = '#' + i; }, id);
    await walk.waitForFunction(i => document.getElementById('stage')?.dataset.chapter === i
      && document.querySelector('#stage h2'), id, { timeout: 15000 });
  }
  await walk.close();
  const loaded = [...asked].sort();
  asked = null;
  assert.deepEqual(threw, [], 'a chapter threw while the file list was being collected');
  // sw.js itself is the only same-origin file that is deliberately not in the list it carries: the browser
  // fetches the worker's own script, and a worker cannot usefully keep a copy of itself.
  const keeps = new Set(shell.map(f => '/' + (f === './' ? '' : f)));
  const notKept = loaded.filter(u => u !== '/sw.js' && !keeps.has(u));
  assert.deepEqual(notKept, [], 'the nine chapters load files sw.js does not keep: add them to SHELL and bump CACHE');
  // And the walk has to have been worth something: every chapter module was fetched, so a chapter dropped
  // from SHELL shows up above rather than passing for want of a request.
  assert.equal(loaded.filter(u => u.startsWith('/js/chapters/')).length, 9,
    'the file list was collected without loading all nine chapter modules');
}

// Works offline once it has been opened. The server goes down as well as the browser: in some Chromium builds the
// browser's offline switch alone doesn't stop the service worker's own requests, and this passed with no copy at all.
networkTroubleOnPurpose = true;   // from here down the connection is cut and stalled deliberately
const title = await page.title();
// The page opened from a link with a query string (a shared link's ?fbclid=…) is kept in the copy under its plain
// address: see the release below.
await page.goto(base + '?x=1');
await page.goto(base);
net = 'down';
await ctx.setOffline(true);
await page.reload();
assert.equal(await page.title(), title, 'the page did not open offline');
await ctx.setOffline(false);

// And all nine chapters open offline after one visit, which is what SHELL is for and what the README
// promises. The title proved nothing on its own: js/app.js sets it from its own chapter registry before the
// module is fetched, so a chapter the copy hasn't got carries the right title over the top of the "This
// chapter didn't load" card. #retry is that card's own marker, and the only thing that tells the two apart.
// It takes a fresh context: in the page above the worker has itself fetched and kept all nine chapters over
// the course of this run, so the copy is whole there however short SHELL is. A reader who opens the root and
// then loses signal has only what install() put in the copy, and that is only SHELL.
{
  net = 'up';   // the check above left the server down
  const cold = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const coldPage = await cold.newPage();
  const threw = [];
  coldPage.on('pageerror', e => threw.push(e.message));
  await coldPage.goto(base);
  await coldPage.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 });
  // install() fetches the whole list before it finishes, so wait until the copy holds all of it.
  await until(async () => await coldPage.evaluate(async n =>
    (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).length)))
      .reduce((a, b) => a + b, 0) >= n, shell.length), 25000, 'the offline copy was never filled in');
  net = 'down';
  await cold.setOffline(true);
  await coldPage.reload();
  for (const id of ids) {
    const before = threw.length;
    await coldPage.evaluate(i => { location.hash = '#' + i; }, id);
    await coldPage.waitForFunction(i => document.getElementById('stage')?.dataset.chapter === i
      && document.querySelector('#stage h2'), id, { timeout: 15000 });
    assert.equal(await coldPage.evaluate(() => !!document.querySelector('#stage #retry')), false,
      `offline after one visit, chapter ${id} showed the "didn't load" card: sw.js is not keeping a file it needs`);
    assert.deepEqual(threw.slice(before), [], `offline after one visit, chapter ${id} threw`);
  }
  // And so does the sources page, which is the artifact somebody takes away: it is in SHELL with the rest.
  await coldPage.goto(base + 'sources.html');
  await coldPage.waitForSelector('.biblio-list a', { timeout: 15000 });
  assert.equal(await coldPage.title(), 'Sources — Four Letters', 'the sources page did not open offline');
  assert.ok(await coldPage.evaluate(() => document.querySelectorAll('.biblio-list li').length > 50),
    'the sources page opened offline with nothing on it');
  await cold.close();
  net = 'up';
}

// On a connection that's up but not answering, it opens from the copy too, after the worker's few seconds' wait for
// the network: the page and every file it loads (were any of them left waiting on the network, it wouldn't open).
net = 'stalled';
const t0 = Date.now();
await page.reload({ timeout: 10000 }).catch(() => {});
const took = Date.now() - t0;
assert.ok(took < 8000, `the page took ${took} ms to open on a stalled connection`);
assert.equal(await page.title(), title, 'the page did not open on a stalled connection');
await unstall();

// On a connection that answers for the page but then holds on to the files it loads, it opens too: after the same
// wait, a file the copy has comes from it, and the rest of that page's files come from it straight away.
net = 'files stalled';
const t1 = Date.now();
await page.reload({ timeout: 10000 }).catch(() => {});
const took1 = Date.now() - t1;
assert.ok(took1 < 7000 && await page.evaluate(() => document.readyState) === 'complete', `the page took ${took1} ms to open when the files it loads stalled`);
await unstall();

// But never as a mix of two releases: a page the network has started sending newer files than the copy's (here the
// next release's css, the page itself unchanged), or a page newer than the copy's, waits on for the network.
const waitsForNetwork = async what => {
  await page.reload({ timeout: 5500 }).catch(() => {});
  assert.notEqual(await page.evaluate(() => document.readyState), 'complete', what);
};
release = 'files';
net = 'scripts stalled';
await waitsForNetwork("the copy's scripts opened a page beside the next release's css");
release = false;
await unstall();
await page.waitForFunction(() => document.readyState === 'complete');
release = true;
net = 'files stalled';
await waitsForNetwork("the copy's files opened the next release's page");
await unstall();
await page.waitForFunction(() => document.readyState === 'complete');

// A new release: every file in the new copy comes from the server, though the browser still has its own copies of
// the old ones for ten minutes. (The next release changes index.html, and so FILES in sw.js, as a real one does.)
// It also clears out this project's own older copies, and only those: the tools at junkdrawer.works/REPO/ share
// one Cache Storage, so a looser match than the exact name would take a neighbour's copy with it. One of each
// goes in before the release, and which of them survives it is the whole of that rule.
await page.evaluate(async () => { await caches.open('four-letters-v0'); await caches.open('kerf-v1'); });
release = true;
await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
await until(() => page.evaluate(async () => !!(await (await caches.match('index.html'))?.text())?.includes('<!-- the next release -->')),
  10000, "the new release's offline copy kept the old index.html");
await until(() => page.evaluate(async () => !(await caches.keys()).includes('four-letters-v0')), 10000,
  'a new release left an older copy of its own behind: four-letters-v0');
assert.equal(await page.evaluate(async () => (await caches.keys()).includes('kerf-v1')), true,
  "a new release deleted another project's copy: kerf-v1");
await page.evaluate(() => caches.delete('kerf-v1'));   // the checks below expect this project's copy on its own
// With the network down, the page opens from the new release's copy, not from an old page kept under ?x=1 (which
// would run the old index.html with the new release's files).
net = 'down';
await ctx.setOffline(true);
await page.reload();
assert.equal(await page.evaluate(() => [...document.childNodes].some(n => n.nodeType === Node.COMMENT_NODE && n.data.includes('the next release'))), true,
  'offline after a release, the page opened from an old copy kept under its query string');
assert.deepEqual(await page.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).map(r => r.url).filter(u => u.includes('?'))), [],
  'the copy kept a page under its query string');
await ctx.setOffline(false);
net = 'up';
release = false;

assert.deepEqual(problems, [], 'problems while using it');
await browser.close();
server.close();

// sw.js changes whenever a file it keeps does, so a release replaces the whole offline copy at once: FILES in sw.js is
// a fingerprint of every file in SHELL (sha1 of each, in the list's order, an address like './' read as its
// index.html; the first 8 hex of the sha1 of those).
const all = createHash('sha1');
for (const f of shell) all.update(createHash('sha1').update(await readFile(join(root, f.endsWith('/') ? f + 'index.html' : f))).digest());
const files = all.digest('hex').slice(0, 8);
assert.equal(sw.match(/const FILES = '([0-9a-f]*)'/)?.[1], files, `a file sw.js keeps for offline has changed: set FILES in sw.js to '${files}'`);
console.log('all good');
