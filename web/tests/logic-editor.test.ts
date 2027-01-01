// @vitest-environment jsdom
// The circuit editor of the logic engine (engine/logic/editor) and what it
// added to the engine: the lamp and switch-mode checks (relay keys of
// module 1), the virtual VGA monitor, the worker requests of the views
// (table, trace, analyze, vga, switches), the editing model, and the widget
// itself — it opens with a running demo, guides the first touch, builds a
// circuit from the keyboard path and completes the section on a passed check.

import { describe, expect, it, vi } from 'vitest';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { checkChip } from '../src/engine/logic/spec';
import { SwitchSim } from '../src/engine/logic/switch';
import { flatten } from '../src/engine/logic/flatten';
import { mapLibrary } from '../src/engine/logic/chip';
import { VgaMonitor, VGA_MODES, vgaTotal } from '../src/engine/logic';
import { localPort, LogicClient, registerSpecs, type TableRow, type TraceResult, type AnalyzeResult } from '../src/engine/logic/worker';
import { EditModel, describe as describeCircuit } from '../src/engine/logic/editor/model';
import { COURSE_DEMOS, COURSE_SPECS, findDemo } from '../src/engine/logic/editor/course';
import { andKeysSpec, orKeysSpec, M01_AND_START } from '../src/blocks/arch/m01/logic-specs';
import { NAND3_REF } from '../src/blocks/arch/m04/logic-specs';
import { mountLogicEditor } from '../src/engine/logic/editor/widget';
import type { ChipSpec } from '../src/engine/logic/spec';
import type { CircuitFile } from '../src/engine/logic/types';
import type { VgaReport } from '../src/engine/logic/vga';
import { setLang } from '../src/core/i18n';

const lib = mapLibrary([]);

/** Buttons A and B, two keys in series (AND) or in parallel (OR), a battery and a lamp. */
function keys(kind: 'and' | 'or'): CircuitFile {
  const f = structuredClone(M01_AND_START);
  const d = f.chips[0];
  d.parts.push(part('k1', 'nmos', { x: 300, y: 100 }), part('k2', 'nmos', { x: 300, y: 220 }));
  d.wires.push(['a', 'k1.g'], ['b', 'k2.g'], ['bat.y', 'k1.a']);
  if (kind === 'and') d.wires.push(['k1.b', 'k2.a'], ['k2.b', 'l1.a']);
  else d.wires.push(['bat.y', 'k2.a'], ['k1.b', 'l1.a'], ['k2.b', 'l1.a']);
  return f;
}

describe('relay keys: the lamp and switch-mode checks', () => {
  it('a lamp with no path to power is dark, not holding charge', () => {
    const sim = new SwitchSim(flatten(keys('and'), { library: lib }));
    sim.set('a', 1); sim.set('b', 0); sim.settle();
    expect(sim.get('lamp')).toEqual({ v: 0, d: 1 });
    expect(sim.devices()).toContainEqual({ part: 'l1', type: 'lamp', on: false });
    sim.set('b', 1); sim.settle();
    expect(sim.get('lamp')).toEqual({ v: 1, d: 1 });
  });

  it('checks keys in switch mode: series passes AND, parallel passes OR, each fails the other', () => {
    expect(checkChip(keys('and'), 'and-keys', andKeysSpec, { library: lib }).pass).toBe(true);
    expect(checkChip(keys('or'), 'and-keys', orKeysSpec, { library: lib }).pass).toBe(true);
    const bad = checkChip(keys('or'), 'and-keys', andKeysSpec, { library: lib });
    expect(bad.pass).toBe(false);
    expect(bad.mismatch?.message.ru).toMatch(/При a = 1, b = 0 ваш выход lamp равен 1, а по условию должен быть 0/);
    // The start circuit, with no keys, fails with a sentence, not an exception.
    expect(checkChip(M01_AND_START, 'and-keys', andKeysSpec, { library: lib }).pass).toBe(false);
  });

  it('registers the course specs and demos from logic-specs files', () => {
    expect(COURSE_SPECS.map((s) => s.id)).toEqual(expect.arrayContaining(['arch.m01.and-keys', 'arch.m01.or-keys']));
    expect(COURSE_DEMOS.map((d) => d.id)).toContain('arch.m01.one-key');
    expect(findDemo('full-adder')?.mode).toBe('event');
  });
});

