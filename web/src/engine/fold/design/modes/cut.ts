// Living model of the fold-and-cut lesson: the learner draws or picks a
// polygon, the engine shrinks its sides (the wavefront), draws the straight
// skeleton and the perpendiculars, and shows the single cut.

import { h, s } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { convex } from '../geom';
import { cutShape, foldAndCut, simplePolygon, straightSkeleton } from '../cut';
import type { CutShape, Vec } from '../types';
import { button, card, select, sheetPoint, slider, status, toggle } from '../ui/kit';
import { line, PAD, paper, poly, sheetSvg, SIZE, circle } from '../ui/sheet';
import type { ModeApi, ModeCtx } from './types';

const SHAPES: { id: CutShape; label: Bi }[] = [
  { id: 'square', label: bi('Квадрат', 'Square') },
  { id: 'triangle', label: bi('Треугольник', 'Triangle') },
  { id: 'star5', label: bi('Пятиконечная звезда', 'Five-point star') },
  { id: 'heart', label: bi('Сердце', 'Heart') },
  { id: 'letter-L', label: bi('Буква Г', 'Letter L') },
  { id: 'arrow', label: bi('Стрелка', 'Arrow') },
  { id: 'house', label: bi('Домик', 'House') },
  { id: 'free', label: bi('Своя', 'My own') },
];

