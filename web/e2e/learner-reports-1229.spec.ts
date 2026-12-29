// Learner reports of 29.12.2026: «Start the lab» in the exams with a lab in the tab failed at once with
// «Cannot read properties of undefined (reading 'when')», because the exam page replaced the lab's own
// goals with the ids of the drawn tasks. The cloud lab collects the predicates of its goals before the
// machine boots, so the failure shows within seconds. The lab offers its start button only with the
// lab image manifest, which a dev checkout lacks: the spec takes it, and the images, from the site.
import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

for (const id of ['cicd.exam.tab', 'iac.exam.cloud']) {
  test(`${id}: «Start the lab» gets past the goals of the exam`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.route('**/v86/**', async (route) => {
      const u = new URL(route.request().url());
      if (u.hostname === 'damn.academy' || !u.pathname.startsWith('/v86/')) return route.continue();
      await route.fulfill({ response: await route.fetch({ url: `https://damn.academy${u.pathname}${u.search}` }) });
    });
    await page.goto(`./en/exam/${id}`);
    await page.locator('.row .btn.primary').first().click();
    const start = page.getByRole('button', { name: 'Start the lab' });
    await expect(start).toBeVisible();
    await start.click();
    // Whatever the machine does next (it may lack its image in a dev checkout), the goals were read.
    await page.waitForTimeout(5000);
    await expect(page.locator('.ex2-tablab')).not.toContainText("reading 'when'");
    expect(errors.filter((e) => /reading 'when'|reading "when"/.test(e))).toEqual([]);
  });
}
