// Living models of the rigid origami, Yoshimura and kirigami lessons: 3D
// stages on view3d with sliders that move the real geometry.

import { h, s } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { miura, miuraEdgeLengths, popup, popupBlocks, rotatingSquares, yoshimura } from '../solids';
import type { KirigamiScene } from '../types';
import { button, card, fmtNum, select, slider, status, toggle } from '../ui/kit';
import { stage3d, type Face } from '../ui/view3d';
import type { ModeApi, ModeCtx } from './types';

const FRONT = 'oklch(0.72 0.12 30)';
const BACK = 'oklch(0.93 0.02 85)';

// ── Miura-ori, rigid folding ─────────────────────────────────────────────

export function rigidMode(c: ModeCtx): ModeApi {
  const task = c.task?.kind === 'rigid' ? c.task : undefined;
  let theta = 0.15, gamma = 60, cols = 6, rows = 4;
  const st = status();
  const cd = card();
  const stage = stage3d(t(bi('Лист со складкой Миуры', 'A Miura-ori sheet')));
  const counter = h('p.fd-metric');
  function update() {
    const m = miura(cols, rows, theta, gamma);
    stage.draw(m.quads.map((q): Face => ({ pts: q.pts, fill: q.tone ? FRONT : BACK, tag: 'face' })));
    const ratio = m.footprint / m.flat;
    const lens = miuraEdgeLengths(theta, gamma);
    const drift = Math.max(...lens.map((l) => Math.abs(l - 1)));
    counter.textContent = t(bi(`Сложенный лист занимает на столе ${fmtNum(ratio * 100, 0)}% площади развёрнутого листа. Длины рёбер граней отличаются от бумажных не больше чем на ${fmtNum(drift, 6)}.`, `The folded sheet covers ${fmtNum(ratio * 100, 0)}% of the area of the unfolded sheet. Edge lengths of the faces differ from the paper ones by at most ${fmtNum(drift, 6)}.`));
    st.set(bi(`Угол складывания равен ${fmtNum((theta * 180) / Math.PI, 0)}°. Каждая грань остаётся плоским параллелограммом, а весь лист движется от одной ручки: это жёсткое складывание с одной степенью свободы.`, `The fold angle is ${fmtNum((theta * 180) / Math.PI, 0)}°. Every face stays a flat parallelogram, and the whole sheet moves with one handle: this is rigid folding with one degree of freedom.`), 'ok');
    if (task) {
      const ok = ratio <= task.maxArea + 1e-9;
      c.report({ pass: ok, score: ok ? 1 : 0, seen: `area ${ratio.toFixed(3)}` });
    }
  }
  stage.canvas.addEventListener('click', (e) => {
    if (stage.pick(e.clientX, e.clientY)) cd.show(bi('Грань', 'Face'), [bi('Грань складки Миуры не гнётся: при складывании этот параллелограмм только поворачивается вокруг своих линий сгиба. Поэтому складку Миуры можно сделать из жести или из солнечных панелей.', 'This face is a rigid parallelogram: while folding it only turns about its creases and does not bend. That is why Miura-ori can be made of sheet metal or solar panels.')]);
  });
  const controls = h('div.fd-controls', {},
    slider(bi('Угол складывания', 'Fold angle'), 0, 89, 1, Math.round((theta * 180) / Math.PI), (v) => { theta = (v * Math.PI) / 180; update(); }, (v) => `${v}°`).el,
    slider(bi('Наклон параллелограмма', 'Parallelogram slant'), 45, 85, 1, gamma, (v) => { gamma = v; update(); }, (v) => `${v}°`).el,
    slider(bi('Столбцы', 'Columns'), 2, 12, 2, cols, (v) => { cols = v; update(); }, (v) => String(v)).el,
    slider(bi('Ряды', 'Rows'), 2, 10, 1, rows, (v) => { rows = v; update(); }, (v) => String(v)).el,
  );
  c.host.append(st.el, stage.el, counter, controls, cd.el);
  cd.clear();
  update();
  return { dispose: () => stage.dispose(), describe: () => `rigid: theta ${theta.toFixed(2)}` };
}

// ── Yoshimura ────────────────────────────────────────────────────────────

const strainColour = (e: number): string => {
  const k = Math.max(-1, Math.min(1, e / 0.15));
  if (k < 0) return `oklch(${(0.95 + 0.35 * k).toFixed(3)} ${(-0.13 * k).toFixed(3)} 250)`;
  return `oklch(${(0.95 - 0.35 * k).toFixed(3)} ${(0.15 * k).toFixed(3)} 25)`;
};