export function cutMode(c: ModeCtx): ModeApi {
  const task = c.task?.kind === 'cut' ? c.task : undefined;
  let shape: CutShape = c.props.shape ?? (task ? 'free' : 'star5');
  let pts: Vec[] = shape === 'free' ? [] : cutShape(shape);
  let closed = shape !== 'free';
  let front = 0;
  let showSk = true, showPerp = true, showMV = false, showGrid = false;
  const st = status();
  const cd = card();
  const svg = sheetSvg(t(bi('Лист с многоугольником для одного разреза', 'The sheet with the polygon for one cut')));
  const g = s('g');
  svg.append(paper(), g);
  svg.addEventListener('click', (e) => {
    if (closed) return;
    const p = sheetPoint(svg, e as MouseEvent, PAD, SIZE);
    if (p[0] < 0 || p[0] > 1 || p[1] < 0 || p[1] > 1) return;
    if (pts.length >= 3 && Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < 0.03) closed = true;
    else pts = [...pts, [Math.round(p[0] * 40) / 40, Math.round(p[1] * 40) / 40]];
    update();
  });
  function update() {
    g.replaceChildren();
    if (showGrid) for (let k = 1; k < 10; k++) g.append(line([k / 10, 0], [k / 10, 1], 'fd-gridline'), line([0, k / 10], [1, k / 10], 'fd-gridline'));
    if (!closed) {
      for (let i = 0; i + 1 < pts.length; i++) g.append(line(pts[i], pts[i + 1], 'fd-cut'));
      for (const p of pts) g.append(circle(p, 0.008, 'fd-dot'));
      st.set(pts.length ? bi('Щёлкайте по листу, чтобы ставить вершины фигуры; щелчок по первой вершине замыкает фигуру.', 'Click to place corners; a click on the first corner closes the shape.') : bi('Щёлкните по листу, чтобы поставить первую вершину своей фигуры.', 'Click the sheet to place the first corner of your shape.'));
      task && c.report({ pass: false, score: 0, seen: 'open' });
      return;
    }
    if (!simplePolygon(pts)) {
      g.append(poly(pts, 'fd-cut fd-bad'));
      st.set(bi('Стороны фигуры пересекаются. Для одного разреза нужна фигура, контур которой нигде не перекрещивается.', 'The sides of the shape cross. One cut needs a shape whose outline crosses itself nowhere.'), 'err');
      task && c.report({ pass: false, score: 0, seen: 'self-crossing' });
      return;
    }
    const r = foldAndCut(pts);
    if (!r) return;
    if (front > 0) {
      const inner = straightSkeleton([r.polygon], front * 0.25).front;
      for (const f of inner) if (f.length >= 3) g.append(poly(f, 'fd-front'));
    }
    if (showPerp)
      for (const [a, b] of r.perpendiculars) {
        const el = line(a, b, showMV ? 'fd-crease fd-v' : 'fd-perp', { tabindex: 0 });
        el.addEventListener('click', (e) => { e.stopPropagation(); cd.show(bi('Перпендикуляр', 'Perpendicular'), [bi('Эта линия сгиба опущена из вершины скелета на сторону фигуры под прямым углом. Перпендикуляры укладывают слои так, чтобы стороны фигуры при складывании легли друг на друга, а не только на одну прямую.', 'This crease is dropped from a vertex of the skeleton onto a side of the shape at a right angle. The perpendiculars stack the layers so that the sides of the shape land on top of each other when folded, not merely on one line.')]); });
        g.append(el);
      }
    if (showSk)
      for (const [a, b] of r.skeleton) {
        const el = line(a, b, showMV ? 'fd-crease fd-m' : 'fd-skel', { tabindex: 0 });
        el.addEventListener('click', (e) => { e.stopPropagation(); cd.show(bi('Прямой скелет', 'Straight skeleton'), [bi('Эту линию прочертила вершина фигуры, пока все стороны одновременно и с одной скоростью сдвигались внутрь фигуры, а снаружи от неё сдвигались наружу. Каждая точка скелета равноудалена от двух сторон, поэтому сгиб по скелету кладёт одну сторону на другую.', 'This line was traced by a corner of the shape while all the sides moved inwards (and, outside, outwards) at one speed. Every point of the skeleton is equally far from two sides, so a crease along it lays one side onto the other.')]); });
        g.append(el);
      }
    const cutEl = poly(r.polygon, 'fd-cut');
    cutEl.addEventListener('click', (e) => { e.stopPropagation(); cd.show(bi('Линия разреза', 'Cut line'), [bi('После складывания по скелету и перпендикулярам все стороны этой фигуры ложатся на одну прямую, и один прямой разрез ножницами вырезает её целиком.', 'After folding along the skeleton and the perpendiculars, all sides of this shape lie on one straight line, and a single straight cut of the scissors cuts it out whole.')]); });
    g.append(cutEl);
    const cv = convex(r.polygon);
    st.set(bi(`Сторон у фигуры ${r.polygon.length}, и она ${cv ? 'выпуклая' : 'невыпуклая'}. Скелет построен: сгибов по скелету ${r.skeleton.length}, перпендикуляров ${r.perpendiculars.length}.`, `A shape with ${r.polygon.length} sides, ${cv ? 'convex' : 'not convex'}. The skeleton is built: ${r.skeleton.length} skeleton creases and ${r.perpendiculars.length} perpendiculars.`), 'ok');
    if (task) {
      const ok = r.polygon.length >= task.minSides && (task.convex === undefined || task.convex === cv);
      c.report({ pass: ok, score: ok ? 1 : 0, seen: `${r.polygon.length} sides, convex ${cv}` });
    }
  }
  const controls = h('div.fd-controls', {},
    select(bi('Фигура', 'Shape'), SHAPES, shape, (v) => { shape = v; pts = v === 'free' ? [] : cutShape(v); closed = v !== 'free'; update(); }),
    button(bi('Начать заново', 'Start over'), () => { pts = []; closed = false; shape = 'free'; update(); }),
    slider(bi('Сдвиг сторон', 'Move the sides'), 0, 1, 0.01, 0, (v) => { front = v; update(); }).el,
    toggle(bi('Скелет', 'Skeleton'), true, (v) => { showSk = v; update(); }),
    toggle(bi('Перпендикуляры', 'Perpendiculars'), true, (v) => { showPerp = v; update(); }),
    toggle(bi('Горы и долины', 'Mountains and valleys'), false, (v) => { showMV = v; update(); }),
    toggle(bi('Сетка', 'Grid'), false, (v) => { showGrid = v; update(); }),
  );
  c.host.append(st.el, svg, controls, h('p.fd-legend', {}, t(bi('Толстая линия показывает разрез, красные линии показывают прямой скелет, а синие показывают перпендикуляры. Если включить горы и долины, скелет будет показан сгибами горой, а перпендикуляры сгибами долиной. Это одна из допустимых расстановок, и на настоящей бумаге часть перпендикуляров меняет направление.', 'The thick line is the cut, red lines the straight skeleton, blue ones the perpendiculars. With mountains and valleys on, the skeleton shows as mountains and the perpendiculars as valleys: one possible assignment; on real paper some perpendiculars change direction.'))), cd.el);
  cd.clear();
  update();
  return { dispose() {}, describe: () => `cut: ${pts.length} corners` };
}
