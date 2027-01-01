import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, tag, turnOver, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// A wallet from an A4 sheet. The sheet lies landscape ([0, √2] × [0, 1]).
// The top and bottom quarters fold to the long centre line and make the long
// section for notes; the short ends fold to the middle and make the card
// pockets; the wallet then closes like a book.

export const wallet: ModelDef = {
  id: 'origami.model.wallet',
  title: bi('Кошелёк', 'Wallet'),
  blurb: bi(
    'Кошелёк из листа A4 с длинным отделением для купюр и двумя карманами для карточек, который складывается без клея за десять минут.',
    'A wallet from an A4 sheet with a long section for notes and two card pockets, folded without glue in ten minutes.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса как упражнение на сгибы к опорным линиям.', 'Designed for the course as an exercise in folding to reference lines.'),
    sources: [],
  },
  designNote: bi(
    'Кошелёк спроектирован от назначения: карточка 8,5 на 5,4\u00a0см должна войти в боковой карман, а купюра — в длинное отделение. Лист A4 делится только пополам и на четверти, поэтому каждый сгиб ложится к краю или к уже намеченному сгибу, и точность не зависит от глаза. Поиск по сети показал, что кошельки из листа, у которого края сложены к середине, а затем лист сложен пополам, описаны во многих инструкциях без указания автора; наш кошелёк опирается на этот общеизвестный приём, а размеры рассчитаны для курса.',
    'The wallet was designed from its purpose: a card of 8.5 by 5.4\u00a0cm must fit a side pocket, and a banknote must fit the long section. The A4 sheet is divided only into halves and quarters, so every fold goes to an edge or to an existing crease, and accuracy does not depend on the eye. A web search showed that wallets made by folding the edges of a sheet to the middle and then folding it in half appear in many tutorials without a named author; our wallet relies on this well-known technique, with proportions worked out for the course.',
  ),
  catalog: { category: 'boxes', tags: ['wallet', 'useful', 'pocket'], occasions: ['gift-wrap', 'birthday'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.brown', back: 'paper.cream', kinds: ['kraft', 'kami', 'printer'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' }),
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'spine' }),
      ],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам вдоль и разверните, затем сложите пополам поперёк и тоже разверните. Две линии сгиба делят лист на четыре равных прямоугольника.',
        'Lay the sheet landscape. Fold it in half lengthwise and unfold, then fold it in half crosswise and unfold too. The two creases divide the sheet into four equal rectangles.',
      ),
      check: bi('Линии сгиба пересекаются в центре листа под прямым углом.', 'The creases cross at the centre of the sheet at a right angle.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), name: 'top-hem' }),
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), name: 'bottom-hem' }),
      ],
      say: bi(
        'Опустите верхний край к длинной средней линии сгиба и прогладьте. Поднимите нижний край к той же линии. Края должны встретиться на ней, не заходя друг на друга.',
        'Bring the top edge down to the long centre crease and crease. Bring the bottom edge up to the same crease. The edges must meet on the crease without overlapping.',
      ),
      check: bi('Получилась длинная полоса в половину высоты листа, и посередине её лицевой стороны сходятся два края.', 'You have a long strip half the height of the sheet, with two edges meeting along the middle of its front.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 5, 8), P.frac('right', 5, 8)), moving: P.mid('top') })],
          why: bi(
            'Край завели за среднюю линию сгиба, и полосы легли внахлёст. Отделение для купюр станет уже, а кошелёк не закроется ровно: разверните край и остановите его на средней линии.',
            'The edge went past the centre crease and the strips overlap. The note section becomes narrower and the wallet will not close evenly: unfold the edge and stop it at the crease.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните полосу на другую сторону, не поворачивая её.', 'Turn the strip over without rotating it.'),
      check: bi('Перед вами гладкая сторона полосы, на которой не видно сходящихся краёв.', 'You see the smooth side of the strip, where no meeting edges are visible.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }),
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') }),
        tag('cover', { region: [[0.2, 0.1], [0.5, 0.1], [0.5, 0.6], [0.2, 0.6]] }),
      ],
      say: bi(
        'Загните левый короткий край к поперечной средней линии сгиба, затем правый край к ней же. Края встречаются посередине, и в каждой загнутой половине между слоями открывается карман для карточек.',
        'Fold the left short edge to the crosswise centre crease, then the right edge to it as well. The edges meet in the middle, and in each folded half a card pocket opens between the layers.',
      ),
      check: bi('Полоса стала вдвое короче, и её короткие края встречаются на средней линии сгиба.', 'The strip is half as long, and its short edges meet on the centre crease.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.paper(0.125, 0.3), P.paper(0.125, 0.4)), moving: P.mid('left') })],
          why: bi(
            'Край загнули слишком мало, и карман вышел узким, так что карточка в него не войдёт. Разверните край и доведите его до средней линии сгиба.',
            'The edge was folded too little, and the pocket is so narrow that a card will not go in. Unfold the edge and bring it all the way to the centre crease.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O2(P.frac('top', 1, 4), P.frac('top', 3, 4)), moving: P.frac('top', 1, 8), layers: 'all' })],
      say: bi(
        'Сложите кошелёк пополам по поперечной средней линии сгиба, как книгу, так чтобы карманы оказались внутри.',
        'Fold the wallet in half along the crosswise centre crease like a book, so that the pockets end up inside.',
      ),
      check: bi(
        'Кошелёк закрыт: он шириной в четверть листа и высотой в половину листа, а если раскрыть его, внутри видны два кармана и длинное отделение.',
        'The wallet is closed: it is a quarter of the sheet wide and half of it high, and inside you can see two pockets and the long section.',
      ),
    },
  ],
  final: {
    shaping: [
      // The wallet lies open like a book on the table, its spine opened to a shallow V.
      { kind: 'fold', crease: { from: P.paper(0.5, 0), to: P.paper(0.5, Math.SQRT1_2) }, angle: 35 },
      // The two card pockets lift a little off the inside, so their openings show.
      { kind: 'fold', crease: { from: P.paper(0.25, 0), to: P.paper(0.25, Math.SQRT1_2) }, angle: 150 },
      { kind: 'fold', crease: { from: P.paper(0.75, 0), to: P.paper(0.75, Math.SQRT1_2) }, angle: 150 },
      { kind: 'stand', at: P.paper(0.6, Math.SQRT1_2 / 2) },
    ],
    view: { yaw: 20, pitch: 25 },
  },
  expect: {
    // Hand check: the hems leave a strip [0, √2] × [0.25, 0.75]; the ends fold
    // to x = √2/2, giving √2/2 × 0.5; the book fold halves it to √2/4 × 0.5.
    flat: { silhouette: [[0.2500, 0.1768], [0.2500, 0.5303], [0.5000, 0.5303], [0.5000, 0.1768]], tol: 0.01 },
  },
};
