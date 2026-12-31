// Living model «Аэродинамическая труба» of the lesson origami.planes: a
// qualitative glider. Two controls change the real paper plane: where its
// centre of gravity lies (how much the nose is weighted, for example with a
// paper clip) and how far the trailing edges of the wings are bent up or down
// (the elevators). The model decides the flight regime and draws the path of
// one throw from the same height and speed:
//   - centre of gravity behind the centre of pressure: the plane is unstable
//     and tumbles (NASA, Rocket Stability: the centre of pressure must lie
//     behind the centre of gravity);
//   - centre of gravity right over it: neutral, any disturbance stays, and the
//     model treats it as the tumbling case;
//   - stable, too little up elevator for the nose weight: the plane dives;
//   - stable, too much up elevator: it climbs, loses speed, drops its nose and
//     climbs again, a stall-and-dive wave;
//   - in between: a steady glide, best near the middle of the range.
// The numbers are a qualitative model, not an aerodynamic calculation; the
// lesson says so once in its text.

import { calm, h, s } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetReg } from '../../../core/types';

type Regime = 'tumble' | 'dive' | 'glide' | 'stall';

const T = {
  title: bi('Аэродинамическая труба для бумажного самолёта', 'A wind tunnel for a paper plane'),
  nose: bi('Груз в носу (скрепка): сдвигает центр тяжести вперёд', 'Weight in the nose (a paper clip): moves the centre of gravity forward'),
  elev: bi('Задние края крыльев (рули высоты)', 'Trailing edges of the wings (elevators)'),
  noseVals: [bi('груза нет, центр тяжести позади центра давления', 'no weight, the centre of gravity is behind the centre of pressure'), bi('груза нет, центр тяжести над центром давления', 'no weight, the centre of gravity is right over the centre of pressure'), bi('лёгкий нос: центр тяжести чуть впереди', 'a light nose: the centre of gravity is slightly ahead'), bi('скрепка у носа', 'a paper clip at the nose'), bi('две скрепки у носа', 'two paper clips at the nose')] as Bi[],
  throwBtn: bi('Бросить самолёт', 'Throw the plane'),
  cg: bi('центр тяжести', 'centre of gravity'),
  cp: bi('центр давления', 'centre of pressure'),
  launch: bi('точка броска', 'launch point'),
  floor: bi('пол', 'floor'),
  regime: {
    tumble: bi(
      'Самолёт кувыркается и падает. Центр тяжести оказался позади центра давления или прямо над ним, поэтому случайный наклон носа вверх ничто не исправляет: воздух не возвращает нос на место, а переворачивает самолёт. Добавьте груз в нос, чтобы центр тяжести ушёл вперёд.',
      'The plane tumbles and falls. The centre of gravity has ended up behind the centre of pressure or right over it, so nothing corrects a chance tilt of the nose upwards: the air does not bring the nose back but flips the plane over. Add weight to the nose so that the centre of gravity moves forward.',
    ),
    dive: bi(
      'Самолёт пикирует и врезается в пол недалеко от вас. Нос перевешивает, а рули высоты не создают на хвосте достаточной силы вниз, чтобы удержать нос поднятым. Отогните задние края крыльев чуть вверх или уберите часть груза из носа.',
      'The plane dives and hits the floor not far from you. The nose is too heavy, and the elevators do not make enough downward force on the tail to hold the nose up. Bend the trailing edges of the wings up a little, or take some of the weight out of the nose.',
    ),
    glide: bi(
      'Самолёт планирует ровно и далеко. Центр давления лежит позади центра тяжести, и рули высоты уравновешивают нос так, что самолёт не поворачивается вокруг центра тяжести: инженеры называют такой самолёт сбалансированным.',
      'The plane glides steadily and far. The centre of pressure lies behind the centre of gravity, and the elevators balance the nose so that the plane does not turn about its centre of gravity: engineers call such a plane trimmed.',
    ),
    stall: bi(
      'Самолёт взмывает, теряет скорость, клюёт носом, разгоняется и снова взмывает, и так волнами до пола. Рули высоты отогнуты вверх слишком сильно для такого носа. Опустите задние края крыльев ближе к прямому положению или добавьте груз в нос.',
      'The plane shoots up, loses speed, drops its nose, picks up speed and shoots up again, in waves all the way to the floor. The elevators are bent up too far for this nose. Bring the trailing edges back towards straight, or add weight to the nose.',
    ),
  } as Record<Regime, Bi>,
  dist: bi('Дальность броска: {d} м', 'Distance of the throw: {d} m'),
  elevVal: (e: number) => (e === 0 ? bi('прямые', 'straight') : e > 0 ? bi(`отогнуты вверх на ${e} мм`, `bent up by ${e} mm`) : bi(`отогнуты вниз на ${-e} мм`, `bent down by ${-e} mm`)),
};

