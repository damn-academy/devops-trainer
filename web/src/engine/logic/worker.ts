// The simulation runs in a Web Worker so the page never blocks. This file
// is both the protocol (`serveLogic`, used by a worker entry) and the
// worker entry itself: `new Worker(new URL('./worker.ts', import.meta.url),
// { type: 'module' })`. Specs hold functions and cannot cross the message
// boundary, so the worker looks them up by id in a registry; a course adds
// its chips with its own entry that calls `registerSpecs` and `serveLogic`.

import { mapLibrary, type LibEntry } from './chip';
import { CycleSim } from './cycle';
import { EventSim } from './event';
import { flatten } from './flatten';
import { behaviouralResolver, promote, refreshMarks } from './library';
import { REFERENCE_SPECS } from './refs';
import type { Simulator, SettleResult } from './sim';
import { checkChip, type ChipSpec } from './spec';
import { SwitchSim } from './switch';
import { LogicError, type CircuitFile, type Mode, type Val } from './types';

export type LogicRequest =
  | { id: number; type: 'load'; file: CircuitFile; mode: Mode; gates?: boolean; delays?: Record<string, number>; clocks?: string[] }
  | { id: number; type: 'set'; values: Record<string, number | string> }
  | { id: number; type: 'settle' }
  | { id: number; type: 'tick'; n?: number }
  | { id: number; type: 'run'; dt: number }
  | { id: number; type: 'read'; names: string[] }
  | { id: number; type: 'check'; file: CircuitFile; chip: string; spec: string; seed?: string; promote?: boolean };

export type LogicResponse = { id: number; ok: true; result: unknown; file?: CircuitFile } | { id: number; ok: false; error: unknown };

const specs = new Map<string, ChipSpec>(REFERENCE_SPECS.map((s) => [s.id, s]));
const library = mapLibrary([]);

/** Adds specs (and library chips: specs with `builtin`) the worker can check against. */
export function registerSpecs(list: (ChipSpec & { builtin?: boolean })[]) {
  for (const s of list) {
    specs.set(s.id, s);
    if (s.builtin) library.add({ id: s.id, name: s.name, model: s, builtin: true } as LibEntry);
  }
}

let sim: Simulator | null = null;

export function handle(req: LogicRequest): LogicResponse {
  try {
    switch (req.type) {
      case 'load': {
        const file = structuredClone(req.file);
        refreshMarks(file, library);
        const behavioural = behaviouralResolver(file, specs, library, undefined, req.gates);
        const nl = flatten(file, { library, behavioural, delays: req.delays });
        sim = req.mode === 'switch' ? new SwitchSim(nl) : req.mode === 'cycle' ? new CycleSim(nl, { clocks: req.clocks }) : new EventSim(nl, { clocks: req.clocks });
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
        for (const n of req.names) values[n] = s.get(n);
        return { id: req.id, ok: true, result: { values, devices: s.devices() } };
      }
      case 'check': {
        const spec = specs.get(req.spec);
        if (!spec) throw new LogicError({ code: 'no-spec', message: { ru: `Условие ${req.spec} не найдено.`, en: `Specification ${req.spec} was not found.` } });
        const file = structuredClone(req.file);
        const r = req.promote ? promote(file, req.chip, spec, specs, { library, seed: req.seed }) : checkChip(file, req.chip, spec, { library, seed: req.seed, behavioural: behaviouralResolver(file, specs, library, req.chip) });
        return { id: req.id, ok: true, result: r, file };
      }
    }
  } catch (e) {
    return { id: req.id, ok: false, error: e instanceof LogicError ? e.info : String(e) };
  }
}

const need = (): Simulator => {
  if (!sim) throw new LogicError({ code: 'no-circuit', message: { ru: 'Схема ещё не загружена.', en: 'No circuit is loaded yet.' } });
  return sim;
};

const summary = (r: SettleResult) => r;

export interface Port {
  postMessage(m: unknown): void;
  addEventListener(t: 'message', f: (e: MessageEvent) => void): void;
}

export function serveLogic(scope: Port) {
  scope.addEventListener('message', (e: MessageEvent) => scope.postMessage(handle(e.data as LogicRequest)));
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
