// The top bar in a browser. On a wide window the brand, the six text links and
// the tools share one row; narrower, the links take a row of their own, and on a
// phone each word stands small under its icon. At every width, in both languages and both
// themes, nothing overlaps, nothing leaves the window and the page does not
// scroll sideways. My messages and Settings are named icons among the tools and
// keep the highlight of the open page; the «?» link opens the help page, which
// the footer links to as well. SHOTS=<dir> saves the bar at 390 and 1440 px.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SHOTS = process.env.SHOTS;
// The widths the owner checks, plus both sides of each breakpoint (680 and 1180 px).
const WIDTHS = [320, 360, 390, 414, 520, 641, 679, 680, 768, 900, 1000, 1024, 1179, 1180, 1280, 1440];
const ONE_ROW = 1180;
const NAV = ['/professions', '/courses', '/workshops', '/projects', '/sandbox', '/review'];
const NAMES = {
  ru: { messages: 'Мои сообщения', settings: 'Настройки' },
  en: { messages: 'My messages', settings: 'Settings' },
};

async function open(page: Page, hash: string, lang: 'ru' | 'en') {
  // The address decides the language: the page opens in its language section.
  await page.goto(`/${lang}${hash.replace(/^#/, '')}`);
  await page.locator('main.page h1').first().waitFor();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
}

async function bar(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const shown = (e: HTMLElement) => e.offsetParent !== null && getComputedStyle(e).display !== 'none';
    const boxes = [...document.querySelectorAll<HTMLElement>('.topbar .brand, .topbar .nav-link, .top-tools > *, .progress-tools > *')]
      .filter((e) => shown(e) && !e.classList.contains('progress-tools'))
      .map((e) => ({ name: (e.getAttribute('href') ?? e.className) + ':' + (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 20), r: e.getBoundingClientRect() }));
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].r;
        const b = boxes[j].r;
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlaps.push(`${boxes[i].name} × ${boxes[j].name}`);
      }
    const mid = (s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return (r.top + r.bottom) / 2; };
    const links = [...document.querySelectorAll<HTMLElement>('.topnav .nav-link')];
    return {
      scroll: document.documentElement.scrollWidth - vw,
      overlaps,
      outside: boxes.filter((b) => b.r.left < -1 || b.r.right > vw + 1).map((b) => b.name),
      nav: links.map((a) => a.getAttribute('href')),
      oneRow: Math.abs(mid('.topnav') - mid('.top-tools')) < 6 && Math.abs(mid('.brand') - mid('.top-tools')) < 6,
      labels: links.every((a) => a.querySelector('span')!.getBoundingClientRect().width > 4),
      navRows: new Set(links.map((a) => Math.round(a.getBoundingClientRect().top))).size,
    };
  });
}

test('the top bar fits at every width in both languages and themes', async ({ page }) => {
  test.setTimeout(180_000);
  for (const lang of ['ru', 'en'] as const)
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page, '#/courses', lang);
      for (const w of WIDTHS) {
        await page.setViewportSize({ width: w, height: 800 });
        const at = `${lang} ${scheme} ${w}`;
        const r = await bar(page);
        expect(r.nav, `${at}: links`).toEqual(NAV.map((p) => `/${lang}${p}`));
        expect(r.scroll, `${at}: side scroll`).toBeLessThanOrEqual(0);
        expect(r.overlaps, `${at}: overlap`).toEqual([]);
        expect(r.outside, `${at}: outside`).toEqual([]);
        expect(r.navRows, `${at}: links in one row`).toBe(1);
        expect(r.oneRow, `${at}: one row`).toBe(w >= ONE_ROW);
        // Every width shows the words: on a phone they stand under the icons (persona round of 31.12.2026).
        expect(r.labels, `${at}: labels`).toBe(true);
      }
    }
});

