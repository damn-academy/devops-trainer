// @vitest-environment jsdom
// The engine and layout findings of the persona pass of course C2 (round
// 29.12.2026, package fx-final, part UI): the reset buttons of a ticket lab,
// «Continue the lab» after a reload, the match list that shows its choice
// once, the tree model that keeps the order of teama after the ingress switch
// and opens its knobs on a phone, the goal of an answer field that ticks at
// once, the shared lesson page and the decision fields of the capacity lab.
// The layout checks that need a real browser are in e2e/c2-final-ui.spec.ts.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../src/core/i18n';

beforeEach(() => { localStorage.clear(); setLang('ru'); });

const src = (rel: string) => readFileSync(join(__dirname, '../src', rel), 'utf8');
const css = src;

describe('item 1: the reset buttons of a ticket lab', () => {
  it('name what each one resets, in both languages', () => {
    const s = src('engine/cozystack-kw/stage.ts');
    const r = src('engine/cozystack-kw/reset-confirm.ts');
    const labels = [
      /reset: bi\('([^']+)', '([^']+)'\)/.exec(r)!,
      ...[...s.matchAll(/reset: bi\('([^']+)', '([^']+)'\)/g)],
    ].map((m) => ({ ru: m[1], en: m[2] }));
    expect(labels.map((l) => l.ru)).toEqual(['Начать с чистой платформы', 'Начать открытое обращение заново', 'Повторить подготовку следующего обращения']);
    expect(labels.map((l) => l.en)).toEqual(['Start from a clean platform', 'Restart the open ticket', 'Retry preparing the next ticket']);
  });
  it('keeps a hidden reset box hidden: the box’s own display no longer overrides [hidden]', () => {
    expect(css('engine/cozystack-kw/stage.css')).toMatch(/\.ckl-reset-box\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
  });
  it('points the advice texts at the renamed buttons', () => {
    expect(src('engine/cozystack-kw/tickets.ts')).toContain('«Повторить подготовку следующего обращения»');
    expect(src('blocks/cozystack/c2/labs/tickets/rows.ts')).toContain('«Начать открытое обращение заново»');
    for (const f of ['engine/cozystack-kw/stage.ts', 'engine/cozystack-kw/tickets.ts', 'blocks/cozystack/c2/labs/tickets/rows.ts']) {
      expect(src(f)).not.toMatch(/«Начать обращение заново»|«Подготовить обращение заново»/);
    }
  });
});

describe('item 3: the lab card after a reload', () => {
  it('says «Продолжить лабораторную» for a lab started on a saved platform, and «Запустить» again after a reset', async () => {
    const { labStarted, markLabStarted, forgetStartedLabs } = await import('../src/engine/cozystack-kw/lab-types');
    const { mountCozyLab } = await import('../src/engine/cozystack-kw/lab');
    const lab = { id: 'c2.demo', title: { ru: 'Демо', en: 'Demo' }, intro: { ru: 'Текст.', en: 'Text.' }, parts: [] } as never;
    const ctx = { complete: () => {} } as never;
    const card = () => {
      const el = document.createElement('div');
      mountCozyLab(el, { lab: 'c2.demo' }, ctx, { 'c2.demo': lab });
      return el.querySelector('.ckl-card button.btn.primary')!.textContent;
    };
    expect(card()).toBe('Запустить лабораторную');
    markLabStarted('c2.demo', 'course');
    markLabStarted('c2.other', 'lab:c2.other');
    expect(labStarted('c2.demo')).toBe(true);
    expect(card()).toBe('Продолжить лабораторную');
    setLang('en');
    expect(card()).toBe('Continue the lab');
    forgetStartedLabs('course');
    expect(labStarted('c2.demo')).toBe(false);
    expect(labStarted('c2.other')).toBe(true);
    expect(card()).toBe('Start the lab');
  });
});

describe('item 6: the tree model of tenants', () => {
  it('keeps the order of teama on the step the ingress switch jumps to', async () => {
    const { treeScene } = await import('../src/blocks/cozystack/c0/m3/explainers/tree');
    const defaults = Object.fromEntries(treeScene.knobs!.map((k) => [k.id, k.default]));
    for (const order of ['micro', 'big']) {
      const p = { ...defaults, order, ingress: true, teamaCpu: 2 };
      const frames = treeScene.run(p as never, new Set());
      const at = treeScene.jump!({ kind: 'param', id: 'ingress', value: true }, frames, p as never)!;
      expect(frames[at].id).toBe('own-ingress');
      expect(frames[at].state.order).not.toBe('none');
    }
  });
  it('opens its folded knobs on a phone, because the lesson sends the learner to the ingress switch', async () => {
    const { treeScene } = await import('../src/blocks/cozystack/c0/m3/explainers/tree');
    expect(treeScene.compactPhone).toBe(true);
    expect(treeScene.controlsOpen).toBe(true);
  });
});

describe('item 8: the match question shows the choice once', () => {
  it('writes the chosen option whole into the face of its list, with no line under the list', async () => {
    const { mountQuiz } = await import('../src/engine/quiz/render');
    const item = {
      id: 'demo.match', kind: 'match', concepts: [], prompt: { ru: 'Сопоставьте.', en: 'Match.' },
      pairs: [
        { id: 'a', left: 'One or more dependencies are not ready', right: { ru: 'HelmRelease создан и ждёт первую неготовую запись своего `dependsOn`', en: 'x' } },
        { id: 'b', left: 'reconciliation succeeded', right: { ru: 'всё готово', en: 'y' } },
      ],
      explain: { ru: '.', en: '.' },
    };
    const root = document.createElement('div');
    document.body.append(root);
    mountQuiz(root, item as never, { context: 'lesson', feedback: true }, true);
    const sel = root.querySelector('select')!;
    expect(sel.closest('.q-pick')!.querySelector('.q-pick-face')!.textContent).toBe('— выберите —');
    sel.value = 'a';
    sel.dispatchEvent(new Event('change'));
    const face = sel.closest('.q-pick')!.querySelector('.q-pick-face')!;
    expect(face.textContent!.replace(/\s+/g, ' ')).toBe('HelmRelease создан и ждёт первую неготовую запись своего dependsOn');
    expect(face.querySelector('code')?.textContent).toBe('dependsOn');
    expect(face.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.q-selected')).toBeNull();
  });
});

describe('item 9: the goal of an answer field', () => {
  it('asks the steps panel to check the goals at once after a right answer', async () => {
    const { field, resetFields } = await import('../src/blocks/cozystack/c2/labs/field');
    resetFields();
    const w = field('demo/q', { ru: 'Сколько?', en: 'How many?' }, { accept: (v) => v === '1', right: { ru: 'Да.', en: 'Yes.' }, wrong: { ru: 'Нет.', en: 'No.' } });
    const checkNow = vi.fn();
    const el = w.widget({ type: () => {}, typeLabel: '', subscribe: () => {}, checkNow });
    const input = el.querySelector('input')!;
    const button = el.querySelector('button')!;
    input.value = '2'; button.click();
    expect(checkNow).not.toHaveBeenCalled();
    input.value = '1'; button.click();
    expect(checkNow).toHaveBeenCalledTimes(1);
  });
  it('runs a check at once when asked, besides the round every two seconds', () => {
    const s = src('engine/workshop/shell.ts');
    expect(s).toMatch(/checkNow: \(\) => checkNow\(\)/);
    expect(s).toMatch(/checkNow = runCheck;/);
  });
});

describe('item 10: the lesson page', () => {
  it('says that the folds «Подробнее» are not among the sections still to do', () => {
    const s = src('app/lesson.ts');
    expect(s).toContain('этот раздел можно пропустить: урок засчитывается и без него');
    expect(s).toContain('кроме свёрнутых под «Подробнее». Осталось пройти: ');
    expect(s).not.toContain('можно пропустить, урок засчитывается и без этого');
  });
});

describe('item 11: the decision fields of the capacity lab', () => {
  it('name the extra field in full and take input only when its decision is chosen', async () => {
    const { CAPACITY_PARTS, capacityStage } = await import('../src/blocks/cozystack/c2/sim/capacity');
    const stage = capacityStage(() => {}, CAPACITY_PARTS.flatMap((p) => p.goals.map((g) => g.id)));
    const root = stage.mount();
    document.body.append(root);
    await stage.attached();
    const nodes = root.querySelector<HTMLInputElement>('input[type=number]')!;
    expect(nodes.closest('label')!.textContent!.trim()).toBe('Сколько узлов:');
    expect(nodes.disabled).toBe(true);
    const radio = root.querySelector<HTMLInputElement>('input[name=csim-decision][value=nodes]')!;
    radio.checked = true;
    radio.dispatchEvent(new Event('change'));
    expect(nodes.disabled).toBe(false);
    const move = root.querySelector<HTMLInputElement>('input[name=csim-decision][value=move]')!;
    move.checked = true;
    move.dispatchEvent(new Event('change'));
    expect(nodes.disabled).toBe(true);
    root.remove();
  });
});
