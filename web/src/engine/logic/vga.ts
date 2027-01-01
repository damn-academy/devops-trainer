// The virtual VGA monitor. A `vga` part has three inputs: horizontal sync
// `hs`, vertical sync `vs` and the colour `c` (1 to 8 bits). Like a real
// monitor it knows nothing about the circuit: it samples the three wires on
// every pixel clock, measures the period and width of both sync pulses,
// compares them with the timings of a video mode within tolerances, and only
// when the signal fits does it place the colour samples on the screen. A
// finished frame gets a hash, which a task reads as a fact.
//
// Timings follow the usual VGA description: a line is the visible pixels,
// the front porch, the sync pulse and the back porch; a frame is the visible
// lines, the front porch, the sync lines and the back porch. 640×480 at 60 Hz
// uses a 25.175 MHz pixel clock and negative sync pulses. The course modes
// keep the same structure with fewer pixels, so a circuit shows a frame after
// a thousand clock periods instead of four hundred thousand.

import type { Bi } from '../../core/i18n';
import { frameHash, type SimBase } from './sim';
import type { Simulator } from './sim';

export interface Timing {
  visible: number;
  front: number;
  sync: number;
  back: number;
}

export interface VgaMode {
  id: string;
  title: Bi;
  h: Timing;
  v: Timing;
  /** The level of a sync pulse: 0 for negative pulses (640×480), 1 for positive. */
  active: 0 | 1;
  /** Pixel clock in MHz, for the text of the lesson (the model counts clock periods). */
  mhz?: number;
}

export const VGA_MODES: VgaMode[] = [
  { id: '640x480', title: { ru: '640 × 480, 60 Гц', en: '640 × 480, 60 Hz' }, h: { visible: 640, front: 16, sync: 96, back: 48 }, v: { visible: 480, front: 10, sync: 2, back: 33 }, active: 0, mhz: 25.175 },
  { id: 'course-64x48', title: { ru: 'учебный режим 64 × 48', en: 'course mode 64 × 48' }, h: { visible: 64, front: 2, sync: 8, back: 6 }, v: { visible: 48, front: 1, sync: 2, back: 3 }, active: 0 },
  { id: 'course-32x24', title: { ru: 'учебный режим 32 × 24', en: 'course mode 32 × 24' }, h: { visible: 32, front: 2, sync: 4, back: 2 }, v: { visible: 24, front: 1, sync: 2, back: 1 }, active: 0 },
];

export const total = (t: Timing) => t.visible + t.front + t.sync + t.back;

export type VgaStatus = 'no-signal' | 'out-of-range' | 'locked';

export interface VgaReport {
  mode: string;
  status: VgaStatus;
  /** Why the monitor does not show a picture, a full sentence; absent when locked. */
  message?: Bi;
  /** What the monitor measured, in pixel clocks and lines. */
  measured: { line?: number; hsync?: number; frame?: number; vsync?: number };
  frames: number;
  /** Hash of the last complete frame. */
  hash?: string;
  /** Colour samples outside the visible area of the last frame (a monitor expects black there). */
  blankingColour: number;
  w: number;
  h: number;
  /** The picture: one byte per pixel, the colour value (0 is black). */
  px: Uint8Array;
}

const within = (got: number, want: number, rel: number, abs: number) => Math.abs(got - want) <= Math.max(abs, Math.round(want * rel));

const msg = (ru: string, en: string): Bi => ({ ru, en });

/** The monitor: feed it one sample per pixel clock. */
export class VgaMonitor {
  readonly mode: VgaMode;
  private px: Uint8Array;
  private shown: Uint8Array;
  private hsPrev = -1;
  private vsPrev = -1;
  private sinceH = 0;
  private hsWidth = 0;
  private line = 0;
  private vsWidthLines = 0;
  private lastLine = 0;
  private lastHsync = 0;
  private lastFrame = 0;
  private lastVsync = 0;
  private hsEdges = 0;
  private vsEdges = 0;
  private samples = 0;
  private blank = 0;
  private frames = 0;
  private hash?: string;
  private lastBlank = 0;

