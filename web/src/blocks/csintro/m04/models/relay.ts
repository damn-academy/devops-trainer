// csintro.relay — «Реле» (lesson 4.3). A relay is a switch that current
// flips instead of a hand: current in the coil makes it a magnet, the
// magnet pulls the iron armature, and the armature closes a contact in
// another circuit, the lamp circuit. The learner sends current into the
// coils with the control buttons A and B and watches, step by step, the
// coil, the armature and the lamp. Two relays whose contacts stand one
// after the other give AND; on two parallel paths they give OR. This is the
// switch circuit of lesson 4.1 again, but now one circuit controls another,
// so the output of one relay can drive the coil of the next.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m04.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export type Arr = 'one' | 'series' | 'parallel';

export interface RL {
  arr: Arr;
  a: number;
  b: number;
  /** How far the step has got: current in the coils, armatures moved, lamp. */
  phase: 'coil' | 'arm' | 'lamp';
  lit: boolean;
}

export function relayLit(arr: Arr, a: number, b: number): boolean {
  if (arr === 'one') return a === 1;
  if (arr === 'series') return a === 1 && b === 1;
  return a === 1 || b === 1;
}

const ARR_NAME: Record<Arr, Bi> = {
  one: bi('одно реле', 'one relay'),
  series: bi('контакты двух реле один за другим', 'the contacts of two relays one after the other'),
  parallel: bi('контакты двух реле на параллельных путях', 'the contacts of two relays on parallel paths'),
};

export function relayRun(p: Params): Frame<RL>[] {
  const arr = (p.arr as Arr) ?? 'one';
  const a = Number(p.a ?? 0), b = arr === 'one' ? 0 : Number(p.b ?? 0);
  const lit = relayLit(arr, a, b);
  const k = `${arr}-${a}${b}`;
  const on = (v: number) => (v ? bi('идёт', 'flows') : bi('не идёт', 'does not flow'));
  const coilCap = arr === 'one'
    ? fmt(bi('Ток в катушку {v}. Катушка — это провод, намотанный на железный сердечник: пока по ней идёт ток, она становится магнитом.', 'Current into the coil {v}. The coil is wire wound round an iron core: while current flows through it, it becomes a magnet.'), { v: t(on(a)) })
    : fmt(bi('Ток в катушку A {a}, а ток в катушку B {b}. У каждого реле своя управляющая цепь со своей кнопкой.', 'Current into coil A {a}, into coil B {b}. Each relay has its own control circuit with its own button.'), { a: t(on(a)), b: t(on(b)) });
  const armCap = arr === 'one'
    ? (a ? bi('Намагниченная катушка притянула железный якорь, и его конец прижался к контакту: цепь лампы замкнулась в этом месте.', 'The magnetised coil has pulled the iron armature, and its end is pressed against the contact: the lamp circuit is closed at this point.') : bi('Тока в катушке нет, пружина держит якорь поднятым, и контакт в цепи лампы разомкнут.', 'There is no current in the coil, the spring holds the armature up, and the contact in the lamp circuit is open.'))
    : fmt(bi('Якорь реле A {a}, а якорь реле B {b}. Каждый якорь работает как выключатель в цепи лампы, только щёлкает его не рука, а ток.', 'The armature of relay A is {a}, and that of relay B is {b}. Each armature acts as a switch in the lamp circuit, only it is flipped by current, not by a hand.'), { a: t(a ? bi('притянут, и его контакт замкнут', 'pulled in, its contact closed') : bi('отпущен, и его контакт разомкнут', 'released, its contact open')), b: t(b ? bi('притянут, и его контакт замкнут', 'pulled in, its contact closed') : bi('отпущен, и его контакт разомкнут', 'released, its contact open')) });
  const lampCap: Record<Arr, Bi> = {
    one: lit ? bi('Цепь лампы замкнута, и лампа горит. Слабый ток в катушке включил другую цепь: реле передаёт сигнал из одной цепи в другую.', 'The lamp circuit is closed, and the lamp is lit. A weak current in the coil has switched on another circuit: the relay passes a signal from one circuit to another.') : bi('Цепь лампы разомкнута, и лампа не горит.', 'The lamp circuit is open, and the lamp is dark.'),
    series: lit ? bi('Оба контакта замкнуты, ток проходит через них по очереди, и лампа горит: лампа = A И B.', 'Both contacts are closed, current passes through them in turn, and the lamp is lit: lamp = A AND B.') : bi('Хотя бы один из двух контактов на пути разомкнут, и лампа не горит: лампа = A И B.', 'At least one of the two contacts on the path is open, and the lamp is dark: lamp = A AND B.'),
    parallel: lit ? bi('Хотя бы на одном из двух путей контакт замкнут, и лампа горит: лампа = A ИЛИ B.', 'The contact on at least one of the two paths is closed, and the lamp is lit: lamp = A OR B.') : bi('На обоих путях контакты разомкнуты, и лампа не горит: лампа = A ИЛИ B.', 'The contacts on both paths are open, and the lamp is dark: lamp = A OR B.'),
  };
  return [
    { id: `coil-${k}`, caption: coilCap, focus: 'coilA', state: { arr, a, b, phase: 'coil', lit } },
    { id: `arm-${k}`, caption: armCap, focus: 'armA', state: { arr, a, b, phase: 'arm', lit } },
    { id: `lamp-${k}`, caption: lampCap[arr], focus: 'lamp', state: { arr, a, b, phase: 'lamp', lit } },
  ];
}

