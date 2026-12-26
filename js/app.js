// Four Letters — the shell. Nine chapters, one on screen at a time, each one its own module that is only
// fetched when you open it. The hash is the address of a chapter, so any chapter can be linked to or
// shared; an instrument inside a chapter may add its own setting after a slash (see js/address.js).
//
// The nine themselves are in js/contents.js, which is also what the way onward at the foot of a chapter
// is drawn from.

import { parseHash, openedAt, currentHash, readSetting, mounted } from './address.js';
import { CHAPTERS, chapterAt, numbered } from './contents.js';
import { spell } from './format.js';
import { armTerms } from './terms.js';

// A word the piece teaches opens its own one-line definition when it is tapped. The words are inside the
// chapters, which rewrite their own markup, so the listeners live out here and are set once.
armTerms();

const rail = document.getElementById('rail');
const stage = document.getElementById('stage');
const onward = document.getElementById('onward');
const railAt = document.getElementById('rail-at');
const progress = document.getElementById('rail-progress');

// Nothing a reader could see said how many chapters there are. Counted off the list rather than written
// into the opening lines, so the sentence stays right whatever the list becomes.
const howMany = spell(CHAPTERS.length);
document.getElementById('howmany').textContent =
  `${howMany[0].toUpperCase()}${howMany.slice(1)} chapters, in order.`;

rail.innerHTML = CHAPTERS.map(c =>
  `<li><a href="#${c.id}" data-id="${c.id}"><span class="n">${c.n}</span>${c.title}</a></li>`).join('');

const links = new Map([...rail.querySelectorAll('a')].map(a => [a.dataset.id, a]));

let current = null;      // the chapter on screen
let leave = null;        // what it left behind to clean up (timers, listeners, observers)

// The bar is wider than a phone screen by nearly nine hundred pixels and shows three entries at a time,
// and nothing said so: no arrow, no scrollbar until it is touched, no fade. The same edge fade chapter 2
// puts on its strip of letters, on the same two class names.
const railScroll = document.querySelector('.rail-scroll');
function fadeRail() {
  railScroll.classList.toggle('more-left', railScroll.scrollLeft > 1);
  railScroll.classList.toggle('more-right',
    railScroll.scrollLeft + railScroll.clientWidth < railScroll.scrollWidth - 1);
}
railScroll.addEventListener('scroll', fadeRail, { passive: true });
new ResizeObserver(fadeRail).observe(railScroll);

// The bar is laid out in the fallback font for the first frames, and the entry a chapter opens on is
// parked by scrollIntoView before the real font is in: at 390px, a link straight to chapter 9 left its
// own entry hanging 31px past the right-hand edge of the bar, cut off, with nothing to say so. Park it
// again once the font has landed and the widths are final.
const park = () => {
  links.get(current)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  fadeRail();
};
document.fonts?.ready.then(park);

// The hash is the router's address space, so an address that names no chapter is not a chapter request:
// the skip link's own target is one of those, and so is anything mistyped or re-shared wrong.
// A trailing slash and a capital letter are how a hash gets mistyped or retyped, and neither is worth a
// dead link, so both are read through to the chapter they meant (see parseHash).
const chapterFor = hash => chapterAt(parseHash(hash).name);
// What the address carries after the chapter name, but only when it names one: junk like "#bogus/x" opens
// chapter 1, and chapter 1's address is not the place to put the junk's tail.
const settingIn = hash => (chapterFor(hash) ? parseHash(hash).setting : '');

// How far down the chapter you are, drawn along the bottom edge of the bar. The bar is sticky, so unlike
// anything inside a chapter this is on screen the whole way down: chapter 4 is twelve hundred words, and
// four screens into it there was no way to tell whether one screen was left or ten.
//
// A chapter that fits the screen has no progress to report, and a line pinned at one end or the other of
// a bar that cannot move would be a lie either way, so there it is taken off instead.
function drawProgress() {
  const room = document.documentElement.scrollHeight - innerHeight;
  progress.hidden = room < 40;
  if (progress.hidden) return;
  const at = Math.max(0, Math.min(1, scrollY / room));
  progress.style.setProperty('--at', `${(at * 100).toFixed(2)}%`);
}
addEventListener('scroll', drawProgress, { passive: true });
addEventListener('resize', drawProgress);
// A chapter does not finish growing when it mounts: chapter 5 fills its figures over the next few frames,
// chapter 6 unfolds the rest of a match list on a press, chapter 9 redraws a grid. Watching the page's own
// height keeps the line honest without each of them having to say so. The line is absolutely positioned
// inside the sticky bar, so changing its width cannot change the height this is measuring.
new ResizeObserver(drawProgress).observe(document.body);

// The way onward, at the foot of whichever chapter is on screen. The nine are written as one argument in
// order — chapter 6 opens by pointing back at chapter 5, chapter 8 at chapter 6, chapter 9 at all eight —
// and a chapter used to end at its sources line with nothing after it but the site footer. Reaching the
// next one meant scrolling a whole chapter back to the top and working a sideways strip that is wider than
// a phone screen. It is drawn here rather than in the nine chapter files so that not one of them has to
// know it exists, and so that it cannot disagree with the bar about what comes next.
//
// The last chapter's "next" is the first one: chapter 9 is the recap, and a reader who reaches the end of
// it should be offered the way back in rather than a dead end.
function drawOnward(chapter) {
  const i = CHAPTERS.indexOf(chapter);
  const prev = i > 0 ? CHAPTERS[i - 1] : null;
  const next = i < CHAPTERS.length - 1 ? CHAPTERS[i + 1] : CHAPTERS[0];
  const link = (kind, word, c) => `<a class="onward-${kind}" href="#${c.id}"><span class="onward-dir">${word}
    —</span> <span class="onward-name">${numbered(c)}</span></a>`;
  onward.innerHTML = (prev ? link('prev', 'Previous', prev) : '')
    + link('next', i === CHAPTERS.length - 1 ? 'Start again' : 'Next', next);
}

