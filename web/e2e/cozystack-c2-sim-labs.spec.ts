import { expect, test, type Page } from '@playwright/test';
import { CAUSE_PLACE, MUST_BE_BACKGROUND, STORM, type Action } from '../src/blocks/cozystack/c2/sim/alert-storm-data';

// The simulator labs of course C2, module 7 (c2.alert-storm) and module 8
// (c2.capacity), walked in a real browser in both languages: open the lab from
// its lesson, solve it through the controls a learner uses, and see every goal
// tick. Until 29.12.2026 these labs were checked only in jsdom
// (tests/cozystack-c2-sim-dom.test.ts). The labs load nothing, so no in-tab
// platform is needed.

const LANGS = ['ru', 'en'] as const;
const L = {
  ru: { cause: 'Причина', where: 'Где причина', action: 'Действие', bg: 'Фон', journal: 'Журнал дежурства' },
  en: { cause: 'Cause', where: 'Where the cause lies', action: 'Action', bg: 'Background', journal: 'Shift log' },
};

async function openLab(page: Page, lang: string, lesson: string) {
  await page.goto(`/${lang}/lesson/cozystack-platform-operator.${lesson}`);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('dt.c2sim.') || k.startsWith('csim-part:')) localStorage.removeItem(k); });
  await page.reload();
  await page.locator('.ckl-card button.btn.primary').click();
  await page.locator('.ckl-overlay .csim-stage').waitFor();
}

const doneGoals = (page: Page) => page.evaluate(() => [...((globalThis as unknown as { __cozySim?: { done: Map<string, number> } }).__cozySim?.done.keys() ?? [])].sort());

/** The action a learner gives each alert: the first accepted one, and «escalate» for the first node alert that allows it. */
function plannedActions(): Record<string, Action> {
  const out: Record<string, Action> = {};
  let escalated = false;
  for (const a of STORM) {
    if (a.cause === 'node' && !escalated && a.accept.includes('escalate')) { out[a.id] = 'escalate'; escalated = true; } else out[a.id] = a.accept[0]!;
  }
  return out;
}

const GROUP = { node: 1, package: 2, namespace: 3 } as const;

