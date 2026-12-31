// origami.x.eng-robot — a robot that folds itself. Felton, Tolley, Demaine,
// Rus and Wood, "A method for building self-folding machines", Science 345
// (2014) 644–646, and its supplement: a flat composite of five layers
// (prestretched polystyrene, paper, a copper–polyimide circuit, paper,
// prestretched polystyrene) folds itself into a walking robot. The circuit
// heats the hinges; at about 100 °C the polystyrene contracts and pulls the
// panels together across a gap cut in the paper. The gap width sets the fold
// angle by θ = 2·arctan(w / 2t), where t is the thickness of the paper layer,
// up to about 120°, and a gap in the polystyrene on the convex side keeps the
// two polystyrene layers from working against each other. The robot folded
// itself in about four minutes in five steps (legs and linkages from 0 to
// 75 s, motors at 85 s, body and locking tabs to 182 s, standing up at 212 s,
// the middle legs to 260 s) and walked at 5.4 cm/s.
//
// The drawing: on the left, a cross-section of one hinge (layers drawn
// thicker than to scale) that folds as it heats; on the right, a side view of
// a simplified body with walls and legs that fold on Felton's clock. Knob:
// the gap width in paper thicknesses. Break: no gap in the polystyrene on the
// convex side, so both layers contract and the hinge stays flat.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { flat, poly, type P2, engRegister } from './eng-kit';

/** Fold angle in degrees for a gap of w paper thicknesses: θ = 2·arctan(w/2), capped at 120°. */
export function hingeAngle(wOverT: number): number {
  return Math.min(120, (2 * Math.atan(wOverT / 2) * 180) / Math.PI);
}

export interface RState { step: string; sec: number; heat: boolean; legs: number; walls: number; stand: boolean; walk: number; jammed: boolean }

