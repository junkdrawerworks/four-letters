// The colour tokens in css/app.css, measured. All nine chapters share one stylesheet and one set of tokens,
// so a single token that is too pale fails the whole site at once: --ink-3 carries every source citation,
// every sub-label and every stepper on it. WCAG 2.2 wants 4.5:1 for text under 24px (SC 1.4.3 Contrast
// (Minimum), level AA) and 3:1 for a graphical object you have to read the content (SC 1.4.11 Non-text
// Contrast, level AA). Both numbers are from the W3C Recommendation of 12 December 2024.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = await readFile(join(dirname(fileURLToPath(import.meta.url)), '..', 'css', 'app.css'), 'utf8');

// The two :root blocks: the light one at the top of the file, and the one inside the dark media query.
const blockAfter = from => {
  const open = css.indexOf('{', css.indexOf(':root', from));
  return css.slice(open + 1, css.indexOf('}', open));
};
const tokens = where => Object.fromEntries(
  [...blockAfter(where).matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{6})\s*;/gi)].map(m => [m[1], m[2].toLowerCase()]));

const light = tokens(0);
const dark = tokens(css.indexOf('@media (prefers-color-scheme: dark)'));

const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = hex => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};
// What a half-transparent mark actually comes out as, once it is composited over what is behind it.
const over = (fg, bg, alpha) => '#' + [16, 8, 0].map(s => {
  const f = parseInt(fg.slice(1), 16) >> s & 255, b = parseInt(bg.slice(1), 16) >> s & 255;
  return Math.round(f * alpha + b * (1 - alpha)).toString(16).padStart(2, '0');
}).join('');

test('both themes define the tokens the whole site is drawn from', () => {
  for (const theme of [light, dark]) {
    for (const t of ['--paper', '--card', '--ink', '--ink-2', '--ink-3']) {
      assert.ok(theme[t], `${t} is missing`);
    }
  }
});

test('every ink the site writes text in reaches 4.5:1 on both backgrounds', () => {
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    for (const ink of ['--ink', '--ink-2', '--ink-3']) {
      for (const bg of ['--paper', '--card']) {
        const got = contrast(theme[ink], theme[bg]);
        assert.ok(got >= 4.5,
          `${name} ${ink} ${theme[ink]} on ${bg} ${theme[bg]} is ${got.toFixed(2)}:1, under 4.5:1`);
      }
    }
  }
});

test('the inks stay in order, so a sub-label still reads as quieter than the body', () => {
  for (const theme of [light, dark]) {
    assert.ok(contrast(theme['--ink'], theme['--card']) > contrast(theme['--ink-2'], theme['--card']));
    assert.ok(contrast(theme['--ink-2'], theme['--card']) > contrast(theme['--ink-3'], theme['--card']));
  }
});

test('the wrong-call marks in chapter 8 reach the 3:1 a graphical object needs', () => {
  // The paragraph under that picture is "Now ask which twenty per cent", so these 39 marks out of 194 are
  // a graphical object the reader has to make out: SC 1.4.11 Non-text Contrast, level AA. At 45% opacity
  // they composited to 1.70:1 against the card.
  const rule = css.match(/\.person\.wrong\s*\{([^}]*)\}/)[1];
  assert.match(rule, /--ink-3/, 'the wrong mark is no longer drawn in --ink-3; check this by hand');
  const faded = rule.match(/opacity:\s*([\d.]+)/);
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    const shown = faded ? over(theme['--ink-3'], theme['--card'], Number(faded[1])) : theme['--ink-3'];
    const got = contrast(shown, theme['--card']);
    assert.ok(got >= 3, `${name}: a wrong mark comes out ${shown}, ${got.toFixed(2)}:1 on the card, under 3:1`);
  }
});

test('the letter in chapter 6\u2019s cluster dot reads on both dots, in both themes', () => {
  // The dot is one of the two side colours, which are light in both themes, so the letter is a fixed dark
  // ink rather than --ink. Under 4.5:1 it would be a smudge, which is the thing the dot was before.
  const letter = css.match(/\.clu\s*\{[^}]*?color:\s*(#[0-9a-f]{6})/i)?.[1];
  assert.ok(letter, 'the cluster dot no longer sets its own colour; check this by hand');
  const sides = [...css.matchAll(/--side-[ab]:\s*(#[0-9a-f]{6})/gi)].map(m => m[1].toLowerCase());
  assert.equal(sides.length, 4, 'both themes should set both side colours');
  for (const dot of sides) {
    const got = contrast(letter, dot);
    assert.ok(got >= 4.5, `the cluster letter ${letter} on a ${dot} dot is ${got.toFixed(2)}:1, under 4.5:1`);
  }
});
