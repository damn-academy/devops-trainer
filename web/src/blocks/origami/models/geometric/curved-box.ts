// Model «Кривая коробочка» (Curved box), category `geometric`, package P8.
// A curved-crease model: the creases are scored, not folded flat (R-P8-3), and
// the final shape comes from the solver (`final.shaping` kind `sim`, R-P8-4).
// The flat state the fold test compares is the scored sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, squareFrame, scoreArc, type Step } from '../tessellations/cp-lib';

export const curvedBox: ModelDef = cpModel({
  slug: 'curved-box',
  title: bi("Кривая коробочка", "Curved box"),
  blurb: bi("Квадрат с четырьмя дугами от угла к углу: стенки поднимаются вдоль дуг, и лист становится чашей с выгнутыми краями.", "A square with four arcs from corner to corner: the walls rise along the arcs, and the sheet becomes a dish with curved rims."),
  origin: { kind: 'course', note: bi("Модель придумана для курса: четыре одинаковые дуги-долины соединяют соседние углы квадрата.", "Designed for the course: four equal valley arcs join neighbouring corners of the square."), sources: ["curved-crease-2008"] },
  catalog: { category: 'geometric', tags: ["curved", "dish", "box"], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.curved-crease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 30,
  frame: squareFrame(),
  precrease: (book) => [
    {
      do: [[0.5, -0.7583, 56.60, 123.40], [1.7583, 0.5, 146.60, 213.40], [0.5, 1.7583, 236.60, 303.40], [-0.7583, 0.5, -33.40, 33.40]].map(([x, y, from, to], i) => scoreArc(book, `arc${i + 1}`, [x, y], 0.9083, from, to, 'V')),
      say: bi("Продавите четыре дуги, каждая от угла листа к соседнему углу. Дуга прогибается внутрь листа так, что её середина отстоит от края на 0,15 стороны; удобнее всего обвести один картонный шаблон четыре раза, поворачивая его на четверть оборота.", "Score four arcs, each from a corner of the sheet to the next corner. Each arc bows into the sheet so that its middle lies 0.15 of the side from the edge; it is easiest to trace one cardboard template four times, turning it a quarter of a revolution each time."),
      check: bi("Четыре одинаковые дуги сходятся в углах листа и вместе образуют выпуклый «подушечный» квадрат в середине.", "Four equal arcs meet at the corners of the sheet and together outline a pillow-shaped square in the middle."),
    } as Step,
  ],
  segs: [],
  after: () => [
    {
      do: [],
      say: bi("Согните каждую дугу долиной, поднимая край листа: сначала немного все четыре, потом сильнее. Края встанут выгнутыми стенками, середина слегка прогнётся, и получится чаша с четырьмя лепестками.", "Bend each arc as a valley, lifting the edge of the sheet: first all four a little, then more. The edges stand up as curved walls, the middle sags slightly, and you get a dish with four petals."),
      check: bi("Лист больше не лежит плоско: он изогнут вдоль складок и держит форму сам.", "The sheet no longer lies flat: it is curved along the creases and keeps its shape by itself."),
    } as Step,
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.6 }], view: { yaw: 30, pitch: 30 } } as ModelDef['final'],
  silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]],
  designNote: bi("Модель спроектирована пакетом P8 по свойству кривой складки: полоса между краем листа и дугой не может остаться плоской, когда дугу сгибают, и поднимается выгнутой стенкой. Четыре одинаковые дуги с общими концами в углах дают симметричную чашу без разрезов и клея. База Гилада Аарони (giladorigami.com) проверена 31.12.2026: совпадающей модели не найдено; ближайшая похожая, Curvy Bowl Дэвида Митчелла, складывается иначе, загибанием углов к центру.", "Designed by package P8 from a property of curved creases: the strip between the edge of the sheet and the arc cannot stay flat when the arc is bent, so it rises as a curved wall. Four equal arcs with common ends at the corners give a symmetrical dish without cuts or glue. Gilad Aharoni's database (giladorigami.com) was checked on 31 December 2026: no identical model was found; the closest one, David Mitchell's Curvy Bowl, is folded differently, by folding the corners to the centre."),
});
