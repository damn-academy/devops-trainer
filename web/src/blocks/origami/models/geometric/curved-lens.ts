// Model «Линза из двух дуг» (Curved lens), category `geometric`, package P8.
// A curved-crease model: the creases are scored, not folded flat (R-P8-3), and
// the final shape comes from the solver (`final.shaping` kind `sim`, R-P8-4).
// The flat state the fold test compares is the scored sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { between, curvedShaping, raysFrom } from './curve-pose';
import { PAPER, squareFrame, scoreArc, type Step } from '../tessellations/cp-lib';

const F = squareFrame();

export const curvedLens: ModelDef = cpModel({
  slug: 'curved-lens',
  title: bi("Линза из двух дуг", "Curved lens"),
  blurb: bi("Две дуги соединяют противоположные углы квадрата и образуют линзу, и когда их сгибают, лист выгибается лодочкой.", "Two arcs join opposite corners of the square and form a lens: when they are folded, the sheet bends into a boat."),
  origin: { kind: 'mathematical', note: bi("Две выпуклые дуги между противоположными углами образуют линзу, и форму модели задаёт геометрия кривой складки. Первый узор из повторяющихся линз придумал Дэвид Хаффман в 1992 году, а в 2015 году Эрик и Мартин Демейны, Дукс Кошиц и Томохиро Тати доказали, что такой узор с любыми гладкими выпуклыми дугами без перегибов складывается без дополнительных сгибов.", "Two convex arcs between opposite corners form a lens, and the geometry of curved creases fixes the shape of the model. David Huffman invented the first pattern of repeating lenses in 1992, and in 2015 Erik and Martin Demaine, Duks Koschitz and Tomohiro Tachi proved that such a pattern with any smooth convex arcs without inflections folds with no additional creases."), sources: ["lens-2015", "curved-crease-2008"] },
  catalog: { category: 'geometric', tags: ["curved", "lens", "boat"], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.curved-crease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 30,
  frame: squareFrame(),
  precrease: (book) => [
    {
      do: [scoreArc(book, 'arc1', [1, 0], 1, 90, 180, 'V'), scoreArc(book, 'arc2', [0, 1], 1, 270, 360, 'V')],
      say: bi("Продавите две дуги из левого нижнего угла в правый верхний. Первую дугу проводят с центром в правом нижнем углу, а вторую с центром в левом верхнем углу, и радиус обеих равен стороне листа, поэтому дуги удобно провести циркулем из полоски картона длиной в сторону листа.", "Score two arcs from the bottom-left corner to the top-right one. The first arc is centred on the bottom-right corner and the second on the top-left one, and both have a radius equal to the side of the sheet, so a compass made of a cardboard strip as long as the side draws them easily."),
      check: bi("Две дуги сходятся в противоположных углах листа и вместе образуют линзу вдоль диагонали.", "Two arcs meet at opposite corners of the sheet and together outline a lens along the diagonal."),
    } as Step,
  ],
  segs: [],
  after: () => [
    {
      do: curvedShaping(F, [...raysFrom(F, [1, 0], between(90, 180, 10)), ...raysFrom(F, [0, 1], between(270, 360, 10))], [{ tag: 'pose-arc1', c: [1, 0], r: 1, from: 90, to: 180, mv: 'V' }, { tag: 'pose-arc2', c: [0, 1], r: 1, from: 270, to: 360, mv: 'V' }]) as never[],
      say: bi("Понемногу сгибайте обе дуги долиной, держа лист на весу и сводя навстречу друг другу углы листа, которые лежат за дугами. Не прижимайте бумагу к столу: середина линзы выгнется вдоль диагонали, части листа за дугами поднимутся, и модель станет похожа на лодочку. Тонкие прямые на схеме показывают, вдоль каких линий бумага изгибается между дугами; их не продавливают, они появляются сами.", "Fold both arcs as valleys a little at a time, in the air, bringing the corners beyond the arcs towards each other. Do not press the paper to the table: the middle of the lens bends along the diagonal, the parts beyond the arcs rise, and the model looks like a boat. The thin straight lines on the diagram show where the paper bends between the arcs; do not crease them, they appear by themselves."),
      check: bi("Лист больше не лежит плоско: он изогнут вдоль линий сгиба и сам держит форму.", "The sheet no longer lies flat: it is curved along the creases and keeps its shape by itself."),
    } as Step,
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.6 }], view: { yaw: 30, pitch: 30 } },
  silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]],
});
