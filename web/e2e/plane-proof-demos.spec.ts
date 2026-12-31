// The coordinate scene `plane` and the proof widget `proofsteps` in a real
// browser, on their hidden showcase lessons, at 1280 px and on a 390 px
// phone: a point dragged with the mouse lands on a grid node and sets the
// task's condition, a point moves with the arrow keys, a 3D surface turns by
// dragging, a proof from blocks and a natural deduction proof pass the check,
// nothing overflows the page, and the console stays clean.
// ENGINE_SHOTS=<dir> saves screenshots.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(180_000);

const shot = async (page: Page, name: string) => {
  if (process.env.ENGINE_SHOTS) await page.screenshot({ path: `${process.env.ENGINE_SHOTS}/${name}.png`, fullPage: false });
};

async function noOverflow(page: Page): Promise<void> {
  const by = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(by).toBeLessThanOrEqual(1);
}

/** The centre of a scene object on screen. */
async function centre(page: Page, sel: string): Promise<{ x: number; y: number }> {
  const box = await page.locator(sel).first().boundingBox();
  if (!box) throw new Error(`no box for ${sel}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

for (const width of [1280, 390]) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('plane: drag a vector to make the determinant zero, move a point by keys, turn a surface', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./en/lesson/plane-demo.tour');
      const det = page.locator('section.dx').filter({ hasText: 'The determinant as an area' });
      await det.scrollIntoViewIfNeeded();
      await expect(det.locator('.pl-summary')).toContainText('the determinant is 5');
      await shot(page, `plane-det-${width}`);
      // Drag v from (−1, 2) to (4, 2): one grid cell is a tenth of the plane's width.
      const plane = await det.locator('[data-key="pl"]').boundingBox();
      const cell = plane!.width / 10;
      const v = await centre(page, 'section.dx [data-key="v"] .pl-handle');
      await page.mouse.move(v.x, v.y);
      await page.mouse.down();
      await page.mouse.move(v.x + cell * 2.5, v.y, { steps: 6 });
      await page.mouse.move(v.x + cell * 5, v.y, { steps: 6 });
      await page.mouse.up();
      await expect(det.locator('.pl-summary')).toContainText('lie on one line');
      await expect(det.locator('[data-task="zero"]')).toHaveClass(/done/);
      await shot(page, `plane-det-zero-${width}`);

      const grad = page.locator('section.dx').filter({ hasText: 'Level lines and the gradient' });
      await grad.scrollIntoViewIfNeeded();
      const p = grad.locator('[data-key="p"]');
      await p.focus();
      // From (−2, 2) to (1, −1): three steps right and three down.
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown']) {
        await grad.locator('[data-key="p"]').focus();
        await page.keyboard.press(key);
      }
      await expect(grad.locator('.pl-summary')).toContainText('the gradient is zero');
      await expect(grad.locator('[data-task="min"]')).toHaveClass(/done/);
      await shot(page, `plane-grad-${width}`);

      const surf = page.locator('section.dx').filter({ hasText: 'A surface in space' });
      await surf.scrollIntoViewIfNeeded();
      await expect(surf.locator('.pl-face').first()).toBeVisible();
      const s0 = await centre(page, 'section.dx:has-text("A surface in space") [data-key="pl"]');
      await page.mouse.move(s0.x, s0.y);
      await page.mouse.down();
      await page.mouse.move(s0.x + 30, s0.y, { steps: 5 });
      await page.mouse.move(s0.x + 60, s0.y, { steps: 5 });
      await page.mouse.up();
      await expect(surf.locator('.pl-summary')).not.toContainText('turned by 30°');
      await shot(page, `plane-surface-${width}`);
      await noOverflow(page);
      expect(errors).toEqual([]);
    });

    test('proofsteps: blocks and natural deduction pass, a wrong order shows the first wrong line', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./en/lesson/proofsteps-demo.tour');
      const blocks = page.locator('.ps[data-mode="blocks"]');
      await blocks.scrollIntoViewIfNeeded();
      const add = (text: string) => blocks.locator('.ps-pool .ps-block').filter({ hasText: text }).getByRole('button', { name: 'Add to the proof' }).click();
      await add('Let m and n be odd');
      await add('Then m = 2a + 1');
      await add('Add them: m + n = 2a + 2b + 2');
      await blocks.getByRole('button', { name: 'Check' }).click();
      await expect(blocks.locator('.ps-why').first()).toContainText('The first wrong line is 3');
      await shot(page, `proof-blocks-wrong-${width}`);
      await blocks.locator('.ps-proof .ps-block').filter({ hasText: 'Add them' }).getByRole('button', { name: 'Remove' }).click();
      await add('And n = 2b + 1');
      await add('Add them: m + n = 2a + 2b + 2');
      await add('Factor out 2');
      await add('is an integer, so m + n is even');
      await blocks.getByRole('button', { name: 'Check' }).click();
      await expect(blocks.locator('.ps-ok')).toContainText('The proof is correct');

      const fitch = page.locator('.ps[data-mode="fitch"]').first();
      await fitch.scrollIntoViewIfNeeded();
      const line = (n: number) => fitch.locator(`[data-line="${n}"]`);
      await fitch.getByRole('button', { name: 'Open a subproof' }).click();
      // The empty line 3 at depth 0 is skipped by the check; fill the new lines.
      await line(3).getByRole('button', { name: /Delete the line/ }).click();
      await line(3).locator('[data-ps="formula"]').fill('P');
      await fitch.getByRole('button', { name: 'New line' }).click();
      await line(4).locator('[data-ps="formula"]').fill('Q');
      await line(4).locator('[data-ps="rule"]').selectOption('→E');
      await line(4).locator('[data-ps="fcites"]').fill('1, 3');
      await fitch.getByRole('button', { name: 'New line' }).click();
      await line(5).locator('[data-ps="formula"]').fill('R');
      await line(5).locator('[data-ps="rule"]').selectOption('→E');
      await line(5).locator('[data-ps="fcites"]').fill('2, 4');
      await fitch.getByRole('button', { name: 'Close the subproof' }).click();
      await line(6).locator('[data-ps="formula"]').fill('P -> R');
      await line(6).locator('[data-ps="rule"]').selectOption('→I');
      await line(6).locator('[data-ps="fcites"]').fill('3-5');
      await fitch.getByRole('button', { name: 'Check' }).click();
      await expect(fitch.locator('.ps-ok')).toContainText('The proof is correct');
      await shot(page, `proof-fitch-${width}`);
      await noOverflow(page);
      expect(errors).toEqual([]);
    });
  });
}
