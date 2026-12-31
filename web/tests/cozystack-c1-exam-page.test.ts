// @vitest-environment jsdom
// The pages a manager reads on a phone before choosing course C1
// «Cozystack для команд приложений» (persona report reviews/C1/15-olga):
// the exam page says how its in-tab platform is used, keeps the platform box
// from spilling over the text on a narrow screen, and states its rules the
// way the exam runs them.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import { C1_EXAM } from '../src/blocks/cozystack/c1/exam';
import { localHref } from '../src/core/router';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= function () {};
});

const startTraining = async () => {
  const { examPage } = await import('../src/app/exam-page');
  const page = examPage(C1_EXAM.id);
  document.body.append(page.el);
  [...page.el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Training|Тренировка/.test(b.textContent ?? ''))!.click();
  return page;
};

describe('the C1 exam page', () => {
  for (const lang of ['ru', 'en'] as const)
    it(`explains the in-tab platform, not machines to start (${lang})`, async () => {
      setLang(lang);
      const page = await startTraining();
      const how = page.el.querySelector('.rl-how')!.textContent!.replace(/\u00a0/g, ' ');
      expect(how).toContain(C1_EXAM.inTab!.how![0][lang].slice(0, 40));
      expect(how).not.toMatch(/Запустите машины|Start the machines/);
      page.dispose?.();
      page.el.remove();
    });

  it('lets the exam platform grow with its content on a narrow screen', () => {
    const css = readFileSync(resolve(__dirname, '../src/engine/cozystack-kw/stage.css'), 'utf8');
    const narrow = css.slice(css.indexOf('.ckl-exam { min-height'));
    const block = /@media \(max-width: 1100px\) \{([^}]*\}[^}]*\}[^}]*\})/.exec(narrow)![1];
    expect(block).toMatch(/\.ckl-exam \{ height: auto;/);
    expect(block).toMatch(/\.ckl-exam \.ckl-work \{[^}]*height: 70svh/);
  });
});

describe('the C1 exam rules', () => {
  it('promise the explain questions where the exam asks them and use one term for the required tasks', async () => {
    const { pickExplain } = await import('../src/engine/quiz/exam');
    expect(pickExplain(C1_EXAM, 'any')).toHaveLength(2);
    expect(C1_EXAM.intro.ru).toContain('Когда вы сдадите практику, экзамен задаст ещё два вопроса «объясните»');
    expect(C1_EXAM.intro.ru).not.toMatch(/обязательн/);
    expect(C1_EXAM.intro.en).not.toMatch(/required/);
    setLang('ru');
    const { examPage } = await import('../src/app/exam-page');
    const intro = examPage(C1_EXAM.id);
    const text = intro.el.textContent!.replace(/ /g, ' ');
    expect(text).toContain('и закроете курс');
    expect(text).not.toContain('блок');
    expect(text).toContain('все критические задачи. 3 критические задачи.');
    const page = await startTraining();
    expect(page.el.querySelector('.ex2-explain-next')?.textContent?.replace(/ /g, ' ')).toContain('экзамен задаст ещё 2 вопроса «объясните»');
    expect(page.el.textContent).not.toMatch(/критическое: без него/);
    page.dispose?.();
    page.el.remove();
  });
});

describe('the C1 course page', () => {
  for (const lang of ['ru', 'en'] as const)
    it(`opens with a paragraph for a manager and the length of the whole course (${lang})`, async () => {
      setLang(lang);
      const { coursePage, courseTotal } = await import('../src/app/course-page');
      const { productById } = await import('../src/core/products');
      const { C1_ALL_MODULES } = await import('../src/blocks/cozystack/c1');
      const page = coursePage('cozystack-app-teams').el;
      const lede = page.querySelector('.lede')!.textContent!;
      expect(lede).toBe(productById('cozystack-app-teams')!.subtitle![lang]);
      expect(lede.split('. ').slice(0, 2).join('. ')).not.toMatch(/tenantsecrets|LimitRange|HelmRelease/);
      const total = courseTotal(C1_ALL_MODULES)!;
      expect(total.exams).toBe(120);
      expect(total.lessons).toBeGreaterThan(20 * 60);
      const line = page.querySelector('.course-total')!.textContent!.replace(/ /g, ' ');
      expect(line).toContain(String(Math.round((total.lessons + total.exams) / 60)));
      expect(line).toMatch(lang === 'ru' ? /^Весь курс займёт около \d+ час/ : /^The whole course takes about \d+ hours/);
      const exam = page.querySelector('.course-exam')!.textContent!;
      expect(exam).toMatch(lang === 'ru' ? /Экзамен всего курса/ : /The exam of the whole course/);
      expect(exam).not.toMatch(/модуля|module exam/);
    });
});