async function show(chapter, { focus = false, setting = '' } = {}) {
  // A link into the chapter already on screen, set to something else — pasted into the bar, or followed
  // from a message — is a request to see that setting, not a request for nothing to happen. The chapter is
  // opened again from the top, the way opening any link does. An address with no setting at all is left
  // alone, so nothing a reader has set is thrown away by a plainer address arriving.
  const again = current === chapter.id && setting !== '' && setting !== readSetting();
  // Keep the address in step with the chapter on screen: an address that named no chapter, or named one in
  // another case, would otherwise stay in the bar and be re-shared still wrong. replaceState, not push, so
  // Back goes where it went before. A chapter already on screen otherwise keeps the setting its instrument
  // is actually showing, rather than taking one the bar was edited to.
  if (current !== chapter.id || again) openedAt(chapter.id, setting);
  if (location.hash && location.hash !== currentHash()) history.replaceState(null, '', currentHash());
  if (current === chapter.id && !again) return;
  if (typeof leave === 'function') { try { leave(); } catch { /* a chapter that won't let go shouldn't block the next */ } }
  leave = null;
  current = chapter.id;
  // The chapter on screen is the page here, so it is what the title has to name: otherwise nine tabs, nine
  // history entries and nine bookmarks all read "Four Letters", and a reader being read to is told nothing
  // when the chapter changes. index.html keeps the bare name, which is what a reader sees before this runs.
  document.title = `${chapter.title} — Four Letters`;

  for (const [id, a] of links) a.setAttribute('aria-current', String(id === chapter.id));
  park();
  drawOnward(chapter);
  railAt.textContent = `${chapter.n} of ${CHAPTERS.length}`;

  stage.replaceChildren();
  stage.dataset.chapter = chapter.id;

  let mod;
  try {
    mod = await chapter.load();
  } catch {
    stage.innerHTML = `<h2>${chapter.title}</h2><p class="intro">This chapter didn’t load. If you’re offline,
      it may not have been saved yet — open it once with a connection and it will be there next time.</p>
      <p><button class="btn" type="button" id="retry">Try again</button></p>`;
    // `current` keeps naming this chapter, because the address bar still does and the hashchange handler
    // below puts that address back when a fragment names no chapter. Try again clears it for the length
    // of the call instead, so show() does not take its "already on screen" exit and do nothing.
    // The address still names what the reader asked for, setting and all, so Try again asks for the same
    // thing again: a link to one piece of evidence that failed to load used to come back on the default.
    stage.querySelector('#retry').addEventListener('click', () => {
      current = null;
      show(chapter, { focus: true, setting: settingIn(location.hash) });
    });
    return;
  }
  if (current !== chapter.id) return;  // someone moved on while it was loading
  // Cleanup comes in two shapes across the nine: a function mount() returns, and a named leave() export.
  // Both are honoured, so a chapter's listeners and timers go when the reader leaves it.
  const bye = mod.mount(stage);
  leave = typeof bye === 'function' ? bye : (typeof mod.leave === 'function' ? mod.leave : null);
  // The chapter has had its say about what the address carried. Seven of the nine have no setting and
  // never look, so anything after their name goes, the way an unrecognised one does in the other two.
  mounted();
  if (focus) {
    // A chapter opened from the rail is a new page, so it starts at its top. The rail is sticky and the
    // reader's place in the last chapter is not kept (Back doesn't restore it either), so without this a
    // chapter opens at whatever offset the last one was left at, heading and all thousands of pixels up.
    scrollTo({ top: 0 });
    document.getElementById('main').focus({ preventScroll: true });
  }
}

// Tapping the chapter you are already on did nothing at all: the address is the same, so no hashchange
// fires, and show() would take its "already on screen" exit anyway. Six of the nine chapters are five to
// nine and a half screens tall at 390x844 and the rail is the only control that is always reachable, so
// the tap that every phone tab bar answers by going back to the top of the section answered with nothing.
// It lands where a chapter opened from the rail lands, which is the top of it, with the focus on <main>.
rail.addEventListener('click', e => {
  // A held modifier means the reader is asking the browser for something else — a new tab, a new window, a
  // download — and the rail entry is still an ordinary link. Swallowing those would make the chapter you are
  // on the one entry in the bar that cannot be opened in a tab of its own.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const a = e.target.closest('a[data-id]');
  if (!a || a.dataset.id !== current) return;
  e.preventDefault();
  scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  document.getElementById('main').focus({ preventScroll: true });
});

addEventListener('hashchange', () => {
  const chapter = chapterFor(location.hash);
  // A fragment that names no chapter — the skip link jumping to <main>, or a mistyped address — leaves the
  // chapter where it is. Put its own address back in the bar, setting and all, without a history entry,
  // so Back still works and a skip link does not wipe what the instrument on screen is set to.
  if (!chapter) { history.replaceState(null, '', currentHash()); return; }
  show(chapter, { focus: true, setting: settingIn(location.hash) });
});
show(chapterFor(location.hash) ?? CHAPTERS[0], { setting: settingIn(location.hash) });

// localhost counts as secure too, which is how the offline checks in test/e2e.mjs can run.
if ('serviceWorker' in navigator && isSecureContext) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* offline is a bonus */ }));
}
