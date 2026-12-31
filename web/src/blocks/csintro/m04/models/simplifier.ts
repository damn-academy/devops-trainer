// csintro.simplifier — «Упроститель» (lesson 4.2). A logic formula in
// Python's notation and, beside it, its truth table. The learner simplifies
// the formula one law at a time by pressing the law that fits the next
// step; a law that does not fit is refused with the reason. After every
// step the column of the new formula stands next to the column of the
// first one and matches it row for row: the laws change how a formula is
// written, never what it computes. The break applies the most common wrong
// «law», not (a and b) = not a and not b, and the columns part.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m04.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { column, combos, namesOf, parse } from '../expr';

export type Law = 'demorgan' | 'double' | 'distrib' | 'commut' | 'identity' | 'domination';

export const LAWS: Record<Law, { name: Bi; rule: string; what: Bi }> = {
  demorgan: { name: bi('Закон де Моргана', 'De Morgan’s law'), rule: 'not (x and y) = not x or not y;  not (x or y) = not x and not y', what: bi('НЕ перед скобкой входит внутрь, а И меняется на ИЛИ, и наоборот.', 'A NOT in front of a bracket moves inside, and AND turns into OR, and the other way round.') },
  double: { name: bi('Двойное отрицание', 'Double negation'), rule: 'not not x = x', what: bi('Два НЕ подряд гасят друг друга, и остаётся само x.', 'Two NOTs in a row cancel each other.') },
  distrib: { name: bi('Распределительный закон', 'Distributive law'), rule: '(x and y) or (x and z) = x and (y or z)', what: bi('Общий множитель выносится за скобки, как в обычной алгебре, и закон верен и тогда, когда И и ИЛИ поменяли местами.', 'A common factor is taken out of the brackets, as in ordinary algebra; it also holds with AND and OR swapped.') },
  commut: { name: bi('Переместительный закон', 'Commutative law'), rule: 'x and y = y and x;  x or y = y or x', what: bi('Порядок частей при И и при ИЛИ не важен.', 'The order of the parts of an AND or an OR does not matter.') },
  identity: { name: bi('Закон единицы', 'Identity law'), rule: 'x and True = x;  x or False = x', what: bi('И с истиной и ИЛИ с ложью оставляют x как было.', 'AND with true and OR with false leave x as it was.') },
  domination: { name: bi('Закон поглощения константой', 'Domination law'), rule: 'x or True = True;  x and False = False', what: bi('ИЛИ с истиной всегда истинно, а И с ложью всегда ложно.', 'OR with true is always true, AND with false is always false.') },
};
const LAW_IDS = Object.keys(LAWS) as Law[];

interface Step { f: string; law?: Law; say?: Bi }

export const CHAINS: Record<string, { title: Bi; steps: Step[]; fake?: Step[] }> = {
  demorgan: {
    title: bi('НЕ перед скобкой', 'NOT in front of a bracket'),
    steps: [
      { f: 'not (a and not b)' },
      { f: 'not a or not not b', law: 'demorgan', say: bi('НЕ вошло в скобку: каждая часть получила своё НЕ, а И сменилось на ИЛИ.', 'The NOT went into the bracket: each part got its own NOT, and AND changed to OR.') },
      { f: 'not a or b', law: 'double', say: bi('Два НЕ перед b погасили друг друга, и осталось само b.', 'The two NOTs in front of b cancelled each other.') },
    ],
    fake: [
      { f: 'not (a and not b)' },
      { f: 'not a and not not b', law: 'demorgan', say: bi('НЕ вошло в скобку, но И осталось И. Так закон де Моргана не работает, и столбец новой формулы разошёлся со столбцом первой.', 'The NOT went into the bracket, but AND stayed AND. That is not how De Morgan’s law works, and the column of the new formula has parted from the column of the first.') },
      { f: 'not a and b', law: 'double', say: bi('Двойное отрицание снято верно, но ошибка предыдущего шага осталась, и формула по-прежнему вычисляет не то, что первая.', 'The double negation was removed correctly, but the mistake of the step before remains: the formula now computes something else.') },
    ],
  },
  absorb: {
    title: bi('a or (a and b)', 'a or (a and b)'),
    steps: [
      { f: 'a or (a and b)' },
      { f: '(a and True) or (a and b)', law: 'identity', say: bi('Первое a записано как a and True: по закону единицы это то же самое, зато теперь у обеих частей есть общий множитель a.', 'The first a is written as a and True: by the identity law it is the same, and now both parts have the common factor a.') },
      { f: 'a and (True or b)', law: 'distrib', say: bi('По распределительному закону общий множитель a вынесен за скобку.', 'The common factor a is taken out of the bracket.') },
      { f: 'a and True', law: 'domination', say: bi('Формула True or b истинна при любом b, поэтому скобку можно заменить на True.', 'True or b is true for any b, so the bracket can be replaced with True.') },
      { f: 'a', law: 'identity', say: bi('Формула a and True равносильна самому a, так что от b формула не зависит вовсе.', 'a and True is the same as a. The formula does not depend on b at all.') },
    ],
  },
  light: {
    title: bi('Свет в читальном зале', 'The light in the reading room'),
    steps: [
      { f: 'not (g or not (p and d)) or not (g or not m)' },
      { f: '(not g and not not (p and d)) or (not g and not not m)', law: 'demorgan', say: bi('Оба НЕ вошли в свои скобки, и ИЛИ внутри них сменились на И.', 'Both NOTs went into their brackets, and the ORs inside them changed to AND.') },
      { f: '(not g and (p and d)) or (not g and m)', law: 'double', say: bi('Двойные отрицания сняты, и в скобках остались сами p and d и m.', 'The double negations are removed.') },
      { f: 'not g and ((p and d) or m)', law: 'distrib', say: bi('По распределительному закону общая часть not g вынесена за скобку.', 'The common part not g is taken out of the bracket.') },
      { f: '((p and d) or m) and not g', law: 'commut', say: bi('Части переставлены так, чтобы формула читалась как правило: «есть люди и темно, или нажат выключатель, и при этом нет охраны».', 'The parts are swapped so that the formula reads like the rule: “people and dark, or the switch pressed, and no guard”.') },
    ],
  },
};

