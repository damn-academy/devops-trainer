// The circuit editor of the logic engine (widget `logic.editor`, plan §9.1).
//
// It opens with a circuit that already works (project rule of 31.12.2026):
// a running preset (`demo`) plays input changes with a sentence after each
// step, and the first touch is guided — a mark on one input of the circuit
// and two buttons, «switch this input» and «build it yourself». Then the
// learner builds the task circuit: a palette on the left (search by name,
// Enter adds the first match), the schematic in the middle with orthogonal
// wires coloured and labelled by value, and a side panel with the task and
// its check, the truth table, the waveform, the counters with the critical
// path, the text form of the circuit and the virtual VGA monitor.
//
// Everything works from the keyboard (ДОС-1, ДОС-3): parts and pins take
// focus with Tab, Enter on a pin lists the pins it may be joined to, Delete
// removes a part, arrows move it, Ctrl+Z undoes; changes are announced in an
// aria-live region. Screens narrower than 768 px get a view and simulate
// mode: the circuit runs, inputs switch, the table and the waveform work,
// and a table task can be solved there; building from scratch needs a wider
// screen, which the editor says once.
//
// The simulation runs in a Web Worker through the engine's protocol
// (client.ts), the check is the engine's `checkChip` against a spec looked
// up by id, and in an exam the editor reports `logic.facts/v1`.

