// @vitest-environment jsdom
// Module 4 «Пунктуация» after the review of 17.12.2026
// (editor-profession/reviews/round-2026-12-17-m4): every confirmed finding of
// the reviewers and the personas has a check here, so that it does not come back.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PUNCT_CHECK, PUNCT_LESSONS, PUNCT_RULES, TOPICS } from '../src/blocks/proofreader/punct';
import { setLang } from '../src/core/i18n';
import { MemoryBackend, store } from '../src/core/store';
import type { WidgetCtx } from '../src/core/types';
import { mountProofPage } from '../src/engine/proof/page';
import { mountPunct } from '../src/engine/proof/punct';
import { textTitle } from '../src/engine/proof/common';
import { scoreSlots } from '../src/engine/refcompare/gaps';
import { buildGapExercise, normalizeMarks } from '../src/engine/textkit/gaps';
import { ruleByCode } from '../src/engine/textkit/rules';
import { textById } from '../src/engine/textkit/samples';
import type { AnnotatedText, Gap, GapExercise } from '../src/engine/textkit/types';

const events: unknown[] = [];
let completed = 0;
const ctx: WidgetCtx = { level: 'beginner', complete: () => { completed++; }, record: (e) => events.push(e), openDoc: () => {} };
const click = (el: Element | null | undefined) => (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
const button = (root: Element, text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text) as HTMLButtonElement | undefined;

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('dt.learner.v1', 'fixed-learner');
  document.body.replaceChildren();
  events.length = 0;
  completed = 0;
  setLang('ru');
});

const ann = (id: string) => textById(id) as AnnotatedText;
const ideal = (ex: GapExercise) => Object.fromEntries(ex.gaps.map((g) => [g.id, g.expected]));
const score = (ex: GapExercise, answers: Record<string, string>) =>
  scoreSlots(ex.gaps.map((g) => ({ id: g.id, expected: g.expected, accept: g.accept, original: '', pair: g.pair, variants: g.variants })), answers, normalizeMarks).score;

/** The words on both sides of a gap, without the marks of other gaps. */
function gapAt(ex: GapExercise, before: string, after: string): Gap | undefined {
  const side = (i: number, dir: -1 | 1) => {
    let s = '';
    for (let k = i + dir; k >= 0 && k < ex.pieces.length; k += dir) {
      const p = ex.pieces[k];
      if (p.t === 'para') break;
      if (p.t === 'gap') continue;
      s = dir < 0 ? p.text + s : s + p.text;
      if (s.trim().length > 40) break;
    }
    return s;
  };
  for (let i = 0; i < ex.pieces.length; i++) {
    const p = ex.pieces[i];
    if (p.t === 'gap' && side(i, -1).trimEnd().endsWith(before) && side(i, 1).trimStart().startsWith(after)) return ex.gaps.find((g) => g.id === p.id);
  }
  return undefined;
}

const play = (text: string, answers: [string, string, string][]) => {
  const ex = buildGapExercise(ann(text), {});
  const ans = ideal(ex);
  for (const [b, a, v] of answers) {
    const g = gapAt(ex, b, a);
    expect(g, `${text}: ${b}‸${a}`).toBeDefined();
    ans[g!.id] = v;
  }
  return score(ex, ans);
};