describe('virtual VGA monitor', () => {
  const feed = (mon: VgaMonitor, frames: number, opts: { sync?: number; invert?: boolean; pattern?: (x: number, y: number) => number } = {}) => {
    const m = mon.mode;
    const H = vgaTotal(m.h); const V = vgaTotal(m.v);
    for (let f = 0; f < frames; f++) {
      for (let line = 0; line < V; line++) {
        for (let k = 0; k < H; k++) {
          const hsOn = k < (opts.sync ?? m.h.sync);
          const vsOn = line < m.v.sync;
          const x = k - m.h.sync - m.h.back; const y = line - m.v.sync - m.v.back;
          const vis = x >= 0 && x < m.h.visible && y >= 0 && y < m.v.visible;
          const lvl = (on: boolean) => (on !== !!opts.invert ? m.active : 1 - m.active);
          mon.sample(lvl(hsOn), lvl(vsOn), vis ? (opts.pattern ?? ((a, b) => (a + b) & 1))(x, y) : 0);
        }
      }
    }
  };

  it('locks on a correct signal, places the picture and gives a stable frame hash', () => {
    const mon = new VgaMonitor('course-32x24');
    feed(mon, 3);
    const r = mon.report();
    expect(r.status).toBe('locked');
    expect(r.measured).toEqual({ line: 40, hsync: 4, frame: 28, vsync: 2 });
    expect(r.frames).toBeGreaterThanOrEqual(1);
    expect(r.px[0]).toBe(0);
    expect(r.px[1]).toBe(1);
    expect(r.px[32]).toBe(1);
    const h1 = r.hash;
    feed(mon, 1);
    expect(mon.report().hash).toBe(h1);
    const other = new VgaMonitor('course-32x24');
    feed(other, 3, { pattern: (x) => (x < 16 ? 1 : 0) });
    expect(other.report().hash).not.toBe(h1);
  });

  it('explains a wrong sync width, an inverted polarity and no signal', () => {
    const wrong = new VgaMonitor('course-32x24');
    feed(wrong, 2, { sync: 6 });
    expect(wrong.report().status).toBe('out-of-range');
    expect(wrong.report().message?.ru).toMatch(/синхроимпульс длится 6 тактов/);
    const inv = new VgaMonitor('course-32x24');
    feed(inv, 2, { invert: true });
    expect(inv.report().message?.ru).toMatch(/полярность/);
    const none = new VgaMonitor('course-32x24');
    for (let i = 0; i < 100; i++) none.sample(1, 1, 0);
    expect(none.report().status).toBe('no-signal');
    expect(VGA_MODES.find((m) => m.id === '640x480')).toMatchObject({ h: { visible: 640, front: 16, sync: 96, back: 48 }, v: { visible: 480, front: 10, sync: 2, back: 33 } });
  });
});

