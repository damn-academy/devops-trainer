// Switch mode after Bryant's switch-level model (MOSSIM, 1984), simplified.
// Transistors are bidirectional switches controlled by their gate: an nMOS
// conducts when the gate is 1, a pMOS when it is 0, and an unknown gate makes
// the switch unknown. Nodes connected by conducting switches form a region;
// the region takes the value of its strongest source: a supply or an input
// (driven), a pull-up resistor (weak), or the charge its nodes held before
// (stored). A region with no source keeps its charge. A path from power to
// ground through conducting switches of equal strength is a short circuit: its nodes become X
// and the engine names the transistors on the path. Unknown switches are
// handled by computing the regions twice, with them open and closed: where
// the results differ, the node is X.

import type { Bi } from '../../core/i18n';
import { flatten, type FlattenOptions, type Netlist } from './flatten';
import { bi, type SettleResult, type Simulator } from './sim';
import { LogicError, type CircuitFile, type Val } from './types';
import { parseVal } from './values';

export type Strength = 'driven' | 'weak' | 'charge' | 'none';

export interface ShortCircuit {
  nodes: string[];
  transistors: string[];
  message: Bi;
}

export interface SwitchOptions extends FlattenOptions {
  /** A node that holds only charge becomes X after this many settles (default: never). */
  decayAfter?: number;
  maxIterations?: number;
}

// Signal strengths: stored charge < pull-up < normal switch < strong switch < source.
const S_CHARGE = 1;
const S_WEAK = 2;
const S_NORMAL = 3;
const S_STRONG = 4;
const S_SOURCE = 10;
// Node values: 0, 1, 2 = X, 3 = Z (a source that drives nothing).
const X = 2;
const Z = 3;

export class SwitchSim implements Simulator {
  readonly mode = 'switch' as const;
  readonly value: Uint8Array;
  readonly strength: Uint8Array;
  private readonly age: Int32Array;
  private readonly src: Int8Array; // -1: not a source, else index into srcVal
  private readonly srcVal: Uint8Array;
  private readonly srcName: string[];
  private readonly pull: Uint8Array;
  private readonly tr: { path: string; p: boolean; g: number; a: number; b: number; s: number }[] = [];
  private readonly inputSrc = new Map<string, number>();
  shorts: ShortCircuit[] = [];
  private readonly decayAfter: number;
  private readonly maxIter: number;

  constructor(readonly nl: Netlist, opts: SwitchOptions = {}) {
    const n = nl.nets.length;
    this.decayAfter = opts.decayAfter ?? Infinity;
    this.maxIter = opts.maxIterations ?? 200;
    for (const net of nl.nets) {
      if (net.width !== 1) throw new LogicError({ code: 'switch-width', message: bi(`В ключевом режиме все провода однобитные, а ${net.name} шире.`, `In switch mode every wire is one bit wide, but ${net.name} is wider.`) });
    }
    this.value = new Uint8Array(n).fill(X);
    this.strength = new Uint8Array(n);
    this.age = new Int32Array(n);
    this.src = new Int8Array(n).fill(-1);
    this.pull = new Uint8Array(n);
    const vals: number[] = [];
    this.srcName = [];
    const addSrc = (net: number, v: number, name: string) => {
      if (this.src[net] >= 0) {
        // Two sources wired together: keep both names, resolve on settle.
        this.srcName[this.src[net]] += `, ${name}`;
        const old = vals[this.src[net]];
        vals[this.src[net]] = old === v ? v : old === Z ? v : v === Z ? old : X;
        return this.src[net];
      }
      this.src[net] = vals.length;
      vals.push(v);
      this.srcName.push(name);
      return this.src[net];
    };
    nl.inputs.forEach((p) => this.inputSrc.set(p.name, addSrc(p.net, Z, p.name)));
    for (const c of nl.cells) {
      switch (c.type) {
        case 'nmos': case 'pmos':
          this.tr.push({ path: c.path, p: c.type === 'pmos', g: c.nets[0], a: c.nets[1], b: c.nets[2], s: c.part.params?.strength === 'strong' ? S_STRONG : c.part.params?.strength === 'weak' ? S_WEAK : S_NORMAL });
          break;
        case 'power': addSrc(c.nets[0], 1, c.path); break;
        case 'ground': addSrc(c.nets[0], 0, c.path); break;
        case 'pullup': this.pull[c.nets[0]] = 1; break;
        case 'lamp': this.pull[c.nets[0]] = 2; break;
        case 'const': case 'switch': this.inputSrc.set(c.path, addSrc(c.nets[0], Number(c.part.params?.value ?? 0) & 1, c.path)); break;
        case 'button': this.inputSrc.set(c.path, addSrc(c.nets[0], 0, c.path)); break;
        case 'led': break;
        default:
          throw new LogicError({
            code: 'switch-part', parts: [c.path],
            message: bi(`В ключевом режиме схема строится из транзисторов, питания, земли, подтягивающих резисторов и ламп, а ${c.path} — другой элемент.`, `In switch mode a circuit is built from transistors, power, ground, pull-up resistors and lamps, but ${c.path} is another kind of part.`),
          });
      }
    }
    this.srcVal = Uint8Array.from(vals);
    this.settle();
  }

