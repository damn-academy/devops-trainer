// The learner's window onto rvlab (plan §9.2 «Интерфейс»): a code editor with
// line numbers and assembler errors on their lines in the page language, the
// registers with ABI names and x-numbers in hex and decimal (the ones the last
// step changed are highlighted), memory in a form of the learner's choice
// (hex, decimal, characters, instructions through the disassembler) with a
// view that follows sp down the stack, the text sent to the serial port, run
// and pause, a step forward and a step back, breakpoints set by tapping a line
// number, and the current instruction highlighted with its mnemonic.
//
// The view opens in motion (project rule of 31.12.2026): the program already
// runs, one instruction at a time, and after a few steps it pauses with a
// guided first touch on «Шаг вперёд» and «Запустить». Running is fast with
// the engine's journal off; the journal is switched on only when the learner
// pauses or steps, so «Шаг назад» walks back over the steps made since.
// Programs that wait for input run with `idle: 'wait'` and return to the page.
//
// The view is also the base of the program task (task.ts): `createRvView`
// returns a handle with the learner's text and the machine.

import { calm, h } from '../../../core/dom';
import { bi, fmt, onLangChange, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { assemble, loadProgram, type AsmError, type AsmResult } from '../asm';
import { DEMOS } from '../demos';
import { disasm } from '../disasm';
import { loadElf, ElfError, parseElf } from '../elf';
import { explainHalt } from '../explain';
import { ABI } from '../isa';
import { Machine, type MachineConfig, type StepRecord } from '../machine';
import { STACK_TOP } from './lib';
import './view.css';

export type MemForm = 'hex' | 'dec' | 'ascii' | 'insn';

export interface RvlabViewProps {
  id?: string;
  /** The program text the editor opens with. */
  source?: string;
  /** Or a demo of the engine (demos.ts) by id. */
  demo?: string;
  /** Or an executable file, base64: the editor shows its disassembly and cannot be edited. */
  elf?: string;
  /** Text appended after the editor's text when the program is built (a task's harness); not shown. */
  hidden?: string;
  /** Text the serial port receives at the start. */
  input?: string;
  config?: MachineConfig;
  /** False: the text cannot be edited (a worked example). */
  editable?: boolean;
  /** Steps the program makes at the start before it pauses for the first touch (default 6; 0 runs it to the end). */
  pauseAfter?: number;
  /** No run at the start: the program is built and waits at its first instruction (exams). */
  still?: boolean;
  /** Where the memory panel opens. */
  mem?: { at?: 'data' | 'stack' | 'code' | string | number; form?: MemForm };
  /** Rows of the editor at least (default 10). */
  rows?: number;
  /** A label over the view. */
  title?: Bi;
}

export interface RvView {
  root: HTMLElement;
  /** The editor's text (without the hidden part). */
  text(): string;
  setText(s: string): void;
  /** Builds and starts the program again from the editor's text. */
  rebuild(o?: { pauseAfter?: number; still?: boolean }): void;
  machine(): Machine | null;
  /** The assembled program (labels in `symbols`), or null. */
  program(): AsmResult | null;
  /** Called after every build with the assembler's errors (empty when it built). */
  onBuild(fn: (errors: AsmError[]) => void): void;
  dispose(): void;
  describe(): string;
}

const JOURNAL = 20_000;
const CHUNK = 200_000;
const SLOW_MS = 420;

export const T = {
  run: bi('Запустить', 'Run'),
  pause: bi('Пауза', 'Pause'),
  step: bi('Шаг вперёд', 'Step forward'),
  back: bi('Шаг назад', 'Step back'),
  reset: bi('Собрать заново', 'Rebuild'),
  regs: bi('Регистры', 'Registers'),
  mem: bi('Память', 'Memory'),
  uart: bi('Вывод программы (UART)', 'Program output (UART)'),
  code: bi('Программа', 'Program'),
  where: bi('Где смотреть', 'Where to look'),
  form: bi('В каком виде', 'Shown as'),
  data: bi('данные программы', 'program data'),
  stack: bi('стек (следит за sp)', 'the stack (follows sp)'),
  codeAt: bi('команды (следит за pc)', 'instructions (follows pc)'),
  addr: bi('Адрес или метка', 'Address or label'),
  go: bi('Показать', 'Show'),
  hex: bi('шестнадцатеричный', 'hexadecimal'),
  dec: bi('десятичный', 'decimal'),
  ascii: bi('символы', 'characters'),
  insn: bi('команды', 'instructions'),
  send: bi('Отправить', 'Send'),
  sendLabel: bi('Текст для программы', 'Text for the program'),
  empty: bi('Программа пока ничего не напечатала.', 'The program has printed nothing yet.'),
  bp: bi('Точка останова на строке {n}: программа остановится перед этой командой. Нажмите ещё раз, чтобы убрать.', 'A breakpoint on line {n}: the program will stop before this instruction. Press again to remove it.'),
  bpOff: bi('Точка останова на строке {n} снята.', 'The breakpoint on line {n} is removed.'),
  bpLine: bi('Строка {n}: нажмите, чтобы поставить или снять точку останова', 'Line {n}: press to set or remove a breakpoint'),
  errHead: bi('Ассемблер не собрал программу:', 'The assembler did not build the program:'),
  errLine: bi('строка {n}', 'line {n}'),
  now: bi('Сейчас выполнится строка {n}: {insn} (pc = {pc}).', 'Next to run is line {n}: {insn} (pc = {pc}).'),
  nowNoLine: bi('Сейчас выполнится {insn} по адресу {pc}.', 'Next to run is {insn} at {pc}.'),
  started: bi('Программа запущена и выполняет команды по одной: подсвечена строка, которая выполнится следующей.', 'The program is running one instruction at a time: the highlighted line is the one that runs next.'),
  paused: bi('Программа остановилась на паузе после {n} команд. Нажмите «Шаг вперёд», чтобы выполнить следующую команду и увидеть, какой регистр она изменит, или «Запустить», чтобы программа дошла до конца.', 'The program paused after {n} instructions. Press “Step forward” to run the next instruction and see which register it changes, or “Run” to let the program reach the end.'),
  touch: bi('Нажмите сюда', 'Press here'),
  atBp: bi('Программа остановилась перед командой на строке {n}, где стоит точка останова.', 'The program stopped before the instruction on line {n}, where a breakpoint is set.'),
  waiting: bi('Программа ждёт ввода: напишите текст в поле под выводом и нажмите «Отправить».', 'The program is waiting for input: type text in the field under the output and press “Send”.'),
  backEmpty: bi('Назад идти некуда: журнал шагов начинается с последней паузы.', 'There is nowhere to go back: the journal of steps starts at the last pause.'),
  backDone: bi('Сделан шаг назад: машина вернулась в состояние перед командой {insn}.', 'One step back: the machine is back in the state before {insn}.'),
  listing: bi('Дизассемблированный код файла', 'The disassembled code of the file'),
  changed: bi('изменён последним шагом', 'changed by the last step'),
  spHere: bi('← sp', '← sp'),
  pcHere: bi('← pc', '← pc'),
  editorLabel: bi('Текст программы на ассемблере', 'The assembly program text'),
};

const hex8 = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');

/** One sentence about what a step did. */
export function stepSentence(r: StepRecord, line?: number): Bi {
  const insn = disasm(r.insn, r.pc) ?? hex8(r.insn);
  const at = line ? { ru: `на строке ${line}`, en: `on line ${line}` } : { ru: `по адресу ${hex8(r.pc)}`, en: `at ${hex8(r.pc)}` };
  if (r.kind === 'trap' && r.trap) return { ru: `Команда ${insn} ${at.ru} не выполнилась и вызвала ловушку с кодом ${r.trap.cause}.`, en: `The instruction ${insn} ${at.en} did not complete and trapped with code ${r.trap.cause}.` };
  const parts: Bi[] = [];
  if (r.rd) parts.push({ ru: `в регистр ${ABI[r.rd]} записано ${r.rdValue | 0} (${hex8(r.rdValue)})`, en: `${ABI[r.rd]} now holds ${r.rdValue | 0} (${hex8(r.rdValue)})` });
  for (const w of r.writes) parts.push({ ru: `в память по адресу ${hex8(w.addr)} записано ${w.size === 4 ? 'слово' : w.size === 2 ? 'полуслово' : 'байт'} ${w.value | 0}`, en: `memory at ${hex8(w.addr)} got the ${w.size === 4 ? 'word' : w.size === 2 ? 'halfword' : 'byte'} ${w.value | 0}` });
  for (const rd of r.reads) if (!r.rd || parts.length < 2) parts.push({ ru: `из памяти по адресу ${hex8(rd.addr)} прочитано ${rd.value | 0}`, en: `${rd.value | 0} was read from memory at ${hex8(rd.addr)}` });
  if (r.branch) parts.push(r.branch.taken ? { ru: `переход выполнен, и следующей будет команда по адресу ${hex8(r.branch.target)}`, en: `the jump is taken, and the next instruction is at ${hex8(r.branch.target)}` } : { ru: 'условие не выполнено, и переход не сделан', en: 'the condition is false, so there is no jump' });
  const tail = parts.length ? parts : [{ ru: 'регистры и память не изменились', en: 'no register or memory changed' }];
  return { ru: `Выполнена команда ${insn} ${at.ru}: ${tail.map((p) => p.ru).join(', ')}.`, en: `Executed ${insn} ${at.en}: ${tail.map((p) => p.en).join(', ')}.` };
}

function b64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The text of an executable file's code as a listing, one instruction per line, with its labels. */
export function elfListing(bytes: Uint8Array): { text: string; addrOf: number[] } {
  const img = parseElf(bytes);
  const seg = img.segments.find((s) => img.entry >= s.addr && img.entry < s.addr + s.data.length) ?? img.segments[0];
  const labels = new Map<number, string[]>();
  for (const [name, a] of Object.entries(img.symbols)) if (a >= seg.addr && a < seg.addr + seg.data.length && !name.startsWith('$')) labels.set(a >>> 0, [...(labels.get(a >>> 0) ?? []), name]);
  const lines: string[] = [];
  const addrOf: number[] = [];
  const dv = new DataView(seg.data.buffer, seg.data.byteOffset, seg.data.byteLength);
  for (let o = 0; o + 4 <= seg.data.length; o += 4) {
    const a = (seg.addr + o) >>> 0;
    for (const l of labels.get(a) ?? []) { lines.push(`${l}:`); addrOf.push(-1); }
    const w = dv.getUint32(o, true);
    const bytesHex = [0, 1, 2, 3].map((k) => seg.data[o + k].toString(16).padStart(2, '0')).join(' ');
    lines.push(`${a.toString(16)}:  ${bytesHex}   ${disasm(w, a) ?? '.word ' + hex8(w)}`);
    addrOf.push(a);
  }
  return { text: lines.join('\n'), addrOf };
}

export function createRvView(root: HTMLElement, props: RvlabViewProps, ctx?: Pick<WidgetCtx, 'record' | 'lessonId'>): RvView {
  const demo = props.demo ? DEMOS.find((d) => d.id === props.demo) : undefined;
  const elf = props.elf ? b64(props.elf) : null;
  const listing = elf ? elfListing(elf) : null;
  const editable = !elf && props.editable !== false;
  const config: MachineConfig = { idle: 'wait', ...(demo?.config ?? {}), ...(props.config ?? {}) };

  let m: Machine | null = null;
  let asm: AsmResult | null = null;
  let errors: AsmError[] = [];
  let lineOf = new Map<number, number>();
  let addrOfLine = new Map<number, number>();
  const bpLines = new Set<number>();
  let prev = new Int32Array(32);
  let prevPc = 0;
  let lastRec: StepRecord | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let mode: 'still' | 'slow' | 'fast' | 'paused' | 'halted' | 'wait' | 'error' = 'still';
  let touched = false;
  let firstTouch = false;
  let buildHooks: ((e: AsmError[]) => void)[] = [];
  let memAt: string = typeof props.mem?.at === 'number' ? '0x' + props.mem.at.toString(16) : props.mem?.at ?? 'data';
  let memForm: MemForm = props.mem?.form ?? 'hex';
  let leadText: Bi = T.started;
  let disposed = false;

  // ── the frame ──
  const lead = h('p.rv-lead', { 'aria-live': 'polite' });
  const btnRun = h('button.btn.rv-run', { type: 'button', 'data-rv': 'run' }) as HTMLButtonElement;
  const btnStep = h('button.btn.rv-step', { type: 'button', 'data-rv': 'step' }) as HTMLButtonElement;
  const btnBack = h('button.btn.rv-back', { type: 'button', 'data-rv': 'back' }) as HTMLButtonElement;
  const btnReset = h('button.btn.rv-reset', { type: 'button', 'data-rv': 'reset' }) as HTMLButtonElement;
  const touchMark = h('span.rv-touch', { 'aria-hidden': 'true' });
  const bar = h('div.rv-bar', { role: 'toolbar' }, btnRun, btnStep, btnBack, btnReset, touchMark);
  const now = h('p.rv-now.small', {});

  const gutter = h('div.rv-gutter', {});
  const marks = h('div.rv-marks', { 'aria-hidden': 'true' });
  const ta = h('textarea.rv-text', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off', rows: String(props.rows ?? 10) }) as HTMLTextAreaElement;
  const listPre = h('pre.rv-text.rv-listing', { tabindex: '0' });
  const codeBox = h('div.rv-code', {}, gutter, h('div.rv-textwrap', {}, marks, listing ? listPre : ta));
  const errBox = h('div.rv-errors', { role: 'alert' });
  const codeHead = h('h4.rv-h', {});

  const regBox = h('div.rv-regs', {});
  const regHead = h('h4.rv-h', {});
  const memSel = h('select.rv-memsel', {}) as HTMLSelectElement;
  const formSel = h('select.rv-formsel', {}) as HTMLSelectElement;
  const addrIn = h('input.rv-addr', { type: 'text', size: '12', spellcheck: 'false', autocapitalize: 'off' }) as HTMLInputElement;
  const addrGo = h('button.btn.btn-small', { type: 'button' });
  const memLabel1 = h('label.rv-lab', {});
  const memLabel2 = h('label.rv-lab', {});
  const memLabel3 = h('label.rv-lab', {});
  const memTable = h('div.rv-memrows', {});
  const memHead = h('h4.rv-h', {});
  const uartPre = h('pre.rv-uart', { 'aria-live': 'polite' });
  const uartIn = h('input.rv-uartin', { type: 'text', spellcheck: 'false', autocapitalize: 'off' }) as HTMLInputElement;
  const uartSend = h('button.btn.btn-small', { type: 'button' });
  const uartLabel = h('label.rv-lab', {});
  const uartRow = h('div.rv-uartrow', { hidden: true }, uartLabel, uartIn, uartSend);
  const uartHead = h('h4.rv-h', {});

  const title = props.title ? h('h3.rv-title', {}) : null;
  const wrap = h('div.rv-view', { 'data-rv-id': props.id ?? '' },
    title,
    lead,
    bar,
    now,
    h('div.rv-grid', {},
      h('section.rv-pane.rv-pane-code', {}, codeHead, codeBox, errBox),
      h('section.rv-pane.rv-pane-regs', {}, regHead, regBox),
      h('section.rv-pane.rv-pane-mem', {}, memHead, h('div.rv-memctl', {}, memLabel1, memSel, memLabel2, formSel, memLabel3, addrIn, addrGo), memTable),
      h('section.rv-pane.rv-pane-uart', {}, uartHead, uartPre, uartRow),
    ),
  );
  root.append(wrap);

  ta.value = props.source ?? demo?.source ?? '';
  if (listing) listPre.textContent = listing.text;
  ta.readOnly = !editable;
  ta.setAttribute('aria-label', t(T.editorLabel));

  // ── text and lines ──
  const lines = () => (listing ? listing.text : ta.value).split('\n');
  function sizeText(): void {
    const n = lines().length;
    ta.rows = Math.max(props.rows ?? 10, n + 1);
    gutter.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const ln = i + 1;
      const can = addrOfLine.has(ln);
      const b = h('button.rv-ln', { type: 'button', 'data-line': String(ln), 'aria-label': t(fmt(T.bpLine, { n: ln })), 'aria-pressed': bpLines.has(ln) ? 'true' : 'false', class: [bpLines.has(ln) ? 'rv-bp' : '', can ? '' : 'rv-ln-idle', errors.some((e) => e.line === ln) ? 'rv-ln-err' : ''].filter(Boolean).join(' ') }, String(ln));
      b.addEventListener('click', () => toggleBp(ln));
      return b;
    }));
  }

  function toggleBp(ln: number): void {
    const a = addrOfLine.get(ln);
    if (a === undefined) return;
    if (bpLines.has(ln)) { bpLines.delete(ln); m?.breakpoints.delete(a); say(fmt(T.bpOff, { n: ln })); }
    else { bpLines.add(ln); m?.breakpoints.add(a); say(fmt(T.bp, { n: ln })); }
    touch();
    sizeText();
    paintMarks();
  }

  function paintMarks(): void {
    const out: HTMLElement[] = [];
    for (const e of errors) if (e.line > 0) out.push(h('div.rv-mark.rv-mark-err', { style: `top: calc(${e.line - 1} * var(--rv-lh) + 6px)` }));
    const pc = m?.harts[0].pc;
    const ln = pc !== undefined ? lineOf.get(pc >>> 0) : undefined;
    if (ln && mode !== 'error') out.push(h('div.rv-mark.rv-mark-pc', { style: `top: calc(${ln - 1} * var(--rv-lh) + 6px)` }));
    marks.replaceChildren(...out);
  }

  // ── building ──
  function build(o: { pauseAfter?: number; still?: boolean } = {}): void {
    stop();
    errors = [];
    lineOf = new Map();
    addrOfLine = new Map();
    lastRec = null;
    m = new Machine(config);
    try {
      if (elf && listing) {
        loadElf(m, elf);
        listing.addrOf.forEach((a, i) => { if (a >= 0) { lineOf.set(a >>> 0, i + 1); addrOfLine.set(i + 1, a >>> 0); } });
      } else {
        const own = ta.value;
        const n = own.split('\n').length;
        asm = assemble(props.hidden ? `${own}\n${props.hidden}` : own);
        if (!asm.ok) {
          errors = asm.errors.map((e) => (e.line > n ? { ...e, line: 0 } : e));
          m = null;
        } else {
          loadProgram(m, asm);
          for (const [a, l] of Object.entries(asm.lines)) if (l <= n) { lineOf.set(Number(a) >>> 0, l); if (!addrOfLine.has(l)) addrOfLine.set(l, Number(a) >>> 0); }
        }
      }
    } catch (e) {
      if (!(e instanceof ElfError)) throw e;
      errors = [{ line: 0, msg: e.text }];
      m = null;
    }
    for (const l of [...bpLines]) { const a = addrOfLine.get(l); if (a === undefined) bpLines.delete(l); else m?.breakpoints.add(a); }
    if (m) {
      m.harts[0].x[2] = STACK_TOP | 0; // as a loader would: the stack starts at the top of RAM
      const input = props.input ?? demo?.input;
      if (input) m.uart.input(m, input);
    }
    prev = m ? m.harts[0].x.slice() : new Int32Array(32);
    prevPc = m?.harts[0].pc ?? 0;
    mode = m ? 'still' : 'error';
    errBox.replaceChildren(...(errors.length ? [h('p.small', {}, t(T.errHead)), h('ul.rv-errlist', {}, ...errors.map((e) => h('li', {}, e.line ? `${t(fmt(T.errLine, { n: e.line }))}: ` : '', t(e.msg))))] : []));
    sizeText();
    buildHooks.forEach((f) => f(errors));
    if (!m) { render(); return; }
    const pauseAfter = o.pauseAfter ?? props.pauseAfter ?? 6;
    if (o.still ?? props.still) { leadText = nowSentence(); render(); return; }
    if (pauseAfter === 0) { runFast(); return; }
    if (calm()) {
      m.setJournal(JOURNAL);
      for (let i = 0; i < pauseAfter && !m.halted; i++) m.step();
      pauseHere(true);
      return;
    }
    startSlow(pauseAfter);
  }

  function nowSentence(): Bi {
    if (!m) return bi('', '');
    const pc = m.harts[0].pc >>> 0;
    const w = m.peek(pc);
    const insn = w === undefined ? '—' : disasm(w, pc) ?? hex8(w);
    const ln = lineOf.get(pc);
    return ln ? fmt(T.now, { n: ln, insn, pc: hex8(pc) }) : fmt(T.nowNoLine, { insn, pc: hex8(pc) });
  }

  // ── running ──
  function stop(): void {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function startSlow(n: number): void {
    if (!m) return;
    mode = 'slow';
    m.setJournal(JOURNAL);
    leadText = T.started;
    let left = n;
    const tick = () => {
      if (disposed || !m) return;
      if (left-- <= 0 || m.halted) { pauseHere(true); return; }
      snap();
      lastRec = m.step();
      if (m.bpHit) { pauseHere(false); return; }
      render();
      timer = setTimeout(tick, SLOW_MS);
    };
    render();
    timer = setTimeout(tick, SLOW_MS);
  }

  function runFast(): void {
    if (!m || m.halted) return;
    stop();
    m.setJournal(0);
    mode = 'fast';
    snap();
    lastRec = null;
    const tick = () => {
      if (disposed || !m) return;
      const r = m.run(CHUNK);
      if (r.reason === 'limit') { render(); timer = setTimeout(tick, 0); return; }
      if (r.reason === 'breakpoint') { pauseHere(false, true); return; }
      if (r.reason === 'idle') { mode = 'wait'; m.setJournal(JOURNAL); leadText = T.waiting; uartRow.hidden = false; render(); return; }
      finish();
    };
    render();
    timer = setTimeout(tick, 0);
  }

  function finish(): void {
    if (!m?.halted) return;
    stop();
    mode = 'halted';
    if (!m.journalLength) m.setJournal(JOURNAL);
    leadText = explainHalt(m.halted, m.peek(m.halted.pc ?? 0));
    render();
  }

  function pauseHere(guide: boolean, bp = false): void {
    stop();
    if (!m) return;
    if (m.halted) { finish(); return; }
    mode = 'paused';
    if (!m.journalLength) m.setJournal(JOURNAL);
    const ln = lineOf.get(m.harts[0].pc >>> 0);
    const steps = m.harts[0].steps;
    leadText = (bp || m.bpHit) && ln ? fmt(T.atBp, { n: ln }) : guide ? fmt(T.paused, { n: steps }) : nowSentence();
    if (guide && !touched) firstTouch = true;
    render();
  }

  function snap(): void {
    if (!m) return;
    prev = m.harts[0].x.slice();
    prevPc = m.harts[0].pc;
  }

  function touch(): void {
    touched = true;
    firstTouch = false;
  }

  function doStep(): void {
    touch();
    if (!m) { build({ still: true }); return; }
    if (mode === 'fast' || mode === 'slow') { pauseHere(false); }
    if (m.halted) { finish(); return; }
    if (!m.journalLength && mode !== 'paused') m.setJournal(JOURNAL);
    mode = 'paused';
    snap();
    const bp = m.breakpoints;
    const saved = [...bp];
    bp.clear(); // a step always executes the instruction under the breakpoint
    lastRec = m.step();
    saved.forEach((a) => bp.add(a));
    if (m.halted) { finish(); return; }
    leadText = lastRec ? stepSentence(lastRec, lineOf.get(lastRec.pc >>> 0)) : T.waiting;
    if (!lastRec) { mode = 'wait'; uartRow.hidden = false; }
    ctx?.record?.({ kind: 'explainer.step', explainer: `rvlab.view/${props.id ?? ''}`, step: m.harts[0].steps, total: 0 });
    render();
  }

  function doBack(): void {
    touch();
    if (!m) return;
    stop();
    const pcBefore = m.harts[0].pc;
    snap();
    if (!m.undo()) { leadText = T.backEmpty; render(); return; }
    mode = m.halted ? 'halted' : 'paused';
    const pc = m.harts[0].pc >>> 0;
    const w = m.peek(pc) ?? 0;
    leadText = fmt(T.backDone, { insn: disasm(w, pc) ?? hex8(w) });
    lastRec = null;
    prevPc = pcBefore;
    render();
  }

  function doRun(): void {
    touch();
    if (mode === 'fast' || mode === 'slow') { pauseHere(false); return; }
    if (!m || m.halted) build({ pauseAfter: 0 });
    else runFast();
  }

  btnRun.addEventListener('click', doRun);
  btnStep.addEventListener('click', doStep);
  btnBack.addEventListener('click', doBack);
  btnReset.addEventListener('click', () => { touch(); build({ still: true }); });
  ta.addEventListener('input', () => { sizeText(); });
  uartSend.addEventListener('click', () => {
    if (!m) return;
    m.uart.input(m, uartIn.value + '\n');
    uartIn.value = '';
    if (mode === 'wait') runFast();
  });
  memSel.addEventListener('change', () => { memAt = memSel.value; addrIn.value = ''; renderMem(); });
  formSel.addEventListener('change', () => { memForm = formSel.value as MemForm; renderMem(); });
  addrGo.addEventListener('click', () => { if (addrIn.value.trim()) { memAt = addrIn.value.trim(); renderMem(); } });
  addrIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') addrGo.click(); });

  // ── drawing ──
  function say(b: Bi): void { leadText = b; lead.textContent = t(b); }

  function render(): void {
    if (disposed) return;
    lead.textContent = t(leadText);
    btnRun.textContent = t(mode === 'fast' || mode === 'slow' ? T.pause : T.run);
    btnStep.textContent = t(T.step);
    btnBack.textContent = t(T.back);
    btnReset.textContent = t(T.reset);
    btnBack.disabled = !m || !m.journalLength;
    btnStep.disabled = !m || !!m.halted;
    btnRun.disabled = mode === 'error';
    btnReset.hidden = false;
    const showTouch = firstTouch && !touched;
    btnStep.toggleAttribute('data-touch', showTouch);
    btnRun.toggleAttribute('data-touch', showTouch);
    touchMark.textContent = showTouch ? t(T.touch) : '';
    touchMark.hidden = !showTouch;
    now.textContent = m && !m.halted && mode !== 'fast' ? t(nowSentence()) : '';
    paintMarks();
    renderRegs();
    renderMem();
    const out = m?.uart.text() ?? '';
    uartPre.textContent = out || t(T.empty);
    uartPre.classList.toggle('muted', !out);
  }

  function renderRegs(): void {
    const x = m?.harts[0].x;
    const rows: HTMLElement[] = [];
    const pc = m?.harts[0].pc ?? 0;
    rows.push(h('div.rv-reg' + (m && mode !== 'fast' && pc !== prevPc ? '.rv-chg' : ''), { 'data-reg': 'pc' }, h('span.rv-rn', {}, 'pc'), h('span.rv-rx', {}, ''), h('span.rv-rh', {}, hex8(pc)), h('span.rv-rd', {}, String(pc >>> 0))));
    for (let i = 0; i < 32; i++) {
      const v = x ? x[i] : 0;
      const chg = x && mode !== 'fast' && v !== prev[i];
      rows.push(h('div.rv-reg' + (chg ? '.rv-chg' : ''), { 'data-reg': ABI[i], title: chg ? t(T.changed) : undefined }, h('span.rv-rn', {}, ABI[i]), h('span.rv-rx', {}, `x${i}`), h('span.rv-rh', {}, hex8(v)), h('span.rv-rd', {}, String(v | 0))));
    }
    regBox.replaceChildren(...rows);
  }

  function memBase(): { base: number; mark?: number; markText?: string } {
    if (!m) return { base: 0 };
    const sp = m.harts[0].x[2] >>> 0;
    const pc = m.harts[0].pc >>> 0;
    if (memAt === 'stack') return { base: ((sp & ~3) - 16) >>> 0, mark: sp, markText: t(T.spHere) };
    if (memAt === 'code') return { base: ((pc & ~3) - 16) >>> 0, mark: pc, markText: t(T.pcHere) };
    if (memAt === 'data') return { base: (asm?.data.addr ?? m.ramBase) >>> 0 };
    const sym = asm?.symbols[memAt];
    if (sym !== undefined) return { base: sym >>> 0 };
    const n = Number(memAt);
    return Number.isFinite(n) ? { base: (n & ~3) >>> 0 } : { base: (asm?.data.addr ?? m.ramBase) >>> 0 };
  }

  function renderMem(): void {
    memSel.replaceChildren(...(['data', 'stack', 'code'] as const).map((k) => h('option', { value: k, selected: memAt === k ? true : undefined }, t(k === 'data' ? T.data : k === 'stack' ? T.stack : T.codeAt))));
    if (!['data', 'stack', 'code'].includes(memAt)) memSel.append(h('option', { value: memAt, selected: true }, memAt));
    formSel.replaceChildren(...(['hex', 'dec', 'ascii', 'insn'] as const).map((k) => h('option', { value: k, selected: memForm === k ? true : undefined }, t(T[k]))));
    if (!m) { memTable.replaceChildren(); return; }
    const { base, mark, markText } = memBase();
    const written = new Set((lastRec?.writes ?? []).map((w) => (w.addr & ~3) >>> 0));
    const rows: HTMLElement[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (base + i * 4) >>> 0;
      const w = m.peek(a);
      let shown: string;
      if (w === undefined) shown = '—';
      else if (memForm === 'hex') shown = `${hex8(w)}   ${[0, 1, 2, 3].map((k) => ((w >>> (8 * k)) & 255).toString(16).padStart(2, '0')).join(' ')}`;
      else if (memForm === 'dec') shown = String(w | 0);
      else if (memForm === 'ascii') shown = [0, 1, 2, 3].map((k) => { const c = (w >>> (8 * k)) & 255; return c >= 32 && c < 127 ? String.fromCharCode(c) : '·'; }).join(' ');
      else shown = disasm(w, a) ?? '—';
      const here = mark !== undefined && a === ((mark & ~3) >>> 0);
      rows.push(h('div.rv-mem' + (written.has(a) ? '.rv-chg' : '') + (here ? '.rv-here' : ''), { 'data-addr': hex8(a) }, h('span.rv-ma', {}, hex8(a)), h('span.rv-mv', {}, shown), here ? h('span.rv-mm', {}, markText ?? '') : null));
    }
    memTable.replaceChildren(...rows);
  }

  function labels(): void {
    if (title && props.title) title.textContent = t(props.title);
    codeHead.textContent = t(listing ? T.listing : T.code);
    regHead.textContent = t(T.regs);
    memHead.textContent = t(T.mem);
    uartHead.textContent = t(T.uart);
    memLabel1.textContent = t(T.where);
    memLabel2.textContent = t(T.form);
    memLabel3.textContent = t(T.addr);
    addrGo.textContent = t(T.go);
    uartSend.textContent = t(T.send);
    uartLabel.textContent = t(T.sendLabel);
    ta.setAttribute('aria-label', t(T.editorLabel));
    sizeText();
    render();
  }

  const offLang = onLangChange(() => labels());
  labels();

  // The program starts when the view comes into sight (or at once without IntersectionObserver).
  let started = false;
  const start = () => { if (!started && !disposed) { started = true; build(); } };
  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined' && !props.still) {
    io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io?.disconnect(); start(); } }, { threshold: 0.2 });
    io.observe(wrap);
  } else start();

  return {
    root: wrap,
    text: () => ta.value,
    setText(s: string) { ta.value = s; sizeText(); },
    rebuild(o) { started = true; build(o ?? { still: true }); },
    machine: () => m,
    program: () => (m ? asm : null),
    onBuild(fn) { buildHooks.push(fn); },
    dispose() {
      disposed = true;
      stop();
      io?.disconnect();
      offLang();
      wrap.remove();
    },
    describe() {
      const x = m?.harts[0].x;
      const regs = x ? ABI.map((n, i) => `${n}=${x[i] | 0}`).filter((_, i) => x[i] !== 0).join(' ') : '';
      return `${t(leadText)} ${regs} ${m?.uart.text() ?? ''}`.trim();
    },
  };
}

/** The widget `rvlab.view`. */
export function mountRvlabView(el: HTMLElement, props: RvlabViewProps, ctx: WidgetCtx): Mounted {
  const v = createRvView(el, props, ctx);
  return { dispose: () => v.dispose(), describe: () => v.describe() };
}
