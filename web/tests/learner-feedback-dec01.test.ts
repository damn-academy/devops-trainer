// @vitest-environment jsdom
// Learner reports of 01.12.2026: "My messages" lists threads by date, newest
// first, as numbered rows that open into the whole conversation; the streams
// task names its log file and line format; three quiz items and the
// permissions diagram say what they rely on.

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Follow } from '../src/engine/feedback/threads';
import { registry } from '../src/core/registry';
import { setLang, t } from '../src/core/i18n';
import '../src/blocks/linux';

const saved: Follow[] = [];
vi.mock('../src/engine/feedback/threads', async (orig) => {
  const real = await orig<typeof import('../src/engine/feedback/threads')>();
  return { ...real, follows: async () => saved.map(f => ({ ...f })), saveFollow: async () => {}, checkThreads: async () => {} };
});

const thread = (received: string, replies: Follow['thread'] extends infer T ? T extends { replies: infer R } ? R : never : never = []) =>
  ({ status: 'fixed', fixedBuild: '', fixedAt: '', received, merged: false, replies });

afterEach(() => { document.body.replaceChildren(); saved.length = 0; setLang('ru'); });

describe('My messages', () => {
  it('numbers threads by sending time and shows the newest first, folded', async () => {
    setLang('ru');
    // Keys are random ids, so the stored order says nothing about dates.
    saved.push(
      { id: 'b', token: 't', message: 'второе', type: 'report', context: { lesson: 'linux.permissions' }, time: '2026-12-01T17:00:00Z' },
      { id: 'a', token: 't', message: 'первое\nдальше', type: 'report', context: {}, thread: thread('2026-11-20T10:00:00Z', [{ id: 'r', author: 'author', message: 'ответ', time: '2026-11-21T10:00:00Z' }]) },
      { id: 'c', token: 't', message: 'третье', type: 'report', context: {}, time: '2026-12-01T18:00:00Z' },
    );
    const { messagesPage } = await import('../src/engine/feedback/messages');
    const page = messagesPage();
    document.body.append(page.el);
    await vi.waitFor(() => expect(page.el.querySelectorAll('details.feedback-thread')).toHaveLength(3));
    const rows = [...page.el.querySelectorAll('details.feedback-thread')] as HTMLDetailsElement[];
    expect(rows.map(r => r.querySelector('.feedback-row-n')!.textContent)).toEqual(['№ 3', '№ 2', '№ 1']);
    expect(rows.map(r => r.querySelector('.feedback-row-topic')!.textContent)).toEqual(['третье', t(registry.lessons.get('linux.permissions')!.title), 'первое']);
    expect(rows.every(r => !r.open)).toBe(true);
    expect(rows[2].textContent).toContain('ответ');
    page.dispose?.();
  });
});

describe('lesson texts', () => {
  const quiz = (id: string) => JSON.stringify(registry.quiz.get(id));
  it('the streams task names the log file and its line format', () => {
    const lesson = registry.lessons.get('linux.streams')!;
    const lab = lesson.sections.find(s => s.id === 'lab') as { tasks: { id: string; prompt: unknown }[] };
    const prompt = JSON.stringify(lab.tasks.find(x => x.id === 'top')!.prompt);
    expect(prompt).toContain('~/access.log');
    expect(prompt).toContain('10.0.0.7 POST /orders 500');
  });
  it('quiz items give what they rely on and say where things are', () => {
    expect(quiz('linux.q.umask')).toContain('666');
    expect(quiz('linux.q.passwd-x')).toContain('В файле /etc/shadow');
    expect(quiz('linux.q.path-replace')).toContain('записала в PATH один каталог');
  });
  it('the permissions diagram introduces eve', () => {
    expect(JSON.stringify(registry.lessons.get('linux.permissions'))).toContain('eve, который не владеет файлом');
  });
});
