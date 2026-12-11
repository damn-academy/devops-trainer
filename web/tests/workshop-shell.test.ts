// @vitest-environment jsdom
// The generic workshop shell with a fake stage: start, parts, goals that tick
// from the stage's facts, the move to the next part, clickable commands and
// the recap. A new workshop needs only a stage and parts, so this is its contract.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bi, setLang } from '../src/core/i18n';
import { mountWorkshop } from '../src/engine/workshop/shell';
import type { GoalFacts, Stage, WorkshopDef } from '../src/engine/workshop/types';

interface Facts extends GoalFacts { saved: boolean }

function fakeStage(state: { saved: boolean; typed: string[]; announced: string[]; disposed: number }): Stage<Facts> {
  let now = 1000;
  return {
    async boot(status) { status('booting'); },
    mount: () => Object.assign(document.createElement('div'), { className: 'fake-stage' }),
    async attached() {},
    async facts(done) { return { done, now, saved: state.saved }; },
    clock: () => (now += 1000),
    isCommand: (code) => code.startsWith('save'),
    type: (cmd) => { state.typed.push(cmd); },
    announce: (goal) => { state.announced.push(goal); },
    dispose: () => { state.disposed++; },
  };
}

const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

afterEach(() => {
  vi.useRealTimers();
  setLang('ru');
});

describe('workshop shell', () => {
  it('runs parts on a stage and ticks goals from its facts', async () => {
    vi.useFakeTimers();
    setLang('en');
    const state = { saved: false, typed: [] as string[], announced: [] as string[], disposed: 0 };
    const def: WorkshopDef<Facts> = {
      landing: { title: bi('Т', 'Title'), intro: bi('И', 'Intro'), note: bi('З', 'Note'), start: bi('Начать', 'Start') },
      parts: [
        { id: 'one', title: bi('Один', 'One'), minutes: '0–5', body: [bi('ru', 'Run `save file` now, not `other`.')], goals: [{ id: 'saved', text: bi('Сохранить', 'Save the file'), hint: bi('ru', 'Use `save file`.'), check: (f) => f.saved }] },
        { id: 'end', title: bi('Итог', 'Recap'), minutes: '5–6', body: [], goals: [] },
      ],
      stage: () => fakeStage(state),
      typeLabel: bi('Ввести', 'Type it'),
      goalsNote: bi('Цели', 'Goals tick themselves.'),
      recap: () => ({ rows: [[bi('Время', 'Time'), '3 s']], lessons: [[bi('Урок', 'Lesson'), bi('Текст', 'Text')]] }),
      partKey: 'test.part',
      describe: 'test',
    };
    const root = document.createElement('div');
    const m = mountWorkshop(root, def);
    expect(root.querySelector('h1')?.textContent).toBe('Title');
    root.querySelector<HTMLButtonElement>('.cl-start')!.click();
    await flush();
    expect(root.querySelector('.fake-stage')).not.toBeNull();
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('1. One');
    const cmds = [...root.querySelectorAll<HTMLButtonElement>('.cl-cmd')];
    // One in the part's text and one in the goal's hint; `other` is not a command.
    expect(cmds.map((b) => b.textContent)).toEqual(['save file', 'save file']);
    expect(cmds[0]!.title).toBe('Type it');
    cmds[0]!.click();
    expect(state.typed).toEqual(['save file']);

    state.saved = true;
    await vi.advanceTimersByTimeAsync(2100);
    expect(state.announced).toEqual(['Save the file']);
    // The part is complete, so the shell moved to the recap.
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('2. Recap');
    const recap = root.querySelector('.cl-recap')!.textContent!;
    expect(recap).toContain('Goals reached1 of 1');
    expect(recap).toContain('Time3 s');
    expect(recap).toContain('Lesson');
    m.dispose();
    expect(state.disposed).toBe(1);
  });
});
