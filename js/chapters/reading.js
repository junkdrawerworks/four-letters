// Chapter 2 — Reading it.
// A bench with a real gene on it. Change a letter, take one out, put one in, and watch what the cell would
// have made instead. Everything below the DNA is worked out from the DNA, nothing is pre-written.

import { PAIR } from '../dna.js';
import { AMINO, CLASS_NOTE, CODE, compare, codonsOf, transcribe, translate } from '../codons.js';
import { HBB } from '../genes.js';
import { term } from '../terms.js';

const PRESETS = [
  {
    id: 'sickle', label: 'The sickle-cell change',
    apply: s => s.slice(0, 19) + 'T' + s.slice(20),
    note: `The twentieth letter, A, becomes T. The seventh codon turns from GAG to GTG, and the protein gets a
           valine where it should have a glutamic acid: a water-loving spot on the outside of haemoglobin
           swapped for an oily one. Oily patches stick to each other, the molecules line up into stiff fibres,
           and the red cell goes from a soft disc to a crescent that jams in small vessels.`,
  },
  {
    id: 'silent', label: 'A change that does nothing',
    apply: s => s.slice(0, 11) + 'A' + s.slice(12),
    note: `The twelfth letter, G, becomes A. The fourth codon goes from CTG to CTA — and both of those mean
           leucine. The protein is identical. Most of the differences between any two people are like this.`,
  },
  {
    id: 'nonsense', label: 'An early stop',
    apply: s => s.slice(0, 18) + 'T' + s.slice(19),
    note: `One letter turns the seventh codon into a stop. The ribosome puts down six amino acids and quits, so
           instead of a working protein there is a stub. A beta-globin gene cut short like this makes no usable
           protein at all, which is one of the ways beta-thalassaemia happens.`,
  },
  {
    id: 'frameshift', label: 'Take one letter out',
    apply: s => s.slice(0, 12) + s.slice(13),
    note: `Take out a single letter and every codon after it is read in the wrong place. The protein from here
           on is a different protein, and it usually runs into a stop that turns up by chance. This is why
           losing one letter is normally far worse than swapping one.`,
  },
  {
    id: 'inframe', label: 'Take three letters out',
    apply: s => s.slice(0, 12) + s.slice(15),
    note: `Take out three letters and the frame survives: every other codon still reads the way it did. The
           protein is one amino acid short and often still works, more or less. The commonest cystic fibrosis
           mutation is exactly this — three letters gone from a gene called CFTR.`,
  },
];

// The five kinds of bead, named once. The key under the chain and the line that names one bead are drawn
// from the same list, so the two cannot drift apart.
const CLASSES = [
  { key: 'oily', word: 'oily' },
  { key: 'watery', word: 'water-loving' },
  { key: 'negative', word: 'negative' },
  { key: 'positive', word: 'positive' },
  { key: 'stop', word: 'stop' },
];
const WORD = Object.fromEntries(CLASSES.map(c => [c.key, c.word]));

// The twentieth letter: the one the sickle-cell change lands on, so the chapter opens with the editor
// already on it and "Put the gene back" returns there.
const OPENS_AT = 19;

// Small counts are spelled out, the way the rest of the chapter writes them; past twelve the numeral reads
// better than the word. The reader can take out twenty codons or put in as many as they have patience for.
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve'];
const count = n => WORDS[n] ?? String(n);
const up = s => s[0].toUpperCase() + s.slice(1);

