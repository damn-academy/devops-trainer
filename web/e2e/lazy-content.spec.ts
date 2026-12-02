// Pages download only the part of the course they show, and a dropped chunk
// download is retried before the learner sees an error. Runs against the Vite
// dev server, where every block module is requested as
// /src/blocks/<folder>/index.ts.

import { expect, test, type Page } from '@playwright/test';
import { open, watchErrors } from './helpers';

/** Folders whose block module (index.ts) the page requested. */
function blockModules(page: Page): string[] {
  const folders: string[] = [];
  page.on('request', (r) => {
    const m = new URL(r.url()).pathname.match(/\/src\/blocks\/([^/]+)\/index\.ts$/);
    if (m && !folders.includes(m[1])) folders.push(m[1]);
  });
  return folders;
}

test('the profession page and the course list render without any block or content page module', async ({ page }) => {
  const errors = watchErrors(page);
  const folders = blockModules(page);
  const pages: string[] = [];
  page.on('request', (r) => {
    if (/\/src\/app\/content-pages\.ts/.test(r.url())) pages.push(r.url());
  });
  await open(page, '#/profession/devops');
  await expect(page.locator('ol.route > li').first()).toBeVisible();
  await page.goto('./#/courses');
  await expect(page.locator('main#main h1')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(folders).toEqual([]);
  expect(pages).toEqual([]);
  expect(errors).toEqual([]);
});

test('a course table of contents loads only its own block', async ({ page }) => {
  const errors = watchErrors(page);
  const folders = blockModules(page);
  await open(page, '#/course/marketing');
  await expect(page.locator('.course-card').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(folders).toEqual(['marketing']);
  expect(errors).toEqual([]);
});

test('a lesson loads its block, the blocks it refers to and the terminal commands, not the whole course', async ({ page }) => {
  const errors = watchErrors(page);
  const folders = blockModules(page);
  await open(page, '#/lesson/linux.streams');
  await expect(page.locator('article.lesson h1')).toBeVisible();
  await expect(page.locator('.lesson-body > *').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(folders).toContain('linux');
  for (const other of ['kubernetes', 'networks', 'containers', 'sales', 'product', 'finance', 'vim']) expect(folders).not.toContain(other);
  expect(errors).toEqual([]);
});

test('a dropped block download is retried without an error screen', async ({ page }) => {
  let aborted = 0;
  await page.route('**/src/blocks/linux/index.ts*', (r) => (aborted++ < 1 ? r.abort('connectionclosed') : r.continue()));
  await open(page, '#/lesson/linux.streams');
  await expect(page.locator('article.lesson h1')).toBeVisible();
  expect(aborted).toBeGreaterThan(1);
});

test('"Try again" recovers after every retry failed', async ({ page }) => {
  let failing = true;
  await page.route('**/src/blocks/linux/index.ts*', (r) => (failing ? r.abort('connectionclosed') : r.continue()));
  await page.goto('./#/lesson/linux.streams');
  const again = page.locator('main#main .empty button');
  await expect(again).toBeVisible({ timeout: 20_000 });
  failing = false;
  await again.click();
  await expect(page.locator('article.lesson h1')).toBeVisible({ timeout: 20_000 });
});