for (const lang of LANGS) {
  test(`c2.alert-storm is solved in a browser (${lang})`, async ({ page }) => {
    const u = L[lang];
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await openLab(page, lang, 'lab-alert-storm');
    const stage = page.locator('.ckl-overlay .csim-stage');

    // Part 1: set the background aside.
    for (const key of MUST_BE_BACKGROUND) {
      const [rule, severity, state] = key.split('/');
      const row = stage.locator('tr').filter({ has: page.locator('td', { hasText: new RegExp(`^${rule}$`) }) }).filter({ has: page.locator('td', { hasText: new RegExp(`^${severity}$`) }) }).filter({ has: page.locator('td', { hasText: new RegExp(`^${state}$`) }) });
      // The button reads «Фон»; its accessible name says what it sets aside (A11Y.bgSet in alert-storm.ts).
      await row.getByRole('button', { name: new RegExp(`^${u.bg}: `) }).click();
    }
    await expect.poll(() => doneGoals(page)).toContain('bg');

    // Part 2: the node's alerts go to cause 1 through the bulk bar, the rest one by one.
    const rows = stage.locator('.csim-list .csim-row');
    await expect(rows).toHaveCount(STORM.length);
    // On a desktop screen every row keeps its selects on the line of its checkbox, however long its labels are.
    const misplaced = await rows.evaluateAll((els) => els.filter((r) => {
      const box = r.querySelector('input[type=checkbox]')!.getBoundingClientRect();
      return [...r.querySelectorAll('select')].some((s) => Math.abs(s.getBoundingClientRect().top - box.top) > 24);
    }).length);
    expect(misplaced).toBe(0);
    // Once a row is ticked, the sticky bulk bar stands over the bottom of the column. Playwright scrolls a row
    // only until it touches that edge, so the row is brought to the middle, as a learner scrolls it above the bar
    // (every row can be: see «the bulk bar leaves every row reachable» below).
    for (const [i, a] of STORM.entries()) if (a.cause === 'node') {
      await rows.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await rows.nth(i).locator('input[type=checkbox]').check();
    }
    const bulk = stage.locator('.csim-bulk');
    await expect(bulk).toBeVisible();
    await bulk.getByRole('combobox').first().selectOption(String(GROUP.node));
    await bulk.locator('button.primary').click();
    for (const [i, a] of STORM.entries()) if (a.cause !== 'node') await rows.nth(i).getByRole('combobox', { name: u.cause, exact: true }).selectOption(String(GROUP[a.cause]));
    await expect.poll(() => doneGoals(page)).toContain('groups');
    for (const [cause, g] of Object.entries(GROUP)) await stage.getByRole('combobox', { name: `${u.where} ${g}`, exact: true }).selectOption(CAUSE_PLACE[cause as keyof typeof CAUSE_PLACE]);
    await expect.poll(() => doneGoals(page)).toContain('where');

    // Part 3: an action for every alert.
    const plan = plannedActions();
    for (const [i, a] of STORM.entries()) await rows.nth(i).getByRole('combobox', { name: u.action, exact: true }).selectOption(plan[a.id]!);
    await expect.poll(() => doneGoals(page)).toContain('actions');

    // Part 4: the shift log entry.
    await stage.getByRole('textbox', { name: u.journal }).fill(lang === 'ru'
      ? 'В 03:09 UTC узел srv3 (10.0.0.13) потерял связь OVN, и я эскалировал это администратору серверов. HelmRelease keycloak в cozy-keycloak не готов по своей ошибке, чиню его сам, остальные HelmRelease ждут его. Пространство имён tenant-vellum-pilot-dev клиента pilot держит финализатор, и я выясняю, почему контроллер его не снимает.'
      : 'At 03:09 UTC the node srv3 (10.0.0.13) lost its OVN connection, and I escalated it to the server administrator. The HelmRelease keycloak in cozy-keycloak is not ready by its own error, and I fix it myself while the other HelmReleases wait for it. The namespace tenant-vellum-pilot-dev of the customer pilot is held by a finalizer, and I am finding out why its controller does not remove it.');
    await expect.poll(() => doneGoals(page)).toEqual(['actions', 'bg', 'groups', 'journal', 'where']);
    // An accepted entry opens the sample entry for comparison.
    await expect(stage.locator('details.csim-sample')).toHaveCount(1);
    // The shift clock moves the stream on: the handled causes put their alerts out (СХЕ-2/3).
    for (let i = 0; i < 3; i++) await stage.locator('[data-k="wait"]').click();
    await expect(stage.locator('.csim-shift')).toContainText('03:35');
    await expect.poll(() => rows.evaluateAll((els) => els.filter((r) => r.getAttribute('data-st') === 'resolved').length)).toBe(STORM.length);
    await page.screenshot({ path: `test-results/c2-alert-storm-${lang}.png` });

    // The work survives a reload of the page.
    await page.reload();
    await page.locator('.ckl-card button.btn.primary').click();
    await page.locator('.ckl-overlay .csim-stage').waitFor();
    await expect.poll(() => doneGoals(page)).toEqual(['actions', 'bg', 'groups', 'journal', 'where']);
    expect(errors).toEqual([]);
  });

  test(`c2.capacity is solved in a browser by reducing the customer's quota (${lang})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await openLab(page, lang, 'lab-capacity');
    const stage = page.locator('.ckl-overlay .csim-stage');
    const field = async (label: RegExp, value: string) => {
      const box = stage.getByRole('textbox', { name: label });
      await box.fill(value);
      await box.press('Tab');
    };
    await expect(stage.locator('.csim-node')).toHaveCount(6);

    // Part 1: the numbers.
    await field(/^(CPU request of the customer’s quota, CPUs|Запрос процессора по квоте клиента, процессоров)$/, '4');
    await field(/^(Memory free by requests now, GiB|Свободно памяти по запросам сейчас, ГиБ)$/, '190');
    await field(/^(Memory free with one node freed, GiB|Свободно памяти при освобождённом узле, ГиБ)$/, '70');
    await stage.getByRole('group', { name: /^(There is room by CPU|Хватает места по процессору)$/ }).getByRole('radio', { name: lang === 'ru' ? 'да' : 'yes' }).check();
    await stage.getByRole('group', { name: /^(There is room by memory with a node to spare|Хватает места по памяти с запасом на узел)$/ }).getByRole('radio', { name: lang === 'ru' ? 'нет' : 'no' }).check();
    await expect.poll(() => doneGoals(page)).toEqual(['cpu', 'free', 'verdict']);

    // Part 2: a quota with room for a migration.
    await field(/^(CPUs \(limit\)|Процессоры \(лимит\))$/, '44');
    await field(/^(Memory, GiB|Память, ГиБ)$/, '176');
    await expect.poll(() => doneGoals(page)).toContain('headroom');

    // A number typed in a field survives a click on the next field (СХЕ-7/2).
    const quotaMem = stage.getByRole('textbox', { name: /^(Memory, GiB|Память, ГиБ)$/ });
    await quotaMem.fill('180');
    await stage.getByRole('textbox', { name: /^(CPUs \(limit\)|Процессоры \(лимит\))$/ }).click();
    await expect(quotaMem).toHaveValue('180');
    await field(/^(Memory, GiB|Память, ГиБ)$/, '176');

    // Freeing a node shows where its pods go; with the customer's machines on the nodes some find no room (СХЕ-2/4).
    await stage.getByRole('combobox', { name: /^(Free a node|Освободить узел)$/ }).selectOption('srv2');
    await expect(stage.locator('.csim-node[data-drained]')).toHaveCount(1);
    await stage.getByRole('checkbox', { name: lang === 'ru' ? 'Машины «Альтаира» на узлах' : 'Altair’s machines on the nodes' }).check();
    await expect(stage.locator('.csim-planline .csim-bad')).toContainText('altair-');
    await page.screenshot({ path: `test-results/c2-capacity-short-${lang}.png` });

    // Part 3: reduce the customer's quota; it starts from the quota of part 2.
    await stage.locator('input[name=csim-decision][value=smaller]').check();
    const cpu = stage.getByRole('textbox', { name: /^(new CPU limit|новый лимит процессора)$/ });
    const mem = stage.getByRole('textbox', { name: /^(new memory quota, GiB|новая квота памяти, ГиБ)$/ });
    await expect(cpu).toHaveValue('44');
    await expect(mem).toHaveValue('176');
    // Too large a quota does not fit with a node freed, and the goal says why.
    await expect.poll(() => doneGoals(page)).not.toContain('decision');
    await field(/^(new CPU limit|новый лимит процессора)$/, '16');
    await field(/^(new memory quota, GiB|новая квота памяти, ГиБ)$/, '64');
    await expect(stage.locator('.csim-effect')).toContainText(lang === 'ru' ? 'работают 3 из 10' : 'runs 3 of the 10');
    await expect(stage.locator('.csim-quota')).toContainText('64');
    await expect.poll(() => doneGoals(page)).toEqual(['cpu', 'decision', 'free', 'headroom', 'verdict']);
    await page.screenshot({ path: `test-results/c2-capacity-${lang}.png` });
    expect(errors).toEqual([]);
  });
}

test('c2.capacity fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLab(page, 'en', 'lab-capacity');
  const overflow = await page.locator('.ckl-overlay .csim-stage').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

// The bulk bar is sticky at the bottom of the column (sim.css .csim-bulk). It must never hide a row for
// good: at the end of the list it stands in its own place below the last row, and every row can be scrolled
// to a position where a click on its checkbox reaches the checkbox, on a desktop and on a phone.
for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test(`c2.alert-storm: the bulk bar leaves every row reachable (${vp.width} px)`, async ({ page }) => {
    await page.setViewportSize(vp);
    await openLab(page, 'ru', 'lab-alert-storm');
    const stage = page.locator('.ckl-overlay .csim-stage');
    for (const key of MUST_BE_BACKGROUND) await stage.locator(`[data-k="bg-${key}"]`).click();
    await stage.locator('.csim-list .csim-row').first().locator('input[type=checkbox]').check();
    await expect(stage.locator('.csim-bulk')).toBeVisible();
    const blocked = await page.evaluate(() => {
      const bar = document.querySelector<HTMLElement>('.ckl-overlay .csim-bulk:not([hidden])')!;
      const rows = [...document.querySelectorAll<HTMLElement>('.ckl-overlay .csim-stage .csim-list .csim-row')];
      const out: string[] = [];
      for (const [i, r] of rows.entries()) {
        r.scrollIntoView({ block: 'start' });
        const cb = r.querySelector('input[type=checkbox]')!.getBoundingClientRect();
        const hit = document.elementFromPoint(cb.left + cb.width / 2, cb.top + cb.height / 2);
        if (!hit || !r.contains(hit) || bar.contains(hit)) out.push(`row ${i}`);
      }
      rows.at(-1)!.scrollIntoView({ block: 'end' });
      for (let p = bar.parentElement; p; p = p.parentElement) p.scrollTop = p.scrollHeight;
      if (rows.at(-1)!.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 1) out.push('last row under the bar at the end');
      return out;
    });
    expect(blocked).toEqual([]);
  });
}

for (const lang of LANGS) {
  test(`the module 7 dashboards lesson shows its Grafana screenshots (${lang})`, async ({ page }) => {
    await page.goto(`/${lang}/lesson/cozystack-platform-operator.platform-dashboards`);
    const imgs = page.locator('figure.md-image img');
    await expect(imgs).toHaveCount(3);
    for (const img of await imgs.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1600);
    }
    await expect(page.locator('figure.md-image figcaption').first()).toContainText('Cozystack 1.8.0');
    await imgs.nth(1).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/c2-dashboards-lesson-${lang}.png` });
  });
}

