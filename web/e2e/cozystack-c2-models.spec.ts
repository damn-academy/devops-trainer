import { expect, test, type Locator, type Page } from '@playwright/test';

// The three living models of course C2 in a real browser, on a desktop screen
// and on a 390×844 phone, against the diagram review of 29.12.2026
// (reviews/C2/round-2026-12-29/r07-diagrams.ru.md): «Права по дереву» paints
// the group's colour on the tenants where it holds and its chip covers
// nothing, «Квота в три уровня» lays the order on Nordline's bar, «Цепочка
// пакетов» keeps the answer of its prediction off the screen, and a drawing
// wider than the phone tells so and opens at the element of the step.

test.beforeEach(async ({ page }) => {
  await page.route(/\.(wasm|bin|img|qcow2|iso)(\?|$)|\/lab\//, (r) => r.abort());
});

const SCENES = {
  tree: { lesson: 'levels-inheritance', title: { ru: 'Права по дереву', en: 'Permissions down the tree' } },
  quota: { lesson: 'quota-pool', title: { ru: 'Квоты родителя, клиента и заказа', en: 'Quotas of the parent, the customer and the order' } },
  chain: { lesson: 'package-helmrelease', title: { ru: 'Цепочка пакетов', en: 'The package chain' } },
} as const;

async function scene(page: Page, key: keyof typeof SCENES, lang: 'ru' | 'en' = 'ru'): Promise<Locator> {
  const s = SCENES[key];
  await page.goto(`/${lang}/lesson/cozystack-platform-operator.${s.lesson}`);
  const dx = page.locator('section.dx', { has: page.locator('h2', { hasText: s.title[lang] }) });
  await dx.scrollIntoViewIfNeeded();
  await expect(dx.locator('svg.dx-svg')).toBeVisible();
  return dx;
}

/** Steps the scene to frame n from the start; the «to the start» button is disabled on the first frame. */
async function stepTo(dx: Locator, n: number | 'last') {
  const first = dx.locator('[data-dx-key="first"]');
  if (await first.isEnabled()) await first.click();
  const fwd = dx.locator('[data-dx-key="fwd"]');
  for (let i = 0; n === 'last' ? await fwd.isEnabled() : i < n; i++) await fwd.click();
}
const pick = (dx: Locator, knob: string, value: string) => dx.locator(`input[type=radio][name$="-${knob}"][value="${value}"]`).dispatchEvent('click');

const fillOf = (l: Locator) => l.evaluate((el) => getComputedStyle(el).fill);
const box = (l: Locator) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const lang of ['ru', 'en'] as const) {
  test(`«Права по дереву»: the group's colour fills the tenants where it holds (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const dx = await scene(page, 'tree', lang);
    await stepTo(dx, 'last');
    const tenant = (id: string) => dx.locator(`svg [data-card="${id}"] rect`).first();
    // On the last frame `dev` shows the answer, so the group's colour is read on Nordline.
    const lit = await fillOf(tenant('nordline'));
    for (const id of ['orders', 'analytics', 'vellum']) expect(await fillOf(tenant(id)), id).not.toBe(lit);
    // The legend swatch is the colour of the drawing.
    const sw = await dx.locator('.dx-legend .dx-sw.sw-x2-run').evaluate((el) => getComputedStyle(el).backgroundColor);
    const probe = await page.evaluate(([a, b]) => {
      const c = document.createElement('canvas').getContext('2d')!;
      const norm = (x: string) => { c.fillStyle = '#000'; c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].join(','); };
      return [norm(a), norm(b)];
    }, [lit, sw]);
    expect(probe[0]).toBe(probe[1]);
    // The chip covers no tenant.
    const chip = await box(dx.locator('svg [data-card="group"] rect'));
    for (const id of ['vellum', 'orders', 'analytics', 'nordline', 'dev']) expect(overlap(chip, await box(tenant(id))), id).toBe(false);
    await page.screenshot({ path: `test-results/c2-model-tree-${lang}.png` });
  });
}

test('«Права по дереву» on a phone: the drawing says it is wider and opens at the step’s tenant', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'tree');
  await expect(dx.locator('.dx-wide')).toBeVisible();
  await pick(dx, 'where', 'dev');
  // The step before the answer asks the question in `dev`, at the right of the drawing.
  await stepTo(dx, 'last');
  await dx.locator('[data-dx-key="back"]').click();
  const stage = dx.locator('.dx-stage.dx-scroll');
  // The drawing is wider than the screen, and the tenant of the step is in view without scrolling by hand.
  expect(await stage.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(100);
  const inView = async () => {
    const focus = await box(dx.locator('svg [data-card="dev"] rect').first());
    const view = await box(stage);
    return focus.x >= view.x - 1 && focus.x + focus.w <= view.x + view.w + 1;
  };
  await expect.poll(inView).toBe(true);
  // The kubectl output keeps its columns on a phone.
  await dx.locator('[data-dx-key="fwd"]').click();
  await expect(dx.locator('.dx-below pre')).toHaveCSS('white-space', 'pre');
  await page.screenshot({ path: 'test-results/c2-model-tree-phone.png' });
});

test('«Права по дереву»: while the break is on, the controls show its group', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const dx = await scene(page, 'tree');
  await dx.locator('[data-dx-key="brk-contractor-wide"]').check();
  const knob = (v: string) => dx.locator(`input[type=radio][name$="-group"][value="${v}"]`);
  await expect(knob('nordline-admin')).toBeChecked();
  await pick(dx, 'group', 'analytics-view');
  await expect(knob('nordline-admin')).toBeChecked();
});

for (const lang of ['ru', 'en'] as const) {
  test(`«Квота в три уровня»: the order lies on Nordline's bar, its overflow in red (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const dx = await scene(page, 'quota', lang);
    await pick(dx, 'order', 'staging-5');
    await expect(dx.locator('.dx-ask')).toHaveCount(1);
    await dx.locator('[data-dx-key="ask-refused"]').click();
    await expect(dx.locator('.dx-verdict.ok')).toHaveCount(1);
    const bar = dx.locator('svg [data-card="nordline"]');
    await expect(bar.locator('rect.x2-want')).toHaveCount(1);
    await expect(bar.locator('rect.x2-over')).toHaveCount(1);
    expect(await fillOf(bar.locator('rect.x2-kid').first())).not.toBe(await fillOf(bar.locator('rect.x2-free').first()));
    await page.screenshot({ path: `test-results/c2-model-quota-${lang}.png` });
  });
}

