// The nine chapters, in the order they are meant to be read.
//
// This list used to live inside js/app.js, where the router was the only thing that could see it. It is
// out here because the shell's furniture around a chapter is drawn from it too — the bar, and the way
// onward at the foot of every chapter — and because nothing outside the router should have to repeat
// what the nine are called or what order they come in.
//
// `load` is the dynamic import, so a chapter is still only fetched when it is opened; the specifier is
// relative to this file, which sits beside js/app.js, so it resolves exactly where it did before.

export const CHAPTERS = [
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

export const chapterAt = id => CHAPTERS.find(c => c.id === id) ?? null;

// How a chapter is named at the foot of another one, and in the bar: "4. Not just us".
export const numbered = c => `${c.n}. ${c.title}`;

// A mention of another chapter, in the middle of a sentence. The writing points at another chapter a
// dozen times — "Chapter 6 found a stranger through their cousins", "Chapter 6's arithmetic lands here" —
// and not one of them used to be a link: the bar was the only way across, so a reader on chapter 9 who
// was told that chapter 6's arithmetic lands here had to find the bar, scroll it sideways, lose their
// place and come back by hand.
//
// The words are the chapter's own, because the sentence has to read as a sentence; all this has to get
// right is where it goes. test/contents.test.mjs fails if a chapter links to one that is not here, if it
// links to itself, or if it names a chapter by number in its prose and does not link to it anywhere.
export function chapterLink(id, text) {
  const c = chapterAt(id);
  if (!c) throw new Error(`linked to a chapter that doesn't exist: ${id}`);
  return `<a class="chapref" href="#${c.id}">${text}</a>`;
}
