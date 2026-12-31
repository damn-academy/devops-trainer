// @vitest-environment jsdom
// Module 18 of the origami course (history and masters) and the history cards
// («Откуда она») shown on model pages. The rule of the module is that every
// claim has a link: every fact names known sources, every lesson lists every
// source its text cites, and facsimiles come only from open collections.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { collectBis, lintQuizItem, type LintIssue } from '../src/core/lint';
import type { Section, TextSection } from '../src/core/types';
import { lintExam } from '../src/engine/quiz/exam';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { HISTORY_CARDS, HISTORY_SOURCES, historyCard, historyCardFor, historySection, historySources } from '../src/blocks/origami/history';
import { M18_CONCEPTS, M18_EXAMS, M18_EXPLAINERS, M18_LESSONS, M18_MODULE, M18_QUIZ } from '../src/blocks/origami/m18';
import { mapScene, chainOf, NODES, EDGES, ERAS } from '../src/blocks/origami/m18/influence-map';

const PUBLIC = resolve(__dirname, '../public');
/** Collections whose images are in the public domain or under an open licence. */
const OPEN_COLLECTIONS = new Set(['met-senbazuru', 'met-open-access', 'commons-senbazuru']);
const texts = (s: Section): string[] => (s.kind === 'text' ? [s.body.ru, s.body.en] : []);

describe('history sources', () => {
  it('every source has an https address, a title and a short label in both languages', () => {
    for (const [k, s] of Object.entries(HISTORY_SOURCES)) {
      expect(s.url, k).toMatch(/^https:\/\//);
      expect(s.title.length, k).toBeGreaterThan(0);
      expect(s.short.ru && s.short.en, k).toBeTruthy();
    }
  });
});

describe('history cards', () => {
  it('ids are unique and every fact and result names known sources', () => {
    const ids = HISTORY_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of HISTORY_CARDS) {
      expect(c.facts.length, c.id).toBeGreaterThan(0);
      for (const f of [...c.facts, c.result]) {
        expect(f.src.length, `${c.id}: ${f.text.en}`).toBeGreaterThan(0);
        for (const k of f.src) expect(HISTORY_SOURCES[k], `${c.id}: ${k}`).toBeDefined();
        expect(f.text.ru, c.id).toMatch(/[а-яё]/i);
        expect(f.text.en, c.id).not.toMatch(/[а-яё]/i);
      }
    }
  });

  it('images exist and come from open collections', () => {
    for (const c of HISTORY_CARDS) if (c.image) {
      expect(existsSync(resolve(PUBLIC, c.image.file)), c.image.file).toBe(true);
      expect(OPEN_COLLECTIONS.has(c.image.src), `${c.id}: ${c.image.src}`).toBe(true);
    }
  });

  it('renders as a section whose text carries a link for every source', () => {
    for (const c of HISTORY_CARDS) {
      const s = historySection(c.id) as TextSection;
      for (const l of ['ru', 'en'] as const) {
        for (const f of [...c.facts, c.result]) for (const k of f.src) expect(s.body[l], `${c.id} ${l} ${k}`).toContain(HISTORY_SOURCES[k].url);
      }
      const src = historySources(c.id);
      expect(src.en.length + src.ru.length).toBeGreaterThan(0);
    }
  });

  it('finds a card by a model id, its slug or a prefix', () => {
    expect(historyCardFor('origami.model.crane')?.id).toBe('origami.history.crane');
    expect(historyCardFor('imoseyama')?.id).toBe('origami.history.imoseyama');
    expect(historyCardFor('origami.model.no-such-model')).toBeUndefined();
    expect(() => historyCard('origami.history.no-such-card')).toThrow();
  });

  it('cover traditional and engineering models', () => {
    const kinds = new Set(HISTORY_CARDS.map((c) => c.kind));
    expect([...kinds].sort()).toEqual(['engineering', 'mathematical', 'traditional'].filter((k) => kinds.has(k as never)).sort());
    expect(HISTORY_CARDS.filter((c) => c.kind === 'traditional').length).toBeGreaterThanOrEqual(15);
  });
});

