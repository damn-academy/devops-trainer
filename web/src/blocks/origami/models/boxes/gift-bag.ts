import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A gift bag with a square bottom from an A4 sheet ([0, √2] × [0, 1],
// landscape). Both short edges fold to the centre and are joined there into a
// flat tube; the top edge turns inside as a rim; a cross crease marks the
// bottom flap and two lengthwise creases mark the side gussets. The bottom is
// then opened and closed the way paper bags are.

export const giftBag: ModelDef = {
  id: 'origami.model.gift-bag',
  title: bi('Подарочный пакет', 'Gift bag'),
  blurb: bi(
    'Пакет с квадратным дном и складками по бокам, как у магазинного, из одного листа A4: в него помещается небольшой подарок или открытка.',
    'A bag with a square bottom and side gussets like a shop bag, from one A4 sheet: it holds a small gift or a card.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Размеры пакета выведены из листа: стороны листа складываются к середине, поэтому окружность трубки равна длине листа, а боковые складки глубиной в восьмую часть длины делают дно квадратным, 7,5 на 7,5\u00a0см. Клапан дна высотой в четверть листа длиннее половины ширины дна, и поэтому его половинки заходят друг на друга и держат дно. Шов посередине пакета соединяют полоской клея или скотча: без этого трубка расходится. Поиск по сети показал, что такое устройство пакета с клеевым швом и квадратным дном общеизвестно и описано во многих инструкциях; наш вариант рассчитан для листа A4.',
    'The bag’s dimensions follow from the sheet: the sides of the sheet fold to the middle, so the tube’s circumference equals the sheet’s length, and side gussets one eighth of the length deep make the bottom square, 7.5 by 7.5\u00a0cm. The bottom flap, a quarter of the sheet high, is longer than half the bottom’s width, so its halves overlap and hold the bottom. The seam down the middle of the bag is joined with a strip of glue or tape: without it the tube comes apart. A web search showed that this bag construction, with a glued seam and a square bottom, is well known and described in many tutorials; our version is worked out for an A4 sheet.',
  ),
  catalog: { category: 'boxes', tags: ['bag', 'gift', 'wrap'], occasions: ['gift-wrap', 'birthday', 'new-year'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.kraft', back: 'paper.kraft', kinds: ['kraft', 'printer'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'v' })],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам, совместив левый край с правым, и разверните: вертикальная складка отмечает середину.',
        'Lay the sheet landscape. Fold it in half, bringing the left edge onto the right edge, and unfold: the vertical crease marks the middle.',
      ),
      check: bi('Вертикальная складка делит лист на две равные половины.', 'The vertical crease divides the sheet into two equal halves.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), name: 'side-r' }),
        valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), name: 'side-l' }),
      ],
      say: bi(
        'Загните правый край к средней складке, затем левый край туда же. Края встречаются встык: соедините их по всей высоте полоской клея-карандаша или скотча. Получилась плоская трубка.',
        'Fold the right edge to the centre crease, then the left edge to the same place. The edges meet end to end: join them along the whole height with a strip of glue stick or tape. You now have a flat tube.',
      ),
      check: bi('Края листа сходятся на средней складке, и трубка вдвое уже листа.', 'The edges of the sheet meet on the centre crease, and the tube is half as wide as the sheet.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('right'), P.frac('bottom', 3, 8)), moving: P.mid('right') })],
          why: bi(
            'Правый край завели далеко за середину. Трубка выйдет кривой и узкой, а боковые складки не совпадут с краями: разверните край и остановите его на средней складке.',
            'The right edge went far past the middle. The tube comes out crooked and narrow, and the side gussets will not match the edges: unfold the edge and stop it at the centre crease.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: O4(P.frac('left', 7, 8), L.crease('v')), moving: P.mid('top'), layers: 'all', name: 'rim' })],
      say: bi(
        'Отогните верхний край трубки внутрь, назад, на восьмую часть высоты листа. Двойная кромка делает край пакета прочным.',
        'Turn the top edge of the tube inwards, backwards, by an eighth of the sheet’s height. The double rim makes the edge of the bag strong.',
      ),
      check: bi('Сверху у трубки ровная кромка, загнутая на заднюю сторону.', 'The tube has a straight rim at the top, turned to the back.'),
    },
    {
      do: [foldUnfold({ line: O4(P.frac('left', 1, 4), L.crease('v')), moving: P.mid('bottom'), layers: 'all', name: 'bottom' })],
      say: bi(
        'Поднимите нижний край трубки вверх на четверть высоты листа, хорошо прогладьте через все слои и разверните. Эта полоса станет дном.',
        'Fold the bottom edge of the tube up by a quarter of the sheet’s height, crease well through all the layers and unfold. This strip will become the bottom.',
      ),
      check: bi('Поперёк трубки на четверти высоты снизу идёт складка.', 'A crease runs across the tube a quarter of the height from the bottom.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.frac('bottom', 1, 4), P.mid('bottom')), moving: P.frac('bottom', 1, 4), layers: 'all', name: 'gusset-l' }),
        foldUnfold({ line: O2(P.frac('bottom', 3, 4), P.mid('bottom')), moving: P.frac('bottom', 3, 4), layers: 'all', name: 'gusset-r' }),
      ],
      say: bi(
        'Сложите левый сгиб трубки к шву посередине и разверните, затем так же правый сгиб. Эти складки станут боковыми складками пакета. Раскройте дно: разведите слои нижней полосы, расплющьте её в ромб, загните верхний и нижний углы ромба к центру внахлёст и закрепите. Расправьте пакет, вдавив боковые складки внутрь.',
        'Fold the left edge of the tube to the seam in the middle and unfold, then do the same with the right edge. These creases become the side gussets of the bag. Open the bottom: spread the layers of the bottom strip, flatten it into a diamond, fold the top and bottom corners of the diamond to the centre so that they overlap, and fix them. Open the bag out, pushing the side gussets inwards.',
      ),
      check: bi(
        'Каждая половина трубки разделена продольной складкой пополам, а собранный пакет стоит на квадратном дне.',
        'Each half of the tube is divided in two by a lengthwise crease, and the assembled bag stands on a square bottom.',
      ),
    },
  ],
  final: { shaping: [{ kind: 'open', region: 'tube', angle: 90 }, { kind: 'open', region: 'bottom', angle: 90 }], view: { yaw: 30, pitch: 20 } },
  expect: {
    // Hand check: the sides fold to x = √2/2, leaving a tube [√2/4, 3√2/4] ×
    // [0, 1], √2/2 ≈ 0.7071 wide; the rim folds the top eighth back, leaving a
    // height of 0.875.
    flat: { silhouette: [[0.2500, 0], [0.2500, 0.6187], [0.7500, 0.6187], [0.7500, 0]], tol: 0.01 },
  },
};
