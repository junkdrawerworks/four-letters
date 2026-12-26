// Chapter 4 — Not just us. Two measures of what you share with everything else alive, which disagree
// completely, and a game about genome size that nobody wins by guessing.

import { SPECIES, ALIGN_NOTE, PAIRS, GENE_COUNTS } from '../species.js';
import { cite } from '../sources.js';
import { commas } from '../format.js';
import { chapterLink } from '../contents.js';
import { term } from '../terms.js';

const GROUP = {
  ape: 'another ape', primate: 'another primate', mammal: 'another mammal',
  vertebrate: 'another vertebrate', animal: 'another animal',
  plant: 'a plant', fungus: 'a fungus', bacterium: 'a bacterium',
};

// The game keeps its own small state. Nothing is written to disk: it resets when the chapter is left,
// which is the right amount of ceremony for a quiz with seven questions in it.
let order = [];
let at = 0;
let right = 0;
let answered = null;

// The questions in a new order, and which way round each one's two buttons go. Every pair in the data has
// humans as `a`, and the quiz used to draw them in that order every time: "You" was always the left-hand
// button, and since five of the seven answers were the other species, pressing the right-hand one all the
// way through scored 5 out of 7 — in a quiz whose whole lesson is that the answer is not the obvious one.
//
// The pool used to hold exactly seven pairs and every run used all seven, so a reader who went again met
// the same seven questions in a new order: five out of seven first time, seven out of seven second time,
// from memory alone. The pool is longer than a run now and a run is drawn from it, so going again is
// genuinely going again. PER_RUN_SAID spells PER_RUN, and the card says the number out loud.
const PER_RUN = 7;
const PER_RUN_SAID = 'Seven';
const shuffled = () => {
  const a = PAIRS.map((_, i) => ({ i, flip: Math.random() < 0.5 }));
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, PER_RUN);
};

const size = g => (g >= 1 ? `${g % 1 === 0 ? g : g.toFixed(g < 10 ? 2 : 1)} billion letters`
  : `${Math.round(g * 1000)} million letters`);

// What the score says back. Seven two-way questions, so guessing averages three and a half — and the
// middle band used to start at 3 and tell a reader who had scored below a coin that they were "better
// than chance". It starts above chance now, and the figure is said out loud instead of being implied,
// because the whole point of the game is that knowing a few of these is worth almost nothing.
// CHANCE_SAID spells CHANCE: test/species.test.mjs fails if a question is added and the words are not.
const CHANCE = PER_RUN / 2;
const CHANCE_SAID = 'three and a half';
const verdict = right => (right <= CHANCE
  ? `Which is about what guessing gets you — chance here is ${CHANCE_SAID} — and roughly the point.`
  : right >= PER_RUN - 1 ? 'You have met most of these before. There is no way to score this by instinct.'
    : `Better than chance, which is ${CHANCE_SAID} here, so you had already heard one or two of these.`);

export const _test = { CHANCE, CHANCE_SAID, PER_RUN, PER_RUN_SAID, verdict, shuffled };

