// arch.m11.longest — «Самый длинный путь» (lesson arch.cycle-time). For
// each of five instructions the model builds the chain of blocks the
// instruction passes through in one clock period, each block a buffer with
// its delay in model units (the delays are parameters of the model, not
// figures of a real chip: the instruction memory and the data memory 20,
// the register file 10, the control unit 6, the immediate generator 4, the
// ALU 20, the address adder 16, a multiplexer 2, the setup time of the
// register that receives the result 2). Blocks that work in parallel meet
// at an AND gate with no delay, so its output rises when the slower input
// arrives. The event simulator of the logic engine then raises the clock
// input and records when the end of the chain rises: that is the time the
// instruction needs. The clock period has to cover the slowest of the five.
// The knob changes the delay of the data memory.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { Engine11 } from '../engine';
import { LONGEST_META } from '../meta';
import '../m11.css';

export const DELAYS: Record<string, number> = { imem: 20, rf: 10, ctrl: 6, imm: 4, mux: 2, alu: 20, adder: 16, dmem: 20, setup: 2 };
export const INSNS = ['add', 'addi', 'lw', 'sw', 'beq'] as const;
export type Insn = (typeof INSNS)[number];

/** The stages of each instruction: a stage is a list of blocks that work in parallel. */
export const PATHS: Record<Insn, string[][]> = {
  add: [['imem'], ['rf', 'ctrl'], ['mux'], ['alu'], ['mux'], ['setup']],
  addi: [['imem'], ['rf', 'imm', 'ctrl'], ['mux'], ['alu'], ['mux'], ['setup']],
  lw: [['imem'], ['rf', 'imm', 'ctrl'], ['mux'], ['alu'], ['dmem'], ['mux'], ['setup']],
  sw: [['imem'], ['rf', 'imm', 'ctrl'], ['mux'], ['alu'], ['dmem']],
  // beq: the ALU compares while the adder computes the target; the next-address multiplexer waits for both.
  beq: [['imem'], ['rf', 'ctrl', 'imm'], ['alu', 'adder'], ['mux'], ['setup']],
};

const NAMES: Record<string, Bi> = {
  imem: bi('память команд', 'instruction memory'), rf: bi('регистры', 'registers'), ctrl: bi('управление', 'control'), imm: bi('константа', 'immediate'),
  mux: bi('мультиплексор', 'multiplexer'), alu: bi('АЛУ', 'ALU'), adder: bi('сумматор адреса', 'address adder'), dmem: bi('память данных', 'data memory'), setup: bi('установка', 'setup'),
};

/** Short labels that fit inside a bar. */
const SHORT: Record<string, Bi> = {
  imem: bi('команда', 'fetch'), rf: bi('регистры', 'registers'), ctrl: bi('упр.', 'ctrl'), imm: bi('конст.', 'imm'), mux: bi('M', 'M'),
  alu: bi('АЛУ', 'ALU'), adder: bi('адрес', 'target'), dmem: bi('данные', 'data'), setup: bi('уст.', 'setup'),
};

/** The circuit of one instruction's path: buffers with the delays, AND gates joining the parallel blocks. */
export function pathCircuit(insn: Insn, d: Record<string, number>) {
  const parts = [] as ReturnType<typeof part>[];
  const wires: [string, string][] = [];
  let from = 'go';
  PATHS[insn].forEach((stage, i) => {
    const outs = stage.map((b, j) => {
      const id = `s${i}_${j}_${b}`;
      parts.push(part(id, 'buf', { delay: d[b] }));
      wires.push([from, `${id}.a`]);
      return `${id}.y`;
    });
    if (outs.length === 1) { from = outs[0]; return; }
    // a chain of AND gates without delay: its output rises when the last input has risen
    let acc = outs[0];
    outs.slice(1).forEach((o, j) => {
      const id = `j${i}_${j}`;
      parts.push(part(id, 'and', { delay: 0 }));
      wires.push([acc, `${id}.a`], [o, `${id}.b`]);
      acc = `${id}.y`;
    });
    from = acc;
  });
  wires.push([from, 'done']);
  return circuit('PATH', chipDef('PATH', ['go'], ['done'], parts, wires));
}

export interface PathRun { insn: Insn; time: number; stages: { blocks: string[]; end: number }[] }

