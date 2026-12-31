// Seal (seal): package P5, category animals. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, outsideReverse } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { KITE, KITE_HALF, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');

export const seal: ModelDef = {
  id: 'origami.model.seal',
  title: bi('Тюлень', 'Seal'),
  blurb: bi('Тюлень с короткой поднятой шеей, лежащий на льдине.', 'A seal with a short raised neck, lying on an ice floe.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['seal', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.grey'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote(
    'Модель придумана для курса: воздушный змей пополам, короткая шея поднята назад и загнута вперёд, хвостовой конец утоплен. Модель выросла из традиционного простого кита: тот же воздушный змей пополам, но острый конец стал шеей, а не хвостом.',
    'Designed for the course: a kite base in half, a short neck raised backward and bent forward, and the tail end sunk. The model grew out of the traditional simple whale: the same kite base in half, but the sharp end becomes the neck rather than the tail.',
  ),
  steps: [
    ...KITE,
    KITE_HALF,
    {
      do: [outsideReverse({ line: O1(P.paper(0.7225, 0.2819), P.paper(0.3581, 0.0497)), moving: BL })],
      say: bi('Оберните острый конец наружной обратной складкой вверх: получится короткая шея.', 'Outside-reverse fold the sharp end upward: this makes a short neck.'),
      check: bi('Шея наклонена назад и обнимает корпус снаружи.', 'The neck leans back and wraps the body from outside.'),
    },
    {
      do: [outsideReverse({ line: O1(P.paper(0.9352, 0.3396), P.paper(0.539, 0.0619)), moving: BL })],
      say: bi('Отогните кончик шеи вперёд наружной обратной складкой: это голова.', 'Outside-reverse fold the tip of the neck forward: this is the head.'),
      check: bi('Голова смотрит вперёд.', 'The head looks forward.'),
    },
    {
      do: [insideReverse({ line: O1(P.paper(0.935, 0.9188), P.paper(0.9885, 0.897)), moving: TR })],
      say: bi('Утопите задний верхний угол внутрь: так получаются ласты.', 'Inside-reverse fold the upper back corner: this makes the flippers.'),
      check: bi('Задний конец скошен с обеих сторон одинаково.', 'The back end is slanted the same on both sides.'),
    },
  ],
  expect: { flat: { silhouette: [[0.0730, 0.5000], [0.5933, 0.1685], [0.7929, 0.0858], [1.1310, 0.4239], [1.0989, 0.5000], [0.2316, 0.5000], [0.1928, 0.5356], [-0.0098, 0.6776], [-0.0936, 0.6850], [0.0126, 0.6296]] } },
};
