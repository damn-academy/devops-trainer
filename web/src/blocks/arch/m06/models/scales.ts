// arch.m06.scales — «Весы формул» (lesson arch.boolean-algebra). Two
// formulas lie on the pans of scales: on the left the original
// ¬(¬A + ¬B) + A·¬B, on the right the same formula as the learner rewrites
// it with the laws of Boolean algebra. Under each pan is its truth table,
// and both tables come from the logic engine: each formula becomes a
// circuit of NOT, AND and OR gates, and the event simulator settles it for
// the four rows. The scales stay level while the tables agree on every row;
// a wrong rewrite tilts them and paints the rows where the tables differ.
// At each step the learner chooses between a true law and a tempting wrong
// one, so the wrong step is shown by the engine, not announced.

import { bi, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Act, Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { differ, engineTable, gateCount, parse, show, type LogicEngine } from '../formula';
import '../kinds';

export interface Step {
  id: string;
  /** The formula after a true law. */
  right: string;
  law: Bi;
  /** A tempting wrong rewrite of the same formula. */
  wrong: string;
  wrongLaw: Bi;
}

export const SCALES_START = '¬(¬A + ¬B) + A·¬B';

export const SCALES_STEPS: Step[] = [
  { id: 'dm', right: 'A·B + A·¬B', law: bi('Де Морган: ¬(¬A + ¬B) = A·B', 'De Morgan: ¬(¬A + ¬B) = A·B'), wrong: 'A + B + A·¬B', wrongLaw: bi('Снять отрицание: ¬(¬A + ¬B) = A + B', 'Drop the negation: ¬(¬A + ¬B) = A + B') },
  { id: 'factor', right: 'A·(B + ¬B)', law: bi('Вынести A за скобку', 'Take A out of the brackets'), wrong: 'A·B', wrongLaw: bi('Отбросить A·¬B: оно меньше', 'Drop A·¬B: it is smaller') },
  { id: 'complement', right: 'A·1', law: bi('Дополнение: B + ¬B = 1', 'Complement: B + ¬B = 1'), wrong: 'A·0', wrongLaw: bi('Сокращение: B + ¬B = 0', 'Cancelling: B + ¬B = 0') },
  { id: 'identity', right: 'A', law: bi('Единица: A·1 = A', 'Identity: A·1 = A'), wrong: '1', wrongLaw: bi('Поглощение: A·1 = 1', 'Absorption: A·1 = 1') },
];

export interface SState {
  left: string;
  right: string;
  lt: number[];
  rt: number[];
  bad: number[];
  /** Rows of the tables shown so far (the weighing fills them one by one). */
  shown: number;
  gates: number;
}

const INPUTS = ['A', 'B'];

export const SCALES_META = {
  id: 'arch.m06.scales',
  title: bi('Весы формул', 'The scales of formulas'),
  summary: bi(
    'На левой чаше исходная формула, на правой та же формула, которую вы переписываете законами. Под чашами таблицы истинности, посчитанные движком логических схем. Весы стоят ровно, пока таблицы совпадают.',
    'The left pan holds the original formula, the right one the same formula as you rewrite it with the laws. Under the pans are the truth tables computed by the logic engine. The scales stay level while the tables agree.',
  ),
};

export function scalesScene(eng: LogicEngine): Scene<SState> {
  const table = (src: string) => engineTable(eng, parse(src), INPUTS);
  const left = table(SCALES_START);
  const state = (right: string, shown = 4): SState => {
    const rt = table(right);
    return { left: SCALES_START, right, lt: left, rt, bad: differ(left, rt), shown, gates: gateCount(parse(right)) };
  };

  const run = (p: Params): Frame<SState>[] => {
    const stage = Number(p.stage ?? 0);
    const wrong = String(p.wrong ?? '');
    const frames: Frame<SState>[] = [
      { id: 'load', caption: bi('На обеих чашах лежит одна и та же формула ¬(¬A + ¬B) + A·¬B. Под чашами таблицы истинности: движок собрал из каждой формулы схему и проверяет её на четырёх строках.', 'Both pans hold the same formula ¬(¬A + ¬B) + A·¬B. Under the pans are truth tables: the engine has built a circuit from each formula and checks it on four rows.'), focus: 'scale', state: state(SCALES_START, 0) },
      { id: 'weigh-0', caption: bi(`Таблицы совпали на всех четырёх строках, и весы стоят ровно. Формула на правой чаше собирается из ${gateCount(parse(SCALES_START))} вентилей; упростим её, не сдвинув весы.`, `The tables agree on all four rows, and the scales are level. The formula on the right pan takes ${gateCount(parse(SCALES_START))} gates; let us simplify it without moving the scales.`), focus: 'rt', state: state(SCALES_START) },
    ];
    let cur = SCALES_START;
    for (let i = 0; i < stage && i < SCALES_STEPS.length; i++) {
      const s = SCALES_STEPS[i];
      frames.push({ id: `rewrite-${s.id}`, caption: bi(`Закон «${s.law.ru}» переписал правую формулу: было ${show(parse(cur))}, стало ${s.right}.`, `The law “${s.law.en}” has rewritten the right formula: it was ${show(parse(cur))}, and it is now ${s.right}.`), focus: 'scale', state: { ...state(s.right, 0) } });
      const st = state(s.right);
      frames.push({ id: `weigh-${s.id}`, caption: st.bad.length ? bi('Таблицы разошлись.', 'The tables differ.') : bi(`Движок проверил новую формулу на всех строках: таблицы совпали, весы стоят ровно. В формуле ${st.gates} ${st.gates === 1 ? 'вентиль' : st.gates >= 2 && st.gates <= 4 ? 'вентиля' : 'вентилей'}.`, `The engine has checked the new formula on every row: the tables agree, and the scales are level. The formula has ${st.gates} gate${st.gates === 1 ? '' : 's'}.`), focus: 'rt', state: st });
      cur = s.right;
    }
    if (stage >= SCALES_STEPS.length) {
      frames.push({ id: 'done', caption: bi('Формула из семи вентилей стала просто проводом A: на всех четырёх строках выход равен входу A. Каждый шаг менял запись, но ни разу не изменил таблицу.', 'The formula of seven gates has become a plain wire A: on all four rows the output equals input A. Each step changed the notation but never changed the table.'), focus: 'scale', state: state('A') });
    }
    if (wrong) {
      const s = SCALES_STEPS[stage];
      const st = state(s.wrong);
      const rows = st.bad.map((r) => `A = ${(r >> 1) & 1}, B = ${r & 1}`).join('; ');
      frames.push({ id: `rewrite-w-${s.id}`, caption: bi(`Замена «${s.wrongLaw.ru}» переписала правую формулу: было ${show(parse(cur))}, стало ${s.wrong}.`, `The rewrite “${s.wrongLaw.en}” has changed the right formula: it was ${show(parse(cur))}, and it is now ${s.wrong}.`), focus: 'scale', state: { ...st, shown: 0 } });
      frames.push({ id: `weigh-w-${s.id}`, caption: bi(`Весы перекосились: таблицы разошлись в строке ${rows}. Такой закон не сохраняет формулу, и его нельзя применять. Нажмите «Вернуть шаг».`, `The scales have tilted: the tables differ in the row ${rows}. Such a rule does not preserve the formula, and it cannot be used. Press “Undo the step”.`), focus: 'rt', state: st, stop: { tool: `${SCALES_START} ≠ ${s.wrong}`, note: bi(`Строка ${rows}: слева ${st.lt[st.bad[0]]}, справа ${st.rt[st.bad[0]]}.`, `Row ${rows}: ${st.lt[st.bad[0]]} on the left, ${st.rt[st.bad[0]]} on the right.`) } });
    }
    return frames;
  };

  const actions: Act[] = [];
  SCALES_STEPS.forEach((s, i) => {
    actions.push({ id: `right-${s.id}`, label: s.law, apply: (p) => ({ ...p, stage: i + 1, wrong: '' }), when: (p) => Number(p.stage ?? 0) === i && !p.wrong });
    actions.push({ id: `wrong-${s.id}`, label: s.wrongLaw, apply: (p) => ({ ...p, wrong: s.id }), when: (p) => Number(p.stage ?? 0) === i && !p.wrong });
  });
  actions.push({ id: 'undo', label: bi('Вернуть шаг', 'Undo the step'), apply: (p) => ({ ...p, wrong: '' }), when: (p) => !!p.wrong });
  actions.push({ id: 'again', label: bi('Начать заново', 'Start again'), apply: (p) => ({ ...p, stage: 0, wrong: '' }), when: (p) => Number(p.stage ?? 0) >= SCALES_STEPS.length });

  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  return {
    ...SCALES_META,
    knobs: [
      { id: 'stage', label: bi('Шаг', 'Step'), kind: 'range', default: 0, min: 0, max: SCALES_STEPS.length, hidden: true },
      { id: 'wrong', label: bi('Неверная замена', 'A wrong rewrite'), kind: 'choice', default: '', options: [{ id: '', label: bi('нет', 'none') }, ...SCALES_STEPS.map((s) => ({ id: s.id, label: s.wrongLaw }))], hidden: true },
    ],
    actions,
    asks: [{
      id: 'dm',
      prompt: bi('Вы хотите заменить ¬(¬A + ¬B) на A + B, убрав оба отрицания. Что покажут весы после проверки на четырёх строках?', 'You want to replace ¬(¬A + ¬B) with A + B, just removing the negations. What will the scales show after the check on four rows?'),
      options: [{ id: 'level', text: bi('Останутся ровными', 'They will stay level') }, { id: 'tilt', text: bi('Перекосятся', 'They will tilt') }],
      trigger: (c) => c.kind === 'action' && c.id === 'wrong-dm',
      resolve: (f) => ((f[f.length - 1] as Frame<SState>).state.bad.length ? 'tilt' : 'level'),
      why: bi('Отрицание над скобкой меняет не только буквы, но и знак между ними: ¬(X + Y) = ¬X·¬Y. Поэтому ¬(¬A + ¬B) равно A·B, а A + B даёт 1 там, где A·B даёт 0, например при A = 0, B = 1.', 'A negation over brackets changes not only the letters but the sign between them as well: ¬(X + Y) = ¬X·¬Y. So ¬(¬A + ¬B) equals A·B, while A + B gives 1 where A·B gives 0, for example at A = 0, B = 1.'),
    }],
    cards: {
      scale: card(bi('Весы', 'The scales'), bi('Стоят ровно, когда формулы на чашах дают одинаковый выход на каждой строке таблицы. Перекос означает, что хотя бы на одной строке выходы различаются.', 'Stay level when the formulas on the pans give the same output on every row of the table. A tilt means the outputs differ on at least one row.'), bi('Движок логических схем сравнивает таблицы.', 'The logic engine compares the tables.')),
      lt: card(bi('Таблица левой формулы', 'The left formula’s table'), bi('Выход исходной формулы для четырёх сочетаний A и B. Её посчитал движок, который собрал схему из вентилей и перебрал все строки.', 'The output of the original formula for the four combinations of A and B. The engine computed it by building a circuit of gates and going through the rows.'), bi('Движок курса.', 'The course engine.')),
      rt: card(bi('Таблица правой формулы', 'The right formula’s table'), bi('Выход формулы, которую вы переписываете. Красным подсвечены строки, где она разошлась с левой.', 'The output of the formula you are rewriting. Red marks the rows where it differs from the left one.'), bi('Движок курса.', 'The course engine.')),
      gates: card(bi('Число вентилей', 'The number of gates'), bi('Сколько вентилей НЕ, И и ИЛИ нужно, чтобы собрать правую формулу схемой. Упрощение уменьшает это число, а таблица остаётся прежней.', 'How many NOT, AND and OR gates it takes to build the right formula as a circuit. Simplifying lowers this number while the table stays the same.'), bi('Подсчёт по формуле.', 'Counted from the formula.')),
    },
    autoplay: true,
    firstTouch: 'act-right-dm',
    firstTouchLabel: bi('Примените закон де Моргана', 'Apply De Morgan’s law'),
    scrollOnPhone: true,
    size: () => ({ w: 560, h: 330 }),
    run,
    objects(f) {
      const s = f.state;
      const tilt = s.shown === 0 ? 0 : s.bad.length ? 0.9 : 0;
      const rows = (tb: number[]) => tb.map((v, r) => [(r >> 1) & 1, r & 1, v]);
      const out: Obj[] = [
        { key: 'scale', kind: 'm6-scale', x: 80, y: 6, w: 400, h: 150, props: { tilt, left: s.left, right: s.right }, card: 'scale' },
        { key: 'lt', kind: 'm6-table', x: 100, y: 176, w: 100, h: 96, props: { head: ['A', 'B', 'F'], rows: rows(s.lt), bad: s.shown ? s.bad : [] }, card: 'lt' },
        { key: 'rt', kind: 'm6-table', x: 360, y: 176, w: 100, h: 96, props: { head: ['A', 'B', 'F'], rows: s.shown ? rows(s.rt) : rows(s.rt).map((r) => [r[0], r[1], 3]), bad: s.shown ? s.bad : [] }, card: 'rt' },
        { key: 'gates', kind: 'text', x: 340, y: 292, w: 200, label: t(bi(`Вентилей в правой формуле: ${s.gates}`, `Gates in the right formula: ${s.gates}`)), props: { size: 'small' }, card: 'gates' },
      ];
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1].state;
      if (c.kind !== 'action') return null;
      if (c.id === 'undo') return bi('Неверная замена отменена, и весы снова стоят ровно.', 'The wrong rewrite is undone, and the scales are level again.');
      if (c.id === 'again') return bi('Правая формула снова исходная.', 'The right formula is the original one again.');
      return s.bad.length ? bi('Замена переписала формулу, и весы перекосились.', 'The rewrite has changed the formula, and the scales have tilted.') : bi('Закон переписал формулу, а весы остались ровными.', 'The law has rewritten the formula, and the scales have stayed level.');
    },
    done: bi('Дойдите до конца цепочки законов, а на одном из шагов нарочно выберите неверную замену и посмотрите, на какой строке разошлись таблицы.', 'Go to the end of the chain of laws, and on one of the steps choose the wrong rewrite on purpose to see on which row the tables differ.'),
  };
}