export function yoshimuraMode(c: ModeCtx): ModeApi {
  let comp = 0, sides = 6, flat = false;
  const st = status();
  const cd = card();
  const stage = stage3d(t(bi('Бумажный цилиндр с узором Ёсимуры', 'A paper cylinder with the Yoshimura pattern')));
  const cp = s('svg.fd-sheet', { viewBox: '0 0 460 300', role: 'img', 'aria-label': t(bi('Развёртка узора Ёсимуры', 'The Yoshimura pattern unrolled')) }) as SVGSVGElement;
  function update() {
    const y = yoshimura(sides, 4, comp);
    stage.draw(y.tris.map((tr): Face => ({ pts: tr.pts, fill: strainColour(tr.strain), tag: tr.strain.toFixed(4) })));
    const maxS = Math.max(...y.tris.map((tr) => Math.abs(tr.strain)));
    st.set(comp === 0
      ? bi('Цилиндр не сжат, и все его треугольники равны треугольникам на развёртке: грани белые, потому что бумага не растянута и не сжата.', 'The cylinder stands in the shape where all triangles equal the paper ones: the faces are white, the paper is neither stretched nor compressed.')
      : bi(`Цилиндр сжат на ${fmtNum(comp * 100, 0)}%. Чтобы он стал ниже, наклонные стороны треугольников должны укоротиться на ${fmtNum(maxS * 100, 1)}%, а бумага так сжиматься не может. Поэтому узор Ёсимуры не складывается жёстко и возникает в оболочке скачком, когда она теряет устойчивость.`, `The cylinder is compressed by ${fmtNum(comp * 100, 0)}%. For the cylinder to get lower, the slanted sides of the triangles must shorten by ${fmtNum(maxS * 100, 1)}%, which paper cannot do: the Yoshimura pattern does not fold rigidly and appears in a shell suddenly, when it buckles.`), comp === 0 ? 'ok' : 'warn');
    stage.el.hidden = flat;
    cp.style.display = flat ? '' : 'none';
    if (flat) drawFlat();
  }
  function drawFlat() {
    cp.replaceChildren();
    const w = 420 / sides, hh = (w * Math.sqrt(3)) / 2;
    for (let r = 0; r <= 4; r++) {
      const off = r % 2 ? w / 2 : 0, y0 = 280 - r * hh;
      cp.append(s('line.fd-crease.fd-v', { x1: 20 + off, y1: y0, x2: 20 + off + sides * w, y2: y0 }));
      if (r === 4) break;
      for (let i = 0; i <= sides; i++) {
        const x = 20 + off + i * w;
        cp.append(s('line.fd-crease.fd-m', { x1: x, y1: y0, x2: x + w / 2, y2: y0 - hh }));
        cp.append(s('line.fd-crease.fd-m', { x1: x, y1: y0, x2: x - w / 2, y2: y0 - hh }));
      }
    }
    cp.append(s('text.fd-label', { x: 230, y: 16, 'text-anchor': 'middle' }, t(bi('Пунктир показывает сгибы долиной по кольцам, а штрихпунктир показывает сгибы горой по диагоналям ромбов.', 'Dashed lines are valleys along the rings, dash-dot lines mountains along the diagonals of the diamonds.'))));
  }
  stage.canvas.addEventListener('click', (e) => {
    const tag = stage.pick(e.clientX, e.clientY);
    if (tag !== undefined) {
      const v = Number(tag);
      cd.show(bi('Треугольная грань', 'Triangular face'), [bi(`Наклонная сторона этой грани ${v < 0 ? 'сжата' : v > 0 ? 'растянута' : 'не изменилась'}${v ? ` на ${fmtNum(Math.abs(v) * 100, 1)}%` : ''}. Синим цветом показано сжатие, красным показано растяжение, а белым показана бумага без деформации.`, `The slanted side of this face is ${v < 0 ? 'compressed' : v > 0 ? 'stretched' : 'unchanged'}${v ? ` by ${fmtNum(Math.abs(v) * 100, 1)}%` : ''}. Blue means compression, red stretching, white paper without strain.`)]);
    }
  });
  const controls = h('div.fd-controls', {},
    slider(bi('Сжатие', 'Compression'), 0, 0.6, 0.01, 0, (v) => { comp = v; update(); }, (v) => `${Math.round(v * 100)}%`).el,
    slider(bi('Число граней по окружности', 'Faces around'), 4, 12, 1, sides, (v) => { sides = v; update(); }, (v) => String(v)).el,
    toggle(bi('Показать узор', 'Show the pattern'), false, (v) => { flat = v; update(); }),
  );
  c.host.append(st.el, stage.el, cp, controls, cd.el);
  cd.clear();
  update();
  return { dispose: () => stage.dispose(), describe: () => `yoshimura: ${comp}` };
}

