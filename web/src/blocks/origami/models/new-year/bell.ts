// Bell, a course design. Pass 2 redesign: the flat trapezoid read as a hat, so the bell
// now has a hanging loop on top, rounded shoulders, a white rim and a clapper below it.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const bell: ModelDef = {
  id: 'origami.model.bell',
  title: bi('Колокольчик', 'Bell'),
  blurb: bi(
    'Золотой колокольчик с петлёй для ёлки, белым ободком и язычком, который выглядывает из-под ободка. Всё складывается из одного квадрата, поставленного на угол.',
    'A gold bell with a loop for the tree, a white rim and a clapper peeping out below the rim. Everything is folded from one square standing on a corner.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса: ободок и язычок получаются из одного нижнего угла, а петля из верхнего.', 'Designed for the course: the rim and the clapper come from the bottom corner, and the loop from the top corner.'),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['bell', 'ornament', 'colour-change'],
    occasions: ['new-year', 'children', 'gift-wrap'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.rotate'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'foil'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  designNote: bi(
    'Колокольчик сложен из квадрата, поставленного на угол. Нижний угол поднимают по линии через середины двух сторон, и белая изнанка даёт ободок; кончик этого угла отгибают обратно вниз так, чтобы он вышел из-под ободка: это язычок. Бока уходят назад по линиям от середин сторон к отметкам четвертей, поэтому колокольчик вверху вдвое уже, чем внизу. Верхний угол отгибают назад к центру листа, а кончик его снова выводят над верхом, и получается петля. Опорные точки — середины и четверти сторон и центр; на глаз делаются только язычок и петля. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть колокольчики Таико Нивы, Норико Нагаты и Янни ван Схёйленбург. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям и описаниям; язычок из угла ободка и петля из верхнего угла придуманы для курса.',
    'The bell is folded from a square standing on a corner. The bottom corner is lifted along the line through the midpoints of two sides, and the white back gives the rim; the tip of this corner is turned back down so that it comes out below the rim, and this is the clapper. The sides go behind along lines from the midpoints of the sides to the quarter marks, so the bell is half as wide at the top as at the bottom. The top corner is folded behind to the centre of the sheet, and its tip is brought out above the top again, which makes the loop. The landmarks are the midpoints and quarter points of the sides and the centre; only the clapper and the loop are judged by eye. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists bells by Niwa Taiko, Nagata Noriko and Jannie van Schuylenburg. The database gives titles and sources rather than diagrams, so the comparison was made by title and description; the clapper from the corner of the rim and the loop from the top corner were designed for the course.',
  ),
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), as: 'valley' })],
      say: bi(
        'Положите квадрат золотой стороной вверх. Сложите его по диагонали от левого нижнего угла к правому верхнему и разверните: диагональ станет средней линией колокольчика.',
        'Lay the square gold side up. Fold it along the diagonal from the lower left corner to the upper right corner and unfold: the diagonal becomes the centre line of the bell.',
      ),
      check: bi('Через квадрат от угла к углу проходит одна складка.', 'One crease runs across the square from corner to corner.'),
    },
    {
      do: [valley({ line: O1(P.mid('left'), P.mid('bottom')), moving: P.corner('bl') })],
      say: bi(
        'Сложите левый нижний угол вверх по линии, которая соединяет середину левой стороны с серединой нижней. Угол ляжет в центр квадрата белой стороной вверх.',
        'Fold the lower left corner up along the line joining the middle of the left side with the middle of the bottom side. The corner lands on the centre of the square white side up.',
      ),
      check: bi('Внизу лежит белый треугольник, и его вершина касается центра квадрата.', 'A white triangle lies at the bottom, and its tip touches the centre of the square.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('left'), P.mid('bottom')), moving: P.corner('bl') })],
          why: bi('Угол отогнут назад, и белого ободка спереди не будет. Разверните угол и сложите его вперёд.', 'The corner was folded behind, so there will be no white rim at the front. Unfold the corner and fold it to the front.'),
        },
      ],
    },
    {
      do: [valley({ line: L.now([0, 0.7], [0.7, 0]), moving: P.corner('bl'), layers: 'top' })],
      say: bi(
        'Отогните вершину белого треугольника обратно вниз, так чтобы она вышла из-под нижнего сгиба примерно на сантиметр. Золотой кончик внизу станет язычком колокольчика, а по бокам от него останется белая полоса.',
        'Fold the tip of the white triangle back down so that it comes out below the lower fold by about a centimetre. The gold tip at the bottom becomes the clapper of the bell, and a white band is left on either side of it.',
      ),
      check: bi(
        'Из-под нижнего края выглядывает золотой треугольник, а слева и справа от него видны белые треугольники ободка.',
        'A gold triangle peeps out below the lower edge, and the white triangles of the rim show to its left and right.',
      ),
      mistakes: [
        {
          do: [valley({ line: L.now([0, 0.85], [0.85, 0]), moving: P.corner('bl'), layers: 'top' })],
          why: bi(
            'Вершина отогнута слишком низко, и язычок вышел длинным, как хвост. Он закроет весь ободок. Поднимите вершину и выпустите из-под сгиба только маленький кончик.',
            'The tip was folded too far down, so the clapper came out long like a tail and will cover the whole rim. Lift the tip and let only a small point come out below the fold.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: O1(P.mid('left'), P.frac('top', 3, 4)), moving: P.corner('tl'), layers: 'all' }),
        mountain({ line: O1(P.mid('bottom'), P.frac('right', 3, 4)), moving: P.corner('br'), layers: 'all' }),
      ],
      say: bi(
        'Отогните бока назад. Левая линия сгиба идёт от середины левой стороны к точке на верхней стороне, отстоящей от левого верхнего угла на три четверти её длины; правая линия идёт от середины нижней стороны к такой же точке на правой стороне.',
        'Fold the sides behind. The left fold line runs from the middle of the left side to a point on the top side three quarters of the way from the upper left corner; the right fold line runs from the middle of the bottom side to the same point on the right side.',
      ),
      check: bi(
        'Колокольчик сужается кверху вдвое, а его нижний край остался прежней ширины.',
        'The bell narrows to half its width towards the top, and its bottom edge keeps its width.',
      ),
      mistakes: [
        {
          do: [
            mountain({ line: O1(P.mid('left'), P.corner('tr')), moving: P.corner('tl'), layers: 'all' }),
            mountain({ line: O1(P.mid('bottom'), P.corner('tr')), moving: P.corner('br'), layers: 'all' }),
          ],
          why: bi(
            'Обе линии доведены до верхнего угла, и колокольчик стал острым треугольником, похожим на ёлку. Разверните бока и доведите линии только до отметок трёх четвертей.',
            'Both lines were taken to the top corner, so the bell became a sharp triangle like a fir tree. Unfold the sides and take the lines only to the three-quarter marks.',
          ),
        },
      ],
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните заготовку так, чтобы язычок оказался внизу, а верхний угол смотрел вверх.', 'Turn the piece so that the clapper is at the bottom and the top corner points up.'),
    },
    {
      do: [mountain({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr'), layers: 'all' })],
      say: bi(
        'Отогните верхний угол назад так, чтобы он лёг сзади на центр квадрата. У колокольчика появится прямой верх.',
        'Fold the top corner behind so that it lies at the back on the centre of the square. The bell gets a straight top.',
      ),
      check: bi('Верх колокольчика прямой, а верхнего угла спереди не видно.', 'The top of the bell is straight, and the top corner cannot be seen from the front.'),
    },
    {
      do: [
        mountain({ line: L.now([0.2, 0.7], [0.4, 0.86]), moving: P.now(0.29, 0.85), layers: 'all' }),
        mountain({ line: L.now([0.8, 0.7], [0.6, 0.86]), moving: P.now(0.71, 0.85), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад маленькие уголки по краям верха, чтобы плечи колокольчика стали покатыми, как купол.',
        'Fold the small corners at the ends of the top behind, so that the shoulders of the bell slope like a dome.',
      ),
      check: bi('Плечи колокольчика срезаны наискось, и верх выглядит округлым.', 'The shoulders of the bell are cut at a slant, and the top looks rounded.'),
    },
    {
      do: [mountain({ line: L.now([0, 0.73], [1, 0.73]), moving: P.now(0.5, 0.55), layers: { bottom: 1 } })],
      say: bi(
        'Сзади найдите угол, отогнутый к центру, и поднимите его кончик обратно вверх, чтобы он выглянул над верхом колокольчика. Этот треугольник — петля, за которую колокольчик вешают на ёлку.',
        'At the back find the corner folded to the centre and bring its tip back up so that it shows above the top of the bell. This triangle is the loop by which the bell hangs on the tree.',
      ),
      check: bi('Над серединой верха торчит небольшой золотой треугольник.', 'A small gold triangle sticks up above the middle of the top.'),
    },
    {
      do: [mountain({ line: L.now([0.4, 0.11], [0.6, 0.11]), moving: P.now(0.5, 0.09), layers: 'all' })],
      say: bi('Отогните назад самый кончик язычка, чтобы он стал тупым и округлым.', 'Fold the very tip of the clapper behind, so that it becomes blunt and rounded.'),
      check: bi(
        'Колокольчик готов: петля наверху, покатые плечи, белый ободок внизу и тупой золотой язычок под ним.',
        'The bell is finished: a loop on top, sloping shoulders, a white rim at the bottom and a blunt gold clapper below it.',
      ),
    },
  ],
  expect: { flat: { silhouette: [[0.1464, 0.1464], [0.268, 0.7544], [0.3919, 0.8536], [0.5, 0.96], [0.6081, 0.8536], [0.732, 0.7544], [0.8536, 0.1464], [0.5707, 0.1464], [0.5343, 0.11], [0.4657, 0.11], [0.4293, 0.1464]], tol: 0.01 } },
};
