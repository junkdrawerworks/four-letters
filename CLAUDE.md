# Working rules for Four Letters

Read this before changing anything. The README says what the site is and how to run it; this file is the
things that are easy to break and the four that are not up for discussion.

## The four

1. **Correctness is the product.** Every factual claim carries a citation from `js/sources.js`, rendered by
   `cite('key')`. `test/sources.test.mjs` fails both when a chapter cites a key that isn't in the registry
   and when a key in the registry is cited by nothing. Never add a number you cannot source, and never take
   a citation out to make a test pass. If two chapters disagree about a figure, that is a bug.
2. **Health variants are taught, never reported.** There is nowhere on the site to enter a real person's
   genotype, no risk score and no diagnosis, and there must never be one. Chapter 3 names real variants,
   HTT among them, and stays abstract: no predicted onset ages, no "if you have N repeats". Chapter 8
   contains no working appearance predictor and says so on the page — don't add one.
3. **The case in chapter 6 is invented.** No real victim, offender or private individual appears in it, and
   none may be added. The real named cases elsewhere on the site are public matters of record, are cited,
   and keep their citations.
4. **Nothing leaves the browser.** No accounts, no uploads, no analytics, no runtime network requests at
   all. The gnomAD frequencies in `js/frequencies.js` are fetched by `tools/fetch-frequencies.mjs` at build
   time and date-stamped. A change that would add a request at runtime is a question for the owner, not a
   change to make.

## What breaks

- **Class names collide.** All nine chapters share `css/app.css`. Grep it before adding a class name:
  `.slider`, `.dbs`, `.dbname` and `.controls` have all collided already, a later chapter's rule silently
  overriding an earlier chapter's.
- **`sw.js` has a fingerprint.** `FILES` covers every file in `SHELL`; change one of them and `npm test`
  fails until `FILES` is set to what it prints. `CACHE` is bumped only when the file list itself changes.
- **`CODE` in `js/codons.js` is keyed in RNA,** the way NCBI writes translation table 1: `CODE['GGU']` is
  glycine and `CODE['GGT']` is undefined. Transcribe first.
- **A chapter must let go.** Each chapter module exports `mount(root)` and cleans up either by returning a
  function or by exporting `leave()`; `js/app.js` honours both and calls it before the next chapter mounts.
  Every listener, timer and observer a chapter added goes with it.
- **Colour is measured, not judged.** `test/contrast.test.mjs` checks the tokens in `css/app.css` against
  WCAG 2.2 AA. One token a shade too pale fails the whole site at once, because `--ink-3` carries every
  citation, every sub-label and every stepper.
- **Relative paths only** — `css/app.css`, never `/css/app.css`.
- **No build step.** Plain HTML, CSS and ES modules; the repo runs as it stands, from any folder.

## Before a commit

`npm test` — the unit tests, then the real page in Chromium. A change in behaviour comes with a test that
fails without it. If a change alters what a committed picture shows, `node tools/screenshots.mjs` and commit
what moves. `main` is the live site, so work on a branch.

## In a cloud sandbox

Playwright is installed globally at `/opt/node22/lib/node_modules/playwright` with Chromium present — never
run `playwright install`. Headless Chromium can't reach the live site or Google Fonts through the proxy:
check live pages with `curl`, and the fonts are self-hosted in `fonts/`.
