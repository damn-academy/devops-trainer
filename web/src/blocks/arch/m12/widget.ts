// The microprogram editor of module 12 (widget `arch.m12.mc`) and its exam
// form (`arch.m12.exam`): the control store of Krokha-8 as a matrix of dots,
// rows are microinstructions and columns are control signals, next to the
// machine with its registers, its memory and the bus written in large
// digits. It opens with a running demo (an instruction that already works,
// narrated microstep by microstep) and a guided first touch; then the
// learner sets and clears dots in the rows of the instruction of the task,
// steps through a test program and presses the check, which runs every test
// program on the logic engine and compares the machine with the reference
// interpreter (machine.ts). A passed check completes the section and
// reports `logic` facts. The matrix is made of buttons, so it works by touch
// on a phone and by keyboard; on a narrow screen it scrolls inside its box.

import { calm, h } from '../../../core/dom';
import { bi, fmt, lang, onLangChange, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { CycleSim } from '../../../engine/logic/cycle';
import { logicFacts } from '../../../engine/logic/facts';
import { flatten } from '../../../engine/logic/flatten';
import type { CheckResult } from '../../../engine/logic/spec';
import { readMs } from '../../deep/explainers/kit';
import { assemble, BY_NAME, controlStore, disasm, has, NSIG, rowOf, SIGNAL_INFO, SIGNALS, TASK, withRows, type Mnemonic, type SigGroup } from './isa';
import { checkTask, runMachine, type Engine12, type Micro, type Run, type TaskResult } from './machine';
import { microCaption, rowOwner } from './say';
import './m12.css';

const ENG: Engine12 = { flatten, CycleSim };

export interface McProps {
  /** The id of this editor: facts are reported under it. */
  id: string;
  /** The task (isa.ts TASKS). */
  task: string;
  /** The task in words. */
  text?: Bi;
  /** The running demo: an instruction whose ready microprogram is shown and played on a program. */
  demo?: { insn: Mnemonic; program: string };
  noDemo?: boolean;
  title?: Bi;
}

const T = {
  groups: { out: bi('пишут на шину', 'write to the bus'), in: bi('читают с шины', 'read from the bus'), alu: bi('АЛУ, PC и останов', 'ALU, PC and halt'), seq: bi('следующая строка', 'next row') } as Record<SigGroup, Bi>,
  row: bi('строка', 'row'),
  fetch: bi('выборка', 'fetch'),
  bus: bi('шина', 'bus'),
  busZ: bi('на шину никто не пишет', 'nobody writes the bus'),
  busX: bi('конфликт', 'conflict'),
  writes: bi('пишет', 'writes'),
  reads: bi('читают', 'read'),
  nobody: bi('никто', 'nobody'),
  step: bi('Шаг вперёд', 'Step forward'),
  back: bi('Шаг назад', 'Step back'),
  first: bi('В начало', 'To the start'),
  play: bi('Пуск', 'Run'),
  pause: bi('Пауза', 'Pause'),
  check: bi('Проверить микропрограмму', 'Check the microprogram'),
  clear: bi('Стереть мои строки', 'Clear my rows'),
  program: bi('Программа', 'Program'),
  touch: bi('Нажмите сюда', 'Press here'),
  build: bi('Написать {m} самому', 'Write {m} yourself'),
  again: bi('Показать пример снова', 'Show the example again'),
  demoHead: bi('Пример: готовая микропрограмма {m} исполняет программу {p}', 'An example: the ready microprogram of {m} runs the program {p}'),
  buildHead: bi('Ваша микропрограмма команды {m}: строки {a}–{b}', 'Your microprogram of {m}: rows {a}–{b}'),
  step0: bi('Машина готова к запуску. Нажмите «Шаг вперёд», чтобы выполнить первую строку, или «Пуск».', 'The machine is ready. Press “Step forward” to run the first row, or “Run”.'),
  micro: bi('Микрошаг {k} из {n}', 'Microstep {k} of {n}'),
  stopped: bi('Программа дошла до HLT. Всего микрошагов в ней {n}, а вывод такой: {o}.', 'The program reached HLT. It took {n} microsteps, and its output is {o}.'),
  noHalt: bi('Программа не дошла до HLT за {n} микрошагов.', 'The program did not reach HLT within {n} microsteps.'),
  passed: bi('Микропрограмма прошла все тестовые программы, {n} из {n}: после каждой состояние регистров и памяти совпало с описанием команды.', 'The microprogram passed all test programs, {n} of {n}: after each the registers and memory matched the definition of the instruction.'),
  failed: bi('Прошли {p} из {n} тестовых программ.', '{p} of {n} test programs passed.'),
  other: bi('строка {r} из микропрограммы {m}', 'row {r} of the microprogram of {m}'),
  cell: bi('Строка {r}, столбец {c}: {d}', 'Row {r}, column {c}: {d}'),
  on: bi('точка стоит', 'dot set'),
  off: bi('точки нет', 'no dot'),
  locked: bi('эту строку менять нельзя', 'this row cannot be changed'),
  memory: bi('память', 'memory'),
  replay: bi('Программа «{n}» загружена: пройдите её по шагам и найдите место ошибки.', 'The program “{n}” is loaded: step through it and find where it goes wrong.'),
};

const GROUPS: SigGroup[] = ['out', 'in', 'alu', 'seq'];
const hex2 = (x: number) => x.toString(16).toUpperCase().padStart(2, '0');

const storeKey = (ctx: WidgetCtx, id: string) => `dt-m12:${ctx.lessonId ?? ''}/${id}`;

function loadRows(ctx: WidgetCtx, id: string): number[] | null {
  if (ctx.exam) return null;
  try {
    const raw = globalThis.localStorage?.getItem(storeKey(ctx, id));
    const xs = raw ? (JSON.parse(raw) as unknown) : null;
    return Array.isArray(xs) && xs.length === 4 && xs.every((x) => typeof x === 'number') ? (xs as number[]) : null;
  } catch { return null; }
}

function saveRows(ctx: WidgetCtx, id: string, rows: number[]) {
  if (ctx.exam) return;
  try { globalThis.localStorage?.setItem(storeKey(ctx, id), JSON.stringify(rows)); } catch { /* storage is a convenience */ }
}

export function mountMc(root: HTMLElement, props: McProps, ctx: WidgetCtx): Mounted {
  const task = TASK.get(props.task);
  if (!task) { root.append(h('p.err', {}, `unknown task ${props.task}`)); return { dispose() {} }; }
  const insn = task.insn;
  const code = BY_NAME.get(insn)!.code;
  const demo = props.noDemo ? undefined : props.demo;
  const el = h('div.m12');
  root.append(el);

  let phase: 'demo' | 'build' = demo ? 'demo' : 'build';
  let rows = loadRows(ctx, props.id) ?? [0, 0, 0, 0];
  let prog = 0;
  let run: Run;
  let k = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let playing = false;
  let touched = false;
  let result: { ok: boolean; text: Bi } | null = null;
  let passed = false;
  let disposed = false;

  const baseStore = controlStore([insn]);
  const demoRows = () => (demo ? rowOf(BY_NAME.get(demo.insn)!.code) : rowOf(code));
  const editAt = () => (phase === 'demo' ? demoRows() : rowOf(code));
  const store = () => (phase === 'demo' ? controlStore() : withRows(baseStore, insn, rows));
  const program = () => assemble(phase === 'demo' ? demo!.program : task.tests[prog].src);
  const recompute = () => { run = runMachine(ENG, store(), program()); k = Math.min(k, run.steps.length - 1); };

  const status = h('p.m12-status', { role: 'status', 'aria-live': 'polite' });
  const head = h('h4.m12-head');
  const machine = h('div.m12-machine');
  const controls = h('div.m12-controls');
  const matrixBox = h('div.m12-matrix-box');
  const out = h('div.m12-result', { 'aria-live': 'polite' });
  if (props.title) el.append(h('h3', {}, t(props.title)));
  if (props.text) el.append(h('p.m12-task', {}, t(props.text)));
  el.append(head, status, machine, controls, matrixBox, out);

  const cur = (): Micro | undefined => (k >= 0 ? run.steps[k] : undefined);

  function caption(): string {
    const m = cur();
    if (!m) return t(T.step0);
    const c = t(microCaption(m));
    if (k === run.steps.length - 1) {
      const end = run.halted ? fmt(T.stopped, { n: run.steps.length, o: run.final.out.join(', ') || '—' }) : fmt(T.noHalt, { n: run.steps.length });
      return `${c} ${t(end)}`;
    }
    return c;
  }

  function stop() { playing = false; if (timer) clearTimeout(timer); timer = undefined; }

  function advance() {
    if (k < run.steps.length - 1) k++;
    render();
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    if (!playing || disposed) return;
    if (k >= run.steps.length - 1) { playing = false; render(); return; }
    const pace = phase === 'demo' && !touched ? Math.min(6000, readMs(caption())) : 900;
    timer = setTimeout(() => { advance(); schedule(); }, pace);
  }

  function touch() { if (!touched) { touched = true; stop(); } }

  function enterBuild() {
    stop();
    touched = true;
    phase = 'build';
    el.dataset.phase = 'build';
    k = -1;
    recompute();
    render();
  }

  function enterDemo() {
    stop();
    phase = 'demo';
    el.dataset.phase = 'demo';
    touched = false;
    k = -1;
    recompute();
    playing = !calm();
    render();
    schedule();
  }

  function toggle(r: number, s: number) {
    if (phase !== 'build') return;
    rows = rows.map((w, i) => (i === r ? w ^ (1 << s) : w));
    saveRows(ctx, props.id, rows);
    result = null;
    stop();
    recompute();
    render();
  }

  function report(r: TaskResult) {
    const cr: CheckResult = { spec: task!.id, pass: r.pass, passed: r.passed, total: r.total, violations: [], conflicts: [], ...(r.message ? { error: { code: 'microprogram', message: r.message } } : {}) } as CheckResult;
    const facts = logicFacts(props.id, { chip: 'krokha', mode: 'cycle', checks: [cr], conflicts: r.conflicts }, lang() === 'en' ? 'en' : 'ru');
    ctx.reportFacts?.({ [props.id]: facts });
  }

  function check() {
    touch();
    stop();
    const r = checkTask(ENG, task!, rows);
    report(r);
    if (r.pass) {
      result = { ok: true, text: fmt(T.passed, { n: r.total }) };
      if (!passed) {
        passed = true;
        ctx.record({ kind: 'task.pass', task: `${ctx.lessonId ?? ''}/${props.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: [] } as never);
        ctx.complete();
      }
    } else {
      const f = fmt(T.failed, { p: r.passed, n: r.total });
      result = { ok: false, text: bi(`${f.ru} ${r.message?.ru ?? ''}`, `${f.en} ${r.message?.en ?? ''}`) };
      // Load the failing program, at the conflict if there is one, so the learner can see it happen.
      if (r.failed) {
        const i = task!.tests.findIndex((x) => x.name === r.failed!.name);
        if (i >= 0) prog = i;
        recompute();
        k = r.failed.run.conflict ? r.failed.run.conflict.k : -1;
      }
    }
    render();
  }

  function renderMachine() {
    const m = cur();
    const regs = m ? m.regs : run.steps[0]?.regs ?? { pc: 0, mar: 0, ir: 0, a: 0, b: 0, c: 0, out: 0, z: 1 };
    const mem = m ? m.mem : program();
    const w = m?.ctl ?? 0;
    const lit = (s: (typeof SIGNALS)[number]) => (has(w, s) ? ' m12-w' : '');
    const litIn = (s: (typeof SIGNALS)[number]) => (has(w, s) ? ' m12-r' : '');
    const reg = (name: string, v: string, cls: string, sub?: string) => h(`div.m12-reg${cls}`, {}, h('span.m12-reg-n', {}, name), h('span.m12-reg-v', {}, v), sub ? h('span.m12-reg-s', {}, sub) : null);
    const busTxt = m ? (m.conflict ? `X · ${t(T.busX)}` : m.bus === null ? 'Z' : String(m.bus)) : '—';
    const writers = m ? m.writers.map((s) => t(SIGNAL_INFO[SIGNALS.indexOf(s)].head)).join(' + ') : '';
    const readers = m ? m.readers.map((s) => t(SIGNAL_INFO[SIGNALS.indexOf(s)].head)).join(', ') : '';
    machine.replaceChildren(
      h('div.m12-regs', {},
        reg('PC', String(regs.pc), lit('pco') + litIn('pci') + (has(w, 'pcinc') ? ' m12-r' : '')),
        reg('MAR', String(regs.mar), litIn('mari')),
        reg('IR', hex2(regs.ir), lit('iro') + litIn('iri'), disasm(regs.ir)),
        reg('A', String(regs.a), lit('ao') + litIn('ai'), regs.z ? 'Z = 1' : 'Z = 0'),
        reg('B', String(regs.b), lit('bo') + litIn('bi')),
        reg('Σ', has(w, 'sub') ? 'A−B' : 'A+B', lit('alo')),
        reg('C', String(regs.c), has(w, 'fi') ? ' m12-r' : ''),
        reg('OUT', String(regs.out), litIn('outi')),
      ),
      h(`div.m12-bus${m?.conflict ? ' m12-bus-x' : ''}`, {},
        h('span.m12-bus-n', {}, t(T.bus)),
        h('span.m12-bus-v', {}, busTxt),
        h('span.m12-bus-who', {}, m ? `${t(T.writes)}: ${writers || t(T.nobody)} → ${t(T.reads)}: ${readers || t(T.nobody)}` : ''),
      ),
      h('div.m12-mem', { 'aria-label': t(T.memory) }, ...mem.map((x, i) => h(`span.m12-cell${i === regs.mar ? ' m12-mar' : ''}${m && has(w, 'ramo') && i === regs.mar ? ' m12-w' : ''}${m && has(w, 'rami') && i === regs.mar ? ' m12-r' : ''}`, { title: `M[${i}] = ${x}` }, h('small', {}, String(i)), String(x)))),
    );
  }

  function renderControls() {
    controls.replaceChildren();
    if (phase === 'build') {
      const sel = h('select.m12-prog', { 'aria-label': t(T.program), onchange: (e: Event) => { prog = Number((e.target as HTMLSelectElement).value); k = -1; stop(); recompute(); render(); } }) as HTMLSelectElement;
      task!.tests.forEach((tp, i) => sel.append(h('option', { value: i, ...(i === prog ? { selected: true } : {}) }, `${i + 1}. ${t(tp.name)}`)));
      controls.append(h('label.m12-prog-l', {}, `${t(T.program)} `, sel));
    }
    const btn = (label: Bi, fn: () => void, cls = '', extra: Record<string, string> = {}) => h(`button.btn${cls}`, { type: 'button', onclick: fn, ...extra }, t(label));
    const row = h('div.m12-btns');
    row.append(
      btn(T.first, () => { touch(); stop(); k = -1; render(); }, '.ghost'),
      btn(T.back, () => { touch(); stop(); if (k >= 0) k--; render(); }, '.ghost'),
      btn(T.step, () => { touch(); stop(); advance(); }, phase === 'demo' && !touched ? '.m12-first' : '', phase === 'demo' && !touched ? { 'data-touch': '1' } : {}),
      btn(playing ? T.pause : T.play, () => { touch(); if (playing) { stop(); render(); } else { if (k >= run.steps.length - 1) k = -1; playing = true; render(); schedule(); } }, '.ghost'),
    );
    if (phase === 'demo') {
      row.append(btn(fmt(T.build, { m: insn }), enterBuild, '.primary'));
    } else {
      row.append(btn(T.check, check, '.primary'));
      row.append(btn(T.clear, () => { rows = [0, 0, 0, 0]; saveRows(ctx, props.id, rows); result = null; stop(); k = -1; recompute(); render(); }, '.ghost'));
      if (demo) row.append(btn(T.again, enterDemo, '.ghost'));
    }
    if (phase === 'demo' && !touched) controls.append(h('span.m12-touch', {}, t(T.touch)));
    controls.append(row);
  }

  function renderMatrix() {
    const m = cur();
    const at = editAt();
    const shown: { r: number; edit: boolean }[] = [0, 1, 2].map((r) => ({ r, edit: false }));
    for (let i = 0; i < 4; i++) shown.push({ r: at + i, edit: phase === 'build' });
    const curRow = m?.row ?? -1;
    const extra = m && !shown.some((x) => x.r === curRow) ? curRow : -1;
    const st = store();
    const table = h('table.m12-matrix');
    const g = h('tr');
    g.append(h('th', {}, ''));
    for (const grp of GROUPS) g.append(h(`th.m12-g.m12-g-${grp}`, { colspan: SIGNAL_INFO.filter((s) => s.group === grp).length }, t(T.groups[grp])));
    const hr = h('tr');
    hr.append(h('th.m12-rh', {}, t(T.row)));
    SIGNAL_INFO.forEach((s) => hr.append(h(`th.m12-h.m12-g-${s.group}${m && has(m.ctl, s.id) ? ' m12-on' : ''}`, { scope: 'col' }, t(s.head))));
    table.append(h('thead', {}, g, hr));
    const body = h('tbody');
    const line = (r: number, edit: boolean, label: string) => {
      const w = edit ? rows[r - at] : st[r];
      const tr = h(`tr${r === curRow ? '.m12-cur' : ''}${edit ? '.m12-edit' : '.m12-lock'}`);
      tr.append(h('th.m12-rh', { scope: 'row' }, r === curRow ? '▶ ' : '', label));
      for (let s = 0; s < NSIG; s++) {
        const on = ((w >>> s) & 1) === 1;
        const info = SIGNAL_INFO[s];
        const aria = `${t(fmt(T.cell, { r, c: t(info.head), d: t(info.does) }))}. ${t(on ? T.on : T.off)}${edit ? '' : `, ${t(T.locked)}`}`;
        const b = h(`button.m12-dot.m12-g-${info.group}${on ? ' m12-dot-on' : ''}`, { type: 'button', 'aria-pressed': on ? 'true' : 'false', 'aria-label': aria, title: t(info.does), 'data-r': r, 'data-s': s, ...(edit ? {} : { 'aria-disabled': 'true' }), onclick: () => { if (edit) toggle(r - at, s); } }, on ? '●' : '');
        tr.append(h('td', {}, b));
      }
      body.append(tr);
    };
    for (const x of shown) line(x.r, x.edit, x.r < 3 ? `${x.r} · ${t(T.fetch)}` : `${x.r} · ${x.r === at ? (phase === 'demo' ? demo!.insn : insn) : ''}`.replace(/ · $/, ''));
    if (extra >= 0) line(extra, false, t(fmt(T.other, { r: extra, m: rowOwner(extra) })));
    table.append(body);
    matrixBox.replaceChildren(table);
  }

  function render() {
    if (disposed) return;
    const p = phase === 'demo' ? demo!.program.replace(/;\s*\d+:.*$/, '') : '';
    head.textContent = phase === 'demo' ? t(fmt(T.demoHead, { m: demo!.insn, p })) : t(fmt(T.buildHead, { m: insn, a: rowOf(code), b: rowOf(code) + 3 }));
    status.textContent = `${k >= 0 ? `${t(fmt(T.micro, { k: k + 1, n: run.steps.length }))}. ` : ''}${caption()}`;
    renderMachine();
    renderControls();
    renderMatrix();
    out.replaceChildren();
    if (result) out.append(h(`p.${result.ok ? 'm12-ok' : 'm12-bad'}`, {}, t(result.text)));
  }

  el.dataset.phase = phase;
  recompute();
  const offLang = onLangChange(() => render());
  render();
  if (phase === 'demo' && !calm()) {
    let started = false;
    const go = () => { if (!started && !disposed) { started = true; playing = true; render(); schedule(); } };
    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { threshold: 0.2 });
      io.observe(root);
    } else go();
  }

  return {
    dispose() { disposed = true; stop(); offLang(); },
    describe: () => [props.text ? t(props.text) : '', status.textContent ?? '', result ? t(result.text) : ''].filter(Boolean).join('\n'),
  };
}

/** The exam widget `arch.m12.exam`: a microprogram editor per exam task, each reporting its facts by its id. */
export interface McExamProps { editors: Record<string, McProps> }

export function mountMcExam(root: HTMLElement, props: McExamProps, ctx: WidgetCtx): Mounted {
  const merged: Record<string, unknown> = {};
  const children: Mounted[] = [];
  const drawn = ctx.examTasks;
  for (const [taskId, ed] of Object.entries(props.editors)) {
    if (drawn?.length && !drawn.includes(taskId)) continue;
    const box = h('section.m12-exam-task', { 'data-task': taskId });
    root.append(box);
    children.push(mountMc(box, { ...ed, noDemo: true }, { ...ctx, reportFacts: (f) => { Object.assign(merged, f); ctx.reportFacts?.({ ...(merged as Record<string, never>) }); } }));
  }
  return { dispose: () => children.splice(0).forEach((m) => m.dispose()), describe: () => children.map((m) => m.describe?.() ?? '').join('\n\n') };
}
