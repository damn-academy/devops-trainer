// Re-check round of 24.12.2026 on the Cozystack courses, desktop and narrow-phone findings:
// ДОС-4/1 keyboard focus still comes out from under the sticky step bar after the touch fix (Н-1);
// ДОС-7/2 the pale labels of the models read at 4.5:1 or more; ДОС-5/1 on a 320 px phone the
// site bar scrolls away and a model's drawing keeps a readable size, scrolling sideways.

import { expect, test, type Locator } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\.(wasm|bin|img|qcow2|iso)(\?|$)|\/lab\//, (r) => r.abort());
});

/** Contrast of every visible text of a drawing against the page surface, with the opacity of its ancestors applied. */
async function lowestContrast(dx: Locator): Promise<{ text: string; ratio: number }[]> {
  return dx.evaluate((root) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const c2 = cv.getContext('2d', { willReadFrequently: true })!;
    const rgb = (color: string): number[] => { c2.clearRect(0, 0, 1, 1); c2.fillStyle = '#000'; c2.fillStyle = color; c2.fillRect(0, 0, 1, 1); return Array.from(c2.getImageData(0, 0, 1, 1).data).slice(0, 3); };
    const lum = ([r, g, b]: number[]) => [r, g, b].map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
    const bg = rgb(getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#fff');
    const out: { text: string; ratio: number }[] = [];
    for (const el of Array.from(root.querySelectorAll('svg text'))) {
      if (!el.textContent?.trim() || (el as SVGGraphicsElement).getBBox().width === 0) continue;
      let a = 1;
      for (let n: Element | null = el; n && n !== root; n = n.parentElement) a *= Number(getComputedStyle(n).opacity);
      const fg = rgb(getComputedStyle(el).fill);
      const mix = fg.map((v, i) => v * a + bg[i] * (1 - a));
      const [l1, l2] = [lum(mix), lum(bg)].sort((x, y) => y - x);
      out.push({ text: el.textContent.trim(), ratio: (l1 + 0.05) / (l2 + 0.05) });
    }
    return out.filter((x) => x.ratio < 4.5);
  });
}

test.describe('desktop 1366×860', () => {
  test.use({ viewport: { width: 1366, height: 860 } });

  test('layers: keyboard focus never stays under the step bar', async ({ page }) => {
    await page.goto('/ru/lesson/cozystack-fundamentals.layers');
    const dx = page.locator('section.dx').first();
    await dx.focus();
    const covered: string[] = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      const hit = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        const dx = el?.closest('section.dx');
        const bar = dx?.querySelector('.dx-bar');
        if (!el || !dx || !bar || bar.contains(el)) return null;
        const r = el.getBoundingClientRect(), b = bar.getBoundingClientRect();
        return r.top < b.bottom - 1 && r.bottom > b.top + 1 ? (el.getAttribute('data-dx-key') ?? el.tagName) : null;
      });
      if (hit) covered.push(hit);
    }
    expect(covered).toEqual([]);
  });

  for (const [lesson, name] of [['cozystack-fundamentals.layers', 'cake'], ['cozystack-app-teams.own-cluster', 'two-clusters']] as const) {
    test(`${name}: pale labels on step 1 read at 4.5:1 or more`, async ({ page }) => {
      await page.goto(`/ru/lesson/${lesson}`);
      const dx = page.locator('section.dx').first();
      await expect(dx.locator('svg text').first()).toBeAttached();
      expect(await lowestContrast(dx)).toEqual([]);
    });
  }
});

test.describe('phone 320×640', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test('the site bar scrolls away and the cake keeps its text readable', async ({ page }) => {
    await page.goto('/ru/lesson/cozystack-fundamentals.layers');
    const dx = page.locator('section.dx').first();
    await dx.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 400));
    expect(await page.locator('.top').evaluate((e) => e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
    const smallest = await dx.evaluate((root) => Math.min(...Array.from(root.querySelectorAll('svg text')).filter((t) => t.textContent?.trim()).map((t) => {
      const svg = t.closest('svg')!;
      const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      return parseFloat(getComputedStyle(t).fontSize) * scale;
    })));
    expect(smallest).toBeGreaterThanOrEqual(9.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
