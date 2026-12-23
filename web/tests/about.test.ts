// @vitest-environment jsdom
// The «Справка» page (#/about): the route round-trips (with #/about/<part>,
// #/about/<part>/<section> and the #/help alias), the one page carries every
// part and section in both languages under a table of contents, every
// in-course link points to a route that exists, the diagram of «How it is
// built» opens a card for each element, the «?» link of the top bar leads here,
// and the Russian text passes the heuristic style linter of STYLE-RU.md.

import { beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { href, localHref, parseRoute } from '../src/core/router';
import { MemoryBackend, store } from '../src/core/store';
import { ABOUT_PAGES, aboutHref, aboutPage, FAQ, tiersDiagram } from '../src/app/about';
import { REPO } from '../src/app/about-content';
import { helpLink } from '../src/app/help';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';

const text = (el: Element) => (el.textContent ?? '').replace(/ /g, ' ');

beforeAll(async () => {
  await store.init(new MemoryBackend());
});

describe('about route', () => {
  it('parses and round-trips', () => {
    expect(parseRoute(localHref('#/about'))).toEqual({ name: 'about' });
    expect(parseRoute(localHref('#/about/deploy'))).toEqual({ name: 'about', page: 'deploy' });
    expect(href({ name: 'about' })).toBe(localHref('#/about'));
    expect(href({ name: 'about', page: 'how' })).toBe(localHref('#/about/how'));
    expect(aboutHref()).toBe(localHref('#/about'));
    expect(aboutHref('contribute')).toBe(localHref('#/about/contribute'));
    expect(aboutHref('use', 'progress')).toBe(localHref('#/about/use/progress'));
    expect(parseRoute(localHref('#/about/use/progress'))).toEqual({ name: 'about', page: 'use', section: 'progress' });
    expect(href({ name: 'about', page: 'use', section: 'progress' })).toBe(localHref('#/about/use/progress'));
    expect(parseRoute(localHref('#/help'))).toEqual({ name: 'about' });
    expect(parseRoute(localHref('#/help/deploy'))).toEqual({ name: 'about', page: 'deploy' });
    expect(parseRoute(localHref('#/about/a/b/c')).name).toBe('notfound');
  });
});

describe('the help page', () => {
  for (const lang of ['ru', 'en'] as const) {
    it(`holds every part and section on one page in ${lang}`, () => {
      setLang(lang);
      for (const id of [undefined, ...ABOUT_PAGES.map((pg) => pg.id)]) {
        const { el } = aboutPage(id);
        document.body.replaceChildren(el);
        expect(el.querySelectorAll('h1')).toHaveLength(1);
        expect(el.querySelector('h1')!.textContent).toBe(lang === 'ru' ? 'Справка' : 'Help');
        expect(text(el)).not.toContain('EN-PENDING');
        expect(el.querySelectorAll('.ab-part')).toHaveLength(ABOUT_PAGES.length);
        for (const pg of ABOUT_PAGES) {
          expect(el.querySelector(`#ab-${pg.id} > h2`)!.textContent).toBe(pg.title[lang]);
          expect(el.querySelector(`.ab-toc a[href="${aboutHref(pg.id)}"]`)!.textContent).toBe(pg.title[lang]);
          for (const s of pg.sections) {
            expect(el.querySelector(`#ab-${pg.id}-${s.id} > h3`)!.textContent).toBe(s.title[lang]);
            expect(el.querySelector(`.ab-toc a[href="${aboutHref(pg.id, s.id)}"]`)).toBeTruthy();
          }
        }
        expect(el.querySelectorAll('.ab-faq a')).toHaveLength(FAQ.length);
        // No passage is told twice on the page.
        const paragraphs = [...el.querySelectorAll('.ab-sec p')].map((p) => text(p).trim()).filter((p) => p.length > 80);
        expect(new Set(paragraphs).size).toBe(paragraphs.length);
        // Every in-course link leads to a route that exists.
        for (const a of el.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
          const r = parseRoute(a.getAttribute('href')!);
          expect(r.name, a.getAttribute('href')!).not.toBe('notfound');
          if (r.name === 'about' && r.page) {
            const pg = ABOUT_PAGES.find((x) => x.id === r.page);
            expect(pg, a.getAttribute('href')!).toBeTruthy();
            if (r.section) expect(pg!.sections.map((x) => x.id), a.getAttribute('href')!).toContain(r.section);
          }
        }
        for (const a of el.querySelectorAll<HTMLAnchorElement>('a[href^="http"]')) expect(a.href).toMatch(/^https:\/\/(github\.com\/(tym83|damn-academy)\/|sankofa\.black\/|dormer\.sankofa\.black\/|sncfoundation\.github\.io\/|tym83\.github\.io\/paleocomputing\/)/);
        // Cyrillic stays on the Russian side.
        if (lang === 'en') expect(text(el).replace(/«[^»]*»|“[^”]*”|`[^`]*`/g, '')).not.toMatch(/[а-яё]{4,}/i);
      }
    });
  }

  it('says what was asked for', () => {
    setLang('ru');
    const all = text(aboutPage(undefined).el);
    for (const w of ['Apache-2.0', 'damn-academy/devops-trainer', 'Новичок', 'Лестница документации', 'Мои сообщения', 'Перенести на другое устройство', 'dt.facts/v1', 'v86', 'kube-lite', 'api.cloud.lab', 'git.lab', 'kuberoot', 'RV64', 'экспериментальный', 'Cross-Origin-Embedder-Policy', 'ADMIN_TOKEN', 'ALLOWED_ORIGINS', 'npm ci', 'STYLE-RU.md', 'lint:explainers', 'lint-ru-style', '--signoff', 'kind: Deployment'])
      expect(all).toContain(w);
    expect(REPO).toBe('https://github.com/damn-academy/devops-trainer');
  });

  it('shows an empty state for an unknown page', () => {
    setLang('ru');
    const { el } = aboutPage('nope');
    expect(el.querySelector('h1')).toBeNull();
    expect(el.querySelector<HTMLAnchorElement>('a[href$="/about"]')).toBeTruthy();
  });

  it('puts the diagram on «How it is built» and opens a card for every element', () => {
    setLang('ru');
    const { el } = aboutPage('how');
    document.body.replaceChildren(el);
    const dg = el.querySelector('.ab-diagram')!;
    expect(dg).toBeTruthy();
    expect(el.querySelectorAll('.ab-diagram')).toHaveLength(1);
    const nodes = [...dg.querySelectorAll<HTMLButtonElement>('button.ab-node')];
    expect(nodes.length).toBeGreaterThanOrEqual(15);
    for (const b of nodes) {
      b.click();
      expect(b.getAttribute('aria-pressed')).toBe('true');
      expect(dg.querySelectorAll('button.ab-node[aria-pressed="true"]')).toHaveLength(1);
      const card = dg.querySelector('.ab-card')!;
      expect(card.querySelector('h3')!.textContent).toBe(b.textContent);
      expect(text(card.querySelector('p')!).length).toBeGreaterThan(60);
    }
    expect(dg.querySelector('[data-node="rv64"]')!.classList.contains('ab-exp')).toBe(true);
    for (const l of dg.querySelectorAll('.ab-link')) expect(text(l).trim().length).toBeGreaterThan(5);
  });

  it('builds the diagram in English too', () => {
    setLang('en');
    expect(text(tiersDiagram())).toContain('The browser tab');
  });
});

describe('links to the page', () => {
  it('the «?» link of the top bar leads to the help and is marked on it', () => {
    setLang('ru');
    const off = helpLink({ name: 'courses' });
    expect(off.getAttribute('href')).toBe(localHref('#/about'));
    expect(off.textContent).toBe('?');
    expect(off.getAttribute('aria-label')).toBe('Справка');
    expect(off.getAttribute('title')).toBe('Справка');
    expect(off.getAttribute('aria-current')).toBeNull();
    expect(helpLink({ name: 'about', page: 'deploy' }).getAttribute('aria-current')).toBe('page');
    setLang('en');
    expect(helpLink({ name: 'courses' }).getAttribute('aria-label')).toBe('Help');
    setLang('ru');
  });

  it('carries what the quick help panel used to answer', () => {
    setLang('ru');
    const ru = text(aboutPage(undefined).el);
    for (const w of ['без логина и пароля', 'приватном окне', 'Перенести на другое устройство', 'Выгрузить прогресс', 'пока не планируется', 'Определить уровень', 'Мои сообщения', 'Спросить нейросеть', 'ничего нейросетям не отправляет', 'открывает карточку с его объяснением'])
      expect(ru).toContain(w);
    setLang('en');
    const en = text(aboutPage(undefined).el);
    expect(en).toContain('without a login and password');
    expect(en).toContain('sends nothing to any AI');
    setLang('ru');
  });
});

describe('Russian style', () => {
  it('only flags the reviewed sentences and heading in the heuristic style scan', () => {
    const strings: string[] = [];
    for (const pg of ABOUT_PAGES) {
      strings.push(pg.nav.ru, pg.title.ru, pg.lede.ru);
      for (const s of pg.sections) strings.push(s.title.ru, ...s.body.ru.split('\n\n').filter((x) => !x.startsWith('```')));
    }
    const findings = strings.flatMap((s) => (lintRuStyle(s) as { sentence: string; rules: string[] }[]).map((f) => `${f.rules.join(',')}: ${f.sentence}`));
    // These complete sentences and a heading in the approved copy trigger the
    // short-sentence heuristics; keep all other findings actionable.
    expect(findings).toEqual([
      'dash: damn.academy — открытая бесплатная платформа с профессиями и курсами.',
      'colon: Общее у них одно: каждое понятие нужно не только прочитать, но и попробовать.',
      'colon: Деловые курсы: уроки в Markdown и симуляторы отделов',
    ]);
  });
});
