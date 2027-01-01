// The control table of lesson arch.control-unit (widget `arch.m11.ctrl-table`):
// the learner fills in, for each of the nine kinds of instruction, the
// values of the ten control signals, and the engine builds the control unit
// from the table (cpu.ts, ctrlChip: a ROM of 32 words addressed by opcode
// bits 6–2 and the fixed decoding of the ALU operation) and saves it in the
// learner's library as CTRL, marked verified, so the processor of the next
// task can take it instead of the course's CTRL0. The row of the register
// instructions is filled in as an example. On a phone the rows become cards
// with one choice per signal; the check and the result are the same.

import { clear, h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { circuit } from '../../../engine/logic/build';
import { libraryFile } from '../../../engine/logic/library';
import { saveLibraryChip } from '../../../engine/logic/storage';
import { CTRL_REF, ctrlChip, ctrlRom } from './cpu';
import { CTRL_COLUMNS, CTRL_ROWS } from './ctrl-text';
import './m11.css';

export interface CtrlTableProps { id: string }

const T = {
  intro: bi('Строка команд АЛУ с регистрами заполнена как пример. Заполните остальные восемь строк и нажмите «Проверить таблицу». Серым помечены сигналы, которые команде не нужны: для них подходит любое значение, и в блок управления попадёт 0.', 'The row of the ALU instructions with registers is filled in as an example. Fill in the other eight rows and press “Check the table”. Signals an instruction does not use are grey: any value fits them, and the control unit gets 0.'),
  check: bi('Проверить таблицу', 'Check the table'),
  bad: bi('Неверных ячеек: {n}. Первая из них — «{c}» у строки «{r}». {w}', 'Wrong cells: {n}. The first is “{c}” in the row “{r}”. {w}'),
  empty: bi('Заполнены не все ячейки: осталось {n}.', 'Not every cell is filled in: {n} are left.'),
  ok: bi('Таблица верна. Движок собрал из неё блок управления CTRL: ПЗУ на 32 слова по 15 разрядов, где адрес — биты 6–2 кода операции, а за ним дешифратор операции АЛУ. Блок сохранён в вашей библиотеке и появится в палитре процессора.', 'The table is correct. The engine built the control unit CTRL from it: a ROM of 32 words of 15 bits addressed by bits 6–2 of the opcode, followed by the decoder of the ALU operation. The unit is saved in your library and will appear in the palette of the processor.'),
  rom: bi('Слова ПЗУ, которые движок записал по вашей таблице', 'The ROM words the engine wrote from your table'),
  example: bi('пример', 'example'),
  kind: bi('Команды', 'Instructions'),
};

const WHY: Record<string, Bi> = {
  regwrite: bi('Подумайте, оставляет ли команда результат в регистре rd.', 'Think whether the instruction leaves a result in register rd.'),
  immsel: bi('Посмотрите, в каком формате записана команда: где в ней лежат биты константы.', 'Look at the format of the instruction: where its constant bits are.'),
  asrc: bi('Посмотрите, что складывает или сравнивает АЛУ для этой команды.', 'Look at what the ALU adds or compares for this instruction.'),
  bsrc: bi('Второй операнд приходит либо из регистра rs2, либо из самой команды.', 'The second operand comes either from register rs2 or from the instruction itself.'),
  alumode: bi('Для адреса АЛУ складывает, для команд АЛУ берёт операцию из funct3, для перехода сравнивает.', 'For an address the ALU adds, for ALU instructions it takes the operation from funct3, for a branch it compares.'),
  memwrite: bi('В память данных пишут только команды записи.', 'Only store instructions write to the data memory.'),
  result: bi('Что должно оказаться в rd: результат АЛУ, слово из памяти или адрес возврата PC + 4?', 'What must end up in rd: the ALU result, the word from memory or the return address PC + 4?'),
  branch: bi('Условный переход решает по сравнению, а не всегда.', 'A conditional branch decides by a comparison, not always.'),
  jump: bi('Сигнал jal выбирает адрес PC + смещение без условия.', 'Signal jal chooses address PC + offset without a condition.'),
  jalr: bi('Сигнал jalr берёт адрес перехода из АЛУ.', 'Signal jalr takes the jump address from the ALU.'),
};

export function mountCtrlTable(root: HTMLElement, props: CtrlTableProps, ctx: WidgetCtx): Mounted {
  const course = ctx.lessonId?.split('.')[0] ?? 'arch';
  const cells: Record<string, Record<string, number>> = Object.fromEntries(CTRL_ROWS.map((r) => [r.id, {}]));
  for (const c of CTRL_COLUMNS) { const v = CTRL_REF.op[c.id]; cells.op[c.id] = v ?? 0; }
  let bad = new Set<string>();
  let note: { ok: boolean; text: Bi } | null = null;
  let passed = false;
  const el = h('div.m11-ctrl');
  root.append(el);

  const select = (row: string, col: (typeof CTRL_COLUMNS)[number]) => {
    const dc = CTRL_REF[row][col.id] === null;
    const s = h('select', { 'aria-label': `${t(CTRL_ROWS.find((r) => r.id === row)!.label)}: ${t(col.label)}`, disabled: row === 'op' || passed, class: `${dc ? 'dc' : ''}${bad.has(`${row}:${col.id}`) ? ' bad' : ''}` },
      h('option', { value: '' }, '?'), ...col.options.map((o) => h('option', { value: String(o.v), selected: cells[row][col.id] === o.v }, t(o.label)))) as HTMLSelectElement;
    s.addEventListener('change', () => { if (s.value === '') delete cells[row][col.id]; else cells[row][col.id] = Number(s.value); bad.delete(`${row}:${col.id}`); s.classList.remove('bad'); });
    return s;
  };

  function render() {
    clear(el);
    el.append(h('p.small', {}, t(T.intro)));
    const table = h('table.m11-ctrl-table', {},
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, t(T.kind)), ...CTRL_COLUMNS.map((c) => h('th', { scope: 'col', title: t(c.what) }, t(c.label))))),
      h('tbody', {}, ...CTRL_ROWS.map((r) => h(`tr${r.id === 'op' ? '.ex' : ''}`, {},
        h('th', { scope: 'row' }, t(r.label), h('br'), h('code', {}, r.example), r.id === 'op' ? h('small', {}, ` (${t(T.example)})`) : ''),
        ...CTRL_COLUMNS.map((c) => h('td', { 'data-label': t(c.label) }, select(r.id, c)))))));
    el.append(h('div.m11-ctrl-scroll', {}, table));
    el.append(h('button.btn.primary', { type: 'button', disabled: passed, onclick: () => void check() }, t(T.check)));
    if (note) el.append(h(`p.${note.ok ? 'm11-ok' : 'm11-bad'}`, { role: 'status', 'aria-live': 'polite' }, t(note.text)));
    if (passed) {
      const rom = ctrlRom(normalized());
      el.append(h('p.small', {}, t(T.rom)), h('pre.m11-rom', {}, CTRL_ROWS.map((r) => `${((r.opcode >> 2) & 31).toString(2).padStart(5, '0')} (${r.example.split(' ')[0]}): 0x${rom[(r.opcode >> 2) & 31].toString(16).toUpperCase().padStart(4, '0')}`).join('\n')));
    }
  }

  const normalized = () => Object.fromEntries(CTRL_ROWS.map((r) => [r.id, Object.fromEntries(CTRL_COLUMNS.map((c) => [c.id, CTRL_REF[r.id][c.id] === null ? 0 : cells[r.id][c.id] ?? 0]))]));

  async function check() {
    const left = CTRL_ROWS.reduce((n, r) => n + CTRL_COLUMNS.filter((c) => cells[r.id][c.id] === undefined && CTRL_REF[r.id][c.id] !== null).length, 0);
    bad = new Set();
    if (left) { note = { ok: false, text: fmt(T.empty, { n: left }) }; render(); return; }
    let first: { r: string; c: string } | null = null;
    for (const r of CTRL_ROWS) for (const c of CTRL_COLUMNS) {
      const want = CTRL_REF[r.id][c.id];
      if (want !== null && cells[r.id][c.id] !== want) { bad.add(`${r.id}:${c.id}`); first ??= { r: r.id, c: c.id }; }
    }
    if (first) {
      const row = CTRL_ROWS.find((x) => x.id === first!.r)!;
      const col = CTRL_COLUMNS.find((x) => x.id === first!.c)!;
      note = { ok: false, text: bi(fmt(T.bad, { n: bad.size, c: col.label.ru, r: row.label.ru, w: WHY[col.id].ru }).ru, fmt(T.bad, { n: bad.size, c: col.label.en, r: row.label.en, w: WHY[col.id].en }).en) };
      render();
      return;
    }
    passed = true;
    note = { ok: true, text: T.ok };
    try {
      const file = circuit('CTRL', ctrlChip('CTRL', ctrlRom(normalized()), bi('блок управления по вашей таблице', 'control unit from your table')));
      await saveLibraryChip(course, libraryFile(file, 'CTRL', 'CTRL', bi('блок управления', 'control unit')));
    } catch { /* the library is a convenience: a failed save does not fail the table */ }
    ctx.complete();
    ctx.record({ kind: 'task.pass', task: `${ctx.lessonId ?? ''}/${props.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: [] });
    ctx.reportFacts?.({ [props.id]: { schema: 'dt.facts/v1', env: { kind: 'logic', machine: props.id, kernel: 'table', at: new Date().toISOString() }, user: { name: 'learner', uid: 1000, gid: 1000 }, cwd: '/', hostname: props.id, vars: {}, procs: [], files: {}, term: {}, logic: { schema: 'logic.facts/v1', chip: 'CTRL', mode: 'cycle', passed: ['arch.m11.ctrl'], specs: [{ id: 'arch.m11.ctrl', pass: true, passed: 1, total: 1, mismatch: '' }] } } as never });
    render();
  }

  render();
  return { dispose() { clear(el); el.remove(); }, describe: () => CTRL_ROWS.map((r) => `${t(r.label)}: ${CTRL_COLUMNS.map((c) => `${t(c.label)} ${cells[r.id][c.id] ?? '?'}`).join(', ')}`).join('\n') };
}