/** The qualitative model: nose 0..4, elevator −2..4 mm. */
export function regime(nose: number, elev: number): { regime: Regime; aoa: number; distance: number } {
  const margin = nose - 1; // > 0: centre of gravity ahead of the centre of pressure
  if (margin <= 0) return { regime: 'tumble', aoa: 0, distance: 1.5 };
  // A heavier nose needs more up elevator to hold the same angle of attack.
  const aoa = 2 + 1.6 * elev - 1.4 * margin;
  if (aoa < 1) return { regime: 'dive', aoa, distance: Math.round(Math.max(1, 2.5 + aoa) * 10) / 10 };
  if (aoa > 6.5) return { regime: 'stall', aoa, distance: Math.round(Math.max(2, 7 - (aoa - 6.5)) * 10) / 10 };
  // Glide distance is best near the middle of the steady range.
  const distance = 6 + 4 * (1 - Math.abs(aoa - 3.8) / 3);
  return { regime: 'glide', aoa, distance: Math.round(distance * 10) / 10 };
}

const W = 640, H = 260, X0 = 40, Y0 = 70, FLOOR = 230, SCALE = 56; // px per metre

function pathFor(r: Regime, distance: number): string {
  const pts: [number, number][] = [];
  const xEnd = X0 + distance * SCALE;
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    let x = X0 + u * (xEnd - X0), y: number;
    if (r === 'glide') y = Y0 + u * (FLOOR - Y0);
    else if (r === 'dive') y = Y0 + Math.pow(u, 0.6) * (FLOOR - Y0);
    else if (r === 'stall') y = Y0 + u * (FLOOR - Y0) - 38 * Math.sin(u * Math.PI * 3.2) * (1 - u * 0.6);
    else { // tumble: a loop, then a steep fall
      const a = u * Math.PI * 2.4;
      x = X0 + 30 * u * 3 + 22 * Math.sin(a) * (u < 0.55 ? 1 : 0);
      y = u < 0.55 ? Y0 - 22 * (1 - Math.cos(a)) * 0.8 + u * 40 : Y0 + 22 + (u - 0.55) / 0.45 * (FLOOR - Y0 - 22);
    }
    pts.push([x, Math.min(FLOOR, y)]);
  }
  return 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
}