export function runRobot(p: Params, broken: Set<string>): Frame<RState>[] {
  const w = Number(p.gap);
  const th = broken.has('nogap') ? 0 : hingeAngle(w);
  const deg = Math.round(th);
  const st = (step: string, sec: number, heat: boolean, legs: number, walls: number, stand = false, walk = 0): RState => ({ step, sec, heat, legs, walls, stand, walk, jammed: broken.has('nogap') });
  const fr: Frame<RState>[] = [
    { id: 'flat', focus: 'laminate', state: st('flat', 0, false, 0, 0), caption: bi('Робот начинается с плоского листа из пяти слоёв: полистирол, бумага, гибкая плата из меди на полиимиде, снова бумага и полистирол. Полистирол растянут при изготовлении и при нагреве стремится сжаться, а в бумаге над будущими сгибами прорезаны зазоры.', 'The robot starts as a flat sheet of five layers: polystyrene, paper, a flexible circuit of copper on polyimide, paper again and polystyrene. The polystyrene was stretched when it was made and tries to shrink when heated, and the paper has gaps cut over the future folds.') },
    { id: 'heat', focus: 'hinge', state: st('heat', 10, true, 0, 0), caption: bi('Через 10 секунд после включения питания дорожки платы нагревают шарниры первого шага. Около 100 °C полистирол начинает сжиматься и тянет панели друг к другу через зазор в бумаге.', 'Ten seconds after the power is switched on, the circuit traces heat the hinges of the first step. At about 100 °C the polystyrene begins to shrink and pulls the panels towards each other across the gap in the paper.') },
  ];
  if (broken.has('nogap')) {
    fr.push({ id: 'jam', focus: 'hinge', state: st('jam', 75, true, 0, 0), caption: bi('Полистирол сжимается с обеих сторон шарнира, и два слоя тянут панели в противоположные стороны. Силы уравновешиваются, и шарнир остаётся плоским, сколько его ни грей.', 'The polystyrene shrinks on both sides of the hinge, and the two layers pull the panels in opposite directions. The forces balance, and the hinge stays flat however long it is heated.'),
      stop: { tool: 'hinge angle: 0° after 75 s', note: bi('Фелтон и соавторы прорезают полистирол на выпуклой стороне каждого шарнира, чтобы сжимался только слой на вогнутой стороне.', 'Felton and colleagues cut the polystyrene on the convex side of every hinge, so that only the layer on the concave side shrinks.') } });
    return fr;
  }
  fr.push({ id: 'legs', focus: 'hinge', state: st('legs', 75, false, 1, 0), caption: bi(`За 75 секунд сложились ноги и рычаги передачи. Панели сошлись, когда края бумаги по сторонам зазора упёрлись друг в друга, и угол сгиба вышел ${deg}°. Этот угол задаёт ширина зазора: θ = 2·arctg(w / 2t).`, `In 75 seconds the legs and the linkages have folded. The panels stopped when the paper edges on either side of the gap met, and the fold angle came out at ${deg}°. The gap width sets this angle: θ = 2·arctan(w / 2t).`) });
  fr.push({ id: 'motors', focus: 'robot', state: st('motors', 85, false, 1, 0), caption: bi('На 85-й секунде моторы поворачиваются на 180° и ставят передачу ног в рабочее положение. Шарниры в это время остывают, чтобы полистирол затвердел и держал угол.', 'At 85 seconds the motors turn by 180° and set the leg linkages into working position. Meanwhile the hinges cool, so the polystyrene hardens and holds the angle.') });
  fr.push({ id: 'body', focus: 'robot', state: st('body', 182, true, 1, 1), caption: bi(`С 85-й по 182-ю секунду складывается корпус, и защёлки фиксируют его стенки. Стенки встают под углом ${deg}° к основанию${Math.abs(deg - 90) <= 8 ? ', и корпус получается прямым.' : ', и корпус выходит перекошенным, потому что зазор рассчитан не на тот угол.'}`, `From 85 to 182 seconds the body folds, and locking tabs fix its walls. The walls stand at ${deg}° to the base${Math.abs(deg - 90) <= 8 ? ', and the body comes out square.' : ', and the body comes out skewed, because the gap was cut for the wrong angle.'}`) });
  fr.push({ id: 'stand', focus: 'robot', state: st('stand', 212, false, 1, 1, true), caption: bi('На 212-й секунде моторы приподнимают корпус, и робот встаёт на ноги. До 260-й секунды складываются средние ноги, и сборка закончена.', 'At 212 seconds the motors lift the body, and the robot stands up. By 260 seconds the middle legs have folded, and the assembly is finished.') });
  fr.push({ id: 'walk', focus: 'robot', state: st('walk', 260, false, 1, 1, true, 1), caption: bi('Робот пошёл со скоростью 5,4 см/с без участия человека. Около четырёх минут сборки заняли два мотора, микроконтроллер и батареи, а сам лист сложился из того, что заложили в узор зазоров и дорожек.', 'The robot walks off at 5.4 cm/s with no help from a person. The four minutes of assembly needed only two motors, a microcontroller and batteries; the sheet folded itself from what was built into the pattern of gaps and traces.') });
  return fr;
}

const knobs: Knob[] = [
  { id: 'gap', label: bi('Ширина зазора в бумаге, в толщинах бумаги', 'Paper gap width, in paper thicknesses'), kind: 'range', default: 2, min: 0.5, max: 4, step: 0.5, group: bi('Шарнир', 'Hinge') },
];