  constructor(mode: VgaMode | string = 'course-32x24') {
    const m = typeof mode === 'string' ? VGA_MODES.find((x) => x.id === mode) : mode;
    if (!m) throw new Error(`unknown VGA mode ${String(mode)}`);
    this.mode = m;
    this.px = new Uint8Array(m.h.visible * m.v.visible);
    this.shown = new Uint8Array(this.px.length);
  }

  /** One pixel clock: sync levels 0/1 (null for an unknown value) and the colour. */
  sample(hs: number | null, vs: number | null, c: number) {
    const m = this.mode;
    this.samples++;
    const hsOn = hs === m.active;
    const vsOn = vs === m.active;
    // Vertical first: a frame starts at the leading edge of the vertical sync, and the horizontal
    // edge of the same sample then counts as its first line.
    if (vsOn && this.vsPrev !== 1) {
      if (this.vsEdges > 0) {
        this.lastFrame = this.line;
        this.finishFrame();
      }
      this.vsEdges++;
      this.line = 0;
      this.vsWidthLines = 0;
    }
    // Horizontal: a line starts at the leading edge of the sync pulse.
    if (hsOn && this.hsPrev !== 1) {
      if (this.hsEdges > 0) this.lastLine = this.sinceH;
      this.hsEdges++;
      this.sinceH = 0;
      this.hsWidth = 0;
      this.line++;
      if (vsOn) this.vsWidthLines++;
    }
    if (hsOn) this.hsWidth++;
    else if (this.hsPrev === 1) this.lastHsync = this.hsWidth;
    if (!vsOn && this.vsPrev === 1) this.lastVsync = Math.max(1, this.vsWidthLines);
    this.hsPrev = hsOn ? 1 : 0;
    this.vsPrev = vsOn ? 1 : 0;
    // Place the colour: after the sync pulse and the back porch of both directions.
    const x = this.sinceH - (m.h.sync + m.h.back);
    const y = this.line - 1 - (m.v.sync + m.v.back);
    if (x >= 0 && x < m.h.visible && y >= 0 && y < m.v.visible) this.px[y * m.h.visible + x] = c & 255;
    else if (c) this.blank++;
    this.sinceH++;
  }

  private finishFrame() {
    if (this.status() !== 'locked') return;
    this.shown.set(this.px);
    this.hash = frameHash(this.px);
    this.frames++;
    this.lastBlank = this.blank;
    this.blank = 0;
    this.px.fill(0);
  }

  status(): VgaStatus {
    if (this.hsEdges < 2 || this.vsEdges < 1) return 'no-signal';
    return this.problem() ? 'out-of-range' : 'locked';
  }