describe('the C1 closing lesson', () => {
  it('says how the team’s data is protected and leads to the exam with a button', async () => {
    const { courseFinal } = await import('../src/blocks/cozystack/c1/final');
    const data = courseFinal.sections.find((s) => s.id === 'data');
    expect(data?.kind).toBe('callout');
    const body = (data as { body: { ru: string; en: string } }).body;
    for (const fact of ['`tenantsecrets`', 'Credentials API', '`cozy-backups`', 'TLS', '`tenant-root`', 'Keycloak']) {
      expect(body.ru).toContain(fact);
      expect(body.en).toContain(fact);
    }
    const exam = courseFinal.sections.find((s) => s.id === 'exam') as { action?: { href: string } };
    expect(exam.action?.href).toBe(`#/exam/${C1_EXAM.id}`);
    setLang('ru');
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} };
    const { renderSection } = await import('../src/app/sections');
    const { el } = renderSection(exam as never, { lesson: courseFinal, level: 'experienced', index: 0, count: 1, done() {} });
    const button = el.querySelector<HTMLAnchorElement>('.callout-action a.btn.primary')!;
    expect(button.textContent).toBe('Перейти к экзамену курса');
    expect(button.getAttribute('href')).toBe(localHref(`#/exam/${C1_EXAM.id}`));
  });
});

describe('a lab of the in-tab platform on a phone', () => {
  it('can be started and shows the sample of this very lab', async () => {
    const { mountCozyLab } = await import('../src/engine/cozystack-kw/lab');
    const { C1_LABS } = await import('../src/blocks/cozystack/c1/labs');
    const width = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    setLang('ru');
    const el = document.createElement('div');
    const m = mountCozyLab(el, { lab: 'c1.own-tenant' }, { level: 'experienced', complete() {}, record() {}, openDoc() {} } as never, C1_LABS);
    expect(el.querySelector('.ckl-card button.btn.primary')?.textContent).toBe('Запустить лабораторную');
    expect(el.textContent).not.toContain('нужен компьютер');
    const sample = el.querySelector('.ckl-sample')!.textContent!;
    expect(sample).toContain('kubectl get events -n tenant-academy | grep exceeded');
    expect(sample).toContain('postgres-reports-1-initdb');
    expect(sample).not.toMatch(/teama|postgres-big/);
    m.dispose();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  });
});

describe('the match question of the lesson on team rights', () => {
  it('shows a chosen level once, and writes out the right answer only for a wrong pair', async () => {
    setLang('ru');
    const { mountQuiz } = await import('../src/engine/quiz/render');
    const { M1_QUIZ } = await import('../src/blocks/cozystack/c1/m1');
    const item = M1_QUIZ.find((q) => q.id === 'cozy.q.c1-levels-who')!;
    const root = document.createElement('div');
    document.body.append(root);
    mountQuiz(root, item, { context: 'lesson', feedback: true }, true);
    const selects = [...root.querySelectorAll('select')];
    const pairs = (item as { pairs: { id: string }[] }).pairs;
    // The first pair wrong, the rest right.
    selects.forEach((sel, i) => { sel.value = i === 0 ? pairs[1].id : pairs[i].id; sel.dispatchEvent(new Event('change')); });
    // «Once»: the chosen level is in the face of its list, with no second line under it.
    const rows = [...root.querySelectorAll('.q-match-row')];
    expect(rows.every((r) => r.querySelectorAll('.q-pick-face').length === 1 && !r.querySelector('.q-selected'))).toBe(true);
    selects.forEach((sel) => expect(sel.closest('.q-pick')!.querySelector('.q-pick-face')!.textContent).toBe(sel.selectedOptions[0]!.textContent));
    [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Проверить'))!.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(root.querySelectorAll('.q-correction')).toHaveLength(1);
    expect(root.querySelector('.is-wrong .q-correction')?.textContent).toMatch(/^Правильно: /);
    expect(root.querySelector('.is-right .q-correction')).toBeNull();
    root.remove();
  });
});