  set(name: string, value: number | string | Val) {
    const k = this.inputSrc.get(name);
    if (k === undefined) throw new LogicError({ code: 'no-input', message: bi(`В схеме нет входа ${name}.`, `The circuit has no input ${name}.`) });
    const x = typeof value === 'object' ? value : parseVal(value, 1);
    this.srcVal[k] = x.d & 1 ? x.v & 1 : x.v & 1 ? X : Z;
  }

  get(name: string): Val {
    const net = this.netOf(name);
    const v = this.value[net];
    return v === 0 ? { v: 0, d: 1 } : v === 1 ? { v: 1, d: 1 } : v === Z ? { v: 0, d: 0 } : { v: 1, d: 0 };
  }

  /** How the node is held: by a source, a pull-up, its own charge, or nothing. */
  held(name: string): { strength: Strength; age: number } {
    const net = this.netOf(name);
    const s = this.strength[net];
    return { strength: s >= S_NORMAL ? 'driven' : s === S_WEAK ? 'weak' : s === S_CHARGE ? 'charge' : 'none', age: this.age[net] };
  }

  /** Which transistors conduct now: 1 on, 0 off, 2 unknown. */
  switches(): { path: string; state: 0 | 1 | 2 }[] {
    return this.tr.map((t) => ({ path: t.path, state: this.trState(t) as 0 | 1 | 2 }));
  }

  private netOf(name: string): number {
    const top = [...this.nl.inputs, ...this.nl.outputs].find((p) => p.name === name);
    const n = top ? top.net : this.nl.where.get(name);
    if (n === undefined) throw new LogicError({ code: 'no-net', message: bi(`В схеме нет узла ${name}.`, `The circuit has no node ${name}.`) });
    return n;
  }

  private trState(t: { p: boolean; g: number }): number {
    const g = this.value[t.g];
    if (g === 0) return t.p ? 1 : 0;
    if (g === 1) return t.p ? 0 : 1;
    return 2;
  }

  settle(): SettleResult {
    const n = this.value.length;
    for (let i = 0; i < n; i++) if (this.src[i] >= 0) this.value[i] = this.srcVal[this.src[i]];
    const prev = Uint8Array.from(this.value);
    const prevStrength = Uint8Array.from(this.strength);
    const shorts = new Map<string, ShortCircuit>();
    for (let it = 0; it < this.maxIter; it++) {
      const states = this.tr.map((t) => this.trState(t));
      const lo = this.regions(states, false, prev, prevStrength);
      const hi = this.regions(states, true, prev, prevStrength);
      // A fight seen on the way to rest counts too: the current flowed while it lasted.
      for (const sc of lo.shorts) shorts.set(sc.nodes.join(','), sc);
      let changed = false;
      for (let i = 0; i < n; i++) {
        const v = lo.value[i] === hi.value[i] ? lo.value[i] : X;
        const s = Math.min(lo.strength[i], hi.strength[i]);
        if (v !== this.value[i]) changed = true;
        this.value[i] = v;
        this.strength[i] = s;
      }
      if (!changed) {
        for (let i = 0; i < n; i++) {
          if (this.strength[i] === S_CHARGE) {
            this.age[i] = prevStrength[i] === S_CHARGE ? this.age[i] + 1 : 0;
            if (this.age[i] >= this.decayAfter) this.value[i] = X;
          } else this.age[i] = 0;
        }
        this.shorts = [...shorts.values()];
        return { stable: true, time: 0, events: it, conflicts: [] };
      }
    }
    this.shorts = [...shorts.values()];
    const ring = this.tr.filter((t) => this.value[t.g] === X).map((t) => t.path).slice(0, 8);
    return {
      stable: false, time: 0, events: this.maxIter, conflicts: [],
      oscillation: {
        ring,
        message: bi(
          `Транзисторы ${ring.join(', ')} всё время переключают друг друга, и узлы схемы не приходят к постоянным значениям. Так ведёт себя кольцо из нечётного числа инверторов.`,
          `Transistors ${ring.join(', ')} keep switching each other, and the nodes never settle. A ring of an odd number of inverters behaves like this.`,
        ),
      },
    };
  }

