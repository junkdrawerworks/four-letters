// The words the piece teaches, defined in the chapter that teaches them.
//
// Each one is explained once, in prose, in the chapter it first turns up in — and a chapter address is
// a link somebody sends, so a reader can land on chapter 6 and meet "866 centimorgans" with the
// definition four chapters behind them and nothing to look it up in. There is no search and no glossary,
// and a glossary is another place to go. So the definition travels with the word: the word is marked,
// and tapping it opens one line in place.
//
// A definition is the chapter's own voice and carries no claim that would need a citation of its own.
// Where one needs a figure, it is a figure the page already cites.
//
// A word is marked at one use, in the chapter that teaches it, and not at every later mention of it
// anywhere: "genome" is marked in chapter 3 and left plain in the six other chapters that use the word,
// because a dotted rule on every other line is noise rather than help. A word a later chapter is likely
// to be landed on cold with may be marked there as well — the centimorgan is, in chapters 5 and 6 — and
// that is safe because only one chapter is ever in the page, so the definitions' ids cannot collide.
// test/e2e.mjs fails if a chapter marks the same word twice, or if a word here is marked nowhere.

export const TERMS = {
  nanometre: 'a millionth of a millimetre',
  codon: 'three letters of DNA, read as one word: the unit the genetic code is written in',
  genome: 'all of the DNA in one of your cells',
  'amino-acid': 'one of the twenty building blocks a protein is a chain of',
  mitochondria: 'the cell’s power plants, which carry a small loop of DNA of their own',
  centimorgan: 'a centimorgan is not a length of DNA: it is a one-in-a-hundred chance that a chromosome '
    + 'is cut between two points as it is passed on',
  recombine: 'swap stretches with the matching chromosome from the other parent, as an egg or a sperm '
    + 'is made',
  follicle: 'the living pocket in the skin that a hair grows out of',
  keratin: 'the tough protein that hair, nails and the outer layer of skin are made of',
  nucleosome: 'the spool DNA is wound on: eight proteins with a short length of it turned round them',
  'likelihood-ratio': 'how much more probable this evidence is if one account is true than if another is',
  auc: 'area under the curve: shown one person who has the trait and one who does not, how often the '
    + 'model ranks them the right way round',
  heritable: 'how much of the difference between people, within one group, follows the differences in '
    + 'their genes',
  genotype: 'the letters somebody actually carries at the places a test reads',
};

// The marked word, with its definition beside it in the page and hidden until it is asked for.
//
// It is a span with a button's role rather than a <button>: a button is inline-block whatever the
// stylesheet says, so a two-word term could not break across lines and left a ragged hole at the end of
// one. The keyboard is handled here instead, which is what a role costs.
//
// aria-describedby points at the definition even while it is out of sight, which is how a reader being
// read to gets it: the word is announced with its meaning rather than as a silent change of colour,
// and aria-expanded says there is something to open.
export function term(key, text = key) {
  const what = TERMS[key];
  if (!what) throw new Error(`defined a term that isn't here: ${key}`);
  return `<span class="term"><span class="termword" role="button" tabindex="0" aria-expanded="false"`
    + ` aria-describedby="def-${key}">${text}</span>`
    + `<span class="termdef" id="def-${key}" role="note">${what}</span></span>`;
}

let open = null;   // the .term whose definition is showing, or null

function shut() {
  if (open) {
    open.classList.remove('open');
    open.querySelector('.termword')?.setAttribute('aria-expanded', 'false');
  }
  open = null;
}

const EDGE = 12;   // how close to the side of the screen the box may come

// Where the box goes, in two steps, and never out of the screen at any point in between.
//
// It hangs from the left edge of the word, so a word near the right-hand side of a phone would put it
// past the edge. It cannot simply be nudged back afterwards: a box sticking out past the right-hand edge
// widens the page for one layout, and a phone browser answers that by zooming the whole page out — so
// the measurement that the nudge is worked out from is taken at the wrong scale, and the nudge lands
// short. (It is cut off rather than scrollable, because <body> is overflow-x: clip.)
//
// So it is pinned against the left margin of the screen first, where it always fits — its width is
// capped at the screen less both margins — and only then slid back under the word as far as it will go.
// Both steps happen before the browser paints, so nothing flashes, and nothing in the page moves either
// way: the box is out of the flow.
function place(word, def) {
  const at = word.getBoundingClientRect();
  const pinned = EDGE - at.left;
  def.style.marginLeft = `${pinned}px`;
  const wide = def.getBoundingClientRect().width;
  def.style.marginLeft = `${Math.max(pinned, Math.min(0, innerWidth - EDGE - at.left - wide))}px`;
}

function toggle(word) {
  const wrap = word.closest('.term');
  if (open && !open.isConnected) open = null;   // its chapter was left while it was showing
  const was = open;
  shut();
  if (was === wrap) return;
  const def = wrap.querySelector('.termdef');
  wrap.classList.add('open');
  word.setAttribute('aria-expanded', 'true');
  open = wrap;
  place(word, def);
}

// One set of listeners for the whole page: a chapter rewrites its own markup over and over, and the
// words go with it, so nothing here may hold on to an element between presses.
export function armTerms() {
  document.addEventListener('click', e => {
    const word = e.target.closest?.('.termword');
    if (word) toggle(word);
    else shut();          // a press anywhere else puts it away, as a tooltip should
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const word = open?.querySelector('.termword');
      shut();
      word?.focus();      // Escape puts the definition away and leaves you on the word
      return;
    }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const word = e.target.closest?.('.termword');
    if (!word) return;
    e.preventDefault();   // Space on anything else scrolls the page, and this is not anything else
    toggle(word);
  });
  // A turned phone, or a resized window, moves the word out from under the box.
  addEventListener('resize', shut);
}