export interface SI {
  chain: string;
  shown: string[];
  names: string[];
  first: boolean[];
  now: boolean[];
  miss: Law | null;
}

export function simplifierRun(p: Params, broken: Set<string>): Frame<SI>[] {
  const chain = CHAINS[String(p.chain ?? 'demorgan')] ?? CHAINS.demorgan;
  const steps = broken.has('fake') && chain.fake ? chain.fake : chain.steps;
  const k = Math.min(Number(p.step ?? 0), steps.length - 1);
  const names = namesOf(parse(steps[0].f));
  const first = column(steps[0].f, names);
  const frames: Frame<SI>[] = [];
  for (let i = 0; i <= k; i++) {
    const now = column(steps[i].f, names);
    const same = now.every((x, j) => x === first[j]);
    const st: SI = { chain: String(p.chain ?? 'demorgan'), shown: steps.slice(0, i + 1).map((s) => s.f), names, first, now, miss: null };
    const caption = i === 0
      ? fmt(bi('Начальная формула записана так: {f}. Справа показана её таблица истинности, в которой по строке на каждое сочетание букв. Нажмите кнопку закона, который подходит для первого шага упрощения.', 'The starting formula: {f}. On the right is its truth table: one row for each combination of letters. Press the law that fits the first step of simplifying.'), { f: steps[0].f })
      : fmt(bi('{law}: {say} {tail}', '{law}: {say} {tail}'), {
        law: t(LAWS[steps[i].law!].name),
        say: t(steps[i].say!),
        tail: t(same ? bi('Столбец новой формулы совпадает со столбцом первой во всех строках.', 'The column of the new formula matches the column of the first in every row.') : bi('Столбцы разошлись в строках, отмеченных красным.', 'The columns differ in the rows marked red.')),
      });
    frames.push({ id: `s-${i}`, caption, focus: 'formula', state: st, ...(same ? {} : { stop: { tool: 'not (a and b) ≠ not a and not b', note: bi('«Закон» с И вместо ИЛИ ломает формулу: например, при a = 0 и b = 0 первая формула истинна, а новая ложна.', 'The “law” with AND instead of OR breaks the formula: for example, at a = 0 and b = 0 the first formula is true and the new one is false.') } }) });
  }
  const miss = p.miss ? (String(p.miss) as Law) : null;
  if (miss && k < steps.length - 1) {
    const last = frames[frames.length - 1].state;
    frames.push({
      id: `miss-${k}-${miss}`,
      caption: fmt(bi('{law} здесь не подходит: в формуле {f} нет места вида {rule}. Посмотрите, что стоит перед скобками и есть ли повторяющаяся часть.', '{law} does not fit here: the formula {f} has no place of the form {rule}. Look at what stands in front of the brackets and whether some part repeats.'), { law: t(LAWS[miss].name), f: last.shown[last.shown.length - 1], rule: LAWS[miss].rule.split(';')[0] }),
      focus: 'laws',
      state: { ...last, miss },
    });
  }
  return frames;
}

