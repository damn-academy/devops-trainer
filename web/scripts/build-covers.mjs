// The covers of the share pages: one picture per catalog item (profession,
// course, track, workshop, the Time Machine) and per section (home, help,
// sandbox, labs), in each language, public/covers/<id>.ru.jpg and
// public/covers/<id>.en.jpg. Each is a screenshot of the item's main page
// with the interface in that language, in the dark theme. Every share page
// shows the cover of the item or section it belongs to (src/core/share.ts),
// so a lesson of a course shows the course's cover with its own title and
// text. The covers are committed; the deploy takes no screenshots.
//
// Run against the built app served by `npm run preview`:
//   npm run build && npm run preview &   then   npm run build:covers
//
// Env: COVERS_BASE (the served build, default http://localhost:4173),
// COVERS_ONLY (a substring of the cover ids to take again).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const BASE = process.env.COVERS_BASE ?? 'http://localhost:4173';
const ONLY = process.env.COVERS_ONLY;
const OUT = new URL('../public/covers/', import.meta.url).pathname;
const STYLE = '*{animation:none!important;transition:none!important}.feedback-launch,.feedback-selection,.feedback-comment,.tutor-launch,.toast{display:none!important}';

// The list of covers comes from the app's own catalog.
const vite = await createServer({ root: new URL('..', import.meta.url).pathname, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
const covers = (await vite.ssrLoadModule('/src/core/share.ts')).shareCovers().filter((c) => !ONLY || c.id.includes(ONLY));
await vite.close();

mkdirSync(OUT, { recursive: true });
const { chromium } = await import('@playwright/test');
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
for (const lang of ['ru', 'en']) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 840 }, deviceScaleFactor: 0.75 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('dt.lang', l); localStorage.setItem('dt.theme', 'dark'); } catch {} }, lang);
  const page = await ctx.newPage();
  for (const c of covers) {
    await page.goto(`${BASE}/${lang}${c.route}`, { waitUntil: 'load' });
    await page.waitForSelector('main h1, main h2', { timeout: 30000 });
    await page.waitForTimeout(500);
    const shown = await page.evaluate(() => document.documentElement.lang);
    if (shown !== lang) throw new Error(`${c.route}: the interface is in ${shown}, not ${lang}`);
    await page.addStyleTag({ content: STYLE });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(OUT, `${c.id}.${lang}.jpg`), type: 'jpeg', quality: 78 });
    console.log(lang, c.id);
  }
  await ctx.close();
}
await browser.close();
