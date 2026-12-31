// A simple fish: the top and bottom corners of the diamond folded to the
// centre give a long six-sided body, the body is folded in half, and the tail
// rises with an inside reverse fold. Gilad's database lists a traditional
// fish; no earlier source is given here.
//
// Frame after the 45° turn: the corners fold to the centre along y = 0.8536
// and y = 0.1464; the bottom half goes behind along y = 0.5, which becomes
// the belly. The tail reverses along the line from (0.6, 0.5) at 20° and
// its point ends at (1.0651, 0.8902).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, rotate, tag, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const TAIL = L.now([0.6, 0.5], [1.53969, 0.84202]);

export const diamondFish: ModelDef = {
  id: 'origami.model.diamond-fish',
  title: bi('Рыбка из ромба', 'Diamond fish'),
  blurb: bi('Простая рыбка с длинным телом и поднятым хвостом, которая складывается за шесть шагов.', 'A simple fish with a long body and a raised tail, folded in six steps.'),
  origin: traditional('База Гилада Ахарони отмечает простую рыбку как традиционную модель.', 'Gilad Aharoni’s database marks the simple fish as a traditional model.', []),
  catalog: { category: 'traditional', tags: ['fish', 'sea', 'animal'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.orange', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат цветной стороной вверх и поверните его углом к себе.', 'Lay the square coloured side up and turn it with a corner towards you.']),
    st(
      foldUnfold({ line: L.diag('b'), moving: P.corner('tr') }),
      ['Сложите лист пополам от верхнего угла к нижнему и разверните.', 'Fold the sheet in half, top corner to bottom corner, and unfold.'],
      ['Поперёк листа осталась горизонтальная линия сгиба, которая соединяет левый и правый углы.', 'A horizontal crease now runs across the sheet and joins the left and right corners.'],
    ),
    st(
      valley({ line: L.through(P.paper(0.5, 1), P.paper(1, 0.5)), moving: P.corner('tr') }),
      ['Сложите верхний угол вниз так, чтобы он коснулся середины линии сгиба.', 'Fold the top corner down so that it touches the middle of the crease.'],
      ['Верх листа стал ровным краем, а угол лёг в центр.', 'The top of the sheet is now a straight edge, and the corner lies at the centre.'],
      [[valley({ line: L.through(P.paper(0.6, 1), P.paper(1, 0.6)), moving: P.corner('tr') }), 'Угол не дошёл до центра, и тело рыбки получится выше и короче. Кончик угла должен лечь точно на середину линии сгиба.', 'The corner stopped short of the centre, and the fish’s body will come out taller and shorter. The tip must lie exactly on the middle of the crease.']],
    ),
    st(
      valley({ line: L.through(P.paper(0, 0.5), P.paper(0.5, 0)), moving: P.corner('bl') }),
      ['Так же сложите нижний угол вверх к центру, чтобы получился длинный шестиугольник.', 'Fold the bottom corner up to the centre the same way to make a long hexagon.'],
      ['Оба угла встретились в центре, а слева и справа остались острые концы.', 'Both corners meet at the centre, and sharp ends remain on the left and on the right.'],
    ),
    st(
      mountain({ line: L.diag('b'), moving: P.now(0.5, 0.3), layers: 'all' }),
      ['Сложите модель пополам горой по горизонтальной линии, чтобы нижняя половина ушла назад.', 'Mountain fold the model in half along the horizontal crease so that the lower half goes behind.'],
      ['Сгиб проходит внизу и станет брюхом рыбки, а левый острый конец станет её носом.', 'The fold runs along the bottom and becomes the fish’s belly, and the sharp left end becomes its nose.'],
    ),
    st(
      [tag('tail', { flapAt: P.now(1.19, 0.501) }), insideReverse({ flap: 'tail', line: TAIL, moving: P.now(1.19, 0.501) })],
      ['Поднимите правый острый конец внутренней обратной складкой, чтобы получился хвост.', 'Raise the sharp right end with an inside reverse fold to make the tail.'],
      ['Хвост поднят вверх и вправо и стоит между половинами тела.', 'The tail points up and to the right and stands between the halves of the body.'],
      [[[tag('tail', { flapAt: P.now(1.19, 0.501) }), insideReverse({ flap: 'tail', line: L.now([0.85, 0.5], [1.78969, 0.84202]), moving: P.now(1.19, 0.501) })], 'Складка прошла слишком близко к кончику, и хвост вышел маленьким и почти не поднялся над спиной. Линия складки должна начинаться ближе к середине брюшка.', 'The fold went too close to the point, and the tail came out small and barely rises above the back. The fold line should start nearer the middle of the belly.']],
    ),
  ],
  final: { view: { yaw: 20, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.1465, 0.8536], [0.8535, 0.8536], [0.9301, 0.777], [1.0651, 0.8902], [1.0451, 0.662], [0.6, 0.5], [-0.2071, 0.5]], tol: 0.01 },
  },
};
