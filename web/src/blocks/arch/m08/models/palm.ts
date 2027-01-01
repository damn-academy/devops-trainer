// arch.m08.palm — «Автомат на ладони» (lesson arch.fsm). The traffic light
// of the lab as a finite-state machine, drawn twice: as a state diagram on
// the left and as a circuit on the right (a state register, the logic of
// the next state and the lamps). Every clock period takes two frames: first
// the logic computes the next state from the register and the pedestrian
// button, then the clock edge moves it into the register, and the current
// state lights up in both drawings. The knob chooses when the pedestrian
// presses the button. The values come from the logic engine, which runs the
// traffic light circuit of the lab's demo (a register and a ROM with the
// next state for every state and button) clock by clock.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { circuit } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { Engine8 } from '../engine';
import '../kinds';
import { PALM_META } from '../meta';
import { PH, trafficRomChip } from '../logic-specs';


export const PRESS_AT: Record<string, number[]> = { none: [], early: [1], late: [5], yellow: [1, 4, 5] };
export const PALM_CLOCKS = 13;

export interface PalmStep {
  /** The state word in the register before the edge, the button during the period, the next state word. */
  cur: number;
  btn: number;
  next: number;
  lights: { cg: number; cy: number; cr: number; walk: number };
}

/** Runs the traffic light circuit in the engine: for each clock, the state, the button and the next state. */
export { PALM_META };

export function palmRun(eng: Engine8, press: string): PalmStep[] {
  const sim = new eng.EventSim(eng.flatten(circuit('traffic', trafficRomChip)));
  sim.set('btn', 0); sim.set('clk', 0); sim.settle();
  const at = PRESS_AT[press] ?? [];
  const word = (n: string) => sim.get(n).v & 31;
  const out: PalmStep[] = [];
  for (let k = 0; k < PALM_CLOCKS; k++) {
    const btn = at.includes(k) ? 1 : 0;
    sim.set('btn', btn);
    sim.settle();
    out.push({ cur: word('st.q'), btn, next: word('rom.d'), lights: { cg: sim.get('cg').v & 1, cy: sim.get('cy').v & 1, cr: sim.get('cr').v & 1, walk: sim.get('walk').v & 1 } });
    sim.tick();
  }
  return out;
}

const ph = (w: number) => w & 3;
const tm = (w: number) => (w >> 2) & 3;
const rq = (w: number) => (w >> 4) & 1;
const PHN: Bi[] = [bi('зелёный', 'green'), bi('жёлтый', 'yellow'), bi('пешеходы', 'walk')];
const show = (w: number) => ({ ru: `${PHN[ph(w)].ru}, t = ${tm(w)}, r = ${rq(w)}`, en: `${PHN[ph(w)].en}, t = ${tm(w)}, r = ${rq(w)}` });

export interface PalmState { k: number; phase: 'logic' | 'edge'; steps: PalmStep[] }

function caption(s: PalmStep, k: number, phase: 'logic' | 'edge'): Bi {
  const cur = show(s.cur), next = show(s.next);
  if (phase === 'logic') {
    const btn = s.btn ? bi(' Пешеход нажал кнопку.', ' A pedestrian has pressed the button.') : bi('', '');
    const why = ph(s.cur) === PH.green
      ? (ph(s.next) === PH.yellow ? bi(' Зелёный горел достаточно долго, и запрос есть, поэтому логика выбрала жёлтый.', ' Green has been on long enough and there is a request, so the logic has chosen yellow.') : rq(s.next) ? bi(' Запрос запомнен в бите r, но минимальный зелёный ещё не кончился.', ' The request is remembered in bit r, but the shortest green has not ended yet.') : bi(' Запроса нет, поэтому машинам остаётся зелёный.', ' There is no request, so the cars keep green.'))
      : s.btn ? bi(' Во время жёлтого и перехода кнопку не слушают, и бит r остаётся нулём.', ' During yellow and walk the button is not listened to, and bit r stays 0.') : bi(' Таймер фазы считает такты.', ' The phase timer counts clocks.');
    return { ru: `Такт ${k + 1}. В регистре «${cur.ru}».${btn.ru} Логика перехода посчитала, что следующим будет состояние «${next.ru}».${why.ru}`, en: `Clock ${k + 1}. The register holds “${cur.en}”.${btn.en} The next-state logic has computed the next state: “${next.en}”.${why.en}` };
  }
  return fmt(bi('Фронт такта: регистр записал «{n}», и обе картинки показывают новое состояние.', 'The clock edge: the register has stored “{n}”, and both drawings show the new state.'), { n: t(next) });
}

