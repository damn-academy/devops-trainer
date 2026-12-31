// csintro.rule-machine — «Машина из правил» (lesson 1.3). A tape of cells
// with 0, 1 or nothing, a pointer over one cell, a card with the current mode
// and a table of rules «в режиме А видишь 1 → пиши 0, сдвинься влево,
// оставайся в А». The rules add one to the number on the tape, but the
// machine knows nothing about numbers: it only matches the mode and the
// symbol under the pointer against the table. Removing a rule shows what a
// rule-follower does when no rule fits: it stops where it stands. The term
// «машина Тьюринга» is not named here; module 14 returns to this machine.

import { bi, count, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

type Sym = '0' | '1' | '';
type Mode = 'A' | 'stop';

export interface Rule {
  id: string;
  mode: 'A';
  see: Sym;
  write: Sym;
  move: -1 | 0;
  next: Mode;
}

/** The rules of the machine: add one to a number written in zeros and ones, starting at its last digit. */
export const RULES: Rule[] = [
  { id: 'r1', mode: 'A', see: '1', write: '0', move: -1, next: 'A' },
  { id: 'r0', mode: 'A', see: '0', write: '1', move: 0, next: 'stop' },
  { id: 'rE', mode: 'A', see: '', write: '1', move: 0, next: 'stop' },
];

export interface MS {
  tape: Sym[];
  head: number;
  mode: Mode | 'stuck';
  rule?: string;
  steps: number;
  /** Rules removed with a break. */
  removed: string[];
}

const CELLS = 9;
const NUMBERS = ['1011', '1001', '0110', '111', '10111'];

const symName = (s: Sym): Bi => (s === '' ? bi('пустая клетка', 'an empty cell') : bi(`клетка с ${s}`, `a cell with ${s}`));
const ruleText = (r: Rule): Bi =>
  fmt(
    bi('режим А, {see} → написать {w}, {mv}, {next}', 'mode A, {see} → write {w}, {mv}, {next}'),
    {
      see: t(symName(r.see)),
      w: r.write,
      mv: t(r.move === -1 ? bi('сдвинуться влево', 'move left') : bi('остаться на месте', 'stay put')),
      next: t(r.next === 'A' ? bi('остаться в режиме А', 'stay in mode A') : bi('перейти в режим «Стоп»', 'go to mode Stop')),
    },
  );

/** What the tape reads, without the empty cells around the number. */
export function tapeWord(tape: Sym[]): string {
  return tape.join('');
}

export function machineRun(p: Params, broken: Set<string>): Frame<MS>[] {
  const num = String(p.num ?? NUMBERS[0]);
  const tape: Sym[] = Array.from({ length: CELLS }, () => '' as Sym);
  const start = CELLS - 1 - 1;
  num.split('').forEach((d, i) => (tape[start - num.length + 1 + i] = d as Sym));
  const rules = RULES.filter((r) => !broken.has(`no-${r.id}`));
  const frames: Frame<MS>[] = [];
  const removed = RULES.filter((r) => broken.has(`no-${r.id}`)).map((r) => r.id);
  let st: MS = { tape, head: start, mode: 'A', steps: 0, removed };
  frames.push({
    id: 'start',
    caption: fmt(
      bi(
        'На ленте записано число {n} нулями и единицами. Указатель стоит над последней цифрой, на карточке режима написано «А». Машина смотрит только на две вещи, на режим и на символ под указателем, и ищет в таблице строку, где совпадают обе.',
        'The tape holds the number {n} written in zeros and ones. The pointer is over the last digit, and the mode card says “A”. The machine looks at only two things, the mode and the symbol under the pointer, and looks for the row of the table where both match.',
      ),
      { n: num },
    ),
    focus: 'head',
    state: st,
  });
  const hand = p.who === 'hand';
  const moves = String(p.moves ?? '').split(',').filter(Boolean);
  if (hand && !moves.length)
    frames[0] = {
      ...frames[0],
      caption: fmt(
        bi(
          'На ленте записано число {n}, указатель стоит над последней цифрой, а на карточке режима написано «А». Теперь машину исполняете вы: найдите в таблице строку, где совпадают режим и символ под указателем, и нажмите кнопку с номером этой строки.',
          'The tape holds the number {n}, the pointer is over the last digit, and the mode card says “A”. Now you are the machine: find the row of the table where the mode and the symbol under the pointer match, and press the button with that row’s number.',
        ),
        { n: num },
      ),
    };
  for (let guard = 0; guard < 20 && st.mode === 'A'; guard++) {
    const see = st.tape[st.head] ?? '';
    if (hand && guard >= moves.length) break;
    const picked = hand ? RULES.find((x) => x.id === moves[guard]) : undefined;
    if (picked && picked.see !== see) {
      frames.push({
        id: `miss-${frames.length}`,
        caption: fmt(
          bi('Строка «{rule}» не подходит, потому что под указателем находится {s}. Машина выполняет только ту строку, где совпадают и режим, и символ, поэтому лента не изменилась.', 'The row “{rule}” does not fit, because under the pointer is {s}. The machine carries out only the row where both the mode and the symbol match, so the tape has not changed.'),
          { rule: t(ruleText(picked)), s: t(symName(see)) },
        ),
        focus: 'rules',
        state: { ...st, rule: undefined },
      });
      moves.splice(guard, 1);
      guard--;
      continue;
    }
    const r = rules.find((x) => x.mode === st.mode && x.see === see);
    if (!r) {
      st = { ...st, mode: 'stuck', rule: undefined };
      frames.push({
        id: `stuck-${frames.length}`,
        caption: fmt(
          bi(
            'Машина находится в режиме А, а под указателем находится {s}. В таблице нет строки для режима А и такой клетки, поэтому машина не знает, что делать дальше, и останавливается там, где стоит. Число на ленте осталось недописанным: {w}.',
            'The machine is in mode A, and under the pointer is {s}. The table has no row for mode A and such a cell, so the machine does not know what to do next and stops where it stands. The number on the tape is left unfinished: {w}.',
          ),
          { s: t(symName(see)), w: tapeWord(st.tape) },
        ),
        focus: 'rules',
        state: st,
        stop: {
          tool: t(bi('машина из правил', 'the rule machine')),
          note: fmt(bi('Для режима А и клетки «{s}» нет правила.', 'There is no rule for mode A and the cell “{s}”.'), { s: see || t(bi('пусто', 'empty')) }),
        },
      });
      break;
    }
    const tape2 = [...st.tape];
    tape2[st.head] = r.write;
    st = { tape: tape2, head: st.head + r.move, mode: r.next, rule: r.id, steps: st.steps + 1, removed };
    frames.push({
      id: `step-${frames.length}`,
      caption: fmt(
        bi('Машина находится в режиме А, а под указателем находится {s}, поэтому подходит строка «{rule}». Машина выполняет эту строку, не задумываясь о том, что она значит для числа.', 'The machine is in mode A, and under the pointer is {s}, so the row “{rule}” fits. The machine carries out that row without wondering what it means for the number.'),
        { s: t(symName(see)), rule: t(ruleText(r)) },
      ),
      focus: r.id,
      state: st,
    });
  }
  if (st.mode === 'stop')
    frames.push({
      id: 'done',
      caption: fmt(
        bi(
          'Машина перешла в режим «Стоп», для которого в таблице строк нет, и закончила работу за {k}. На ленте теперь {w}, то есть число на единицу больше прежнего, хотя машина ничего не знает о числах и только сверяла символы с таблицей.',
          'The machine has entered mode Stop, for which the table has no rows, and finished in {k}. The tape now reads {w}, the number one greater than before, although the machine knows nothing about numbers and only matched symbols against the table.',
        ),
        { k: count(st.steps, ['шаг', 'шага', 'шагов'], ['step', 'steps']), w: tapeWord(st.tape) },
      ),
      focus: 'tape',
      state: st,
    });
  return frames;
}

export const machineScene: Scene<MS> = {
  id: 'csintro.rule-machine',
  title: bi('Машина из правил', 'A machine made of rules'),
  summary: bi(
    'Схема показывает ленту из клеток, указатель над одной из них, карточку с режимом и таблицу из трёх правил. На каждом шаге машина находит в таблице строку, где совпадают режим и символ под указателем, и делает то, что в строке написано. Вместе эти правила прибавляют к числу на ленте единицу, хотя слова «число» в них нет.',
    'The diagram shows a tape of cells, a pointer over one of them, a mode card and a table of three rules. At each step the machine finds the row of the table where the mode and the symbol under the pointer match, and does what the row says. Together the rules add one to the number on the tape, although the word “number” appears nowhere in them.',
  ),
  legend: [
    { cls: 'sw-env', text: bi('правило, которое машина выполнила на этом шаге', 'the rule the machine carried out at this step') },
    { cls: 'sw-pale', text: bi('правило, которое вы убрали переключателем «Сломать»', 'a rule you removed with the Break it switch') },
  ],
  knobs: [
    {
      id: 'who',
      label: bi('Кто исполняет правила', 'Who carries out the rules'),
      kind: 'choice',
      default: 'auto',
      options: [
        { id: 'auto', label: bi('Машина сама', 'The machine itself') },
        { id: 'hand', label: bi('Я вручную', 'I do, by hand') },
      ],
    },
    { id: 'moves', label: bi('Выбранные строки', 'Chosen rows'), kind: 'choice', default: '', hidden: true },
    {
      id: 'num',
      label: bi('Число на ленте', 'Number on the tape'),
      kind: 'choice',
      default: NUMBERS[0],
      options: NUMBERS.map((n) => ({ id: n, label: bi(n, n) })),
    },
  ],
  actions: [
    ...RULES.map((r, i) => ({
      id: `do-${r.id}`,
      label: fmt(bi('Выполнить строку {k}', 'Carry out row {k}'), { k: i + 1 }),
      when: (p: Params) => p.who === 'hand',
      apply: (p: Params) => ({ ...p, moves: [...String(p.moves ?? '').split(',').filter(Boolean), r.id].join(',') }),
    })),
    { id: 'again', label: bi('Начать заново', 'Start again'), when: (p: Params) => p.who === 'hand', apply: (p: Params) => ({ ...p, moves: '' }) },
  ],
  breaks: [
    { id: 'no-r1', label: bi('Убрать правило «режим А, клетка с 1»', 'Remove the rule “mode A, a cell with 1”') },
    { id: 'no-rE', label: bi('Убрать правило «режим А, пустая клетка»', 'Remove the rule “mode A, an empty cell”') },
  ],
  breakTitle: bi('Сломать: убрать строку из таблицы', 'Break it: remove a row from the table'),
  asks: [
    {
      id: 'finish',
      prompt: bi('Что окажется на ленте, когда машина остановится?', 'What will the tape hold when the machine stops?'),
      options: [
        { id: 'plus', text: bi('Число на единицу больше прежнего', 'The number one greater than before') },
        { id: 'stuck', text: bi('Машина остановится раньше, и число останется недописанным', 'The machine will stop early, leaving the number unfinished') },
        { id: 'same', text: bi('То же самое число', 'The same number') },
      ],
      trigger: (c) => (c.kind === 'param' && c.id === 'num') || (c.kind === 'break' && c.on),
      resolve: (f) => (f.some((x) => x.stop) ? 'stuck' : 'plus'),
      why: bi(
        'Машина останавливается, когда переходит в режим «Стоп» или когда для пары «режим и символ» в таблице нет строки. Если все нужные строки на месте, она проходит по единицам справа налево, превращая их в нули, и ставит единицу в первую клетку с нулём или пустую клетку.',
        'The machine stops when it enters mode Stop or when the table has no row for the pair of mode and symbol. If all the rows it needs are there, it walks over the ones from right to left, turning them into zeros, and puts a one into the first cell with a zero or the first empty cell.',
      ),
    },
  ],
  cards: {
    tape: {
      whoLabel: bi('Кто меняет', 'Who changes it'),
      title: bi('Лента', 'The tape'),
      what: bi('Лента состоит из клеток, и в каждой клетке записан символ 0, символ 1 или ничего. Лента служит всей памятью машины: кроме ленты и режима, машина ничего не помнит.', 'The tape is a row of cells, each holding the symbol 0, the symbol 1 or nothing. The tape is the whole memory of the machine: apart from the tape and the mode, it remembers nothing.'),
      who: bi('Число на ленту записываете вы ручкой «Число на ленте», а дальше ленту меняют только правила.', 'You write the number on the tape with the Number on the tape knob, and after that only the rules change it.'),
    },
    head: {
      whoLabel: bi('Кто меняет', 'Who changes it'),
      title: bi('Указатель и режим', 'The pointer and the mode'),
      what: bi('Указатель показывает клетку, которую машина видит сейчас, а карточка над ним показывает режим. Режим работает как закладка: он помнит, на каком этапе работы находится машина.', 'The pointer shows the cell the machine sees now, and the card above it shows the mode. The mode works like a bookmark: it remembers which stage of the work the machine is at.'),
      who: bi('В начале указатель стоит над последней цифрой, а режим равен А. Сдвигают указатель и меняют режим правила.', 'At the start the pointer is over the last digit and the mode is A. The rules move the pointer and change the mode.'),
    },
    rules: {
      whoLabel: bi('Кто составил', 'Who made it'),
      title: bi('Таблица правил', 'The table of rules'),
      what: bi('Каждая строка говорит: если режим такой-то и под указателем такой-то символ, то напиши символ, сдвинься или останься на месте и перейди в такой-то режим. Для одной пары режима и символа в таблице никогда нет двух строк, поэтому машине никогда не приходится выбирать.', 'Each row says: if the mode is such and the symbol under the pointer is such, write a symbol, move or stay put, and go to such a mode. There are never two rows for one pair, so the machine never has to choose.'),
      who: bi('Таблицу составил автор машины, и машина её не меняет.', 'The author of the machine made the table, and the machine never changes it.'),
    },
    r1: { whoLabel: bi('Когда срабатывает', 'When it fires'), title: bi('Строка 1', 'Row 1'), what: ruleText(RULES[0]), who: bi('Строка 1 срабатывает на каждой единице, пока машина идёт влево: машина пишет вместо единицы ноль и переносит единицу в следующую цифру слева, как при сложении столбиком.', 'Row 1 fires on every one while the machine walks left: the machine writes a zero in place of the one and carries the one to the next digit on the left, as in column addition.') },
    r0: { whoLabel: bi('Когда срабатывает', 'When it fires'), title: bi('Строка 2', 'Row 2'), what: ruleText(RULES[1]), who: bi('Строка 2 срабатывает на первом нуле: машина пишет вместо него единицу, перенос на этом заканчивается, и машине больше нечего делать.', 'Row 2 fires on the first zero: the machine writes a one in its place, the carry ends there, and the machine has nothing more to do.') },
    rE: { whoLabel: bi('Когда срабатывает', 'When it fires'), title: bi('Строка 3', 'Row 3'), what: ruleText(RULES[2]), who: bi('Строка 3 срабатывает, если машина прошла все единицы и дошла до пустой клетки, как у числа 111: машина пишет в эту клетку единицу, и число становится на одну цифру длиннее.', 'Row 3 fires if the machine has walked over all the ones and reached an empty cell, as with the number 111: the machine writes a one into that cell, and the number grows one digit longer.') },
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 860, h: 330 }),
  run: (p, broken) => machineRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const cw = n ? 38 : 56;
    const x0 = n ? (380 - cw * CELLS) / 2 : 30;
    const ty = n ? 70 : 90;
    const tape = el('tape', machineScene, '');
    st.tape.forEach((c, i) => {
      tape.append(rect(x0 + i * cw, ty, cw - 4, cw - 4, c === '' ? 'box' : 'box-proc', 4));
      if (c) tape.append(text(x0 + i * cw + (cw - 4) / 2, ty + (cw - 4) / 2 + 7, c, 'dx-big dx-mono', 0, 'middle'));
    });
    tape.append(text(x0, ty - 12, t(bi('лента', 'tape')), 'dx-small dx-muted'));
    g.append(tape);
    // pointer with the mode card
    const hx = x0 + st.head * cw + (cw - 4) / 2;
    const hy = ty + cw + 4;
    const modeLabel = st.mode === 'A' ? t(bi('А', 'A')) : st.mode === 'stop' ? t(bi('Стоп', 'Stop')) : '?';
    g.append(
      el(
        'head',
        machineScene,
        st.mode === 'stuck' ? 'box-err' : '',
        path(`M${hx} ${hy} L${hx - 10} ${hy + 16} L${hx + 10} ${hy + 16} Z`, st.mode === 'stuck' ? 'box-err' : 'box-ok'),
        rect(hx - 34, hy + 20, 68, 30, st.mode === 'stop' ? 'box-ok' : st.mode === 'stuck' ? 'box-err' : 'box-warn', 6),
        text(hx, hy + 40, `${t(bi('режим', 'mode'))} ${modeLabel}`, 'dx-small', 0, 'middle'),
      ),
    );
    // the table of rules
    const rx = n ? 16 : 560;
    const ry = n ? 250 : 40;
    const rw = n ? 348 : 290;
    const table = el('rules', machineScene, '', text(rx, ry - 8, t(bi('таблица правил', 'table of rules')), 'dx-small dx-muted'));
    g.append(table);
    RULES.forEach((r, i) => {
      const y = ry + i * 62;
      const used = st.rule === r.id;
      const row = el(r.id, machineScene, st.removed.includes(r.id) ? 'pale' : used ? 'dx-pop' : '');
      row.append(rect(rx, y, rw, 52, used ? 'box-ok' : 'box', 6));
      row.append(text(rx + 10, y + 18, `${t(bi('если', 'if'))}: ${t(bi('режим А', 'mode A'))}, ${r.see || t(bi('пусто', 'empty'))}`, 'dx-small'));
      row.append(text(rx + 10, y + 38, `${t(bi('то', 'then'))}: ${t(bi('пиши', 'write'))} ${r.write}, ${t(r.move === -1 ? bi('влево', 'left') : bi('на месте', 'stay'))}, ${r.next === 'A' ? t(bi('режим А', 'mode A')) : t(bi('режим «Стоп»', 'mode Stop'))}`, 'dx-small dx-mono'));
      g.append(row);
    });
    if (!n && st.rule) {
      const i = RULES.findIndex((r) => r.id === st.rule);
      g.append(line([rx, ry + i * 62 + 26], [hx + 40, hy + 34], 'wire-dash'));
    }
    g.append(text(n ? 190 : 30, n ? 220 : 300, t(fmt(bi('шагов сделано: {k}', 'steps taken: {k}'), { k: st.steps })), 'dx-small dx-muted', 0, n ? 'middle' : 'start'));
  },
  delta(_prev, next, c) {
    if (c.kind === 'break') return c.on ? bi('Из таблицы пропала одна строка. Если по ходу работы машине понадобится эта строка, машина остановится на том месте, где это случится.', 'One row has gone from the table. If the machine needs that row during its run, it stops at the point where that happens.') : bi('Строка вернулась в таблицу.', 'The row is back in the table.');
    if (c.kind === 'param') return fmt(bi('На ленте записано новое число, и машина начинает заново с режима А. Теперь на схеме {k}.', 'The tape holds a new number, and the machine starts again in mode A. The diagram now has {k}.'), { k: count(next.length - 1, ['шаг', 'шага', 'шагов'], ['step', 'steps']) });
    return null;
  },
  done: bi('Попробуйте число 111, у которого все цифры единицы, а затем уберите правило про пустую клетку и посмотрите, где машина остановится.', 'Try the number 111, whose digits are all ones, then remove the rule about the empty cell and see where the machine stops.'),
};
