// The quiz side of the C2 review round of 29.12.2026 (r06-quiz-exam.ru.md):
// kubectl's output flag in every form (ЗАД-11/2), the keys of the items whose
// second solution the review found (ЗАД-2/1, ЗАД-2/2, ЗАД-2/3, ЗАД-1/3).

import { describe, expect, it } from 'vitest';
import { gradeFill, sameCommand } from '../src/engine/quiz/grade';
import type { FillCommandItem, QuizItem } from '../src/core/types';
import { M5_FINAL_QUIZ } from '../src/blocks/cozystack/c2/m5/final';
import { IMAGES_QUIZ } from '../src/blocks/cozystack/c2/m5/l3-default-images';
import { RESTORE_QUIZ } from '../src/blocks/cozystack/c2/m6/l4-restore-deleted';
import { M11_FINAL_QUIZ } from '../src/blocks/cozystack/c2/m11/final';

describe('kubectl -o forms (ЗАД-11/2)', () => {
  it('takes -o=yaml, --output yaml, --output=yaml, -ojson as -o', () => {
    for (const v of ['kubectl get pods -o=yaml', 'kubectl get pods --output yaml', 'kubectl get pods --output=yaml', 'kubectl get pods -oyaml']) expect(sameCommand('kubectl get pods -o yaml', v)).toBe(true);
    expect(sameCommand('kubectl get pods -o json', 'kubectl get pods -ojson')).toBe(true);
    expect(sameCommand('kubectl get pods -o yaml', 'kubectl get pods -o json')).toBe(false);
  });
  it('grades a fill-command answer written with --output=yaml', async () => {
    const item = { id: 't', kind: 'fill-command', prompt: { ru: '', en: '' }, template: 'kubectl get tenants -n tenant-root ___', answers: ['-o yaml'], concepts: [] } as unknown as FillCommandItem;
    expect((await gradeFill(item, '--output=yaml')).correct).toBe(true);
    expect((await gradeFill(item, '-o=yaml')).correct).toBe(true);
  });
});

describe('keys of the module items with a second solution', () => {
  const find = (bank: QuizItem[], id: string) => bank.find((q) => q.id === id) as Record<string, unknown> | undefined;
  it('m5 c2-m5f-bug marks only the disabledPackages entry (ЗАД-2/1; stand-c2-2026-12-30/02)', () => {
    const q = find(M5_FINAL_QUIZ, 'cozy.q.c2-m5f-bug')!;
    expect(q.bug).toEqual([13]);
    expect(String(q.code).split('\n')[12]).toContain('- cozystack.nats-application');
  });
  it('m5 c2-img-adopt has one order: package, enable, adopt, import, check (ЗАД-2/2)', () => {
    const q = find(IMAGES_QUIZ, 'cozy.q.c2-img-adopt')!;
    expect((q.steps as { id: string }[]).map((s) => s.id)).toEqual(['pkg', 'enable', 'adopt', 'dv', 'check']);
  });
  it('m6 c2-rest-order has no step that could stand anywhere (ЗАД-2/3)', () => {
    const q = find(RESTORE_QUIZ, 'cozy.q.c2-rest-order')!;
    expect((q.steps as { id: string }[]).map((s) => s.id)).toEqual(['order', 'ready', 'restore', 'done', 'verify']);
  });
  it('m11 c2-m11f-match gives the volume pair a cause outside the operator’s reach (ЗАД-1/3)', () => {
    const q = find(M11_FINAL_QUIZ, 'cozy.q.c2-m11f-match')!;
    const pairs = q.pairs as { left: { ru: string } }[];
    expect(pairs.some((p) => p.left.ru.includes('LINSTOR не находит места'))).toBe(true);
  });
});