test('My messages and Settings are named icons among the tools', async ({ page }) => {
  for (const lang of ['ru', 'en'] as const) {
    await open(page, '#/courses', lang);
    await expect(page.locator('.topnav a[href$="/about"], .topnav a[href$="/settings"], .topnav a[href$="/messages"]')).toHaveCount(0);
    for (const [route, key] of [['/messages', 'messages'], ['/settings', 'settings']] as const) {
      const link = page.locator(`.top-tools a.icon-btn[href="/${lang}${route}"]`);
      await expect(link).toHaveAttribute('aria-label', NAMES[lang][key]);
      await expect(link).toHaveAttribute('title', NAMES[lang][key]);
      await expect(link).not.toHaveAttribute('aria-current', 'page');
      const [box, help] = [await link.boundingBox(), await page.locator('.help-btn').boundingBox()];
      expect(box!.width).toBe(36);
      expect(box!.height).toBe(36);
      expect(Math.abs(box!.y + box!.height / 2 - (help!.y + help!.height / 2))).toBeLessThan(2);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${route}$`));
      await expect(page.locator(`.top-tools a.tool-link[href="/${lang}${route}"]`)).toHaveAttribute('aria-current', 'page');
    }
  }
});

test('the unread mark stays on the messages icon', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page, '#/courses', 'ru');
  const dot = await page.evaluate(() => {
    const a = document.querySelector<HTMLElement>('.top-tools .feedback-menu')!;
    a.classList.add('has-unread');
    const s = getComputedStyle(a, '::after');
    const r = a.getBoundingClientRect();
    return { content: s.content, w: parseFloat(s.width), pos: s.position, right: parseFloat(s.right), top: parseFloat(s.top), box: r.width };
  });
  expect(dot.content).not.toBe('none');
  expect(dot.w).toBeGreaterThan(4);
  expect(dot.pos).toBe('absolute');
  expect(dot.right + dot.w).toBeLessThan(dot.box);
});

test('the «?» link opens the help page, and the footer links to it', async ({ page }) => {
  for (const lang of ['ru', 'en'] as const) {
    await open(page, '#/courses', lang);
    const help = page.locator('.top-tools a.help-btn');
    await expect(help).toHaveAttribute('aria-label', lang === 'ru' ? 'Справка' : 'Help');
    await expect(help).toHaveAttribute('title', lang === 'ru' ? 'Справка' : 'Help');
    await help.click();
    await expect(page).toHaveURL(/\/(?:ru|en)\/about$/);
    await expect(page.locator('main#main h1')).toHaveText(lang === 'ru' ? 'Справка' : 'Help');
    await expect(help).toHaveAttribute('aria-current', 'page');
  }
  await open(page, '#/courses', 'ru');
  await page.locator('footer .foot-links a[href$="/about"]').click();
  await expect(page).toHaveURL(/\/(?:ru|en)\/about$/);
});

test('the Workshops tab leads to the list of workshops and stays lit on a workshop', async ({ page }) => {
  for (const lang of ['ru', 'en'] as const) {
    await open(page, '#/courses', lang);
    const tab = page.locator(`.topnav a.nav-link[href="/${lang}/workshops"]`);
    await expect(tab).toHaveText(lang === 'ru' ? 'Воркшопы' : 'Workshops');
    await tab.click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/workshops$`));
    await expect(page.locator('main#main h1')).toHaveText(lang === 'ru' ? 'Воркшопы' : 'Workshops');
    await expect(tab).toHaveAttribute('aria-current', 'page');
    await page.locator(`main a.catalog-tile[href="/${lang}/workshop/kubernetes-in-90-minutes"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/workshop/kubernetes-in-90-minutes$`));
    await expect(tab).toHaveAttribute('aria-current', 'page');
    await expect(page.locator(`main nav.crumbs a[href="/${lang}/workshops"]`)).toHaveCount(1);
  }
});

test('screenshots of the top bar', async ({ page }) => {
  test.skip(!SHOTS, 'SHOTS is not set');
  mkdirSync(SHOTS!, { recursive: true });
  for (const lang of ['ru', 'en'] as const)
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const w of [390, 1440]) {
        await page.setViewportSize({ width: w, height: 800 });
        await open(page, '#/sandbox', lang);
        await page.waitForTimeout(150);
        await page.locator('div.top').screenshot({ path: join(SHOTS!, `header-${lang}-${w}-${scheme}.png`) });
      }
    }
});