  /**
   * Node values with unknown switches open (`closeUnknown` false) or closed.
   * For each value (0, 1, X) the strongest signal that reaches each node is
   * found: a signal through a switch is no stronger than the switch, so a
   * strong access transistor overrides a normal one, as in an SRAM write.
   */
  private regions(states: number[], closeUnknown: boolean, prev: Uint8Array, prevStrength: Uint8Array) {
    const n = this.value.length;
    const on = (k: number) => states[k] === 1 || (closeUnknown && states[k] === 2);
    const isSrc = (i: number) => this.src[i] >= 0 && this.srcVal[this.src[i]] !== Z;
    const best = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)];
    for (let i = 0; i < n; i++) {
      if (isSrc(i)) { best[this.srcVal[this.src[i]]][i] = S_SOURCE; continue; }
      if (this.pull[i]) best[this.pull[i] === 2 ? 0 : 1][i] = S_WEAK;
      if (prevStrength[i] > 0 || prev[i] !== X) {
        const v = prev[i] === Z ? X : prev[i];
        if (best[v][i] < S_CHARGE) best[v][i] = S_CHARGE;
      }
    }
    const act = this.tr.filter((_, k) => on(k));
    for (let changed = true, guard = 0; changed && guard <= n + 1; guard++) {
      changed = false;
      for (const t of act) {
        for (const [x, y] of [[t.a, t.b], [t.b, t.a]]) {
          if (isSrc(y)) continue;
          for (let c = 0; c < 3; c++) {
            const cand = Math.min(best[c][x], t.s);
            if (cand > best[c][y]) { best[c][y] = cand; changed = true; }
          }
        }
      }
    }
    const value = new Uint8Array(n).fill(X);
    const strength = new Uint8Array(n);
    const tie: number[] = [];
    for (let i = 0; i < n; i++) {
      const b0 = best[0][i]; const b1 = best[1][i]; const bx = best[2][i];
      const m = Math.max(b0, b1, bx);
      strength[i] = m;
      if (m === 0) { value[i] = X; continue; }
      if (bx === m || (b0 === m && b1 === m)) {
        value[i] = X;
        if (b0 === m && b1 === m && m >= S_NORMAL && !isSrc(i)) tie.push(i);
      } else value[i] = b1 === m ? 1 : 0;
    }
    const shorts: ShortCircuit[] = [];
    if (!closeUnknown) {
      // Group the nodes of a fight into regions joined by conducting switches.
      const seen = new Set<number>();
      for (const start of tie) {
        if (seen.has(start)) continue;
        const nodes: number[] = [];
        const trs = new Set<string>();
        const sources = new Set<string>();
        const queue = [start];
        seen.add(start);
        while (queue.length) {
          const x = queue.pop()!;
          nodes.push(x);
          for (const t of act) {
            if (t.a !== x && t.b !== x) continue;
            trs.add(t.path);
            const y = t.a === x ? t.b : t.a;
            if (isSrc(y)) sources.add(this.srcName[this.src[y]]);
            else if (!seen.has(y) && strength[y] >= S_NORMAL) { seen.add(y); queue.push(y); }
          }
        }
        shorts.push(this.describeShort(nodes.map((i) => this.nl.nets[i].name), [...trs], [...sources]));
      }
      for (let i = 0; i < n; i++) {
        if (this.src[i] >= 0 && this.srcVal[this.src[i]] === X) shorts.push(this.describeShort([this.nl.nets[i].name], [], this.srcName[this.src[i]].split(', ')));
      }
    }
    return { value, strength, shorts };
  }

  private describeShort(nodes: string[], transistors: string[], sources: string[]): ShortCircuit {
    const via = transistors.length ? `через открытые транзисторы ${transistors.join(', ')} ` : '';
    const viaEn = transistors.length ? `through the conducting transistors ${transistors.join(', ')} ` : '';
    return {
      nodes, transistors,
      message: bi(
        `Короткое замыкание: ${via}источники ${sources.join(' и ')} соединены друг с другом, хотя дают разные значения, и ни один не сильнее другого. Значение на узлах ${nodes.join(', ')} неизвестно, а в настоящей микросхеме через этот путь течёт большой ток. Проверьте, что транзисторы pMOS и nMOS одного вентиля не открываются одновременно.`,
        `Short circuit: ${viaEn}the sources ${sources.join(' and ')} are connected although they give different values, and neither is stronger. The value on nodes ${nodes.join(', ')} is unknown, and in a real chip a large current flows along this path. Check that the pMOS and nMOS transistors of one gate are never on at the same time.`,
      ),
    };
  }

  tick(n = 1): SettleResult {
    let r = this.settle();
    for (let k = 0; k < n; k++) {
      for (const level of [1, 0]) {
        for (const name of ['clk', 'clock', 'CLK']) if (this.inputSrc.has(name)) this.set(name, level);
        r = this.settle();
      }
    }
    return r;
  }

  type() {}
  activeConflicts() { return []; }
  devices() {
    return this.nl.cells.filter((c) => c.type === 'led' || c.type === 'lamp').map((c) => ({ part: c.path, type: c.type as 'led' | 'lamp', on: this.value[c.nets[0]] === 1 ? true : this.value[c.nets[0]] === 0 ? false : null }));
  }
  framebuffer() { return undefined; }
  peek(): Val { return { v: 0, d: 0 }; }
  poke() {}
}

export function switchSim(file: CircuitFile, opts: SwitchOptions = {}): SwitchSim {
  return new SwitchSim(flatten(file, opts), opts);
}
