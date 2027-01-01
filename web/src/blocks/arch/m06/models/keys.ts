// arch.m06.keys — «Ключи и лампы» (lesson arch.truth-tables). The press
// interlock of the lesson: the press may go down (the lamp «пресс
// разрешён» lights) when both hands are on the buttons L and R and the guard
// is not open, or when the setup key K is turned. As relay contacts: L and R
// are make contacts in series, the guard sensor O is a break contact in the
// same branch, and K is a make contact in a parallel branch. The switch
// «показать как вентили» redraws the same circuit as gates: series contacts
// become AND, the parallel branch OR and the break contact NOT. Every value
// on the drawing comes from the logic engine: the circuit of three gates is
// settled by the event simulator for the current buttons, and the truth
// table at the right is the engine's answer for all 16 rows.

import { bi, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { LogicEngine } from '../formula';
import '../kinds';

export const KEYS_CIRCUIT = circuit('press', chipDef('press', ['l', 'r', 'o', 'k'], ['press'],
  [part('n1', 'not'), part('g1', 'and', { inputs: 3 }), part('g2', 'or')],
  'o n1.a; l g1.a; r g1.b; n1.y g1.c; g1.y g2.a; k g2.b; g2.y press'));

export interface KState {
  l: number; r: number; o: number; k: number;
  /** The engine's values: the NOT of the guard, the series branch (AND), the press (OR). */
  n1: number; g1: number; press: number;
  /** How far the signal has got in this frame: 0 inputs, 1 the series branch, 2 the parallel branch, 3 the lamp. */
  stage: number;
  gates: boolean;
  /** The engine's truth table: press for rows 0–15 (L the top bit). */
  table: number[];
}

const IN = ['l', 'r', 'o', 'k'] as const;

export const KEYS_META = {
  id: 'arch.m06.keys',
  title: bi('Ключи и лампы: блокировка пресса', 'Keys and lamps: the press interlock'),
  summary: bi(
    'Слева батарея, справа лампа «пресс разрешён». В верхней ветке стоят кнопки обеих рук и контакт дверцы, а в нижней ветке стоит ключ наладки. Справа таблица истинности на все 16 сочетаний, и в ней подсвечена строка, которая сейчас на схеме.',
    'The battery is on the left and the lamp “press allowed” on the right. The upper branch holds the buttons of both hands and the guard’s contact, the lower one the setup key. On the right is the truth table: all 16 combinations, with the row now on the drawing highlighted.',
  ),
};

export function keysScene(eng: LogicEngine): Scene<KState> {
  const sim = new eng.EventSim(eng.flatten(KEYS_CIRCUIT));
  const settle = (v: Record<string, number>) => {
    for (const x of IN) sim.set(x, v[x]);
    sim.settle();
    return { n1: sim.get('n1').v & 1, g1: sim.get('g1').v & 1, press: sim.get('press').v & 1 };
  };
  const table = Array.from({ length: 16 }, (_, r) => settle({ l: (r >> 3) & 1, r: (r >> 2) & 1, o: (r >> 1) & 1, k: r & 1 }).press);

  const run = (p: Params): Frame<KState>[] => {
    const v = { l: p.l ? 1 : 0, r: p.r ? 1 : 0, o: p.o ? 1 : 0, k: p.k ? 1 : 0 };
    const out = settle(v);
    const base: KState = { ...v, ...out, stage: 0, gates: p.gates === true, table };
    const g = p.gates === true;
    const series: Bi = out.g1
      ? (g ? bi('Все три входа вентиля И равны единице: обе кнопки нажаты, а НЕ превратил ноль датчика дверцы в единицу. На выходе И единица.', 'All three inputs of the AND gate are 1: both buttons are pressed, and NOT has turned the guard sensor’s 0 into a 1. The AND output is 1.')
        : bi('Контакты L и R замкнуты, а размыкающий контакт дверцы не разомкнут, потому что дверца закрыта. Ток проходит через всю верхнюю ветку.', 'Contacts L and R are closed, and the guard’s break contact has not opened, because the guard is closed. Current passes through the whole upper branch.'))
      : (g ? bi(`Вентиль И получил ${[v.l ? null : 'L = 0', v.r ? null : 'R = 0', out.n1 ? null : '¬O = 0'].filter(Boolean).join(', ')}. Одного нуля на входе И хватает, чтобы на выходе был ноль.`, `The AND gate gets ${[v.l ? null : 'L = 0', v.r ? null : 'R = 0', out.n1 ? null : '¬O = 0'].filter(Boolean).join(', ')}. One 0 at an AND input is enough to make its output 0.`)
        : bi(`Верхняя ветка разорвана, потому что ${[v.l ? null : 'контакт L разомкнут', v.r ? null : 'контакт R разомкнут', v.o ? 'дверца открыта и разомкнула свой контакт' : null].filter(Boolean).join(', ')}. В последовательной цепи хватает одного разрыва.`, `The upper branch is broken: ${[v.l ? null : 'contact L is open', v.r ? null : 'contact R is open', v.o ? 'the guard is open and has opened its contact' : null].filter(Boolean).join(', ')}. One break is enough in a series circuit.`));
    const parallel: Bi = v.k
      ? (g ? bi('Ключ наладки повёрнут, и второй вход вентиля ИЛИ равен единице. ИЛИ выдаёт единицу, если единица хотя бы на одном входе.', 'The setup key is turned, and the second input of the OR gate is 1. OR outputs 1 if at least one input is 1.')
        : bi('Ключ наладки повёрнут и замкнул нижнюю ветку. Ток может пройти к лампе по ней, что бы ни было в верхней.', 'The setup key is turned and has closed the lower branch. Current can reach the lamp through it, whatever happens in the upper one.'))
      : (g ? bi('Ключ наладки не повёрнут, поэтому второй вход ИЛИ равен нулю, и всё решает верхний вентиль.', 'The setup key is not turned, so the second OR input is 0, and the upper gate decides everything.')
        : bi('Ключ наладки не повёрнут, и нижняя ветка разомкнута. Всё решает верхняя ветка.', 'The setup key is not turned, and the lower branch is open. The upper branch decides everything.'));
    const row = v.l * 8 + v.r * 4 + v.o * 2 + v.k;
    const lamp: Bi = out.press
      ? bi(`Лампа «пресс разрешён» горит: press = 1. В таблице справа подсвечена строка ${row + 1} из 16, и в ней тоже единица.`, `The lamp “press allowed” is lit: press = 1. Row ${row + 1} of 16 is highlighted in the table on the right, and it has a 1 as well.`)
      : bi(`Лампа «пресс разрешён» не горит: press = 0. В таблице справа подсвечена строка ${row + 1} из 16, и в ней тоже ноль.`, `The lamp “press allowed” is dark: press = 0. Row ${row + 1} of 16 is highlighted in the table on the right, and it has a 0 as well.`);
    return [
      { id: 'inputs', caption: g ? bi('Это та же схема, нарисованная вентилями. Слева четыре входа: кнопки L и R, датчик дверцы O и ключ K, и у каждого провода написано его значение, 0 или 1.', 'This is the same circuit drawn as gates. On the left are four inputs: buttons L and R, guard sensor O and key K, and each wire shows its value, 0 or 1.') : bi('Слева батарея, справа лампа «пресс разрешён». Между ними две ветки контактов: в верхней кнопки L и R и контакт датчика дверцы O, в нижней ключ наладки K.', 'The battery is on the left and the lamp “press allowed” on the right. Between them are two branches of contacts: the upper one has buttons L and R and the contact of guard sensor O, the lower one has setup key K.'), focus: g ? 'in-o' : 'c-o', state: base },
      { id: 'series', caption: series, focus: g ? 'g-and' : 'branch1', state: { ...base, stage: 1 } },
      { id: 'parallel', caption: parallel, focus: g ? 'g-or' : 'branch2', state: { ...base, stage: 2 } },
      { id: 'lamp', caption: lamp, focus: 'lamp', state: { ...base, stage: 3 } },
    ];
  };

  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    battery: card(bi('Батарея', 'The battery'), bi('Даёт ток всей схеме. Ток доходит до лампы, только если есть хотя бы одна сплошная цепь замкнутых контактов.', 'Powers the whole circuit. Current reaches the lamp only if there is at least one unbroken chain of closed contacts.'), bi('Питание станка.', 'The machine’s supply.')),
    'c-l': card(bi('Кнопка L, левая рука', 'Button L, the left hand'), bi('Это замыкающий контакт, который разомкнут, пока кнопку не нажали. Нажмите на контакт, чтобы нажать или отпустить кнопку.', 'A make contact: it is open until the button is pressed. Tap the contact to press or release the button.'), bi('Оператор пресса.', 'The press operator.')),
    'c-r': card(bi('Кнопка R, правая рука', 'Button R, the right hand'), bi('Такой же замыкающий контакт. Кнопки стоят далеко друг от друга, чтобы обе руки были заняты, когда пресс идёт вниз.', 'The same kind of make contact. The buttons stand far apart, so that both hands are busy while the press goes down.'), bi('Оператор пресса.', 'The press operator.')),
    'c-o': card(bi('Датчик дверцы O', 'Guard sensor O'), bi('Это размыкающий контакт, который замкнут, пока дверца закрыта, и размыкается, когда её открывают. Датчик выдаёт 1, когда дверца открыта, а контакт в этот момент размыкает цепь, поэтому он работает как НЕ.', 'A break contact: it is closed while the guard is shut and opens when the guard is opened. The sensor gives 1 when the guard is open, and the contact then breaks the circuit, so it works as NOT.'), bi('Дверца защитного ограждения.', 'The safety guard door.')),
    'c-k': card(bi('Ключ наладки K', 'Setup key K'), bi('Замыкающий контакт в отдельной ветке. Когда наладчик поворачивает ключ, ток идёт к лампе в обход верхней ветки.', 'A make contact in a branch of its own. When the setter turns the key, current reaches the lamp around the upper branch.'), bi('Наладчик с ключом.', 'The setter with the key.')),
    branch1: card(bi('Верхняя ветка: последовательное соединение', 'The upper branch: a series connection'), bi('Ток проходит, только если замкнуты все контакты подряд. Последовательное соединение и есть И: L·R·¬O.', 'Current passes only if every contact in a row is closed. A series connection is AND: L·R·¬O.'), bi('Переключатель «Показать как вентили» рисует её вентилем И.', 'The switch “Show as gates” draws it as an AND gate.')),
    branch2: card(bi('Нижняя ветка: параллельное соединение', 'The lower branch: a parallel connection'), bi('Две ветки между одними и теми же точками: ток проходит, если замкнута хотя бы одна. Параллельное соединение и есть ИЛИ.', 'Two branches between the same two points: current passes if at least one is closed. A parallel connection is OR.'), bi('Переключатель «Показать как вентили» рисует её вентилем ИЛИ.', 'The switch “Show as gates” draws it as an OR gate.')),
    lamp: card(bi('Лампа «пресс разрешён»', 'The lamp “press allowed”'), bi('Выход схемы press. Горит, когда пресс можно опустить.', 'The output press of the circuit. It lights when the press may go down.'), bi('Блок управления пресса.', 'The press control unit.')),
    table: card(bi('Таблица истинности', 'The truth table'), bi('Все 16 сочетаний четырёх входов и выход press для каждого. Таблицу посчитал движок логических схем, перебрав строки, а подсвеченная строка совпадает с кнопками на схеме.', 'All 16 combinations of the four inputs and the output press for each. The logic engine computed the table by going through the rows, and the highlighted row matches the buttons on the drawing.'), bi('Движок курса.', 'The course engine.')),
    'in-l': card(bi('Вход L', 'Input L'), bi('Левая кнопка: 1, когда нажата. Нажмите, чтобы переключить.', 'The left button: 1 when pressed. Tap to switch it.'), bi('Оператор.', 'The operator.')),
    'in-r': card(bi('Вход R', 'Input R'), bi('Правая кнопка: 1, когда нажата. Нажмите, чтобы переключить.', 'The right button: 1 when pressed. Tap to switch it.'), bi('Оператор.', 'The operator.')),
    'in-o': card(bi('Вход O', 'Input O'), bi('Датчик дверцы: 1, когда дверца открыта. Нажмите, чтобы переключить.', 'The guard sensor: 1 when the guard is open. Tap to switch it.'), bi('Дверца.', 'The guard.')),
    'in-k': card(bi('Вход K', 'Input K'), bi('Ключ наладки: 1, когда повёрнут. Нажмите, чтобы переключить.', 'The setup key: 1 when turned. Tap to switch it.'), bi('Наладчик.', 'The setter.')),
    'g-not': card(bi('Вентиль НЕ', 'The NOT gate'), bi('Выдаёт 1, когда на входе 0, и 0, когда на входе 1. Здесь он делает из «дверца открыта» сигнал «дверца закрыта».', 'Outputs 1 when its input is 0 and 0 when its input is 1. Here it turns “the guard is open” into “the guard is closed”.'), bi('Размыкающий контакт дверцы.', 'The guard’s break contact.')),
    'g-and': card(bi('Вентиль И', 'The AND gate'), bi('Выдаёт 1, только когда на всех входах 1. Это верхняя ветка контактов, соединённых последовательно.', 'Outputs 1 only when all its inputs are 1. It is the upper branch of contacts in series.'), bi('Верхняя ветка.', 'The upper branch.')),
    'g-or': card(bi('Вентиль ИЛИ', 'The OR gate'), bi('Выдаёт 1, когда хотя бы на одном входе 1. Это две ветки, соединённые параллельно.', 'Outputs 1 when at least one input is 1. It is the two branches in parallel.'), bi('Две ветки.', 'The two branches.')),
    wire: card(bi('Провод', 'A wire'), bi('Зелёный провод несёт 1, серый несёт 0. Значение подписано и у входов, и у выхода каждого вентиля.', 'A green wire carries 1, a grey one carries 0. The value is written at the inputs and at the output of every gate.'), bi('Движок логических схем.', 'The logic engine.')),
  };

  return {
    ...KEYS_META,
    knobs: [
      { id: 'l', label: bi('Левая кнопка нажата', 'The left button is pressed'), kind: 'toggle', default: true },
      { id: 'r', label: bi('Правая кнопка нажата', 'The right button is pressed'), kind: 'toggle', default: true },
      { id: 'o', label: bi('Дверца открыта', 'The guard is open'), kind: 'toggle', default: false },
      { id: 'k', label: bi('Ключ наладки повёрнут', 'The setup key is turned'), kind: 'toggle', default: false },
      { id: 'gates', label: bi('Показать как вентили', 'Show as gates'), kind: 'toggle', default: false },
    ],
    asks: [{
      id: 'guard',
      prompt: bi('Обе руки на кнопках, ключ наладки не повёрнут. Что будет с лампой, если открыть дверцу?', 'Both hands are on the buttons, and the setup key is not turned. What will happen to the lamp if the guard is opened?'),
      options: [{ id: 'dark', text: bi('Погаснет', 'It will go dark') }, { id: 'lit', text: bi('Останется гореть', 'It will stay lit') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'o' && p.l === true && p.r === true && p.k !== true && p.o === true,
      resolve: (f) => ((f[f.length - 1] as Frame<KState>).state.press ? 'lit' : 'dark'),
      why: bi('Контакт дверцы стоит в верхней ветке последовательно с кнопками. Открытая дверца разрывает эту ветку, а нижняя разомкнута, потому что ключ не повёрнут, и лампа гаснет.', 'The guard’s contact is in series with the buttons in the upper branch. An open guard breaks that branch, and the lower one is open because the key is not turned, so the lamp goes dark.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-o',
    firstTouchLabel: bi('Откройте дверцу', 'Open the guard'),
    scrollOnPhone: true,
    size: () => ({ w: 660, h: 320 }),
    run,
    tap: (id, p) => {
      const m = /^(?:c|in)-([lrok])$/.exec(id);
      return m ? `knob:${m[1]}=${p[m[1]] === true ? 'false' : 'true'}` : null;
    },
    objects(f) {
      const s = f.state;
      const st = (on: boolean, reached: boolean) => (reached && on ? 'live' : 'wire');
      const w = (key: string, pts: [number, number][], state: string, cardId = 'wire'): Obj[] =>
        pts.slice(1).map((b, i) => ({ key: `${key}-${i}`, kind: 'line', props: { pa: pts[i], pb: b }, state, card: cardId }));
      const out: Obj[] = [];
      const lampOn = s.stage >= 3 && s.press === 1;
      out.push({ key: 'lamp', kind: 'lamp', x: 478, y: 139, w: 22, h: 22, state: lampOn ? 'on' : 'off', card: 'lamp', seq: 3 });
      out.push({ key: 'lamp-t', kind: 'text', x: 454, y: 190, w: 80, label: t(bi(`press = ${s.stage >= 3 ? s.press : '?'}`, `press = ${s.stage >= 3 ? s.press : '?'}`)), props: { size: 'small' }, state: lampOn ? 'ok' : 'muted', card: 'lamp' });
      out.push({ key: 'lamp-n', kind: 'text', x: 430, y: 118, w: 120, label: t(bi('пресс разрешён', 'press allowed')), props: { size: 'small' }, card: 'lamp' });
      const row = s.l * 8 + s.r * 4 + s.o * 2 + s.k;
      out.push({ key: 'table', kind: 'm6-table', x: 548, y: 10, w: 104, h: 300, card: 'table', props: { head: ['L', 'R', 'O', 'K', 'P'], rows: s.table.map((v, r) => [(r >> 3) & 1, (r >> 2) & 1, (r >> 1) & 1, r & 1, v]), cur: s.stage >= 3 ? row : -1 } });
      if (!s.gates) {
        const top = s.stage >= 1;
        const b1 = s.g1 === 1;
        out.push({ key: 'battery', kind: 'arch-battery', x: 14, y: 120, w: 40, h: 60, label: '+', card: 'battery' });
        out.push(...w('feed', [[34, 120], [34, 40], [80, 40]], 'live'));
        out.push(...w('back', [[34, 180], [34, 290], [489, 290], [489, 161]], lampOn ? 'live' : 'wire'));
        // The upper branch: L, R and the guard's break contact in series.
        out.push(...w('b1in', [[80, 40], [80, 110], [96, 110]], 'live', 'branch1'));
        out.push({ key: 'c-l', kind: 'm6-contact', x: 96, y: 78, w: 90, h: 44, state: s.l ? 'on' : 'off', label: 'L', sub: t(s.l ? bi('нажата', 'pressed') : bi('отпущена', 'released')), card: 'c-l', seq: 1 });
        out.push({ key: 'c-r', kind: 'm6-contact', x: 196, y: 78, w: 90, h: 44, state: s.r ? 'on' : 'off', label: 'R', sub: t(s.r ? bi('нажата', 'pressed') : bi('отпущена', 'released')), card: 'c-r', seq: 1 });
        out.push({ key: 'c-o', kind: 'm6-contact', x: 296, y: 78, w: 90, h: 44, state: s.o ? 'off' : 'on', label: 'O', sub: t(s.o ? bi('дверца открыта', 'guard open') : bi('дверца закрыта', 'guard shut')), props: { nc: true }, card: 'c-o', seq: 1 });
        out.push(...w('b1a', [[186, 110], [196, 110]], st(s.l === 1, top), 'branch1'));
        out.push(...w('b1b', [[286, 110], [296, 110]], st(s.l === 1 && s.r === 1, top), 'branch1'));
        out.push(...w('b1out', [[386, 110], [440, 110], [440, 150], [478, 150]], st(b1, top), 'branch1'));
        // The lower branch: the setup key alone.
        const low = s.stage >= 2;
        out.push(...w('b2in', [[80, 110], [80, 210], [196, 210]], 'live', 'branch2'));
        out.push({ key: 'c-k', kind: 'm6-contact', x: 196, y: 178, w: 90, h: 44, state: s.k ? 'on' : 'off', label: 'K', sub: t(s.k ? bi('ключ повёрнут', 'key turned') : bi('ключ не повёрнут', 'key not turned')), card: 'c-k', seq: 2 });
        out.push(...w('b2out', [[286, 210], [440, 210], [440, 150]], st(s.k === 1, low), 'branch2'));
      } else {
        const v = (x: number, reached: boolean) => (reached ? (x ? 'live' : 'wire') : 'wire');
        const ins: [string, number, number][] = [['l', s.l, 50], ['r', s.r, 100], ['o', s.o, 150], ['k', s.k, 230]];
        for (const [name, val, y] of ins) {
          out.push({ key: `in-${name}`, kind: 'text', x: 14, y: y - 8, w: 56, label: `${name.toUpperCase()} = ${val}`, props: { size: 'small' }, state: val ? 'ok' : 'muted', card: `in-${name}` });
        }
        out.push(...w('wl', [[70, 50], [150, 50], [150, 88], [200, 88]], v(s.l, true)));
        out.push(...w('wr', [[70, 100], [200, 100]], v(s.r, true)));
        out.push(...w('wo', [[70, 150], [100, 150]], v(s.o, true)));
        out.push({ key: 'g-not', kind: 'm6-gate', x: 100, y: 130, w: 50, h: 40, state: String(s.n1), label: t(bi('НЕ', 'NOT')), props: { type: 'not' }, card: 'g-not', seq: 1 });
        out.push(...w('wn', [[150, 150], [170, 150], [170, 112], [200, 112]], v(s.n1, true)));
        out.push({ key: 'g-and', kind: 'm6-gate', x: 200, y: 76, w: 64, h: 48, state: s.stage >= 1 ? String(s.g1) : '?', label: t(bi('И', 'AND')), props: { type: 'and' }, card: 'g-and', seq: 1 });
        out.push(...w('wa', [[264, 100], [320, 100], [320, 138], [340, 138]], v(s.g1, s.stage >= 1)));
        out.push(...w('wk', [[70, 230], [320, 230], [320, 162], [340, 162]], v(s.k, s.stage >= 2)));
        out.push({ key: 'g-or', kind: 'm6-gate', x: 340, y: 126, w: 64, h: 48, state: s.stage >= 3 ? String(s.press) : '?', label: t(bi('ИЛИ', 'OR')), props: { type: 'or' }, card: 'g-or', seq: 2 });
        out.push(...w('wp', [[404, 150], [478, 150]], v(s.press, s.stage >= 3)));
      }
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1].state;
      if (c.kind !== 'param') return null;
      if (c.id === 'gates') return s.gates ? bi('Та же схема нарисована вентилями: последовательные контакты стали вентилем И, параллельная ветка вентилем ИЛИ, а размыкающий контакт вентилем НЕ.', 'The same circuit is drawn as gates: the series contacts have become an AND gate, the parallel branch an OR gate, and the break contact a NOT gate.') : bi('Схема снова нарисована контактами.', 'The circuit is drawn as contacts again.');
      return s.press ? bi('Вход переключился, и движок пересчитал схему: лампа горит.', 'An input has switched, and the engine has settled the circuit again: the lamp is lit.') : bi('Вход переключился, и движок пересчитал схему: лампа не горит.', 'An input has switched, and the engine has settled the circuit again: the lamp is dark.');
    },
    jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
    done: bi('Переключите входы так, чтобы пройти несколько строк таблицы, и сверьте лампу с подсвеченной строкой. Потом включите «Показать как вентили» и проверьте, что та же строка даёт тот же ответ.', 'Switch the inputs to go through several rows of the table and compare the lamp with the highlighted row. Then turn on “Show as gates” and check that the same row gives the same answer.'),
  };
}