// Review round of 30.12.2026 (reviews/C2/round-2026-12-29/v07-diagrams-recheck.ru.md, Н-1): a right
// sorting, the roots first, must not bring the consequences back. Before the fix thirteen rows read
// «пришло снова» five model minutes later, with a red event «их причина не устранена».
test('c2.alert-storm: a right sorting brings no closed alert back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openLab(page, 'ru', 'lab-alert-storm');
  const stage = page.locator('.ckl-overlay .csim-stage');
  await page.locator('.cl-part-tab').nth(2).click();
  const plan = plannedActions();
  for (const a of STORM) await stage.locator(`[data-k="grp-${a.id}"]`).selectOption(String(GROUP[a.cause]));
  for (const a of STORM) await stage.locator(`[data-k="act-${a.id}"]`).selectOption(plan[a.id]!);
  const rows = stage.locator('.csim-list .csim-row');
  for (const minute of ['03:25', '03:30']) {
    await stage.locator('[data-k="wait"]').click();
    await expect(stage.locator('.csim-shift')).toContainText(minute);
    expect(await rows.evaluateAll((els) => els.filter((r) => r.getAttribute('data-st') === 'reopened').length)).toBe(0);
    await expect(stage.locator('.csim-events li.csim-bad')).toHaveCount(0);
  }
});

