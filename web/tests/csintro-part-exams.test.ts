// @vitest-environment jsdom
// The part exams of csintro built in package w5 (blocks/csintro/exams/):
// the typed numbers of part 1 are recomputed here (overflow, notations,
// two's complement, Huffman lengths, the Hamming position), the UTF-8
// options are encoded again, the circuit tables have exactly one choice of
// gates, the correct options are never the unique longest, and every part
// exam is shown on the course page after the module that closes its part.
// Code tasks and "what will it print" items are run on real Python by
// tests/csintro-content.test.ts.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Exam, MathItem, McqItem, QuizItem } from '../src/core/types';
import { PART1_QUIZ, PART1_TABLES } from '../src/blocks/csintro/exams/part1';
import { PART_EXAM_AFTER } from '../src/blocks/csintro/exams/index';

const item = (id: string) => PART1_QUIZ.find((q) => q.id === `csintro.exam.part1.${id}`)!;
const value = (id: string) => (item(id) as MathItem).spec!;
const correct = (q: QuizItem) => (q as McqItem).options.find((o) => o.correct)!.text as string;

describe('part 1 numbers', () => {
  it('the overflows drop the carry out of the register', () => {
    expect(value('overflow-a')).toMatchObject({ type: 'number', value: String((200 + 90) % 256) });
    expect(value('overflow-b')).toMatchObject({ type: 'number', value: String((50 + 20) % 64) });
  });
  it('the notations and two’s complement', () => {
    expect(value('conv-a')).toMatchObject({ value: String(0x3f) });
    expect(value('conv-b')).toMatchObject({ value: String(0b101101) });
    expect(value('twos-a')).toMatchObject({ value: String(0b11111010 - 256) });
    expect(correct(item('twos-b'))).toBe((256 - 20).toString(2).padStart(8, '0'));
  });
  it('the UTF-8 bytes are what an encoder gives', () => {
    const hex = (s: string) => [...new TextEncoder().encode(s)].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    expect(correct(item('utf8-a'))).toBe(hex('Ω'));
    expect(correct(item('utf8-b'))).toBe(hex('₸'));
  });
  it('the Huffman length is the sum of the merged weights', () => {
    const total = (w: number[]) => { const h = [...w]; let t = 0; while (h.length > 1) { h.sort((a, b) => a - b); const s = h.shift()! + h.shift()!; t += s; h.push(s); } return t; };
    expect(value('huff-a')).toMatchObject({ value: String(total([10, 5, 3, 2])) });
    expect(value('huff-b')).toMatchObject({ value: String(total([7, 6, 4, 2, 1])) });
  });
  it('the Hamming position is the syndrome of the received word', () => {
    const syndrome = (w: string) => [1, 2, 4].reduce((s, p) => s + ([...w].filter((b, i) => (i + 1) & p && b === '1').length % 2 ? p : 0), 0);
    expect(value('ham-a')).toMatchObject({ value: String(syndrome('1011110')) });
    expect(value('ham-b')).toMatchObject({ value: String(syndrome('0011100')) });
  });
  it('each circuit table has exactly one choice of gates, the one in the answer', () => {
    const G: Record<string, (a: number, b: number) => number> = { and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b, nand: (a, b) => 1 - (a & b) };
    const column = (g: string[]) => [...Array(8).keys()].map((i) => G[g[2]](G[g[0]]((i >> 2) & 1, (i >> 1) & 1), G[g[1]]((i >> 1) & 1, i & 1))).join('');
    const names = Object.keys(G);
    for (const v of PART1_TABLES) {
      const fits = names.flatMap((a) => names.flatMap((b) => names.map((c) => [a, b, c]))).filter((g) => column(g) === v.column);
      expect(fits, v.id).toEqual([v.answer]);
    }
  });
});

describe('part exams', () => {
  const exams = ['csintro.exam.part1', 'csintro.exam.part2', 'csintro.exam.part3', 'csintro.exam.part4', 'csintro.exam.part5'].map((id) => registry.exams.get(id) as Exam);
  it('are registered, weigh 100 with the critical tasks needed to pass', () => {
    for (const e of exams) {
      expect(e, e?.id).toBeTruthy();
      const pools = new Map<string, number>();
      for (const t of e.tasks) pools.set(t.pool ?? t.id, t.weight);
      const sum = [...pools.values()].reduce((a, b) => a + b, 0);
      expect(sum, e.id).toBe(100);
      const critical = new Map(e.tasks.filter((t) => t.critical).map((t) => [t.pool ?? t.id, t.weight]));
      expect(sum - [...critical.values()].reduce((a, b) => a + b, 0), e.id).toBeLessThan(100 * e.pass);
    }
  });
  it('are shown after the module that closes their part', () => {
    const modules = registry.blocks.get('csintro')!.modules!;
    for (const [n, id] of Object.entries(PART_EXAM_AFTER)) expect(modules.find((m) => m.title.en.startsWith(`Module ${n}. `))?.partExam, id).toBe(id);
  });
  it('never make the correct option the unique longest one', () => {
    const issues: string[] = [];
    for (const e of exams) for (const t of e.tasks) {
      if (t.kind !== 'quiz' || !('options' in t.item) || !t.item.options) continue;
      const len = t.item.options.map((o) => (typeof o.text === 'string' ? o.text : o.text.ru).length);
      const c = t.item.options.findIndex((o) => o.correct);
      if (len[c] === Math.max(...len) && len.filter((x) => x === len[c]).length === 1) issues.push(t.item.id);
    }
    expect(issues).toEqual([]);
  });
});

describe('the final project', () => {
  it('counts one project lesson of the four in the course total', async () => {
    const { courseTotal } = await import('../src/app/course-page');
    const m24 = registry.blocks.get('csintro')!.modules!.find((m) => m.chooseOne)!;
    const all = courseTotal([{ lessons: m24.lessons }])!.lessons;
    const one = courseTotal([m24])!.lessons;
    const projects = m24.lessons.filter((id) => registry.lessons.get(id)!.tier === 'plus');
    expect(projects.length).toBe(4);
    expect(all - one).toBe(projects.slice(1).reduce((s, id) => s + (registry.lessons.get(id)!.minutes ?? 0), 0));
  });
});