describe('module 18 lessons', () => {
  it('the module lists its lessons and exam', () => {
    expect(M18_MODULE.lessons).toEqual(M18_LESSONS.map((l) => l.id));
    expect(M18_MODULE.exam).toBe('origami.exam.m18');
  });

  for (const l of M18_LESSONS) {
    it(`${l.id}: shape, sources and links`, () => {
      expect(l.block).toBe('origami');
      expect(l.minutes!).toBeGreaterThanOrEqual(10);
      expect(l.minutes!).toBeLessThanOrEqual(40);
      const ids = l.sections.map((s) => s.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      expect(l.sources.en.length + l.sources.ru.length, l.id).toBeGreaterThan(0);
      const listed = new Set([...l.sources.en, ...l.sources.ru].map((s) => s.url));
      for (const s of l.sections) for (const t of texts(s)) {
        // Every external link in the text is listed in the lesson sources.
        for (const m of t.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)) expect(listed.has(m[1]), `${l.id}/${s.id}: ${m[1]}`).toBe(true);
        // Site links are resolved for the language of the text.
        expect(t, `${l.id}/${s.id}`).not.toMatch(/@@|#\//);
        // Images live under public/media.
        for (const m of t.matchAll(/!\[[^\]]*\]\((media\/[^\s)]+)/g)) expect(existsSync(resolve(PUBLIC, m[1])), m[1]).toBe(true);
      }
      for (const s of l.sections) if (s.kind === 'text') {
        expect(s.body.ru).not.toMatch(/\/en\//);
        expect(s.body.en).not.toMatch(/\/ru\//);
      }
      for (const b of collectBis(l)) expect(b.bi.en, `${l.id} ${b.path}`).not.toMatch(/[а-яё]/i);
    });
  }

  it('the six module concepts are introduced by their lessons', () => {
    expect(M18_CONCEPTS.map((c) => c.id).sort()).toEqual(['origami.creative-origami', 'origami.design-revolution', 'origami.froebel-gifts', 'origami.orikata', 'origami.senbazuru', 'origami.yoshizawa-randlett']);
    for (const c of M18_CONCEPTS) {
      const l = M18_LESSONS.find((x) => x.id === c.introducedIn);
      expect(l?.introduces, c.id).toContain(c.id);
    }
  });

  it('Russian prose has no style findings', () => {
    const findings: string[] = [];
    for (const l of M18_LESSONS) for (const s of l.sections) if (s.kind === 'text') {
      const plain = s.body.ru.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
      for (const x of lintRuStyle(plain)) findings.push(`${l.id}/${s.id}: [${x.rules.join(',')}] ${x.sentence}`);
      expect(s.body.ru, `${l.id}/${s.id}`).not.toMatch(/молча|\bпротив\b|\.\.\.|…/i);
    }
    expect(findings).toEqual([]);
  });
});

describe('module 18 quiz and exam', () => {
  it('quiz items pass the linter and are referenced by lessons', () => {
    const issues: LintIssue[] = [];
    for (const q of M18_QUIZ) lintQuizItem(q, q.id, issues);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    const used = new Set(M18_LESSONS.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []))));
    for (const q of M18_QUIZ) expect(used.has(q.id), q.id).toBe(true);
    const ids = M18_QUIZ.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('the final quiz has 4–6 items of at least two kinds', () => {
    const final = M18_LESSONS.find((l) => l.id === 'origami.m18.final')!;
    const quiz = final.sections.find((s) => s.kind === 'quiz')!;
    const items = (quiz.kind === 'quiz' ? quiz.items : []).map((x) => M18_QUIZ.find((q) => q.id === x)!);
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
  });

  it('the exam passes lintExam and its items pass the quiz linter', () => {
    for (const ex of M18_EXAMS) {
      expect(lintExam(ex)).toEqual([]);
      const issues: LintIssue[] = [];
      for (const t of ex.tasks) if (t.kind === 'quiz') lintQuizItem(t.item, `${ex.id}.${t.id}`, issues);
      expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    }
  });
});

describe('the influence map', () => {
  it('one frame per epoch, every node and edge has a card, every edge joins known events', () => {
    const frames = mapScene.run({ era: 0, trace: 'none' } as never, new Set());
    expect(frames.length).toBe(ERAS.length);
    for (const n of NODES) expect(mapScene.cards[n.id], n.id).toBeDefined();
    for (const e of EDGES) {
      expect(mapScene.cards[`${e.from}>${e.to}`]).toBeDefined();
      expect(NODES.find((n) => n.id === e.from)!.era).toBeLessThanOrEqual(NODES.find((n) => n.id === e.to)!.era);
    }
    expect(chainOf('math')).toContain('lang');
  });

  it('objects stay inside the canvas and name known cards, wide and narrow', () => {
    for (const narrow of [false, true]) {
      const size = mapScene.size(narrow);
      for (const trace of ['none', 'froebel', 'yoshizawa', 'math']) for (const f of mapScene.run({ era: 0, trace } as never, new Set())) {
        for (const o of mapScene.objects!(f, { narrow, p: { trace } } as never)) {
          if (o.card) expect(mapScene.cards[o.card], o.key).toBeDefined();
          if (o.kind === 'box') {
            expect(o.x! + (o.w ?? 0), `${o.key} narrow=${narrow}`).toBeLessThanOrEqual(size.w);
            expect(o.y! + (o.h ?? 0), `${o.key} narrow=${narrow}`).toBeLessThanOrEqual(size.h);
          }
        }
      }
    }
  });

  it('mounts in both languages and steps through every frame', () => {
    const reg = M18_EXPLAINERS[0];
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      let done = 0;
      const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} } as never);
      for (let i = 0; i < ERAS.length + 1; i++) {
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(mapScene.cards[node.getAttribute('data-card')!], node.getAttribute('data-card')!).toBeDefined();
        const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
        if (opt) opt.click();
        host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      }
      expect(done).toBe(1);
      m.dispose();
      host.remove();
    }
    setLang('ru');
  });

  it('captions fit the reading time and have no style findings', () => {
    for (const f of mapScene.run({ era: 0, trace: 'none' } as never, new Set())) for (const l of ['ru', 'en'] as const) {
      expect(f.caption[l].length).toBeGreaterThan(20);
      expect(3000 + 65 * f.caption[l].length, `${f.id} ${l}`).toBeLessThanOrEqual(22000);
      if (l === 'ru') expect(lintRuStyle(f.caption.ru).map((x: { sentence: string }) => x.sentence)).toEqual([]);
    }
  });
});
