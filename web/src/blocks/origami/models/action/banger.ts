import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, tag, valley } from '../../../../engine/fold/ops';
import { O1, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The paper banger. A4 landscape ([0, √2] × [0, 1]). The inner pocket made by
// the four corner folds pops out with a bang when the model is swung down.

// After the lengthwise fold both ends of the crosswise crease lie on one
// point, so the crosswise line is re-made through two landmarks that no later
// fold moves: the centre of the sheet and the middle of the bottom edge.
const cross = L.through(P.center(), P.mid('bottom'));

export const banger: ModelDef = {
  id: 'origami.model.banger',
  title: bi('Хлопушка', 'Paper banger'),
  blurb: bi(
    'Треугольник из листа A4: если резко взмахнуть им сверху вниз, изнутри выскакивает карман и громко хлопает.',
    'A triangle from an A4 sheet: swing it down sharply, and a pocket shoots out from inside with a loud bang.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Хлопушку печатали в детских книгах по меньшей мере с 1840 года в Англии, затем в Германии, Испании, Японии и Америке; автор её неизвестен.',
      'The banger has been printed in children’s books since at least 1840 in England, and later in Germany, Spain, Japan and America; its author is unknown.',
    ),
    sources: ['pphp-banger', 'harbin-1956', 'action-origami-wiki'],
  },
  catalog: { category: 'action', tags: ['noise', 'classic', 'toy'], occasions: ['children', 'party', 'new-year'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.red', back: 'paper.white', kinds: ['printer'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' }),
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'mid' }),
      ],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам вдоль и разверните, затем сложите пополам поперёк и тоже разверните.',
        'Lay the sheet landscape. Fold it in half lengthwise and unfold, then fold it in half crosswise and unfold that too.',
      ),
      check: bi('Два намеченных сгиба крестом делят лист на четыре одинаковых прямоугольника.', 'A cross of two creases divides the sheet into four equal rectangles.'),
    },
    {
      do: [
        valley({ line: O5(P.corner('tl'), L.crease('axis'), P.mid('left'), 0), moving: P.corner('tl') }),
        valley({ line: O5(P.corner('bl'), L.crease('axis'), P.mid('left'), 1), moving: P.corner('bl') }),
        valley({ line: O5(P.corner('tr'), L.crease('axis'), P.mid('right'), 1), moving: P.corner('tr') }),
        valley({ line: O5(P.corner('br'), L.crease('axis'), P.mid('right'), 0), moving: P.corner('br') }),
      ],
      say: bi(
        'Загните все четыре угла к продольному сгибу так, чтобы каждый угол лёг на неё, а линия сгиба прошла через середину короткого края.',
        'Fold all four corners to the lengthwise crease so that each corner lands on it while the fold line passes through the middle of the short edge.',
      ),
      check: bi('Лист стал шестиугольником с острыми концами слева и справа, а загнутые углы сходятся на средней линии сгиба.', 'The sheet has become a hexagon pointed at the left and right ends, and the folded corners meet on the centre crease.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('top', 1, 4), P.mid('left')), moving: P.corner('tl') })],
          why: bi(
            'Угол не дошёл до средней линии сгиба. Карман внутри получится узким, и хлопушка будет хлопать тихо. Разверните угол и положите его на саму линию сгиба.',
            'The corner stops short of the centre crease. The pocket inside will be narrow and the bang weak. Unfold the corner and lay it on the crease.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.crease('axis'), moving: P.mid('top'), layers: 'all' })],
      say: bi('Сложите лист пополам по продольному сгибу, опустив верхнюю половину на нижнюю, так чтобы загнутые углы оказались внутри.', 'Fold the sheet in half along the lengthwise crease, bringing the top half down onto the bottom half so that the folded corners end up inside.'),
      check: bi('Получилась длинная трапеция, у которой длинная сторона лежит сверху, а короткая снизу.', 'You have a long trapezoid with the long side at the top and the short side at the bottom.'),
    },
    {
      do: [
        valley({ line: O5(P.mid('left'), cross, P.center(), 0), moving: P.mid('left'), layers: 'all', name: 'end-l' }),
        valley({ line: O5(P.mid('right'), cross, P.center(), 1), moving: P.mid('right'), layers: 'all', name: 'end-r' }),
      ],
      say: bi(
        'Опустите левую половину трапеции вниз так, чтобы её верхний край лёг вдоль поперечного сгиба. Так же опустите правую половину. Линии сгиба начинаются в середине верхнего края.',
        'Fold the left half of the trapezoid down so that its top edge lies along the crosswise crease. Fold the right half down the same way. Both fold lines start at the middle of the top edge.',
      ),
      check: bi('Модель стала похожа на квадрат, стоящий на углу, и обе половины сходятся на поперечном сгибе.', 'The model looks like a square standing on a corner, and both halves meet on the crosswise crease.'),
    },
    {
      do: [mountain({ line: cross, moving: P.now(0.4243, 0.0707), layers: 'all' }), tag('pocket-l', { flapAt: P.mid('left') })],
      say: bi(
        'Сложите модель пополам горой, назад, по поперечному сгибу, чтобы получился треугольник. Возьмите его за два острых угла, поднимите над головой и резко взмахните вниз: внутренний карман вылетит из длинной стороны и громко хлопнет.',
        'Mountain-fold the model in half backwards along the crosswise crease to make a triangle. Hold it by the two sharp corners, raise it above your head and swing it down sharply: the inner pocket shoots out of the long side with a loud bang.',
      ),
      check: bi('Хлопушка готова: получился треугольник с двумя острыми углами, за которые её держат.', 'The banger is ready: a triangle with two sharp corners to hold it by.'),
    },
  ],
  final: {
    // Mid-snap: the back half has swung out about its end fold and shows its white inside
    // beside the red triangle that the hand holds, as the pocket does when it bangs.
    shaping: [{ kind: 'hinge', crease: 'end-r', angle: 30 }],
    view: { yaw: 0, pitch: 15 },
    action: { kind: 'flap', frames: [] },
  },
  expect: {
    // Hand check: the trapezoid (0,.5)-(.5,0)-(.914,0)-(1.414,.5) folds its ends
    // down onto the crosswise line into a square standing on a corner, with the
    // diagonal √2/2; folding it in half gives a right isosceles triangle with
    // the hypotenuse √2/2 and legs 1/2.
    flat: { silhouette: [[0.5000, -0.1464], [0.5000, 0.3536], [0.7500, 0.1036]], tol: 0.01 },
  },
};
