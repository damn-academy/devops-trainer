// The widget `tm`: a Turing machine or a finite automaton the learner can
// touch. A tape infinite in both directions scrolls under the head; the
// table of rules and the state diagram stay in sync with the text of the
// machine (format.ts) in both directions: editing the text rebuilds the
// table and the diagram, editing or deleting a row of the table rewrites the
// text. Every step is a full sentence, the rule used is lit in the table and
// on the diagram, and the machine goes back step by step. Modes:
//
//   tm       a Turing machine (one or two tapes)
//   dfa      a finite automaton: a token jumps between states
//   utm      the universal machine executing another machine from its tape
//   beaver   the busy beaver champions, BB(5) run in a worker
//
//   { kind: 'widget', widget: 'tm', props: { id: 't1', mode: 'tm', machine: 'turing-1936' } }

import { evaluateCheck } from '../../core/check';
import { calm, h } from '../../core/dom';
import { bi, lang, pluralRu, t, type Bi } from '../../core/i18n';
import { renderMd } from '../../core/markdown';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import { nextSeed } from '../machine/seed';
import { checkMachine, type TmReport, type TmTask } from './check';
import { finalStates, TM, type Move, type StepInfo, type TMRule, type TMSpec } from './core';
import { runFast } from './fast';
import { tmFacts } from './facts';
import { formatSpec, parseSpec, spec as parseOrThrow } from './format';
import { BB_CHAMPIONS, fromStandard, libraryMachine } from './machines';
import { decode as utmDecode, encode as utmEncode, universalMachine } from './utm';
import type { TmWorkerMsg } from './worker';
import './tm.css';

export interface TmGoal {
  id: string;
  label: Bi;
  check: Check;
}

export interface TmWidgetProps {
  id: string;
  mode?: 'tm' | 'dfa' | 'utm' | 'beaver';
  title?: Bi;
  prompt?: Bi;
  /** A machine of the library (machines.ts) or a text in the machine format. */
  machine?: string;
  source?: string;
  /** Inputs offered as buttons. */
  inputs?: string[];
  edit?: boolean;
  /** utm: the machines the universal machine can execute (library ids). */
  simulate?: string[];
  task?: TmTask;
  goals?: TmGoal[];
  machineId?: string;
}

