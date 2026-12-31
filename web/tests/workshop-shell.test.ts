// @vitest-environment jsdom
// The generic workshop shell with a fake stage: start, parts, goals that tick
// from the stage's facts, the move to the next part, clickable commands and
// the recap. A new workshop needs only a stage and parts, so this is its contract.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bi, setLang } from '../src/core/i18n';
import { mountWorkshop } from '../src/engine/workshop/shell';
import type { GoalFacts, Stage, WorkshopDef, WorkshopWidget } from '../src/engine/workshop/types';

interface Facts extends GoalFacts { saved: boolean }

function fakeStage(state: { saved: boolean; typed: string[]; announced: string[]; disposed: number; shown?: (name: string) => void }): Stage<Facts> {
  let now = 1000;
  return {
    onFileShown: (cb) => { state.shown = cb; },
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
    // The part is complete, but it stays open so its answers remain visible; the way on is highlighted.
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('1. One');
    expect(root.querySelector('.cl-part-done')?.textContent).toContain('Every goal of this part is reached');
    const next = root.querySelector<HTMLButtonElement>('.cl-next')!;
    expect(next.classList.contains('primary')).toBe(true);
    await vi.advanceTimersByTimeAsync(4100);
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('1. One');
    next.click();
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('2. Recap');
    const recap = root.querySelector('.cl-recap')!.textContent!;
    expect(recap).toContain('Goals reached1 of 1');
    expect(recap).toContain('Time3 s');
    expect(recap).toContain('Lesson');
    m.dispose();
    expect(state.disposed).toBe(1);
  });

  it('shows the intro first, widgets, the answer on request, lab badges, the popover and the file drawer', async () => {
    vi.useFakeTimers();
    setLang('en');
    const state = { saved: false, typed: [] as string[], announced: [] as string[], disposed: 0 } as { saved: boolean; typed: string[]; announced: string[]; disposed: number; shown?: (name: string) => void };
    const seen: unknown[] = [];
    const live: WorkshopWidget = { widget: (ctx) => { ctx.subscribe((f) => seen.push(f)); return Object.assign(document.createElement('div'), { className: 'live-widget' }); } };
    const def: WorkshopDef<Facts> = {
      landing: { title: bi('Т', 'Title'), intro: bi('И', 'Intro'), note: bi('З', 'Note'), start: bi('Начать', 'Start'), learn: [bi('у', 'Learn one')], learnTitle: bi('У', 'You learn') },
      intro: { title: bi('Введение', 'Introduction'), body: [bi('ru', 'Read this first.')] },
      parts: [
        { id: 'one', title: bi('Один', 'One'), minutes: '0–5', body: [bi('ru', 'Run `save file` or `save nuke`.'), live], goals: [{ id: 'saved', text: bi('С', 'Save the file'), hint: bi('ru', 'The action is save.'), answer: bi('ru', '`save file`'), check: (f) => f.saved }] },
        { id: 'end', title: bi('Итог', 'Recap'), minutes: '5–6', body: [], goals: [] },
      ],
      stage: () => fakeStage(state),
      typeLabel: bi('Ввести', 'Type it'),
      goalsNote: bi('Цели', 'Goals tick themselves.'),
      recap: () => ({ rows: [], lessons: [] }),
      partKey: 'test.part2',
      describe: 'test',
      labCommands: { badge: bi('лаб', 'lab'), commands: { save: bi('ru', 'Saving is simulated here.') } },
      explain: (cmd) => cmd.split(' ').map((w, i) => ({ text: w, role: i ? 'arg' : 'program', note: bi('ru', `${w} means ${w}`) })),
      files: { 'a.yaml': { title: bi('a', 'a.yaml, line by line'), widget: { widget: () => Object.assign(document.createElement('div'), { className: 'file-widget' }) } } },
    };
    // jsdom has no layout, so scrolling the drawer into view is a no-op here.
    Element.prototype.scrollIntoView ??= () => {};
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountWorkshop(root, def);
    expect(root.querySelector('.cl-learn')?.textContent).toContain('Learn one');
    expect(root.querySelectorAll('.cl-plan li')).toHaveLength(2);
    root.querySelector<HTMLButtonElement>('.cl-start')!.click();
    await flush();
    // The intro is page 0, without minutes or goals.
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('Introduction');
    expect([...root.querySelectorAll('.cl-part-tab')].map((b) => b.textContent)).toEqual(['0', '1', '2']);
    expect(root.querySelector('.cl-goals')).toBeNull();
    root.querySelectorAll<HTMLButtonElement>('.cl-part-tab')[1]!.click();
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('1. One');
    expect(root.querySelector('.live-widget')).not.toBeNull();
    // Lab commands carry a badge; the popover lists each part of the command.
    const cmds = [...root.querySelectorAll<HTMLButtonElement>('.cl-steps > .cl-prose .cl-cmd')];
    expect(cmds.map((b) => b.dataset.lab ?? '')).toEqual(['1', '1']);
    expect(cmds[0]!.querySelector('.cl-lab-badge')?.textContent).toBe('lab');
    cmds[0]!.dispatchEvent(new FocusEvent('focus'));
    const pop = document.querySelector<HTMLElement>('.ws-pop')!;
    expect(pop.hidden).toBe(false);
    expect([...pop.querySelectorAll('dt')].map((d) => d.textContent)).toEqual(['save', 'file']);
    expect(pop.textContent).toContain('file means file');
    // The answer of a self-built goal opens only on request.
    root.querySelector<HTMLButtonElement>('.cl-goal')!.click();
    const answer = root.querySelector<HTMLElement>('.cl-answer')!;
    expect(answer.hidden).toBe(true);
    root.querySelector<HTMLButtonElement>('.cl-reveal')!.click();
    expect(answer.hidden).toBe(false);
    // Printing a known file opens its drawer; an unknown one does nothing.
    state.shown!('nope.yaml');
    expect(root.querySelector('.cl-drawer')).toBeNull();
    state.shown!('a.yaml');
    expect(root.querySelector('.cl-drawer .file-widget')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.cl-drawer-close')!.click();
    expect(root.querySelector('.cl-drawer')).toBeNull();
    // Live widgets hear the facts after each check.
    await vi.advanceTimersByTimeAsync(2100);
    expect(seen.length).toBeGreaterThan(0);
    m.dispose();
    root.remove();
  });

  it('shows a queue of the parts that have arrived and the next one once it arrives (C2 ticket labs)', async () => {
    vi.useFakeTimers();
    setLang('en');
    const state = { saved: false, typed: [] as string[], announced: [] as string[], disposed: 0 };
    let arrived = 1;
    const stage = { ...fakeStage(state), arrived: (i: number) => i < arrived };
    const def: WorkshopDef<Facts> = {
      landing: { title: bi('Т', 'Title'), intro: bi('И', 'Intro'), note: bi('З', 'Note'), start: bi('Начать', 'Start') },
      parts: [
        { id: 'one', title: bi('Один', 'First ticket'), minutes: '0–5', body: [], goals: [{ id: 'saved', text: bi('С', 'Save'), hint: bi('ru', 'Save it.'), check: (f) => f.saved }] },
        { id: 'two', title: bi('Два', 'Second ticket'), minutes: '5–9', body: [], goals: [{ id: 'never', text: bi('Н', 'Never'), hint: bi('ru', 'No.'), check: () => false }] },
      ],
      stage: () => stage,
      typeLabel: bi('Ввести', 'Type it'),
      goalsNote: bi('Цели', 'Goals tick themselves.'),
      recap: () => ({ rows: [], lessons: [] }),
      partKey: 'test.queue',
      describe: 'test',
      queue: { title: bi('О', 'Ticket queue'), open: bi('о', 'open'), closed: bi('з', 'closed'), waiting: bi('ж', 'The next ticket arrives soon.'), left: bi('е', 'Tickets still in the queue: {n}') },
    };
    const root = document.createElement('div');
    const m = mountWorkshop(root, def);
    root.querySelector<HTMLButtonElement>('.cl-start')!.click();
    await flush();
    const items = () => [...root.querySelectorAll('.cl-queue-item')].map((b) => b.textContent);
    expect(items()).toEqual(['1First ticketopen']);
    expect(root.querySelector('.cl-queue-note')?.textContent).toBe('Tickets still in the queue: 1');
    expect(root.querySelector('.cl-next')).toBeNull();
    state.saved = true;
    await vi.advanceTimersByTimeAsync(2100);
    expect(items()).toEqual(['1First ticketclosed']);
    expect(root.querySelector('.cl-queue-note')?.textContent).toBe('The next ticket arrives soon.');
    arrived = 2;
    await vi.advanceTimersByTimeAsync(2100);
    expect(items()).toEqual(['1First ticketclosed', '2Second ticketopen']);
    expect(root.querySelector('.cl-part-title')?.textContent).toBe('2. Second ticket');
    m.dispose();
  });
});