const asks: Ask[] = [{
  id: 'wider',
  prompt: bi('Зазор в бумаге сделали шире. Как изменится угол сгиба?', 'The paper gap is made wider. How does the fold angle change?'),
  options: [
    { id: 'more', text: bi('станет больше, потому что края бумаги сойдутся позже', 'it gets larger, because the paper edges meet later') },
    { id: 'less', text: bi('станет меньше, потому что полистирол тянет слабее', 'it gets smaller, because the polystyrene pulls less') },
    { id: 'same', text: bi('не изменится, его задаёт только нагрев', 'it stays the same; only the heating sets it') },
  ],
  trigger: (c) => c.kind === 'param' && c.id === 'gap',
  resolve: () => 'more',
  why: bi('Полистирол тянет панели, пока края бумаги по сторонам зазора не упрутся друг в друга. Чем шире зазор, тем дальше успевают повернуться панели, и угол растёт по формуле θ = 2·arctg(w / 2t), но не больше примерно 120°.', 'The polystyrene pulls the panels until the paper edges on either side of the gap meet. The wider the gap, the further the panels turn, and the angle grows as θ = 2·arctan(w / 2t), up to about 120°.'),
}];

const cards: Scene<RState>['cards'] = {
  laminate: { title: bi('Пятислойный лист', 'The five-layer sheet'), what: bi('Полистирол, бумага, гибкая плата, бумага, полистирол. Бумага задаёт жёсткие панели, плата греет шарниры, полистирол складывает.', 'Polystyrene, paper, a flexible circuit, paper, polystyrene. The paper makes rigid panels, the circuit heats the hinges, the polystyrene does the folding.'), whoLabel: bi('Источник', 'Source'), who: bi('Фелтон, Толли, Демейн, Рус и Вуд, Science, 2014.', 'Felton, Tolley, Demaine, Rus and Wood, Science, 2014.') },
  hinge: { title: bi('Шарнир в разрезе', 'A hinge in cross-section'), what: bi('Слои нарисованы толще, чем на самом деле. Полистирол на вогнутой стороне сжимается и сводит панели, пока края бумаги не упрутся друг в друга.', 'The layers are drawn thicker than they are. The polystyrene on the concave side shrinks and brings the panels together until the paper edges meet.'), whoLabel: bi('Угол', 'Angle'), who: bi('θ = 2·arctg(w / 2t): w — ширина зазора, t — толщина бумаги.', 'θ = 2·arctan(w / 2t): w is the gap width, t the paper thickness.') },
  robot: { title: bi('Робот сбоку', 'The robot from the side'), what: bi('На упрощённом виде показаны основание корпуса, две стенки и две ноги. Настоящий робот сложнее, но складывается в том же порядке.', 'A simplified view: the base of the body, two walls and two legs. The real robot is more complex but folds in the same order.'), whoLabel: bi('Шаги', 'Steps'), who: bi('Ноги и передачи, моторы, корпус, подъём, средние ноги.', 'Legs and linkages, motors, body, standing up, middle legs.') },
  psps: { title: bi('Полистирол', 'Polystyrene'), what: bi('Предварительно растянутый полистирол сжимается при нагреве примерно до 100 °C. Это и есть мышца, которая складывает лист.', 'Prestretched polystyrene shrinks when heated to about 100 °C. It is the muscle that folds the sheet.'), whoLabel: bi('Зазор', 'The gap'), who: bi('На выпуклой стороне шарнира полистирол прорезан, чтобы слои не тянули в разные стороны.', 'On the convex side of the hinge the polystyrene is cut, so the layers do not pull in opposite directions.') },
  motor: { title: bi('Моторы', 'The motors'), what: bi('Два мотора робота сначала поворачиваются на 180°, чтобы поставить передачу ног в рабочее положение, а потом поднимают корпус и шагают.', 'The robot’s two motors first turn by 180° to set the leg linkages into working position, then lift the body and walk.'), whoLabel: bi('Когда', 'When'), who: bi('На 85-й секунде сборки.', 'At 85 seconds into the assembly.') },
  clock: { title: bi('Часы модели', 'The model clock'), what: bi('Секунды с момента включения питания, по графику из статьи Фелтона.', 'Seconds since the power was switched on, on the timeline of Felton’s paper.'), whoLabel: bi('Всего', 'In total'), who: bi('Около четырёх минут.', 'About four minutes.') },
  angle: { title: bi('Угол сгиба', 'Fold angle'), what: bi('Угол, на который поворачиваются панели шарнира, когда края бумаги сошлись.', 'The angle the hinge panels turn through by the time the paper edges meet.'), whoLabel: bi('Что задаёт', 'What sets it'), who: bi('Ручка «Ширина зазора в бумаге».', 'The «Paper gap width» knob.') },
};