const T = {
  step: bi('Шаг', 'Step'),
  back: bi('Назад', 'Back'),
  run: bi('Пуск', 'Run'),
  pause: bi('Пауза', 'Pause'),
  toHalt: bi('До остановки', 'Run to halt'),
  reset: bi('Сброс', 'Reset'),
  check: bi('Проверить', 'Check'),
  speed: bi('Скорость: {ns} в секунду', 'Speed: {ns} per second'),
  input: bi('Вход на ленте', 'Input on the tape'),
  put: bi('Поставить на ленту', 'Put on the tape'),
  steps: bi('Шагов: {n}', 'Steps: {n}'),
  cells: bi('Клеток использовано: {n}', 'Cells used: {n}'),
  state: bi('Состояние', 'State'),
  table: bi('Таблица переходов', 'Transition table'),
  diagram: bi('Диаграмма состояний', 'State diagram'),
  text: bi('Машина текстом', 'The machine as text'),
  apply: bi('Применить текст', 'Apply the text'),
  colState: bi('состояние', 'state'),
  colRead: bi('читает', 'reads'),
  colWrite: bi('пишет', 'writes'),
  colMove: bi('сдвиг', 'move'),
  colNext: bi('новое состояние', 'next state'),
  delRow: bi('Удалить правило', 'Delete the rule'),
  addRow: bi('Добавить правило', 'Add a rule'),
  blank: bi('пусто', 'blank'),
  left: bi('сдвигается влево', 'moves left'),
  right: bi('сдвигается вправо', 'moves right'),
  stay: bi('остаётся на месте', 'stays in place'),
  sayStep: bi('В состоянии «{q}» машина видит {r}, {w}, {m} и {n}.', 'In the state “{q}” the machine sees {r}, {w}, {m} and {n}.'),
  writes: bi('пишет {s}', 'writes {s}'),
  keeps: bi('ничего не меняет на ленте', 'changes nothing on the tape'),
  goes: bi('переходит в «{q}»', 'goes to “{q}”'),
  remains: bi('остаётся в «{q}»', 'stays in “{q}”'),
  sayDfa: bi('Автомат в состоянии «{q}» читает {r} и переходит в «{n}».', 'The automaton in the state “{q}” reads {r} and goes to “{n}”.'),
  sayHalt: bi('Для пары («{q}», {r}) нет правила, и «{q}» — конечное состояние: машина остановилась.', 'There is no rule for the pair (“{q}”, {r}), and “{q}” is a final state: the machine halted.'),
  sayStuck: bi('Для пары («{q}», {r}) нет правила: машина остановилась, не дойдя до {f}.', 'There is no rule for the pair (“{q}”, {r}): the machine stopped without reaching {f}.'),
  finalOne: bi('состояния «{q}»', 'the state “{q}”'),
  finalMany: bi('одного из конечных состояний ({q})', 'one of the final states ({q})'),
  finalNone: bi('конечного состояния, которого в таблице нет', 'a final state, and the table has none'),
  sayAccept: bi('Машина остановилась в принимающем состоянии «{q}», то есть приняла строку.', 'The machine halted in the accepting state “{q}”, that is, it accepted the string.'),
  sayReject: bi('Машина остановилась в состоянии «{q}», которое не принимающее, поэтому строка отвергнута.', 'The machine halted in the state “{q}”, which is not accepting, so the string is rejected.'),
  dfaAccept: bi('Вход прочитан до конца, и автомат в принимающем состоянии «{q}»: строка принята.', 'The input is read to the end, and the automaton is in the accepting state “{q}”: the string is accepted.'),
  dfaReject: bi('Вход прочитан до конца, а автомат в состоянии «{q}», которое не принимающее: строка отвергнута.', 'The input is read to the end, and the automaton is in the state “{q}”, which is not accepting: the string is rejected.'),
  dfaNoMove: bi('Из состояния «{q}» нет перехода по символу {r}, поэтому строка отвергнута.', 'The state “{q}” has no transition on the symbol {r}, so the string is rejected.'),
  ready: bi('Машина в состоянии «{q}», головка над первой клеткой входа. Нажмите «Шаг».', 'The machine is in the state “{q}”, with the head over the first cell of the input. Press Step.'),
  ranFast: bi('Машина выполнила без анимации {ns}.', 'The machine ran {ns} without animation.'),
  running: bi('Идёт прогон без анимации, машина уже сделала {ns}.', 'Running without animation: {ns} so far.'),
  limitHit: bi('Машина сделала {ns} и не остановилась, поэтому прогон прерван на пределе.', 'The machine made {ns} without halting, so the run stopped at the limit.'),
  cycle: bi('Один шаг моделируемой машины занял у универсальной машины {ns}.', 'One step of the simulated machine took the universal machine {ns}.'),
  parseErr: bi('Строка {line}: {msg}', 'Line {line}: {msg}'),
  applied: bi('Текст применён: машина собрана заново и стоит в начале.', 'The text is applied: the machine is rebuilt and stands at the start.'),
  noRule: bi('Правило удалено из таблицы и из текста.', 'The rule is removed from the table and from the text.'),
  goals: bi('Цели', 'Goals'),
  allDone: bi('Все цели выполнены.', 'All goals are done.'),
  passed: bi('Проверка пройдена: {p} из {n} лент.', 'Check passed: {p} of {n} tapes.'),
  failed: bi('Проверка не пройдена: {p} из {n} лент.', 'Check failed: {p} of {n} tapes.'),
  caseIn: bi('Лента «{v}»: ', 'Tape “{v}”: '),
  utmTop: bi('Моделируемая машина: лента, восстановленная из данных универсальной', 'The simulated machine: its tape, read back from the data of the universal one'),
  utmBottom: bi('Настоящая лента универсальной машины', 'The real tape of the universal machine'),
  utmStats: bi('Шагов универсальной машины: {u}. Шагов моделируемой: {s}. В среднем {avg} шагов универсальной на один шаг моделируемой, последний занял {last}.', 'Steps of the universal machine: {u}. Steps of the simulated one: {s}. On average {avg} steps of the universal machine per simulated step; the last took {last}.'),
  simStep: bi('Шаг моделируемой машины', 'Step of the simulated machine'),
  simulate: bi('Что исполняет универсальная машина', 'What the universal machine executes'),
  utmTable: bi('Таблица универсальной машины', 'The table of the universal machine'),
  bbPick: bi('Чемпион', 'Champion'),
  bbStats: bi('Шагов до остановки: {s}. Единиц на ленте: {o}. Клеток использовано: {c}. Время прогона: {ms} мс.', 'Steps to the halt: {s}. Ones on the tape: {o}. Cells used: {c}. Run time: {ms} ms.'),
  bbRun: bi('Машина с {n} состояниями работает в отдельном потоке без анимации.', 'The machine with {n} states runs in a separate thread without animation.'),
};

const fmt = (b: Bi, v: Record<string, string | number>) => t(b).replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? `{${k}}`));
const loc = () => t(bi('ru-RU', 'en-US'));
const nf = (n: number) => n.toLocaleString(loc());
/** A number of steps with the noun in the right form: «21 шаг», «4 шага», «1 step». */
const ns = (n: number) => `${nf(n)} ${lang() === 'ru' ? pluralRu(n, ['шаг', 'шага', 'шагов']) : n === 1 ? 'step' : 'steps'}`;

/** The sentence of what each part of the universal machine does, by state name. */
const UTM_SAY: [RegExp, Bi][] = [
  [/^find$/, bi('Универсальная машина ищет в данных заглавную букву: под ней стоит головка моделируемой машины.', 'The universal machine looks in the data for the capital letter: the head of the simulated machine is there.')],
  [/^back_/, bi('Она запомнила символ под головкой и возвращается к группе правил текущего состояния, помеченной знаком +.', 'It remembered the symbol under the head and goes back to the group of rules of the current state, marked with +.')],
  [/^skip/, bi('Она идёт по группе к правилу для запомненного символа.', 'It walks along the group to the rule for the remembered symbol.')],
  [/^get_/, bi('Она читает правило: какой символ писать и куда сдвигаться, и помечает его.', 'It reads the rule: which symbol to write and where to move, and marks it.')],
  [/^go_/, bi('Она несёт запись в данные, к клетке под головкой.', 'It carries the write to the data, to the cell under the head.')],
  [/^(land|ins_)/, bi('Она ставит головку моделируемой машины на новую клетку; если головка ушла левее данных, данные сдвигаются вправо.', 'It puts the simulated head on its new cell; if the head left the data on the left, the data shift right.')],
  [/^(ret|seek|count|to_ptr|find_ptr|next_group|to_start)$/, bi('Она находит следующее состояние счётом: за каждую единицу в правиле указатель ^ сдвигается на одну группу вправо.', 'It finds the next state by counting: for every 1 in the rule the pointer ^ moves one group right.')],
  [/^(restore|to_start2|set_current)$/, bi('Она снимает пометки с правила и делает группу под указателем текущей: шаг моделируемой машины закончен.', 'It clears the marks on the rule and makes the group under the pointer current: the step of the simulated machine is done.')],
  [/^halt$/, bi('Для этой клетки правило — H: моделируемая машина остановилась, и универсальная остановилась тоже.', 'The rule for this cell is H: the simulated machine halted, and so did the universal one.')],
];

