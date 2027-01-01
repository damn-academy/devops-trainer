import { expect, test, type Page } from '@playwright/test';

// Origami pages load only the model files they show (engine/fold/models.ts):
// the first lesson of the course, the catalogue and a model page each fetch a
// handful of model files, not the whole catalogue, and every widget loads its
// model. The dev server serves each file as its own module, so the test counts
// requests under /src/blocks/origami/models/. Some model files are imported by
// the course code itself (the modular models its lessons and exams describe);
// the course page loads them too, so they are the baseline and the test counts
// only the files a page adds to it.

const LIMIT = 40;
const MODELS = '/src/blocks/origami/models/';

async function visit(page: Page, path: string, scroll: boolean): Promise<{ models: Set<string>; failed: string[] }> {
  const models = new Set<string>();
  const failed: string[] = [];
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname;
    if (p.startsWith(MODELS)) models.add(p.slice(MODELS.length));
  });
  page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText} ${r.url()}`));
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  for (let i = 0; scroll && i < 60; i++) {
    const end = await page.evaluate(() => {
      window.scrollBy(0, 800);
      return window.scrollY + window.innerHeight >= document.body.scrollHeight - 5;
    });
    await page.waitForTimeout(200);
    if (end) break;
  }
  await page.waitForLoadState('networkidle');
  return { models, failed };
}

async function added(page: Page, path: string, scroll = true): Promise<{ extra: string[]; failed: string[] }> {
  const ctx = await page.context().browser()!.newContext();
  const base = await visit(await ctx.newPage(), '/en/course/origami', false);
  await ctx.close();
  const { models, failed } = await visit(page, path, scroll);
  const extra = [...models].filter((m) => !base.models.has(m)).sort();
  if (process.env.DUMP_MODELS) console.log(path, `baseline ${base.models.size}`, `added ${extra.length}:`, extra.join(' '));
  return { extra, failed };
}

test('the first lesson of the origami course loads only its own models', async ({ page }) => {
  const { extra, failed } = await added(page, '/en/lesson/origami.first-fold');
  expect(failed).toEqual([]);
  expect(extra).toContain('traditional/cup.ts');
  expect(extra.length).toBeLessThanOrEqual(LIMIT);
  await expect(page.getByText(/could not be loaded|не удалось загрузить/i)).toHaveCount(0);
});

test('the catalogue loads the card index and model files only for the cards on screen', async ({ page }) => {
  const { extra, failed } = await added(page, '/en/origami/models', false);
  expect(failed).toEqual([]);
  await expect(page.locator('.oc-card').first()).toBeVisible();
  expect(extra.length).toBeLessThanOrEqual(LIMIT);
});

test('a model page loads its model and the models it needs', async ({ page }) => {
  const { extra, failed } = await added(page, '/en/origami/model/crane');
  expect(failed).toEqual([]);
  expect(extra).toContain('traditional/crane.ts');
  expect(extra.length).toBeLessThanOrEqual(LIMIT);
  await expect(page.getByText(/could not be loaded|не удалось загрузить/i)).toHaveCount(0);
});
