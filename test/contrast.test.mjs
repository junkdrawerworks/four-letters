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

// A colour token declared once in each theme, wherever in the file the pair sits: the chapters further
// down have :root blocks of their own, which the two maps above do not reach. Light first, dark second,
// in file order.
const paired = name => {
  const found = [...css.matchAll(new RegExp(`${name}\\s*:\\s*(#[0-9a-f]{6})\\s*;`, 'gi'))]
    .map(m => m[1].toLowerCase());
  assert.equal(found.length, 2, `${name} should be declared once in each theme; found ${found.length}`);
  return { light: found[0], dark: found[1] };
};

// The stylesheet with its comments out and its whitespace flattened, so a rule written over several
// lines can be found by any part of its selector.
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
const ruleFor = needle => {
  const i = flat.indexOf(needle);
  assert.ok(i >= 0, `nothing in the stylesheet selects ${needle}`);
  const open = flat.indexOf('{', i);
  const start = Math.max(flat.lastIndexOf('}', i), flat.lastIndexOf('{', i)) + 1;
  return { sel: flat.slice(start, open).trim(), body: flat.slice(open + 1, flat.indexOf('}', open)) };
};

test('chapter 6\u2019s small print still reads once a card has been picked', () => {
  // Picking a database, and turning on a filter further down the same chapter, washes the card with a
  // little of one side colour. Everything written on it is under 24px, so SC 1.4.3 asks 4.5:1 of all of
  // it — and on a plain card the quiet ink already measured 4.53:1 in dark, leaving no room at all for a
  // wash underneath. The recipe is read off the stylesheet, so changing the wash comes back through here.
  const mix = ruleFor(".db[aria-pressed='true'] {").body
    .match(/background: color-mix\(in srgb, var\((--[\w-]+)\) ([\d.]+)%, var\((--[\w-]+)\)\)/);
  assert.ok(mix, 'a picked database card is no longer washed with a color-mix of two tokens; check by hand');
  const tint = paired(mix[1]);
  const amount = Number(mix[2]) / 100;
  const washed = { light: over(tint.light, light[mix[3]], amount), dark: over(tint.dark, dark[mix[3]], amount) };
  // The filter buttons carry the same wash, and the check below is about both.
  assert.equal(ruleFor(".filt[aria-pressed='true'] {").body.replace(/border-color[^;]*;\s*/, '').trim(),
    ruleFor(".db[aria-pressed='true'] {").body.replace(/border-color[^;]*;\s*/, '').trim(),
    'the filter buttons and the database cards no longer carry the same wash');

  // The two grey lines on a picked card, and the line under a chosen filter's name, go one ink darker.
  const lift = ruleFor(".filt[aria-pressed='true'] .fs");
  for (const also of [".db[aria-pressed='true'] .dbsize", ".db[aria-pressed='true'] .dbsaid"]) {
    assert.ok(lift.sel.includes(also), `${also} is no longer lifted off the wash with it`);
  }
  const lifted = lift.body.match(/color: var\((--[\w-]+)\)/)?.[1];
  assert.ok(lifted, 'the small print on a picked card no longer names an ink; check this by hand');
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    const got = contrast(theme[lifted], washed[name]);
    assert.ok(got >= 4.5,
      `${name}: small print on a picked card is ${lifted} ${theme[lifted]} on ${washed[name]}, `
      + `${got.toFixed(2)}:1, under 4.5:1`);
  }

  // And the two verdict words, which sit on a washed card when the reader picked that database and on a
  // plain one when they did not. They were the chapter's own green and red: the green measured 4.11:1 in
  // light on a plain card and 3.64:1 washed, the red 4.73:1 and 4.19:1. They have inks of their own now.
  for (const [cls, token] of [['yes', '--verdict-yes'], ['no', '--verdict-no']]) {
    const drawn = ruleFor(`.dbverdict.${cls}`).body.match(/color: var\((--[\w-]+)\)/)?.[1];
    assert.equal(drawn, token, `the "${cls}" verdict is drawn in ${drawn}, not ${token}`);
    const ink = paired(token);
    for (const [name, theme] of [['light', light], ['dark', dark]]) {
      for (const [where, bg] of [['a plain card', theme['--card']], ['a picked card', washed[name]]]) {
        const got = contrast(ink[name], bg);
        assert.ok(got >= 4.5,
          `${name}: the "${cls}" verdict is ${ink[name]} on ${where} ${bg}, ${got.toFixed(2)}:1, under 4.5:1`);
      }
    }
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