describe('worker requests of the views', () => {
  const client = () => {
    const c = new LogicClient(localPort());
    return async <T>(req: Record<string, unknown>) => { const r = await c.call(req as never); if (!r.ok) throw new Error(JSON.stringify(r.error)); return r.result as T; };
  };

  it('table, trace and analyze on a full adder; each port has its own simulation', async () => {
    const call = client();
    const other = client();
    const fa = findDemo('full-adder')!.file;
    await call({ type: 'load', file: fa, mode: 'event', trace: true });
    await other({ type: 'load', file: M01_AND_START, mode: 'switch' });
    const rows = await call<TableRow[]>({ type: 'table', spec: 'full-adder' });
    expect(rows).toHaveLength(8);
    expect(rows.every((r) => r.want && r.got.s.v === r.want.s && r.got.cout.v === r.want.cout)).toBe(true);
    await call({ type: 'set', values: { a: 1 } });
    const tr = await call<TraceResult>({ type: 'trace' });
    const sNet = tr.ports.find((p) => p.name === 's')!.net;
    expect(tr.log.some((e) => e.net === sNet && e.v === 1)).toBe(true);
    expect(tr.now).toBeGreaterThan(0);
    const an = await call<AnalyzeResult>({ type: 'analyze' });
    expect(an.parts).toBeGreaterThan(0);
    expect(an.depth).toBeGreaterThanOrEqual(2);
    expect(an.path.length).toBeGreaterThan(0);
    const read = await call<{ values: Record<string, unknown> }>({ type: 'read', names: ['s', 'no.such'] });
    expect(Object.keys(read.values)).toEqual(['s']);
    const sw = await other<{ switches: unknown[] }>({ type: 'switches' });
    expect(sw.switches).toEqual([]);
  });

  it('drives the virtual monitor from a scan generator chip through the vga request', async () => {
    // A behavioural scan generator of the 32 × 24 course mode: counters of pixels and lines.
    const m = VGA_MODES.find((x) => x.id === 'course-32x24')!;
    const H = vgaTotal(m.h); const V = vgaTotal(m.v);
    const scan: ChipSpec & { builtin: boolean } = {
      id: 'test.scan32', builtin: true, inputs: [{ name: 'clk' }], outputs: [{ name: 'hs' }, { name: 'vs' }, { name: 'c' }], clock: 'clk', state: 2,
      comb(_i, o, s) {
        const k = s[0]; const line = s[1];
        o[0] = k < m.h.sync ? 0 : 1; o[1] = line < m.v.sync ? 0 : 1;
        const x = k - m.h.sync - m.h.back; const y = line - m.v.sync - m.v.back;
        o[2] = x >= 0 && x < m.h.visible && y >= 0 && y < m.v.visible && x === y ? 1 : 0;
      },
      tick(_i, s) { s[0] = (s[0] + 1) % H; if (s[0] === 0) s[1] = (s[1] + 1) % V; },
    };
    registerSpecs([scan]);
    const call = client();
    const f = circuit('top', chipDef('top', ['clk'], [], [part('g', 'chip:test.scan32'), part('mon', 'vga')], 'clk g.clk; g.hs mon.hs; g.vs mon.vs; g.c mon.c'));
    await call({ type: 'load', file: f, mode: 'cycle' });
    const r = await call<VgaReport>({ type: 'vga', part: 'mon', mode: 'course-32x24', n: H * V * 3 });
    expect(r.status).toBe('locked');
    expect(r.frames).toBeGreaterThanOrEqual(1);
    // The diagonal: the colour sample for (x, y) is placed where x === y (one clock of register delay shifts it by one pixel).
    const lit = [...r.px.keys()].filter((i) => r.px[i]);
    expect(lit.length).toBeGreaterThanOrEqual(20);
  });
});

describe('editing model', () => {
  it('connects, refuses width mismatches and two outputs, keeps fixed parts, describes the circuit in text', () => {
    setLang('ru');
    const m = new EditModel(structuredClone(M01_AND_START), 'keys');
    const k = m.add('nmos');
    expect(k.id).toBe('k1');
    expect(m.candidates('k1.g').map((p) => p.ep)).toEqual(expect.arrayContaining(['a', 'b']));
    expect(m.connect('a', 'k1.g').ok).toBe(true);
    expect(m.connect('a', 'k1.g').ok).toBe(false);
    expect(m.remove('bat').ok).toBe(false);
    expect(m.remove('bat').message.ru).toMatch(/входит в условие задания/);
    const g = new EditModel(circuit('t', chipDef('t', ['x:4'], ['y'], [], [])));
    const and = g.add('and');
    expect(g.connect('x', `${and.id}.a`).message.ru).toMatch(/4 бит.*1/);
    const n = g.add('not');
    expect(g.connect(`${and.id}.y`, `${n.id}.y`).ok).toBe(false);
    expect(g.undo()).toBe(true);
    const text = describeCircuit(m.file, 'keys');
    expect(text).toMatch(/ключ k1/);
    expect(text).toMatch(/Соединения:/);
    expect(text).toMatch(/a — k1\.g/);
  });
});

