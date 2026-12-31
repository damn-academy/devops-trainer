import { expect, test, type Locator, type Page } from '@playwright/test';

// The layout findings of the C2 persona pass (round 29.12.2026, package fx-final,
// part UI) in a real browser on a 390×844 phone: the bar diagram of lesson 16
// opens at the start of its bars, a code name in a prediction button stays whole,
// the tree model of lesson 9 opens its knobs and keeps the order of teama after
// the ingress switch, the output of a stopped run keeps its columns, a match list
// shows its choice once, the decision fields of the capacity lab stand apart and
// the language switch in the header reacts to a tap. The checks that need no
// browser are in tests/c2-final-ui.test.ts.

const L = 'cozystack-platform-operator';
const PHONE = { width: 390, height: 844 };

test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.route(/\.(wasm|bin|img|qcow2|iso)(\?|$)|\/lab\//, (r) => r.abort());
});

async function scene(page: Page, lesson: string, title?: string): Promise<Locator> {
  await page.goto(`/ru/lesson/${L}.${lesson}`);
  const dx = title ? page.locator('section.dx', { has: page.locator('h2', { hasText: title }) }) : page.locator('section.dx').first();
  await dx.scrollIntoViewIfNeeded();
  await expect(dx.locator('svg.dx-svg')).toBeVisible();
  return dx;
}
const box = (l: Locator) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, w: r.width }; });

test('lesson 16: the bar diagram opens at the start of the bars, and `vellum` in a prediction stays whole', async ({ page }) => {
  const dx = await scene(page, 'quota-pool', 'Квоты родителя, клиента и заказа');
  const stage = dx.locator('.dx-stage.dx-scroll');
  expect(await stage.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(100);
  // The focus of the step is wider than the screen: its start, with the bar labels, is in view.
  const focus = await box(dx.locator('svg .dx-focus').first());
  const view = await box(stage);
  expect(focus.w).toBeGreaterThan(view.w);
  expect(focus.x).toBeGreaterThanOrEqual(view.x - 1);
  await dx.locator('input[type=radio][name$="-order"][value="staging-5"]').dispatchEvent('click');
  const code = dx.locator('.dx-ask-opts .btn.option code', { hasText: 'vellum' });
  await expect(code).toHaveCount(1);
  expect(await code.evaluate((el) => el.getClientRects().length)).toBe(1);
});

test('lesson 9: the tree model opens its knobs on a phone and keeps the order of teama after the ingress switch', async ({ page }) => {
  const dx = await scene(page, 'tenant-services');
  await expect(dx.locator('details.dx-fold')).toHaveJSProperty('open', true);
  const fwd = dx.locator('[data-dx-key="fwd"]');
  while (await fwd.isEnabled()) await fwd.click();
  await expect(dx.locator('svg [data-card="app-teama"]')).toHaveCount(1);
  await dx.locator('label.dx-toggle', { hasText: 'ingress' }).locator('input').dispatchEvent('click');
  await dx.locator('[data-dx-key="ask-tenant-academy"]').click();
  await expect(dx.locator('svg [data-card="ingress-academy"]')).toHaveCount(1);
  await expect(dx.locator('svg [data-card="app-teama"]')).toHaveCount(1);
});

test('lesson 2: the kubectl output of a stopped run keeps its columns on a phone', async ({ page }) => {
  const dx = await scene(page, 'package-helmrelease', 'Цепочка пакетов');
  await dx.locator('[data-dx-key="brk-no-sc"]').dispatchEvent('click');
  await dx.locator('[data-dx-key="ask-own"]').click();
  const pre = dx.locator('.dx-stop pre');
  await expect(pre).toHaveCSS('white-space', 'pre');
  await expect(pre).toHaveCSS('overflow-x', 'auto');
});

test('a match list shows the chosen option once, whole, in its own face', async ({ page }) => {
  await page.goto(`/ru/lesson/${L}.package-not-ready`);
  const row = page.locator('.q-match-row').nth(1);
  await row.locator('select').selectOption({ index: 1 });
  const chosen = await row.locator('select').evaluate((s: HTMLSelectElement) => s.selectedOptions[0]!.textContent!);
  await expect(row.locator('.q-selected')).toHaveCount(0);
  const face = row.locator('.q-pick-face');
  await expect(face).toHaveText(chosen);
  // Whole: the face wraps instead of cutting the text, and the transparent list lies over it.
  expect(await face.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().height > 40)).toBe(true);
  const sel = await box(row.locator('select'));
  const f = await box(face);
  expect(Math.abs(sel.x - f.x) + Math.abs(sel.w - f.w)).toBeLessThan(2);
});

test('the capacity lab: the field of «Добавить узлы» stands apart and waits for its decision', async ({ page }) => {
  await page.goto(`/ru/lesson/${L}.lab-capacity`);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('dt.c2sim.') || k.startsWith('csim-part:')) localStorage.removeItem(k); });
  await page.reload();
  await page.locator('.ckl-card button.btn.primary').click();
  const dec = page.locator('.ckl-overlay .csim-decision').filter({ hasText: 'Добавить узлы' });
  const nodes = dec.locator('input[type=number]');
  await expect(nodes).toBeDisabled();
  const label = await box(dec.locator('> label').first());
  const extra = await box(dec.locator('label.small'));
  expect(extra.x).toBeGreaterThan(label.x + label.w + 4);
  await dec.locator('input[type=radio]').check();
  await expect(nodes).toBeEnabled();
});

test('the language switch in the header reacts to a tap on a phone', async ({ page }) => {
  await page.goto(`/ru/lesson/${L}.quota-pool`);
  await page.locator('.lang-switch a[hreflang=en]').tap();
  await expect(page).toHaveURL(new RegExp(`/en/lesson/${L}\\.quota-pool`));
  await expect(page.locator('.lang-switch a[hreflang=en]')).toHaveAttribute('aria-current', 'true');
});

test('a click on the title of a terminal pane gives the terminal the keyboard back from an answer field', async ({ page }) => {
  await page.goto('/ru/');
  await page.evaluate(async () => {
    const { Pane } = await import('/src/engine/cloudlab/panes.ts' as string);
    const shell = { history: [], complete: () => [], run: async () => 0 };
    const pane = new Pane({ title: 'Терминал', shell, fontSize: 13 });
    const wrap = Object.assign(document.createElement('div'), { id: 'harness' });
    wrap.style.cssText = 'position:fixed;left:8px;top:8px;width:360px;height:300px;z-index:99999;background:#000';
    const field = Object.assign(document.createElement('input'), { id: 'answer' });
    field.style.cssText = 'position:fixed;left:8px;top:320px;z-index:99999';
    wrap.append(pane.el);
    document.body.append(wrap, field);
  });
  await page.locator('#harness .xterm-helper-textarea').waitFor({ state: 'attached' });
  await page.locator('#answer').click();
  await page.locator('#harness .cl-pane-title').click();
  await page.keyboard.type('echo hi');
  await expect(page.locator('#answer')).toHaveValue('');
  await expect(page.locator('#harness .xterm-rows')).toContainText('echo hi');
});

test('a ticket lab’s reset button that the stage hides stays hidden', async ({ page }) => {
  await page.goto('/ru/');
  const shown = await page.evaluate(async () => {
    await import('/src/engine/cozystack-kw/stage.css' as string);
    const { resetButton } = await import('/src/engine/cozystack-kw/reset-confirm.ts' as string);
    const box = resetButton(async () => {}, 'failed') as HTMLElement;
    box.hidden = true;
    document.body.append(box);
    return box.getClientRects().length > 0;
  });
  expect(shown).toBe(false);
});
