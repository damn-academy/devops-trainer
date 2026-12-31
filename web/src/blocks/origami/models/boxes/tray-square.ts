import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A low square tray. The square is divided into quarters both ways; a hem of
// one eighth folds in along every edge and stiffens the rim; the walls then
// rise along the quarter creases, and each corner square folds diagonally
// into a gusset that lies flat against a wall.

export const traySquare: ModelDef = {
  id: 'origami.model.tray-square',
  title: bi('Плоский лоток', 'Low tray'),
  blurb: bi(
    'Низкий квадратный лоток с жёсткой кромкой для скрепок, ключей или конфет, который поднимается из квадрата по сетке намеченных сгибов.',
    'A low square tray with a stiff rim for paper clips, keys or sweets, raised from a square along a grid of creases.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Лоток собран из двух известных приёмов: сетки четыре на четыре, по которой поднимают стенки, и подгиба кромки, который делает край жёстким. Угловые клетки сетки складываются по диагонали и ложатся на стенки, поэтому лоток держит форму без клея. Высота стенки равна восьмой части стороны листа, так что из квадрата 20\u00a0см выходит лоток 10 на 10\u00a0см глубиной 2,5\u00a0см. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com) и поискали похожие модели в сети. Нашлись традиционные и авторские лотки, в том числе «простой лоток» в книге Ника Робинсона, но той же последовательности с подгибом по сетке среди найденных описаний нет.',
    'The tray combines two familiar techniques: a four-by-four grid along which the walls rise, and a turned-in hem that makes the edge stiff. The corner squares of the grid fold diagonally and lie against the walls, so the tray keeps its shape without glue. The wall height is an eighth of the sheet’s side, so a 20\u00a0cm square gives a 10 by 10\u00a0cm tray 2.5\u00a0cm deep. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com), and similar models were searched for on the web. Traditional and authored trays turned up, including a simple tray in a book by Nick Robinson, but none of the descriptions found uses the same sequence with a hem on the grid.',
  ),
  catalog: { category: 'boxes', tags: ['tray', 'useful', 'desk'], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'tant'], start: 'colour-up' },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'h' }),
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'v' }),
      ],
      say: bi(
        'Положите квадрат цветной стороной вверх. Сложите его пополам по горизонтали и разверните, затем пополам по вертикали и тоже разверните.',
        'Lay the square coloured side up. Fold it in half horizontally and unfold, then in half vertically and unfold too.',
      ),
      check: bi('Две линии сгиба крестом делят квадрат на четыре равных квадрата.', 'Two crossing creases divide the square into four equal squares.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), name: 'qb' }),
        foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), name: 'qt' }),
        foldUnfold({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), name: 'ql' }),
        foldUnfold({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), name: 'qr' }),
      ],
      say: bi(
        'Сложите каждый край к параллельной ему средней линии сгиба и разверните. После четырёх таких сгибов лист покрыт сеткой из шестнадцати квадратов.',
        'Fold each edge to the centre crease parallel to it and unfold. After four such folds the sheet is covered with a grid of sixteen squares.',
      ),
      check: bi('Линии сгиба делят каждую сторону листа на четыре равные части.', 'The creases divide each side of the sheet into four equal parts.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('bottom'), L.crease('qb')), moving: P.mid('bottom'), name: 'hem-b' }),
        valley({ line: O3(L.edge('top'), L.crease('qt')), moving: P.mid('top'), name: 'hem-t' }),
        valley({ line: O3(L.edge('left'), L.crease('ql')), moving: P.mid('left'), name: 'hem-l' }),
        valley({ line: O3(L.edge('right'), L.crease('qr')), moving: P.mid('right'), name: 'hem-r' }),
      ],
      say: bi(
        'Загните нижний край к ближайшей линии сетки и прогладьте: это подгиб шириной в восьмую часть стороны. Так же загните верхний, левый и правый края. На углах подгибы ложатся друг на друга, так и должно быть.',
        'Fold the bottom edge to the nearest grid crease and crease: this is a hem one eighth of the side wide. Fold the top, left and right edges in the same way. At the corners the hems overlap each other, and that is fine.',
      ),
      check: bi('Квадрат уменьшился, и по всем четырём сторонам у него ровный подгиб одинаковой ширины.', 'The square has become smaller, and all four sides have a straight hem of equal width.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') })],
          why: bi(
            'Край загнули до самой середины листа, а не до ближайшей линии сетки. Стенки получатся вдвое выше, и лоток не соберётся: разверните и остановите край на первой линии сетки.',
            'The edge was folded all the way to the middle of the sheet, not to the nearest crease. The walls would be twice as high and the tray would not assemble: unfold and stop the edge at the first grid crease.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O1(P.intersect(L.crease('ql'), L.crease('qb')), P.intersect(L.crease('qr'), L.crease('qt'))), moving: P.corner('tl'), layers: 'all', name: 'gusset-a' }),
        foldUnfold({ line: O1(P.intersect(L.crease('qr'), L.crease('qb')), P.intersect(L.crease('ql'), L.crease('qt'))), moving: P.corner('bl'), layers: 'all', name: 'gusset-b' }),
      ],
      say: bi(
        'Сложите лист по диагонали через точки, где пересекаются линии сетки у противоположных углов, прогладьте только угловые клетки и разверните. Повторите по другой диагонали. Затем поднимите стенки по линиям сетки, вдавите каждую угловую клетку внутрь по её диагонали и прижмите получившийся треугольник к стенке.',
        'Fold the sheet diagonally through the points where the grid creases cross near opposite corners, crease only the corner squares and unfold. Repeat along the other diagonal. Then raise the walls along the grid creases, push each corner square inwards along its diagonal and press the resulting triangle against a wall.',
      ),
      check: bi(
        'В каждой угловой клетке видна диагональная линия сгиба, а собранный лоток стоит ровно, и его стенки везде одной высоты.',
        'Each corner square shows a diagonal crease, and the assembled tray stands level with walls of the same height all round.',
      ),
    },
  ],
  final: {
    shaping: [{ kind: 'inflate' }],
    view: { yaw: 30, pitch: 40 },
  },
  expect: {
    // Hand check: each hem folds one eighth of the side inwards, so the outline
    // is the square [0.125, 0.875]², side 0.75.
    flat: { silhouette: [[0.1250, 0.1250], [0.1250, 0.8750], [0.8750, 0.8750], [0.8750, 0.1250]], tol: 0.01 },
  },
};
