// Renders stills of origami models with the fold engine: the SVG of any step
// or of the finished model, and the preview picture of a model page
// (1200×630, the finished model on the left and the title on the right, one
// picture per language). The model files and the engine load through Vite,
// the PNG is a screenshot taken by Playwright's Chromium.
//
//   node scripts/origami-render.ts origami.base.bird            final SVG + previews
//   node scripts/origami-render.ts origami.base.bird --step 3   SVG of step 3 (1-based)
//   node scripts/origami-render.ts --all                        every catalogue model
//
// Options: --out <dir> (default public/origami/renders), --svg-only,
// --lang ru|en (default both).

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const OUT = opt('--out') ?? new URL('../public/origami/renders/', import.meta.url).pathname;
const STEP = opt('--step');
const SVG_ONLY = args.includes('--svg-only');
const LANGS = (opt('--lang') ? [opt('--lang')] : ['ru', 'en']) as ('ru' | 'en')[];
const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--out', '--step', '--lang'].includes(args[i - 1])));

const vite = await createServer({ root: new URL('..', import.meta.url).pathname, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
const models = await vite.ssrLoadModule('/src/engine/fold/models.ts');
const seq = await vite.ssrLoadModule('/src/engine/fold/seq.ts');
const render = await vite.ssrLoadModule('/src/engine/fold/notation/render.ts');
const all: { id: string; title: { ru: string; en: string }; catalog: { hidden?: boolean; category: string } }[] = await models.loadAllModels();
await vite.close();

const chosen = args.includes('--all') ? all.filter((m) => !m.catalog.hidden && m.catalog.category !== 'demo') : all.filter((m) => ids.includes(m.id));
if (!chosen.length) {
  console.error('origami-render: no model matches; give model ids or --all');
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pages: { file: string; html: string }[] = [];
for (const m of chosen) {
  const slug = m.id.split('.').pop() as string;
  const tl = seq.timeline(m);
  if (STEP) {
    const i = Number(STEP) - 1;
    for (const l of LANGS) writeFileSync(join(OUT, `${slug}.step${i + 1}.${l}.svg`), render.renderStep(tl, i, { lang: l, resolve: true }));
    continue;
  }
  const svg = render.renderFinal(tl, { resolve: true, size: 480 });
  writeFileSync(join(OUT, `${slug}.svg`), svg);
  for (const l of LANGS)
    pages.push({
      file: join(OUT, `${slug}.${l}.png`),
      html: `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1200px;height:630px;display:grid;grid-template-columns:600px 1fr;align-items:center;background:#f4f1ea;font-family:Inter,system-ui,sans-serif"><div style="padding:40px">${svg.replace('<svg ', '<svg width="520" ')}</div><div style="padding:40px 56px 40px 0"><div style="font-size:24px;color:#6b6760;margin-bottom:16px">damn.academy · ${l === 'ru' ? 'оригами' : 'origami'}</div><div style="font-size:58px;line-height:1.1;font-weight:700;color:#1b1b1f">${esc(m.title[l])}</div></div></body>`,
    });
  console.log(`${m.id}: ${tl.steps.length} steps`);
}

if (pages.length && !SVG_ONLY) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const p of pages) {
    await page.setContent(p.html);
    await page.screenshot({ path: p.file });
  }
  await browser.close();
}
