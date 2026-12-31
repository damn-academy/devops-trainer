// The shared code runner in a real browser (engine/code, the showcase
// lesson blocks/code-demo): Python in Pyodide and JavaScript in the worker,
// Stop on an endless loop, interactive input(), a check with its report,
// the step tracer, and the phone layout. It also measures how long Pyodide
// takes to load and how much memory the page holds afterwards, on a
// desktop and on a 390 px phone with the processor slowed down four times;
// set CODE_MEASURE=<file> to append the numbers to a JSON lines file.

import { appendFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(240_000);

const LESSON = './en/lesson/code-demo.tasks';

const widget = (page: Page, title: string): Locator => page.locator('.code').filter({ has: page.locator('.code-title', { hasText: title }) });

async function setCode(page: Page, w: Locator, src: string): Promise<void> {
  await w.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

/** The WebAssembly heap of Pyodide as the worker reports it, and the page's JavaScript heap from the DevTools protocol. */
async function memory(page: Page, w: Locator): Promise<{ pyodideHeapMB: number; pageJsHeapMB: number }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const js = metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0;
  return { pyodideHeapMB: Number(await w.getAttribute('data-heap-mb')), pageJsHeapMB: Math.round(js / 1048576) };
}

/** Runs a fixed loop of three hundred thousand additions and returns its time from the status line. */
async function busyMs(page: Page, w: Locator): Promise<number> {
  await setCode(page, w, 's = 0\nfor i in range(300000):\n    s += i\nprint(s)\n');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-out')).toHaveText('44999850000\n', { timeout: 60_000 });
  return Number((await w.locator('.code-load').innerText()).match(/(\d+) ms/)?.[1] ?? NaN);
}

function record(entry: Record<string, unknown>): void {
  console.log('code-measure', JSON.stringify(entry));
  if (process.env.CODE_MEASURE) appendFileSync(process.env.CODE_MEASURE, JSON.stringify(entry) + '\n');
}

test('Python runs in Pyodide, stops on an endless loop and explains errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(LESSON);
  const w = widget(page, 'A playground with the step-by-step view');
  await expect(w.locator('.cm-content')).toBeVisible();
  // The editor works while the interpreter loads; the load time lands in data-load-ms.
  await expect(w).toHaveAttribute('data-load-ms', /\d+/, { timeout: 120_000 });
  const loadMs = Number(await w.getAttribute('data-load-ms'));
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-out')).toHaveText('4.0\n', { timeout: 30_000 });
  record({ case: 'desktop', loadMs, ...(await memory(page, w)), loopMs: await busyMs(page, w) });

  // An endless loop: Stop ends it without terminating the worker.
  await setCode(page, w, 'n = 0\nwhile True:\n    n += 1\n');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.getByRole('button', { name: 'Stop' })).toBeEnabled();
  await page.waitForTimeout(500);
  await w.getByRole('button', { name: 'Stop' }).click();
  await expect(w.locator('.code-error')).toContainText('Stopped');
  await expect(w.locator('.code-explain')).toContainText('Stop button');

  // An error with its line and the explanation in the page language.
  await setCode(page, w, 'total = 1\nprint(totl)\n');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-error-h')).toContainText('line 2');
  await expect(w.locator('.code-explain')).toContainText('totl');
  await expect(w.locator('.cm-line.code-error-line')).toHaveCount(1);

  // The time limit stops a loop nobody stops by hand.
  await setCode(page, w, 'while True:\n    pass\n');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-error')).toContainText('TimeLimit', { timeout: 20_000 });
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-error')).toContainText('TimeLimit', { timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('a check reports what did not match, and a correct solution passes', async ({ page }) => {
  await page.goto(LESSON);
  const w = widget(page, 'Sum of digits');
  await expect(w.locator('.cm-content')).toBeVisible();
  await setCode(page, w, 'def digit_sum(n):\n    s = 0\n    while n > 9:\n        s += n % 10\n        n //= 10\n    return s\n');
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution has not passed the check yet.', { timeout: 120_000 });
  await expect(w.locator('.code-kv').filter({ hasText: 'Expected' })).toContainText('7');
  await setCode(page, w, 'def digit_sum(n):\n    return sum(int(c) for c in str(n))\n');
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.');
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);

  // Growth: the report draws the operation count with the reference curves.
  const g = widget(page, 'A pair with a given sum');
  await setCode(page, g, 'def has_pair(xs, target):\n    for i in range(len(xs)):\n        for j in range(i + 1, len(xs)):\n            if xs[i] + xs[j] == target:\n                return True\n    return False\n');
  await g.getByRole('button', { name: 'Check' }).click();
  await expect(g.locator('svg.code-growth')).toBeVisible({ timeout: 60_000 });
  await expect(g.locator('.code-test.fail')).toContainText('grows as n to the power');
});