describe('keys accept what the reference books allow (expert findings 1–11, 13–14, 20)', () => {
  const accepted: [string, [string, string, string][], string][] = [
    ['own-intro-1', [['Ах', 'какая', '']], 'Lopatin § 108, note: «Ах какая досада!»'],
    ['own-intro-1', [['длинный', 'во-вторых', ';']], 'a semicolon between parts with «во-первых», «во-вторых»'],
    ['own-complex-1', [['круглосуточно', 'операторы', '—']], 'Lopatin § 130: a dash when the clauses are compared'],
    ['own-complex-1', [['обновилось', 'часть', '—']], 'Lopatin § 130: a dash for a consequence'],
    ['own-complex-1', [['недолго', 'через', '—']], 'Lopatin § 129, note 2: a dash in place of the colon'],
    ['own-dash-colon-1', [['на планёрку', 'мне', '—']], 'Lopatin § 129, note 2'],
    ['own-dash-colon-1', [['Смотрю', 'на полях', ',']], 'Lopatin § 129, note 1: a comma after «смотрю»'],
    ['own-dash-colon-1', [['Смотрю', 'на полях', '—']], 'Lopatin § 129, note 2'],
    ['own-dash-colon-2', [['лишний шаг', 'теперь', '—']], 'Lopatin § 129, note 2'],
    ['own-dash-colon-2', [['Смотрите', 'значок', ',']], 'Lopatin § 129, note 1'],
    ['own-dash-colon-1', [['другой', 'медленно', '']], 'Lopatin § 16, note: no dash with a slight pause'],
    ['own-dash-colon-2', [['теперь', 'несколько', '']], 'Lopatin § 16, note'],
    ['own-dash-colon-2', [['для телефонов', 'в апреле', '']], 'Lopatin § 16, note'],
    ['chekhov-fat-thin-1', [['два приятеля', 'один', '—']], 'Lopatin § 129, note 2'],
    ['own-detached-1', [['Наш помощник', 'бот', '—'], ['бот поддержки', 'отвечает', '—']], 'Lopatin § 61: two dashes around an explanatory apposition'],
    ['own-optional-1', [['Сердце', 'не камень', '']], 'Lopatin § 15: no dash before «не»'],
    ['own-optional-1', [['редактор', 'молчал', '']], 'an author’s mark may be left out'],
  ];
  for (const [text, answers, why] of accepted) it(`${text}: ${why}`, () => expect(play(text, answers)).toBe(100));

  it('rejects an apposition to one of the homogeneous parts set off by commas (Lopatin § 65)', () => {
    expect(play('chekhov-fat-thin-1', [['подбородком', 'его жена', ','], ['его жена', 'и высокий', ',']])).toBeLessThan(100);
  });

  it('rejects an opening quote without its closing one (refcompare/gaps pair check)', () => {
    const ex = buildGapExercise(ann('chekhov-lady-1'), {});
    const open = gapAt(ex, '', 'Если она')!;
    const close = gapAt(ex, 'с ней', '')!;
    expect(open.expected).toContain('«');
    expect(close.expected).toContain('»');
    const ans = ideal(ex);
    ans[open.id] = '«';
    ans[close.id] = '';
    expect(score(ex, ans)).toBeLessThan(100);
  });
});

describe('rule cards (personas, confirmed in 3 runs of 3)', () => {
  it('cites the paragraphs of the dash between subject and predicate, numerals included (Polina)', () => {
    const rule = ruleByCode('punct.subject-dash')!;
    expect(rule.ref).toBe('Лопатин, § 10, 13, 15');
    expect(rule.title.ru).toContain('числительными');
  });

  it('keeps interjections apart from да and нет (Andrey)', () => {
    expect(ruleByCode('punct.interjection')!.short!.ru).toBe('междометие');
    expect(ruleByCode('punct.yes-no')!.ref).toBe('Лопатин, § 110');
    const ex = buildGapExercise(ann('own-intro-1'), {});
    expect(gapAt(ex, 'Да', 'я согласен')!.rules).toEqual(['punct.yes-no']);
  });
});

