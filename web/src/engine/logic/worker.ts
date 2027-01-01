// The simulation runs in a Web Worker so the page never blocks. This file
// is both the protocol (`serveLogic`, used by a worker entry) and the
// worker entry itself: `new Worker(new URL('./worker.ts', import.meta.url),
// { type: 'module' })`. Specs hold functions and cannot cross the message
// boundary, so the worker looks them up by id in a registry; a course adds
// its chips with its own entry that calls `registerSpecs` and `serveLogic`.

import { mapLibrary, type LibEntry } from './chip';
import { CycleSim } from './cycle';
import { EventSim, type TraceEntry } from './event';
import { countParts, countTransistors, criticalPath } from './analysis';
import { Reference, vectors, type Inputs } from './spec';
import { runVga, VgaMonitor } from './vga';
import { flatten } from './flatten';
import { behaviouralResolver, promote, refreshMarks, replicaSpecs } from './library';
import { REFERENCE_SPECS } from './refs';
import type { Simulator, SettleResult } from './sim';
import { checkChip, type ChipSpec } from './spec';
import { checkFpga, mapToLuts, place } from './fpga';
import { SwitchSim } from './switch';
import { LogicError, type CircuitFile, type Mode, type Val } from './types';

export type LogicRequest =
  | { id: number; type: 'load'; file: CircuitFile; mode: Mode; gates?: boolean; delays?: Record<string, number>; clocks?: string[]; trace?: boolean }
  | { id: number; type: 'set'; values: Record<string, number | string> }
  | { id: number; type: 'settle' }
  | { id: number; type: 'tick'; n?: number }
  | { id: number; type: 'run'; dt: number }
  | { id: number; type: 'read'; names: string[] }
  | { id: number; type: 'check'; file: CircuitFile; chip: string; spec: string; seed?: string; promote?: boolean }
  /** Net changes recorded since entry `since` of an event simulation loaded with `trace` (the waveform view). */
  | { id: number; type: 'trace'; since?: number }
  /** Parts, transistors and the critical path of the loaded circuit. */
  | { id: number; type: 'analyze' }
  /** The truth table: every row of `rows` (or the vectors of `spec`), with the circuit's outputs and the spec's. */
  | { id: number; type: 'table'; spec?: string; rows?: Inputs[]; outputs?: string[] }
  /** `n` clock periods fed to the virtual monitor of part `part`. */
  | { id: number; type: 'vga'; part: string; mode?: string; n: number; reset?: boolean }
  /** Switch mode: which transistors conduct, how each watched node is held, and the short circuits of the last settle. */
  | { id: number; type: 'switches'; nodes?: string[] }
  /** Module 9: the circuit mapped onto FPGA tables of `k` inputs and placed on a grid. */
  | { id: number; type: 'fpga'; file: CircuitFile; chip?: string; k?: number }
  /** Module 11: the learner's processor and the rvlab reference side by side on one program of a co-simulation spec (cosim-run.ts). */
  | { id: number; type: 'cosim-trace'; file: CircuitFile; chip: string; spec: string; program: string; n?: number }
  /** Module 11: the reference alone on one program of a co-simulation spec: every instruction before ebreak. */
  | { id: number; type: 'ref-trace'; spec: string; program: string };

export interface TraceResult { nets: { name: string; width: number }[]; ports: { name: string; width: number; net: number; dir: 'in' | 'out' }[]; log: TraceEntry[]; next: number; now: number }
export interface AnalyzeResult { parts: number; transistors: number; depth: number; delay: number; path: string[]; loop: boolean }
export interface TableRow { inputs: Inputs; got: Record<string, Val>; want?: Record<string, number> }

export type LogicResponse = { id: number; ok: true; result: unknown; file?: CircuitFile } | { id: number; ok: false; error: unknown };

const specs = new Map<string, ChipSpec>(REFERENCE_SPECS.map((s) => [s.id, s]));
const library = mapLibrary([]);