// ── Kirigami ─────────────────────────────────────────────────────────────

const SCENES: { id: KirigamiScene; label: Bi }[] = [
  { id: 'popup-box', label: bi('Открытка с коробкой', 'Card with a box') },
  { id: 'popup-steps', label: bi('Лестница', 'Staircase') },
  { id: 'rotating-squares', label: bi('Вращающиеся квадраты', 'Rotating squares') },
];

export function kirigamiMode(c: ModeCtx): ModeApi {
  let scene: KirigamiScene = c.props.scene ?? 'popup-box';
  let phi = 90, d = 0.35, cutLen = 0.8, alpha = 0;
  let steps = [{ d: 0.2, x0: 0.3, x1: 0.7 }, { d: 0.35, x0: 0.85, x1: 1.15 }];
  const st = status();
  const cd = card();
  const stage = stage3d(t(bi('Открытка-раскладушка', 'Pop-up card')));
  const flat = s('svg.fd-sheet', { viewBox: '-1 -1 12 12', role: 'img', 'aria-label': t(bi('Решётка из вращающихся квадратов', 'Lattice of rotating squares')) }) as SVGSVGElement;
  const metric = h('p.fd-metric');
  const controls = h('div.fd-controls');
  function update() {
    controls.replaceChildren(select(bi('Сцена', 'Scene'), SCENES, scene, (v) => { scene = v; update(); }));
    stage.el.hidden = scene === 'rotating-squares';
    flat.style.display = scene === 'rotating-squares' ? '' : 'none';
    if (scene === 'popup-box') {
      const x0 = 1 - cutLen / 2, x1 = 1 + cutLen / 2;
      stage.draw(popup((phi * Math.PI) / 180, [{ d, x0, x1 }]).map((q): Face => ({ pts: q.pts, fill: q.tone ? FRONT : BACK, tag: q.tag })));
      metric.textContent = t(bi(`Коробка: высота ${fmtNum(d, 2)}, глубина ${fmtNum(d, 2)}, ширина ${fmtNum(cutLen, 2)} в долях глубины половинки открытки.`, `The box: height ${fmtNum(d, 2)}, depth ${fmtNum(d, 2)}, width ${fmtNum(cutLen, 2)} as parts of the depth of a half of the card.`));
      st.set(bi(`Открытка раскрыта на ${phi}°. Вырезанная полоса всё время остаётся параллельна обеим половинкам: это шарнирный параллелограмм, поэтому коробка встаёт при раскрытии и ложится плашмя, когда открытку закрывают.`, `The card is open at ${phi}°. The cut strip stays parallel to both halves all the time: it is a parallelogram linkage, so the box stands up when the card opens and lies flat when it is closed.`), 'ok');
      controls.append(
        slider(bi('Раскрытие', 'Opening'), 0, 180, 1, phi, (v) => { phi = v; update(); }, (v) => `${v}°`).el,
        slider(bi('Место сгиба', 'Bend position'), 0.1, 0.5, 0.01, d, (v) => { d = v; update(); }).el,
        slider(bi('Длина разреза', 'Cut length'), 0.2, 1.6, 0.05, cutLen, (v) => { cutLen = v; update(); }).el,
      );
    } else if (scene === 'popup-steps') {
      const blocks = popupBlocks(steps);
      stage.draw(popup((phi * Math.PI) / 180, steps).map((q, i): Face => {
        const si = steps.findIndex((sp) => q.tag !== 'base' && q.tag !== 'back' && i >= 0 && Math.abs(q.pts[0][0] - sp.x0) < 1e-9);
        return { pts: q.pts, fill: si >= 0 && blocks[si] ? 'oklch(0.62 0.18 25)' : q.tone ? FRONT : BACK, tag: q.tag };
      }));
      const bad = blocks.some(Boolean);
      st.set(bad ? bi('Одна из ступенек глубже половины открытки: в закрытом виде она высунется за край, и открытка не закроется. Такая ступенька подсвечена красным.', 'One of the steps is deeper than half the card: closed, it would stick out past the edge, and the card would not close. That step is highlighted in red.') : bi(`Ступенек в открытке: ${steps.length}. Каждая ступенька работает как отдельный шарнирный параллелограмм, и все они встают одновременно, когда открытку раскрывают.`, `Steps in the card: ${steps.length}. Each is its own parallelogram linkage, and they all stand up at once when the card opens.`), bad ? 'warn' : 'ok');
      metric.textContent = '';
      controls.append(slider(bi('Раскрытие', 'Opening'), 0, 180, 1, phi, (v) => { phi = v; update(); }, (v) => `${v}°`).el);
      steps.forEach((sp, i) => controls.append(slider(bi(`Ступенька ${i + 1}: место сгиба`, `Step ${i + 1}: bend position`), 0.05, 0.7, 0.01, sp.d, (v) => { steps = steps.map((x, k) => (k === i ? { ...x, d: v } : x)); update(); }).el));
      if (steps.length < 4) controls.append(button(bi('Добавить ступеньку', 'Add a step'), () => { const x = 0.15 + steps.length * 0.45; steps = [...steps, { d: 0.25, x0: Math.min(1.6, x), x1: Math.min(1.9, x + 0.25) }]; update(); }));
    } else {
      const r = rotatingSquares(6, alpha);
      flat.replaceChildren();
      const k = 10 / (6 * Math.SQRT2);
      for (const sq of r.squares) {
        const el = s('polygon.fd-rsq' + (sq.sign > 0 ? '.fd-cw' : ''), { points: sq.pts.map(([x, y]) => `${(x * k + 0.6).toFixed(3)},${(10 - y * k - 0.6).toFixed(3)}`).join(' ') });
        el.addEventListener('click', () => cd.show(bi('Квадрат решётки', 'Square of the lattice'), [bi(`Этот квадрат поворачивается ${sq.sign > 0 ? 'против часовой стрелки' : 'по часовой стрелке'}, а его соседи поворачиваются в обратную сторону. Квадраты связаны только уголками, поэтому, поворачиваясь, они раздвигают решётку сразу в обе стороны.`, `This square turns ${sq.sign > 0 ? 'anticlockwise' : 'clockwise'}, and its neighbours the other way. The squares are joined only at their corners, so as they turn they push the lattice apart in both directions at once.`)]));
        flat.append(el);
      }
      const grow = r.size / 6;
      metric.textContent = t(bi(`Длина решётки составляет ${fmtNum(grow * 100, 0)}% от исходной, и ширина тоже составляет ${fmtNum(grow * 100, 0)}%: растягиваясь в длину, решётка расширяется и в ширину.`, `The lattice is ${fmtNum(grow * 100, 0)}% of its original length and also ${fmtNum(grow * 100, 0)}% of its original width: stretched lengthwise, the lattice widens too.`));
      st.set(bi(`Квадраты повёрнуты на ${alpha}°. Обычный материал при растяжении сужается, а эта решётка из разрезов расширяется: так ведут себя ауксетики.`, `The squares are turned by ${alpha}°. An ordinary material narrows when stretched, while this lattice of cuts widens: that is how auxetic materials behave.`), 'ok');
      controls.append(slider(bi('Растяжение', 'Stretch'), 0, 45, 1, alpha, (v) => { alpha = v; update(); }, (v) => `${v}°`).el);
    }
  }
  stage.canvas.addEventListener('click', (e) => {
    const tag = stage.pick(e.clientX, e.clientY);
    const txt: Record<string, Bi> = {
      base: bi('Нижняя половинка открытки.', 'The lower half of the card.'),
      back: bi('Верхняя половинка открытки; она поворачивается вокруг сгиба посередине.', 'The upper half of the card; it turns about the fold in the middle.'),
      riser: bi('Передняя стенка ступеньки. Она всегда параллельна верхней половинке открытки.', 'The front wall of the step. It is always parallel to the upper half of the card.'),
      tread: bi('Верх ступеньки. Он всегда параллелен нижней половинке открытки.', 'The top of the step. It is always parallel to the lower half of the card.'),
    };
    if (tag && txt[tag]) cd.show(bi('Часть открытки', 'Part of the card'), [txt[tag]]);
  });
  c.host.append(st.el, stage.el, flat, metric, controls, cd.el);
  cd.clear();
  update();
  return { dispose: () => stage.dispose(), describe: () => `kirigami: ${scene}` };
}