export function mount(root) {
  order = shuffled();
  at = 0;
  right = 0;
  answered = null;

  // The bar lives in its own track so the percentage beside it can never push the row wider than its column.
  const cell = (v, kind, none) => `<span class="spbar" role="cell">
      <span class="sptrack">${v == null ? '' : `<b class="spfill ${kind}" style="--w:${v}%"></b>`}</span>
      <em${v == null ? ' class="spnone"' : ''}>${v == null ? none : `${v.toFixed(1)}%`}</em>
    </span>`;

  const bars = SPECIES.map(s => `
    <div class="sprow" role="row">
      <span class="spname" role="rowheader">${s.name}<small>${GROUP[s.group]}</small></span>
      ${cell(s.aligns, 'a', 'none')}
      ${cell(s.genes, 'g', '&mdash;')}
    </div>`).join('');

  root.innerHTML = `
    <h2>Not just us</h2>
    <p class="intro">You are, famously, 98-something per cent chimpanzee and 60 per cent banana. Both
      figures are real measurements of something, and they are not measurements of the same thing. Here are
      the two questions people mean, asked separately.</p>

    <section class="card inst">
      <!-- Seventeen species against two measures that answer different questions, which is the whole
           lesson of the chapter, and underneath it was a stack of unlabelled boxes: a reader being read to
           was handed "Chimpanzee, another ape, 91.4%, 93.3%" with nothing tying either number to the
           question it answers. The roles make it the table it already looks like. They go on the boxes
           rather than on a <table> element because the layout is a CSS grid that restacks on a phone, and
           a grid display takes a real table's own roles away again. -->
      <div role="table" aria-label="Seventeen species, each against both measures">
        <div class="sphead" role="row">
          <span class="spname" role="columnheader"><span class="visually-hidden">Species</span></span>
          <span class="spbar" role="columnheader"><strong>How much of your genome lines up with theirs</strong></span>
          <span class="spbar" role="columnheader"><strong>How many of your genes have a counterpart</strong></span>
        </div>
        <div class="sptable" role="rowgroup">${bars}</div>
      </div>
      <p class="read">The first of the two asks whether the letters themselves still match: lay the two genomes
        side by side and see how much of yours can be aligned against theirs at all. It falls off a cliff.
        Ninety-one per cent of your genome lines up against a chimpanzee’s; a third of it against a mouse’s;
        two and a half per cent against a chicken’s; one per cent against a zebrafish’s. Past the fish there
        is nothing left to line up — no whole-genome alignment between a human and a fly exists, because
        there is no longer enough signal to build one from.</p>
      <p class="read">The second asks a different question: not whether the spelling survived, but
        whether the <em>gene</em> did. Does this human gene have a recognisable counterpart over there,
        doing a recognisable job? That number barely moves across the same distance. Ninety-one per cent for
        a gorilla, ninety for a mouse, sixty-eight for a chicken, sixty-two for a zebrafish — and still
        eighteen per cent for a banana, and three for a bacterium.</p>
      <p class="read"><strong>The letters stop matching long before the parts list runs out.</strong> That is
        the single most useful fact in this chapter, and it is why two true-sounding numbers about you and a
        banana can be a hundredfold apart.</p>
      <p class="read small">${ALIGN_NOTE} The gene figures are deliberately strict — they count only
        counterparts a conservative method is confident about — so every one of them is a floor, not a
        ceiling.</p>
      ${cite('ensembl-compara', 'oma-2021')}
    </section>

    <section class="card inst">
      <h3>Where “sixty per cent banana” came from</h3>
      <p>It is not a paper. In 2013 a geneticist at the US National Institutes of Health ran a one-off
        comparison for a Smithsonian Museum of Natural History exhibit, lining up predicted banana gene
        products against human ones. It returned about 7,000 matches, and the article that traced the
        figure calls those hits the equivalent of about 60 per cent of the genes in one species having a
        <em>recognisable counterpart</em> in the other. That step is the article’s, not his: the
        geneticist who ran the comparison is quoted only on what the matches were worth — “the average
        similarity between proteins”, he said, was “about 40 percent”. A video made from the same work
        said the human genome was “41 per cent similar” to a banana’s. Neither number was ever published,
        and neither was ever a claim about DNA.</p>
      <div class="three">
        <div><b>60%</b><span>human genes with some recognisable banana counterpart, by a deliberately loose
          match — the number that escaped into the world</span></div>
        <div><b>18%</b><span>human genes with a banana counterpart a strict method will vouch for — the
          figure in the table above</span></div>
        <div><b>0%</b><span>of your genome that can be aligned against a banana’s, letter against letter,
          because that comparison cannot be made at all</span></div>
      </div>
      <p class="read">All three are honest answers to questions that sound identical. The useful version:
        roughly a fifth of your genes have a counterpart you can still recognise in a banana, and up to
        about 60% if you accept looser matches — but there is no 60% of your DNA that is banana DNA, and
        there is no way to line the two genomes up and find out.</p>
      <p class="read small">This is the one number on the site whose trail stops short of a paper. It is
        traced below as far as it goes: to the people who ran the comparison, and to a video.</p>
      ${cite('iflscience-banana')}
    </section>

    <section class="card inst">
      <h3>Which has more DNA?</h3>
      <p>${PER_RUN_SAID} questions, drawn fresh each time from a longer list, so going again is going
        again. The answer is almost never the one that feels right, and that is the lesson: how much DNA a
        thing carries tells you very nearly nothing about how complicated it is.</p>
      <div id="quiz"></div>
      ${cite('kew-cvalues', 'animal-genome-size')}
    </section>

    <section class="card inst">
      <h3>And it is not the gene count either</h3>
      <div class="counts">
        ${GENE_COUNTS.map(g => `
          <div class="count">
            <b>${commas(g.genes)}</b>
            <span>${g.name}</span>
            ${g.note ? `<small>${g.note}</small>` : ''}
          </div>`).join('')}
      </div>
      <p class="read">When the human genome was first read, the gene count came in far below what anyone
        had predicted, and it has kept drifting down since. A banana has nearly twice as many as you do. A
        carnivorous bladderwort has more, in one thirty-seventh of the DNA. What differs between a plant and
        a person is less the parts list than the wiring: when each gene is switched on, in which cell, for
        how long, and how many different proteins the cell can cut and paste out of one gene’s message.</p>
      ${cite('t2t-2022', 'dhont-2012', 'ibarra-laclette-2013', 'ncbi-refseq-counts')}
    </section>

    <section class="card inst">
      <h3>The part that never changed at all</h3>
      <p>${chapterLink('reading', 'Chapter 2')} translated a human gene with a table of sixty-four
        three-letter words. That table is not
        a human table. GCA means alanine in you, in a banana, in baker’s yeast and in the bacteria in your
        gut. Nearly every living thing reads DNA with the same codebook.</p>
      <p>There are exceptions, and they are the kind that proves the rule: the standard code and twenty-six
        documented variants, nearly all of them inside ${term('mitochondria')} or in a few
        single-celled lineages. The
        vertebrate mitochondrial code lists two codons that mean arginine everywhere else as stops — though
        in humans the exception turned out to have an exception of its own: the mitochondrial ribosome slips
        back a letter when it reaches them, and the gene ends at an ordinary stop after all. A ciliate called
        <i>Condylostoma magnum</i> has reassigned all three standard stop codons to amino acids and works out
        where to stop from position in the message.</p>
      <p class="read">A shared codebook is not something four billion years of evolution would have arrived
        at twice. It is the strongest evidence there is that it was inherited rather than invented — once,
        by something that is the ancestor of everything named on this page.</p>
      ${cite('ncbi-codes')}
    </section>

    <section class="card inst">
      <h3>And some of them are in you</h3>
      <p>If you have ancestry outside Africa, roughly 2% of your genome came from Neanderthals. Not
        metaphorically: those are real stretches of real chromosome, inherited the way
        ${chapterLink('half-of-each', 'the next chapter')} is
        about to describe, from people who were not quite us. Ancient and present-day genomes now date the
        mixing to a single extended period around 47,000 years ago that lasted some 7,000 years, and East
        Asian populations carry about 20% more of it than West Eurasian ones — which is 2.4% against 2.0%,
        not twenty points.</p>
      <p class="read">The Neanderthal stretches are not spread evenly. Some regions of the human genome are
        nearly empty of them, and they emptied fast. The ones that did well are concentrated in immunity,
        skin and metabolism: the genes for living somewhere the newcomers had not lived before, borrowed
        from the people who already did.</p>
      ${cite('iasi-2024')}
    </section>
  `;

  const quiz = root.querySelector('#quiz');

  // `keep` names the control to put focus back on after the redraw. The quiz replaces its own markup on
  // every press, so the element the reader pressed is gone by the time the press has finished, and focus
  // lands on the body: without this, answering a question sent a keyboard reader back to the top of the
  // page, seven times in a row.
  const drawQuiz = (keep = null) => {
    if (at >= order.length) {
      quiz.innerHTML = `
        <p class="qsay"><b>${right} out of ${order.length}.</b> ${verdict(right)}</p>
        <p>The span of genome sizes across living things is about a million-fold, from a bacterium with
          112,000 letters to a fork fern with 160 billion. The span of apparent complexity is not remotely
          that wide, and the two do not line up. Most of the difference is repeated sequence, copied and
          recopied, which some lineages throw away and others simply keep.</p>
        <p class="read">You may have met the amoeba with 670 billion letters, two hundred times a human.
          That measurement is from 1968, it was made on whole cells rather than nuclei — so it probably
          counted the DNA of whatever the amoeba had eaten — and the database that catalogues it now files
          it under “outdated value”. Nobody has repeated it. It is a better story as a correction than as a
          record.</p>
        ${cite('fernandez-2024')}
        <button class="btn" type="button" id="again">Shuffle and go again</button>`;
      quiz.querySelector('#again').addEventListener('click', () => {
        order = shuffled();
        at = 0;
        right = 0;
        answered = null;
        drawQuiz('.opt');
      });
      if (keep) quiz.querySelector('#again').focus();
      return;
    }
    const p = PAIRS[order[at].i];
    const bigger = p.a.size > p.b.size ? 'a' : 'b';
    // `answered` holds the key, not the side, so which way round the two buttons go changes nothing else.
    // They are marked aria-disabled rather than disabled: a disabled button cannot hold focus, so every
    // answer threw a reader working by keyboard back to the top of the page.
    quiz.innerHTML = `
      <p class="qcount">Question ${at + 1} of ${order.length}</p>
      <div class="guess">
        ${(order[at].flip ? ['b', 'a'] : ['a', 'b']).map(k => `
          <button class="opt" type="button" data-k="${k}" ${answered ? 'aria-disabled="true"' : ''}
            aria-pressed="${answered === k}">
            <span class="optname">${p[k].name}</span>
            ${answered ? `<span class="optsize">${size(p[k].size)}</span>` : ''}
            ${answered && k === bigger ? '<span class="optwin">more DNA</span>' : ''}
          </button>`).join('')}
      </div>
      ${answered ? `
        <p class="qsay">${answered === bigger ? '<b>Right.</b>' : '<b>No.</b>'}
          ${p.note.replace(/\s+/g, ' ')}</p>
        <p class="src"><a href="${p.url}" target="_blank" rel="noopener">where this number comes from</a></p>
        <button class="btn" type="button" id="next">${at + 1 < order.length ? 'Next' : 'See the score'}</button>`
    : '<p class="read small">Pick the one carrying more DNA.</p>'}`;

    if (answered) {
      quiz.querySelector('#next').addEventListener('click', () => {
        at += 1;
        answered = null;
        drawQuiz('.opt');
      });
    } else {
      for (const b of quiz.querySelectorAll('.opt')) {
        b.addEventListener('click', () => {
          if (answered) return;        // aria-disabled still takes clicks; this is what ignores them
          answered = b.dataset.k;
          if (answered === bigger) right += 1;
          drawQuiz(`.opt[data-k="${answered}"]`);
        });
      }
    }
    if (keep) (quiz.querySelector(keep) ?? quiz.querySelector('.opt'))?.focus();
  };

  drawQuiz();
}

export function leave() {
  order = [];
  at = 0;
  right = 0;
  answered = null;
}
