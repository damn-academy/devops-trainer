// Exam model: a resting heron from a kite folded in half; the neck and the head
// are two inside reverse folds. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (predict three steps; the inside reverse fold, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, valley } from '../../../../engine/fold/ops';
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
    'Цапля с поднятой шеей и опущенным к воде клювом: шея и голова получаются из одного острого угла двумя внутренними обратными складками.',
    'A heron with its neck raised and its bill lowered to the water: the neck and the head both come from one sharp corner with two inside reverse folds.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от базовой формы «воздушный змей», сложенной пополам: острый угол в 22,5° поднят внутренней обратной складкой по горизонтальной линии через центр листа и стал шеей, а кончик шеи второй обратной складкой опущен вниз и стал головой. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Built from the kite base folded in half: the 22.5° corner is raised with an inside reverse fold along the horizontal through the centre of the sheet and becomes the neck, and a second inside reverse fold lowers the tip of the neck as the head. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'birds', hidden: true, tags: ['exam', 'heron', 'bird', 'water'], occasions: [],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.mountain', 'origami.inside-reverse'],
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
      check: bi('Через лист проходит один сгиб долиной от левого нижнего угла к правому верхнему.', 'One valley crease runs from the bottom left corner to the top right one.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
        valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
      ],
      say: bi(
        'Согните левый и нижний края долиной к диагональному сгибу, и получится базовая форма «воздушный змей» с острым углом слева внизу.',
        'Valley-fold the left and bottom edges to the diagonal crease to get a kite base with its sharp corner at the bottom left.',
      ),
      check: bi('Края клапанов лежат точно на оси, а острый угол змея смотрит влево вниз.', 'The edges of the flaps lie exactly on the axis, and the sharp corner of the kite points to the bottom left.'),
      mistakes: [
        {
          do: [valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') })],
          why: bi('К оси сложен только нижний край. Сложите к оси и левый край, иначе у цапли не будет ровной шеи.', 'Only the bottom edge is folded to the axis. Fold the left edge to the axis too, or the heron will not get a straight neck.'),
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
        'Согните змея пополам по оси горой, убрав нижнюю половину назад. Острый угол слева станет шеей, а сложенная ось станет нижним краем тела.',
        'Mountain-fold the kite in half along its axis, taking the lower half behind. The sharp corner on the left becomes the neck, and the folded axis becomes the bottom edge of the body.',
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
      do: [insideReverse({ line: NECK_LINE, moving: P.corner('bl') })],
      say: bi(
        'Вогните острый угол внутрь обратной складкой по горизонтальной линии, которая проходит через центр листа. Угол уходит между слоями тела и выходит вверх, так что шея поднимается почти вертикально.',
        'Inside-reverse-fold the sharp corner along the horizontal line through the centre of the sheet. The corner goes between the layers of the body and comes out upwards, so the neck rises almost vertically.',
      ),
      check: bi('Шея стоит над телом, её кончик выше верхнего края тела, а слои шеи спрятаны между слоями тела.', 'The neck stands above the body, its tip is higher than the top edge of the body, and the layers of the neck are hidden between the layers of the body.'),
      mistakes: [
        {
          do: [insideReverse({ line: O1(P.now(0.35, 0.35), P.now(T * 0.35, 0.35)), moving: P.corner('bl') })],
          why: bi('Линия шеи взята ниже центра листа, и шея вышла короткой и толстой. Линия шеи должна проходить через центр листа.', 'The neck line is below the centre of the sheet, so the neck came out short and thick. The neck line must pass through the centre of the sheet.'),
        },
        {
          do: [insideReverse({ line: O4(P.center(), AXIS), moving: P.corner('bl') })],
          why: bi('Линия прошла поперёк оси, и угол ушёл внутрь тела целиком, не поднявшись над ним. Линия шеи должна быть горизонтальной и идти через центр листа к верхнему краю.', 'The line runs across the axis, so the corner went wholly inside the body without rising above it. The neck line must be horizontal and run through the centre of the sheet to the top edge.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: HEAD_LINE, moving: P.corner('bl') })],
      say: bi(
        'Вогните кончик шеи внутрь обратной складкой по горизонтальной линии на одной восьмой высоты шеи от вершины. Кончик опускается вниз и становится головой с клювом, направленным к воде.',
        'Inside-reverse-fold the tip of the neck along the horizontal line one eighth of its height below the top. The tip drops and becomes the head, its bill pointing at the water.',
      ),
      check: bi('Голова висит слева от шеи, клюв смотрит вниз, а верх головы образует короткий прямой край.', 'The head hangs to the left of the neck, the bill points down, and the top of the head forms a short straight edge.'),
      mistakes: [
        {
          do: [insideReverse({ line: O1(P.now(0.06, 0.94), P.now(T * 0.06, 0.94)), moving: P.corner('bl') })],
          why: bi('Линия взята у самой вершины, и голова вышла крошечной. Отмерьте от вершины одну восьмую высоты шеи.', 'The line is right at the top, so the head came out tiny. Measure one eighth of the neck’s height from its top.'),
        },
        {
          do: [insideReverse({ line: O1(P.now(1 / 4, 3 / 4), P.now(T / 4, 3 / 4)), moving: P.corner('bl') })],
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
