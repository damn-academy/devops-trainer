// @vitest-environment jsdom
// The course «Архитектура компьютера» (arch), plan foundations/arch/
// COURSE-PLAN.ru.md: the course wiring (hidden course, both language
// addresses with their own previews and covers, the module map on the course
// page), the concept registry of plan §5 and its order check (order.ts) with
// the «машина урока» exemption, proven on bad examples, the chip facts and
// the third-party media registry.

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coursePage } from '../src/app/course-page';
import { ARCH_BLOCK, ARCH_REGISTERED, BUILT_MODULES, PLAN_HOURS } from '../src/blocks/arch';
import { ARCH_CONCEPTS, type ArchConcept } from '../src/blocks/arch/concepts';
import { CHIPS } from '../src/blocks/arch/data/chips';
import { MEDIA } from '../src/blocks/arch/media-registry';
import { conceptOrderIssues, isStorySection, type OrderModule } from '../src/blocks/arch/order';
import { archLabSpec } from '../src/blocks/arch/lab';
import { MODULE_PLAN } from '../src/blocks/arch/plan';
import { specProblems } from '../src/core/lab-spec';
import { browserProfile, browserProvider } from '../src/engine/lab/browser';
import { rv64Profile } from '../src/engine/rv64/profiles';
import { PROFILES as V86_PROFILES } from '../src/engine/v86/profiles';
import { story } from '../src/blocks/arch/shared';
import { setLang } from '../src/core/i18n';
import { PRODUCTS, visibleProducts } from '../src/core/products';
import { registry } from '../src/core/registry';
import { pageHtml, pageMeta, shareEntries } from '../src/core/share';
import type { Lesson } from '../src/core/types';

