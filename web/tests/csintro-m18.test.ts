// Module 18 of csintro: the carousel model gives the response times the
// lesson and the quiz state, the layers scene opens on a frame that already
// shows the request, and every Linux task of the lessons and the exam is
// judged by its probe: it passes on the facts a solved machine reports and
// fails on those of an untouched one. The probe commands themselves were run
// in a shell in the pod (log-w4-a.md, «Проверки»).

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import type { Facts } from '../src/core/types';
import { carouselFrames, roundRobin } from '../src/blocks/csintro/m18/models/carousel';
import { layersFrames } from '../src/blocks/csintro/m18/models/layers';
import { FILES_LAB, KERNEL_LAB, PROC_LAB } from '../src/blocks/csintro/m18/labs';
import { EXAM_BOX, EXAM_LAB, EXAM_M18 } from '../src/blocks/csintro/m18/exam';

const facts = (reach: Record<string, number>): Facts => ({ reach: Object.fromEntries(Object.entries(reach).map(([k, exit]) => [k, { exit, out: '' }])) }) as unknown as Facts;

describe('the carousel', () => {
  it('the editor waits longer with a longer quantum and with more jobs', () => {
    const r = (q: number, bg: number, disk = true) => roundRobin(q, bg, disk).response!;
    expect(r(10, 2)).toBeLessThan(r(50, 2));
    expect(r(50, 2)).toBeLessThan(r(200, 2));
    expect(r(50, 0)).toBeLessThan(r(50, 4));
    // Music alone, quantum 50: the key comes at 5 ms inside music's slot, which ends at 50.
    expect(r(50, 0, false)).toBe(45);
    // Four jobs and music, 200 ms: music's slot ends at 200, then four jobs ahead and the download is on the disk.
    expect(r(200, 4)).toBeGreaterThan(900);
  });
  it('the download leaves the queue while it waits for the disk', () => {
    const { slots } = roundRobin(50, 2, true);
    const i = slots.findIndex((s) => s.who === 'download');
    expect(slots[i + 1].queue).not.toContain('download');
    expect(slots[i + 1].waiting).toContain('download');
  });
  it('frame 0 already shows a program on the processor', () => {
    const f = carouselFrames({ quantum: '50', bg: '2', disk: true });
    expect(f.length).toBeGreaterThan(4);
    expect(f[0].state.slots[0].who).toBe('music');
    expect(f.some((x) => x.focus === 'editor')).toBe(true);
  });
});

describe('the layers', () => {
  it('opens on the request and the missing file fails in the kernel', () => {
    const ok = layersFrames({ what: 'read' }, new Set());
    expect(ok.length).toBeGreaterThan(3);
    const broken = layersFrames({ what: 'read' }, new Set(['nofile']));
    expect(JSON.stringify(broken)).toContain('Errno 2');
  });
});

describe('Linux tasks are judged by their probes', () => {
  const labs = { KERNEL_LAB, PROC_LAB, FILES_LAB, EXAM_LAB };
  for (const [name, lab] of Object.entries(labs))
    it(`${name}: every task has its probe, passes when solved and fails on an untouched machine`, () => {
      const ids = new Set((lab.probes ?? []).map((p) => p.id));
      for (const t of lab.tasks) {
        expect(ids.has(t.id), `${t.id} probe`).toBe(true);
        const solved = Object.fromEntries([...ids].map((id) => [id, id === t.id ? 0 : 1]));
        const untouched = Object.fromEntries([...ids].map((id) => [id, 1]));
        expect(evaluateCheck(t.check, facts(solved)).pass, `${t.id} solved`).toBe(true);
        expect(evaluateCheck(t.check, facts(untouched)).pass, `${t.id} untouched`).toBe(false);
      }
    });
  it('the exam tasks of kind real are the lab goals on the exam machine', () => {
    const real = EXAM_M18.tasks.filter((t) => t.kind === 'real' && t.real?.goals?.some((g) => g.on === EXAM_BOX));
    expect(real.length).toBe(6);
    for (const t of real) expect(EXAM_LAB.tasks.some((g) => g.id === t.id), t.id).toBe(true);
  });
  it('targeted hints fire on the expected mistake', () => {
    const k = KERNEL_LAB.tasks[0];
    expect(evaluateCheck(k.check, facts({ kernel: 1, 'kernel-all': 0 })).say).toBeTruthy();
  });
});