describe('lesson texts (methodist finding 2)', () => {
  it('gives every text of a topic lesson at least eight required places of the lesson’s rules', () => {
    for (const topic of TOPICS) {
      for (const id of topic.trainer.texts ?? []) {
        const ex = buildGapExercise(ann(id), { rules: topic.trainer.rules });
        const required = ex.gaps.filter((g) => g.expected && !g.accept.includes('')).length;
        expect(required, `${topic.id} ${id}`).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('gives every punctuation trainer two texts, so a retry after the key is shown is on new sentences', () => {
    for (const l of PUNCT_LESSONS) for (const s of l.sections) {
      const sec = s as unknown as { widget?: string; props?: { texts?: string[] } };
      if (sec.widget === 'proof.punct') expect(sec.props?.texts?.length ?? 0, `${l.id}#${s.id}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('builds the practice placement from the module’s rules only, with every lesson present in each text', () => {
    const lessonRules = TOPICS.filter((t) => t.trainer.rules).map((t) => t.trainer.rules!);
    for (const id of ['own-practice-1', 'own-practice-2']) {
      const ex = buildGapExercise(ann(id), { rules: PUNCT_RULES });
      const codes = new Set(ex.gaps.flatMap((g) => g.rules));
      for (const c of codes) expect(PUNCT_RULES, `${id}: ${c}`).toContain(c);
      for (const rules of lessonRules) expect(rules.some((r) => codes.has(r)), `${id}: ${rules.join(', ')}`).toBe(true);
    }
  });

  it('labels every mark of the module’s texts with a known rule that has a reference paragraph', () => {
    const ids = new Set(TOPICS.flatMap((t) => t.trainer.texts ?? []).concat('own-practice-1', 'own-practice-2'));
    for (const id of ids) {
      for (const g of buildGapExercise(ann(id), {}).gaps) for (const r of g.rules) {
        const rule = ruleByCode(r);
        expect(rule, `${id}: ${r}`).toBeDefined();
        if (r.startsWith('punct.') && !['punct.end', 'punct.quotes', 'punct.author'].includes(r)) expect(rule!.ref, r).toMatch(/^Лопатин, §/);
      }
    }
  });
});

describe('punctuation trainer (interactives findings)', () => {
  it('leaves keys typed in a form outside the trainer to that form', () => {
    const root = document.createElement('div');
    const form = document.createElement('textarea');
    document.body.append(root, form);
    mountPunct(root, { texts: ['own-homogeneous-1', 'own-homogeneous-2'], rules: ['punct.homogeneous'] }, ctx);
    const gap = root.querySelector('[data-gap]') as HTMLElement;
    click(gap);
    form.focus();
    form.dispatchEvent(new KeyboardEvent('keydown', { key: ',', bubbles: true, cancelable: true }));
    expect((root.querySelector('[data-gap]') as HTMLElement).textContent?.trim()).toBe('');
  });

  it('opens a quote from the keyboard after a colon and closes it at the end of the speech', () => {
    const root = document.createElement('div');
    document.body.append(root);
    mountPunct(root, { texts: ['own-speech-1'], rules: ['punct.speech-dash', 'punct.speech-comma', 'punct.speech-quotes', 'punct.speech-colon'] }, ctx);
    const ex = buildGapExercise(ann('own-speech-1'), { rules: ['punct.speech-dash', 'punct.speech-comma', 'punct.speech-quotes', 'punct.speech-colon'] });
    const open = gapAt(ex, 'Котова сказала', 'Мы')!;
    const close = gapAt(ex, 'течение часа', '')!;
    const type = (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    click(root.querySelector(`[data-gap="${open.id}"]`));
    type(':');
    type('"');
    click(root.querySelector(`[data-gap="${close.id}"]`));
    type('"');
    expect(root.querySelector(`[data-gap="${open.id}"]`)!.textContent).toContain('«');
    expect(root.querySelector(`[data-gap="${close.id}"]`)!.textContent?.trim()).toBe('»');
  });

  it('does not pass the lesson on a text whose key the learner has already seen', () => {
    const root = document.createElement('div');
    document.body.append(root);
    mountPunct(root, { texts: ['own-homogeneous-1', 'own-homogeneous-2'], rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] }, ctx);
    click(button(root, 'Проверить'));
    expect(completed).toBe(0);
    // Copy the key that the check has shown, then check the same text again.
    click(button(root, 'Убрать все мои правки'));
    const shown = (root.querySelector('.pf-pick select') as HTMLSelectElement).value;
    const ex = buildGapExercise(ann(shown), { rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] });
    for (const g of ex.gaps.filter((x) => x.expected)) {
      click(root.querySelector(`[data-gap="${g.id}"]`));
      click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === g.expected));
    }
    click(button(root, 'Проверить'));
    expect(root.querySelector('.pf-score')!.textContent).toContain('Оценка: 100');
    expect(completed).toBe(0);
    expect(root.querySelector('.pf-result')!.textContent).toContain('ключ этого текста вы видели');
  });

  it('marks optional places after the check and explains the score', () => {
    const root = document.createElement('div');
    document.body.append(root);
    mountPunct(root, { texts: ['own-optional-1', 'own-optional-2'] }, ctx);
    click(button(root, 'Проверить'));
    expect(root.querySelectorAll('.gp-optional').length).toBeGreaterThanOrEqual(4);
    expect(root.querySelector('.pf-result')!.textContent).toContain('обведены пунктиром');
    expect(root.querySelector('.pf-result')!.textContent).toContain('«Другой текст»');
  });

  it('starts different learners at different texts', () => {
    const first = new Set<string>();
    for (const learner of ['a', 'b', 'c', 'd', 'e', 'f']) {
      localStorage.setItem('dt.learner.v1', learner);
      const root = document.createElement('div');
      document.body.append(root);
      mountPunct(root, { texts: ['own-intro-1', 'own-intro-2'], rules: ['punct.intro'] }, ctx);
      first.add((root.querySelector('.pf-pick select') as HTMLSelectElement).value);
      root.remove();
    }
    expect(first.size).toBe(2);
  });

  it('names the rule of the mark the learner chose when the key accepts several (Maxim, 3 runs of 3)', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const rules = ['punct.compound', 'punct.subordinate', 'punct.asyndetic-comma', 'punct.asyndetic-semicolon', 'punct.asyndetic-colon', 'punct.asyndetic-dash'];
    mountPunct(root, { texts: ['own-complex-1'], rules }, ctx);
    const ex = buildGapExercise(ann('own-complex-1'), { rules });
    const g = gapAt(ex, 'круглосуточно', 'операторы')!;
    click(root.querySelector(`[data-gap="${g.id}"]`));
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === '—'));
    click(button(root, 'Проверить'));
    click(root.querySelector(`[data-gap="${g.id}"]`));
    const detail = root.querySelector('.pf-detail')!.textContent!;
    expect(detail).toContain('Правило: тире в бессоюзном сложном предложении');
    expect(detail).not.toContain('Правило: запятая между частями бессоюзного');
  });

  it('takes a mark typed on a gap reached with Tab, without Enter (Andrey, Maxim)', () => {
    const root = document.createElement('div');
    document.body.append(root);
    mountPunct(root, { texts: ['own-intro-1'], rules: ['punct.intro'] }, ctx);
    const first = root.querySelector('[data-gap][tabindex="0"]') as HTMLElement;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: ',', bubbles: true, cancelable: true }));
    expect((root.querySelector(`[data-gap="${first.dataset.gap}"]`) as HTMLElement).textContent).toContain(',');
  });

  it('explains an extra mark with what the lesson says about places without a mark (Andrey, 3 runs of 3)', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const topic = TOPICS.find((t) => t.id === 'proofreader.punct-intro')!;
    mountPunct(root, { ...topic.trainer, texts: ['own-intro-1'] }, ctx);
    const ex = buildGapExercise(ann('own-intro-1'), topic.trainer);
    const g = gapAt(ex, 'Вдруг', 'в дверь')!;
    click(root.querySelector(`[data-gap="${g.id}"]`));
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === ','));
    click(button(root, 'Проверить'));
    click(root.querySelector(`[data-gap="${g.id}"]`));
    expect(root.querySelector('.pf-detail')!.textContent).toContain('вводными не бывают');
  });

  it('explains a colon before an apposition with the colon note of § 82, not the dash rule (Viktor)', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const topic = TOPICS.find((t) => t.id === 'proofreader.punct-detached')!;
    mountPunct(root, { ...topic.trainer, texts: ['chekhov-lady-1'] }, ctx);
    const ex = buildGapExercise(ann('chekhov-lady-1'), topic.trainer);
    const g = gapAt(ex, 'новое лицо', 'дама')!;
    click(root.querySelector(`[data-gap="${g.id}"]`));
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === ':'));
    click(button(root, 'Проверить'));
    click(root.querySelector(`[data-gap="${g.id}"]`));
    const detail = root.querySelector('.pf-detail')!.textContent!;
    expect(detail).toContain('Правило: двоеточие перед приложением');
    expect(detail).toContain('§ 82');
  });

  it('keeps one tab stop for the whole text', () => {
    const root = document.createElement('div');
    document.body.append(root);
    mountPunct(root, { texts: ['own-intro-1', 'own-intro-2'], rules: ['punct.intro'] }, ctx);
    expect([...root.querySelectorAll('[data-gap]')].filter((b) => b.getAttribute('tabindex') === '0')).toHaveLength(1);
  });
});

describe('timed page (interactives finding 2)', () => {
  it('has no reset that would reopen the page without the clock', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountProofPage(root, { timed: 300, text: 'chekhov-lady-1', mix: { 'punct-remove': 3, 'punct-insert': 1 } }, ctx);
    expect(button(root, 'Убрать все мои правки')).toBeUndefined();
    expect(root.querySelector('.pf-text')!.textContent).toContain('Начать вычитку на время');
    expect(root.querySelector('.pf-howto + .pf-howto')!.textContent).toContain('только в знаках препинания');
    m.dispose();
  });
});

describe('module check and English titles', () => {
  it('has ten questions, each with an alternate, and passes at 80 per cent', () => {
    expect(PUNCT_CHECK.id).toBe('proofreader.m4.check');
    expect(PUNCT_CHECK.tasks).toHaveLength(20);
    expect(new Set(PUNCT_CHECK.tasks.map((t) => (t as { pool?: string }).pool)).size).toBe(10);
    expect(PUNCT_CHECK.pass).toBe(0.8);
  });

  it('names the module’s texts in English in the English interface', () => {
    setLang('en');
    for (const id of new Set(TOPICS.flatMap((t) => t.trainer.texts ?? []).concat('own-practice-1', 'own-practice-2'))) {
      expect(textTitle(ann(id)), id).not.toMatch(/[а-яё]/i);
    }
  });
});
