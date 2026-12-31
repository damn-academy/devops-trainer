// Model «Одна кривая складка» (Single curved crease), category `geometric`, package P8.
// A curved-crease model: the creases are scored, not folded flat (R-P8-3), and
// the final shape comes from the solver (`final.shaping` kind `sim`, R-P8-4).
// The flat state the fold test compares is the scored sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { between, curvedShaping, raysFrom } from './curve-pose';
import { PAPER, squareFrame, scoreArc, type Step } from '../tessellations/cp-lib';

const F = squareFrame();

export const curvedArc: ModelDef = cpModel({
  slug: 'curved-arc',
  title: bi("Одна кривая складка", "Single curved crease"),
  blurb: bi("На квадрате продавливают одну дугу и сгибают её долиной, и тогда обе половины листа сами выгибаются в разные стороны.", "One arc is scored on a square and bent as a valley, and then both halves of the sheet curve by themselves in opposite directions."),
  origin: { kind: 'mathematical', note: bi("Форму модели задаёт геометрия кривой складки: лист, согнутый по дуге, не может остаться плоским по обе стороны от неё и изгибается вдоль прямых линий. Это свойство разбирают Кошиц и Демейны в обзоре кривых складок.", "A curved crease is fixed by geometry: a sheet bent along an arc cannot stay flat on either side and curves along straight lines. Koschitz and the Demaines discuss this property in their survey of curved creases."), sources: ["curved-crease-2008"] },
  catalog: { category: 'geometric', tags: ["curved", "beginner"], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.curved-crease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 1,
  minutes: 10,
  frame: squareFrame(),
  precrease: (book) => [
    {
      do: [scoreArc(book, 'arc', [0.5, -0.25], 0.75, 48.19, 131.81, 'V')],
      say: bi("Продавите дугу тупым концом карандаша или пустым стержнем ручки. Дуга начинается на левом краю на трети высоты, поднимается до середины листа и опускается к правому краю на ту же высоту. Она представляет собой часть окружности, центр которой лежит на четверть стороны ниже нижнего края, а радиус равен трём четвертям стороны.", "Score the arc with a blunt pencil or an empty ballpoint: it starts on the left edge about a third of the way up, rises to the middle of the sheet and falls to the right edge at the same height. The arc is part of a circle centred a quarter of the side below the bottom edge, with a radius of three quarters of the side."),
      check: bi("По листу идёт гладкая продавленная дуга от левого края к правому, высшая точка которой лежит в центре.", "A smooth scored arc runs from the left edge to the right, with its highest point at the centre."),
    } as Step,
  ],
  segs: [],
  after: () => [
    {
      do: curvedShaping(F, raysFrom(F, [0.5, -0.25], between(48.19, 131.81, 12)), [{ tag: 'pose-arc', c: [0.5, -0.25], r: 0.75, from: 48.19, to: 131.81, mv: 'V' }]) as never[],
      say: bi("Согните лист по дуге долиной, сжимая её концы пальцами. Обе части листа выгнутся сами, нижняя в одну сторону, а верхняя в другую, и сгиб удержит этот изгиб. Тонкие прямые на схеме показывают, вдоль каких линий бумага изгибается по обе стороны от дуги; их не продавливают, они появляются сами.", "Bend the sheet along the arc as a valley, pinching its ends. Both parts of the sheet curve by themselves, the lower one one way and the upper one the other, and the crease holds the bend. The thin straight lines on the diagram show where the paper bends on both sides of the arc; do not crease them, they appear by themselves."),
      check: bi("Лист больше не лежит плоско: он изогнут вдоль линий сгиба и сам держит форму.", "The sheet no longer lies flat: it is curved along the creases and keeps its shape by itself."),
    } as Step,
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.75 }], view: { yaw: 30, pitch: 30 } },
  silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]],
});