const b = (ru: string, en = ru) => ({ ru, en });
const meta = (html: string, prop: string) => new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`).exec(html)?.[1];

describe('course wiring', () => {
  it('is a hidden course with a cover in each language', () => {
    const p = PRODUCTS.find((x) => x.id === 'arch');
    expect(p?.kind).toBe('course');
    expect(p?.hidden).toBe(true);
    expect(visibleProducts('course').map((x) => x.id)).not.toContain('arch');
    expect(registry.blocks.get('arch')?.hidden).toBe(true);
    for (const lang of ['ru', 'en']) expect(existsSync(`public/covers/course-arch.${lang}.jpg`), lang).toBe(true);
  });

  it('has a page at /ru/course/arch and /en/course/arch, each with its own title, locale and cover', () => {
    const shell = readFileSync('index.html', 'utf8');
    const e = shareEntries(registry).find((x) => x.route === '/course/arch');
    expect(e, '/course/arch').toBeTruthy();
    expect(e!.cover).toBe('course-arch');
    for (const [lang, locale, title] of [['ru', 'ru_RU', 'Архитектура компьютера'], ['en', 'en_US', 'Computer architecture']] as const) {
      const m = pageMeta(e!, lang);
      expect(m.path ?? '', lang).toContain(`/${lang}/course/arch`);
      const html = pageHtml(shell, m);
      expect(meta(html, 'og:locale'), lang).toBe(locale);
      expect(meta(html, 'og:title'), lang).toContain(title);
      expect(meta(html, 'og:image'), lang).toMatch(new RegExp(`/covers/course-arch\\.${lang}\\.jpg$`));
    }
  });

  it('shows the whole module map of the plan on the course page, built modules with their lessons', () => {
    expect(ARCH_BLOCK.modules!.map((m) => m.title.en.replace(/\..*/, ''))).toEqual(MODULE_PLAN.map((m) => `Module ${m.n}`));
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const page = coursePage('arch').el;
      expect(page.querySelector('h1')!.textContent).toBe(lang === 'ru' ? 'Архитектура компьютера' : 'Computer architecture');
      const heads = [...page.querySelectorAll('.course-module h2')].map((x) => x.textContent);
      expect(heads).toEqual(MODULE_PLAN.map((m) => BUILT_MODULES.get(m.n)?.title[lang] ?? m.title[lang]));
      expect(page.querySelectorAll('.course-module.coming')).toHaveLength(MODULE_PLAN.filter((m) => !BUILT_MODULES.has(m.n)).length);
    }
    setLang('ru');
  });

  it('counts the plan hours: 219, 163 and 121 with the final project and exam', () => {
    expect(PLAN_HOURS).toEqual({ beginner: 219, intermediate: 163, experienced: 121 });
  });

  it('titles a built module «Модуль N. …» and lists only lessons of the course', () => {
    for (const [n, m] of BUILT_MODULES) {
      expect(m.title.ru.startsWith(`Модуль ${n}. `), m.title.ru).toBe(true);
      expect(m.title.en.startsWith(`Module ${n}. `), m.title.en).toBe(true);
      for (const id of m.lessons) expect(registry.lessons.get(id)?.block, id).toBe('arch');
    }
  });
});

describe('concept registry', () => {
  it('has every concept of plan §5 once, each in exactly one module of the plan', () => {
    const ids = ARCH_CONCEPTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(437);
    for (const c of ARCH_CONCEPTS) {
      expect(c.id, c.id).toMatch(/^arch\.[a-z0-9-]+$/);
      expect(c.module >= 1 && c.module <= 34, c.id).toBe(true);
      expect(c.term.ru.trim() && c.term.en.trim(), c.id).toBeTruthy();
    }
    for (const m of MODULE_PLAN) expect(ARCH_CONCEPTS.some((c) => c.module === m.n), `module ${m.n}`).toBe(true);
    // Spot checks against the plan's lines.
    expect(ARCH_CONCEPTS.find((c) => c.id === 'arch.tanenbaum-levels')?.module).toBe(1);
    expect(ARCH_CONCEPTS.find((c) => c.id === 'arch.eniac')?.module).toBe(24);
    expect(ARCH_CONCEPTS.find((c) => c.id === 'arch.system-360')?.module).toBe(25);
    expect(ARCH_CONCEPTS.find((c) => c.id === 'arch.quantum-platform')?.module).toBe(34);
  });

  it('every concept a built lesson introduces is registered with a glossary sentence in both languages', () => {
    for (const c of ARCH_REGISTERED) expect(c.short.ru.trim() && c.short.en.trim(), `${c.id}: M<NN>_CONCEPTS needs a short in ru and en`).toBeTruthy();
  });

  it('a built module introduces every concept of its module (plan §5)', () => {
    for (const [n, m] of BUILT_MODULES) {
      const introduced = new Set(m.lessons.flatMap((id) => registry.lessons.get(id)?.introduces ?? []));
      for (const c of ARCH_CONCEPTS.filter((x) => x.module === n)) expect(introduced.has(c.id), `${c.id} (module ${n})`).toBe(true);
    }
  });
});

describe('concept order', () => {
  it('holds in the built course', () => {
    const modules: OrderModule[] = [...BUILT_MODULES].map(([n, m]) => ({ n, lessons: m.lessons.map((id) => registry.lessons.get(id)!) }));
    expect(conceptOrderIssues(modules, ARCH_CONCEPTS, (id) => registry.quiz.get(id)).join('\n')).toBe('');
  });

  // Bad examples on a tiny registry: module 1 introduces `bit`, module 2 `voltage`, module 24 `eniac`.
  const reg: ArchConcept[] = [
    { id: 'arch.bit', module: 1, term: b('бит', 'bit') },
    { id: 'arch.logic-level', module: 1, term: b('логический уровень', 'logic level') },
    { id: 'arch.voltage', module: 2, term: b('напряжение', 'voltage'), forms: { ru: ['напряжения'] } },
    { id: 'arch.current', module: 2, term: b('ток', 'current'), scan: false },
    { id: 'arch.eniac', module: 24, term: b('ENIAC', 'ENIAC') },
  ];
  const lesson = (id: string, introduces: string[], uses: string[], body: string, extra: Partial<Lesson> = {}): Lesson => ({
    id, block: 'arch', title: b(id), introduces, uses, tier: 'core', sources: { en: [], ru: [] },
    sections: [{ id: 's', kind: 'text', body: b(body, body) }], ...extra,
  });
  const run = (...mods: [number, Lesson[]][]) => conceptOrderIssues(mods.map(([n, lessons]) => ({ n, lessons })), reg);

  it('passes a correct order', () => {
    expect(run([1, [lesson('l1', ['arch.bit'], [], 'Один [[arch.bit]].'), lesson('l2', ['arch.logic-level'], ['arch.bit'], 'Бит и логический уровень.')]], [2, [lesson('l3', ['arch.voltage', 'arch.current'], ['arch.logic-level'], 'Напряжение и ток.')]])).toEqual([]);
  });
  it('fails on `uses` of a later module and of a later lesson of the same module', () => {
    expect(run([1, [lesson('l1', ['arch.bit'], ['arch.voltage'], 'x'), lesson('l2', ['arch.logic-level'], [], 'y')]]).join()).toContain('l1 uses arch.voltage before module 2');
    expect(run([1, [lesson('l1', ['arch.bit'], ['arch.logic-level'], 'x'), lesson('l2', ['arch.logic-level'], [], 'y')]]).join()).toContain('l1 uses arch.logic-level before l2');
  });
  it('fails on a glossary link before the introducing module', () => {
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'Смотри [[arch.voltage]].')]]).join()).toContain('links [[arch.voltage]] before module 2');
  });
  it('fails on a term of a later module in prose, also in a word form, in both languages; ignores code and scan: false', () => {
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'Уровень напряжения.')]]).join()).toContain('"напряжения" (arch.voltage');
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'The voltage rises.')]]).join()).toContain('"voltage"');
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'Команда `voltage` и ток.')]])).toEqual([]);
  });
  it('lets the «машина урока» section name a machine of a later module, but not link it', () => {
    const withStory = (body: string) => lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'Бит.', { sections: [story(b(body, body)), { id: 's', kind: 'text', body: b('Бит.') }] });
    expect(isStorySection(story(b('x')))).toBe(true);
    expect(isStorySection({ id: 'story-eniac' })).toBe(true);
    expect(isStorySection({ id: 'history' })).toBe(false);
    expect(run([1, [withStory('ENIAC считал десятичными счётчиками.')]])).toEqual([]);
    expect(run([1, [withStory('[[arch.eniac]] считал десятичными счётчиками.')]]).join()).toContain('links [[arch.eniac]] before module 24');
    // The same sentence outside the story section is a violation.
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'ENIAC считал десятичными счётчиками.')]]).join()).toContain('"ENIAC" (arch.eniac, introduced in module 24)');
  });
  it('lets a marked preview show a later term, and rejects a preview of an introduced one', () => {
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.logic-level'], [], 'Напряжение на проводе.', { previews: ['arch.voltage'] })]])).toEqual([]);
    expect(run([1, [lesson('l1', ['arch.bit'], [], 'x'), lesson('l2', ['arch.logic-level'], [], 'y', { previews: ['arch.bit'] })]]).join()).toContain('previews arch.bit, which is already introduced');
  });
  it('fails when a lesson introduces a concept of another module or one introduced twice', () => {
    expect(run([1, [lesson('l1', ['arch.bit', 'arch.voltage'], [], 'x')]]).join()).toContain('introduces arch.voltage, which belongs to module 2');
    expect(run([1, [lesson('l1', ['arch.bit'], [], 'x'), lesson('l2', ['arch.bit'], [], 'y')]]).join()).toContain('arch.bit is introduced twice');
  });
});

describe('chip facts', () => {
  it('every entry has a primary source with the quote that holds its numbers and a check date', () => {
    expect(new Set(CHIPS.map((c) => c.id)).size).toBe(CHIPS.length);
    for (const c of CHIPS) {
      expect(c.source.url, c.id).toMatch(/^https:\/\//);
      expect(c.source.quote.length, c.id).toBeGreaterThan(30);
      expect(c.source.title.trim(), c.id).toBeTruthy();
      expect(c.checked, c.id).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(Object.keys(c.facts).length, c.id).toBeGreaterThan(0);
      // Secondary sites are not sources of chip figures.
      expect(c.source.url, c.id).not.toMatch(/chipsandcheese|wikipedia|anandtech|tomshardware|techpowerup/);
    }
  });
});

describe('media registry', () => {
  it('records title, author, source, licence and changes for every item, with no ND or NC licence', () => {
    expect(new Set(MEDIA.map((m) => m.id)).size).toBe(MEDIA.length);
    for (const m of MEDIA) {
      expect(m.title.ru.trim() && m.title.en.trim(), m.id).toBeTruthy();
      expect(m.author.trim(), m.id).toBeTruthy();
      expect(m.source, m.id).toMatch(/^https:\/\//);
      expect(m.licenseText.trim(), m.id).toBeTruthy();
      expect(m.changes.ru.trim() && m.changes.en.trim(), m.id).toBeTruthy();
      expect(`${m.license} ${m.licenseText}`, m.id).not.toMatch(/\bND\b|\bNC\b|NoDerivs|NonCommercial/);
      if (m.file) expect(m.file, m.id).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
    }
  });
});

describe('lab machines', () => {
  it('describes lab-asm, lab-rv and lab-rv-2 in the lab contract, each to the environment that runs it', async () => {
    for (const m of ['lab-asm', 'lab-rv', 'lab-rv-2'] as const) expect(specProblems(archLabSpec(m)), m).toEqual([]);
    const asm = archLabSpec('lab-asm');
    expect(browserProfile(asm.machines[0])).toBe('lab-asm');
    expect(V86_PROFILES['lab-asm'].memoryMB).toBe(256);
    expect(await browserProvider.supports(asm)).toBe(true);
    const rv = archLabSpec('lab-rv');
    expect(await browserProvider.supports(rv)).toMatch(/rv64 engine/);
    expect(rv64Profile(rv.machines[0])).toMatchObject({ id: 'lab-rv', harts: 1, initrd: '/rv64/lab-rv.cpio.gz' });
    expect(rv64Profile(archLabSpec('lab-rv-2').machines[0])).toMatchObject({ id: 'lab-rv-2', harts: 2 });
    expect(() => rv64Profile(asm.machines[0])).toThrow();
  });
});
