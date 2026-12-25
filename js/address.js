// The address bar, shared between the router and the instruments inside a chapter.
//
// A chapter's address is "#chapter". An instrument that has a setting worth sending to somebody can put it
// after a slash — "#a-hair/petrous", "#match-list/1500" — so that a link opens the chapter already set to
// what the person who sent it was looking at. Two instruments use it so far, chapter 7's evidence picker
// and chapter 6's shared-DNA box; the other seven chapters have no setting and their addresses are
// unchanged. The chapter name belongs to js/app.js and the part after it belongs to the chapter.
//
// What a chapter puts here is the chapter's own business, and chapter 6's business is narrow: only its six
// example figures, never a figure the reader typed or dragged to, because the address bar is the one place
// on the site where a number of somebody's own could end up being remembered. See js/chapters/match-list.js.
//
// Nothing here is stored and nothing is sent: the setting lives in the address bar for as long as the page
// is open and nowhere else, which is the same promise the rest of the site makes.
//
// Every write is a replaceState, never a push: Back still means the chapter you came from, and dragging a
// slider does not leave a hundred entries behind it.

let chapter = '';   // the chapter on screen, as the router last set it
let setting = '';   // the part after it: the instrument's own setting, or '' for none
let pending = 0;    // the coalescing timer, see writeSetting()
let asked = false;  // did the chapter on screen ask what the address carried? see mounted()

// Split a fragment into the chapter's name and whatever the instrument put after it. A trailing slash and
// a capital letter are how an address gets mistyped or retyped, so the name is read through both; the
// setting is handed back exactly as it came, because only the chapter knows what it means.
export function parseHash(hash) {
  const raw = String(hash ?? '').replace(/^#/, '');
  const cut = raw.indexOf('/');
  return {
    name: (cut === -1 ? raw : raw.slice(0, cut)).toLowerCase(),
    setting: cut === -1 ? '' : raw.slice(cut + 1),
  };
}

// The address the page should be showing right now.
export const currentHash = () => '#' + chapter + (setting ? '/' + setting : '');

// The router, and only the router, says which chapter is on screen and what setting its address arrived
// with. A write that was still waiting belongs to the chapter being left, so it is dropped rather than
// landing on the next one's address.
export function openedAt(name, carried) {
  if (pending) { clearTimeout(pending); pending = 0; }
  chapter = name;
  setting = carried ?? '';
  asked = false;
}

// What the address was opened with, for an instrument to read once as it mounts. An instrument that does
// not recognise it says so by writing its own setting, or '' to take it off.
export const readSetting = () => { asked = true; return setting; };

// Called by the router once the chapter is up. Seven of the nine have no setting and never ask what the
// address carried, so anything after their name is junk — mistyped, or mangled in a message — and goes the
// same way a setting an instrument does not recognise goes. Without this "#thread/zzz" stayed in the bar
// to be re-shared still wrong, which is what the router read a hash through in the first place.
export function mounted() { if (!asked) writeSetting(''); }

// An instrument's current setting. The same value twice writes nothing, and '' clears the setting.
export function writeSetting(value) {
  const v = value == null ? '' : String(value);
  if (v === setting) return;
  setting = v;
  // A drag of chapter 6's slider fires an input event per pixel, and a browser caps how often a page may
  // rewrite its own address — Safari at a hundred times in thirty seconds, and it throws past that. So the
  // bar follows the end of a gesture rather than every frame of it.
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => { pending = 0; history.replaceState(null, '', currentHash()); }, 300);
}
