// The lab goals of modules 9 and 10 count in a real browser. They are
// judged by single tests of a task (`code.tasks[id=…].tests[id=…].pass = true`),
// so a solution that passes one test and fails another counts one goal only:
// the slow ledger reconciliation is correct but too slow, and gets goal 1
// without goal 2.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { LAB_GROWTH, LAB_RECONCILE } from '../src/blocks/csintro/m09/tasks';
import { LAB_MERGE, LAB_QUICK } from '../src/blocks/csintro/m10/tasks';

test.setTimeout(600_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

async function check(page: Page, w: Locator, src: string): Promise<void> {
  await setCode(page, w, src);
  await w.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(w.locator('.code-report')).not.toBeEmpty({ timeout: 240_000 });
}

test('the module 9 lab counts its goals one by one', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m09.lab-reconcile');
  const rec = page.locator('#s-reconcile');
  await check(page, rec, LAB_RECONCILE.fail![0]);
  await expect(rec.locator('.code-goal-list li.done')).toHaveCount(1, { timeout: 30_000 });
  await expect(rec.locator('.code-goal-list li.done')).toContainText('Goal 1');
  await check(page, rec, LAB_RECONCILE.pass![1]);
  await expect(rec.locator('.code-goal-list li.done')).toHaveCount(2, { timeout: 30_000 });
  const growth = page.locator('#s-growth');
  await check(page, growth, LAB_GROWTH.pass![0]);
  await expect(growth.locator('.code-goal-list li.done')).toHaveCount(1, { timeout: 30_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 10 lab counts its goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m10.lab-sorting');
  const merge = page.locator('#s-merge');
  await check(page, merge, LAB_MERGE.pass![0]);
  await expect(merge.locator('.code-goal-list li.done')).toHaveCount(2, { timeout: 30_000 });
  const quick = page.locator('#s-quick');
  await check(page, quick, LAB_QUICK.pass![0]);
  await expect(quick.locator('.code-goal-list li.done')).toHaveCount(1, { timeout: 30_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
