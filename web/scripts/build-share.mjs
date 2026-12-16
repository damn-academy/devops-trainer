// The pictures of the share pages: a screenshot of every page of the site in
// each language, dist/s/<slug>/og.jpg (Russian interface) and
// dist/en/s/<slug>/og.jpg (English interface). The pages themselves, with
// their own titles and descriptions, are written by `npm run build`
// (src/core/share.ts through manifest-plugin.ts), which also writes
// dist/share-pages.json, the list this script works from.
//
// Run against the built app served by `npm run preview`:
//   npm run build && npm run preview &   then   npm run build:share
//
// The pictures are not in git: there are about two thousand of them. The
// deploy build (deploy/build/build.sh) runs this step after `npm run build`
// with SHARE_PREVIOUS=https://<site>: a picture whose page kept its title and
// description is downloaded from the running site instead of being taken
// again, so a deploy photographs only new and changed pages.
//
// Env: SHARE_BASE (the served build, default http://localhost:4173),
// SHARE_PREVIOUS (the running site to reuse pictures from), SHARE_WORKERS
// (pages photographed at once, default 3), SHARE_ONLY (a substring of the
// routes to photograph, for a quick local check).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const BASE = process.env.SHARE_BASE ?? 'http://localhost:4173';
const PREVIOUS = process.env.SHARE_PREVIOUS?.replace(/\/$/, '');
const WORKERS = Number(process.env.SHARE_WORKERS ?? 3);
const ONLY = process.env.SHARE_ONLY;
const DIST = new URL('../dist/', import.meta.url).pathname;

const shots = JSON.parse(readFileSync(join(DIST, 'share-pages.json'), 'utf8')).filter((s) => !ONLY || s.route.includes(ONLY));
const todo = [];
let reused = 0;

// Pictures of unchanged pages from the running site.
if (PREVIOUS) {
  const before = await fetch(`${PREVIOUS}/share-pages.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const keys = new Map(before.map((s) => [`${s.lang} ${s.route}`, s.key]));
  const queue = [...shots];
  await Promise.all(Array.from({ length: 16 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      if (keys.get(`${s.lang} ${s.route}`) === s.key) {
        const res = await fetch(`${PREVIOUS}/${s.image}`).catch(() => null);
        const type = res?.headers.get('content-type') ?? '';
        if (res?.ok && type.startsWith('image/')) {
          mkdirSync(dirname(join(DIST, s.image)), { recursive: true });
          writeFileSync(join(DIST, s.image), Buffer.from(await res.arrayBuffer()));
          reused++;
          continue;
        }
      }
      todo.push(s);
    }
  }));
} else todo.push(...shots);
console.log(`share pictures: ${shots.length}, reused ${reused}, to take ${todo.length}`);

const { chromium } = await import('@playwright/test');
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
const failed = [];
let taken = 0;

const STYLE = '*{animation:none!important;transition:none!important}.feedback-fab,[data-feedback],.toast{display:none!important}';
const READY = 'main h1, main h2, main .lab-page, main .explainer';

// Each worker keeps one tab per language and moves between pages by the hash,
// as a reader does, so the app starts once per tab instead of once per page;
// the tab is opened anew every 80 pages and for a page that did not draw.
async function worker() {
  const tabs = {};
  const open = async (lang) => {
    if (tabs[lang]) await tabs[lang].page.context().close();
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 840 }, deviceScaleFactor: 0.75 });
    // Pictures are shot in the platform's dark theme, its usual face, with the interface in the page's language.
    await ctx.addInitScript((l) => { try { localStorage.setItem('dt.lang', l); localStorage.setItem('dt.theme', 'dark'); } catch {} }, lang);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#/`, { waitUntil: 'load' });
    await page.waitForSelector(READY, { timeout: 30000 });
    await page.addStyleTag({ content: STYLE });
    tabs[lang] = { page, used: 0 };
  };
  const shoot = async (s, fresh) => {
    if (fresh || !tabs[s.lang] || tabs[s.lang].used >= 80) await open(s.lang);
    const tab = tabs[s.lang];
    tab.used++;
    const { page } = tab;
    await page.evaluate((route) => {
      document.querySelector('main')?.replaceChildren();
      if (location.hash === route) window.dispatchEvent(new HashChangeEvent('hashchange'));
      else location.hash = route;
    }, s.route);
    await page.waitForSelector(READY, { timeout: 20000 });
    await page.waitForTimeout(300);
    const lang = await page.evaluate(() => document.documentElement.lang);
    if (lang !== s.lang) throw new Error(`the interface is in ${lang}`);
    // A part of the help is one page with the others; its picture starts at its own heading.
    await page.evaluate((route) => {
      const part = route.startsWith('#/about/') && document.getElementById(`ab-${route.split('/')[2]}`);
      if (part) part.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, 0);
    }, s.route);
    mkdirSync(dirname(join(DIST, s.image)), { recursive: true });
    await page.screenshot({ path: join(DIST, s.image), type: 'jpeg', quality: 80 });
  };
  for (let s = todo.shift(); s; s = todo.shift()) {
    try {
      await shoot(s, false).catch(() => shoot(s, true));
      if (++taken % 100 === 0) console.log(`  ${taken} taken`);
    } catch (e) {
      failed.push(`${s.lang} ${s.route}: ${String(e).split('\n')[0]}`);
    }
  }
  for (const t of Object.values(tabs)) await t.page.context().close();
}

await Promise.all(Array.from({ length: Math.max(1, WORKERS) }, worker));
await browser.close();
const missing = shots.filter((s) => !existsSync(join(DIST, s.image)));
console.log(`share pictures taken: ${taken}`);
if (failed.length || missing.length) {
  console.error([...failed, ...missing.map((s) => `${s.lang} ${s.route}: no picture`)].join('\n'));
  process.exit(1);
}
