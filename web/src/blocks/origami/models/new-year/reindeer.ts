// Deer head from the bird base, a course design of package P2 (module 4): the two
// narrowed lower flaps become the antlers, the upper diamond becomes the face.
// Checked with the fold kernel (silhouette below is the kernel's own outline).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const reindeer: ModelDef = {
  id: 'origami.model.reindeer',
  title: bi('Голова оленя', 'Deer head'),
  blurb: bi(
    'Голова северного оленя из базовой формы «птица»: две узкие ножки формы расходятся ветвистыми рогами, а верхний ромб становится длинной мордой.',
    'A reindeer head from the bird base: the two narrow lower flaps spread out as branching antlers, and the upper diamond becomes the long face.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Модель придумана для курса как продолжение цапли: те же узкие ножки птицы выворачиваются в стороны и становятся рогами.',
      'Designed for the course as a sequel to the heron: the same narrow flaps of the bird base are reversed outwards and become antlers.',
    ),
    sources: [],
  },
  designNote: bi(
    'Голова строится на базовой форме «птица». Обе нижние ножки сужаются вдвое, как у цапли, а потом выворачиваются обратной складкой внутрь в стороны под углом 25 градусов к средней линии; после поворота модели вверх ногами они становятся рогами, а верхний ромб с двумя лепестками становится мордой. Вторая пара обратных складок отгибает кончики рогов вверх, и у каждого рога появляется отросток, а сгиб горой притупляет конец морды. Предыдущий вариант, сложенный из «воздушного змея», на проверке читался как щит или сова, потому что рога лежали поверх головы и не выходили за её край. Перед выпуском модель сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент по правам.',
    'The head is built on the bird base. Both lower flaps are narrowed by half, as for the heron, and then inside-reversed out to the sides at 25 degrees to the centre line; once the model is turned upside down they become the antlers, and the upper diamond with its two petals becomes the face. A second pair of reverse folds bends the antler tips upwards, so each antler gets a branch, and a mountain fold blunts the end of the face. The previous version, folded from a kite, read as a shield or an owl in review, because the antlers lay over the head and did not reach past its edge. Before release the model is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year',
    tags: ['deer', 'reindeer', 'animal', 'character'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.bird'],
    techniques: ['origami.inside-reverse', 'origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.brown', back: 'paper.white', kinds: ['kami', 'kraft'] },
  difficulty: 3,
  minutes: 12,
  steps: [
    use('origami.base.bird'),
    { do: [
        valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ], say: bi('Положите базовую форму «птица» открытым концом вниз. Сложите нижние края двух передних слоёв к средней линии: сначала правый край, затем левый.', 'Lay the bird base with its open end down. Fold the lower edges of the two front layers to the centre line, first the right edge, then the left.'), check: bi('Нижняя половина модели спереди стала вдвое уже, а верхний ромб остался прежним.', 'The lower half is now half as wide at the front, and the upper diamond has not changed.') },
    { do: [
        turnOver({ axis: 'vertical' }),
      ], say: bi('Переверните модель.', 'Turn the model over.'), check: bi('Сверху теперь другая сторона, и её нижняя половина ещё широкая.', 'The other side is now on top, and its lower half is still wide.') },
    { do: [
        valley({ line: O2(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ], say: bi('Сложите так же нижние края слоёв этой стороны к средней линии.', 'Fold the lower edges of the layers on this side to the centre line in the same way.'), check: bi('Обе нижние ножки стали узкими с двух сторон, а верхний ромб остался прежним.', 'Both lower flaps are narrow on both sides, and the upper diamond has not changed.') },
    { do: [
        turnOver({ axis: 'vertical' }),
      ], say: bi('Переверните модель обратно.', 'Turn the model back over.'), check: bi('Сверху снова та сторона, с которой вы начинали.', 'The side you started with is on top again.') },
    { do: [
        insideReverse({ line: L.now([0.6726, -0.5863], [-0.1726, 1.2263]), moving: P.corner('tr') }),
      ], say: bi('Выверните правую узкую ножку обратной складкой внутрь так, чтобы она отошла вправо и вниз под острым углом к средней линии. Сгиб начинается чуть ниже боковых углов ромба.', 'Inside-reverse fold the right narrow flap so that it swings out to the right and down at a sharp angle to the centre line. The fold starts just below the side corners of the diamond.'), check: bi('Правая ножка торчит вправо вниз, а у её основания складка одинакова спереди и сзади.', 'The right flap sticks out down and to the right, and the crease at its base is the same at the front and at the back.') },
    { do: [
        insideReverse({ line: L.now([-0.1726, -0.5863], [0.6726, 1.2263]), moving: P.corner('bl') }),
      ], say: bi('Так же выверните левую ножку влево и вниз, под тем же углом.', 'Reverse the left flap out to the left and down in the same way, at the same angle.'), check: bi('Две ножки расходятся вниз симметрично, как перевёрнутая буква V.', 'The two flaps spread downwards symmetrically, like an upside-down letter V.') },
    { do: [rotate({ deg: 180 })], say: bi('Поверните модель вверх ногами. Разведённые ножки стали рогами, а верхний ромб, который теперь смотрит острым концом вниз, стал мордой оленя.', 'Turn the model upside down. The spread flaps are now the antlers, and the diamond, which now points down, is the deer’s face.') },
    { do: [insideReverse({ line: L.now([0.2828, 0.3952], [-0.2248, 1.2568]), moving: P.corner('tr') }), insideReverse({ line: L.now([0.2172, 0.3952], [0.7248, 1.2568]), moving: P.corner('bl') })], say: bi('Выверните кончик каждого рога обратной складкой внутрь так, чтобы он смотрел вверх. Сгиб проходит примерно на трети длины рога от его конца.', 'Inside-reverse fold the tip of each antler so that it points up. The fold runs about a third of the antler’s length from its end.'), check: bi('Каждый рог изогнулся: сначала идёт в сторону, а потом его кончик поднимается вверх, как отросток.', 'Each antler now bends: it first runs out to the side, and then its tip rises upwards like a branch.') },
    { do: [mountain({ line: L.now([0, 0.18], [0.5, 0.18]), moving: P.now(0.25, 0.08), layers: 'all' })], say: bi('Отогните острый конец морды горой назад по горизонтальной линии, чтобы морда стала короче и тупее.', 'Mountain-fold the sharp end of the face behind along a horizontal line, so that the face becomes shorter and blunter.'), check: bi('Морда кончается ровным краем, а над ней расходятся два рога. Голову оленя видно без подписи.', 'The face ends in a straight edge, with the two antlers spreading above it. It is clearly a deer head.') },
  ],
  expect: {
    flat: { silhouette: [[0.3222, 0.6848], [0.4519, 0.7936], [0.4829, 0.8462], [0.4825, 0.9506], [0.4597, 0.8335], [0.3091, 0.7508], [0.25, 0.6242], [0.1909, 0.7508], [0.0403, 0.8335], [0.0175, 0.9506], [0.0171, 0.8462], [0.0481, 0.7936], [0.1778, 0.6848], [0.1156, 0.3722], [0.1952, 0.18], [0.3048, 0.18], [0.3844, 0.3722]], tol: 0.01 },
  },
};
