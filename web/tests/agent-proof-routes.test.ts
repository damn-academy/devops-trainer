// @vitest-environment jsdom
// Writes the configuration of the agent-proof site check (tym83/agent-proof,
// runners/web) with every page of the site: the platform pages, the static
// pages of the sitemap, every profession, course, block, block plan, lesson,
// explainer and exam in Russian, and the platform pages, products and
// explainers in English. The site-audit workflow runs it before the check, so
// the list follows the course content. Skipped unless AGENT_PROOF_ROUTES_OUT
// names the file to write.
import { it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadRegistry } from '../src/core/registry';
import { PRODUCTS } from '../src/core/products';

const out = process.env.AGENT_PROOF_ROUTES_OUT;

it.skipIf(!out)('writes the agent-proof site check configuration', async () => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  const r = await loadRegistry();
  const product = (p: { kind: string; id: string }) => (p.kind === 'profession' ? `/profession/${p.id}` : `/course/${p.id}`);
  const sitemap = [...readFileSync(join(__dirname, '../public/sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/damn\.academy([^<]*)<\/loc>/g)]
    .map((m) => m[1])
    .filter((p) => p !== '/' && !/^\/(ru|en)\/$/.test(p));
  const ru = [
    ...['/', '/professions', '/courses', '/sandbox', '/about', '/about/server', '/about/sims', '/about/real', '/about/host', '/review', '/settings', '/messages', '/local-lab'],
    ...PRODUCTS.map(product),
    ...r.orderedBlocks(true).flatMap((b) => [`/block/${b.id}`, `/plan/${b.id}`]),
    ...r.orderedLessons().map((l) => `/lesson/${l.id}`),
    ...[...r.explainers.keys()].map((id) => `/explainer/${id}`),
    ...[...r.exams.keys()].map((id) => `/exam/${id}`),
  ].map((h) => `/ru${h}`);
  const en = ['/', '/professions', '/courses', ...PRODUCTS.map(product), ...[...r.explainers.keys()].map((id) => `/explainer/${id}`)].map((h) => `/en${h}`);
  const routes = [...ru, ...sitemap, ...en];
  const yaml = [
    'apiVersion: agent-proof.dev/v1',
    'kind: WebCheck',
    'baseURL: https://damn.academy',
    'themes:',
    '  - {name: light, colorScheme: light, localStorage: {dt.theme: light, dt.lang: ru}}',
    '  - {name: dark, colorScheme: dark, localStorage: {dt.theme: dark, dt.lang: ru}}',
    'checks: {axe: true, layout: true, console: true, placeholders: true, visual: false, layoutDefects: true, conventions: true, sweep: {from: 320, to: 1440, step: 80}}',
    'settleMs: 800',
    'routes:',
    ...routes.map((p) => `  - ${JSON.stringify(p)}`),
    '',
  ].join('\n');
  writeFileSync(out!, yaml);
}, 120_000);