export function mountTm(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = rawProps as TmWidgetProps;
  const mode = props.mode ?? 'tm';
  const machineId = props.machineId ?? props.id;
  const editable = props.edit ?? (mode === 'tm' || mode === 'dfa');

  const initialSpec = (): TMSpec => {
    if (props.source) return parseOrThrow(props.source);
    if (mode === 'beaver') return fromStandard(BB_CHAMPIONS[0].code, 'BB(2)');
    if (mode === 'utm') return universalMachine();
    return libraryMachine(props.machine ?? 'increment');
  };

  let spec = initialSpec();
  let simulated: TMSpec | null = mode === 'utm' ? libraryMachine((props.simulate ?? ['increment'])[0]) : null;
  let inputNow = mode === 'utm' && simulated ? utmEncode(simulated) : spec.input;
  let m = new TM(spec, inputNow);
  let text = formatSpec(spec);
  let caption = '';
  let speed = mode === 'utm' ? 200 : 4;
  let timer: number | null = null;
  let worker: Worker | null = null;
  let report: TmReport | null = null;
  let utmCycles: number[] = [];
  let utmCycleStart = 0;
  let bbStats = '';
  let simShown: ReturnType<typeof utmDecode> | null = null;
  const passedGoals = new Set<string>();
  const positions = new Map<string, { x: number; y: number }>();

  // ── layout ──
  const btn = (label: Bi, on: () => void, cls = '') => h(`button.btn${cls}`, { type: 'button', onclick: on }, t(label));
  const bStep = btn(T.step, () => doStep(), '.primary');
  const bBack = btn(T.back, () => doBack());
  const bRun = btn(T.run, () => toggleRun());
  const bHalt = btn(T.toHalt, () => runToHalt());
  const bReset = btn(T.reset, () => reset(inputNow));
  const bSim = mode === 'utm' ? btn(T.simStep, () => utmCycle()) : null;
  const bCheck = props.task ? btn(T.check, () => doCheck()) : null;
  const speedLabel = h('span.tm-speed-l');
  const speedIn = h('input.tm-speed', { type: 'range', min: 0, max: 3, step: 0.01, value: Math.log10(speed), 'aria-label': fmt(T.speed, { ns: ns(speed) }) }) as HTMLInputElement;
  speedIn.addEventListener('input', () => {
    speed = Math.round(10 ** +speedIn.value);
    speedLabel.textContent = fmt(T.speed, { ns: ns(speed) });
    if (timer !== null) {
      stopRun();
      toggleRun();
    }
  });
  speedLabel.textContent = fmt(T.speed, { ns: ns(speed) });
  const toolbar = h('div.tm-toolbar', {}, bStep, bSim, bBack, bRun, h('label.tm-speedbox', {}, speedIn, speedLabel), bHalt, bReset, bCheck);

  const inputBox = h('input.tm-input', { type: 'text', 'aria-label': t(T.input), value: mode === 'utm' ? '' : spec.input, spellcheck: 'false' }) as HTMLInputElement;
  const inputRow = mode === 'tm' || mode === 'dfa'
    ? h('div.tm-inputrow', {}, h('label', {}, t(T.input), ' ', inputBox), btn(T.put, () => reset(inputBox.value)),
        ...(props.inputs ?? []).map((w) => h('button.btn.small', { type: 'button', onclick: () => { inputBox.value = w; reset(w); } }, w === '' ? `«${t(T.blank)}»` : w)))
    : null;

  const simPick = mode === 'utm'
    ? h('label.tm-pick', {}, t(T.simulate), ' ', h('select', { onchange: (e: Event) => { simulated = libraryMachine((e.target as HTMLSelectElement).value); inputNow = utmEncode(simulated); reset(inputNow); } }, ...(props.simulate ?? ['increment']).map((id) => h('option', { value: id }, libraryMachine(id).name ?? id))))
    : null;
  const bbPick = mode === 'beaver'
    ? h('label.tm-pick', {}, t(T.bbPick), ' ', h('select', { onchange: (e: Event) => { const c = BB_CHAMPIONS[+(e.target as HTMLSelectElement).value]; loadSpec(fromStandard(c.code, `BB(${c.n})`)); } }, ...BB_CHAMPIONS.map((c, i) => h('option', { value: i }, `BB(${c.n}): ${c.code}`))))
    : null;

  const live = h('p.tm-caption', { 'aria-live': 'polite' });
  const simTape = mode === 'utm' ? h('div.tm-tapebox', {}, h('p.tm-tape-h', {}, t(T.utmTop))) : null;
  const tapesBox = h('div.tm-tapes');
  const lamp = h('div.tm-lamp');
  const counters = h('p.tm-counters.muted');
  const statsBox = h('p.tm-stats');
  const tableBox = h('div.tm-tablebox');
  const diagramBox = h('div.tm-diagram');
  const textArea = h('textarea.tm-text', { spellcheck: 'false', 'aria-label': t(T.text), rows: 12 }) as HTMLTextAreaElement;
  const textMsg = h('div.tm-textmsg', { 'aria-live': 'polite' });
  const reportBox = h('div.tm-report', { 'aria-live': 'polite' });
  const goalsBox = h('div.tm-goals');
  const textDetails = h('details.tm-textbox', { open: editable && mode !== 'utm' ? true : undefined }, h('summary', {}, t(T.text)), textArea, editable ? h('div.tm-toolbar', {}, btn(T.apply, () => applyText())) : null, textMsg);
  if (!editable) textArea.readOnly = true;
  const tableSec = mode === 'utm'
    ? h('details.tm-sec', {}, h('summary', {}, t(T.utmTable)), tableBox)
    : h('section.tm-sec', {}, h('h4', {}, t(T.table)), tableBox);
  el.append(
    h('div.tm', { 'data-mode': mode },
      props.title ? h('h3.tm-title', {}, t(props.title)) : null,
      props.prompt ? h('div.tm-prompt') : null,
      simPick, bbPick, inputRow, toolbar, live, simTape, tapesBox,
      h('div.tm-statusrow', {}, lamp, counters), statsBox,
      h('div.tm-grid', {}, tableSec, mode === 'utm' ? null : h('section.tm-sec', {}, h('h4', {}, t(T.diagram)), diagramBox)),
      textDetails, reportBox, goalsBox),
  );
  if (props.prompt) (el.querySelector('.tm-prompt') as HTMLElement).replaceChildren(renderMd(t(props.prompt)));

  // ── text of symbols ──
  const symText = (s: string) => (s === spec.blank ? t(T.blank) : `«${s}»`);
  const symCell = (s: string) => (s === spec.blank ? '' : s);

  function stepSentence(info: StepInfo): string {
    const q = info.state;
    const r = info.read.map(symText).join(' | ');
    if (info.outcome) {
      if (spec.mode === 'dfa') {
        if (info.read[0] !== spec.blank) return fmt(T.dfaNoMove, { q, r });
        return fmt(info.outcome === 'accept' ? T.dfaAccept : T.dfaReject, { q });
      }
      if (info.outcome === 'accept') return fmt(T.sayAccept, { q });
      if (info.outcome === 'reject') return fmt(T.sayReject, { q });
      if (info.outcome === 'halt') return fmt(T.sayHalt, { q, r });
      const finals = finalStates(spec);
      const f = finals.length === 1 ? fmt(T.finalOne, { q: finals[0] }) : finals.length ? fmt(T.finalMany, { q: finals.map((x) => `«${x}»`).join(', ') }) : t(T.finalNone);
      return fmt(T.sayStuck, { q, r, f });
    }
    const rule = info.rule!;
    if (spec.mode === 'dfa') return fmt(T.sayDfa, { q, r, n: rule.next });
    const changed = rule.write.some((w, k) => w !== null && w !== info.read[k]);
    const w = changed ? fmt(T.writes, { s: rule.write.map((x, k) => symText(x ?? info.read[k])).join(' | ') }) : t(T.keeps);
    const mv = rule.move.map((d) => t(d < 0 ? T.left : d > 0 ? T.right : T.stay)).join(', ');
    const n = rule.next === q ? fmt(T.remains, { q }) : fmt(T.goes, { q: rule.next });
    return fmt(T.sayStep, { q, r, w, m: mv, n });
  }

  // ── tapes ──
  const WINDOW = 10;
  let lastHeads: number[] = [];
  function tapeStrip(tape: Map<number, string>, head: number, blank: string, prevHead: number | undefined, label: string, wide = WINDOW): HTMLElement {
    const cellsEls: HTMLElement[] = [];
    for (let i = head - wide; i <= head + wide; i++) {
      const v = tape.get(i) ?? blank;
      cellsEls.push(h('span.tm-cell', { class: [i === head ? 'head' : '', v === blank ? 'blank' : ''].join(' '), 'data-pos': i }, v === blank ? '' : v, i % 5 === 0 ? h('span.tm-idx', {}, String(i)) : null));
    }
    const strip = h('div.tm-strip', {}, ...cellsEls);
    const box = h('div.tm-tape', { role: 'img', 'aria-label': label }, strip, h('div.tm-headmark', { 'aria-hidden': 'true' }, '▲'));
    if (prevHead !== undefined && prevHead !== head && !calm() && Math.abs(prevHead - head) === 1) {
      strip.style.transform = `translateX(calc(${head - prevHead} * var(--tm-cell)))`;
      requestAnimationFrame(() => {
        strip.style.transition = 'transform 0.25s ease';
        strip.style.transform = '';
      });
    }
    return box;
  }

  function tapeLabel(k: number): string {
    const s = m.tapeString(k);
    return `${t(bi('Лента', 'Tape'))} ${k + 1}: «${s}», ${t(bi('головка в клетке', 'head at cell'))} ${m.heads[k]}, ${t(bi('под ней', 'reading'))} ${symText(m.read(k))}`;
  }

  // ── table ──
  interface Row {
    state: string;
    key: string;
    rule: TMRule;
  }
  const rows = (): Row[] => spec.states.flatMap((q) => Object.entries(spec.table[q] ?? {}).map(([key, rule]) => ({ state: q, key, rule })));
  const mvText = (d: Move) => (d < 0 ? 'L' : d > 0 ? 'R' : 'N');

  function renderTable(): void {
    const last = m.last;
    const head = spec.mode === 'dfa' ? [T.colState, T.colRead, T.colNext] : [T.colState, T.colRead, T.colWrite, T.colMove, T.colNext];
    const rs = rows();
    const tbl = h('table.tm-table', {},
      h('thead', {}, h('tr', {}, ...head.map((x) => h('th', { scope: 'col' }, t(x))), editable ? h('th', {}, h('span.sr-only', {}, t(T.delRow))) : null)),
      h('tbody', {}, ...rs.map((row, i) => {
        const used = last && !last.outcome && last.state === row.state && last.key === row.key;
        const nowRule = !m.outcome && m.state === row.state && m.key() === row.key;
        const cell = (val: string, onSet?: (v: string) => void) => {
          if (!editable || !onSet || mode === 'utm') return h('td', {}, val);
          const inp = h('input.tm-cellin', { type: 'text', value: val, 'aria-label': `${row.state} ${row.key}` }) as HTMLInputElement;
          inp.addEventListener('change', () => onSet(inp.value));
          return h('td', {}, inp);
        };
        const tds = spec.mode === 'dfa'
          ? [cell(row.state), cell(row.key.split('|').map(symCell).join('|') || '␣'), cell(row.rule.next, (v) => setRule(row, { next: v.trim() }))]
          : [cell(row.state), cell(row.key.split('|').map((x) => (x === spec.blank ? '␣' : x)).join('|')),
             cell(row.rule.write.map((w) => (w === null ? '' : w === spec.blank ? '␣' : w)).join('|'), (v) => setRule(row, { write: v })),
             cell(row.rule.move.map(mvText).join('|'), (v) => setRule(row, { move: v })),
             cell(row.rule.next, (v) => setRule(row, { next: v.trim() }))];
        return h('tr', { class: [used ? 'used' : '', nowRule ? 'now' : ''].join(' '), 'data-row': i }, ...tds,
          editable && mode !== 'utm' ? h('td', {}, h('button.btn.small.tm-del', { type: 'button', 'aria-label': `${t(T.delRow)}: ${row.state}, ${row.key}`, onclick: () => deleteRule(row) }, '×')) : null);
      })),
    );
    tableBox.replaceChildren(tbl);
  }

  function setRule(row: Row, change: { write?: string; move?: string; next?: string }): void {
    const r = { ...row.rule, write: [...row.rule.write], move: [...row.rule.move] };
    if (change.next !== undefined && change.next) r.next = change.next;
    if (change.write !== undefined) r.write = change.write.split('|').map((x) => (x === '' ? null : x === '␣' ? spec.blank : x)).slice(0, spec.tapes);
    if (change.move !== undefined) r.move = change.move.toUpperCase().split('|').map((x) => (x.trim() === 'L' ? -1 : x.trim() === 'R' ? 1 : 0)) as Move[];
    const ns: TMSpec = { ...spec, table: { ...spec.table, [row.state]: { ...spec.table[row.state], [row.key]: r } }, states: spec.states.includes(r.next) ? spec.states : [...spec.states, r.next] };
    if (!ns.table[r.next]) ns.table[r.next] = {};
    rebuildFromSpec(ns);
  }

  function deleteRule(row: Row): void {
    const tbl = { ...spec.table, [row.state]: { ...spec.table[row.state] } };
    delete tbl[row.state][row.key];
    rebuildFromSpec({ ...spec, table: tbl });
    caption = t(T.noRule);
    renderAll();
  }

  function rebuildFromSpec(ns: TMSpec): void {
    const keepInput = inputNow;
    spec = ns;
    text = formatSpec(spec);
    textArea.value = text;
    m = new TM(spec, keepInput);
    caption = fmt(T.ready, { q: spec.start });
    renderAll();
  }

  // ── diagram ──
  function renderDiagram(): void {
    if (mode === 'utm') return;
    const W = 440;
    const H = 280;
    const n = spec.states.length;
    spec.states.forEach((q, i) => {
      if (!positions.has(q)) {
        const a = (2 * Math.PI * i) / Math.max(1, n) - Math.PI / 2;
        positions.set(q, { x: W / 2 + (W / 2 - 70) * Math.cos(a), y: H / 2 + (H / 2 - 45) * Math.sin(a) });
      }
    });
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'tm-svg');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', t(T.diagram));
    const mk = (tag: string, attrs: Record<string, string | number>, text?: string) => {
      const e = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const defs = mk('defs', {});
    const marker = mk('marker', { id: `tm-arrow-${props.id}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    marker.append(mk('path', { d: 'M0,0 L10,5 L0,10 z', class: 'tm-arrowhead' }));
    defs.append(marker);
    svg.append(defs);
    // Edges grouped by (from, to).
    const edges = new Map<string, { from: string; to: string; labels: string[]; keys: string[] }>();
    for (const row of rows()) {
      const k = `${row.state}→${row.rule.next}`;
      const e = edges.get(k) ?? { from: row.state, to: row.rule.next, labels: [], keys: [] };
      const rd = row.key.split('|').map((x) => (x === spec.blank ? '␣' : x)).join('|');
      e.labels.push(spec.mode === 'dfa' ? rd : `${rd}→${row.rule.write.map((w, i) => (w === null ? row.key.split('|')[i] : w)).map((x) => (x === spec.blank ? '␣' : x)).join('|')},${row.rule.move.map(mvText).join('|')}`);
      e.keys.push(`${row.state}|${row.key}`);
      edges.set(k, e);
    }
    const last = m.last;
    const usedKey = last && !last.outcome ? `${last.state}|${last.key}` : '';
    const R = 26;
    for (const e of edges.values()) {
      const a = positions.get(e.from)!;
      const b = positions.get(e.to)!;
      const used = e.keys.includes(usedKey);
      const g = mk('g', { class: `tm-edge${used ? ' used' : ''}` });
      const label = e.labels.join('; ');
      if (e.from === e.to) {
        g.append(mk('path', { d: `M${a.x - 12},${a.y - R + 2} C${a.x - 40},${a.y - R - 50} ${a.x + 40},${a.y - R - 50} ${a.x + 12},${a.y - R + 2}`, fill: 'none', 'marker-end': `url(#tm-arrow-${props.id})` }));
        g.append(mk('text', { x: a.x, y: a.y - R - 34, 'text-anchor': 'middle' }, label));
      } else {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const back = edges.has(`${e.to}→${e.from}`);
        const off = back ? 10 : 0;
        const sx = a.x + ux * R - uy * off;
        const sy = a.y + uy * R + ux * off;
        const ex = b.x - ux * R - uy * off;
        const ey = b.y - uy * R + ux * off;
        const cx = (sx + ex) / 2 - uy * (back ? 24 : 0);
        const cy = (sy + ey) / 2 + ux * (back ? 24 : 0);
        g.append(mk('path', { d: `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`, fill: 'none', 'marker-end': `url(#tm-arrow-${props.id})` }));
        g.append(mk('text', { x: cx, y: cy - 6, 'text-anchor': 'middle' }, label));
      }
      svg.append(g);
    }
    const finals = new Set(finalStates(spec));
    for (const q of spec.states) {
      const p = positions.get(q)!;
      const isNow = m.state === q;
      const accept = spec.accept.includes(q) || (spec.mode === 'tm' && !spec.accept.length && finals.has(q));
      const g = mk('g', { class: `tm-node${isNow ? ' now' : ''}${accept ? ' final' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${t(T.state)} ${q}${isNow ? ` (${t(bi('текущее', 'current'))})` : ''}`, transform: `translate(${p.x},${p.y})` });
      g.append(mk('circle', { r: R }));
      if (accept) g.append(mk('circle', { r: R - 5, class: 'inner' }));
      g.append(mk('text', { 'text-anchor': 'middle', dy: 5 }, q.length > 8 ? q.slice(0, 7) + '…' : q));
      if (isNow) g.append(mk('circle', { r: 6, cy: R + 10, class: 'token' }));
      if (q === spec.start) g.append(mk('path', { d: `M${-R - 22},0 L${-R - 2},0`, 'marker-end': `url(#tm-arrow-${props.id})`, class: 'start' }));
      // Drag with the pointer; the arrow keys move a focused node as well.
      g.addEventListener('pointerdown', (ev) => {
        const pe = ev as PointerEvent;
        (g as SVGGElement).setPointerCapture(pe.pointerId);
        const pt = svg.createSVGPoint ? svg.createSVGPoint() : null;
        const move = (mv: Event) => {
          const me = mv as PointerEvent;
          if (!pt) return;
          pt.x = me.clientX;
          pt.y = me.clientY;
          const ctm = svg.getScreenCTM();
          if (!ctm) return;
          const loc = pt.matrixTransform(ctm.inverse());
          positions.set(q, { x: Math.max(R, Math.min(W - R, loc.x)), y: Math.max(R, Math.min(H - R, loc.y)) });
          g.setAttribute('transform', `translate(${positions.get(q)!.x},${positions.get(q)!.y})`);
        };
        const up = () => {
          g.removeEventListener('pointermove', move);
          g.removeEventListener('pointerup', up);
          renderDiagram();
        };
        g.addEventListener('pointermove', move);
        g.addEventListener('pointerup', up);
      });
      g.addEventListener('keydown', (ev) => {
        const k = (ev as KeyboardEvent).key;
        const d: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
        if (!d[k]) return;
        ev.preventDefault();
        const cur = positions.get(q)!;
        positions.set(q, { x: Math.max(R, Math.min(W - R, cur.x + d[k][0])), y: Math.max(R, Math.min(H - R, cur.y + d[k][1])) });
        renderDiagram();
        (diagramBox.querySelector(`[aria-label^="${t(T.state)} ${q}"]`) as SVGElement | null)?.focus();
      });
      svg.append(g);
    }
    diagramBox.replaceChildren(svg, h('p.tm-hint.muted', {}, t(bi('Кружки можно перетаскивать мышью или стрелками на клавиатуре, выбрав кружок клавишей Tab.', 'Drag the circles with the mouse, or pick one with Tab and move it with the arrow keys.'))));
  }

  // ── render ──
  function renderTapes(): void {
    const prev = lastHeads;
    if (mode === 'utm' && simulated) {
      // Between cycles the tape is in the middle of an update; the simulated machine is read at cycle boundaries.
      if (!simShown || m.state === 'find' || m.state === 'halt') simShown = utmDecode(simulated, utmTapeText(), m.state === 'halt' ? 'halt' : undefined);
      const d = simShown;
      simTape!.replaceChildren(h('p.tm-tape-h', {}, `${t(T.utmTop)} · ${t(T.state)}: «${d.state}»`), tapeStrip(d.tape, d.head, simulated.blank, undefined, `${t(T.utmTop)}: ${[...d.tape.values()].join('')}`, 7));
      tapesBox.replaceChildren(h('p.tm-tape-h', {}, t(T.utmBottom)), tapeStrip(m.tapes[0], m.heads[0], spec.blank, prev[0], tapeLabel(0), 14));
    } else tapesBox.replaceChildren(...m.tapes.map((tp, k) => tapeStrip(tp, m.heads[k], spec.blank, prev[k], tapeLabel(k))));
    lastHeads = [...m.heads];
  }

  function utmTapeText(): string {
    const keys = [...m.tapes[0].keys()];
    if (!keys.length) return '';
    let s = '';
    for (let i = Math.min(0, ...keys); i <= Math.max(...keys); i++) s += m.tapes[0].get(i) ?? spec.blank;
    return s;
  }

  function renderAll(): void {
    renderTapes();
    const out = m.outcome;
    lamp.replaceChildren(h('span.tm-lamp-l', {}, t(T.state)), h('strong.tm-lamp-q', { class: out ?? '' }, m.state));
    counters.textContent = `${fmt(T.steps, { n: nf(m.steps) })} · ${fmt(T.cells, { n: nf(m.cellsUsed()) })}`;
    if (mode === 'utm') {
      const sim = utmCycles.length;
      const avg = sim ? Math.round(utmCycles.reduce((a, b) => a + b, 0) / sim) : 0;
      statsBox.textContent = fmt(T.utmStats, { u: nf(m.steps), s: sim, avg, last: sim ? utmCycles[sim - 1] : 0 });
    } else statsBox.textContent = bbStats;
    renderTable();
    renderDiagram();
    live.textContent = caption;
    bBack.toggleAttribute('disabled', !m.canBack());
    const done = !!m.outcome;
    for (const b of [bStep, bHalt, bRun, bSim]) b?.toggleAttribute('disabled', done && timer === null);
    bRun.textContent = t(timer !== null ? T.pause : T.run);
  }

  // ── actions ──
  function utmSay(): string {
    const q = m.state;
    const hit = UTM_SAY.find(([re]) => re.test(q));
    return hit ? t(hit[1]) : '';
  }

  function oneStep(): StepInfo | null {
    const before = m.state;
    const info = m.step();
    if (mode === 'utm' && info && !info.outcome && m.state === 'find' && before !== 'find') {
      utmCycles.push(m.steps - utmCycleStart);
      utmCycleStart = m.steps;
    }
    return info;
  }

  function doStep(): void {
    stopRun();
    const info = oneStep();
    if (info) caption = mode === 'utm' ? utmSay() : stepSentence(info);
    renderAll();
    afterChange();
  }

  function utmCycle(): void {
    stopRun();
    const n0 = utmCycles.length;
    let guard = 0;
    while (!m.outcome && utmCycles.length === n0 && guard++ < 1_000_000) oneStep();
    caption = m.outcome ? utmSay() || t(UTM_SAY[UTM_SAY.length - 1][1]) : fmt(T.cycle, { ns: ns(utmCycles[utmCycles.length - 1] ?? 0) });
    renderAll();
    afterChange();
  }

  function doBack(): void {
    stopRun();
    if (m.back()) {
      if (mode === 'utm') {
        while (utmCycles.length && utmCycleStart > m.steps) utmCycleStart -= utmCycles.pop()!;
      }
      caption = m.last ? stepSentence(m.last) : '';
    }
    renderAll();
  }

  function stopRun(): void {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function toggleRun(): void {
    if (timer !== null) {
      stopRun();
      renderAll();
      return;
    }
    if (m.outcome) return;
    const period = Math.max(16, Math.round(1000 / speed));
    const batch = Math.max(1, Math.round(speed / (1000 / period)));
    timer = window.setInterval(() => {
      let info: StepInfo | null = null;
      for (let i = 0; i < batch && !m.outcome; i++) info = oneStep();
      if (info) caption = mode === 'utm' ? utmSay() : stepSentence(info);
      if (m.outcome) {
        stopRun();
        afterChange();
      }
      renderAll();
    }, period);
    renderAll();
  }

  function runToHalt(): void {
    stopRun();
    if (m.outcome) return;
    const LIMIT = 100_000_000;
    if (spec.tapes !== 1 || mode === 'utm') {
      // Two tapes and the universal machine run on the step core in slices, keeping their history.
      const slice = () => {
        const end = m.steps + 50_000;
        while (!m.outcome && m.steps < end && m.steps < 2_000_000) oneStep();
        caption = m.outcome ? (mode === 'utm' ? utmSay() : stepSentence(m.last!)) : fmt(T.running, { ns: ns(m.steps) });
        renderAll();
        if (!m.outcome && m.steps < 2_000_000) timer = window.setTimeout(slice, 0) as unknown as number;
        else {
          timer = null;
          if (!m.outcome) caption = fmt(T.limitHit, { ns: ns(m.steps) });
          afterChange();
          renderAll();
        }
      };
      slice();
      return;
    }
    const probe = runFast(spec, 200_000, { input: inputNow });
    if (probe.outcome !== 'limit' || typeof Worker === 'undefined') {
      finishFast({ ...probe, ms: 0 });
      return;
    }
    caption = mode === 'beaver' ? fmt(T.bbRun, { n: spec.states.length - finalStates(spec).length }) : fmt(T.running, { ns: ns(probe.steps) });
    renderAll();
    worker?.terminate();
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<TmWorkerMsg>) => {
      const msg = ev.data;
      if (msg.kind === 'progress') {
        counters.textContent = fmt(T.running, { ns: ns(msg.steps) });
        return;
      }
      worker?.terminate();
      worker = null;
      finishFast({ steps: msg.steps, outcome: msg.outcome as never, state: msg.state, head: msg.head, tape: new Map(msg.tape), bounds: msg.bounds, marks: msg.marks, ms: msg.ms });
    };
    worker.postMessage({ spec, limit: LIMIT, input: inputNow });
  }

  function finishFast(r: { steps: number; outcome: 'accept' | 'reject' | 'halt' | 'stuck' | 'limit'; state: string; head: number; tape: Map<number, string>; bounds: [number, number]; marks: number; ms: number }): void {
    m.load({ tape: r.tape, head: r.head, state: r.state, steps: r.steps, bounds: r.bounds, outcome: r.outcome });
    if (r.outcome === 'limit') caption = fmt(T.limitHit, { ns: ns(r.steps) });
    else {
      const read = [m.read(0)];
      caption = `${fmt(T.ranFast, { ns: ns(r.steps) })} ${stepSentence({ step: r.steps, state: r.state, read, key: read.join('|'), outcome: r.outcome })}`;
    }
    if (mode === 'beaver') bbStats = fmt(T.bbStats, { s: nf(r.steps), o: nf(r.marks), c: nf(r.bounds[1] - r.bounds[0] + 1), ms: Math.round(r.ms) });
    renderAll();
    afterChange();
  }

  function reset(input: string): void {
    stopRun();
    worker?.terminate();
    worker = null;
    inputNow = input;
    m = new TM(spec, input);
    utmCycles = [];
    utmCycleStart = 0;
    bbStats = '';
    lastHeads = [];
    simShown = null;
    caption = mode === 'utm' ? t(bi('Универсальная машина стоит в начале своей ленты; на ней записаны таблица другой машины и её вход. Нажмите «Шаг моделируемой машины», чтобы увидеть один шаг целиком.', 'The universal machine stands at the start of its tape, which holds the table of another machine and its input. Press “Step of the simulated machine” to see one whole step.')) : fmt(T.ready, { q: spec.start });
    renderAll();
  }

  function loadSpec(ns: TMSpec): void {
    spec = ns;
    text = formatSpec(spec);
    textArea.value = text;
    positions.clear();
    reset(spec.input);
  }

  function applyText(): void {
    const r = parseSpec(textArea.value);
    textMsg.replaceChildren();
    if (!r.ok) {
      textMsg.append(...r.errors.map((e) => h('p.tm-err', {}, fmt(T.parseErr, { line: e.line, msg: t(e.msg) }))));
      return;
    }
    spec = r.spec;
    text = textArea.value;
    for (const q of [...positions.keys()]) if (!spec.states.includes(q)) positions.delete(q);
    inputBox.value = spec.input;
    textMsg.append(h('p.tm-ok', {}, t(T.applied)));
    reset(spec.input);
  }

  // ── checks, facts, goals ──
  function doCheck(): void {
    if (!props.task) return;
    report = checkMachine(props.task, mode === 'beaver' ? spec : textArea.value, nextSeed('tm', `${ctx.lessonId ?? 'free'}/${props.id}/${props.task.id}`));
    reportBox.replaceChildren(
      h('p.tm-verdict', { class: report.pass ? 'ok' : 'fail' }, fmt(report.pass ? T.passed : T.failed, { p: report.passed, n: report.total })),
      ...report.errors.map((e) => h('p.tm-err', {}, fmt(T.parseErr, { line: e.line, msg: t(e.msg) }))),
      ...report.cases.filter((x) => !x.pass).slice(0, ctx.exam ? 1 : 3).map((x) => h('p.tm-case', {}, fmt(T.caseIn, { v: x.input }), x.why ? t(x.why) : '')),
    );
    afterChange();
  }

  function goals(): TmGoal[] {
    if (props.goals) return props.goals;
    if (props.task) return [{ id: props.task.id, label: bi('Проверка задания пройдена', 'The task check passes'), check: { when: `tm.passed has '${props.task.id}'` } }];
    return [];
  }

  function afterChange(): void {
    const facts = tmFacts(machineId, m, report ? [{ id: report.id, pass: report.pass, passed: report.passed, total: report.total }] : [], { source: text });
    ctx.reportFacts?.({ [machineId]: facts });
    const gs = goals();
    for (const g of gs) if (evaluateCheck(g.check, facts).pass) passedGoals.add(g.id);
    goalsBox.replaceChildren();
    if (gs.length) {
      goalsBox.append(h('h4', {}, t(T.goals)), h('ul', {}, ...gs.map((g) => h('li', { class: passedGoals.has(g.id) ? 'done' : '' }, `${passedGoals.has(g.id) ? '✓' : '○'} ${t(g.label)}`))));
      if (gs.every((g) => passedGoals.has(g.id))) {
        goalsBox.append(h('p.tm-ok', {}, t(T.allDone)));
        ctx.complete();
      }
    } else if (m.outcome || m.steps >= 10) ctx.complete();
  }

  textArea.value = text;
  reset(inputNow);
  afterChange();

  return {
    dispose() {
      stopRun();
      worker?.terminate();
    },
    describe() {
      return `${caption} ${tapeLabel(0)}. ${t(T.state)}: ${m.state}.`;
    },
  };
}
