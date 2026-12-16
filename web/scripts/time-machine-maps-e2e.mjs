// End-to-end check of the two Time Machine maps in headless Chromium, on a
// desktop (1440x900) and a phone (390x844), in Russian and English:
//   - the functionality map renders every lane, labels in a row do not overlap
//     in the real font, the version slider moves the slice (v1.5: PetSet in the
//     "removed" list, its bar faded at v1.16), lane labels stay put when the map
//     scrolls sideways, a tap on StatefulSet opens its card (a bottom sheet on
//     the phone), and the card's project link opens the landscape with that
//     project selected;
//   - the landscape renders, the year slider changes "the ecosystem in <year>",
//     Rook's card draws lines to its features, and the card's feature link
//     opens the functionality map with that feature's card;
//   - no console errors and no sideways scroll of the page itself.
// Screenshots go to SHOTS. Prints JSON lines; exits 1 when a check fails.
//
//   SHOTS=/w/shots [BASE=http://localhost:8080/] node scripts/time-machine-maps-e2e.mjs
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const shots = path.resolve(process.env.SHOTS ?? 'tm-maps-shots');
fs.mkdirSync(shots, { recursive: true });
const port = Number(process.env.PORT ?? 5199);
// BASE=http://localhost:8080/ checks a running copy instead (the standalone
// image of tools/time-machine/standalone/).
const server = process.env.BASE ? null : await createServer({ server: { port, host: '127.0.0.1', strictPort: true }, logLevel: 'silent' });
await server?.listen();
const base = process.env.BASE ?? `http://127.0.0.1:${port}/`;
const t0 = Date.now();
const log = (o) => console.log(JSON.stringify({ s: Math.round((Date.now() - t0) / 100) / 10, ...o }));
let failed = 0;
const expect = (ok, what, extra = {}) => {
  if (!ok) failed++;
  log({ check: what, ok, ...extra });
};

/** Bars whose label boxes overlap another bar's box in the same row (measured in the browser). */
async function overlaps(page) {
  return page.evaluate(() => {
    const rows = new Map();
    for (const g of document.querySelectorAll('.tmm-plot-svg .tmm-bar')) {
      const ty = g.getAttribute('transform');
      const label = g.querySelector('.tmm-label').getBBox();
      const segs = [...g.querySelectorAll('.tmm-seg, .tmm-pseg')].map((s) => s.getBBox());
      const x0 = Math.min(label.x, ...segs.map((b) => b.x));
      const x1 = Math.max(label.x + label.width, ...segs.map((b) => b.x + b.width));
      rows.set(ty, [...(rows.get(ty) ?? []), { id: g.dataset.id, x0, x1 }]);
    }
    const bad = [];
    for (const list of rows.values()) {
      list.sort((a, b) => a.x0 - b.x0);
      for (let i = 1; i < list.length; i++) if (list[i].x0 < list[i - 1].x1 - 0.5) bad.push(`${list[i - 1].id}/${list[i].id}`);
    }
    return bad;
  });
}

const pageOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function run(browser, { name, viewport, lang }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, ...(viewport.width < 500 ? { isMobile: true, hasTouch: true } : {}) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const phone = viewport.width < 500;
  const tag = `${name}-${lang}`;

  // ── functionality map ──
  await page.goto(`${base}?lang=${lang}#/time-machine/map`);
  await page.waitForSelector('.tmm-fmap .tmm-lane-label', { timeout: 60_000 });
  const lanes = await page.locator('.tmm-fmap .tmm-lane-label').count();
  expect(lanes === 8, `${tag}: map has 8 lanes`, { lanes });
  const bad = await overlaps(page);
  expect(bad.length === 0, `${tag}: no label overlaps in a row`, { bad: bad.slice(0, 8) });
  await page.screenshot({ path: path.join(shots, `map-top-${tag}.png`) });
  await page.evaluate(() => { document.querySelector('.tmm .tmm-toolbar').scrollIntoView({ block: 'start' }); window.scrollBy(0, -64); });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(shots, `map-${tag}.png`) });

  await page.locator('.tmm-fmap .tmm-range').fill('25');
  const out = await page.locator('.tmm-fmap .tmm-ver-out').textContent();
  expect(out.startsWith('v1.5 '), `${tag}: slider moves the cursor to v1.5`, { out });
  expect(await page.locator('.tmm-changes [data-kind="removed"] [data-feature="petset"]').count() === 1, `${tag}: v1.5 lists PetSet as removed`);
  expect(page.url().includes('v=v1.5'), `${tag}: address keeps the version`, { url: page.url() });
  await page.locator('.tmm-fmap .tmm-range').fill('36');
  const petsetOff = await page.locator('.tmm-bar[data-id="petset"]').evaluate((el) => el.classList.contains('is-off'));
  expect(petsetOff, `${tag}: PetSet is faded at v1.16`);
  const counts = await page.locator('.tmm-lane-label[data-layer="workloads"] .tmm-lane-counts').textContent();
  expect(/^v1\.16: GA \d+/.test(counts), `${tag}: workloads lane counts the slice`, { counts });

  const sticky = await page.evaluate(() => {
    const sc = document.querySelector('.tmm-fmap .tmm-scroll');
    sc.scrollLeft = 600;
    const g = document.querySelector('.tmm-fmap .tmm-gutter').getBoundingClientRect();
    return { dx: Math.round(g.left - sc.getBoundingClientRect().left), scrolled: sc.scrollLeft };
  });
  expect(sticky.scrolled > 0 && Math.abs(sticky.dx) <= 2, `${tag}: lane labels stay at the left edge when the map scrolls`, sticky);

  await page.locator('.tmm-bar[data-id="statefulset"]').click();
  await page.waitForSelector('.tmm-fmap .tmm-card:not([hidden])');
  const title = await page.locator('.tmm-fmap .tmm-card-title').textContent();
  expect(title === 'StatefulSet', `${tag}: tapping a bar opens its card`, { title });
  const box = await page.locator('.tmm-fmap .tmm-card').boundingBox();
  if (phone) expect(Math.abs(box.y + box.height - viewport.height) <= 2 && box.y > viewport.height * 0.3, `${tag}: card is a bottom sheet`, { box });
  else expect(box.x > viewport.width / 2, `${tag}: card is a side panel`, { box });
  expect(page.url().includes('feature=statefulset'), `${tag}: address keeps the feature`, { url: page.url() });
  expect(await pageOverflow(page) <= 1, `${tag}: page does not scroll sideways`, { overflow: await pageOverflow(page) });
  await page.screenshot({ path: path.join(shots, `map-card-${tag}.png`) });

  const projLink = page.locator('.tmm-fmap .tmm-card a[href^="#/time-machine/landscape?project="]').first();
  const projHref = await projLink.getAttribute('href');
  const projId = projHref.split('project=')[1];
  await projLink.click();
  await page.waitForSelector('.tmm-land .tmm-card:not([hidden])', { timeout: 30_000 });
  const projSel = await page.locator(`.tmm-land .tmm-bar[data-id="${projId}"]`).evaluate((el) => el.classList.contains('is-sel'));
  expect(projSel, `${tag}: the card's project link opens the landscape with ${projId} selected`);

  // ── landscape ──
  await page.goto(`${base}?lang=${lang}#/time-machine/landscape`);
  await page.waitForSelector('.tmm-land .tmm-lane-label', { timeout: 60_000 });
  const lbad = await overlaps(page);
  expect(lbad.length === 0, `${tag}: no label overlaps on the landscape`, { bad: lbad.slice(0, 8) });
  await page.locator('.tmm-land .tmm-range').fill('2016');
  const eco = await page.locator('.tmm-eco h3').textContent();
  expect(eco.includes('2016'), `${tag}: the year slider shows the ecosystem in 2016`, { eco });
  const cozyOff = await page.locator('.tmm-bar[data-id="cozystack"]').evaluate((el) => el.classList.contains('is-off'));
  expect(cozyOff, `${tag}: Cozystack is faded in 2016`);
  await page.evaluate(() => { document.querySelector('.tmm .tmm-toolbar').scrollIntoView({ block: 'start' }); window.scrollBy(0, -64); });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(shots, `land-${tag}.png`) });
  await page.locator('.tmm-bar[data-id="rook"]').click();
  await page.waitForSelector('.tmm-land .tmm-card:not([hidden])');
  const lines = await page.locator('.tmm-links .tmm-link-line').count();
  expect(lines === 2, `${tag}: Rook draws lines to its two features`, { lines });
  expect(await pageOverflow(page) <= 1, `${tag}: landscape page does not scroll sideways`);
  await page.screenshot({ path: path.join(shots, `land-card-${tag}.png`) });
  await page.locator('.tmm-land .tmm-card a[href="#/time-machine/map?feature=csi"]').click();
  await page.waitForSelector('.tmm-fmap .tmm-card:not([hidden])', { timeout: 30_000 });
  const csiTitle = await page.locator('.tmm-fmap .tmm-card-title').textContent();
  expect(csiTitle.includes('CSI'), `${tag}: the feature link opens the map with the CSI card`, { csiTitle });

  // ── entry points: the section page and a version page link to the maps ──
  await page.goto(`${base}?lang=${lang}#/time-machine`);
  await page.waitForSelector('.tm-maps-links a', { timeout: 30_000 });
  const entry = await page.locator('.tm-maps-links a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(entry.includes('#/time-machine/map') && entry.includes('#/time-machine/landscape'), `${tag}: the section page links both maps`, { entry });
  await page.goto(`${base}?lang=${lang}#/time-machine/v1.5`);
  await page.locator('.tm-prevnext a[href="#/time-machine/map?v=v1.5"]').click();
  await page.waitForSelector('.tmm-fmap .tmm-ver-out', { timeout: 60_000 });
  const vout = await page.locator('.tmm-fmap .tmm-ver-out').textContent();
  expect(vout.startsWith('v1.5 '), `${tag}: a version page opens the map at that version`, { vout });

  expect(errors.length === 0, `${tag}: no console errors`, { errors: errors.slice(0, 5) });
  await ctx.close();
}

const browser = await chromium.launch();
try {
  for (const lang of ['ru', 'en']) {
    await run(browser, { name: 'desktop', viewport: { width: 1440, height: 900 }, lang });
    await run(browser, { name: 'phone', viewport: { width: 390, height: 844 }, lang });
  }
} catch (e) {
  failed++;
  log({ error: String(e && e.stack || e) });
} finally {
  await browser.close();
  await server?.close();
}
log({ done: true, failed, shots });
process.exit(failed ? 1 : 0);