const LIT_OPTS = [
  { id: 'on', text: bi('Лампа загорится', 'The lamp lights up') },
  { id: 'off', text: bi('Лампа не загорится', 'The lamp stays dark') },
];

export const relayScene: Scene<RL> = {
  id: 'csintro.relay',
  title: bi('Реле', 'The relay'),
  summary: bi(
    'Реле — это выключатель, которым щёлкает ток. Ток в катушке делает её магнитом, магнит притягивает железный якорь, а якорь замыкает контакт в другой цепи, где горит лампа. Из двух реле собираются операции И и ИЛИ.',
    'A relay is a switch flipped by current. Current in the coil makes it a magnet, the magnet pulls an iron armature, and the armature closes a contact in another circuit, where it lights a lamp. Two relays make AND and OR.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('ток в катушке или в цепи лампы', 'current in a coil or in the lamp circuit') },
  ],
  knobs: [
    { id: 'arr', label: bi('Сколько реле и как стоят их контакты', 'How many relays and how their contacts stand'), kind: 'choice', default: 'one', options: [
      { id: 'one', label: bi('одно реле', 'one relay') },
      { id: 'series', label: bi('два реле один за другим', 'two relays one after the other') },
      { id: 'parallel', label: bi('два реле на параллельных путях', 'two relays on parallel paths') },
    ] },
    { id: 'a', label: bi('A', 'A'), kind: 'range', default: 0, hidden: true },
    { id: 'b', label: bi('B', 'B'), kind: 'range', default: 0, hidden: true },
  ],
  // A tap on a drawn coil or button works it, like the buttons under the drawing (button B exists only with two relays).
  tap: (id) => ({ coilA: 'act:a', controlA: 'act:a', coilB: 'act:b', controlB: 'act:b' } as Record<string, string>)[id] ?? null,
  actions: [
    { id: 'a', label: bi('Кнопка A: подать или снять ток в катушке A', 'Button A: send or stop current in coil A'), apply: (p) => ({ ...p, a: 1 - Number(p.a ?? 0) }) },
    { id: 'b', label: bi('Кнопка B: подать или снять ток в катушке B', 'Button B: send or stop current in coil B'), when: (p) => p.arr !== 'one', apply: (p) => ({ ...p, b: 1 - Number(p.b ?? 0) }) },
  ],
  // A click shows its result at once: the last frame (the lamp); ◀ walks back through the armature and the coil.
  jump: (c, frames) => (c.kind === 'action' || c.kind === 'param' ? frames.length - 1 : undefined),
  asks: [
    {
      id: 'series-a',
      prompt: bi('Контакты двух реле стоят один за другим. Вы подаёте ток только в катушку A. Что будет с лампой?', 'The contacts of two relays stand one after the other. You send current only into coil A. What happens to the lamp?'),
      options: LIT_OPTS,
      trigger: (c, p) => c.kind === 'action' && c.id === 'a' && p.arr === 'series' && Number(p.a) === 1 && Number(p.b ?? 0) === 0,
      resolve: (f) => (f[f.length - 1].state.lit ? 'on' : 'off'),
      why: bi('Якорь A замкнул свой контакт, но контакт B на том же пути остался разомкнутым. Так из реле собирается операция И: лампа горит, только когда замкнуты оба контакта.', 'Armature A has closed its contact, but contact B on the same path is still open. This is how AND is built from relays: the lamp is lit only when both contacts are closed.'),
    },
  ],
  cards: {
    coilA: { title: bi('Катушка', 'The coil'), what: bi('Катушка — это провод, намотанный на железный сердечник. Ток в проводе делает сердечник магнитом, а без тока сердечник перестаёт быть магнитом.', 'The coil is wire wound round an iron core. Current in the wire makes the core a magnet; without current the core stops being one.'), who: bi('Ток в катушку подаёт управляющая цепь с кнопкой внизу схемы.', 'The control circuit with the button at the bottom of the diagram.'), whoLabel: bi('Откуда ток', 'Where the current comes from') },
    armA: { title: bi('Якорь и контакт', 'The armature and the contact'), what: bi('Якорь — это железная пластина на шарнире. Магнит катушки притягивает якорь, его конец касается контакта и замыкает цепь лампы, а когда ток пропадает, пружина возвращает якорь назад.', 'The armature is an iron plate on a hinge. The coil’s magnet pulls it, and its end touches the contact, closing the lamp circuit; a spring brings it back when the current stops.'), who: bi('Якорь двигает катушка того же реле.', 'It is moved by the coil of its own relay.'), whoLabel: bi('Что её двигает', 'What moves it') },
    lamp: { title: bi('Лампа и её цепь', 'The lamp and its circuit'), what: bi('Цепь лампы отдельная, и у неё своя батарея. Эту цепь замыкают и размыкают только контакты реле, человек к ней не прикасается.', 'The lamp circuit is separate and has its own battery. Only the relay contacts close and open it; no hand touches it.'), who: bi('Лампа горит, когда путь через контакты замкнут.', 'The lamp is lit when the path through the contacts is closed.'), whoLabel: bi('Когда горит', 'When it is lit') },
    controlA: { title: bi('Кнопки управления', 'The control buttons'), what: bi('Каждая кнопка подаёт ток в катушку своего реле. В настоящих машинах вместо кнопки здесь стоит контакт другого реле, и сигнал бежит от реле к реле.', 'Each sends current into the coil of its relay. In real machines a contact of another relay stands here instead of a button, and the signal runs from relay to relay.'), who: bi('Ток в катушки подают кнопки над схемой, подписанные «Кнопка A» и «Кнопка B».', 'Current goes into the coils from the buttons above the diagram labelled “Button A” and “Button B”.'), whoLabel: bi('Чем нажать', 'How to press') },
  },
  size: (n) => (n ? { w: 380, h: 600 } : { w: 860, h: 380 }),
  run: (p) => relayRun(p),
  draw(g, f, v) {
    const st = f.state;
    const two = st.arr !== 'one';
    const lx = v.narrow ? 340 : 700;
    const coilOn = (x: number) => (x === 1);
    const armDown = (x: number) => x === 1 && st.phase !== 'coil';
    const lampOn = st.lit && st.phase === 'lamp';
    const relay = (id: string, x: number, cy: number, val: number, name: string) => {
      // the lamp wire comes to the hinge at (x, cy) and leaves from the fixed contact at (x + 80, cy + 26)
      const down = armDown(val);
      const end: [number, number] = down ? [x + 80, cy + 20] : [x + 78, cy - 4];
      const coilY = cy + 50;
      const turns = Array.from({ length: 5 }, (_, i) => `M${x + 22 + i * 9},${coilY} q4,-10 8,0 q4,10 8,0`).join(' ');
      g.append(el(`arm${name === 'A' ? 'A' : 'B'}`, relayScene, '', line([x, cy], end, 'cs-metal'), path(`M${x + 80},${cy + 22} l0,12`, 'cs-metal'), text(x + 40, cy - 14, `${t(bi('якорь', 'armature'))} ${name}`, 'dx-small dx-muted', 0, 'middle')));
      g.append(el(id, relayScene, '', rect(x + 18, coilY - 14, 60, 28, coilOn(val) ? 'box-ok' : 'box', 6), path(turns, coilOn(val) ? 'cs-coil cs-coil-on' : 'cs-coil'), text(x + 48, coilY + 30, `${t(bi('катушка', 'coil'))} ${name}`, 'dx-small dx-muted', 0, 'middle')));
      // the control circuit
      g.append(el(`control${name === 'A' ? 'A' : 'B'}`, relayScene, '', line([x + 48, coilY + 34], [x + 48, coilY + 60], coilOn(val) ? 'cs-flow' : 'wire-thin'), rect(x + 14, coilY + 60, 68, 30, coilOn(val) ? 'box-ok' : 'box', 6), text(x + 48, coilY + 80, `${name} = ${val}`, 'dx-mono dx-small', 0, 'middle')));
    };
    const y1 = 70, y2 = two && st.arr === 'parallel' ? 70 + (v.narrow ? 150 : 0) : 70;
    if (st.arr === 'one') {
      const x = v.narrow ? 120 : 300;
      g.append(line([40, y1], [x, y1], 'wire'), line([x + 80, y1 + 34], [x + 80, y1 + 40], 'wire'), path(`M${x + 80},${y1 + 34} L${lx},${y1 + 34} L${lx},${y1 + 100}`, 'wire'));
      relay('coilA', x, y1, st.a, 'A');
      if (lampOn) g.append(path(`M40,${y1} L${x},${y1} M${x + 80},${y1 + 34} L${lx},${y1 + 34} L${lx},${y1 + 100}`, 'cs-flow'));
    } else if (st.arr === 'series') {
      const xa = v.narrow ? 40 : 200, xb = v.narrow ? 200 : 450;
      g.append(line([20, y1], [xa, y1], 'wire'), path(`M${xa + 80},${y1 + 34} L${xb - 20},${y1 + 34} L${xb - 20},${y1} L${xb},${y1}`, 'wire'), path(`M${xb + 80},${y1 + 34} L${lx},${y1 + 34} L${lx},${y1 + 100}`, 'wire'));
      relay('coilA', xa, y1, st.a, 'A');
      relay('coilB', xb, y1, st.b, 'B');
      if (lampOn) g.append(path(`M20,${y1} L${xa},${y1} M${xa + 80},${y1 + 34} L${xb - 20},${y1 + 34} L${xb - 20},${y1} L${xb},${y1} M${xb + 80},${y1 + 34} L${lx},${y1 + 34} L${lx},${y1 + 100}`, 'cs-flow'));
    } else {
      const xa = v.narrow ? 120 : 200, xb = v.narrow ? 120 : 450;
      const joinX = v.narrow ? lx - 40 : lx - 60;
      g.append(line([20, y1], [xa, y1], 'wire'), path(`M${xa + 80},${y1 + 34} L${joinX},${y1 + 34}`, 'wire'));
      if (v.narrow) g.append(path(`M20,${y1} L20,${y2} L${xb},${y2} M${xb + 80},${y2 + 34} L${joinX},${y2 + 34} L${joinX},${y1 + 34}`, 'wire'));
      else g.append(path(`M${xa - 40},${y1} L${xa - 40},${y1 - 40} L${xb},${y1 - 40} L${xb},${y1} M${xb + 80},${y1 + 34} L${joinX},${y1 + 34}`, 'wire'));
      g.append(path(`M${joinX},${y1 + 34} L${lx},${y1 + 34} L${lx},${y1 + 100}`, 'wire'));
      relay('coilA', xa, y1, st.a, 'A');
      relay('coilB', xb, v.narrow ? y2 : y1, st.b, 'B');
      if (lampOn) g.append(path(`M${joinX},${y1 + 34} L${lx},${y1 + 34} L${lx},${y1 + 100}`, 'cs-flow'));
    }
    // the lamp
    const ly = y1 + 125;
    g.append(el('lamp', relayScene, '', ...(lampOn ? [path(`M${lx - 32},${ly} a32,32 0 1,0 64,0 a32,32 0 1,0 -64,0`, 'cs-glow')] : []), path(`M${lx - 20},${ly} a20,20 0 1,0 40,0 a20,20 0 1,0 -40,0`, lampOn ? 'cs-lamp-on' : 'cs-lamp'), text(lx, ly + 4, st.phase === 'lamp' ? (st.lit ? '1' : '0') : '…', 'dx-mono', 0, 'middle'), text(lx, ly + 40, t(bi('лампа', 'lamp')), 'dx-small dx-muted', 0, 'middle')));
  },
  delta(_prev, next, c) {
    const st = next[next.length - 1].state;
    if (c.kind === 'param') return fmt(bi('Собрана новая цепь: {name}. Пройдите её по шагам от катушки до лампы.', 'A new circuit is built: {name}. Step through it from the coil to the lamp.'), { name: t(ARR_NAME[st.arr]) });
    if (c.kind === 'action') return bi('Ток в катушке изменился. Шаги показывают, как это изменение дойдёт до лампы.', 'The current in a coil has changed. The steps show how the change reaches the lamp.');
    return null;
  },
  done: bi('Соберите два реле на параллельных путях и подайте ток в одну катушку. Сравните результат с тем, что было, когда контакты стояли один за другим.', 'Put two relays on parallel paths and send current into one coil. Compare the result with what happened when the contacts stood one after the other.'),
};

relayScene.cards.controlB = relayScene.cards.controlA;
relayScene.cards.coilB = { ...relayScene.cards.coilA, title: bi('Катушка B', 'Coil B') };
relayScene.cards.armB = { ...relayScene.cards.armA, title: bi('Якорь и контакт реле B', 'The armature and contact of relay B') };