export const windTunnelWidget: WidgetReg = {
  id: 'origami.m07.wind-tunnel',
  mount(el, props, ctx): Mounted {
    const howto = (props as { howto?: Bi })?.howto;
    let nose = 3, elev = 2, timer = 0;
    const live = h('p.small', { 'aria-live': 'polite' });
    const noseOut = h('output');
    const elevOut = h('output');
    const noseIn = h('input', { type: 'range', min: 0, max: 4, step: 1, value: nose, 'aria-label': t(T.nose) }) as HTMLInputElement;
    const elevIn = h('input', { type: 'range', min: -2, max: 4, step: 1, value: elev, 'aria-label': t(T.elev) }) as HTMLInputElement;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': t(T.title) }) as SVGSVGElement;
    const path = s('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-dasharray': '6 4' });
    const plane = s('path', { d: 'M-12,0 L10,-1 L12,0 L10,1 Z M-6,0 L2,-7 L4,0 Z', fill: 'currentColor' });
    // The plane in the side view with its two points: the centre of gravity moves with the nose weight.
    const side = s('g', { transform: 'translate(470 34)' });
    const cgDot = s('circle', { r: 5, fill: '#c0392b' });
    const cpDot = s('circle', { r: 5, fill: 'none', stroke: '#2471a3', 'stroke-width': 2, cx: 0 });
    side.append(
      s('path', { d: 'M-70,0 L70,0', stroke: 'currentColor', 'stroke-width': 3 }),
      s('path', { d: 'M-40,0 L10,-14 L30,0 Z', fill: 'none', stroke: 'currentColor' }),
      cgDot, cpDot,
      s('text', { x: 10, y: -20, 'font-size': 12, fill: '#c0392b' }, t(T.cg)),
      s('text', { x: -80, y: 24, 'font-size': 12, fill: '#2471a3' }, t(T.cp)),
    );
    svg.append(
      s('line', { x1: 0, y1: FLOOR, x2: W, y2: FLOOR, stroke: 'currentColor', 'stroke-width': 1 }),
      s('text', { x: W - 40, y: FLOOR + 18, 'font-size': 12, fill: 'currentColor' }, t(T.floor)),
      s('circle', { cx: X0, cy: Y0, r: 4, fill: 'currentColor' }),
      s('text', { x: X0 - 20, y: Y0 - 12, 'font-size': 12, fill: 'currentColor' }, t(T.launch)),
      path, plane, side,
    );
    const btn = h('button.btn', { type: 'button' }, t(T.throwBtn));
    const fly = (animate: boolean) => {
      const r = regime(nose, elev);
      const d = pathFor(r.regime, r.distance);
      path.setAttribute('d', d);
      cgDot.setAttribute('cx', String(12 * (nose - 1))); // the nose points right, in the direction of flight
      live.textContent = `${t(T.regime[r.regime])} ${t(T.dist).replace('{d}', String(r.distance).replace('.', t(bi(',', '.'))))}`;
      const len = (path as SVGPathElement).getTotalLength?.() ?? 0;
      cancelAnimationFrame(timer);
      const place = (u: number) => {
        const p = (path as SVGPathElement).getPointAtLength?.(u * len);
        if (p) plane.setAttribute('transform', `translate(${p.x} ${p.y})`);
      };
      if (!animate || calm() || !len) { place(1); return; }
      const t0 = performance.now();
      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / 2200);
        place(u);
        if (u < 1) timer = requestAnimationFrame(step);
      };
      timer = requestAnimationFrame(step);
    };
    const sync = () => {
      nose = +noseIn.value; elev = +elevIn.value;
      noseOut.textContent = t(T.noseVals[nose]);
      elevOut.textContent = t(T.elevVal(elev));
      fly(false);
    };
    noseIn.addEventListener('input', sync);
    elevIn.addEventListener('input', sync);
    btn.addEventListener('click', () => { fly(true); ctx.record({ kind: 'x.origami.wind-tunnel', nose, elev, regime: regime(nose, elev).regime }); ctx.complete(); });
    const root = h('div.origami-live',
      {},
      howto ? h('div.howto', {}, t(howto)) : null,
      h('label', {}, t(T.nose), noseIn, noseOut),
      h('label', {}, t(T.elev), elevIn, elevOut),
      btn, svg, live,
    );
    el.append(root);
    sync();
    return {
      dispose() { cancelAnimationFrame(timer); root.remove(); },
      describe: () => `${t(T.title)}. ${t(T.nose)}: ${noseOut.textContent}. ${t(T.elev)}: ${elevOut.textContent}. ${live.textContent}`,
    };
  },
};
