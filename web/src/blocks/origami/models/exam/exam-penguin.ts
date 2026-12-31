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
    'Пингвин в профиль из воздушного змея: чёрные клапаны дают спину и голову, острый кончик загибается вперёд клювом, а широкий конец утоплен внутрь, чтобы пингвин стоял.',
    'A penguin in profile from a kite: the black flaps give the back and the head, the sharp tip folds forward as the beak, and the wide end is sunk inside so that the penguin stands.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от базовой формы «воздушный змей», сложенной пополам по оси: острый угол даёт голову и клюв, а широкий конец утоплен обратной складкой внутрь и даёт ровный низ. В первом варианте пингвин смотрел на зрителя спереди и лежал по диагонали, и при слепой проверке по картинке его не узнали. Теперь он стоит в профиль, с клювом и с белым треугольником у низа. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the kite base folded in half along its axis: the sharp corner gives the head and the beak, and the wide end is sunk with an inside reverse fold into a straight bottom. The first version faced the viewer and lay diagonally, and a blind check of its picture did not recognise it. It now stands in profile, with a beak and a white triangle at the bottom. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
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
        'Положите лист белой стороной вверх. Сложите его пополам по диагонали, совместив левый верхний угол с правым нижним, и разверните: складка от левого нижнего угла к правому верхнему станет осью пингвина.',
        'Lay the sheet white side up. Fold it in half along the diagonal, bringing the top left corner to the bottom right one, and unfold: the crease from the bottom left corner to the top right one is the penguin’s axis.',
      ),
      check: bi('Через лист проходит одна складка-долина от левого нижнего угла к правому верхнему.', 'One valley crease runs from the bottom left corner to the top right one.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
        valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
      ],
      say: bi(
        'Сложите долиной левый край к диагональной складке, а затем нижний край к ней же. Оба края сходятся на оси, и получается воздушный змей с чёрными клапанами.',
        'Valley-fold the left edge to the diagonal crease, then the bottom edge to it as well. The edges meet on the axis, and you get a kite with black flaps.',
      ),
      check: bi('Края клапанов лежат точно на оси, без щели и без нахлёста, а острый угол змея смотрит влево вниз.', 'The edges of the flaps lie on the axis with no gap and no overlap, and the sharp corner of the kite points to the bottom left.'),
      mistakes: [
        {
          do: [
            mountain({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
            mountain({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
          ],
          why: bi('Края ушли назад горой, поэтому чёрные клапаны оказались на обороте. Разверните оба клапана и сложите их к себе долиной.', 'The edges went behind as mountain folds, so the black flaps are on the back. Unfold both flaps and fold them towards you as valleys.'),
        },
        {
          do: [valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') })],
          why: bi('Сложен только один край, и змей вышел однобоким. Сложите к оси и нижний край.', 'Only one edge is folded, so the kite is lopsided. Fold the bottom edge to the axis as well.'),
        },
      ],
    },
    {
      do: [mountain({ line: AXIS, moving: P.mid('right') })],
      say: bi(
        'Сложите змея пополам по оси горой, убрав правую нижнюю половину назад. Чёрные клапаны остаются снаружи, а сложенная ось становится спиной пингвина.',
        'Mountain-fold the kite in half along its axis, taking the lower right half behind. The black flaps stay outside, and the folded axis becomes the penguin’s back.',
      ),
      check: bi('Половины змея совпали, снаружи видны чёрные клапаны, а у широкого конца остаётся белый треугольник.', 'The halves of the kite coincide, the black flaps are outside, and a white triangle stays at the wide end.'),
      mistakes: [
        {
          do: [valley({ line: AXIS, moving: P.mid('right') })],
          why: bi('Змей сложен долиной, и чёрные клапаны ушли внутрь: снаружи белая изнанка. Разверните и сложите горой.', 'The kite is folded as a valley, so the black flaps went inside and the white back shows. Unfold and fold it as a mountain.'),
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
        'Сложите острый кончик через все слои долиной вверх по горизонтальной линии чуть выше кончика. Кончик выходит за передний край и становится клювом, а место сгиба становится макушкой.',
        'Valley-fold the sharp tip up through all layers along a horizontal line just above the tip. The tip sticks out past the front edge and becomes the beak, and the fold becomes the top of the head.',
      ),
      check: bi('Кончик торчит вперёд за край фигуры, а не лежит на ней.', 'The tip sticks out forward past the edge of the figure instead of lying on it.'),
      mistakes: [
        {
          do: [valley({ line: L.through(P.paper(0.12, 0.3), P.paper(0.21, 0.21)), moving: P.corner('bl'), layers: 'all' })],
          why: bi('Линия прошла поперёк оси, и кончик лёг на тело, не выйдя за край: клюва не видно. Линия клюва горизонтальна.', 'The line runs across the axis, so the tip lies on the body without sticking out and no beak shows. The beak line is horizontal.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: FEET, moving: P.corner('tr') })],
      say: bi(
        'Утопите широкий конец внутрь обратной складкой по линии поперёк оси: раскройте половины, продавите угол между ними и снова сложите. Снизу получится ровный край, на котором пингвин стоит.',
        'Inside-reverse-fold the wide end along a line across the axis: open the halves, push the corner in between them and close them again. This gives a straight bottom edge for the penguin to stand on.',
      ),
      check: bi('Широкий конец спрятан между половинами, и снизу ровный короткий край.', 'The wide end is hidden between the halves, and there is a short straight edge at the bottom.'),
    },
    { do: [rotate({ deg: -135 })], say: bi('Поставьте пингвина: клюв наверху смотрит вправо, чёрная спина слева, а белый треугольник внизу.', 'Stand the penguin up: the beak at the top points right, the black back is on the left, and the white triangle is at the bottom.') },
  ],
  // The outline after the turn, read from the engine and compared with the picture.
  expect: {
    flat: { silhouette: [[0.4073, 1.1412], [0.341, 1.075], [0.341, 0.0567], [0.5107, 0.0567], [0.7552, 0.3012], [0.4347, 1.075], [0.5673, 1.075]], tol: 0.01 },
  },
};