test('«Квота в три уровня»: an application is accepted and its pods are refused by the pool', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'quota');
  await pick(dx, 'nordlineUsed', '3');
  await pick(dx, 'order', 'app-2');
  await expect(dx.locator('.dx-stop pre')).toContainText('exceeded quota: tenant-quota-allocated, requested: limits.cpu=2, used: limits.cpu=3, limited: limits.cpu=4');
  await page.screenshot({ path: 'test-results/c2-model-quota-phone.png', fullPage: false });
});

for (const lang of ['ru', 'en'] as const) {
  test(`«Цепочка пакетов»: the answer of the prediction is not on screen before the question (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const dx = await scene(page, 'chain', lang);
    await dx.locator('[data-dx-key="brk-no-sc"]').click();
    await expect(dx.locator('.dx-ask')).toHaveCount(1);
    const outside = await dx.evaluate((el) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll('.dx-ask').forEach((x) => x.remove()); return c.textContent ?? ''; });
    expect(outside).not.toContain('stalled resources');
    await dx.locator('[data-dx-key="ask-own"]').click();
    await expect(dx.locator('.dx-verdict.ok')).toHaveCount(1);
    await expect(dx.locator('svg [data-card="keycloak"]')).toContainText(lang === 'ru' ? 'своя ошибка' : 'own error');
    // The legend names the four threads, and the *-rd domino stands after the console.
    await expect(dx.locator('.dx-legend .dx-sw.sw-x2-wire-err')).toHaveCount(1);
    await page.screenshot({ path: `test-results/c2-model-chain-${lang}.png` });
  });
}

test('«Цепочка пакетов» on a phone: the drawing opens at the step’s domino', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'chain');
  await expect(dx.locator('.dx-wide')).toBeVisible();
  // The last wave installs the *-rd releases, at the bottom right of the drawing.
  await stepTo(dx, 'last');
  await expect.poll(() => dx.locator('.dx-stage.dx-scroll').evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  await page.screenshot({ path: 'test-results/c2-model-chain-phone.png' });
});

// ── Recheck of 30.12.2026 (reviews/C2/round-2026-12-29/v07-diagrams-recheck.ru.md), on a 390 px phone
// unless the finding is about the desktop page. Each check failed on 422e16b5.

/** Boxes of the visible text lines (tspans) inside a locator. */
const textBoxes = (l: Locator) => l.evaluate((root) => [...root.querySelectorAll('text')].map((el) => { const r = el.getBoundingClientRect(); return { s: el.textContent ?? '', x: r.x, y: r.y, w: r.width, h: r.height }; }).filter((b) => b.w > 0));

test('«Квота в три уровня» on a phone: the labels of narrow shares do not run into each other (Н-2)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'quota');
  await dx.locator('[data-dx-key="brk-shrink"]').check();
  await stepTo(dx, 'last');
  const labels = (await textBoxes(dx.locator('svg [data-card="vellum"]'))).filter((b) => /^(orders|analytics|nordline) \d+$/.test(b.s));
  expect(labels.map((b) => b.s).sort()).toEqual(['analytics 2', 'nordline 1', 'orders 4']);
  for (const [i, a] of labels.entries()) for (const b of labels.slice(i + 1)) expect(overlap(a, b), `${a.s} / ${b.s}`).toBe(false);
  await page.screenshot({ path: 'test-results/c2-model-quota-shrink-phone.png' });
});

test('«Цепочка пакетов» on a phone: the volume claim says why it is Pending inside its frame (Н-3)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'chain');
  await dx.locator('[data-dx-key="brk-no-sc"]').click();
  await dx.locator('[data-dx-key="ask-own"]').click();
  await stepTo(dx, 'last');
  const pvc = dx.locator('svg [data-card="pvc"]');
  await expect(pvc).toContainText('Pending');
  const frame = await box(pvc.locator('rect').first());
  const svg = await box(dx.locator('svg.dx-svg'));
  for (const b of await textBoxes(pvc)) {
    expect(b.x + b.w, b.s).toBeLessThanOrEqual(frame.x + frame.w + 0.5);
    expect(b.y + b.h, b.s).toBeLessThanOrEqual(frame.y + frame.h + 0.5);
    expect(b.x + b.w, b.s).toBeLessThanOrEqual(svg.x + svg.w + 0.5);
  }
  await expect(pvc).toContainText('хранения');
});

test('«Цепочка пакетов»: the dashed threads of the legend are drawn dashed (СХЕ-4/3, Н-4)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'chain');
  /** Gaps along the middle row of a swatch: a dashed one has some, a solid one none. */
  const gaps = async (cls: string) => {
    const sw = dx.locator(`.dx-legend .dx-sw.${cls}`);
    await sw.scrollIntoViewIfNeeded();
    const png = (await sw.screenshot({ scale: 'css' })).toString('base64');
    return page.evaluate(async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const row = g.getImageData(0, Math.floor(img.height / 2), img.width, 1).data;
      const lum = (i: number) => (row[i * 4]! + row[i * 4 + 1]! + row[i * 4 + 2]!) / 3;
      const vals = Array.from({ length: img.width }, (_, i) => lum(i));
      const dark = Math.min(...vals), light = Math.max(...vals);
      let runs = 0;
      for (let i = 1; i < vals.length; i++) if (vals[i - 1]! < (dark + light) / 2 && vals[i]! >= (dark + light) / 2) runs++;
      return runs;
    }, png);
  };
  expect(await gaps('sw-x2-wire-dash')).toBeGreaterThanOrEqual(2);
  expect(await gaps('sw-x2-wire-err')).toBeGreaterThanOrEqual(1);
  expect(await gaps('sw-x2-wire')).toBe(0);
});

/** The fill of an element as [r, g, b]. */
const rgbOf = (page: Page, l: Locator) => l.evaluate((el) => getComputedStyle(el).fill).then((fill) => page.evaluate((x) => {
  const c = document.createElement('canvas').getContext('2d')!;
  c.fillStyle = x; c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
}, fill));

test('the parts the legends call blue are blue (Н-5)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const quota = await scene(page, 'quota');
  const [r1, g1, b1] = await rgbOf(page, quota.locator('svg rect.x2-kid').first());
  expect(b1! - g1!, 'share').toBeGreaterThanOrEqual(15);
  expect(b1! - r1!, 'share').toBeGreaterThanOrEqual(25);
  const tree = await scene(page, 'tree');
  await stepTo(tree, 'last');
  const [r2, g2, b2] = await rgbOf(page, tree.locator('svg rect.x2-run').first());
  expect(b2! - g2!, 'tenant').toBeGreaterThanOrEqual(15);
  expect(b2! - r2!, 'tenant').toBeGreaterThanOrEqual(25);
});

test('the options of a prediction set code in code type, not in back quotes (Н-7)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'quota');
  await pick(dx, 'order', 'staging-5');
  const opt = dx.locator('[data-dx-key="ask-accepted"]');
  await expect(opt.locator('code')).toHaveText('vellum');
  expect(await opt.textContent()).not.toContain('`');
});

