// Four Letters — the shell. Nine chapters, one on screen at a time, each one its own module that is only
// fetched when you open it. The hash is the address of a chapter, so any chapter can be linked to or shared.

const CHAPTERS = [
  { id: 'thread', n: '1', title: 'The thread', load: () => import('./chapters/thread.js') },
  { id: 'reading', n: '2', title: 'Reading it', load: () => import('./chapters/reading.js') },
  { id: 'one-letter', n: '3', title: 'One letter', load: () => import('./chapters/one-letter.js') },
  { id: 'not-just-us', n: '4', title: 'Not just us', load: () => import('./chapters/not-just-us.js') },
  { id: 'half-of-each', n: '5', title: 'Half of each', load: () => import('./chapters/half-of-each.js') },
  { id: 'match-list', n: '6', title: 'The match list', load: () => import('./chapters/match-list.js') },
  { id: 'a-hair', n: '7', title: 'What a hair can say', load: () => import('./chapters/a-hair.js') },
  { id: 'a-face', n: '8', title: 'The face it won’t give you', load: () => import('./chapters/a-face.js') },
  { id: 'your-own', n: '9', title: 'Your own', load: () => import('./chapters/your-own.js') },
];

const rail = document.getElementById('rail');
const stage = document.getElementById('stage');

rail.innerHTML = CHAPTERS.map(c =>
  `<li><a href="#${c.id}" data-id="${c.id}"><span class="n">${c.n}</span>${c.title}</a></li>`).join('');

const links = new Map([...rail.querySelectorAll('a')].map(a => [a.dataset.id, a]));

let current = null;      // the chapter on screen
let leave = null;        // what it left behind to clean up (timers, listeners, observers)

// The hash is the router's address space, so an address that names no chapter is not a chapter request:
// the skip link's own target is one of those, and so is anything mistyped or re-shared wrong.
// A trailing slash and a capital letter are how a hash gets mistyped or retyped, and neither is worth a
// dead link, so both are read through to the chapter they meant.
const chapterFor = hash => {
  const want = hash.replace(/^#/, '').replace(/\/$/, '').toLowerCase();
  return CHAPTERS.find(c => c.id === want) ?? null;
};

async function show(chapter, { focus = false } = {}) {
  // Keep the address in step with the chapter on screen: an address that named no chapter, or named one in
  // another case, would otherwise stay in the bar and be re-shared still wrong. replaceState, not push, so
  // Back goes where it went before.
  if (location.hash && location.hash !== '#' + chapter.id) history.replaceState(null, '', '#' + chapter.id);
  if (current === chapter.id) return;
  if (typeof leave === 'function') { try { leave(); } catch { /* a chapter that won't let go shouldn't block the next */ } }
  leave = null;
  current = chapter.id;
  // The chapter on screen is the page here, so it is what the title has to name: otherwise nine tabs, nine
  // history entries and nine bookmarks all read "Four Letters", and a reader being read to is told nothing
  // when the chapter changes. index.html keeps the bare name, which is what a reader sees before this runs.
  document.title = `${chapter.title} — Four Letters`;

  for (const [id, a] of links) a.setAttribute('aria-current', String(id === chapter.id));
  links.get(chapter.id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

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
    stage.querySelector('#retry').addEventListener('click', () => { current = null; show(chapter, { focus: true }); });
    return;
  }
  if (current !== chapter.id) return;  // someone moved on while it was loading
  // Cleanup comes in two shapes across the nine: a function mount() returns, and a named leave() export.
  // Both are honoured, so a chapter's listeners and timers go when the reader leaves it.
  const bye = mod.mount(stage);
  leave = typeof bye === 'function' ? bye : (typeof mod.leave === 'function' ? mod.leave : null);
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
  // chapter where it is. Put its own address back in the bar, without a history entry, so Back still works.
  if (!chapter) { history.replaceState(null, '', '#' + current); return; }
  show(chapter, { focus: true });
});
show(chapterFor(location.hash) ?? CHAPTERS[0]);

// localhost counts as secure too, which is how the offline checks in test/e2e.mjs can run.
if ('serviceWorker' in navigator && isSecureContext) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* offline is a bonus */ }));
}
