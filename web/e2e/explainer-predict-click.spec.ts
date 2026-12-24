// A mouse press on a living-model scene must reach its control. Focus on
// pointerdown used to scroll the page (the sticky step bar rule), so the
// pointerup landed elsewhere: breaks did not switch on, answers to the
// prediction and «Пропустить прогноз» did nothing, and the scene stayed locked
// on the question (lesson order-path, persona round 24.12.2026).

import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\.(wasm|bin|img|qcow2|iso)(\?|$)|\/lab\//, (r) => r.abort());
});

for (const brk of ['quota', 'operator']) {
  test(`order-path: break ${brk}, the prediction takes a mouse answer`, async ({ page }) => {
    await page.goto('/ru/lesson/cozystack-fundamentals.order-path');
    const dx = page.locator('section.dx').first();
    await dx.locator(`[data-dx-key="brk-${brk}"]`).click();
    await expect(dx.locator('.dx-ask')).toHaveCount(1);
    await expect(dx.locator('[data-dx-key="play"]')).toBeDisabled();
    await dx.locator('.dx-ask-opts button').first().click();
    await expect(dx.locator('.dx-verdict')).toHaveCount(1);
    await expect(dx.locator('[data-dx-key="play"]')).toBeEnabled();
  });
}

test('order-path: «Пропустить прогноз» unlocks the scene', async ({ page }) => {
  await page.goto('/ru/lesson/cozystack-fundamentals.order-path');
  const dx = page.locator('section.dx').first();
  await dx.locator('[data-dx-key="brk-quota"]').click();
  await dx.getByRole('button', { name: 'Пропустить прогноз' }).click();
  await expect(dx.locator('.dx-ask')).toHaveCount(0);
  await expect(dx.locator('[data-dx-key="brk-quota"]')).toBeChecked();
  await expect(dx.locator('[data-dx-key="play"]')).toBeEnabled();
});