/** The five layers of a hinge cross-section, folded by angle a (degrees); layer thicknesses in px. */
function hingePaths(cx: number, cy: number, a: number, gapPx: number, len: number, nogap: boolean, heat: boolean) {
  const L = [6, 10, 4, 10, 6]; // psps, paper, circuit, paper, psps (top = concave side)
  const cls = ['eng-psps', 'eng-paper', 'eng-circuit', 'eng-paper', 'eng-psps'];
  const out: { id: string; d: string; cls: string }[] = [];
  const half = (a / 2) * Math.PI / 180;
  // pivot on the concave (top) surface at the centre of the gap
  const tr = (p: P2, sgn: number): P2 => {
    // rotate a point given relative to the pivot by ∓half: left panel turns clockwise up, right anticlockwise up
    const ang = -sgn * half;
    const x = p[0], y = p[1];
    return [cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)];
  };
  let y0 = 0;
  L.forEach((h, i) => {
    const y1 = y0 + h;
    const isPaper = cls[i] === 'eng-paper';
    const isBottomPsps = i === 4;
    for (const sgn of [-1, 1]) {
      const inner = isPaper || (isBottomPsps && !nogap) ? gapPx / 2 : 0;
      const xa = sgn * inner, xb = sgn * len;
      const pts: P2[] = [[xa, y0], [xb, y0], [xb, y1], [xa, y1]].map((p) => tr(p as P2, sgn));
      out.push({ id: `l${i}${sgn}`, d: poly(pts, true), cls: `${cls[i]}${heat && i === 0 ? ' eng-hot' : ''}` });
    }
    y0 = y1;
  });
  return out;
}