/** Adds specs (and library chips: specs with `builtin`) the worker can check against. */
export function registerSpecs(list: (ChipSpec & { builtin?: boolean })[]) {
  for (const s of list) {
    specs.set(s.id, s);
    // A chip of the learner's library is saved under its library name: the spec answers to that name too.
    if (s.library) specs.set(s.library.chip, { ...s, id: s.library.chip });
    for (const r of replicaSpecs(s)) specs.set(r.id, r);
    if (s.builtin) library.add({ id: s.id, name: s.name, model: s, builtin: true } as LibEntry);
  }
}


/** The specs the worker knows, for pages that run the engine in-process (tests, no Worker). */
export const specById = (id: string): ChipSpec | undefined => specs.get(id);

/** A request handler with its own simulation: one per worker, or one per editor when the engine runs in the page. */
export function createHandler(): (req: LogicRequest) => LogicResponse {
  let sim: Simulator | null = null;
  let loaded: CircuitFile | null = null;
  let monitors = new Map<string, VgaMonitor>();
  const need = (): Simulator => {
    if (!sim) throw new LogicError({ code: 'no-circuit', message: { ru: 'Схема ещё не загружена.', en: 'No circuit is loaded yet.' } });
    return sim;
  };
  return (req) => {
  try {
    switch (req.type) {
      case 'load': {
        const file = structuredClone(req.file);
        refreshMarks(file, library);
        const behavioural = behaviouralResolver(file, specs, library, undefined, req.gates);
        const nl = flatten(file, { library, behavioural, delays: req.delays });
        sim = req.mode === 'switch' ? new SwitchSim(nl) : req.mode === 'cycle' ? new CycleSim(nl, { clocks: req.clocks }) : new EventSim(nl, { clocks: req.clocks, trace: req.trace });
        loaded = file;
        monitors = new Map();
        return { id: req.id, ok: true, result: summary(sim.settle()), file };
      }
      case 'set':
        for (const [k, v] of Object.entries(req.values)) need().set(k, v);
        return { id: req.id, ok: true, result: summary(need().settle()) };
      case 'settle': return { id: req.id, ok: true, result: summary(need().settle()) };
      case 'tick': return { id: req.id, ok: true, result: summary(need().tick(req.n ?? 1)) };
      case 'run': {
        const s = need();
        return { id: req.id, ok: true, result: summary(s instanceof EventSim ? s.run(req.dt) : s.tick(req.dt)) };
      }
      case 'read': {
        const s = need();
        const values: Record<string, Val> = {};
        // A name the circuit does not have (a pin of a part that failed to elaborate) is skipped, not fatal.
        for (const n of req.names) { try { values[n] = s.get(n); } catch { /* skipped */ } }
        return { id: req.id, ok: true, result: { values, devices: s.devices() } };
      }
      case 'check': {
        const spec = specs.get(req.spec);
        if (!spec) throw new LogicError({ code: 'no-spec', message: { ru: `Условие ${req.spec} не найдено.`, en: `Specification ${req.spec} was not found.` } });
        const file = structuredClone(req.file);
        let r = req.promote ? promote(file, req.chip, spec, specs, { library, seed: req.seed }) : checkChip(file, req.chip, spec, { library, seed: req.seed, behavioural: behaviouralResolver(file, specs, library, req.chip) });
        // Module 9: a circuit that passed is mapped onto FPGA tables, and the mapped netlist is checked too.
        if (r.pass && spec.fpga) {
          const f = checkFpga(file, req.chip, spec, { k: spec.fpga.k, maxLuts: spec.fpga.maxLuts, seed: req.seed, library });
          const fpga = f.mapping ? { luts: f.mapping.luts.length, depth: f.mapping.depth, maxLuts: spec.fpga.maxLuts } : undefined;
          r = f.pass ? { ...r, fpga } as typeof r : { ...r, pass: false, fpga, violations: [...r.violations, { code: 'fpga', message: f.message!, parts: f.parts }] } as typeof r;
        }
        return { id: req.id, ok: true, result: r, file };
      }
      case 'trace': {
        const s = need();
        const log = s instanceof EventSim ? s.traceLog : [];
        const since = Math.max(0, req.since ?? 0);
        const r: TraceResult = { nets: s.nl.nets.map((x) => ({ name: x.name, width: x.width })), ports: [...s.nl.inputs.map((p) => ({ ...p, dir: 'in' as const })), ...s.nl.outputs.map((p) => ({ ...p, dir: 'out' as const }))], log: log.slice(since), next: log.length, now: s instanceof EventSim ? s.now : 0 };
        return { id: req.id, ok: true, result: r };
      }
      case 'analyze': {
        const s = need();
        const def = loaded?.chips.find((c) => c.id === s.nl.chip);
        const cp = s instanceof SwitchSim ? { depth: 0, delay: 0, path: [], loop: false } : criticalPath(s.nl);
        const r: AnalyzeResult = { parts: def ? countParts(def) : s.nl.cells.length, transistors: countTransistors(s.nl), depth: cp.depth, delay: cp.delay, path: cp.path, loop: cp.loop };
        return { id: req.id, ok: true, result: r };
      }
      case 'table': {
        const s = need();
        const spec = req.spec ? specs.get(req.spec) : undefined;
        const rows = req.rows ?? (spec ? vectors(spec) : []);
        const outs = req.outputs ?? (spec ? spec.outputs.map((p) => p.name) : s.nl.outputs.map((p) => p.name));
        const saved = Object.fromEntries(s.nl.inputs.map((p) => [p.name, s.get(p.name)]));
        const out: TableRow[] = rows.slice(0, 256).map((inputs) => {
          for (const [k, v] of Object.entries(inputs)) s.set(k, v);
          s.settle();
          const got = Object.fromEntries(outs.map((o) => [o, s.get(o)]));
          let want: Record<string, number> | undefined;
          if (spec && !spec.clock && !spec.tick) { const ref = new Reference(spec); ref.set(inputs); want = ref.out(); }
          return { inputs, got, ...(want ? { want } : {}) };
        });
        for (const [k, v] of Object.entries(saved)) s.set(k, v);
        s.settle();
        return { id: req.id, ok: true, result: out };
      }
      case 'vga': {
        const s = need();
        let mon = monitors.get(req.part);
        if (!mon || req.reset || (req.mode && mon.mode.id !== req.mode)) { mon = new VgaMonitor(req.mode ?? 'course-32x24'); monitors.set(req.part, mon); }
        runVga(s, req.part, mon, Math.max(0, Math.min(2_000_000, req.n)));
        return { id: req.id, ok: true, result: mon.report() };
      }
      case 'fpga': {
        const file = structuredClone(req.file);
        const mapping = mapToLuts(file, req.chip ?? file.main, { k: req.k, library });
        return { id: req.id, ok: true, result: { mapping, placement: place(mapping) } };
      }
      case 'switches': {
        const s = need();
        if (!(s instanceof SwitchSim)) return { id: req.id, ok: true, result: { switches: [], nodes: {}, shorts: [] } };
        const nodes = Object.fromEntries((req.nodes ?? []).map((n) => { try { return [n, s.held(n).strength]; } catch { return [n, 'none']; } }));
        return { id: req.id, ok: true, result: { switches: s.switches(), nodes, shorts: s.shorts } };
      }
      // The processor requests of module 11 load the rvlab engine: `handleAsync` answers them.
      case 'cosim-trace': case 'ref-trace':
        return { id: req.id, ok: false, error: 'this request is answered by handleAsync' };
    }
  } catch (e) {
    return { id: req.id, ok: false, error: e instanceof LogicError ? e.info : String(e) };
  }
  };
}

