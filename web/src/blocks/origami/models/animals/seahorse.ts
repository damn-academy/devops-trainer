// Seahorse (seahorse): pass 2 of the animals category. A kite narrowed a
// second time at both ends becomes a slim spindle; folded in half and stood
// upright, it gets a head with a long snout and a tail curled under the belly
// from three reverse folds. The L.now segments are in the frame of the step
// they belong to (the spindle stands with its back on the left at x = 0.2226).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { KITE, courseOrigin, designNote2, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');
// The second narrowing: creases from the sharp corners at 11.25° to the axis.
const C = Math.cos((33.75 * Math.PI) / 180), S = Math.sin((33.75 * Math.PI) / 180);
const BACK = 0.2226;
const ray = (x: number, y: number, deg: number, len: number): [number, number] => [x + len * Math.cos((deg * Math.PI) / 180), y + len * Math.sin((deg * Math.PI) / 180)];
const HEAD = L.now([BACK, 1.3], ray(BACK, 1.3, 35, 0.3));
const TAIL = L.now([BACK, 0.55], ray(BACK, 0.55, -60, 0.3));
const CURL = L.now([0.4, 0.44], ray(0.4, 0.44, 30, 0.2));

export const seahorse: ModelDef = {
  id: 'origami.model.seahorse',
  title: bi('Морской конёк', 'Seahorse'),
  blurb: bi('Морской конёк стоит вертикально: голова с длинным рыльцем смотрит вперёд, а хвост подогнут под брюшко.', 'A seahorse stands upright: its head with a long snout looks forward, and its tail is curled under the belly.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['seahorse', 'sea', 'fish'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.ochre', ['kami'], [15, 25], 'paper.yellow'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Базовую форму «воздушный змей» сужают второй раз с обоих концов, сгибают пополам и ставят вертикально. Голова с рыльцем, подогнутый хвост и его завиток получаются тремя обратными складками, а место и наклон каждой линии подобраны так, чтобы силуэт напоминал морского конька.',
    'The kite base is narrowed a second time at both ends, folded in half and stood upright. The head with its snout, the tucked tail and its curl come from three reverse folds, and the place and slant of every line are chosen so that the silhouette resembles a seahorse.',
  ),
  steps: [
    ...KITE,
    {
      do: [
        valley({ line: O1(BL, P.paper(0.5 * C, 0.5 * S)), moving: P.paper(0.6, 0.27), layers: 'all' }),
        valley({ line: O1(BL, P.paper(0.5 * S, 0.5 * C)), moving: P.paper(0.27, 0.6), layers: 'all' }),
      ],
      say: bi(
        'Сузьте острый конец ещё раз: согните оба его края к оси вместе со всеми слоями. Новые сгибы начинаются в остром углу, и змей становится вдвое уже у этого конца.',
        'Narrow the sharp end once more: fold both of its edges to the axis together with every layer. The creases start at the sharp corner, and the kite becomes half as wide at this end.',
      ),
      check: bi('Острый конец стал тонкой иглой, и края снова сходятся на оси встык.', 'The sharp end has become a thin spike, and the edges meet on the axis again edge to edge.'),
    },
    {
      do: [
        valley({ line: O1(TR, P.paper(1 - 0.5 * C, 1 - 0.5 * S)), moving: P.paper(0.97, 0.85), layers: 'all' }),
        valley({ line: O1(TR, P.paper(1 - 0.5 * S, 1 - 0.5 * C)), moving: P.paper(0.85, 0.97), layers: 'all' }),
      ],
      say: bi(
        'Так же сузьте широкий конец: согните оба его края к оси так, чтобы сгибы начинались в тупом углу. Модель превратится в длинное узкое веретено.',
        'Narrow the wide end in the same way: fold both of its edges to the axis, starting the creases at the blunt corner. The result is a long, narrow spindle.',
      ),
      check: bi('Модель сужается к обоим концам, а самое широкое место осталось посередине.', 'The model tapers to both ends, and its widest point is in the middle.'),
    },
    {
      do: [mountain({ line: L.diag('a'), moving: P.paper(0.3, 0.6), layers: 'all' }), rotate({ deg: 90 })],
      say: bi(
        'Согните веретено пополам горой по оси, отведя одну половину назад, и поставьте его вертикально бывшим тупым концом вверх. Ровный сгиб слева станет спиной конька, а выпуклый край справа станет его брюшком.',
        'Mountain-fold the spindle in half along the axis, taking one half behind, and stand it upright with the former blunt end at the top. The straight fold on the left becomes the seahorse’s back, and the curved edge on the right becomes its belly.',
      ),
      check: bi('Половины совпали, слева идёт прямой сгиб, а справа край выгибается посередине.', 'The halves match, a straight fold runs on the left, and the edge on the right bulges in the middle.'),
    },
    {
      do: [insideReverse({ line: HEAD, moving: TR })],
      say: bi(
        'Вогните верхний конец вперёд внутренней обратной складкой: чуть раскройте половины, вдавите конец между ними по наклонной линии и снова сожмите половины. Конец ляжет почти горизонтально и станет головой с длинным рыльцем.',
        'Inside-reverse fold the top end forward: open the halves a little, push the end in between them along the slanted line and close them again. The end lies almost horizontally and becomes the head with a long snout.',
      ),
      check: bi('Рыльце смотрит вправо и чуть вниз, а его слои спрятаны между слоями шеи.', 'The snout points to the right and slightly down, and its layers are hidden between the layers of the neck.'),
    },
    {
      do: [outsideReverse({ line: TAIL, moving: BL })],
      say: bi(
        'Отогните нижний конец вперёд наружной обратной складкой: раскройте его слои и оберните их вокруг тела по линии, которая идёт от спины вниз и вперёд. Хвост уйдёт под брюшко.',
        'Outside-reverse fold the bottom end forward: open its layers and wrap them around the body along the line that runs from the back down and forward. The tail goes under the belly.',
      ),
      check: bi('Хвост направлен вниз и вперёд, под брюшко, а его слои обнимают тело снаружи.', 'The tail points down and forward, under the belly, and its layers wrap the body from outside.'),
    },
    {
      do: [insideReverse({ line: CURL, moving: BL })],
      say: bi(
        'Загните кончик хвоста вверх внутренней обратной складкой, вдавив его между слоями хвоста. Так хвост закручивается завитком, как у настоящего морского конька.',
        'Inside-reverse fold the tip of the tail upward, pushing it in between the layers of the tail. This curls the tail like a real seahorse’s.',
      ),
      check: bi('Кончик хвоста поднимается вверх, к брюшку, и хвост выглядит завитком.', 'The tip of the tail rises toward the belly, and the tail looks curled.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 0 } },
  expect: { flat: { silhouette: [[0.2226, 0.5501], [0.271, 0.4661], [0.3808, 0.4289], [0.4066, 0.4438], [0.4066, 0.5588], [0.3861, 0.4557], [0.281, 0.5163], [0.3632, 0.9297], [0.2987, 1.2541], [0.3085, 1.2687], [0.5391, 1.1848], [0.3307, 1.3757], [0.2226, 1.3]] } },
};
