// Shared steps and fields of the `animals` category (package P5). Files whose
// name starts with an underscore hold helpers, not models. Every animal of
// the category is a course design built on a standard base: the kite base
// folded here from simple folds, or the preliminary and waterbomb bases of
// models/bases. The steps below are written once so that every model that
// starts the same way says it the same way.

import { bi, type Bi } from '../../../../core/i18n';
import type { OriginDef, PaperDef, StepDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

/** The kite base from three simple folds; its axis is diagonal a, its sharp point the corner bl. */
export const KITE: StepDef[] = [
  {
    do: [foldUnfold({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br'), as: 'valley' })],
    say: bi(
      'Положите квадрат белой стороной вверх, сложите его пополам по диагонали от левого нижнего угла к правому верхнему и разверните. Эта складка станет осью всей модели.',
      'Lay the square white side up, fold it in half along the diagonal from the bottom left corner to the top right one, and unfold. This crease becomes the axis of the whole model.',
    ),
    check: bi('Лист снова лежит плоско, и через него по диагонали проходит складка-долина.', 'The sheet lies flat again, with a valley crease running along its diagonal.'),
  },
  {
    do: [valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') })],
    say: bi(
      'Сложите нижний край к диагональной складке так, чтобы складка начиналась точно в левом нижнем углу.',
      'Fold the bottom edge to the diagonal crease so that the new crease starts exactly at the bottom left corner.',
    ),
    check: bi('Нижний край лежит вдоль диагонали без зазора, а правый нижний угол оказался на ней.', 'The bottom edge lies along the diagonal without a gap, and the bottom right corner has landed on it.'),
  },
  {
    do: [valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') })],
    say: bi(
      'Так же сложите левый край к диагонали. Получилась базовая форма «воздушный змей»: острый угол слева внизу и два цветных клапана, которые сходятся на оси.',
      'Fold the left edge to the diagonal in the same way. This is the kite base: a sharp point at the bottom left and two coloured flaps meeting on the axis.',
    ),
    check: bi('Два клапана встретились на диагонали встык, не заходя друг на друга.', 'The two flaps meet edge to edge on the diagonal without overlapping.'),
  },
];

/** Folds the kite in half along its axis with the flaps outside. */
export const KITE_HALF: StepDef = {
  do: [mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.mid('top'), layers: 'all' }), rotate({ deg: -45 })],
  say: bi(
    'Сложите змея пополам горой по оси, отводя верхнюю половину назад, и поверните его так, чтобы ось легла горизонтально, острым углом влево. Клапаны остаются снаружи, а ось становится спиной будущего животного.',
    'Mountain-fold the kite in half along its axis, taking the upper half behind, and turn it so that the axis lies horizontally with the sharp point on the left. The flaps stay outside, and the axis becomes the back of the animal.',
  ),
  check: bi('Половины совпали, и от острого угла до широкого конца тянется ровная линия спины.', 'The halves match, and a straight line of the back runs from the sharp point to the wide end.'),
};

/** The origin of a course design; the design note carries the method and the database check. */
export const courseOrigin = (ru: string, en: string): OriginDef => ({ kind: 'course', note: bi(ru, en), sources: ['gilad-database'] });

/** The square of the category: kami by default, wet-folding papers where the model needs them. */
export const square = (front: string, kinds: PaperDef['kinds'] = ['kami'], sizeCm: [number, number] = [15, 25], back = 'paper.white'): PaperDef => ({ shape: 'square', sizeCm, front, back, kinds });

/** The sentence of every design note that says how the model was checked against Gilad Aharoni's database. */
const GILAD_CHECK: Bi = bi(
  'Перед выпуском модели с тем же животным искали в указателе базы Гилада Аарони (giladorigami.com), и среди найденных записей не оказалось авторской модели, совпадающей с этой по описанию.',
  'Before release, models of the same animal were looked up in the index of Gilad Aharoni’s database (giladorigami.com), and none of the entries found describes a designer’s model that matches this one.',
);

/** For the heads folded from a triangle: the move itself is the traditional animal face. */
export const FACE_TRADITION: Bi = bi(
  'Сам приём, при котором голову складывают из квадрата, сложенного треугольником, и загибают от макушки уши, принадлежит традиции: так устроены мордочки собаки, кошки и кролика, которые база Гилада Аарони числит традиционными.',
  'The move itself, a head folded from a square doubled into a triangle with the ears folded from the top, belongs to tradition: the dog, cat and rabbit faces that Gilad Aharoni’s database lists as traditional are made this way.',
);

export const designNote = (ru: string, en: string, face = false): Bi =>
  face ? bi(`${ru} ${FACE_TRADITION.ru} ${GILAD_CHECK.ru}`, `${en} ${FACE_TRADITION.en} ${GILAD_CHECK.en}`) : bi(`${ru} ${GILAD_CHECK.ru}`, `${en} ${GILAD_CHECK.en}`);

/** The square folded in half along diagonal a into a triangle: the long fold is the top of the head, corner tl the chin. */
export const TRIANGLE: StepDef = {
  do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br'), layers: 'all' }), rotate({ deg: 135 })],
  say: bi(
    'Положите квадрат белой стороной вверх и сложите его пополам по диагонали, перенося правый нижний угол на левый верхний. Поверните треугольник длинной складкой вверх: складка станет макушкой, а прямой угол внизу станет подбородком.',
    'Lay the square white side up and fold it in half along the diagonal, taking the bottom right corner onto the top left one. Turn the triangle with its long fold at the top: the fold becomes the top of the head, and the right angle at the bottom becomes the chin.',
  ),
  check: bi('Углы совпали, и края обоих слоёв лежат точно друг на друге.', 'The corners meet, and the edges of both layers lie exactly on top of each other.'),
};

/** The check sentence of the models redesigned in the second pass: Gilad Aharoni's site refuses automated requests, so the comparison is left to the manual check in a browser. */
const GILAD_PENDING: Bi = bi(
  'Сверить эту модель с базой Гилада Аарони во втором проходе не удалось: сайт отклоняет автоматические запросы, поэтому сравнение с авторскими моделями той же темы проводится вручную в браузере перед выпуском курса.',
  'This model could not be compared with Gilad Aharoni’s database in the second pass, because the site refuses automated requests; the comparison with designers’ models of the same subject is made by hand in a browser before the course is released.',
);

/** The design note of a model redesigned in the second pass. */
export const designNote2 = (ru: string, en: string, face = false): Bi =>
  face ? bi(`${ru} ${FACE_TRADITION.ru} ${GILAD_PENDING.ru}`, `${en} ${FACE_TRADITION.en} ${GILAD_PENDING.en}`) : bi(`${ru} ${GILAD_PENDING.ru}`, `${en} ${GILAD_PENDING.en}`);