import { clear, calm, h, s } from '../../../core/dom';
import { bi, fmt, lang, onLangChange, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { DemoPlayer, type Demo } from '../demos';
import { logicFacts } from '../facts';
import { pieces, PRIMS } from '../primitives';
import { REFERENCE_SPECS } from '../refs';
import type { DeviceState, SettleResult } from '../sim';
import type { CheckResult, ChipSpec, Inputs, SeqStep } from '../spec';
import { libraryFile, mergeLibrary, replicaLibraryFile, replicaSpecs } from '../library';
import { circuitKey, exportCircuit, importCircuit, loadCircuit, loadLibrary, saveCircuit, saveLibraryChip } from '../storage';
import type { CircuitFile, EngineError as EngineInfo, Mode, Val } from '../types';
import { toNumber } from '../values';
import { openEngine, type Engine } from './client';
import { COURSE_SPECS, findDemo } from './course';
import { drawPart, type PartState } from './draw';
import { autoLayout, describe, EditModel, epName, extent, nets, partBox, partName, pins, portSpots, route, startFor, type Look, type Pin } from './model';
import { mountSeqTable } from './seq';
import { mountTable, mountVga, mountWave, type Panel } from './views';
import { mountFpga, mountVerilog } from './hdl-views';
import type { ChoiceTask, SignalsTask } from './cpu-views';
import './editor.css';

export type ViewId = 'table' | 'wave' | 'path' | 'counts' | 'text' | 'vga' | 'verilog' | 'fpga';

export interface LogicEditorProps {
  /** Unique in the course: the learner's circuit is saved under it, and an exam reads its facts by this id. */
  id: string;
  title?: Bi;
  /** A running preset shown first: an engine demo or a course's LOGIC_DEMOS id. */
  demo?: string;
  /** The circuit the learner starts from (default: the spec's ports and no parts). */
  start?: CircuitFile;
  /** The spec the circuit is checked against. */
  spec?: string;
  /** Part types in the palette. */
  palette?: string[];
  mode?: Mode;
  look?: Look;
  views?: ViewId[];
  /** The task, one or two sentences over the check button. */
  task?: Bi;
  /** The control marked for the first touch: `input:<name>` (default: the first input of the demo). */
  firstTouch?: string;
  /** The rows of the phone table (default: the spec's test vectors, at most 256): a short list for a chip with wide inputs. */
  phoneRows?: Inputs[];
  /**
   * On a narrow screen the task is to fill in the truth table of the spec (`table`), or, for a circuit
   * with memory, the outputs after each step of a clock sequence of the spec (`sequence`, tab «Такты»).
   */
  phoneTask?: 'table' | 'sequence' | 'signals' | 'trace' | 'choice';
  /** phoneTask 'signals' (module 11): predict the control signals of a few instructions. */
  phoneSignals?: SignalsTask;
  /** phoneTask 'trace' (module 11): step the reference processor through a program of the spec and predict every jump. */
  phoneTrace?: { program: string };
  /** phoneTask 'choice' (module 11): one question with options, such as the source a multiplexer should take. */
  phoneChoice?: ChoiceTask;
  /**
   * Several tasks build one circuit (the processor of module 11 grows over four lessons): they save it
   * under this name instead of the lesson and the task id, so the next task starts where the last one stopped.
   */
  carry?: string;
  /** The steps of the clock steps tab and of the phone task (default: the first sequence of the spec). */
  phoneSteps?: SeqStep[];
  /** Default delays by primitive kind (event mode). */
  delays?: Record<string, number>;
  /** The mode of the virtual monitor. */
  vgaMode?: string;
  /** The section completes when the monitor shows a frame with this hash. */
  frameHash?: string;
  /** Start in the build phase without the demo (exams). */
  noDemo?: boolean;
  /**
   * Chips of the learner's library offered in the palette (true: all of them;
   * a list: these names). A chip enters the library when it passes a spec
   * that declares `library`.
   */
  library?: boolean | string[];
}

const T = {
  build: bi('Собрать самому', 'Build it yourself'),
  again: bi('Показать ещё раз', 'Show it again'),
  pause: bi('Пауза', 'Pause'),
  play: bi('Продолжить показ', 'Resume the demo'),
  touch: bi('Нажмите сюда', 'Press here'),
  toggle: bi('Переключить вход {n}', 'Switch input {n}'),
  press: bi('Нажать кнопку {n}', 'Press button {n}'),
  release: bi('Отпустить кнопку {n}', 'Release button {n}'),
  youPressed: bi('Вы нажали кнопку {n}, и по её проводу управления пошла единица. {lamps}', 'You pressed button {n}, and its control wire now carries 1. {lamps}'),
  youReleased: bi('Вы отпустили кнопку {n}, и на её проводе управления теперь ноль. {lamps}', 'You released button {n}, and its control wire now carries 0. {lamps}'),
  demoStep: bi('Показ, шаг {k} из {n}', 'Demo, step {k} of {n}'),
  youToggled: bi('Вы подали на вход {n} значение {v}. Схема пересчитала выходы: {outs}.', 'You set input {n} to {v}. The circuit recomputed its outputs: {outs}.'),
  search: bi('Найти элемент: например, «и» или nand', 'Find a part, for example “and” or nand'),
  palette: bi('Элементы', 'Parts'),
  add: bi('Добавить {n}', 'Add {n}'),
  check: bi('Проверить схему', 'Check the circuit'),
  checking: bi('Проверяю…', 'Checking…'),
  passed: bi('Схема прошла проверку. Тест перебрал комбинации входов и для каждой сравнил выходы с условием; совпали все, их было {n}.', 'The circuit passed the check. The test went through the input combinations and compared the outputs with the specification for each; all {n} matched.'),
  saved: bi('Микросхема {c} («{l}») сохранена в вашей библиотеке: в следующих заданиях она будет в палитре как готовая деталь.', 'Chip {c} (“{l}”) is saved in your library: in later tasks it is in the palette as a ready part.'),
  undo: bi('Отменить', 'Undo'),
  redo: bi('Вернуть', 'Redo'),
  reset: bi('Начать заново', 'Start over'),
  exportJ: bi('Сохранить в файл', 'Save to a file'),
  importJ: bi('Загрузить из файла', 'Load from a file'),
  tick: bi('Шаг такта', 'Clock step'),
  run: bi('Запустить', 'Run'),
  stop: bi('Остановить', 'Stop'),
  stopWhen: bi('Остановить, когда провод', 'Stop when wire'),
  equals: bi('равен', 'equals'),
  connectFrom: bi('Соединить {a} с:', 'Connect {a} to:'),
  noCandidates: bi('Подходящих выводов нет: провод соединяет только выводы одной ширины, и два выхода соединять нельзя.', 'There are no suitable pins: a wire joins only pins of the same width, and two outputs cannot be joined.'),
  cancel: bi('Отмена', 'Cancel'),
  remove: bi('Удалить элемент', 'Remove the part'),
  removeWire: bi('Удалить провод {a} — {b}', 'Remove the wire {a} — {b}'),
  inputsN: bi('Число входов', 'Number of inputs'),
  selectN: bi('Число битов выбора', 'Number of select bits'),
  widthN: bi('Ширина в битах', 'Width in bits'),
  valueN: bi('Значение', 'Value'),
  narrow: bi('На узком экране схему можно запускать, переключать входы и смотреть таблицу и осциллограмму. Собирать схему с нуля удобнее на экране шире 768 пикселей: откройте этот урок на компьютере, и ваша схема будет ждать вас там, где вы остановились.', 'On a narrow screen you can run the circuit, switch its inputs and look at the table and the waveform. Building a circuit from scratch needs a screen wider than 768 pixels: open this lesson on a computer, and your circuit will be waiting where you left it.'),
  tabTask: bi('Задание', 'Task'),
  tabTable: bi('Таблица', 'Table'),
  tabSteps: bi('Такты', 'Clock steps'),
  narrowSeq: bi('На телефоне задание другое: откройте вкладку «Такты» и заполните, что покажут выходы схемы после каждого шага. Шаги те же, что проверяет движок.', 'On a phone the task is different: open the tab “Clock steps” and fill in what the circuit’s outputs show after each step. The steps are the ones the engine checks.'),
  stepsOk: bi('Все шаги заполнены верно.', 'Every step is filled in correctly.'),
  tabWave: bi('Осциллограмма', 'Waveform'),
  tabCounts: bi('Счётчики', 'Counters'),
  tabCpu: bi('Процессор', 'Processor'),
  narrowCpu: bi('На телефоне задание другое: откройте вкладку «Процессор» и выполните его там. Собрать процессор можно на экране шире 768 пикселей.', 'On a phone the task is different: open the tab “Processor” and do it there. The processor itself can be built on a screen wider than 768 pixels.'),
  cpuPassed: bi('Процессор прошёл все {p} программ: {n} команд, и после каждой он сделал то же, что эталон. Тактов на команду (CPI): {cpi}.', 'The processor passed all {p} programs: {n} instructions, and after each one it did the same as the reference. Clock periods per instruction (CPI): {cpi}.'),
  tabText: bi('Текстом', 'As text'),
  tabVga: bi('Монитор', 'Monitor'),
  tabPart: bi('Элемент', 'Part'),
  tabVerilog: bi('Verilog', 'Verilog'),
  tabFpga: bi('ПЛИС', 'FPGA'),
  fpgaOk: bi('Разложенная по таблицам схема прошла те же тесты и заняла таблиц: {n} из {m} разрешённых.', 'The circuit laid out on tables passed the same tests and took {n} of the {m} tables allowed.'),
  crit: bi('Показать критический путь', 'Show the critical path'),
  hot: bi('Подсветить провода, которые изменились', 'Highlight the wires that changed'),
  countSame: bi('Транзисторов в схеме {m}, столько же, сколько в эталонной.', 'The circuit has {m} transistors, as many as the reference one.'),
  countMore: bi('Транзисторов в схеме {m}, а в эталонной {r}: попробуйте обойтись меньшим числом.', 'The circuit has {m} transistors, and the reference one has {r}: try to do with fewer.'),
  countLess: bi('Транзисторов в схеме {m}, меньше, чем в эталонной ({r}).', 'The circuit has {m} transistors, fewer than the reference one ({r}).'),
  counts: bi('Элементов: {p}. Транзисторов по стоимости КМОП: {t}. Самый длинный путь сигнала проходит через {d} вентилей, его задержка {dl} единиц времени.', 'Parts: {p}. Transistors at CMOS cost: {t}. The longest signal path goes through {d} gates, and its delay is {dl} time units.'),
  loop: bi('В схеме есть петля обратной связи, поэтому длина пути через неё не определена.', 'The circuit has a feedback loop, so the length of a path through it is not defined.'),
  legendKeys: bi('Провод, по которому идёт ток от батареи или на котором нажатая кнопка, зелёный и подписан «1»; провод без тока тёмный и подписан «0».', 'A wire that carries current from the battery, or comes from a pressed button, is green and labelled “1”; a wire without current is dark and labelled “0”.'),
  legend: bi('Провод с единицей светлый и подписан «1», с нулём тёмный и подписан «0», неизвестное значение красное с «X», а провод, который никто не ведёт, пунктирный с «Z». Шина рисуется толще, и на ней написаны ширина и значение в шестнадцатеричной записи.', 'A wire carrying 1 is light and labelled “1”, a wire carrying 0 is dark and labelled “0”, an unknown value is red with “X”, and a wire that nobody drives is dashed with “Z”. A bus is drawn thicker and shows its width and its value in hex.'),
  keys: bi('Клавиши: Tab переходит по элементам и выводам, Enter на выводе начинает соединение, Delete удаляет элемент, стрелки двигают его, Ctrl+Z отменяет действие, косая черта открывает поиск элементов.', 'Keys: Tab moves through parts and pins, Enter on a pin starts a connection, Delete removes a part, the arrows move it, Ctrl+Z undoes, and the slash opens the part search.'),
  inputCard: bi('Вход {n}: нажмите, чтобы подать {v}.', 'Input {n}: press to set it to {v}.'),
  outputCard: bi('Выход {n}', 'Output {n}'),
  pinLabel: bi('{p}: нажмите, чтобы соединить проводом', '{p}: press to connect with a wire'),
  frameOk: bi('Монитор показал кадр, который ждёт задание.', 'The monitor showed the frame the task expects.'),
};

const FAMILY_TEXT: Record<string, Bi> = {
  gate: bi('Вентиль вычисляет выход по входам сразу, как только входы изменились, с задержкой в одну единицу времени.', 'A gate computes its output from its inputs as soon as they change, after a delay of one time unit.'),
  source: bi('Источник подаёт значение в схему; переключатель и кнопку переключают нажатием.', 'A source feeds a value into the circuit; a switch or a button changes when pressed.'),
  sink: bi('Индикатор показывает значение провода, к которому подключён.', 'An indicator shows the value of the wire it is connected to.'),
  seq: bi('Элемент с памятью хранит значение между тактами.', 'A part with memory keeps a value between clock edges.'),
  memory: bi('Память хранит слова по адресам.', 'A memory keeps words at addresses.'),
  switch: bi('Транзистор работает как ключ: он соединяет два провода, когда на затворе нужное значение.', 'A transistor works as a switch: it joins two wires when its gate has the right value.'),
  wiring: bi('Разветвитель и сборщик меняют ширину шины.', 'A splitter and a merger change the width of a bus.'),
  reversible: bi('Обратимый вентиль не теряет ни одного бита.', 'A reversible gate loses no bit.'),
  async: bi('C-элемент меняет выход, только когда оба входа согласны.', 'A C-element changes its output only when both inputs agree.'),
};

const KEY_TEXT: Record<string, Bi> = {
  nmos: bi('Ключ: катушка сверху управляет контактом внизу. Когда на провод управления приходит 1, контакт замыкается и соединяет два своих вывода, а при 0 цепь разорвана.', 'A key: the coil on top moves the contact below. When the control wire carries 1, the contact closes and joins its two pins; with 0 the circuit is broken.'),
  power: bi('Батарея даёт напряжение, то есть единицу, на свой вывод.', 'The battery puts a voltage, that is a 1, on its pin.'),
  lamp: bi('Лампа горит, когда через неё к батарее есть замкнутый путь; без такого пути ток через неё не идёт, и она тёмная.', 'The lamp is lit when a closed path joins it to the battery; without such a path no current flows and it stays dark.'),
};

const DEFAULT_PALETTE: Record<string, string[]> = {
  gates: ['not', 'and', 'or', 'nand', 'nor', 'xor', 'xnor', 'buf', 'tri', 'mux', 'decoder', 'split', 'merge', 'const', 'switch', 'button', 'clock', 'led', 'hex', 'seg7', 'dff', 'dlatch', 'rom', 'ram', 'vga'],
  switch: ['nmos', 'pmos', 'power', 'ground', 'pullup', 'lamp', 'led'],
  keys: ['nmos', 'power', 'lamp'],
};

const bitOf = (x: Val | undefined): 0 | 1 | 'X' | 'Z' => (!x ? 'Z' : x.d & 1 ? ((x.v & 1) as 0 | 1) : x.v & 1 ? 'X' : 'Z');
/** A wire's value as the learner reads it: 0, 1, X or Z on a bit, hex on a bus (X when any bit is unknown). */
export const wireText = (x: Val | undefined, width: number) => {
  if (width === 1) return String(bitOf(x));
  if (!x) return '?';
  const n = toNumber(x, width);
  return n === null ? (x.d === 0 && !x.v ? 'Z' : 'X') : `0x${n.toString(16).toUpperCase()}`;
};
interface ShortInfo { nodes: string[]; transistors: string[]; message: Bi }
const readMs = (text: string) => Math.max(3000, Math.min(14000, text.length * 45));

const SPECS = new Map<string, ChipSpec>([...REFERENCE_SPECS, ...COURSE_SPECS].map((x) => [x.id, x]));
// A library chip answers to its library name too (worker.ts registers the same alias).
for (const x of COURSE_SPECS) if (x.library) SPECS.set(x.library.chip, { ...x, id: x.library.chip });
for (const x of COURSE_SPECS) for (const r of replicaSpecs(x)) SPECS.set(r.id, r);

export function mountLogicEditor(root: HTMLElement, props: LogicEditorProps, ctx: WidgetCtx): Mounted {
  const look: Look = props.look ?? 'gates';
  const mode: Mode = props.mode ?? (look === 'keys' ? 'switch' : 'event');
  const spec = props.spec ? SPECS.get(props.spec) : undefined;
  const demo: Demo | undefined = props.demo && !props.noDemo && !ctx.exam ? findDemo(props.demo) : undefined;
  const views: ViewId[] = props.views ?? (mode === 'event' ? ['table', 'wave', 'counts', 'text'] : mode === 'switch' ? ['table', 'text'] : ['table', 'counts', 'text']);
  const narrowQ = typeof matchMedia === 'function' ? matchMedia('(max-width: 767px)') : undefined;
  let narrow = !!narrowQ?.matches;
  // an exam passes no lesson id, and the editor id starts with the course, so the exam sees the learner's library and carried circuit
  const course = ctx.lessonId?.split('.')[0] ?? (props.id.includes('.') ? props.id.split('.')[0] : 'course');
  const key = props.carry ? circuitKey(course, 'carry', props.carry) : circuitKey(course, ctx.lessonId ?? 'free', props.id);
  const cpuPhone = props.phoneTask === 'signals' || props.phoneTask === 'trace' || props.phoneTask === 'choice';
  const engine: Engine = openEngine();
  let disposed = false;

  // ── state ──
  let phase: 'demo' | 'build' = demo ? 'demo' : 'build';
  let player: DemoPlayer | null = demo ? new DemoPlayer(demo) : null;
  let demoTimer: ReturnType<typeof setTimeout> | undefined;
  let demoIndex = 0;
  let touched = false;
  const startFile = (): CircuitFile => autoLayout(props.start ?? (spec ? startFor(spec.id, spec.inputs, spec.outputs, spec.name) : startFor('main', [{ name: 'a' }, { name: 'b' }], [{ name: 'y' }])), look);
  const demoFile = demo ? autoLayout(demo.file, look) : undefined;
  const model = new EditModel(startFile(), look);
  let values = new Map<string, Val>();
  let prevValues = new Map<string, Val>();
  let devices: DeviceState[] = [];
  let conducts = new Map<string, 0 | 1 | 2>();
  // Switch mode: the path of a short circuit (transistors and nets) and the outputs that only hold charge, live after every change.
  let shortParts = new Set<string>();
  let shortNets = new Set<string>();
  let shortMsg: Bi | null = null;
  let floatingOuts = new Set<string>();
  let inputVals: Record<string, number> = {};
  let selected: string | null = null;
  let selectedWire: number | null = null;
  let connectFrom: string | null = null;
  let critParts = new Set<string>();
  let showCrit = false;
  let showHot = false;
  let errorParts = new Set<string>();
  let caption: Bi = demo ? demo.title : props.task ?? bi('', '');
  let result: { ok: boolean; text: Bi } | null = null;
  let loadError: EngineInfo | null = null;
  let tab: string = 'task';
  let passed = false;
  let running = false;
  let runTimer: ReturnType<typeof setTimeout> | undefined;
  let stopNet = '';
  let stopVal = '1';
  let libs: CircuitFile[] = [];
  const withLibrary = (f: CircuitFile): CircuitFile => (libs.length ? mergeLibrary(f, libs) : f);

  // ── DOM ──
  root.classList.add('le-host');
  const el = h('div.le', { 'data-phase': phase });
  const live = h('div.sr-only', { 'aria-live': 'polite' });
  const capText = h('p.le-caption', { 'aria-live': 'polite' });
  const capStep = h('span.le-step');
  const capBtns = h('div.le-capbtns');
  const cap = h('div.le-cap', {}, capStep, capText, capBtns);
  const pal = h('aside.le-pal', { 'aria-label': t(T.palette) });
  const svg = s('svg', { class: 'le-svg', role: 'group', 'aria-label': t(props.title ?? bi('Схема', 'Circuit')) }) as SVGSVGElement;
  const stage = h('div.le-stage', {}, svg);
  const tabs = h('div.le-tabs', { role: 'tablist' });
  const panel = h('div.le-panel', { role: 'tabpanel' });
  const side = h('aside.le-side', {}, tabs, panel);
  const main = h('div.le-main', {}, pal, stage, side);
  const legend = h('p.le-legend.muted.small', {}, t(look === 'keys' ? T.legendKeys : T.legend));
  el.append(cap, main, legend, live);
  root.append(el);
  let views$: Panel | null = null;

  const say = (b: Bi) => { live.textContent = t(b); };
  const file = (): CircuitFile => (phase === 'demo' && demoFile ? demoFile : model.file);
  const def = () => { const f = file(); return f.chips.find((c) => c.id === f.main)!; };

  // ── simulation ──

  async function load() {
    if (phase !== 'build') return;
    try {
      await engine.call<SettleResult>({ type: 'load', file: model.file, mode, trace: mode === 'event' && views.includes('wave'), ...(props.delays ? { delays: props.delays } : {}) });
      loadError = null;
      // Every input gets the value its switch shows (0 until toggled). In switch mode an input that is never
      // set floats, and the wires behind it were drawn red with X after a file was loaded or a check passed.
      for (const p of def().inputs) await engine.call({ type: 'set', values: { [p.name]: inputVals[p.name] ?? 0 } });
      await read();
      views$?.reset?.();
    } catch (e) {
      loadError = ((e as { info?: EngineInfo }).info ?? null) as EngineInfo | null;
      values = new Map();
      errorParts = new Set(loadError?.parts ?? []);
    }
  }

  async function read() {
    const all = model.pins().map((p) => p.ep);
    const r = await engine.call<{ values: Record<string, Val>; devices: DeviceState[] }>({ type: 'read', names: all });
    prevValues = values;
    values = new Map(Object.entries(r.values));
    devices = r.devices;
    if (mode === 'switch') {
      const outs = def().outputs.map((p) => p.name);
      const sw = await engine.call<{ switches: { path: string; state: 0 | 1 | 2 }[]; nodes: Record<string, string>; shorts: ShortInfo[] }>({ type: 'switches', nodes: outs });
      conducts = new Map(sw.switches.map((x) => [x.path, x.state]));
      noteShorts(sw.shorts ?? [], sw.nodes ?? {});
    }
    if (showCrit || tab === 'counts') await analyze();
  }

  function readDemo() {
    if (!player) return;
    prevValues = values;
    const m = new Map<string, Val>();
    const f = demoFile!;
    const d = f.chips.find((c) => c.id === f.main)!;
    for (const p of pins(f, d, model.width, look)) { try { m.set(p.ep, player.sim.get(p.ep)); } catch { /* not a net */ } }
    values = m;
    devices = player.sim.devices();
    const ps = player.sim as { switches?: () => { path: string; state: 0 | 1 | 2 }[]; shorts?: ShortInfo[]; held?: (n: string) => { strength: string } };
    const sw = ps.switches?.();
    conducts = new Map((sw ?? []).map((x) => [x.path, x.state]));
    if (ps.held) noteShorts(ps.shorts ?? [], Object.fromEntries(d.outputs.map((p) => [p.name, ps.held!(p.name).strength])));
  }

  function noteShorts(shorts: ShortInfo[], held: Record<string, string>) {
    shortParts = new Set(shorts.flatMap((x) => x.transistors));
    shortNets = new Set(shorts.flatMap((x) => x.nodes));
    shortMsg = shorts[0]?.message ?? null;
    // The lamp of the keys look pulls its node weakly, so only a node that keeps charge or has nothing counts as floating.
    floatingOuts = new Set(Object.entries(held).filter(([, v]) => v === 'charge' || v === 'none').map(([k]) => k));
  }

  let analysis: { parts: number; transistors: number; depth: number; delay: number; path: string[]; loop: boolean } | null = null;
  async function analyze() {
    try {
      analysis = await engine.call({ type: 'analyze' });
      critParts = new Set(analysis!.path);
    } catch { analysis = null; }
  }

  // ── demo phase ──

  function demoStep() {
    if (!player || disposed) return;
    const fr = player.step();
    demoIndex = fr.index;
    inputVals = Object.fromEntries(def().inputs.map((p) => [p.name, (player!.sim.get(p.name).v & 1)]));
    readDemo();
    caption = fr.caption;
    render();
    if (!touched && !calm()) demoTimer = setTimeout(demoStep, demo!.pace ?? readMs(t(caption)));
  }

  function stopDemo() {
    touched = true;
    if (demoTimer) clearTimeout(demoTimer);
    demoTimer = undefined;
  }

  const firstInput = (): string | undefined => {
    const ft = props.firstTouch?.startsWith('input:') ? props.firstTouch.slice(6) : undefined;
    return ft ?? def().inputs[0]?.name;
  };

  function outputsSentence(): string {
    const d = def();
    const parts: string[] = d.outputs.map((p) => `${p.name} = ${wireText(values.get(p.name), p.width ?? 1)}`);
    for (const dv of devices) if (dv.type === 'led' || dv.type === 'lamp') parts.push(t(dv.on ? bi(`${dv.part} горит`, `${dv.part} is lit`) : bi(`${dv.part} не горит`, `${dv.part} is dark`)));
    return parts.join(', ') || '—';
  }

  function lampsSentence(): string {
    const ls = devices.flatMap((d) => (d.type === 'lamp' || d.type === 'led' ? [d] : []));
    return ls.map((d) => t(d.on ? fmt(bi('Лампа {p} горит: от батареи к ней есть замкнутый путь через ключи.', 'Lamp {p} is lit: a closed path through the keys joins it to the battery.'), { p: d.part }) : fmt(bi('Лампа {p} не горит: замкнутого пути от батареи к ней нет.', 'Lamp {p} is dark: there is no closed path from the battery to it.'), { p: d.part }))).join(' ');
  }

  async function toggleInput(name: string) {
    const d = def();
    const port = d.inputs.find((p) => p.name === name);
    if (!port) return;
    const w = port.width ?? 1;
    const cur = inputVals[name] ?? 0;
    const next = w === 1 ? cur ^ 1 : (cur + 1) % 2 ** Math.min(w, 8);
    inputVals[name] = next;
    if (phase === 'demo' && player) {
      stopDemo();
      player.sim.set(name, next);
      player.sim.settle();
      readDemo();
    } else {
      try {
        await engine.call<SettleResult>({ type: 'set', values: { [name]: next } });
        await read();
        await views$?.update?.();
      } catch (e) { loadError = ((e as { info?: EngineInfo }).info ?? null) as EngineInfo | null; }
    }
    caption = look === 'keys' && w === 1
      ? fmt(next ? T.youPressed : T.youReleased, { n: name.toUpperCase(), lamps: lampsSentence() })
      : fmt(T.youToggled, { n: name, v: String(next), outs: outputsSentence() });
    say(caption);
    render();
  }

  // ── build phase ──

  async function enterBuild() {
    stopDemo();
    phase = 'build';
    el.dataset.phase = 'build';
    values = new Map();
    inputVals = {};
    const saved = await loadCircuit(key).catch(() => undefined);
    if (saved && saved.main === model.file.main) model.file = saved;
    if (props.library) {
      libs = await loadLibrary(course).catch(() => []);
      model.file = withLibrary(model.file);
    }
    caption = props.task ?? bi('Соберите схему и нажмите «Проверить схему».', 'Build the circuit and press “Check the circuit”.');
    if (narrow && cpuPhone && spec?.cosim) tab = 'cpu';
    await load();
    render();
    say(caption);
  }

  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  async function edited(msg?: Bi) {
    result = null;
    errorParts = new Set();
    if (msg) say(msg);
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void saveCircuit(key, model.file), 400);
    await load();
    render();
  }

  async function check() {
    if (!spec && !props.phoneTask) return;
    if (!spec) return;
    result = { ok: false, text: T.checking };
    render();
    try {
      const r = await engine.call<CheckResult & { cosim?: { pass: boolean; retired: number; cycles: number; cpi: number; programs: number; instructions: number } }>({ type: 'check', file: model.file, chip: model.file.main, spec: spec.id, seed: `${ctx.lessonId ?? ''}/${props.id}` });
      errorParts = new Set([...(r.error?.parts ?? []), ...r.violations.flatMap((v) => v.parts ?? []), ...(r.oscillation?.ring ?? [])]);
      if (r.pass) {
        const ref = spec.transistors, mine = r.stats?.transistors;
        const ok = r.cosim ? fmt(T.cpuPassed, { p: r.cosim.programs, n: r.cosim.instructions, cpi: String(Math.round(r.cosim.cpi * 100) / 100) }) : fmt(T.passed, { n: r.total });
        const c = mode === 'switch' && ref && mine !== undefined ? fmt(mine === ref ? T.countSame : mine > ref ? T.countMore : T.countLess, { m: mine, r: ref }) : null;
        result = { ok: true, text: c ? bi(`${ok.ru} ${c.ru}`, `${ok.en} ${c.en}`) : ok };
        const fp = (r as CheckResult & { fpga?: { luts: number; maxLuts: number } }).fpga;
        if (fp) { const x = fmt(T.fpgaOk, { n: fp.luts, m: fp.maxLuts }); result = { ok: true, text: bi(`${result.text.ru} ${x.ru}`, `${result.text.en} ${x.en}`) }; }
        if (spec.library && !ctx.exam) {
          try {
            const saved = libraryFile(model.file, model.file.main, spec.library.chip, spec.library.label);
            await saveLibraryChip(course, saved);
            for (const w of spec.library.replicate ?? []) await saveLibraryChip(course, replicaLibraryFile(saved, spec, w));
            result = { ok: true, text: bi(`${result.text.ru} ${fmt(T.saved, { c: spec.library.chip, l: spec.library.label.ru }).ru}`, `${result.text.en} ${fmt(T.saved, { c: spec.library.chip, l: spec.library.label.en }).en}`) };
          } catch { /* the library is a convenience: a failed save does not fail the check */ }
        }
        complete(r);
      } else {
        const why = r.error?.message ?? r.oscillation?.message ?? r.mismatch?.message ?? r.violations[0]?.message ?? bi('Схема не прошла проверку.', 'The circuit did not pass the check.');
        result = { ok: false, text: why };
      }
      ctx.reportFacts?.({ [props.id]: logicFacts(props.id, { chip: model.file.main, mode, checks: [r], ...(r.cosim ? { cosim: { ...r.cosim, diff: undefined } } : {}) }, lang() === 'en' ? 'en' : 'ru') });
    } catch (e) {
      const info = (e as { info?: EngineInfo }).info;
      result = { ok: false, text: info?.message ?? bi('Схему не удалось проверить.', 'The circuit could not be checked.') };
      errorParts = new Set(info?.parts ?? []);
    }
    say(result.text);
    render();
  }

  function complete(r?: CheckResult) {
    if (passed) return;
    passed = true;
    ctx.complete();
    ctx.record({ kind: 'task.pass', task: `${ctx.lessonId ?? ''}/${props.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: [] });
    void r;
  }

  const hasClock = () => def().inputs.some((p) => ['clk', 'clock', 'CLK'].includes(p.name)) || def().parts.some((p) => p.type === 'clock' || p.type === 'dff' || p.type === 'ram');

  async function tickOnce() {
    await engine.call<SettleResult>({ type: 'tick', n: 1 });
    await read();
    await views$?.update?.();
  }

  async function runLoop() {
    if (!running || disposed) return;
    await tickOnce();
    if (stopNet) {
      const v = values.get(stopNet);
      if (v && (v.v & v.d) === Number(stopVal) && v.d) { running = false; say(fmt(bi('Остановлено: провод {n} стал равен {v}.', 'Stopped: wire {n} became {v}.'), { n: stopNet, v: stopVal })); }
    }
    render();
    if (running) runTimer = setTimeout(() => void runLoop(), 250);
  }

  // ── rendering ──

  function partState(id: string, type: string): PartState {
    const dv = devices.find((d) => d.part === id);
    if (dv?.type === 'led' || dv?.type === 'lamp') return { on: dv.on };
    if (dv?.type === 'hex') return { digit: dv.digit };
    if (dv?.type === 'seg7') return { segments: dv.segments };
    if (type === 'nmos' || type === 'pmos') return { conducts: conducts.get(id) ?? 0 };
    if (type === 'switch' || type === 'button') return { value: (values.get(`${id}.y`)?.v ?? 0) & 1 };
    return {};
  }

  function render() {
    if (disposed) return;
    narrow = !!narrowQ?.matches;
    el.classList.toggle('narrow', narrow);
    renderCaption();
    renderPalette();
    renderSvg();
    renderSide();
  }

  function renderCaption() {
    clear(capBtns);
    const d = def();
    if (phase === 'demo' && demo) {
      capStep.textContent = t(fmt(T.demoStep, { k: demoIndex + 1, n: demo.script.length }));
      const fi = firstInput();
      if (fi && d.inputs.some((p) => p.name === fi)) {
        const label = look === 'keys' ? fmt((inputVals[fi] ?? 0) ? T.release : T.press, { n: fi.toUpperCase() }) : fmt(T.toggle, { n: fi });
        const b = h('button.btn.le-first', { type: 'button', 'data-touch': touched ? undefined : '1', onclick: () => void toggleInput(fi) }, t(label));
        capBtns.append(b);
      }
      if (props.start || spec) capBtns.append(h('button.btn.primary', { type: 'button', onclick: () => void enterBuild() }, t(T.build)));
      if (touched) capBtns.append(h('button.btn.ghost', { type: 'button', onclick: () => { touched = false; demoStep(); } }, t(T.play)));
    } else {
      capStep.textContent = props.title ? t(props.title) : '';
      if (demo) capBtns.append(h('button.btn.ghost', { type: 'button', onclick: () => { phase = 'demo'; el.dataset.phase = 'demo'; player = new DemoPlayer(demo); touched = false; demoStep(); } }, t(T.again)));
      if (hasClock() && !loadError) {
        capBtns.append(h('button.btn', { type: 'button', onclick: () => void tickOnce().then(render) }, t(T.tick)));
        capBtns.append(h('button.btn', { type: 'button', onclick: () => { running = !running; if (running) void runLoop(); else if (runTimer) clearTimeout(runTimer); render(); } }, t(running ? T.stop : T.run)));
      }
    }
    const err = loadError ? t(loadError.message) : shortMsg ? t(shortMsg) : '';
    capText.textContent = err || t(caption);
    capText.classList.toggle('err', !!err);
  }

  function paletteTypes(): string[] {
    const base = props.palette ?? DEFAULT_PALETTE[look === 'keys' ? 'keys' : mode === 'switch' ? 'switch' : 'gates'];
    const lib = libs.map((l) => l.main).filter((n) => props.library === true || (Array.isArray(props.library) && props.library.includes(n)));
    return [...base, ...lib.map((n) => `chip:${n}`).filter((x) => !base.includes(x))];
  }

  const typeName = (type: string): Bi => {
    if (look === 'keys' && type === 'nmos') return bi('ключ', 'key');
    if (look === 'keys' && type === 'power') return bi('батарея', 'battery');
    if (PRIMS[type]) return PRIMS[type].name;
    const id = type.replace('chip:', '');
    const label = model.file.chips.find((c) => c.id === id)?.name;
    return label ? bi(`${id}: ${label.ru}`, `${id}: ${label.en}`) : bi(id, id);
  };

  let searchText = '';
  function renderPalette() {
    clear(pal);
    if (phase !== 'build' || narrow) { pal.hidden = true; return; }
    pal.hidden = false;
    const types = paletteTypes();
    const match = (ty: string) => { const n = typeName(ty); const q = searchText.trim().toLowerCase(); return !q || ty.includes(q) || n.ru.toLowerCase().includes(q) || n.en.toLowerCase().includes(q); };
    const input = h('input.le-search', { type: 'search', placeholder: t(T.search), 'aria-label': t(T.search), value: searchText }) as HTMLInputElement;
    input.addEventListener('input', () => { searchText = input.value; renderPalette(); const i2 = pal.querySelector<HTMLInputElement>('.le-search'); i2?.focus(); i2?.setSelectionRange(searchText.length, searchText.length); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const first = types.find(match); if (first) addPart(first); } });
    pal.append(h('h3.le-h', {}, t(T.palette)), input);
    const list = h('div.le-pal-list');
    for (const ty of types.filter(match)) list.append(h('button.le-pal-item', { type: 'button', 'aria-label': t(fmt(T.add, { n: t(typeName(ty)) })), onclick: () => addPart(ty) }, t(typeName(ty))));
    pal.append(list);
  }

  function addPart(type: string) {
    const p = model.add(type);
    selected = p.id;
    void edited(fmt(bi('Добавлен элемент {n}. Соедините его выводы с другими: нажмите на вывод, а затем на второй вывод.', 'Added part {n}. Connect its pins: press a pin, then the second pin.'), { n: t(partName(p, look)) })).then(() => {
      (svg.querySelector(`[data-part="${p.id}"]`) as SVGGElement | null)?.focus();
    });
  }

  function svgPoint(ev: PointerEvent): { x: number; y: number } {
    const m = svg.getScreenCTM();
    if (!m) return { x: ev.offsetX, y: ev.offsetY };
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  }

  function renderSvg() {
    clear(svg);
    const f = file();
    const d = def();
    const W = model.width;
    const allPins = pins(f, d, W, look);
    const { of } = nets(d, allPins);
    const ex = extent(f, look, W);
    svg.setAttribute('viewBox', `${ex.x} ${ex.y} ${ex.w} ${ex.h}`);
    svg.setAttribute('width', String(ex.w));
    svg.style.aspectRatio = `${ex.w} / ${ex.h}`;
    // On a phone the show fits the screen; a large circuit under construction keeps a readable size and scrolls sideways.
    svg.style.minWidth = narrow && phase === 'build' && ex.w > 700 ? `${Math.round(ex.w * 0.6)}px` : '';
    const pinAt = new Map(allPins.map((p) => [p.ep, p]));
    const hot = new Set<number>();
    if (showHot) for (const [k, v] of values) { const pv = prevValues.get(k); if (!pv || pv.v !== v.v || pv.d !== v.d) { const n = of.get(k); if (n !== undefined) hot.add(n); } }
    // Wires first, under the parts.
    const wires = s('g', { class: 'le-wires' });
    const isOut = (ep: string) => d.outputs.some((p) => p.name === ep);
    d.wires.forEach(([a, b], i) => {
      const pa = pinAt.get(a); const pb = pinAt.get(b);
      if (!pa || !pb) return;
      // In the keys look the lamp is the output: its terminal and the wire to it are not drawn.
      if (look === 'keys' && (isOut(a) || isOut(b))) return;
      const v = values.get(a) ?? values.get(b);
      const wd = pa.width;
      const bit = wd === 1 ? bitOf(v) : v ? (v.d === 0 ? (v.v ? 'X' : 'Z') : 'B') : 'Z';
      const pts = route(pa, pb);
      const onShort = shortNets.has(a) || shortNets.has(b) || [...shortNets].some((n) => of.get(n) !== undefined && of.get(n) === of.get(a));
      const cls = `le-wire w${bit}${wd > 1 ? ' bus' : ''}${hot.has(of.get(a)!) ? ' hot' : ''}${selectedWire === i ? ' sel' : ''}${onShort ? ' short' : ''}`;
      const g = s('g', { class: 'le-wire-g', 'data-wire': String(i) });
      const poly = s('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: cls });
      const hit = s('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: 'le-wire-hit' });
      hit.addEventListener('click', () => { if (phase !== 'build' || narrow) return; selectedWire = i; selected = null; tab = 'part'; render(); });
      g.append(hit, poly);
      if (values.size) {
        const mid = pts[Math.floor(pts.length / 2)];
        const label = wd > 1 ? `/${wd} ${wireText(v, wd)}` : wireText(v, 1);
        g.append(s('text', { x: mid[0] + 3, y: mid[1] - 4, class: `le-wlabel w${bit}` }, label));
      }
      wires.append(g);
    });
    svg.append(wires);
    // The chip's own ports.
    const spots = portSpots(d, W);
    d.inputs.forEach((p, i) => {
      const { x, y } = spots.ins[i];
      const v = values.get(p.name);
      const val = inputVals[p.name] ?? 0;
      const g = s('g', { class: `le-port in${look === 'keys' ? ' keys' : ''}${errorParts.has(p.name) ? ' err' : ''}`, tabindex: 0, role: 'button', 'data-input': p.name, 'aria-label': t(fmt(T.inputCard, { n: p.name, v: (p.width ?? 1) === 1 ? String(val ^ 1) : String(val + 1) })) });
      if (look === 'keys') {
        g.append(s('rect', { x: x - 20, y: y - 16, width: 40, height: 32, rx: 8, class: `le-body le-push${val ? ' on' : ''}` }), s('text', { x, y: y + 5, class: 'le-t', 'text-anchor': 'middle' }, p.name.toUpperCase()));
        g.append(s('text', { x, y: y + 29, class: 'le-name', 'text-anchor': 'middle' }, t(val ? bi('нажата', 'pressed') : bi('отпущена', 'released'))));
      } else {
        g.append(s('rect', { x: x - 24, y: y - 14, width: 48, height: 28, rx: 6, class: `le-body le-inport${val ? ' on' : ''}` }), s('text', { x, y: y + 5, class: 'le-t', 'text-anchor': 'middle' }, `${p.name}=${wireText(v, p.width ?? 1)}`));
      }
      const act = () => void toggleInput(p.name);
      g.addEventListener('click', act);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      svg.append(g);
      if (phase === 'demo' && !touched && p.name === firstInput()) {
        svg.append(s('circle', { cx: x, cy: y, r: 30, class: 'le-touch' }), s('text', { x: x + 34, y: y - 20, class: 'le-touch-t' }, t(T.touch)));
      }
    });
    if (look !== 'keys') d.outputs.forEach((p, i) => {
      const { x, y } = spots.outs[i];
      const v = values.get(p.name);
      const g = s('g', { class: 'le-port out', 'aria-label': `${t(fmt(T.outputCard, { n: p.name }))} = ${wireText(v, p.width ?? 1)}`, role: 'img' });
      const fl = floatingOuts.has(p.name);
      g.append(s('rect', { x: x - 24, y: y - 14, width: 48, height: 28, rx: 6, class: `le-body le-outport v${bitOf(v)}${fl ? ' floating' : ''}` }), s('text', { x, y: y + 5, class: 'le-t', 'text-anchor': 'middle' }, `${p.name}=${wireText(v, p.width ?? 1)}`));
      if (fl) g.append(s('text', { x, y: y + 28, class: 'le-name le-float-t', 'text-anchor': 'middle' }, t(bi('висит: хранит заряд', 'floating: keeps charge'))));
      svg.append(g);
    });
    // Parts.
    for (const p of d.parts) {
      const b = partBox(f, p, look);
      const cls = `le-part${selected === p.id ? ' sel' : ''}${showCrit && critParts.has(p.id) ? ' crit' : ''}${errorParts.has(p.id) ? ' err' : ''}${shortParts.has(p.id) ? ' short' : ''}`;
      const g = s('g', { class: cls, tabindex: phase === 'build' ? 0 : -1, role: 'button', 'data-part': p.id, 'aria-label': t(partName(p, look)) }) as SVGGElement;
      for (const e of drawPart(p, b, look, partState(p.id, p.type))) g.append(e);
      const clickable = p.type === 'switch' || p.type === 'button';
      g.addEventListener('keydown', (e) => partKey(e, p.id));
      g.addEventListener('click', () => {
        if (clickable && (phase === 'demo' || narrow || dragMoved === false)) { void toggleSource(p.id); return; }
        if (phase !== 'build') return;
        selected = p.id; selectedWire = null; tab = tab === 'verilog' ? 'verilog' : 'part'; render();
      });
      if (phase === 'build' && !narrow) g.addEventListener('pointerdown', (e) => startDrag(e, p.id));
      svg.append(g);
    }
    // Pins on top, so a click lands on them.
    if (phase === 'build' && !narrow) {
      for (const pn of allPins) {
        if (!pn.part) continue;
        const c = s('circle', { cx: pn.x, cy: pn.y, r: 5, class: `le-pin${connectFrom === pn.ep ? ' from' : ''}${connectFrom && connectFrom !== pn.ep && model.candidates(connectFrom).some((q) => q.ep === pn.ep) ? ' cand' : ''}`, tabindex: 0, role: 'button', 'data-ep': pn.ep, 'aria-label': t(fmt(T.pinLabel, { p: t(epName(f, d, pn.ep, look)) })) });
        c.addEventListener('click', (e) => { e.stopPropagation(); pinPress(pn); });
        c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pinPress(pn); } });
        svg.append(c);
      }
      // Chip ports are pins too: a wire starts at an input terminal or ends at an output terminal.
      for (const pn of allPins) {
        if (pn.part || (look === 'keys' && isOut(pn.ep))) continue;
        const c = s('circle', { cx: pn.x, cy: pn.y, r: 5, class: `le-pin port${connectFrom === pn.ep ? ' from' : ''}${connectFrom && connectFrom !== pn.ep && model.candidates(connectFrom).some((q) => q.ep === pn.ep) ? ' cand' : ''}`, tabindex: 0, role: 'button', 'data-ep': pn.ep, 'aria-label': t(fmt(T.pinLabel, { p: t(epName(f, d, pn.ep, look)) })) });
        c.addEventListener('click', (e) => { e.stopPropagation(); pinPress(pn); });
        c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pinPress(pn); } });
        svg.append(c);
      }
    }
  }

  async function toggleSource(id: string) {
    const v = (values.get(`${id}.y`)?.v ?? 0) & 1;
    if (phase === 'demo' && player) {
      stopDemo();
      player.sim.set(id, v ^ 1);
      player.sim.settle();
      readDemo();
    } else {
      await engine.call({ type: 'set', values: { [id]: v ^ 1 } });
      await read();
      await views$?.update?.();
    }
    caption = fmt(bi('Вы переключили {p} в {v}. Выходы схемы: {outs}.', 'You switched {p} to {v}. The outputs: {outs}.'), { p: id, v: String(v ^ 1), outs: outputsSentence() });
    render();
  }

  function pinPress(pn: Pin) {
    if (!connectFrom) {
      connectFrom = pn.ep;
      tab = 'part';
      selected = null;
      selectedWire = null;
      say(fmt(T.connectFrom, { a: t(epName(model.file, model.def, pn.ep, look)) }));
      render();
      return;
    }
    if (connectFrom === pn.ep) { connectFrom = null; render(); return; }
    const r = model.connect(connectFrom, pn.ep);
    connectFrom = null;
    if (!r.ok) { say(r.message); result = { ok: false, text: r.message }; render(); return; }
    void edited(r.message);
  }

  let dragMoved: boolean | null = null;
  function startDrag(e: PointerEvent, id: string) {
    if (e.button !== 0) return;
    const p0 = svgPoint(e);
    const part = model.def.parts.find((q) => q.id === id)!;
    const ox = (part.x ?? 0) - p0.x;
    const oy = (part.y ?? 0) - p0.y;
    let first = true;
    dragMoved = false;
    const move = (ev: PointerEvent) => {
      const p = svgPoint(ev);
      if (Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) < 4 && !dragMoved) return;
      dragMoved = true;
      model.move(id, p.x + ox, p.y + oy, first);
      first = false;
      renderSvg();
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (dragMoved) void saveCircuit(key, model.file);
      setTimeout(() => { dragMoved = null; }, 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function partKey(e: KeyboardEvent, id: string) {
    if (phase !== 'build') return;
    const part = model.def.parts.find((q) => q.id === id);
    if (!part) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (part.type === 'switch' || part.type === 'button') void toggleSource(id); else { selected = id; tab = 'part'; render(); } return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const r = model.remove(id); selected = null; if (r.ok) void edited(r.message); else say(r.message); return; }
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (d) {
      e.preventDefault();
      model.move(id, (part.x ?? 0) + d[0], (part.y ?? 0) + d[1]);
      renderSvg();
      (svg.querySelector(`[data-part="${id}"]`) as SVGGElement | null)?.focus();
    }
  }

  el.addEventListener('keydown', (e) => {
    if (phase !== 'build') return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey ? model.redo() : model.undo()) void edited(e.shiftKey ? T.redo : T.undo); }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); if (model.redo()) void edited(T.redo); }
    else if (e.key === '/' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); pal.querySelector<HTMLInputElement>('.le-search')?.focus(); }
    else if (e.key === 'Escape' && connectFrom) { connectFrom = null; render(); }
  });

  // ── side panel ──

  function renderSide() {
    clear(tabs);
    if (phase === 'demo') { side.hidden = true; return; }
    side.hidden = false;
    const def$ = def();
    const hasVga = def$.parts.some((p) => p.type === 'vga');
    const list: [string, Bi][] = [['task', T.tabTask]];
    if (views.includes('table')) list.push(['table', T.tabTable]);
    if (spec?.tests?.sequences?.length) list.push(['steps', T.tabSteps]);
    if (spec?.cosim) list.push(['cpu', T.tabCpu]);
    if (views.includes('wave') && mode === 'event') list.push(['wave', T.tabWave]);
    if (views.includes('counts')) list.push(['counts', T.tabCounts]);
    if (views.includes('vga') || hasVga) list.push(['vga', T.tabVga]);
    if (views.includes('text')) list.push(['text', T.tabText]);
    if (views.includes('verilog')) list.push(['verilog', T.tabVerilog]);
    if (views.includes('fpga')) list.push(['fpga', T.tabFpga]);
    if ((selected || selectedWire !== null || connectFrom) && !narrow) list.push(['part', T.tabPart]);
    if (!list.some(([id]) => id === tab)) tab = 'task';
    for (const [id, label] of list) {
      tabs.append(h('button.le-tab', { type: 'button', role: 'tab', 'aria-selected': String(tab === id), onclick: () => { tab = id; render(); if (id === 'counts' || id === 'task') void analyze().then(() => renderSide()); } }, t(label)));
    }
    if (views$ && views$.id !== tab) { views$.dispose(); views$ = null; }
    if (views$) { void views$.update?.(); return; }
    clear(panel);
    if (tab === 'task') taskPanel();
    else if (tab === 'table') { views$ = mountTable(panel, { engine, spec, def: def$, current: () => inputVals, fill: narrow && props.phoneTask === 'table', rows: narrow && props.phoneTask === 'table' ? props.phoneRows : undefined, onFilled: () => { result = { ok: true, text: bi('Таблица заполнена верно.', 'The table is filled in correctly.') }; complete(); } }); void views$.update?.(); }
    else if (tab === 'steps' && spec) views$ = mountSeqTable(panel, { spec, steps: props.phoneSteps, fill: narrow && props.phoneTask === 'sequence', onFilled: () => { result = { ok: true, text: T.stepsOk }; complete(); } });
    else if (tab === 'wave') { views$ = mountWave(panel, { engine, def: def$ }); void views$.update?.(); }
    else if (tab === 'vga') {
      const part = def$.parts.find((p) => p.type === 'vga')?.id;
      views$ = mountVga(panel, { engine, part, mode: props.vgaMode, onFrame: (hash) => { if (props.frameHash && hash === props.frameHash) { result = { ok: true, text: T.frameOk }; complete(); } } });
    } else if (tab === 'counts') countsPanel();
    else if (tab === 'text') panel.append(h('pre.le-text', {}, describe(model.file, look, (ep) => { const v = values.get(ep); return v ? wireText(v, 1) : undefined; })), h('p.muted.small', {}, t(T.keys)));
    else if (tab === 'part') partPanel();
    else if (tab === 'verilog') { views$ = mountVerilog(panel, { file: () => model.file, selected: () => selected, select: (id) => { selected = id; selectedWire = null; render(); } }); void views$.update?.(); }
    else if (tab === 'cpu' && spec) {
      // The processor tab loads on first use (cpu-views.ts): the side-by-side run and the phone tasks of module 11.
      let inner: Panel | null = null;
      let gone = false;
      const box = panel;
      views$ = { id: 'cpu', dispose() { gone = true; inner?.dispose(); } };
      void import('./cpu-views').then((m) => {
        if (gone) return;
        inner = m.mountCpu(box, { engine, spec, file: () => model.file, narrow, phoneTask: props.phoneTask, phoneSignals: props.phoneSignals, phoneTrace: props.phoneTrace, phoneChoice: props.phoneChoice, onFilled: (text) => { result = { ok: true, text }; complete(); } });
      });
    }
    else if (tab === 'fpga') { views$ = mountFpga(panel, { engine, file: () => model.file, k: spec?.fpga?.k }); void views$.update?.(); }
  }

  function taskPanel() {
    if (narrow && phase === 'build') panel.append(h('p.le-note', {}, t(props.phoneTask === 'sequence' ? T.narrowSeq : cpuPhone ? T.narrowCpu : T.narrow)));
    if (props.task) panel.append(h('p.le-task', {}, t(props.task)));
    if (spec) panel.append(h('button.btn.primary.le-check', { type: 'button', onclick: () => void check() }, t(T.check)));
    if (result) panel.append(h(`p.le-result${result.ok ? '.ok' : '.bad'}`, { role: 'status' }, t(result.text)));
    if (!narrow) {
      const tools = h('div.le-tools');
      tools.append(
        h('button.btn.ghost', { type: 'button', onclick: () => { if (model.undo()) void edited(T.undo); } }, t(T.undo)),
        h('button.btn.ghost', { type: 'button', onclick: () => { if (model.redo()) void edited(T.redo); } }, t(T.redo)),
        h('button.btn.ghost', { type: 'button', onclick: () => { model.file = withLibrary(startFile()); void edited(T.reset); } }, t(T.reset)),
        h('button.btn.ghost', { type: 'button', onclick: exportFile }, t(T.exportJ)),
        h('button.btn.ghost', { type: 'button', onclick: importFile }, t(T.importJ)),
      );
      panel.append(tools);
      if (hasClock()) {
        const sel = h('select', { 'aria-label': t(T.stopWhen) }, h('option', { value: '' }, '—'), ...model.pins().map((p) => h('option', { value: p.ep, selected: p.ep === stopNet }, p.ep))) as HTMLSelectElement;
        sel.addEventListener('change', () => { stopNet = sel.value; });
        const val = h('input', { type: 'text', size: 4, value: stopVal, 'aria-label': t(T.equals) }) as HTMLInputElement;
        val.addEventListener('change', () => { stopVal = val.value.trim() || '1'; });
        panel.append(h('label.le-stopwhen.small', {}, t(T.stopWhen), ' ', sel, ' ', t(T.equals), ' ', val));
      }
      panel.append(h('p.muted.small', {}, t(T.keys)));
    }
  }

  function countsPanel() {
    if (!analysis) { void analyze().then(() => { if (tab === 'counts') { clear(panel); countsPanel(); } }); return; }
    panel.append(h('p', {}, t(analysis.loop ? T.loop : fmt(T.counts, { p: analysis.parts, t: analysis.transistors, d: analysis.depth, dl: analysis.delay }))));
    const crit = h('input', { type: 'checkbox', checked: showCrit }) as HTMLInputElement;
    crit.addEventListener('change', () => { showCrit = crit.checked; renderSvg(); });
    const hotB = h('input', { type: 'checkbox', checked: showHot }) as HTMLInputElement;
    hotB.addEventListener('change', () => { showHot = hotB.checked; renderSvg(); });
    panel.append(h('label.le-check-row', {}, crit, ' ', t(T.crit)), h('label.le-check-row', {}, hotB, ' ', t(T.hot)));
    if (showCrit && analysis.path.length) panel.append(h('p.small', {}, analysis.path.join(' → ')));
  }

  function partPanel() {
    const f = model.file;
    const d = model.def;
    if (connectFrom) {
      panel.append(h('p', {}, t(fmt(T.connectFrom, { a: t(epName(f, d, connectFrom, look)) }))));
      const cands = model.candidates(connectFrom);
      if (!cands.length) panel.append(h('p.muted', {}, t(T.noCandidates)));
      const list = h('div.le-cands', { role: 'list' });
      for (const c of cands) list.append(h('button.le-cand', { type: 'button', role: 'listitem', onclick: () => pinPress(c) }, t(epName(f, d, c.ep, look))));
      panel.append(list, h('button.btn.ghost', { type: 'button', onclick: () => { connectFrom = null; render(); } }, t(T.cancel)));
      (list.firstElementChild as HTMLElement | null)?.focus();
      return;
    }
    if (selectedWire !== null) {
      const wr = d.wires[selectedWire];
      if (wr) panel.append(h('button.btn', { type: 'button', onclick: () => { const r = model.disconnect(selectedWire!); selectedWire = null; void edited(r.message); } }, t(fmt(T.removeWire, { a: wr[0], b: wr[1] }))));
      return;
    }
    const p = d.parts.find((q) => q.id === selected);
    if (!p) return;
    panel.append(h('h3.le-h', {}, t(partName(p, look))));
    const info = (look === 'keys' ? KEY_TEXT[p.type] : undefined) ?? FAMILY_TEXT[PRIMS[p.type]?.family ?? 'gate'];
    if (info) panel.append(h('p.small', {}, t(info)));
    const fam = PRIMS[p.type]?.family;
    const num = (label: Bi, val: number, min: number, max: number, apply: (n: number) => void) => {
      const inp = h('input', { type: 'number', min, max, value: val }) as HTMLInputElement;
      inp.addEventListener('change', () => { const n = Math.max(min, Math.min(max, Math.round(Number(inp.value) || min))); apply(n); });
      panel.append(h('label.le-field', {}, t(label), ' ', inp));
    };
    if (fam === 'gate' && !['not', 'buf', 'tri', 'mux', 'decoder'].includes(p.type)) num(T.inputsN, p.inputs ?? 2, 2, 8, (n) => { model.setParam(p.id, { inputs: n }); void edited(); });
    if (['gate', 'seq', 'source'].includes(fam ?? '') && p.type !== 'button' && p.type !== 'clock' && p.type !== 'decoder') num(T.widthN, p.width ?? 1, 1, 32, (n) => { model.setParam(p.id, { width: n }); void edited(); });
    if (p.type === 'mux') num(T.selectN, p.inputs ?? 1, 1, 3, (n) => { model.setParam(p.id, { inputs: n }); void edited(); });
    if (p.type === 'decoder') num(T.selectN, p.inputs ?? 2, 1, 5, (n) => { model.setParam(p.id, { inputs: n }); void edited(); });
    if (p.type === 'const') num(T.valueN, Number(p.params?.value ?? 0), 0, 2 ** 31 - 1, (n) => { model.setParam(p.id, { params: { ...p.params, value: n } }); void edited(); });
    if (p.type === 'dff') {
      // Optional pins of a flip-flop: a synchronous reset to zero (the program counter of module 11) and a write enable.
      const flag = (key: 'rst' | 'en', label: Bi) => {
        const inp = h('input', { type: 'checkbox', checked: p.params?.[key] === true }) as HTMLInputElement;
        inp.addEventListener('change', () => { model.setParam(p.id, { params: { ...p.params, [key]: inp.checked } }); void edited(); });
        panel.append(h('label.le-field', {}, inp, ' ', t(label)));
      };
      flag('rst', bi('вход сброса rst: на фронте при rst = 1 триггер записывает ноль', 'reset input rst: on an edge with rst = 1 the flip-flop stores zero'));
      flag('en', bi('вход разрешения en: при en = 0 триггер хранит значение', 'enable input en: at en = 0 the flip-flop keeps its value'));
    }
    if (p.type === 'split' || p.type === 'merge') {
      // The widths of the pieces, low bits first («16, 16» cuts a 32-bit bus in halves).
      const inp = h('input', { type: 'text', inputmode: 'numeric', value: pieces(p).join(', '), size: 12 }) as HTMLInputElement;
      inp.addEventListener('change', () => {
        const ps = inp.value.split(/[\s,;]+/).filter(Boolean).map(Number);
        if (!ps.length || ps.some((x) => !Number.isInteger(x) || x < 1) || ps.reduce((x, y) => x + y, 0) > 32) { inp.value = pieces(p).join(', '); return; }
        model.setParam(p.id, { params: { ...p.params, parts: ps } });
        void edited();
      });
      panel.append(h('label.le-field', {}, t(bi('Ширины частей, от младших разрядов', 'Widths of the pieces, low bits first')), ' ', inp));
    }
    // The part's wires, each removable from the keyboard.
    d.wires.forEach(([a, b], i) => {
      if (!a.startsWith(`${p.id}.`) && !b.startsWith(`${p.id}.`)) return;
      panel.append(h('button.btn.ghost.le-wire-btn', { type: 'button', onclick: () => { const r = model.disconnect(i); void edited(r.message); } }, t(fmt(T.removeWire, { a, b }))));
    });
    if (!p.params?.fixed) panel.append(h('button.btn.danger', { type: 'button', onclick: () => { const r = model.remove(p.id); selected = null; void edited(r.message); } }, t(T.remove)));
  }

  function exportFile() {
    const blob = new Blob([exportCircuit(model.file)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `${props.id}.circuit.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importFile() {
    const inp = h('input', { type: 'file', accept: '.json,application/json' }) as HTMLInputElement;
    inp.addEventListener('change', async () => {
      const text = await inp.files?.[0]?.text();
      if (!text) return;
      const r = importCircuit(text);
      if (!r.ok) { result = { ok: false, text: r.errors[0] }; render(); return; }
      model.file = r.file;
      void edited(bi('Схема загружена из файла.', 'The circuit was loaded from the file.'));
    });
    inp.click();
  }

  // ── start ──

  const offLang = onLangChange(() => render());
  const onMq = () => render();
  narrowQ?.addEventListener?.('change', onMq);
  if (phase === 'demo') {
    // The circuit is running before the learner touches anything.
    let started = false;
    const go = () => { if (!started && !disposed) { started = true; demoStep(); } };
    if (typeof IntersectionObserver === 'function' && !calm()) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { threshold: 0.2 });
      io.observe(root);
      readDemo();
      render();
    } else go();
  } else void enterBuild();

  return {
    dispose() {
      disposed = true;
      stopDemo();
      running = false;
      if (runTimer) clearTimeout(runTimer);
      if (saveTimer) clearTimeout(saveTimer);
      offLang();
      narrowQ?.removeEventListener?.('change', onMq);
      views$?.dispose();
      engine.close();
    },
    describe: () => describe(file(), look, (ep) => { const v = values.get(ep); return v ? wireText(v, 1) : undefined; }),
  };
}

/** The exam widget `logic.exam`: an editor per exam task; each reports its facts by its editor id. */
export interface LogicExamProps { editors: Record<string, LogicEditorProps> }

export function mountLogicExam(root: HTMLElement, props: LogicExamProps, ctx: WidgetCtx): Mounted {
  const merged: Record<string, unknown> = {};
  const children: Mounted[] = [];
  const drawn = ctx.examTasks;
  for (const [taskId, ed] of Object.entries(props.editors)) {
    if (drawn?.length && !drawn.includes(taskId)) continue;
    const box = h('section.le-exam-task', { 'data-task': taskId });
    if (ed.title) box.append(h('h3', {}, t(ed.title)));
    root.append(box);
    children.push(mountLogicEditor(box, { ...ed, noDemo: true }, { ...ctx, reportFacts: (f) => { Object.assign(merged, f); ctx.reportFacts?.({ ...(merged as Record<string, never>) }); } }));
  }
  return { dispose: () => children.splice(0).forEach((m) => m.dispose()), describe: () => children.map((m) => m.describe?.() ?? '').join('\n\n') };
}
