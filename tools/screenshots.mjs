// Renders the README screenshots (docs/*.png) and the link preview (og.png):  node tools/screenshots.mjs
// Nothing here is random, so the same pictures come out every time. The helix in chapter 1 turns on its own,
// which made the shot of it a different frame on every run, so every context here asks for reduced motion:
// js/chapters/thread.js reads that setting and holds the molecule still, and the still frame is what is
// committed. Check md5sum docs/*.png og.png against git after a run; it should come back clean.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let body;
  try { body = await readFile(join(root, path === '/' ? 'index.html' : path)); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'text/html' });
  res.end(body);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await pw.chromium.launch();
await mkdir(join(root, 'docs'), { recursive: true });

async function open(hash, viewport, deviceScaleFactor) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(base + 'index.html' + hash);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return page;
}

// 1. The helix, true to scale, at the top of chapter 1.
{
  const page = await open('#thread', { width: 390, height: 844 }, 2);
  await page.screenshot({ path: join(root, 'docs/phone-helix.png') });
  await page.context().close();
}

// 2. Chapter 6: what a number of shared centimorgans is actually consistent with.
{
  const page = await open('#match-list', { width: 390, height: 844 }, 2);
  await page.locator('[data-cm="866"]').click().catch(() => {});
  await page.waitForTimeout(250);
  await page.locator('.relrows').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(root, 'docs/phone-match.png') });
  await page.context().close();
}

// 3. Chapter 9: ten thousand squares, two of them lit.
{
  const page = await open('#your-own', { width: 390, height: 844 }, 2);
  await page.locator('.gridwrap').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(root, 'docs/phone-grid.png') });
  await page.context().close();
}

// The link preview, 1200 x 630: the name and a line on the left, the real helix on the right.
{
  const page = await open('#thread', { width: 600, height: 900 }, 2);
  const shot = await page.locator('#thread-canvas').screenshot();
  const helix = `data:image/png;base64,${shot.toString('base64')}`;
  await page.context().close();

  const font = async f => `data:font/woff2;base64,${(await readFile(join(root, 'fonts', f))).toString('base64')}`;
  const sans = await font('plex-sans.woff2').catch(() => null);

  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const card = await ctx.newPage();
  await card.setContent(`<!doctype html><meta charset="utf-8"><style>
    ${sans ? `@font-face{font-family:'Plex';src:url('${sans}') format('woff2-variations');font-weight:400 700}` : ''}
    *{margin:0;box-sizing:border-box}
    body{width:1200px;height:630px;display:grid;grid-template-columns:1fr 440px;align-items:center;
      background:#f7f7f4;color:#14181d;font-family:'Plex',system-ui,sans-serif;padding:0 0 0 76px;gap:40px}
    h1{font-size:92px;font-weight:600;letter-spacing:-.03em;line-height:1}
    p{margin-top:24px;font-size:28px;line-height:1.45;color:#45505c;max-width:19ch}
    .tag{margin-top:34px;font-size:21px;color:#6b7784;letter-spacing:.02em}
    .art{height:630px;background:#fff;border-left:1px solid #e3e3dc;overflow:hidden}
    .art img{width:100%;height:100%;object-fit:cover;object-position:60% 50%}
  </style>
  <div><h1>Four Letters</h1>
    <p>Everything alive is written in four letters.</p>
    <div class="tag">junkdrawer.works</div></div>
  <div class="art"><img src="${helix}" alt=""></div>`);
  await card.evaluate(() => document.fonts.ready);
  await card.waitForTimeout(200);
  await card.screenshot({ path: join(root, 'og.png') });
  await ctx.close();
}

await browser.close();
server.close();
console.log('screenshots written');