/** Raises the input and returns the time the end of the chain rises, with the arrival time after each stage. */
export function pathRun(eng: Engine11, insn: Insn, d: Record<string, number>): PathRun {
  const sim = new eng.EventSim(eng.flatten(pathCircuit(insn, d)));
  sim.set('go', 0); sim.settle();
  const t0 = sim.now;
  sim.set('go', 1);
  let time = -1;
  for (let k = 1; k <= 400; k++) {
    sim.settle(t0 + k);
    if (sim.now < t0 + k) sim.now = t0 + k;
    if (time < 0 && (sim.get('done').v & 1) === 1) { time = k - 1; break; }
  }
  let acc = 0;
  const stages = PATHS[insn].map((blocks) => { acc += Math.max(...blocks.map((b) => d[b])); return { blocks, end: acc }; });
  return { insn, time, stages };
}

export interface LpState { runs: PathRun[]; sel: number; period: number; slowest: Insn }

export function longestScene(eng: Engine11): Scene<LpState> {
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    bar: card(bi('Время одной команды', 'The time of one instruction'), bi('Полоса разбита на блоки, через которые команда проходит друг за другом. Если несколько блоков работают одновременно, полоса показывает самый медленный из них. Число справа показывает момент, когда движок увидел готовый результат.', 'The bar is split into the blocks the instruction passes one after another. Where several blocks work at the same time, the bar shows the slowest of them. The number on the right is the moment the engine saw the result ready.'), bi('Движок логических схем, режим задержек.', 'The logic engine, delay mode.')),
    period: card(bi('Период такта', 'The clock period'), bi('У однотактного процессора одна команда занимает один такт, и период один на все команды. Поэтому он должен покрыть самую медленную команду.', 'In a single-cycle processor one instruction takes one clock period, and the period is the same for every instruction. So it has to cover the slowest instruction.'), bi('Урок о длительности такта.', 'The lesson on the clock period.')),
    waste: card(bi('Ожидание', 'Waiting'), bi('Заштрихованная часть — время, когда результат команды уже готов, а такт ещё не кончился. Быстрые команды ждут зря.', 'The hatched part is the time when the result of the instruction is ready but the clock period has not ended. Fast instructions wait for nothing.'), bi('Модель.', 'The model.')),
    units: card(bi('Условные единицы', 'Model units'), bi('Задержки блоков в модели — условные единицы, подобранные так, чтобы память и АЛУ были самыми медленными блоками, как в учебниках Паттерсона и Хеннесси и Харрисов. Это не данные настоящей микросхемы.', 'The delays of the blocks in the model are model units chosen so that the memories and the ALU are the slowest blocks, as in the textbooks by Patterson and Hennessy and by the Harrises. They are not figures of a real chip.'), bi('Параметры модели.', 'Parameters of the model.')),
  };
  const run = (p: Params): Frame<LpState>[] => {
    const d = { ...DELAYS, dmem: Number(p.dmem ?? DELAYS.dmem) };
    const runs = INSNS.map((i) => pathRun(eng, i, d));
    const period = Math.max(...runs.map((r) => r.time));
    const slowest = runs.find((r) => r.time === period)!.insn;
    return runs.map((r, sel) => ({
      id: r.insn,
      focus: 'bar',
      caption: fmt(bi('Команда {i} проходит {b}. Движок увидел готовый результат через {t} единиц, а период такта, который задаёт самая медленная команда {s}, равен {p}. {w}', 'Instruction {i} passes {b}. The engine saw the result ready after {t} units, while the clock period set by the slowest instruction {s} is {p}. {w}'), {
        i: r.insn, b: r.stages.map((s) => s.blocks.map((x) => t(NAMES[x])).join(' + ')).join(' → '), t: r.time, s: slowest, p: period,
        w: r.time === period ? t(bi('Эта команда и задаёт длительность такта.', 'This instruction is the one that sets the clock period.')) : t(fmt(bi('Ещё {x} единиц она ждёт конца такта зря.', 'For {x} more units it waits for the end of the period for nothing.'), { x: period - r.time })),
      }),
      state: { runs, sel, period, slowest },
    }));
  };
  return {
    ...LONGEST_META,
    knobs: [{ id: 'dmem', label: bi('Задержка памяти данных', 'Delay of the data memory'), kind: 'range', default: DELAYS.dmem, min: 4, max: 40, step: 2, unit: bi('ед.', 'units') }],
    asks: [{
      id: 'fast-mem',
      prompt: bi('Память данных ускорили до 4 единиц. Какая команда теперь задаёт период такта?', 'The data memory is sped up to 4 units. Which instruction sets the clock period now?'),
      options: [{ id: 'lw', text: bi('по-прежнему lw', 'still lw') }, { id: 'sw', text: bi('sw', 'sw') }, { id: 'other', text: bi('add, addi или beq', 'add, addi or beq') }],
      trigger: (c) => c.kind === 'param' && c.id === 'dmem' && c.value === 4,
      resolve: (f) => { const s = (f[0] as Frame<LpState>).state.slowest; return s === 'lw' || s === 'sw' ? s : 'other'; },
      why: bi('Даже с быстрой памятью lw проходит на один блок больше, чем add: память команд, регистры, мультиплексор, АЛУ, память данных, мультиплексор и установку. 20 + 10 + 2 + 20 + 4 + 2 + 2 = 60 больше, чем 56 у add, поэтому такт по-прежнему задаёт lw.', 'Even with a fast memory lw passes one block more than add: the instruction memory, the registers, the multiplexer, the ALU, the data memory, the multiplexer and the setup. 20 + 10 + 2 + 20 + 4 + 2 + 2 = 60 is more than add’s 56, so lw still sets the clock period.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-dmem',
    firstTouchLabel: bi('Ускорьте память данных', 'Speed up the data memory'),
    scrollOnPhone: true,
    size: () => ({ w: 720, h: 330 }),
    run,
    objects(f) {
      const { runs, sel, period } = f.state;
      const out: Obj[] = [];
      const X0 = 70, scale = 560 / Math.max(period, 80);
      out.push({ key: 'units', kind: 'text', x: 10, y: 4, w: 700, label: t(bi('время в условных единицах, одна полоса — одна команда', 'time in model units, one bar per instruction')), props: { size: 'small' }, state: 'muted', card: 'units' });
      runs.forEach((r, i) => {
        const y = 30 + i * 52;
        out.push({ key: `n${i}`, kind: 'text', x: 10, y: y + 20, w: 56, label: r.insn, props: { mono: true }, state: i === sel ? 'ok' : undefined, card: 'bar' });
        let x = X0, prev = 0;
        r.stages.forEach((s, j) => {
          const w = (s.end - prev) * scale;
          const b = s.blocks.reduce((m, q) => (DELAYS_OF(f, q) > DELAYS_OF(f, m) ? q : m), s.blocks[0]);
          out.push({ key: `b${i}-${j}`, kind: 'box', x, y, w: Math.max(4, w - 2), h: 34, label: w > 46 ? t(SHORT[b]) : '', props: { fam: b === 'dmem' || b === 'imem' ? 'store' : b === 'alu' || b === 'adder' ? 'cp' : 'neutral' }, state: i === sel ? undefined : 'off', card: 'bar' });
          x += w; prev = s.end;
        });
        if (r.time < period) out.push({ key: `w${i}`, kind: 'box', x: X0 + r.time * scale, y: y + 6, w: (period - r.time) * scale, h: 22, label: '', props: { fam: 'neutral' }, state: 'off', card: 'waste' });
        out.push({ key: `t${i}`, kind: 'text', x: X0 + period * scale + 8, y: y + 20, w: 60, label: String(r.time), props: { mono: true, size: 'small' }, card: 'bar' });
      });
      out.push({ key: 'per', kind: 'line', props: { pa: [X0 + period * scale, 24], pb: [X0 + period * scale, 292] }, state: 'm11on', card: 'period' });
      out.push({ key: 'per-t', kind: 'text', x: X0 + period * scale - 120, y: 300, w: 240, label: t(fmt(bi('период такта = {p}', 'clock period = {p}'), { p: period })), props: { size: 'small', anchor: 'middle' }, card: 'period' });
      return out;
    },
    delta(_p, next, c) {
      if (c.kind !== 'param') return null;
      const s = next[0].state;
      return fmt(bi('Движок заново прогнал пять путей: самая медленная команда теперь {s}, и период такта равен {p} единицам.', 'The engine ran the five paths again: the slowest instruction is now {s}, and the clock period is {p} units.'), { s: s.slowest, p: s.period });
    },
    jump: (_c, frames) => frames.findIndex((f) => f.state.runs[f.state.sel].time === f.state.period),
    done: bi('Длительность такта однотактного процессора задаёт самая медленная команда, поэтому быстрые команды ждут зря. Посмотрите, насколько короче стал бы такт, если бы каждая команда занимала столько времени, сколько ей нужно: эту мысль развивают процессоры модулей 12 и 14.', 'The clock period of a single-cycle processor is set by the slowest instruction, so fast instructions wait for nothing. See how much shorter the period would be if each instruction took only the time it needs: the processors of modules 12 and 14 develop this idea.'),
  };
}

const DELAYS_OF = (f: Frame<LpState>, b: string) => {
  const r = f.state.runs.find((x) => x.insn === 'lw')!;
  const dm = r.stages.find((s) => s.blocks.includes('dmem'));
  return b === 'dmem' && dm ? dm.end - r.stages[r.stages.indexOf(dm) - 1].end : DELAYS[b];
};
