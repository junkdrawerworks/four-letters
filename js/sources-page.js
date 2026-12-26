// The sources page. Every claim on the site already carries its source under the number it holds up,
// which is the right place to read one and is why the registry was built that way. What that leaves
// undone is the one thing a reader who takes the piece seriously wants: a teacher building a lesson, or
// anyone checking it, had to walk all nine chapters and copy links out of some forty cards.
//
// This is an index, not a replacement. Not a tenth chapter either: it is reached from the footer, and
// the piece stays nine chapters.
//
// It is built out of js/sources.js and js/contents.js rather than typed out, so it cannot come to
// disagree with what the chapters cite; test/sources.test.mjs checks each source's `in` against what
// the files really cite, in both directions.

import { SOURCES } from './sources.js';
import { CHAPTERS, numbered } from './contents.js';
import { commas, spell } from './format.js';

const entries = Object.entries(SOURCES);
const shared = entries.filter(([, s]) => s.in.length > 1).length;

document.getElementById('howmany').textContent = `${commas(entries.length)} sources, under the chapter `
  + `that cites each one. ${shared === 0 ? 'Each is cited by one chapter.'
    : `${spell(shared)[0].toUpperCase()}${spell(shared).slice(1)} of them are cited by more than one `
      + 'chapter and are listed under each.'}`;

document.getElementById('biblio').innerHTML = CHAPTERS.map(c => {
  const mine = entries.filter(([, s]) => s.in.includes(c.id));
  return `
    <section class="biblio-chapter">
      <h2><a href="index.html#${c.id}">${numbered(c)}</a></h2>
      ${mine.length === 0
    // Chapter 2's one source — the record its gene's letters come from — is printed in the chapter and
    // is not in the registry. Rather than leave a gap in the run of nine for a reader to wonder about.
    ? '<p class="biblio-none">Named in the chapter itself.</p>'
    : `<ol class="biblio-list">${mine.map(([key, s]) =>
      `<li id="src-${key}"><a href="${s.url}" target="_blank" rel="noopener">${s.what}</a></li>`).join('')}</ol>`}
    </section>`;
}).join('');

// The same registration index.html makes, so the page a reader bookmarks works offline too. localhost
// counts as secure, which is how the offline checks in test/e2e.mjs can run.
if ('serviceWorker' in navigator && isSecureContext) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* offline is a bonus */ }));
}