export function mount(root) {
  const original = HBB.cds;
  let seq = original;
  let selected = OPENS_AT;
  let noteOverride = null;
  // The first render is the only one nobody asked for, so it is the only one that must not move the strip.
  // Centring letter 20 on arrival opened the chapter at scrollLeft 345 of 1,560 at 390px, thirteen letters
  // in, with the amino-acid beads cut to "hr" and "Ly" at the two edges and the intro directly above
  // saying "These are the first twenty codons". Every later path — a tap, a preset, Take it out, Put one
  // in, Put the gene back — still brings the letter that changed into the window.
  let opened = false;
  // The chain under the verdict carried which amino acid each bead stands for in a hover tooltip and
  // nowhere else: on a phone it is twenty bare capitals. Every bead is a button now, with its full name in
  // a line under the chain. The outline that used to sit on the position a change landed on is the
  // selection: it starts there and follows a tap, and the verdict above still names that position in words.
  let chain = [];
  let pick = null;                        // the bead the readout is holding on to, or null
  let shownBead = null;                   // what the readout is showing: picked, or whatever is hovered

  const BEAD_HINT = 'Tap any bead to name it.';
  const beadSay = i => {
    const info = AMINO[chain[i]];
    if (!info) return `Position ${i + 1}: nothing the code names.`;
    return info.class === 'stop'
      ? `Position ${i + 1}: a stop, the end of the message.`
      : `Position ${i + 1}: ${info.name}, ${WORD[info.class]}.`;
  };
  const sayBead = () => {
    const el = root.querySelector('#beadsay');
    if (el) el.textContent = shownBead === null ? BEAD_HINT : beadSay(shownBead);
  };

  root.innerHTML = `
    <h2>Reading it</h2>
    <p class="intro">These are the first twenty ${term('codon', 'codons')} of a real human gene: <strong>${HBB.gene}</strong>, which
      makes ${HBB.protein}. ${HBB.about.replace(/\s+/g, ' ')} Change a letter and watch what the cell
      would build instead.</p>

    <div class="card bench">
      <div class="strip-scroll"><div class="strip" id="strip"></div></div>
      <div class="editor" id="editor"></div>
    </div>

    <div class="bench-grid">
      <div class="card verdict" id="verdict"></div>
      <div class="presets">
        <h3>Try one</h3>
        <div class="preset-row" id="presets">
          ${PRESETS.map(p => `<button class="btn" type="button" data-id="${p.id}">${p.label}</button>`).join('')}
        </div>
        <button class="btn reset" type="button" id="reset">Put the gene back</button>
        <p class="src">Sequence: NCBI Reference Sequence
          <a href="https://www.ncbi.nlm.nih.gov/nuccore/NM_000518.5" target="_blank" rel="noopener">${HBB.accession}</a>,
          the coding sequence of ${HBB.gene}. The code itself is NCBI translation table 1.</p>
      </div>
    </div>
  `;

  const stripEl = root.querySelector('#strip');
  const scroller = root.querySelector('.strip-scroll');
  const editorEl = root.querySelector('#editor');
  const verdictEl = root.querySelector('#verdict');

  const changedAt = i => seq.length === original.length && seq[i] !== original[i];

  // The first place the strip stops matching the original, or −1 if it still does. A changed letter is
  // marked on itself; letters taken out or put in leave nothing to mark, so the place they went gets a
  // caret on the letter now standing there — otherwise there is nothing on the strip to scroll to.
  const firstChange = () => {
    if (seq === original || seq.length === 0) return -1;
    let i = 0;
    while (i < seq.length && seq[i] === original[i]) i++;
    return Math.min(i, seq.length - 1);
  };

  // Sixty letters, twelve of which fit across a phone, and no visible scrollbar: whatever the reader has
  // just changed has to be brought to where they are looking. scrollLeft is set directly — scrollIntoView
  // would scroll the page with it — and only when the letter is not already in the box, so tapping a
  // letter that is on screen doesn't jerk the strip sideways.
  function keepInView() {
    const target = stripEl.querySelector('.base.cut') ?? stripEl.querySelector('.base.changed')
      ?? stripEl.querySelector('.base.sel');
    if (!target) return;
    const t = target.getBoundingClientRect(), box = scroller.getBoundingClientRect();
    if (t.left >= box.left && t.right <= box.right) return;
    scroller.scrollLeft += (t.left - box.left) - (box.width - t.width) / 2;
  }

  // The only scroller on the site with no visible scrollbar on a phone, so each edge with more strip
  // beyond it fades out.
  const fade = () => {
    scroller.classList.toggle('more-left', scroller.scrollLeft > 1);
    scroller.classList.toggle('more-right',
      scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
  };

  function render() {
    const rna = transcribe(seq);
    const codons = codonsOf(rna);
    const chain = translate(rna);
    const result = compare(original, seq);

    const cut = seq.length === original.length ? -1 : firstChange();
    stripEl.style.setProperty('--n', String(seq.length));
    stripEl.innerHTML = `
      ${[...seq].map((b, i) => `
        <button class="base b-${b}${i === selected ? ' sel' : ''}${changedAt(i) ? ' changed' : ''}${i === cut ? ' cut' : ''}"
                data-i="${i}" type="button" style="--col:${i + 1}"
                aria-label="Letter ${i + 1}, ${b}">${b}</button>`).join('')}

      ${[...rna].map((b, i) => `<span class="rna b-${b}" style="--col:${i + 1}">${b}</span>`).join('')}

      ${codons.map((codon, i) => {
        const aa = CODE[codon] ?? '?';
        const stopped = chain.length <= i;
        const info = AMINO[aa] ?? { short: '??', class: 'unknown', name: 'nothing' };
        return `<span class="aa c-${info.class}${stopped ? ' after-stop' : ''}" style="--col:${i * 3 + 1}"
                      title="${codon} means ${info.name}">${info.short}</span>`;
      }).join('')}
    `;

    editorEl.innerHTML = selected === null ? `<span class="editor-label dim">Tap any letter to change it.</span>` : `
      <span class="editor-label">Letter ${selected + 1}</span>
      <span class="swap">
        ${['A', 'C', 'G', 'T'].map(b => `
          <button class="letter b-${b}${seq[selected] === b ? ' on' : ''}" data-set="${b}" type="button"
                  aria-pressed="${seq[selected] === b}">${b}</button>`).join('')}
      </span>
      <button class="btn small" data-act="delete" type="button">Take it out</button>
      <button class="btn small" data-act="insert" type="button">Put one in</button>
      <span class="pairs">pairs with <strong class="b-${PAIR[seq[selected]]}">${PAIR[seq[selected]]}</strong>
        on the other strand</span>
    `;

    verdictEl.innerHTML = verdict(result);

    if (opened) keepInView();
    opened = true;
    fade();
  }

  function verdict(result) {
    const { at, before, after } = result;
    // Two states compare() has no name for, because they are about the bench rather than the change.
    // Untouched: compare() is right that identical in means silent out, but "the letters are different"
    // is not true of a gene nobody has changed. Nothing left: below one codon there is nothing to
    // translate at all, whatever compare() made of the lengths.
    const kind = seq.length < 3 ? 'nothing-left'
      : seq === original && noteOverride === null ? 'unchanged' : result.kind;
    const was = before[at], now = after[at];
    const name = aa => (AMINO[aa] ? AMINO[aa].name : 'nothing');

    // An in-frame change is worded from compare()'s signed codon count, because the bench can make any
    // number of them: three taps of Put one in, six of Take it out. The two sentences below used to assert
    // three letters and one amino acid missing whatever the reader had actually done, so putting three
    // letters in was reported as three letters going out.
    const codons = result.codons ?? 0;
    const added = codons > 0;
    const n = Math.abs(codons);
    const aas = `${count(n)} amino acid${n === 1 ? '' : 's'}`;
    const inframeHead = `${up(aas)} ${added ? 'added' : 'missing'}`;
    const inframeBody = `${up(count(n * 3))} letters went${added ? ' in' : ''}, a whole number of codons, so
        the reading frame survived: every other codon still reads the way it did, and the protein
        ${added ? `carries ${aas} it should not have` : `is ${aas} short`}.${added ? '' : ` Proteins often live
        through this, which is why in-frame deletions behave so differently from frameshifts.`}`;

    const head = {
      'nothing-left': 'Nothing left to read',
      unchanged: 'The gene as it is',
      silent: 'Nothing changed',
      missense: 'One amino acid swapped',
      nonsense: 'The protein stops early',
      frameshift: 'Everything after it is read wrong',
      inframe: inframeHead,
      'start-lost': 'The start is gone',
      'stop-lost': 'The stop is gone',
    }[kind] ?? 'Changed';

    const body = {
      'nothing-left': seq.length === 0
        ? `The bench is empty. There is no message here for a ribosome to pick up, and no letter left to
           tap: press Put the gene back to start again.`
        : `The code is read in threes and there ${seq.length === 1 ? 'is one letter' : 'are two letters'}
           left, so there is not a single whole codon to translate. Press Put the gene back to start again.`,
      unchanged: `Twenty codons of real ${HBB.gene}, untouched. The beads below are the protein a cell would
                  build from them. Tap any letter to change it, or try one of the ready-made changes.`,
      silent: `The letters are different but the protein is identical. Most amino acids have more than one
               spelling, so a good share of changes land on a spare one and mean nothing at all.`,
      missense: at == null ? '' : `Position ${at + 1} of the protein was ${name(was)} —
               ${CLASS_NOTE[AMINO[was]?.class] ?? ''}. It is now ${name(now)} —
               ${CLASS_NOTE[AMINO[now]?.class] ?? ''}. Whether that matters depends on where it sits and what
               it has to do there.`,
      nonsense: `A stop codon arrived at position ${at + 1}, so the ribosome lets go there. What comes off is a
                 fragment, and the cell usually destroys it rather than using it.`,
      // Nothing in the new protein differs from the old one: it is the old one cut short. compare() says so
      // by handing back the first position that is gone, which is past the end of the new chain.
      frameshift: at >= after.length
        ? `What went was at the end, past the last whole codon the ribosome could read, so nothing in the
           protein above it changed — there is simply less of it. The frame is broken from there on.`
        : `From position ${at + 1} on, every codon is read three letters out of step. The rest is a
           different protein, and it almost always runs into a stop before long.`,
      inframe: inframeBody,
      'start-lost': `The first codon is no longer ATG, so there is nothing here to start at.`,
      'stop-lost': `The stop is gone, so the ribosome carries on into whatever comes next.`,
    }[kind] ?? '';

    // The chain the readout is about, and where the marker starts: on the position this change landed on,
    // when there is one to land on. Every redraw of the card is a new protein, so both are set here.
    chain = after;
    pick = at != null && at >= 0 && at < after.length ? at : null;
    shownBead = pick;

    const beads = after.map((aa, i) => {
      const info = AMINO[aa] ?? { short: '?', class: 'unknown', name: '' };
      return `<button class="bead c-${info.class}" type="button" data-p="${i}"
                      aria-pressed="${i === pick}" title="${info.name}"
                      aria-label="${beadSay(i)}">${aa}</button>`;
    }).join('');

    // No chain and no colour key when there is no protein to colour.
    return `
      <h3 class="kind kind-${kind}">${head}</h3>
      <p>${noteOverride ?? body}</p>
      ${after.length === 0 ? '' : `
        <div class="chain" role="group" aria-label="The protein the cell would build">${beads}</div>
        <p class="beadsay" id="beadsay">${pick === null ? BEAD_HINT : beadSay(pick)}</p>
        <p class="legend">
          ${CLASSES.map(c => `<span><b class="key c-${c.key}"></b>${c.word}</span>`).join('')}
        </p>`}
    `;
  }

  // The card's markup is replaced on every change; the card itself is not, so one listener each covers
  // every chain it will ever hold. A bead fills the readout on hover, on focus and on tap, and the tooltip
  // stays where it was: it costs nothing on a mouse, it was simply the only route to the name.
  const overBead = e => {
    const b = e.target.closest('.bead');
    if (!b) return;
    shownBead = Number(b.dataset.p);
    sayBead();
  };
  const offBead = () => { shownBead = pick; sayBead(); };
  verdictEl.addEventListener('pointerover', overBead);
  verdictEl.addEventListener('focusin', overBead);
  verdictEl.addEventListener('pointerout', offBead);
  verdictEl.addEventListener('focusout', offBead);
  verdictEl.addEventListener('click', e => {
    const b = e.target.closest('.bead');
    if (!b) return;
    const i = Number(b.dataset.p);
    pick = pick === i ? null : i;        // a second press on the same bead lets it go again
    shownBead = pick === null ? i : pick;
    for (const o of verdictEl.querySelectorAll('.bead')) {
      o.setAttribute('aria-pressed', String(Number(o.dataset.p) === pick));
    }
    sayBead();
  });

  stripEl.addEventListener('click', e => {
    const b = e.target.closest('.base');
    if (!b) return;
    selected = Number(b.dataset.i);
    render();
  });

  editorEl.addEventListener('click', e => {
    const set = e.target.closest('[data-set]');
    const act = e.target.closest('[data-act]');
    if (set) {
      seq = seq.slice(0, selected) + set.dataset.set + seq.slice(selected + 1);
    } else if (act?.dataset.act === 'delete') {
      seq = seq.slice(0, selected) + seq.slice(selected + 1);
      // Nothing left to select once the last letter goes: Math.min would hand back -1, and the editor
      // then printed "Letter 0" and "pairs with undefined".
      selected = seq.length === 0 ? null : Math.min(selected, seq.length - 1);
    } else if (act?.dataset.act === 'insert') {
      seq = seq.slice(0, selected) + 'A' + seq.slice(selected);
    } else return;
    noteOverride = null;
    render();
  });

  root.querySelector('#presets').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    const preset = PRESETS.find(p => p.id === b.dataset.id);
    seq = preset.apply(original);
    noteOverride = preset.note.replace(/\s+/g, ' ').trim();
    // Stay on the letter the preset changed, rather than closing the editor: the reader can carry on
    // from there, and the strip has something to bring into view.
    selected = firstChange();
    render();
  });

  root.querySelector('#reset').addEventListener('click', () => {
    seq = original;
    noteOverride = null;
    selected = OPENS_AT;
    render();
  });

  scroller.addEventListener('scroll', fade, { passive: true });
  const ro = new ResizeObserver(fade);
  ro.observe(scroller);

  render();

  return () => ro.disconnect();
}