// Persona walk of 31.12.2026 (reviews/C2/round-2026-12-29/p33-aushra.ru.md). On a 390 px phone the background
// table «До шторма» showed only the count and the rule: the severity, the state and the «Фон» button were past the
// right edge, in a block scrolled sideways blind. Each line is two rows of a grid now, and everything fits.
for (const lang of LANGS) {
  test(`c2.alert-storm: the background table fits a phone, «${L[lang].bg}» buttons included (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLab(page, lang, 'lab-alert-storm');
    const stage = page.locator('.ckl-overlay .csim-stage');
    expect(await stage.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    const out = await stage.evaluate((el) => {
      const right = el.getBoundingClientRect().right;
      const bad: string[] = [];
      const rows = [...el.querySelectorAll<HTMLElement>('tr')].filter((tr) => tr.querySelector('td.csim-num'));
      if (rows.length < 20) bad.push(`only ${rows.length} background lines`);
      for (const tr of rows) {
        for (const td of tr.querySelectorAll<HTMLElement>('td')) {
          const r = td.getBoundingClientRect();
          if (r.width < 1 || r.right > right + 1 || r.right > window.innerWidth) bad.push(`${tr.textContent?.trim().slice(0, 40)} → ${td.textContent?.trim()}`);
        }
        // A button on the screen is what a tap at its centre reaches, not a box that clips it.
        const btn = tr.querySelector<HTMLElement>('button')!;
        const r = btn.getBoundingClientRect();
        if (r.top > 0 && r.bottom < window.innerHeight && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== btn) bad.push(`${tr.textContent?.trim().slice(0, 40)} → button hidden`);
      }
      return bad;
    });
    expect(out).toEqual([]);
    // Every «Фон» button can be pressed where it stands.
    for (const key of MUST_BE_BACKGROUND) await stage.locator(`[data-k="bg-${key}"]`).click({ trial: true });
  });
}

// The same walk: after each «Фон» and each choice of a cause the phone page jumped back to the goals list, and the
// learner scrolled down through the nodes table to find the row again. The control pressed stays where it was.
test('c2.alert-storm: the phone page stays at the row after «Фон» and after a cause is chosen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLab(page, 'ru', 'lab-alert-storm');
  const stage = page.locator('.ckl-overlay .csim-stage');
  const keep = async (sel: string, act: () => Promise<void>) => {
    const el = stage.locator(sel);
    await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(300);
    const before = await el.evaluate((e) => e.getBoundingClientRect().top);
    await act();
    // The goals panel updates on its next round of facts: wait for it before measuring.
    await page.waitForTimeout(2500);
    const after = await stage.locator(sel).evaluate((e) => e.getBoundingClientRect().top);
    expect(Math.abs(after - before), `${sel}: ${before} → ${after}`).toBeLessThan(40);
  };
  // The first line, not the last one: the list folds once every background line is set aside.
  const [first] = MUST_BE_BACKGROUND;
  await keep(`[data-k="bg-${first}"]`, () => stage.locator(`[data-k="bg-${first}"]`).click());
  const a = STORM[13]!;
  await keep(`[data-k="grp-${a.id}"]`, async () => { await stage.locator(`[data-k="grp-${a.id}"]`).selectOption('1'); });
  await keep(`[data-k="act-${a.id}"]`, async () => { await stage.locator(`[data-k="act-${a.id}"]`).selectOption('consequence'); });
});

// The same walk, part 4: the entry the learner writes on a shift, a numbered list with the node's facts in one
// sentence and the hand-over in the next, was rejected for not saying both «in one sentence».
for (const lang of LANGS) {
  test(`c2.alert-storm: a shift log entry is judged by its content, not its sentences (${lang})`, async ({ page }) => {
    await openLab(page, lang, 'lab-alert-storm');
    const stage = page.locator('.ckl-overlay .csim-stage');
    await page.locator('.cl-part-tab').nth(3).click();
    // «Fix it myself» on the node is refused, and the message says whose work the node is.
    await stage.getByRole('textbox', { name: L[lang].journal }).fill(lang === 'ru'
      ? 'В 03:09 узел srv3 (10.0.0.13) потерял связь с кластером OVN, и я перезапустил его сам. HelmRelease keycloak в cozy-keycloak не готов, это передано администратору платформы. Удаление клиента pilot держит tenant-vellum-pilot-dev, где остался объект с финализатором.'
      : 'At 03:09 the node srv3 (10.0.0.13) lost its connection to the OVN cluster, and I restarted it myself. The HelmRelease keycloak in cozy-keycloak is not ready, and this was handed to the platform administrator. The offboarding of pilot is held by tenant-vellum-pilot-dev, where an object with a finalizer is left.');
    await expect(page.locator('.ckl-overlay')).toContainText(lang === 'ru' ? 'узел и его сеть чинит он' : 'the node and its network are his to repair');
    expect(await doneGoals(page)).not.toContain('journal');
    await stage.getByRole('textbox', { name: L[lang].journal }).fill(lang === 'ru'
      ? '1. Сеть: узел srv3 (10.0.0.13), с 03:09 горят OVNMemberNotConnected и NodeNetworkInterfaceFlapping, участник кластера OVN на нём не на связи с остальными. Передала администратору платформы.\n2. HelmRelease keycloak в cozy-keycloak не готов по собственной ошибке, чиню сама, остальные пакеты ждут его.\n3. Удаление клиента pilot держит tenant-vellum-pilot-dev, где остался объект с финализатором, и я выясняю, почему контроллер его не снимает.'
      : '1. Network: the node srv3 (10.0.0.13) has fired OVNMemberNotConnected and NodeNetworkInterfaceFlapping since 03:09, its OVN cluster member lost the connection to the others. Handed over to the platform administrator.\n2. The HelmRelease keycloak in cozy-keycloak is not ready by its own error, I fix it myself and the other packages wait for it.\n3. The offboarding of pilot is held by tenant-vellum-pilot-dev, where an object with a finalizer is left, and I am finding out why its controller does not remove it.');
    await expect.poll(() => doneGoals(page)).toContain('journal');
  });
}

// The table of twelve frequent tickets (lesson 61) showed two and a half of its five columns on a phone. It is
// shown as one card per ticket there, each cell with its column's name.
for (const lang of LANGS) {
  test(`the twelve frequent tickets show every column on a phone (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${lang}/lesson/cozystack-platform-operator.ten-tickets`);
    const table = page.locator('.md-table-scroll').first();
    await table.scrollIntoViewIfNeeded();
    await expect(table).toHaveClass(/cards/);
    const bad = await table.evaluate((el) => [...el.querySelectorAll<HTMLElement>('tbody td')].filter((td) => { const r = td.getBoundingClientRect(); return r.width < 1 || r.left < 0 || r.right > window.innerWidth; }).length);
    expect(bad).toBe(0);
    expect(await table.locator('tbody tr').count()).toBe(12);
    expect(await table.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

// Accessibility recheck of 30.12.2026 (v10, Н-1): the lines of a «find the line» question scroll sideways
// in a block the keyboard reaches, so the end of a long line can be read without a mouse.
for (const lang of LANGS) {
  test(`a «find the line» question scrolls its long lines from the keyboard at 390 px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${lang}/lesson/cozystack-platform-operator.m6-final`);
    const wrap = page.locator('.q-code-scroll').first();
    await wrap.scrollIntoViewIfNeeded();
    expect(await wrap.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(20);
    await expect(wrap).toHaveAttribute('tabindex', '0');
    await expect(wrap).toHaveAttribute('role', 'region');
    await expect(wrap).toHaveAttribute('aria-label', lang === 'ru' ? 'Код: прокрутка по горизонтали' : 'Code: scroll horizontally');
    // The list of lines keeps its name, and a highlighted line spans the whole scrolled width.
    await expect(wrap.locator('ol.q-code')).toHaveAttribute('aria-label', /.+/);
    await wrap.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => wrap.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

// Persona walk p32 Нино (reviews/C2/round-2026-12-29/p32-nino.ru.md): on a 390 px phone the toobig refusal of lesson 17
// and of the module 3 quiz ran past the screen edge in one line, and the remainder it names (5) was out of sight.
// The refusal now wraps inside the screen.
for (const lesson of ['refusals', 'm3-final']) {
  for (const lang of LANGS) {
    test(`the toobig refusal wraps on a phone, its remainder in sight (${lesson}, ${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${lang}/lesson/cozystack-platform-operator.${lesson}`);
      const pre = page.locator('pre', { hasText: 'exceeds the remaining "cpu" quota of 5' }).first();
      await pre.scrollIntoViewIfNeeded();
      expect(await pre.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      const box = await pre.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
      // The words with the remainder and the parent's quota lie inside the screen.
      const inside = await pre.evaluate((el) => ['quota of 5', 'it allows 8'].every((s) => {
        const node = [...el.querySelectorAll('*'), el].flatMap((e) => [...e.childNodes]).find((n) => n.nodeType === 3 && n.textContent!.includes(s))!;
        const r = document.createRange();
        const at = node.textContent!.indexOf(s);
        r.setStart(node, at); r.setEnd(node, at + s.length);
        return [...r.getClientRects()].every((b) => b.left >= 0 && b.right <= window.innerWidth);
      }));
      expect(inside).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    });
  }
}