/** The handler of this worker. */
export const handle = createHandler();

/** Requests that need the rvlab engine: the worker loads it on the first such request, so the core does not carry it. */
export const isAsyncRequest = (req: LogicRequest): boolean =>
  req.type === 'cosim-trace' || req.type === 'ref-trace' || (req.type === 'check' && !!specs.get(req.spec)?.cosim);

type CosimRun = typeof import('./cosim-run');
let cosimLoader: (() => Promise<CosimRun>) | null = null;

/**
 * How the worker loads the processor check (cosim-run.ts with the rvlab engine). The worker entry of the
 * editor sets it, so rvlab is fetched only inside the worker and only on the first processor request;
 * the page and the editor's own chunks never carry it.
 */
export function setCosimLoader(load: () => Promise<CosimRun>) { cosimLoader = load; }

/** Answers a request of `isAsyncRequest`: the processor check and the traces of module 11. */
export async function handleAsync(req: LogicRequest): Promise<LogicResponse> {
  try {
    if (!cosimLoader) throw new LogicError({ code: 'no-cosim', message: { ru: 'Сверка процессора с эталоном работает в фоновом потоке браузера (Web Worker), а этот браузер его не запустил. Откройте урок в современном браузере.', en: 'The processor check against the reference runs in a background thread of the browser (a Web Worker), and this browser did not start one. Open the lesson in a modern browser.' } });
    const run = await cosimLoader();
    if (req.type === 'check' || req.type === 'cosim-trace') {
      const spec = specs.get(req.spec);
      if (!spec?.cosim) throw new LogicError({ code: 'no-spec', message: { ru: `Условие ${req.spec} не найдено.`, en: `Specification ${req.spec} was not found.` } });
      const file = structuredClone(req.file);
      refreshMarks(file, library);
      const behavioural = behaviouralResolver(file, specs, library, req.chip);
      if (req.type === 'check') return { id: req.id, ok: true, result: run.checkCosim(file, req.chip, spec, { library, behavioural }), file };
      return { id: req.id, ok: true, result: run.cosimTrace(file, req.chip, spec, req.program, Math.max(1, Math.min(4000, req.n ?? 400)), { library, behavioural }) };
    }
    if (req.type === 'ref-trace') {
      const spec = specs.get(req.spec);
      const prog = spec?.cosim?.programs.find((p) => p.id === req.program) ?? spec?.cosim?.programs[0];
      if (!spec?.cosim || !prog) throw new LogicError({ code: 'no-spec', message: { ru: `Условие ${req.spec} не найдено.`, en: `Specification ${req.spec} was not found.` } });
      return { id: req.id, ok: true, result: run.referenceTrace(run.assembleProgram(prog.source, spec.cosim.dataBase).image, spec.cosim.maxInstructions ?? 2000) };
    }
    return handle(req);
  } catch (e) {
    return { id: req.id, ok: false, error: e instanceof LogicError ? e.info : String(e) };
  }
}

