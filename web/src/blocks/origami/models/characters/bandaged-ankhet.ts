import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Ankhet the Bandaged: a mummy from an imaginary desert tomb.
// Recognisable by the head wrapped in pale bandages with one dark slit for the eyes,
// never by any film or game mummy: no royal headdress, no named pharaoh, no glowing eyes.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
// a paper point given by its distance from the left edge (x) and from the bottom edge (y)
const pt = (x: number, y: number) => on(on(c('bl'), c('tl'), y), on(c('br'), c('tr'), y), x);
const slit = 1 / 16;

export const bandagedAnkhet: ModelDef = {
  id: 'origami.model.bandaged-ankhet',
  title: bi('Анхет Забинтованная: голова', 'Ankhet the Bandaged: head'),
  blurb: bi(
    'Голова мумии в светлых бинтах с тёмной прорезью для глаз, сложенная из квадрата за десять шагов.',
    'A mummy head in pale bandages with a dark slit for the eyes, folded from a square in ten steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Голова сложена из двух створок, сведённых к середине. Края створок отогнуты обратно узкими полосками, поэтому между ними открывается тёмная лицевая сторона бумаги, и это прорезь для глаз между витками бинта. Боковые края уходят назад, а четыре угла, отогнутые назад, скругляют голову. Узнаваемость держится на светлом бинтованном овале с одной тёмной прорезью. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The head is made from two flaps brought to the middle. The edges of the flaps are folded back as narrow strips, so the dark side of the paper shows between them as the eye slit between turns of bandage. The side edges go behind, and four corners folded behind round off the head. The character is recognised by the pale bandaged oval with one dark slit. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['mummy', 'bandages', 'halloween', 'colour-change', 'gallery:bandaged-ankhet'],
    occasions: ['children', 'party', 'halloween'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.ivory', back: 'paper.brown', kinds: ['kami'] },
  difficulty: 1,
  minutes: 7,
  steps: [
    {
      do: [valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), layers: 'all' })],
      say: bi(
        'Положите квадрат тёмной стороной вверх. Сложите верхний край к середине листа: светлая створка станет верхними витками бинта.',
        'Lay the square dark side up. Fold the top edge to the middle of the sheet: the pale flap becomes the upper turns of bandage.',
      ),
      check: bi(
        'Верхняя светлая створка закрывает верхнюю половину листа, а её край лежит на горизонтальной середине.',
        'The pale upper flap covers exactly the top half of the sheet, and its edge lies on the horizontal middle.',
      ),
    },
    {
      do: [valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), layers: 'all' })],
      say: bi(
        'Так же сложите нижний край к середине. Края двух створок встречаются посередине листа.',
        'Fold the bottom edge to the middle in the same way. The edges of the two flaps meet in the middle of the sheet.',
      ),
      check: bi('Лист стал вдвое ниже, а сверху он весь светлый.', 'The sheet is now half as tall, and from the front it is all pale.'),
    },
    {
      do: [valley({ line: O2(P.mid('top'), on(P.mid('top'), P.mid('bottom'), 0.5 - slit)), moving: on(c('tl'), c('br'), 0.02) })],
      say: bi(
        'Отогните край верхней створки обратно вверх узкой полоской, на восьмую часть высоты створки. Под ней открылась тёмная полоса.',
        'Fold the edge of the upper flap back up as a narrow strip, an eighth of the height of the flap. A dark band shows beneath it.',
      ),
      check: bi(
        'Посередине появилась узкая тёмная полоса, а над ней лежит светлая полоска отогнутого края.',
        'A narrow dark band appears in the middle, with the pale strip of the folded edge above it.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('top'), on(P.mid('top'), P.mid('bottom'), 0.5 - slit)), moving: on(c('tl'), c('br'), 0.02), layers: 'all' })],
          why: bi(
            'Полоска сложена вместе с нижней створкой, и прорезь не открылась. Разверните сгиб и отогните только край верхней створки.',
            'The strip was folded together with the lower flap, and the slit did not open. Undo the fold and fold back only the edge of the upper flap.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O2(P.mid('bottom'), on(P.mid('bottom'), P.mid('top'), 0.5 - slit)), moving: on(c('bl'), c('tr'), 0.02) })],
      say: bi(
        'Так же отогните вниз край нижней створки. Тёмная прорезь стала вдвое шире: это глаза мумии в щели между бинтами.',
        'Fold the edge of the lower flap down in the same way. The dark slit is now twice as wide: these are the mummy\'s eyes in the gap between the bandages.',
      ),
      check: bi(
        'Тёмная прорезь одинаковой ширины по всей длине и лежит точно посередине.',
        'The dark slit is the same width along its whole length and lies exactly in the middle.',
      ),
    },
    {
      do: [mountain({ line: O2(P.mid('left'), on(P.mid('left'), P.mid('right'), 0.5)), moving: P.mid('left'), layers: 'all' })],
      say: bi(
        'Отогните левый край назад так, чтобы он лёг на вертикальную середину сзади.',
        'Fold the left edge behind so that it lies on the vertical middle at the back.',
      ),
      check: bi(
        'Слева появился ровный сгиб на четверти ширины листа, а отогнутая часть спрятана сзади.',
        'A straight fold appears on the left a quarter of the way across, and the folded part is hidden at the back.',
      ),
    },
    {
      do: [mountain({ line: O2(P.mid('right'), on(P.mid('right'), P.mid('left'), 0.5)), moving: P.mid('right'), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый край. Голова стала квадратной, а прорезь проходит через неё от края до края.',
        'Fold the right edge behind in the same way. The head is now square, and the slit runs across it from side to side.',
      ),
      check: bi('Голова — светлый квадрат с тёмной прорезью посередине.', 'The head is a pale square with a dark slit across the middle.'),
    },
    {
      do: [mountain({ line: O1(pt(0.3125, 0.75), pt(0.25, 0.6875)), moving: pt(0.25, 0.75), layers: 'all' })],
      say: bi(
        'Отогните назад левый верхний угол головы, примерно на восьмую часть её стороны. Голова начинает скругляться.',
        'Fold the top left corner of the head behind, by about an eighth of its side. The head begins to look round.',
      ),
      check: bi('Левый верхний угол срезан наискосок.', 'The top left corner is cut off at a slant.'),
    },
    {
      do: [mountain({ line: O1(pt(0.6875, 0.75), pt(0.75, 0.6875)), moving: pt(0.75, 0.75), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый верхний угол.',
        'Fold the top right corner behind in the same way.',
      ),
      check: bi('Оба верхних угла срезаны одинаково.', 'Both top corners are cut off the same way.'),
    },
    {
      do: [mountain({ line: O1(pt(0.3125, 0.25), pt(0.25, 0.3125)), moving: pt(0.25, 0.25), layers: 'all' })],
      say: bi(
        'Отогните назад левый нижний угол на столько же, на сколько отогнули верхние.',
        'Fold the bottom left corner behind by the same amount as the top ones.',
      ),
      check: bi('Левый нижний угол срезан так же, как верхние.', 'The bottom left corner is cut off like the top ones.'),
    },
    {
      do: [mountain({ line: O1(pt(0.6875, 0.25), pt(0.75, 0.3125)), moving: pt(0.75, 0.25), layers: 'all' })],
      say: bi(
        'Отогните назад последний угол. Анхет готова: светлая голова в бинтах и тёмная прорезь для глаз.',
        'Fold the last corner behind. Ankhet is finished: a pale bandaged head with a dark slit for the eyes.',
      ),
      check: bi(
        'Голова восьмиугольная, все четыре среза одинаковые, а прорезь проходит посередине.',
        'The head is octagonal, all four cuts are the same, and the slit runs across the middle.',
      ),
    },
  ],
  alternatives: [
    {
      id: 'origami.model.bandaged-ankhet.v2',
      title: bi('Анхет Забинтованная: голова с подбородком', 'Ankhet the Bandaged: head with a chin'),
      blurb: bi(
        'Та же мумия с прорезью выше середины и вытянутым подбородком, как у настоящего лица, сложенная за одиннадцать шагов.',
        'The same mummy with the slit above the middle and a longer chin, as on a real face, folded in eleven steps.',
      ),
      note: bi(
        'Версия посложнее: верх головы подгибается назад, чтобы прорезь поднялась выше середины, а нижние углы срезаются глубже верхних, поэтому голова сужается к подбородку.',
        'A harder version: the top of the head is folded behind so that the slit rises above the middle, and the bottom corners are cut deeper than the top ones, so the head narrows towards the chin.',
      ),
      difficulty: 2,
      minutes: 9,
      steps: [
        {
          do: [valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), layers: 'all' })],
          say: bi(
            'Положите квадрат тёмной стороной вверх и сложите верхний край к середине листа.',
            'Lay the square dark side up and fold the top edge to the middle of the sheet.',
          ),
          check: bi('Край светлой створки лежит на горизонтальной середине.', 'The edge of the pale flap lies on the horizontal middle.'),
        },
        {
          do: [valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), layers: 'all' })],
          say: bi(
            'Так же сложите нижний край к середине.',
            'Fold the bottom edge to the middle in the same way.',
          ),
          check: bi('Края двух створок встречаются посередине.', 'The edges of the two flaps meet in the middle.'),
        },
        {
          do: [valley({ line: O2(P.mid('top'), on(P.mid('top'), P.mid('bottom'), 0.5 - slit)), moving: on(c('tl'), c('br'), 0.02) })],
          say: bi(
            'Отогните край верхней створки обратно вверх узкой полоской, на восьмую часть высоты створки.',
            'Fold the edge of the upper flap back up as a narrow strip, an eighth of the height of the flap.',
          ),
          check: bi('Посередине открылась узкая тёмная полоса.', 'A narrow dark band shows in the middle.'),
        },
        {
          do: [valley({ line: O2(P.mid('bottom'), on(P.mid('bottom'), P.mid('top'), 0.5 - slit)), moving: on(c('bl'), c('tr'), 0.02) })],
          say: bi(
            'Так же отогните вниз край нижней створки. Получилась тёмная прорезь для глаз.',
            'Fold the edge of the lower flap down in the same way. This makes the dark slit for the eyes.',
          ),
          check: bi('Прорезь одинаковой ширины по всей длине.', 'The slit is the same width along its whole length.'),
        },
        {
          do: [mountain({ line: O2(P.mid('left'), on(P.mid('left'), P.mid('right'), 0.5)), moving: P.mid('left'), layers: 'all' })],
          say: bi(
            'Отогните левый край назад к вертикальной середине.',
            'Fold the left edge behind to the vertical middle.',
          ),
          check: bi('Слева появился ровный сгиб на четверти ширины листа.', 'A straight fold appears on the left a quarter of the way across.'),
        },
        {
          do: [mountain({ line: O2(P.mid('right'), on(P.mid('right'), P.mid('left'), 0.5)), moving: P.mid('right'), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый край. Голова стала квадратной.',
            'Fold the right edge behind in the same way. The head is now square.',
          ),
          check: bi('Голова — светлый квадрат с прорезью посередине.', 'The head is a pale square with the slit across the middle.'),
        },
        {
          do: [mountain({ line: O2(pt(0.5, 0.75), pt(0.5, 0.625)), moving: pt(0.5, 0.74), layers: 'all' })],
          say: bi(
            'Отогните назад верхний край головы на восьмую часть её высоты. Прорезь поднялась выше середины, и ниже неё осталось больше места для щёк и подбородка.',
            'Fold the top edge of the head behind by an eighth of its height. The slit is now above the middle, leaving more room below it for the cheeks and the chin.',
          ),
          check: bi('Голова стала ниже, а прорезь проходит выше её середины.', 'The head is shorter, and the slit runs above its middle.'),
        },
        {
          do: [mountain({ line: O1(pt(0.3125, 0.6875), pt(0.25, 0.625)), moving: pt(0.255, 0.68), layers: 'all' })],
          say: bi(
            'Отогните назад левый верхний угол головы, на восьмую часть её ширины вдоль каждого края.',
            'Fold the top left corner of the head behind, by an eighth of its width along each edge.',
          ),
          check: bi('Левый верхний угол срезан наискосок.', 'The top left corner is cut off at a slant.'),
        },
        {
          do: [mountain({ line: O1(pt(0.6875, 0.6875), pt(0.75, 0.625)), moving: pt(0.745, 0.68), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый верхний угол.',
            'Fold the top right corner behind in the same way.',
          ),
          check: bi('Оба верхних угла срезаны одинаково.', 'Both top corners are cut off the same way.'),
        },
        {
          do: [mountain({ line: O1(pt(0.375, 0.25), pt(0.25, 0.375)), moving: pt(0.26, 0.26), layers: 'all' })],
          say: bi(
            'Отогните назад левый нижний угол глубже верхних, на четверть ширины головы вдоль каждого края. Сгиб начинается чуть ниже прорези.',
            'Fold the bottom left corner behind deeper than the top ones, by a quarter of the width of the head along each edge. The fold starts just below the slit.',
          ),
          check: bi('Левый нижний угол срезан длинным косым краем.', 'The bottom left corner is cut off with a long slanted edge.'),
        },
        {
          do: [mountain({ line: O1(pt(0.625, 0.25), pt(0.75, 0.375)), moving: pt(0.74, 0.26), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый нижний угол. Голова сузилась к подбородку, и Анхет готова.',
            'Fold the bottom right corner behind in the same way. The head narrows towards the chin, and Ankhet is finished.',
          ),
          check: bi(
            'Голова расширяется от подбородка к прорези и снова сужается к макушке, а прорезь лежит выше середины.',
            'The head widens from the chin to the slit and narrows again towards the crown, and the slit lies above the middle.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.bandaged-ankhet.v2 */ [[0.25, 0.375], [0.25, 0.625], [0.3125, 0.6875], [0.6875, 0.6875], [0.75, 0.625], [0.75, 0.375], [0.625, 0.25], [0.375, 0.25]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.bandaged-ankhet */ [[0.25, 0.3125], [0.25, 0.6875], [0.3125, 0.75], [0.6875, 0.75], [0.75, 0.6875], [0.75, 0.3125], [0.6875, 0.25], [0.3125, 0.25]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const bandagedAnkhetGallery = {
  slug: 'bandaged-ankhet',
  name: bi('Анхет Забинтованная', 'Ankhet the Bandaged'),
  archetype: bi('мумия в бинтах', 'a mummy in bandages'),
  recognisedBy: bi(
    'Мумию узнают по голове, обмотанной светлыми бинтами, и одной тёмной прорези для глаз между витками.',
    'The mummy is recognised by the head wrapped in pale bandages and a single dark slit for the eyes between the turns.',
  ),
  rightsCheck: bi(
    'Голова в бинтах — общий образ мумии; у Анхет нет царского убора, светящихся глаз и примет какой-либо мумии из фильмов и игр, а имя придумано для курса.',
    'A bandaged head is the common image of a mummy; Ankhet has no royal headdress, no glowing eyes and no feature of any mummy from films or games, and the name was invented for the course.',
  ),
  models: ['origami.model.bandaged-ankhet', 'origami.model.bandaged-ankhet.v2'],
};