export function palmScene(eng: Engine8): Scene<PalmState> {
  const run = (p: Params): Frame<PalmState>[] => {
    const steps = palmRun(eng, String(p.press ?? 'early'));
    return steps.flatMap((s, k) => (['logic', 'edge'] as const).map((phase) => ({
      id: `c${k}-${phase}`,
      caption: caption(s, k, phase),
      focus: phase === 'logic' ? 'logic' : 'reg',
      state: { k, phase, steps },
    })));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    'n-g': card(bi('Состояние «зелёный»', 'The state “green”'), bi('Машинам горит зелёный. Автомат остаётся здесь хотя бы три такта и уходит в жёлтый только после нажатия кнопки.', 'The cars have green. The machine stays here for at least three clocks and moves to yellow only after the button is pressed.'), bi('Условие светофора.', 'The traffic light’s rule.')),
    'n-y': card(bi('Состояние «жёлтый»', 'The state “yellow”'), bi('Машинам горит жёлтый два такта, потом автомат переходит в состояние «пешеходы».', 'The cars have yellow for two clocks, then the machine moves to the state “walk”.'), bi('Условие светофора.', 'The traffic light’s rule.')),
    'n-w': card(bi('Состояние «пешеходы»', 'The state “walk”'), bi('Машинам красный, пешеходам зелёный человечек четыре такта, потом снова зелёный машинам.', 'The cars have red and pedestrians the walk signal for four clocks, then green for the cars again.'), bi('Условие светофора.', 'The traffic light’s rule.')),
    arrows: card(bi('Переходы', 'Transitions'), bi('Стрелка показывает, куда автомат перейдёт на фронте такта и при каком условии. Подсвечена стрелка перехода, который выбран на этом такте.', 'An arrow shows where the machine goes on the clock edge and under which condition. The arrow of the transition chosen in this clock is lit.'), bi('Диаграмма состояний.', 'The state diagram.')),
    reg: card(bi('Регистр состояния', 'The state register'), bi('Пять триггеров D: два бита фазы, два бита таймера t и бит запроса r. Они меняются только на фронте такта.', 'Five D flip-flops: two phase bits, two timer bits t and the request bit r. They change only on the clock edge.'), bi('Триггеры из урока о такте.', 'Flip-flops from the lesson on the clock.')),
    logic: card(bi('Логика перехода', 'The next-state logic'), bi('Это комбинационная схема, которая по текущему состоянию и кнопке считает следующее состояние. В схеме модели это таблица в ПЗУ на 64 слова, в лабораторной вы соберёте её из вентилей.', 'A combinational circuit: from the current state and the button it computes the next state. In the model’s circuit it is a table in a ROM of 64 words; in the lab you build it from gates.'), bi('Схема демонстрации лабораторной.', 'The circuit of the lab’s demo.')),
    lamps: card(bi('Лампы', 'The lamps'), bi('Выходы автомата зависят только от состояния, поэтому это автомат Мура. Лампы меняются сразу после фронта, а не при нажатии кнопки.', 'The machine’s outputs depend only on the state: this is a Moore machine. The lamps change right after the edge, not when the button is pressed.'), bi('Выходы cg, cy, cr и walk.', 'Outputs cg, cy, cr and walk.')),
    btn: card(bi('Кнопка пешехода', 'The pedestrian button'), bi('Вход автомата. Когда её нажимают, выбирает ручка «Когда нажимают кнопку».', 'An input of the machine. The knob “When the button is pressed” chooses when.'), bi('Ручка модели.', 'The model’s knob.')),
  };
  return {
    ...PALM_META,
    knobs: [{ id: 'press', label: bi('Когда нажимают кнопку', 'When the button is pressed'), kind: 'choice', default: 'early', options: [
      { id: 'none', label: bi('никогда', 'never') },
      { id: 'early', label: bi('на втором такте зелёного', 'on the second clock of green') },
      { id: 'late', label: bi('на шестом такте', 'on the sixth clock') },
      { id: 'yellow', label: bi('в зелёный, в жёлтый и при переходе', 'in green, in yellow and during walk') },
    ] }],
    asks: [{
      id: 'late',
      prompt: bi('Кнопку нажмут на шестом такте, когда зелёный горит уже давно. Когда машинам загорится жёлтый?', 'The button will be pressed on the sixth clock, when green has been on for a long time. When will the cars get yellow?'),
      options: [{ id: 'next', text: bi('После следующего фронта', 'After the next edge') }, { id: 'three', text: bi('Через три такта', 'In three clocks') }],
      trigger: (c) => c.kind === 'param' && c.id === 'press' && c.value === 'late',
      resolve: (f) => { const st = (f[0] as Frame<PalmState>).state.steps; return ph(st[5].next) === PH.yellow ? 'next' : 'three'; },
      why: bi('Минимальный зелёный уже прошёл, таймер стоит на 2, поэтому логика перехода видит кнопку и сразу выбирает жёлтый. Ждать приходится, только если кнопку нажали в начале зелёного.', 'The shortest green has already passed and the timer stands at 2, so the next-state logic sees the button and chooses yellow at once. One has to wait only if the button was pressed at the start of green.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-press',
    firstTouchLabel: bi('Нажмите кнопку позже', 'Press the button later'),
    scrollOnPhone: true,
    size: () => ({ w: 660, h: 400 }),
    run,
    objects(f) {
      const { k, phase, steps } = f.state;
      const s = steps[k];
      const shown = phase === 'edge' ? s.next : s.cur;
      const taken = ph(s.cur) !== ph(s.next) ? `${ph(s.cur)}-${ph(s.next)}` : `${ph(s.cur)}-${ph(s.cur)}`;
      const lit = phase === 'logic' ? taken : '';
      const out: Obj[] = [];
      const node = (key: string, x: number, y: number, p: number, label: Bi, sub: string) => out.push({ key, kind: 'm8-node', x, y, w: 110, h: 56, state: ph(shown) === p ? 'on' : 'off', label: t(label), sub, card: key });
      node('n-g', 20, 40, PH.green, bi('зелёный', 'green'), 'cg = 1');
      node('n-y', 200, 40, PH.yellow, bi('жёлтый', 'yellow'), 'cy = 1');
      node('n-w', 110, 200, PH.walk, bi('пешеходы', 'walk'), 'cr, walk = 1');
      const arrow = (key: string, pa: [number, number], pb: [number, number], id: string, label: Bi, lx: number, ly: number) => {
        out.push({ key, kind: 'line', props: { pa, pb, head: true }, state: lit === id ? 'live' : 'wire', card: 'arrows' });
        out.push({ key: `${key}-t`, kind: 'text', x: lx, y: ly, w: 150, label: t(label), props: { size: 'tiny' }, state: lit === id ? 'ok' : 'muted', card: 'arrows' });
      };
      arrow('a-gy', [130, 60], [200, 60], '0-1', bi('t = 2 и кнопка', 't = 2 and button'), 118, 24);
      arrow('a-yw', [245, 96], [195, 200], '1-2', bi('после 2 тактов', 'after 2 clocks'), 226, 150);
      arrow('a-wg', [130, 200], [70, 96], '2-0', bi('после 4 тактов', 'after 4 clocks'), 0, 150);
      arrow('a-gg', [40, 40], [60, 20], '0-0', bi('ждём', 'wait'), 20, 6);
      // The circuit.
      out.push({ key: 'btn', kind: 'lamp', x: 350, y: 300, w: 22, h: 22, state: s.btn && phase === 'logic' ? 'on' : 'off', label: t(bi('кнопка', 'button')), card: 'btn' });
      out.push({ key: 'logic', kind: 'chip', x: 380, y: 200, w: 150, h: 60, state: phase === 'logic' ? 'warn' : undefined, label: `${t(bi('логика перехода', 'next-state logic'))}\n→ ${t(show(s.next)).split(',')[0]}`, props: { fam: 'cp' }, card: 'logic' });
      out.push({ key: 'reg', kind: 'chip', x: 380, y: 60, w: 150, h: 60, label: `${t(bi('регистр', 'register'))}\n${t(show(shown))}`, props: { fam: 'store' }, card: 'reg' });
      out.push({ key: 'w-rl', kind: 'line', props: { pa: [455, 120], pb: [455, 200], head: true }, state: phase === 'logic' ? 'live' : 'wire', card: 'logic' });
      out.push({ key: 'w-lr', kind: 'line', props: { pa: [530, 230], pb: [560, 230] }, state: 'wire', card: 'logic' });
      out.push({ key: 'w-lr2', kind: 'line', props: { pa: [560, 230], pb: [560, 90] }, state: 'wire', card: 'logic' });
      out.push({ key: 'w-lr3', kind: 'line', props: { pa: [560, 90], pb: [530, 90], head: true }, state: phase === 'edge' ? 'live' : 'wire', card: 'reg' });
      out.push({ key: 'w-btn', kind: 'line', props: { pa: [372, 311], pb: [420, 260], head: true }, state: s.btn && phase === 'logic' ? 'live' : 'wire', card: 'btn' });
      out.push({ key: 'edge-t', kind: 'text', x: 380, y: 30, w: 200, label: phase === 'edge' ? t(bi('↑ фронт такта', '↑ clock edge')) : t(bi('такт ' + (k + 1), 'clock ' + (k + 1))), props: { size: 'small' }, state: phase === 'edge' ? 'ok' : 'muted', card: 'reg' });
      const lights = phase === 'edge' ? { g: ph(s.next) === PH.green, y: ph(s.next) === PH.yellow, w: ph(s.next) === PH.walk } : { g: !!s.lights.cg, y: !!s.lights.cy, w: !!s.lights.walk };
      out.push({ key: 'lamps', kind: 'm8-light', x: 580, y: 120, w: 70, h: 190, props: { lit: lights.g ? 'g' : lights.y ? 'y' : 'r', walk: lights.w }, card: 'lamps' });
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const st = next[0].state.steps;
      const y = st.findIndex((s) => ph(s.next) === PH.yellow);
      return y < 0 ? bi('Движок прогнал светофор: без нажатия кнопки машинам всё время горит зелёный.', 'The engine has run the traffic light: without a press the cars keep green the whole time.') : fmt(bi('Движок прогнал светофор: жёлтый загорается после фронта такта {n}.', 'The engine has run the traffic light: yellow comes on after the edge of clock {n}.'), { n: y + 1 });
    },
    jump: () => 0,
    done: bi('Сравните, когда загорается жёлтый при раннем и при позднем нажатии, а потом выберите нажатие в жёлтый: второе нажатие автомат не запоминает.', 'Compare when yellow comes on with an early and with a late press, then choose the press during yellow: the machine does not remember the second press.'),
  };
}