const summary = (r: SettleResult) => r;

export interface Port {
  postMessage(m: unknown): void;
  addEventListener(t: 'message', f: (e: MessageEvent) => void): void;
}

export function serveLogic(scope: Port) {
  scope.addEventListener('message', (e: MessageEvent) => {
    const req = e.data as LogicRequest;
    if (isAsyncRequest(req)) void handleAsync(req).then((r) => scope.postMessage(r));
    else scope.postMessage(handle(req));
  });
}

/** A port that answers in the page itself, with a simulation of its own (tests, browsers without workers). */
export function localPort(): Port {
  const h = createHandler();
  const ls: ((e: MessageEvent) => void)[] = [];
  return {
    postMessage(m: unknown) {
      const req = m as LogicRequest;
      const send = (r: LogicResponse) => { for (const f of ls) f({ data: r } as MessageEvent); };
      if (isAsyncRequest(req)) void handleAsync(req).then(send);
      else queueMicrotask(() => send(h(req)));
    },
    addEventListener(_t: 'message', f: (e: MessageEvent) => void) { ls.push(f); },
  };
}

/** A promise-based client for the page. */
export class LogicClient {
  private n = 0;
  private waiting = new Map<number, (r: LogicResponse) => void>();
  constructor(private readonly w: Port) {
    w.addEventListener('message', (e: MessageEvent) => {
      const r = e.data as LogicResponse;
      this.waiting.get(r.id)?.(r);
      this.waiting.delete(r.id);
    });
  }
  call(req: Omit<LogicRequest, 'id'>): Promise<LogicResponse> {
    const id = ++this.n;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.w.postMessage({ ...req, id });
    });
  }
}

// Running as a worker: serve requests.
declare const WorkerGlobalScope: unknown;
if (typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined') serveLogic(self as unknown as Port);