  /** The first timing that does not fit the mode, as a sentence. */
  private problem(): Bi | undefined {
    const m = this.mode;
    const H = total(m.h);
    const V = total(m.v);
    if (this.lastLine && !within(this.lastLine, H, 0.01, 0)) {
      return msg(
        `Строка длится ${this.lastLine} тактов пиксельной частоты, а в режиме ${m.title.ru} она должна длиться ${H}: ${m.h.visible} видимых точек, ${m.h.front} тактов переднего гасящего интервала, ${m.h.sync} тактов синхроимпульса и ${m.h.back} тактов заднего интервала. Монитор с такой строкой не синхронизируется и показывает сообщение «Вне диапазона».`,
        `A line lasts ${this.lastLine} pixel clock periods, but in the ${m.title.en} mode it must last ${H}: ${m.h.visible} visible pixels, a front porch of ${m.h.front}, a sync pulse of ${m.h.sync} and a back porch of ${m.h.back}. A monitor cannot lock on such a line and shows “Out of range”.`,
      );
    }
    if (this.lastHsync && !within(this.lastHsync, m.h.sync, 0.1, 0)) {
      const inverted = within(this.lastHsync, H - m.h.sync, 0.02, 1);
      return inverted
        ? msg(
          `Горизонтальный синхроимпульс длится ${this.lastHsync} тактов, то есть почти всю строку: похоже, его полярность перепутана. В режиме ${m.title.ru} импульс ${m.active === 0 ? 'отрицательный, провод hs держится в 1 и падает в 0' : 'положительный, провод hs держится в 0 и поднимается в 1'} на ${m.h.sync} тактов.`,
          `The horizontal sync pulse lasts ${this.lastHsync} clock periods, almost the whole line, so its polarity looks inverted. In the ${m.title.en} mode the pulse is ${m.active === 0 ? 'negative: wire hs stays at 1 and drops to 0' : 'positive: wire hs stays at 0 and rises to 1'} for ${m.h.sync} clock periods.`,
        )
        : msg(
          `Горизонтальный синхроимпульс длится ${this.lastHsync} тактов, а в режиме ${m.title.ru} должен длиться ${m.h.sync}.`,
          `The horizontal sync pulse lasts ${this.lastHsync} clock periods, but the ${m.title.en} mode needs ${m.h.sync}.`,
        );
    }
    if (this.lastFrame && this.lastFrame !== V) {
      return msg(
        `Между вертикальными синхроимпульсами проходит ${this.lastFrame} строк, а в режиме ${m.title.ru} кадр состоит из ${V} строк: ${m.v.visible} видимых, ${m.v.front} переднего интервала, ${m.v.sync} строк синхроимпульса и ${m.v.back} заднего.`,
        `There are ${this.lastFrame} lines between vertical sync pulses, but a frame of the ${m.title.en} mode has ${V}: ${m.v.visible} visible, a front porch of ${m.v.front}, ${m.v.sync} sync lines and a back porch of ${m.v.back}.`,
      );
    }
    if (this.lastVsync && this.lastVsync !== m.v.sync) {
      return msg(
        `Вертикальный синхроимпульс длится ${this.lastVsync} строк, а в режиме ${m.title.ru} должен длиться ${m.v.sync}.`,
        `The vertical sync pulse lasts ${this.lastVsync} lines, but the ${m.title.en} mode needs ${m.v.sync}.`,
      );
    }
    return undefined;
  }

  report(): VgaReport {
    const st = this.status();
    const m = this.mode;
    const message = st === 'no-signal'
      ? msg(
        this.samples ? 'Монитор не видит синхроимпульсов: провода hs и vs не меняются, поэтому строк и кадров для него нет, и экран остаётся тёмным с надписью «Нет сигнала».' : 'Монитор ещё не получил ни одного такта пиксельной частоты.',
        this.samples ? 'The monitor sees no sync pulses: wires hs and vs do not change, so there are no lines or frames for it, and the screen stays dark with “No signal”.' : 'The monitor has not received a single pixel clock yet.',
      )
      : st === 'out-of-range' ? this.problem() : undefined;
    return {
      mode: m.id, status: st, ...(message ? { message } : {}),
      measured: { line: this.lastLine || undefined, hsync: this.lastHsync || undefined, frame: this.lastFrame || undefined, vsync: this.lastVsync || undefined },
      frames: this.frames, ...(this.hash ? { hash: this.hash } : {}),
      blankingColour: this.lastBlank, w: m.h.visible, h: m.v.visible, px: this.shown.slice(),
    };
  }
}

/**
 * Runs `n` clock periods of a simulator and feeds the `vga` part's wires to
 * the monitor after each one (the colour and sync wires of a scan generator
 * change on the clock edge, so the value after the period is the sample).
 */
export function runVga(sim: Simulator, part: string, mon: VgaMonitor, n: number) {
  const base = sim as unknown as SimBase;
  const direct = typeof base.netOf === 'function' && typeof base.read === 'function';
  const nets = direct ? ['hs', 'vs', 'c'].map((p) => base.netOf(`${part}.${p}`)) : [];
  const get = (k: number, pin: string) => (direct ? base.read(nets[k]) : sim.get(`${part}.${pin}`));
  const bit = (x: { v: number; d: number }) => (x.d & 1 ? x.v & 1 : null);
  for (let i = 0; i < n; i++) {
    sim.tick(1);
    const c = get(2, 'c');
    mon.sample(bit(get(0, 'hs')), bit(get(1, 'vs')), c.v & c.d);
  }
}
