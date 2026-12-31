// Exam model: a resting heron from a kite folded in half; the neck and the head
// are two inside reverse folds. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (predict three steps; the inside reverse fold, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, outsideReverse, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const R2 = Math.SQRT2;
const T = R2 - 1;
const H = R2 / 2;
const AXIS = L.through(P.corner('bl'), P.corner('tr'));
// The neck line is horizontal through the centre of the sheet: it meets the kite's
// upper edge x = T·y at (T/2, 1/2).
const NECK_LINE = O1(P.center(), P.now(T / 2, 0.5));
// The head line is horizontal at y = 7/8 across the raised neck, whose edges are
// x = 1 − y (the folded axis) and x = T·(1 − y) (the reflected kite edge).
const HEAD_LINE = O1(P.now(1 / 8, 7 / 8), P.now(T / 8, 7 / 8));

export const examHeron: ModelDef = {
  id: 'origami.model.exam-heron',
  title: bi('Цапля', 'Heron'),
  blurb: bi(
    'Цапля с поднятой шеей и опущенным к воде клювом: обе части выходят из одного острого угла двумя обратными складками внутрь.',
    'A heron with its neck raised and its bill lowered to the water: both come out of one sharp corner with two inside reverse folds.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от воздушного змея, сложенного пополам: острый угол в 22,5° поднят обратной складкой внутрь по горизонтали через центр листа и стал шеей, а кончик шеи второй обратной складкой опущен вниз и стал головой. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a kite folded in half: the 22.5° corner is raised with an inside reverse fold along the horizontal through the centre of the sheet and becomes the neck, and a second inside reverse fold lowers the tip of the neck as the head. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'birds', hidden: true, tags: ['exam', 'heron', 'bird', 'water'], occasions: [],
    sheets: 1, bases: ['origami.kite-base'], techniques: ['origami.mountain', 'origami.inside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.grey', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi(
        'Положите лист белой стороной вверх, сложите его пополам по диагонали, совместив левый верхний угол с правым нижним, и разверните.',
        'Lay the sheet white side up, fold it in half along the diagonal, bringing the top left corner to the bottom right one, and unfold.',
      ),
      check: bi('Через лист проходит одна складка-долина от левого нижнего угла к правому верхнему.', 'One valley crease runs from the bottom left corner to the top right one.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
        valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
      ],
      say: bi(
        'Сложите левый и нижний края долиной к диагональной складке: получится воздушный змей с острым углом слева внизу.',
        'Valley-fold the left and bottom edges to the diagonal crease: you get a kite with its sharp corner at the bottom left.',
      ),
      check: bi('Края клапанов лежат точно на оси, а острый угол змея смотрит влево вниз.', 'The edges of the flaps lie exactly on the axis, and the sharp corner of the kite points to the bottom left.'),
      mistakes: [
        {
          do: [valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') })],
          why: bi('Сложен только нижний край. Сложите к оси и левый край, иначе у цапли не будет ровной шеи.', 'Only the bottom edge is folded. Fold the left edge to the axis too, or the heron will not get a straight neck.'),
        },
        {
          do: [
            valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }),
            valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
          ],
          why: bi('Углы сложены к центру, а не края к оси, и вышел квадрат с треугольниками вместо змея. Края складывают к диагонали так, чтобы они легли на неё всей длиной.', 'The corners went to the centre instead of the edges to the axis, giving a square with triangles instead of a kite. Fold the edges to the diagonal so that they lie along it over their whole length.'),
        },
      ],
    },
    {
      do: [mountain({ line: AXIS, moving: P.mid('right') })],
      say: bi(
        'Сложите змея пополам по оси горой, убрав нижнюю половину назад. Острый угол слева станет шеей, а сложенная ось нижним краем тела.',
        'Mountain-fold the kite in half along its axis, taking the lower half behind. The sharp corner on the left becomes the neck, and the folded axis the bottom edge of the body.',
      ),
      check: bi('Половины змея совпали, и перед вами узкий треугольник с острым углом слева внизу.', 'The halves of the kite coincide, and you see a narrow triangle with the sharp corner at the bottom left.'),
      mistakes: [
        {
          do: [mountain({ line: O4(P.center(), AXIS), moving: P.corner('tr') })],
          why: bi('Змей сложен поперёк оси, и тупой угол лёг на острый. Сложите его вдоль оси, чтобы шея осталась длинной.', 'The kite is folded across its axis, and the blunt corner lies on the sharp one. Fold it along the axis so that the neck stays long.'),
        },
      ],
    },
    {
      do: [tag('neck', { flapAt: P.corner('bl') }), insideReverse({ flap: 'neck', line: NECK_LINE })],
      say: bi(
        'Выверните острый угол внутрь по горизонтальной линии, проходящей через центр листа. Угол уходит между слоями тела и выходит вверх, так что шея поднимается почти вертикально.',
        'Inside-reverse-fold the sharp corner along the horizontal line through the centre of the sheet. The corner goes between the layers of the body and comes out upwards, so the neck rises almost vertically.',
      ),
      check: bi('Шея стоит над телом, её кончик выше верхнего края тела, а слои шеи спрятаны между слоями тела.', 'The neck stands above the body, its tip is higher than the top edge of the body, and the layers of the neck are hidden between the layers of the body.'),
      mistakes: [
        {
          do: [tag('neck', { flapAt: P.corner('bl') }), valley({ line: NECK_LINE, moving: P.corner('bl'), layers: 'all' })],
          why: bi('Угол поднят простой долиной и лёг на тело сверху. Контур тот же, но шея держится на одной складке и раскрывается; разверните её и вдавите между слоями.', 'The corner is raised with a plain valley fold and lies on top of the body. The outline is the same, but the neck hangs on a single fold and springs open; unfold it and push it between the layers.'),
        },
        {
          do: [tag('neck', { flapAt: P.corner('bl') }), insideReverse({ flap: 'neck', line: O4(P.center(), AXIS) })],
          why: bi('Линия прошла поперёк оси, и угол ушёл внутрь тела целиком, не поднявшись над ним. Линия шеи горизонтальна, она идёт через центр листа к верхнему краю.', 'The line runs across the axis, so the corner went wholly inside the body without rising above it. The neck line is horizontal: it runs through the centre of the sheet to the top edge.'),
        },
      ],
    },
    {
      do: [tag('head', { flapAt: P.corner('bl') }), insideReverse({ flap: 'head', line: HEAD_LINE })],
      say: bi(
        'Выверните кончик шеи внутрь по горизонтальной линии на одной восьмой её высоты от вершины. Кончик опускается вниз и становится головой с клювом, направленным к воде.',
        'Inside-reverse-fold the tip of the neck along the horizontal line one eighth of its height below the top. The tip drops and becomes the head, its bill pointing at the water.',
      ),
      check: bi('Голова висит слева от шеи, клюв смотрит вниз, а верх головы образует короткий прямой край.', 'The head hangs to the left of the neck, the bill points down, and the top of the head forms a short straight edge.'),
      mistakes: [
        {
          do: [tag('head', { flapAt: P.corner('bl') }), outsideReverse({ flap: 'head', line: HEAD_LINE })],
          why: bi('Кончик вывернут наружу и охватил шею снаружи. Голова в этой модели убирается между слоями шеи, поэтому выверните её внутрь.', 'The tip is reversed outward and wraps round the neck. In this model the head goes between the layers of the neck, so reverse it inward.'),
        },
        {
          do: [tag('head', { flapAt: P.corner('bl') }), insideReverse({ flap: 'head', line: O1(P.now(1 / 4, 3 / 4), P.now(T / 4, 3 / 4)) })],
          why: bi('Линия взята слишком низко, и голова вышла длиннее шеи. Отмерьте от вершины одну восьмую высоты шеи.', 'The line is too low, so the head is longer than the neck. Measure one eighth of the neck’s height from its top.'),
        },
      ],
    },
  ],
  // Silhouette by hand (checked with an independent polygon simulator). The kite
  // folded in half is the triangle (0,0), (T,1), (1,1). Step 4 reflects the part
  // below y = 1/2 across that line: the neck is (T/2,1/2), (1/2,1/2), (0,1). Step 5
  // reflects the part of the neck above y = 7/8, so the tip (0,1) lands on (0,3/4).
  // The neck's right edge x = 1 − y leaves the body edge x = T·y at
  // (1 − √2/2, √2/2); the head's edge x = y − 3/4 meets the neck's left edge at
  // y = (3/4 + T)/√2.
  expect: {
    flat: {
      silhouette: [
        [T / 2, 0.5], [0.5, 0.5], [1, 1], [T, 1], [1 - H, H], [1 / 8, 7 / 8], [T / 8, 7 / 8], [0, 3 / 4],
        [(0.75 + T) / R2 - 0.75, (0.75 + T) / R2],
      ],
      tol: 0.01,
    },
  },
};
