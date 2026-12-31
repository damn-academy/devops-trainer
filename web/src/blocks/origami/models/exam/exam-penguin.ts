// Exam model: a penguin in profile from a kite folded in half, with a beak and a sunk bottom.
// Hidden from the catalogue (R-P14-1); used by the part 1 exam and the final
// exam, part A (predict three steps in a row, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2, O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const AXIS = L.through(P.corner('bl'), P.corner('tr'));
// The beak line: horizontal in the folded frame, across the sharp end 0.16 above its tip.
const BEAK = L.through(P.paper(0.1, 0.16), P.paper(0.16, 0.16));
// The foot line: perpendicular to the axis, 0.17 of the axis short of the blunt end.
const FEET = L.through(P.paper(0.88, 0.88), P.paper(0.76, 1));

export const examPenguin: ModelDef = {
  id: 'origami.model.exam-penguin',
  title: bi('Пингвин из воздушного змея', 'Kite penguin'),
  blurb: bi(
    'Пингвин, сложенный из базовой формы «воздушный змей», стоит в профиль: чёрные клапаны дают спину и голову, острый кончик загибается вперёд клювом, а широкий конец вдавлен внутрь, чтобы пингвин стоял.',
    'A penguin folded from the kite base stands in profile: the black flaps give the back and the head, the sharp tip folds forward as the beak, and the wide end is sunk inside so that the penguin stands.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от базовой формы «воздушный змей», сложенной пополам по оси: острый угол даёт голову и клюв, а широкий конец вогнут внутрь обратной складкой и даёт ровный низ. Узнаваемым пингвина делают профиль с клювом и белый треугольник у низа. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Built from the kite base folded in half along its axis: the sharp corner gives the head and the beak, and the wide end is sunk with an inside reverse fold into a straight bottom. The profile with a beak and the white triangle at the bottom make the penguin recognisable. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'animals', hidden: true, tags: ['exam', 'penguin', 'bird', 'kite'], occasions: ['children'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.inside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], start: 'white-up', front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi(
        'Положите лист белой стороной вверх. Сложите его пополам по диагонали, совместив левый верхний угол с правым нижним, и разверните. Сгиб от левого нижнего угла к правому верхнему станет осью пингвина.',
        'Lay the sheet white side up. Fold it in half along the diagonal, bringing the top left corner to the bottom right one, and unfold. The crease from the bottom left corner to the top right one becomes the penguin’s axis.',
      ),
      check: bi('Через лист проходит один сгиб долиной от левого нижнего угла к правому верхнему.', 'One valley crease runs from the bottom left corner to the top right one.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
        valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
      ],
      say: bi(
        'Согните долиной левый край к диагональному сгибу, а затем так же согните нижний край. Оба края сойдутся на оси, и получится базовая форма «воздушный змей» с чёрными клапанами.',
        'Valley-fold the left edge to the diagonal crease, then the bottom edge to it as well. The edges meet on the axis, and you get a kite base with black flaps.',
      ),
      check: bi('Края клапанов лежат точно на оси, без щели и без нахлёста, а острый угол змея смотрит влево вниз.', 'The edges of the flaps lie on the axis with no gap and no overlap, and the sharp corner of the kite points to the bottom left.'),
      mistakes: [
        {
          do: [
            mountain({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
            mountain({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
          ],
          why: bi('Края согнуты назад, горой, поэтому чёрные клапаны оказались на обороте. Разверните оба клапана и сложите их долиной, поверх листа.', 'The edges are mountain-folded behind, so the black flaps are on the back. Unfold both flaps and valley-fold them over the top.'),
        },
        {
          do: [valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') })],
          why: bi('К оси сложен только один край, и змей вышел однобоким. Сложите к оси и нижний край.', 'Only one edge is folded to the axis, so the kite is lopsided. Fold the bottom edge to the axis as well.'),
        },
      ],
    },
    {
      do: [mountain({ line: AXIS, moving: P.mid('right') })],
      say: bi(
        'Согните змея пополам по оси горой, убрав правую нижнюю половину назад. Чёрные клапаны остаются снаружи, а сложенная ось становится спиной пингвина.',
        'Mountain-fold the kite in half along its axis, taking the lower right half behind. The black flaps stay outside, and the folded axis becomes the penguin’s back.',
      ),
      check: bi('Половины змея совпали, снаружи видны чёрные клапаны, а у широкого конца остаётся белый треугольник.', 'The halves of the kite coincide, the black flaps are outside, and a white triangle stays at the wide end.'),
      mistakes: [
        {
          do: [valley({ line: AXIS, moving: P.mid('right') })],
          why: bi('Змей сложен долиной, и чёрные клапаны ушли внутрь, поэтому снаружи видна белая изнанка. Разверните змея и согните его горой.', 'The kite is folded as a valley, so the black flaps went inside and the white back shows. Unfold it and mountain-fold it instead.'),
        },
        {
          do: [mountain({ line: O4(P.center(), AXIS), moving: P.corner('tr') })],
          why: bi('Змей сложен поперёк оси, и широкий конец лёг на острый. Сгибать нужно по самой оси.', 'The kite is folded across its axis, and the wide end lies on the sharp one. Fold along the axis itself.'),
        },
      ],
    },
    {
      do: [valley({ line: BEAK, moving: P.corner('bl'), layers: 'all' })],
      say: bi(
        'Согните острый кончик через все слои долиной вверх по горизонтальной линии чуть выше кончика. Кончик выходит за передний край и становится клювом, а место сгиба становится макушкой.',
        'Valley-fold the sharp tip up through all layers along a horizontal line just above the tip. The tip sticks out past the front edge and becomes the beak, and the fold becomes the top of the head.',
      ),
      check: bi('Кончик торчит вперёд за край фигуры, а не лежит на ней.', 'The tip sticks out forward past the edge of the figure instead of lying on it.'),
      mistakes: [
        {
          do: [valley({ line: L.through(P.paper(0.12, 0.3), P.paper(0.21, 0.21)), moving: P.corner('bl'), layers: 'all' })],
          why: bi('Линия прошла поперёк оси, и кончик лёг на тело, не выйдя за край, и клюва не видно. Линия клюва должна быть горизонтальной.', 'The line runs across the axis, so the tip lies on the body without sticking out and no beak shows. The beak line must be horizontal.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: FEET, moving: P.corner('tr') })],
      say: bi(
        'Вогните широкий конец внутрь обратной складкой по линии поперёк оси: раскройте половины, вдавите угол между ними и снова сложите модель. Снизу получится ровный край, на котором пингвин стоит.',
        'Inside-reverse-fold the wide end along a line across the axis: open the halves, push the corner in between them and close them again. This gives a straight bottom edge for the penguin to stand on.',
      ),
      check: bi('Широкий конец спрятан между половинами, а снизу получился короткий ровный край.', 'The wide end is hidden between the halves, and there is a short straight edge at the bottom.'),
    },
    { do: [rotate({ deg: -135 })], say: bi('Поставьте пингвина: клюв наверху смотрит вправо, чёрная спина слева, а белый треугольник внизу.', 'Stand the penguin up: the beak at the top points right, the black back is on the left, and the white triangle is at the bottom.') },
  ],
  // The outline after the turn, read from the engine and compared with the picture.
  expect: {
    flat: { silhouette: [[0.4073, 1.1412], [0.341, 1.075], [0.341, 0.0567], [0.5107, 0.0567], [0.7552, 0.3012], [0.4347, 1.075], [0.5673, 1.075]], tol: 0.01 },
  },
};
