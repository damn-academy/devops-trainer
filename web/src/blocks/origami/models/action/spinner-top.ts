import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Spinning top: a double blintz (eight layers at the centre, which holds the
// axle) whose four corners are folded behind a quarter of the side from each
// corner, giving an eight-sided disc. A toothpick through the centre is the axle.

const C = P.center();
const sq = (a: string, b: string) => P.intersect(L.crease(a), L.crease(b));
const cut = (k: string, n1: string, n2: string) =>
  O1(P.on(L.through(sq(...(k.split('|') as [string, string])), sq(...(n1.split('|') as [string, string]))), 0.25),
     P.on(L.through(sq(...(k.split('|') as [string, string])), sq(...(n2.split('|') as [string, string]))), 0.25));
const corner = (k: string) => sq(...(k.split('|') as [string, string]));

export const spinnerTop: ModelDef = {
  id: 'origami.model.spinner-top',
  title: bi('Волчок', 'Spinning top'),
  blurb: bi(
    'Восьмиугольный волчок из одного листа на оси из зубочистки: если закрутить его пальцами, он долго вращается на столе.',
    'An eight-sided top from one sheet on a toothpick axle: twist it between your fingers and it spins on the table for a long time.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Волчку нужен тяжёлый ровный край и прочный центр. Двойной «блинчик» даёт восемь слоёв в центре, поэтому зубочистка держится в нём плотно и не расшатывает отверстие. Углы квадрата мы убираем назад по линиям на четверти стороны от каждого угла, и получается восьмиугольник, у которого масса распределена почти как у круга, а загнутые углы утяжеляют край. В базе Гилада Аарони (giladorigami.com) есть многомодульные волчки и традиционный волчок из нескольких листов; одноделка из двойного «блинчика» с обрезанными углами нам там не встретилась.',
    'A top needs a heavy, even rim and a strong centre. The double blintz gives eight layers at the centre, so the toothpick sits tightly and does not work the hole loose. We fold the corners of the square behind along lines a quarter of the side from each corner, which gives an octagon whose mass is spread almost like a disc’s, and the folded corners weight the rim. The Gilad Aharoni database (giladorigami.com) lists modular tops and a traditional top from several sheets; we did not come across a single-sheet top from a double blintz with folded corners there.',
  ),
  catalog: { category: 'action', tags: ['top', 'spinning', 'toy'], occasions: ['children', 'party', 'new-year'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.mountain', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'tant'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    use('origami.base.blintz'),
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните квадрат так, чтобы клапаны оказались снизу.', 'Turn the square over so that the flaps are underneath.'),
      check: bi('Сверху гладкая сторона без клапанов.', 'The smooth side, without flaps, faces up.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), C), moving: P.mid('bottom'), name: 'b1' }),
        valley({ line: O2(P.mid('right'), C), moving: P.mid('right'), name: 'b2' }),
        valley({ line: O2(P.mid('top'), C), moving: P.mid('top'), name: 'b3' }),
        valley({ line: O2(P.mid('left'), C), moving: P.mid('left'), name: 'b4' }),
      ],
      say: bi(
        'Снова загните все четыре угла квадрата к центру, как при первом «блинчике», и хорошо прогладьте каждый сгиб.',
        'Fold all four corners of the square to the centre again, as in the first blintz, and crease each fold well.',
      ),
      check: bi(
        'Квадрат стал вдвое меньше, а в центре сходятся четыре новых угла; там теперь восемь слоёв бумаги.',
        'The square is half the size again, and four new corners meet at the centre; there are now eight layers of paper there.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('bottom'), P.on(L.through(P.mid('bottom'), C), 0.8)), moving: P.mid('bottom') })],
          why: bi(
            'Угол не довели до центра, и центр волчка вышел тоньше с одной стороны. Ось будет стоять криво, и волчок станет вилять: разверните угол и положите его точно в центр.',
            'The corner stops short of the centre, so the middle of the top is thinner on one side. The axle will stand crooked and the top will wobble: unfold the corner and put it exactly at the centre.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: cut('b1|b4', 'b1|b2', 'b3|b4'), moving: corner('b1|b4'), layers: 'all' }),
        mountain({ line: cut('b1|b2', 'b1|b4', 'b2|b3'), moving: corner('b1|b2'), layers: 'all' }),
        mountain({ line: cut('b2|b3', 'b1|b2', 'b3|b4'), moving: corner('b2|b3'), layers: 'all' }),
        mountain({ line: cut('b3|b4', 'b2|b3', 'b1|b4'), moving: corner('b3|b4'), layers: 'all' }),
      ],
      say: bi(
        'Отметьте на каждой стороне маленького квадрата точки на четверти её длины от углов. Загните каждый угол назад через все слои по линии между двумя ближайшими к нему точками. Проколите центр зубочисткой так, чтобы снизу она выступала примерно на 1\u00a0см, и закрутите волчок пальцами за верхний конец.',
        'On each side of the small square, mark the points a quarter of its length from the corners. Fold each corner backwards through all layers along the line between the two points nearest to it. Push a toothpick through the centre so that it sticks out about 1\u00a0cm underneath, and spin the top by twisting the upper end between your fingers.',
      ),
      check: bi(
        'Получился ровный восьмиугольник, у которого длинные стороны чередуются с короткими срезанными углами, а зубочистка стоит в центре перпендикулярно.',
        'You have an even octagon whose long sides alternate with short cut corners, and the toothpick stands upright at the centre.',
      ),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 55 },
    action: { kind: 'spin', frames: [] },
  },
  expect: {
    // Hand check: the double blintz is a square of side 0.5 (area 0.25); each
    // corner folded behind at 0.125 from the corner removes 0.125²/2, so the
    // octagon has area 0.25 − 4·0.0078 = 0.2188 and vertices 0.125 from each corner.
    flat: { silhouette: [[0.2500, 0.6250], [0.3750, 0.7500], [0.6250, 0.7500], [0.7500, 0.6250], [0.7500, 0.3750], [0.6250, 0.2500], [0.3750, 0.2500], [0.2500, 0.3750]], tol: 0.01 },
  },
};