const lawAction = (law: Law) => ({
  id: law,
  label: LAWS[law].name,
  when: (p: Params) => Number(p.step ?? 0) < (CHAINS[String(p.chain ?? 'demorgan')] ?? CHAINS.demorgan).steps.length - 1,
  apply: (p: Params): Params => {
    const chain = CHAINS[String(p.chain ?? 'demorgan')] ?? CHAINS.demorgan;
    const k = Number(p.step ?? 0);
    return chain.steps[k + 1]?.law === law ? { ...p, step: k + 1, miss: '' } : { ...p, miss: law };
  },
});

export const simplifierScene: Scene<SI> = {
  id: 'csintro.simplifier',
  title: bi('Упроститель', 'The simplifier'),
  summary: bi(
    'На схеме формула и её таблица истинности. Вы упрощаете формулу по одному закону за шаг, а таблица рядом показывает, что столбец новой формулы совпадает со столбцом первой: законы меняют запись, но не то, что формула вычисляет.',
    'A formula and its truth table. You simplify the formula one law per step, and the table beside it shows that the column of the new formula matches the column of the first: the laws change how it is written, not what it computes.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('строка, где новая формула даёт то же, что первая', 'a row where the new formula gives the same as the first') },
    { cls: 'sw-err', text: bi('строка, где формулы разошлись', 'a row where the formulas differ') },
  ],
  knobs: [
    { id: 'chain', label: bi('Формула', 'Formula'), kind: 'choice', default: 'demorgan', options: Object.entries(CHAINS).map(([id, c]) => ({ id, label: c.title })) },
    { id: 'step', label: bi('Шаг', 'Step'), kind: 'range', default: 0, hidden: true },
    { id: 'miss', label: bi('Неподходящий закон', 'A law that does not fit'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [...LAW_IDS.map(lawAction), { id: 'reset', label: bi('Начать формулу заново', 'Start the formula again'), apply: (p) => ({ ...p, step: 0, miss: '' }) }],
  breaks: [{ id: 'fake', label: bi('Применить неверный «закон»: not (a and b) = not a and not b', 'Apply a wrong “law”: not (a and b) = not a and not b'), when: (p) => (p.chain ?? 'demorgan') === 'demorgan' }],
  breakTitle: bi('Сломать: частая ошибка в законе де Моргана', 'Break it: a common mistake in De Morgan’s law'),
  asks: [
    {
      id: 'demorgan',
      prompt: bi('Во что закон де Моргана превратит not (a and not b)?', 'What does De Morgan’s law turn not (a and not b) into?'),
      options: [
        { id: 'or', text: bi('not a or not not b', 'not a or not not b') },
        { id: 'and', text: bi('not a and not not b', 'not a and not not b') },
        { id: 'same', text: bi('a and not b', 'a and not b') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'demorgan' && (p.chain ?? 'demorgan') === 'demorgan' && Number(p.step) === 1,
      resolve: (f) => (f[f.length - 1].state.shown[1]?.includes(' and ') ? 'and' : 'or'),
      why: bi('НЕ входит в скобку к каждой части, а И меняется на ИЛИ. Без этой замены формула стала бы другой.', 'The NOT goes into the bracket to each part, and AND changes to OR. Without that change the formula would be a different one.'),
    },
  ],
  cards: {
    formula: { title: bi('Формула и её шаги', 'The formula and its steps'), what: bi('В верхней строке стоит начальная формула, а под ней каждая следующая запись, полученная применением одного закона. Формулы записаны так же, как их пишут в Python: not, and, or.', 'The top line is the starting formula, and under it each next form after one law. The formulas are written as in Python: not, and, or.'), who: bi('Формулу меняют кнопки законов над схемой.', 'The law buttons above the diagram.'), whoLabel: bi('Что её меняет', 'What changes it') },
    laws: { title: bi('Законы', 'The laws'), what: bi('Каждый закон — тождество: обе его части дают одинаковый ответ при любых значениях букв. Поэтому замена одной части на другую не меняет таблицу истинности.', 'Each law is an identity: both its sides give the same answer for any values of the letters. So replacing one side with the other does not change the truth table.'), who: bi('Кнопка закона применяет его к следующему шагу, если он подходит.', 'A law button applies it to the next step if it fits.'), whoLabel: bi('Как применить', 'How to apply') },
    table: { title: bi('Таблица истинности', 'The truth table'), what: bi('В таблице по строке на каждое сочетание букв. Столбец «было» относится к первой формуле, а столбец «сейчас» к последней записи. Пока законы применены верно, столбцы совпадают.', 'One row for each combination of letters. The column “first” is the starting formula, the column “now” the latest form. While the laws are applied correctly, the columns match.'), who: bi('Таблица пересчитывается после каждого шага.', 'It is worked out again after every step.'), whoLabel: bi('Когда меняется', 'When it changes') },
  },
  size: (n) => (n ? { w: 380, h: 720 } : { w: 860, h: 420 }),
  run: (p, broken) => simplifierRun(p, broken),
  draw(g, f, v) {
    const st = f.state;
    const fw = v.narrow ? 360 : 500;
    const form = el('formula', simplifierScene, '', rect(10, 10, fw, 40 + st.shown.length * 46, 'box', 8), text(22, 30, t(bi('формула', 'formula')), 'dx-small dx-muted'));
    st.shown.forEach((s, i) => {
      const last = i === st.shown.length - 1;
      const y = 58 + i * 46;
      if (last) form.append(rect(16, y - 20, fw - 12, 34, 'box-proc', 6));
      form.append(text(26, v.narrow && s.length > 44 ? y - 6 : y, s, `dx-mono ${v.narrow ? 'dx-small' : ''} ${last ? '' : 'dx-muted'}`, v.narrow ? 46 : 0));
    });
    g.append(form);
    if (st.miss) g.append(el('laws', simplifierScene, '', rect(10, 60 + st.shown.length * 46, fw, 36, 'box-warn', 6), text(22, 83 + st.shown.length * 46, `${t(LAWS[st.miss].name)}: ${LAWS[st.miss].rule.split(';')[0]}`, 'dx-small dx-mono', v.narrow ? 48 : 0)));
    // the table
    const rows = combos(st.names);
    const [tx, ty] = v.narrow ? [20, 330] : [540, 30];
    const rh = rows.length > 8 ? 18 : 26;
    const tab = el('table', simplifierScene, '', text(tx, ty, `${st.names.join(' ')}   ${t(bi('было сейчас', 'first now'))}`, 'dx-mono dx-small dx-muted'));
    rows.forEach((env, i) => {
      const y = ty + 22 + i * rh;
      const ok = st.first[i] === st.now[i];
      tab.append(rect(tx - 6, y - rh + 6, 290, rh - 2, ok ? 'box-ok' : 'box-err', 3));
      tab.append(text(tx, y, `${st.names.map((n) => (env[n] ? 1 : 0)).join(' ')}     ${st.first[i] ? 1 : 0}     ${st.now[i] ? 1 : 0}`, `dx-mono ${rows.length > 8 ? 'dx-small' : ''}`));
    });
    g.append(tab);
  },
  delta(_prev, next, c) {
    const st = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'chain') return bi('Выбрана другая формула, и упрощение начинается сначала.', 'Another formula is chosen, and the simplification starts again.');
    if (c.kind === 'action' && st.miss) return bi('Выбранный закон к следующему шагу не подходит, поэтому формула не изменилась.', 'This law does not fit the next step; the formula has not changed.');
    if (c.kind === 'action') return bi('Формула стала короче или удобнее, а её столбец остался прежним.', 'The formula has become shorter or handier, and its column has stayed the same.');
    if (c.kind === 'break') return c.on ? bi('Включён неверный «закон»: посмотрите, что станет со столбцами после первого шага.', 'The wrong “law” is on: see what happens to the columns after the first step.') : bi('Закон де Моргана снова применяется верно.', 'De Morgan’s law is applied correctly again.');
    return null;
  },
  doneFor(frames, p) {
    const chain = CHAINS[String(p.chain ?? 'demorgan')] ?? CHAINS.demorgan;
    const st = frames[frames.length - 1].state;
    if (st.shown.length < chain.steps.length) return { ok: false, text: bi('Формулу можно упростить дальше: выберите закон для следующего шага.', 'The formula can be simplified further: choose the law for the next step.') };
    const same = st.now.every((x, i) => x === st.first[i]);
    return same
      ? { ok: true, text: bi('Формула упрощена до конца, а её столбец ни разу не изменился. Выберите другую формулу или включите поломку.', 'The formula is fully simplified, and its column never changed. Choose another formula or turn on the break.') }
      : { ok: false, text: bi('Неверный «закон» дал формулу, которая вычисляет другое: сравните отмеченные строки и выключите поломку.', 'The wrong “law” gave a formula that computes something else: compare the marked rows and turn the break off.') };
  },
};