test('«Права по дереву» on a phone: the answer’s step stays on the painted tenants (Н-10)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dx = await scene(page, 'tree');
  await pick(dx, 'where', 'dev');
  await stepTo(dx, 'last');
  const stage = dx.locator('.dx-stage.dx-scroll');
  const inView = async (id: string) => {
    const b = await box(dx.locator(`svg [data-card="${id}"] rect`).first());
    const v = await box(stage);
    return b.x >= v.x - 1 && b.x + b.w <= v.x + v.w + 1;
  };
  await expect.poll(() => inView('dev')).toBe(true);
  expect(await inView('nordline')).toBe(true);
});

for (const lang of ['ru', 'en'] as const) {
  test(`the node maintenance lesson shows the \`local\` refusal without scrolling and names each table (Н-9, ${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${lang}/lesson/cozystack-platform-operator.node-maintenance`);
    const pre = page.locator('pre', { hasText: 'ReadWriteMany volumes' }).first();
    await pre.scrollIntoViewIfNeeded();
    const end = await pre.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const i = n.textContent!.indexOf('shared storage');
        if (i < 0) continue;
        const r = document.createRange();
        r.setStart(n, i); r.setEnd(n, i + 'shared storage'.length);
        return { right: r.getBoundingClientRect().right, edge: el.getBoundingClientRect().right };
      }
      return null;
    });
    expect(end).not.toBeNull();
    expect(end!.right).toBeLessThanOrEqual(end!.edge);
    await expect(pre).toContainText('$ kubectl get vmdisk -n tenant-academy');
    await expect(pre).toContainText('$ kubectl get vminstance -n tenant-academy');
  });
}
