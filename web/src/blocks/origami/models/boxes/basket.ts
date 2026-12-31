import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A basket with a handle from a 3:2 rectangle ([0, 1.5] × [0, 1]). The long
// edges fold to the centre line and later rise as low side walls; two cross
// creases at a third and two thirds of the length mark the square base; the
// two ends lean inwards and one slides into the pocket of the other, which
// makes the handle.

export const basket: ModelDef = {
  id: 'origami.model.basket',
  title: bi('Корзинка с ручкой', 'Basket with a handle'),
  blurb: bi(
    'Корзинка из прямоугольного листа, у которой концы полосы сходятся над квадратным дном и запираются друг в друге, образуя ручку.',
    'A basket from a rectangular sheet whose strip ends meet over a square bottom and lock into each other to form the handle.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Корзинка рассчитана из длины полосы. Дно занимает треть длины, а каждый конец — тоже треть, поэтому концы, наклонённые внутрь под углом около 50° к дну, заходят друг на друга примерно на седьмую часть длины и запираются: конец вставляется в карман между основным слоем и загнутыми краями другого конца. Загнутые к середине длинные края делают полосу вдвое толще и становятся низкими стенками по бокам дна. Поиск по сети показал корзинки с отдельной или приклеенной ручкой, но корзинки из одной полосы с запирающимися концами среди найденных описаний нет.',
    'The basket is worked out from the length of the strip. The bottom takes a third of the length and each end another third, so the ends, leaning inwards at about 50° to the bottom, overlap by about a seventh of the length and lock: one end slides into the pocket between the main layer and the folded edges of the other end. The long edges folded to the middle make the strip twice as thick and become low walls at the sides of the bottom. A web search showed baskets with a separate or glued handle, but none of the descriptions found is made from one strip with locking ends.',
  ),
  catalog: { category: 'boxes', tags: ['basket', 'gift', 'table'], occasions: ['party', 'children', 'birthday', 'table'], sheets: 1, bases: ['origami.base.cupboard'], techniques: ['origami.valley', 'origami.precrease', 'origami.lock'] },
  paper: { shape: 'rect', ratio: 1.5, sizeCm: [20, 30], front: 'paper.green', back: 'paper.white', kinds: ['kami', 'kraft'], start: 'colour-up' },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'h' })],
      say: bi(
        'Положите лист горизонтально цветной стороной вверх. Сложите его пополам вдоль и разверните, чтобы отметить среднюю линию.',
        'Lay the sheet landscape, coloured side up. Fold it in half lengthwise and unfold to mark the centre line.',
      ),
      check: bi('Вдоль листа посередине идёт складка.', 'A crease runs lengthwise along the middle of the sheet.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') }),
      ],
      say: bi(
        'Поднимите нижний край к средней складке, затем опустите к ней верхний край. Это будущие боковые стенки корзинки, и они же делают полосу прочнее.',
        'Bring the bottom edge up to the centre crease, then bring the top edge down to it. These are the future side walls of the basket, and they also make the strip stronger.',
      ),
      check: bi('Края встретились посередине, и полоса стала вдвое уже листа.', 'The edges have met in the middle, and the strip is half as wide as the sheet.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 3, 8), P.frac('right', 3, 8)), moving: P.mid('bottom') })],
          why: bi(
            'Край завели за среднюю складку, и половинки легли внахлёст. Стенки выйдут разной высоты, а карман для запирания закроется: разверните и остановите край на складке.',
            'The edge went past the centre crease and the halves overlap. The walls will have different heights and the locking pocket will close up: unfold and stop the edge at the crease.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O4(P.frac('bottom', 1, 3), L.crease('h')), moving: P.corner('bl'), layers: 'all', name: 'base-l' }),
        foldUnfold({ line: O4(P.frac('bottom', 2, 3), L.crease('h')), moving: P.corner('br'), layers: 'all', name: 'base-r' }),
      ],
      say: bi(
        'Разделите полосу поперёк на три равные части: сложите её так, чтобы оба конца легли друг на друга в трети длины, прогладьте две поперечные складки через все слои и разверните. Средняя треть станет дном. Затем поднимите обе загнутые полосы в средней трети вертикально, это низкие стенки дна. Наклоните концы полосы внутрь, навстречу друг другу, и вставьте один конец в карман между основным слоем и загнутыми краями другого: ручка готова, когда концы заходят друг в друга примерно на 4\u00a0см.',
        'Divide the strip across into three equal parts: fold it so that both ends lie on each other at a third of the length, crease the two cross creases through all the layers and unfold. The middle third will become the bottom. Then raise both folded strips in the middle third upright: these are the low walls of the bottom. Lean the ends of the strip inwards towards each other and slide one end into the pocket between the main layer and the folded edges of the other: the handle is done when the ends overlap by about 4\u00a0cm.',
      ),
      check: bi('Две поперечные складки делят полосу на три равные части, а в собранной корзинке концы полосы сходятся над дном и держатся друг в друге без клея.', 'Two cross creases divide the strip into three equal parts, and in the assembled basket the strip ends meet over the bottom and hold in each other without glue.'),
    },
  ],
  final: {
    shaping: [
      { kind: 'open', region: 'side-walls', angle: 90 },
      { kind: 'bend', line: 'base-l', angle: 130 },
      { kind: 'bend', line: 'base-r', angle: 130 },
    ],
    view: { yaw: 30, pitch: 20 },
  },
  expect: {
    // Hand check: the long edges fold to the centre line, leaving the strip
    // [0, 1.5] × [0.25, 0.75]; the cross creases do not change the outline.
    flat: { silhouette: [[0, 0.5000], [1, 0.5000], [1, 0.1667], [0, 0.1667]], tol: 0.01 },
  },
};