test('input() asks in the page, JavaScript runs and the tracer steps through frames', async ({ page }) => {
  await page.goto(LESSON);
  const greet = widget(page, 'A greeting by name');
  await setCode(page, greet, 'name = input("Name: ")\nprint(f"Hello, {name}!")\n');
  await greet.getByRole('button', { name: 'Run' }).click();
  const field = greet.locator('input.code-input');
  await expect(field).toBeVisible({ timeout: 120_000 });
  await field.fill('Ada');
  await field.press('Enter');
  await expect(greet.locator('.code-out')).toHaveText('Name: Ada\nHello, Ada!\n');

  const w = widget(page, 'A playground with the step-by-step view');
  await w.locator('select.code-lang').selectOption('javascript');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-out')).toHaveText('4\n', { timeout: 30_000 });
  await w.getByRole('button', { name: 'Step by step' }).click();
  await expect(w.locator('.code-trace-cap')).toContainText('Step 1 of');
  await w.getByRole('button', { name: 'To the end' }).click();
  const cap = await w.locator('.code-trace-cap').innerText();
  expect(cap).toMatch(/Step (\d+) of \1/);
  // Somewhere in the middle the function's frame holds the list as an object with an arrow.
  await w.getByRole('button', { name: 'To the start' }).click();
  for (let i = 0; i < 40 && (await w.locator('.tr-frame').count()) < 2; i++) await w.getByRole('button', { name: 'Step forward' }).click();
  await expect(w.locator('.tr-frame')).toHaveCount(2);
  await expect(w.locator('.tr-frame.active .tr-ftitle')).toHaveText('mean');
  await expect(w.locator('.tr-arrow').first()).toBeAttached();
  await w.locator('select.code-lang').selectOption('typescript');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.code-out')).toHaveText('4\n', { timeout: 30_000 });
});

for (const width of [390, 320]) {
  test(`phone ${width} px: no sideways scrolling, the symbol bar works${width === 390 ? ', Pyodide load measured with a 4x slower processor' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const throttled: string[] = [];
    if (width === 390) {
      // The page and every worker it starts (Pyodide loads in the runner's worker) get a 4x slower processor.
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      cdp.on('Target.attachedToTarget', (e) => {
        throttled.push(e.targetInfo.type);
        const msg = (id: number, method: string, params: object = {}) => cdp.send('Target.sendMessageToTarget', { sessionId: e.sessionId, message: JSON.stringify({ id, method, params }) }).catch(() => undefined);
        void msg(1, 'Emulation.setCPUThrottlingRate', { rate: 4 }).then(() => msg(2, 'Runtime.runIfWaitingForDebugger'));
      });
      await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: false });
    }
    await page.goto(LESSON);
    const w = widget(page, 'A playground with the step-by-step view');
    await expect(w.locator('.cm-content')).toBeVisible();
    await expect(w).toHaveAttribute('data-load-ms', /\d+/, { timeout: 180_000 });
    if (width === 390) record({ case: 'phone-390-cpu4x', throttled, loadMs: Number(await w.getAttribute('data-load-ms')), ...(await memory(page, w)), loopMs: await busyMs(page, w) });
    await expect(w.locator('.code-symbols')).toBeVisible();
    await w.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+End');
    await w.locator('.code-sym', { hasText: '(' }).click();
    await expect(w.locator('.cm-content')).toContainText('(');
    await w.getByRole('button', { name: 'Run' }).click();
    await expect(w.locator('.code-error')).toContainText('SyntaxError', { timeout: 60_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
