// Dolphin (dolphin): package P5, category animals. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, outsideReverse, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { KITE, KITE_HALF, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl');

export const dolphin: ModelDef = {
  id: 'origami.model.dolphin',
  title: bi('Дельфин', 'Dolphin'),
  blurb: bi('Гибкий дельфин с изогнутым хвостом и острым рылом.', 'A sleek dolphin with a curved tail and a pointed snout.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['dolphin', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.grey'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote(
    'Модель придумана для курса: воздушный змей пополам, хвост поднят вперёд и загнут назад, а нижний передний угол утоплен, чтобы верхний стал рылом. Модель выросла из традиционного простого кита, но хвост поднят вперёд и загнут назад, а рыло получено утапливанием нижнего угла.',
    'Designed for the course: a kite base in half, the tail raised forward and bent back, and the lower front corner sunk so that the upper one becomes the snout. The model grew out of the traditional simple whale, but the tail is raised forward and bent back, and the snout comes from sinking the lower corner.',
  ),
  steps: [
    ...KITE,
    KITE_HALF,
    {
      do: [insideReverse({ line: O1(P.paper(0.4815, 0.1758), P.paper(0.3979, 0.031)), moving: BL })],
      say: bi('Выверните острый конец вверх и немного вперёд обратной складкой внутрь.', 'Inside-reverse fold the sharp end up and slightly forward.'),
      check: bi('Хвост наклонён в сторону головы.', 'The tail leans toward the head.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.4815, 0.1758), P.paper(0.3979, 0.031)), moving: BL })], why: bi('Конец согнут долиной только верхним слоем, а не вывернут между половинами: хвост раздвоился, и одна его половина лежит поверх корпуса.', 'The end is valley-folded through the top layer only instead of being reversed between the halves: the tail has split, and one half of it lies over the body.') }],
    },
    {
      do: [outsideReverse({ line: O1(P.paper(0.735, 0.2658), P.paper(0.6461, 0.0515)), moving: BL })],
      say: bi('Наружной обратной складкой отогните кончик хвоста назад: так хвост изгибается дугой.', 'Outside-reverse fold the tip of the tail backward, so that the tail bends in an arc.'),
      check: bi('Кончик хвоста смотрит назад.', 'The tip of the tail points back.'),
    },
    {
      do: [insideReverse({ line: O1(P.paper(0.8533, 0.321), P.paper(0.9701, 0.5855)), moving: P.paper(1, 0.4142) })],
      say: bi('Утопите нижний передний угол внутрь обратной складкой. Верхний угол остаётся острым и становится рылом.', 'Inside-reverse fold the lower front corner. The upper corner stays sharp and becomes the snout.'),
      check: bi('Спереди остался один острый угол, направленный вперёд.', 'One sharp corner pointing forward remains at the front.'),
    },
  ],
  expect: { flat: { silhouette: [[0.3196, 0.5000], [0.3432, 0.6794], [0.3153, 0.7467], [0.2233, 0.7712], [0.2969, 0.7148], [0.1729, 0.5000], [0.2923, 0.2931], [0.7929, 0.0858], [1.2071, 0.5000]] } },
};