/** The robot side view: base, walls turned down by wallA, legs turned outwards by legA; returns polylines in px. */
function robotPaths(x: number, ground: number, s: number, wallA: number, legA: number, stand: boolean) {
  const base = 110 * s, wall = 40 * s, leg = 36 * s;
  const r = (a: number) => (a * Math.PI) / 180;
  const pts: P2[] = [];
  // build from the left end: leg, wall, base, wall, leg; angles relative to horizontal
  const wa = r(wallA), la = r(wallA - legA);
  const bl: P2 = [0, 0], br: P2 = [base, 0];
  const wl: P2 = [bl[0] - wall * Math.cos(wa), bl[1] + wall * Math.sin(wa)];
  const wr: P2 = [br[0] + wall * Math.cos(wa), br[1] + wall * Math.sin(wa)];
  const fl: P2 = [wl[0] - leg * Math.cos(la), wl[1] + leg * Math.sin(la)];
  const fr: P2 = [wr[0] + leg * Math.cos(la), wr[1] + leg * Math.sin(la)];
  pts.push(fl, wl, bl, br, wr, fr);
  const lowest = Math.max(...pts.map((p) => p[1]));
  const lift = stand ? 10 * s : 0;
  const midx = (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2;
  return pts.map((p) => [x + p[0] - midx, ground - (lowest - p[1]) - lift] as P2);
}

export const robotScene: Scene<RState> = {
  id: 'origami.x.eng-robot',
  title: bi('Робот, который складывается сам', 'A robot that folds itself'),
  summary: bi('Плоский лист из пяти слоёв нагревается, полистирол сжимается на шарнирах, и за четыре минуты лист складывается в шагающего робота.', 'A flat five-layer sheet heats up, the polystyrene shrinks at the hinges, and in four minutes the sheet folds itself into a walking robot.'),
  knobs,
  breaks: [{ id: 'nogap', label: bi('Не прорезать полистирол на выпуклой стороне', 'Leave the polystyrene uncut on the convex side') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 560 } : { w: 760, h: 400 }),
  run: runRobot,
  time: (f) => f.state.sec,
  timeLabel: (s) => `t = ${Math.round(s)} ${t(bi('с', 's'))}`,
  clockCard: 'clock',
  clockAt: (sz) => [sz.w - 90, 24],
  objects(f, v) {
    const st = f.state;
    const w = Number(v.p.gap);
    const th = st.jammed ? 0 : hingeAngle(w);
    const active = st.step === 'flat' || st.step === 'heat' ? 0 : th;
    const out: Obj[] = [];
    const hx = v.narrow ? 180 : 190, hy = v.narrow ? 150 : 190;
    const gapPx = 12 * w; // paper layer is 10 px thick → w in thicknesses ≈ 12·w px (drawn)
    out.push(flat('hinge', hingePaths(hx, hy, st.step === 'heat' ? th * 0.35 : active, gapPx, v.narrow ? 120 : 130, st.jammed, st.heat), { card: 'hinge' }));
    out.push({ key: 'h-label', kind: 'text', x: hx - 120, y: hy + 70, w: 240, h: 16, label: t(bi('шарнир в разрезе, слои утолщены', 'hinge in cross-section, layers thickened')), card: 'hinge', props: { size: 'small' } });
    out.push({ key: 'psps-l', kind: 'chip', x: hx - 130, y: hy - 70, w: 120, h: 24, label: t(bi('полистирол', 'polystyrene')), state: st.heat ? 'active' : undefined, card: 'psps', props: { fam: 'warn' } });
    out.push({ key: 'c-angle', kind: 'counter', x: hx + 20, y: hy - 90, w: 120, h: 40, label: t(bi('угол сгиба', 'fold angle')), card: 'angle', props: { n: Math.round(st.step === 'heat' ? th * 0.35 : active), suffix: '°' } });
    // the robot
    const rx = v.narrow ? 160 : 530, ground = v.narrow ? 470 : 330;
    const s = v.narrow ? 1 : 1.3;
    const wallA = st.walls ? th : 0, legA = st.legs ? th : 0;
    const walkDx = st.walk * (v.narrow ? 30 : 50);
    const rp = robotPaths(rx + walkDx, ground, s, wallA, legA, st.stand);
    out.push(flat('ground', [{ id: 'g', d: poly([[v.narrow ? 20 : 400, ground + 1], [v.narrow ? 340 : 740, ground + 1]]), cls: 'eng-ground' }], { card: 'robot' }));
    const joints = [1, 2, 3, 4].map((i) => { const [jx, jy] = rp[i]; return { id: `j${i}`, d: poly([[jx - 3, jy - 3], [jx + 3, jy - 3], [jx + 3, jy + 3], [jx - 3, jy + 3]], true), cls: 'eng-joint' }; });
    out.push(flat('robot', [{ id: 'body', d: poly(rp), cls: `eng-robot-line${st.jammed ? ' eng-bad' : ''}` }, ...joints], { card: 'robot' }));
    const motorDeg = ['flat', 'heat', 'legs', 'jam'].includes(st.step) ? 0 : 180;
    out.push({ key: 'c-motor', kind: 'counter', x: v.narrow ? 200 : 420, y: v.narrow ? 300 : 60, w: 130, h: 40, label: t(bi('поворот моторов', 'motor turn')), card: 'motor', props: { n: motorDeg, suffix: '°' } });
    out.push({ key: 'r-label', kind: 'text', x: (v.narrow ? 20 : 420), y: ground + 14, w: 300, h: 16, label: t(bi('робот сбоку, упрощённо', 'the robot from the side, simplified')), card: 'robot', props: { size: 'small' } });
    return out;
  },
  done: bi('Просмотр завершён. Подберите ширину зазора, при которой стенки корпуса встают под прямым углом.', 'Walkthrough complete. Find the gap width at which the walls of the body stand at a right angle.'),
};

export const robotExplainer = engRegister(robotScene, ['origami.self-folding']);