describe('the editor widget', () => {
  const ctx = () => ({ level: 'beginner' as const, lessonId: 'arch.test', sectionId: 's', complete: vi.fn(), record: vi.fn(), openDoc: vi.fn() });
  const flush = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

  it('opens with the running demo and a guided first touch, then builds the AND of keys and completes on the check', async () => {
    setLang('ru');
    const root = document.createElement('div');
    document.body.append(root);
    const c = ctx();
    const m = mountLogicEditor(root, { id: 'and', demo: 'arch.m01.one-key', spec: 'arch.m01.and-keys', start: M01_AND_START, look: 'keys', task: { ru: 'Соберите схему.', en: 'Build the circuit.' } }, c);
    // In motion: the first demo step has run, its caption is on screen, the lamp is lit.
    expect(root.querySelector('.le-caption')!.textContent).toMatch(/ключ замкнулся/);
    expect(root.querySelector('.le-lamp.lit')).toBeTruthy();
    expect(root.querySelector('.le-step')!.textContent).toMatch(/Показ, шаг 1 из 2/);
    // The first touch is guided: a mark on input A and two buttons.
    expect(root.querySelector('.le-touch')).toBeTruthy();
    const first = root.querySelector<HTMLButtonElement>('.le-first')!;
    expect(first.dataset.touch).toBe('1');
    first.click();
    await flush(2);
    expect(root.querySelector('.le-caption')!.textContent).toMatch(/Вы отпустили кнопку A.*Лампа l1 не горит/);
    // Build it yourself.
    [...root.querySelectorAll<HTMLButtonElement>('.le-capbtns button')].find((b) => b.textContent === 'Собрать самому')!.click();
    await flush();
    expect(root.querySelector<HTMLElement>('.le-pal')!.hidden).toBe(false);
    const add = () => [...root.querySelectorAll<HTMLButtonElement>('.le-pal-item')].find((b) => b.textContent === 'ключ')!.click();
    add(); await flush(); add(); await flush();
    // Connect by the keyboard path: Enter on a pin lists the candidates, a button joins them.
    const join = async (a: string, b: string) => {
      const pin = root.querySelector(`[data-ep="${a}"]`)!;
      pin.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await flush(2);
      const target = [...root.querySelectorAll<HTMLButtonElement>('.le-cand')].find((x) => x.textContent!.includes(b.includes('.') ? `вывод ${b.split('.')[1]} (` : `вход ${b}`) && (!b.includes('.') || x.textContent!.includes(b.split('.')[0])));
      expect(target, `${a} → ${b}`).toBeTruthy();
      target!.click();
      await flush();
    };
    await join('k1.g', 'a');
    await join('k2.g', 'b');
    await join('k1.a', 'bat.y');
    await join('k1.b', 'k2.a');
    await join('k2.b', 'l1.a');
    const check = root.querySelector<HTMLButtonElement>('.le-check')!;
    check.click();
    await flush();
    expect(root.querySelector('.le-result')!.textContent).toMatch(/прошла проверку/);
    expect(c.complete).toHaveBeenCalledTimes(1);
    expect(m.describe!()).toMatch(/k2\.b — l1\.a|l1\.a — .*k2\.b/);
    m.dispose();
  });

  it('drives every input of a switch-mode circuit with the 0 its switch shows, before and after a passed check', async () => {
    // Wave 2 found the wires of a CMOS gate drawn red with X after a file was loaded and checked: the inputs
    // nobody had toggled were floating in switch mode, while their switches showed 0.
    setLang('ru');
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLogicEditor(root, { id: 'nand3', spec: 'arch.m04.nand3', start: NAND3_REF, mode: 'switch', noDemo: true }, ctx());
    await flush();
    const inputsX = () => [...root.querySelectorAll('.le-port.in')].filter((g) => /=X/.test(g.textContent ?? '')).length;
    expect(root.querySelectorAll('.le-port.in').length).toBe(3);
    expect(inputsX()).toBe(0);
    root.querySelector<HTMLButtonElement>('.le-check')!.click();
    await flush();
    expect(root.querySelector('.le-result')!.textContent).toMatch(/прошла проверку/);
    expect(inputsX()).toBe(0);
    // The output of a NAND with all inputs at 0 is 1 through the open pMOS transistors, not X.
    expect(root.querySelector('.le-port.out')!.textContent).toBe('y=1');
    m.dispose();
  });

  it('starts straight in the build phase in an exam and reports facts', async () => {
    setLang('en');
    const root = document.createElement('div');
    const reportFacts = vi.fn();
    const m = mountLogicEditor(root, { id: 'or', spec: 'arch.m01.or-keys', start: keys('or'), look: 'keys', demo: 'arch.m01.one-key' }, { ...ctx(), exam: true, reportFacts });
    await flush();
    expect(root.querySelector('.le-touch')).toBeNull();
    root.querySelector<HTMLButtonElement>('.le-check')!.click();
    await flush();
    expect(reportFacts).toHaveBeenCalled();
    const facts = reportFacts.mock.calls.at(-1)![0].or;
    expect(JSON.stringify(facts)).toContain('arch.m01.or-keys');
    m.dispose();
    setLang('ru');
  });
});
