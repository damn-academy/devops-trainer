// Learner reports of 13–14 December 2026: one check per fixed report.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { DocsSection, FillCommandItem, Lesson, McqItem, TerminalSection } from '../src/core/types';
import { gradeFill, gradeMcq } from '../src/engine/quiz/grade';
import { createSimMachine } from '../src/engine/terminal/shell';

const lesson = (id: string) => registry.lessons.get(id) as Lesson;
const ru = (x: unknown) => (x as { ru: string }).ru;
const en = (x: unknown) => (x as { en: string }).en;

describe('reports of 13–14.12.2026', () => {
  it('Little’s law card gets fresh numbers that still grade right', () => {
    const item = registry.quiz.get('method.q.little-calc') as McqItem;
    expect(item.vary).toBeTypeOf('function');
    const prompts = new Set<string>();
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 60; i++) {
      const v = { ...item, ...item.vary!(random) };
      prompts.add(ru(v.prompt));
      const [wip, th] = ru(v.prompt).match(/\d+/g)!.map(Number);
      const right = v.options.find((o) => o.correct)!;
      expect(ru(right.text)).toMatch(new RegExp(`^${wip / th}\\u00a0(день|дня|дней)$`));
      expect(gradeMcq(v, right.id).correct).toBe(true);
      for (const o of v.options.filter((x) => !x.correct)) expect(gradeMcq(v, o.id).correct).toBe(false);
      expect(new Set(v.options.map((o) => ru(o.text))).size).toBe(3);
      expect(ru(v.prompt)).not.toMatch(/\b([5-9]|\d*[05-9]) карточки|\b[2-4] карточек/);
      expect(en(v.prompt)).toContain(`${wip} cards`);
    }
    expect(prompts.size).toBeGreaterThan(10);
  });

  it('a command line with a prompt sign or non-breaking spaces is graded as typed in a shell', async () => {
    const item = registry.quiz.get('orient.q.fill-echo') as FillCommandItem;
    for (const a of ['echo hello > hello.txt', '$ echo hello > hello.txt', 'echo hello > hello.txt']) expect((await gradeFill(item, a)).correct, a).toBe(true);
    expect((await gradeFill(item, 'echo hello')).correct).toBe(false);
  });

  it('the size task of linux.manual does not show the flag it asks to find', () => {
    const s = lesson('linux.manual').sections.find((x) => x.id === 'find-size') as DocsSection & { terminal: { task: { chips?: string } } };
    expect(s.terminal.task.chips).toBe('ls /srv/logs');
  });

  it('every `man N page` that linux.manual names opens on the simulated machine', async () => {
    const text = JSON.stringify(lesson('linux.manual').sections) + JSON.stringify(registry.quiz.get('linux.q.man-sections'));
    const calls = [...new Set([...text.matchAll(/man (\d) ([a-z][\w.-]*)/g)].map((m) => `man ${m[1]} ${m[2]}`))];
    expect(calls).toEqual(expect.arrayContaining(['man 5 crontab', 'man 7 hier']));
    const m = await createSimMachine({});
    for (const c of [...calls, 'man 5 passwd', 'man 5 group', 'man 8 useradd', 'man 8 mount']) expect((await m.exec(c)).exit, c).toBe(0);
    expect((await m.exec('man crontab')).exit).toBe(0);
    expect((await m.exec('man -k crontab')).out).toContain('crontab (5)');
  });

  it('linux.manual explains volume 1 and volume 8 by examples', () => {
    const body = JSON.stringify(lesson('linux.manual').sections.find((x) => x.id === 'anatomy-text'));
    for (const word of ['useradd', 'mount', '`root`']) expect(body).toContain(word);
  });

  it('the app logs task of linux.paths says the logs have a directory of their own', async () => {
    const s = lesson('linux.paths').sections.find((x) => x.id === 'lab') as TerminalSection;
    const task = s.tasks.find((x) => x.id === 'logs')!;
    expect(ru(task.prompt)).toContain('в отдельном каталоге внутри него');
    expect(en(task.prompt)).toContain('a directory of their own');
    const m = await createSimMachine(s.setup);
    for (const c of ['cd /', 'cd var/log/', 'cd app']) expect((await m.exec(c)).exit, c).toBe(0);
    expect((await m.facts()).cwd).toBe('/var/log/app');
  });
});
