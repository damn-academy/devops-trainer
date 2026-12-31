// Exam model: a penguin from a kite, folded from the flat sheet with simple folds.
// Hidden from the catalogue (R-P14-1); used by the part 1 exam and the final
// exam, part A (predict three steps in a row, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const R2 = Math.SQRT2;
const T = R2 - 1; // tan 22.5°
const AXIS = L.through(P.corner('bl'), P.corner('tr'));

export const examPenguin: ModelDef = {
  id: 'origami.model.exam-penguin',
  title: bi('Пингвин из воздушного змея', 'Kite penguin'),
  blurb: bi(
    'Пингвин из четырёх шагов: воздушный змей даёт белый живот, а сложенный вниз кончик превращается в белую мордочку на чёрной голове.',
    'A four-step penguin: the kite gives a white belly, and the tip folded down becomes a white face on a black head.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от базовой формы «воздушный змей» тремя простыми складками по опорным точкам: острый угол уходит назад и становится лапками, тупой угол сгибается к кончикам клапанов и даёт мордочку. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the kite base with three simple folds to landmarks: the sharp corner goes behind as the feet, and the blunt corner folds down to the tips of the flaps as the face. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'animals', hidden: true, tags: ['exam', 'penguin', 'bird', 'kite'], occasions: ['children'],
    sheets: 1, bases: ['origami.kite-base'], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], start: 'colour-up', front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi(
        'Положите лист чёрной стороной вверх. Сложите его пополам по диагонали, совместив левый верхний угол с правым нижним, и разверните: складка от левого нижнего угла к правому верхнему станет осью пингвина.',
        'Lay the sheet black side up. Fold it in half along the diagonal, bringing the top left corner to the bottom right one, and unfold: the crease from the bottom left corner to the top right one is the penguin’s axis.',
      ),
      check: bi('Через лист проходит одна складка-долина от левого нижнего угла к правому верхнему.', 'One valley crease runs from the bottom left corner to the top right one.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
        valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
      ],
      say: bi(
        'Сложите долиной левый край к диагональной складке, а затем нижний край к ней же. Оба края сходятся на оси, и получается воздушный змей, белая сторона которого видна на клапанах.',
        'Valley-fold the left edge to the diagonal crease, then the bottom edge to it as well. The edges meet on the axis, and you get a kite whose flaps show the white side.',
      ),
      check: bi('Края клапанов лежат точно на оси, без щели и без нахлёста, а острый угол змея смотрит влево вниз.', 'The edges of the flaps lie on the axis with no gap and no overlap, and the sharp corner of the kite points to the bottom left.'),
      mistakes: [
        {
          do: [
            mountain({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
            mountain({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
          ],
          why: bi('Края ушли назад горой, поэтому белый живот оказался на обороте. Разверните оба клапана и сложите их к себе долиной.', 'The edges went behind as mountain folds, so the white belly is on the back. Unfold both flaps and fold them towards you as valleys.'),
        },
        {
          do: [valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') })],
          why: bi('Сложен только один край, и змей вышел однобоким. Сложите к оси и нижний край.', 'Only one edge is folded, so the kite is lopsided. Fold the bottom edge to the axis as well.'),
        },
      ],
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') })],
      say: bi(
        'Отогните острый угол змея горой назад так, чтобы он лёг на середину листа с обратной стороны. Срезанный край внизу станет лапками, на которых пингвин стоит.',
        'Mountain-fold the sharp corner of the kite behind so that it lies on the centre of the sheet at the back. The cut-off edge at the bottom becomes the feet the penguin stands on.',
      ),
      check: bi('Снизу у фигуры прямой короткий край, перпендикулярный оси, а острого угла спереди не видно.', 'At the bottom the figure has a short straight edge perpendicular to the axis, and the sharp corner is not visible from the front.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') })],
          why: bi('Угол загнут вперёд долиной и лежит на животе чёрным треугольником. Разверните его и отогните назад.', 'The corner is folded forward as a valley and lies on the belly as a black triangle. Unfold it and fold it behind.'),
        },
        {
          do: [mountain({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl') })],
          why: bi('Линия сгиба прошла через центр листа, и пингвин потерял половину роста. Сгибать нужно так, чтобы угол лёг на центр, а не линия прошла через него.', 'The fold line went through the centre of the sheet, and the penguin lost half its height. Fold so that the corner lands on the centre, not so that the line passes through it.'),
        },
      ],
    },
    {
      do: [valley({ line: O2(P.corner('tr'), P.corner('tl')), moving: P.corner('tr') })],
      say: bi(
        'Сложите верхний угол долиной вниз до кончиков белых клапанов, которые сошлись на оси. Белая изнанка угла станет мордочкой на чёрной голове.',
        'Valley-fold the top corner down to the tips of the white flaps that met on the axis. The white back of the corner becomes a face on the black head.',
      ),
      check: bi('Кончик белого треугольника касается того места, где сходятся края клапанов, а над ним остаётся прямой верх головы.', 'The tip of the white triangle touches the point where the edges of the flaps meet, and a straight top of the head stays above it.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.corner('tr'), P.corner('tl')), moving: P.corner('tr') })],
          why: bi('Угол ушёл назад, и мордочки спереди нет. Разверните его и сложите к себе.', 'The corner went behind, so there is no face at the front. Unfold it and fold it towards you.'),
        },
        {
          do: [valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
          why: bi('Угол дотянут до центра листа, и голова закрыла живот. Опорная точка этого шага — кончики клапанов, а не центр.', 'The corner reaches the centre of the sheet, and the head covers the belly. The landmark of this step is the tips of the flaps, not the centre.'),
        },
      ],
    },
  ],
  // Silhouette by hand. The kite is (0,0), (1,T), (1,1), (T,1). Step 3 folds the
  // part below x + y = 1/2 behind; the line meets the kite's lower edges y = T·x and
  // x = T·y at (√2/4, (2−√2)/4) and its mirror, and the corner lands on (1/2,1/2),
  // inside. Step 4 folds (1,1) onto the flap tips (√2/2, √2/2): the line
  // x + y = 1 + √2/2 meets the edges x = 1 and y = 1 at (1, √2/2) and (√2/2, 1),
  // and the corner lands inside the body.
  expect: {
    flat: {
      silhouette: [[R2 / 4, (2 - R2) / 4], [1, T], [1, R2 / 2], [R2 / 2, 1], [T, 1], [(2 - R2) / 4, R2 / 4]],
      tol: 0.01,
    },
  },
};
