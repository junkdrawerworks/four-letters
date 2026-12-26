# Four Letters

**Read it: [four-letters.junkdrawer.works](https://four-letters.junkdrawer.works/)**

**Nine chapters on DNA, every one of them something you can take apart with your hands.** Zoom from a person
down to the helix at true scale. Change one letter of a real gene and watch the protein change with it. Pass
a genome through a meiosis and see which pieces of which grandparent you got. Work a cold case from a hair to
a name the way it is actually done — then read what a hair cannot say, what a face cannot be predicted from,
and what a consumer test reads, which is less than a thousandth of you.

<p align="center">
  <img src="docs/phone-helix.png" alt="The double helix drawn to scale, with coloured base pairs, labelled 2.0 nanometres" width="250">
  &nbsp;
  <img src="docs/phone-match.png" alt="A list of the relationships consistent with 866 shared centimorgans, each with its recorded range" width="250">
  &nbsp;
  <img src="docs/phone-grid.png" alt="Ten thousand squares, two of them lit, showing how little of a genome a consumer test reads" width="250">
</p>

## What's in it

1. **The thread.** Eight steps from a person to a base pair, each drawn at the size it really is.
2. **Reading it.** The first twenty codons of real haemoglobin, translated letter by letter. Break them and see.
3. **One letter.** Fifteen real variants, thirteen of them a single letter, plotted against how common they
   are, with gnomAD v4.1 frequencies read on the date the page prints.
4. **Not just us.** What we share with seventeen other species — and where the "60% banana" figure came from.
5. **Half of each.** A working meiosis: crossovers from a published genetic map, chromosome by chromosome.
6. **The match list.** What a number of shared centimorgans means, what separates a parent from a
   sibling when the number cannot, and an invented cold case worked end to end.
7. **What a hair can say.** An evidence table, and the half-life of DNA at four burial temperatures.
8. **The face it won't give you.** Appearance prediction, in the numbers its own authors publish.
9. **Your own.** What a spit test reads, how many relatives it speaks for, and what deletion reaches.

## How it works

- **Nothing leaves the browser.** No accounts, no uploads, no analytics, nothing stored. There is nowhere in
  it to enter a real person's genotype, which is deliberate — it teaches variants, it never reports them.
- **The numbers are real and sourced.** Every claim carries a link to the paper, database or document it came
  from, and `npm test` fails if a source is cited but missing, or present but cited by nothing. All of them
  are on one page as well, [`sources.html`](sources.html), grouped by the chapter that cites them.
- **The case in chapter 6 is invented.** No real victim, offender or private individual appears in it. The
  techniques, the databases' policies and the failure modes are real; the people are not.
- Works offline and installs to a phone's home screen.

## Running it

It's a static site: plain HTML, CSS and JavaScript, with no build step.

```sh
npx serve .                      # or any static file server, then open the printed address
```

```sh
npm test                         # unit tests, then the real page in Chromium (needs Playwright)
```

```sh
node tools/screenshots.mjs       # redraws docs/*.png and og.png
```

```sh
node tools/make-icons.mjs        # redraws the PNG icons from icon.svg
```

```sh
node tools/fetch-frequencies.mjs # re-reads the variant frequencies from gnomAD and date-stamps them
```

### Files

- `js/app.js`: the hash router, the chapter bar and the cleanup contract.
- `js/contents.js`: the nine chapters, in order — the one list the bar, the way onward at the foot of
  a chapter, the count under the lede and `sources.html` are all drawn from. `chapterLink()` throws
  on a chapter that does not exist, so a chapter cannot point at one that is not there.
- `js/address.js`: the address bar. A chapter's address is `#chapter`; an instrument with a setting worth
  sending to somebody puts it after a slash — `#a-hair/petrous`, `#match-list/1500` — and reads it back
  when the link is opened. It is written with `replaceState`, so Back still means the previous chapter.
  Chapter 6 puts only its six example figures there: a figure the reader typed or dragged to is their own
  and never reaches the bar, which is the one part of a page a browser remembers.
- `js/chapters/`: one module per chapter, each exporting `mount(root)`. A chapter that leaves anything
  behind — a listener, a timer, an observer — hands back a function that undoes it, either returned from
  `mount()` or exported as `leave()`; the router calls whichever it finds before mounting the next chapter.
- `js/sources.js`: every citation on the site, in one registry. `cite('key')` throws on an unknown key.
  Each entry also says which chapters cite it, which is what `sources.html` groups the list by and what
  `npm test` checks against the chapters themselves.
- `sources.html`, `js/sources-page.js`: that registry as one page, reached from the footer rather than
  from the chapter bar — an index, not a replacement for the citations under the numbers.
- `js/terms.js`: the words the piece teaches, and the markup that opens one in place. A word is marked
  at one use, in the chapter that teaches it, and at most once in any chapter — not at every later
  mention of it, which would put a dotted rule on every other line. The definition is the chapter's own
  voice and makes no claim that would need a citation.
- `js/format.js`: how a number is written. Every figure on the page goes through `commas()`, so the page
  is in one locale rather than the reader's.
- `js/dna.js`, `js/codons.js`, `js/genes.js`: the molecule, the genetic code (keyed by RNA codons, as NCBI
  writes it) and the real haemoglobin coding sequence from `NM_000518.5`.
- `js/variants.js`, `js/frequencies.js`: fifteen real variants, and their population frequencies fetched from
  gnomAD with the date they were read.
- `js/genetic-map.js`, `js/meiosis.js`: per-chromosome centimorgans from Bhérer et al. 2017, and a crossover
  engine checked against published crossover counts and the Shared cM Project.
- `js/karyo.js`: one chromosome drawn as a bar with stretches marked along it, which chapters 5 and 6 both
  use — one drawing rather than two that drift apart.
- `js/species.js`, `js/shared-cm.js`, `js/case.js`, `js/evidence.js`, `js/phenotype.js`, `js/consumer.js`:
  the data behind chapters 4 and 6 to 9.
- `fonts/`: IBM Plex Sans and Mono, served from here so nothing loads from elsewhere. They are IBM's, not
  the project's: SIL Open Font License 1.1, whose notice travels with them in
  [`fonts/OFL.txt`](fonts/OFL.txt).
- `sw.js`: keeps a copy for using offline. `FILES` in it is a fingerprint of the files it keeps: change one
  and `npm test` says what to set it to, so a release never leaves the copy half old.
- [`CLAUDE.md`](CLAUDE.md): the rules anyone changing the site works to — what every number owes its
  source, what the site will never do with a genotype, and the handful of things that break quietly.

## Licence

MIT. See [LICENSE](LICENSE).
