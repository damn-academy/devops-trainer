import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver } from '../../../../engine/fold/ops';
import { O1, O2, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Violet Comet: a caped superhero of our own.
// Recognisable by the violet suit, the wide cape flaring behind the shoulders,
// the gold mask and the gold boots; no letter, bat or red-blue-yellow scheme.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const X = P.center();
/** A point of a corner flap right next to its corner: selects that flap alone. */
const tip = (k: 'bl' | 'br' | 'tl' | 'tr') => on(c(k), X, 0.02);
/** The fold line across the half-diagonal from the centre towards `q`, at fraction `s` of it. */
const across = (q: Pt, s: number) => O4(on(X, q, s), L.through(X, on(X, q, 0.3)));
const diagonal = L.through(c('bl'), c('tr'));

const hero = [
  {
    do: [foldUnfold({ line: diagonal, moving: c('br'), layers: 'all', as: 'valley' })],
    say: bi(
      'Положите квадрат золотой стороной вверх, сложите его пополам по диагонали и разверните. Складка отметит центр листа.',
      'Lay the square gold side up, fold it in half along a diagonal and unfold. The crease marks the centre of the sheet.',
    ),
    check: bi('Через лист от угла до угла идёт одна складка.', 'One crease runs across the sheet from corner to corner.'),
  },
  {
    do: [valley({ line: O2(c('tl'), X), moving: c('tl') })],
    say: bi('Сложите левый верхний угол точно в центр листа.', 'Fold the top left corner exactly to the centre of the sheet.'),
    check: bi('Кончик угла лежит на складке посередине листа.', 'The tip of the corner lies on the crease in the middle of the sheet.'),
  },
  {
    do: [valley({ line: O2(c('tr'), X), moving: c('tr') })],
    say: bi('Так же сложите в центр правый верхний угол.', 'Fold the top right corner to the centre in the same way.'),
    check: bi('Два фиолетовых треугольника встречаются в центре вершинами.', 'Two violet triangles meet with their tips at the centre.'),
  },
  {
    do: [valley({ line: O2(c('br'), X), moving: c('br') })],
    say: bi('Сложите в центр правый нижний угол.', 'Fold the bottom right corner to the centre.'),
    check: bi('Три угла сошлись в центре.', 'Three corners meet at the centre.'),
  },
  {
    do: [valley({ line: O2(c('bl'), X), moving: c('bl') })],
    say: bi('Сложите в центр последний угол.', 'Fold the last corner to the centre.'),
    check: bi('Спереди квадрат целиком фиолетовый, и все четыре угла сошлись в центре.', 'The front of the square is all violet, and all four corners meet at the centre.'),
  },
  {
    do: [rotate({ deg: 45 })],
    say: bi('Поверните квадрат так, чтобы он стоял на стороне.', 'Turn the square so that it stands on a side.'),
  },
  {
    do: [turnOver({ axis: 'vertical' })],
    say: bi(
      'Переверните модель. Гладкая фиолетовая сторона станет костюмом героя, а из клапанов сзади выйдут голова, плащ и ноги.',
      'Turn the model over. The smooth violet side becomes the hero’s suit, and the flaps behind will give the head, the cape and the legs.',
    ),
  },
  {
    do: [mountain({ line: across(c('tr'), 0.48), moving: tip('tr') })],
    say: bi(
      'Найдите сзади верхний клапан и выведите его кончик вверх почти целиком: над плечами поднимется голова.',
      'Find the top flap behind and bring its tip up almost completely: the head rises above the shoulders.',
    ),
    check: bi('Над верхним краем стоит фиолетовый треугольник.', 'A violet triangle stands above the top edge.'),
    mistakes: [
      {
        do: [mountain({ line: across(c('tr'), 0.48), moving: tip('tr'), layers: 'all' })],
        why: bi(
          'Сложены все слои, и назад ушёл верх костюма. Разверните сгиб и отогните только задний клапан.',
          'All the layers were folded, so the top of the suit went behind. Undo the fold and fold only the back flap.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: O2(tip('tr'), on(X, c('tr'), 0.62)), moving: tip('tr') })],
    say: bi(
      'Загните вершину головы вниз на лицо примерно на треть её высоты. Золотой треугольник станет маской.',
      'Fold the top of the head down over the face by about a third of its height. The gold triangle becomes the mask.',
    ),
    check: bi('На голове лежит золотой треугольник вершиной вниз, а голова сверху стала плоской.', 'A gold triangle lies on the head, pointing down, and the head is now flat on top.'),
  },
  {
    do: [mountain({ line: O1(P.mid('top'), on(P.mid('left'), P.mid('bottom'), 0.2)), moving: tip('tl') })],
    say: bi(
      'Выведите левый задний клапан наружу косым сгибом от левого плеча вниз: край плаща расширится книзу.',
      'Bring the left back flap outwards with a slanting fold from the left shoulder downwards: the edge of the cape widens towards the bottom.',
    ),
    check: bi('Слева от фигуры выступает фиолетовый клин, широкий внизу.', 'A violet wedge, wide at the bottom, sticks out on the left of the figure.'),
  },
  {
    do: [mountain({ line: O1(P.mid('right'), on(P.mid('bottom'), P.mid('left'), 0.2)), moving: tip('br') })],
    say: bi('Так же выведите правый клапан: плащ раскинулся за плечами.', 'Bring out the right flap in the same way: the cape spreads out behind the shoulders.'),
    check: bi('Плащ выступает с обеих сторон одинаково.', 'The cape sticks out equally on both sides.'),
  },
  {
    do: [mountain({ line: across(c('bl'), 0.42), moving: tip('bl') })],
    say: bi('Выведите нижний клапан вниз: это ноги героя.', 'Bring the bottom flap down: these are the hero’s legs.'),
    check: bi('Под фигурой выступает фиолетовый треугольник.', 'A violet triangle sticks out below the figure.'),
  },
  {
    do: [valley({ line: O2(tip('bl'), on(X, c('bl'), 0.8)), moving: tip('bl') })],
    say: bi('Загните кончик ног вверх, чтобы показались золотые сапоги.', 'Fold the tip of the legs up so that the gold boots show.'),
    check: bi('Внизу на ногах виден золотой уголок.', 'A gold corner shows at the bottom of the legs.'),
  },
];

export const violetComet: ModelDef = {
  id: 'origami.model.violet-comet',
  title: bi('Фиолетовая Комета', 'Violet Comet'),
  blurb: bi(
    'Супергерой в фиолетовом костюме с широким плащом, золотой маской и золотыми сапогами, сложенный из квадрата за тринадцать шагов.',
    'A superhero in a violet suit with a wide cape, a gold mask and gold boots, folded from a square in thirteen steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Фигура сложена из «конвертика»: четыре угла сложены в центр, модель перевёрнута, и клапаны, спрятанные сзади, выведены наружу. Верхний клапан стал головой, боковые выведены косыми сгибами от плеч и раскрылись за спиной клиньями плаща, нижний стал ногами. Кончики головы и ног загнуты на лицевую сторону и показывают золотую изнанку: так появились маска и сапоги. Эмблему на груди мы не делали: герой узнаётся по плащу, маске и сапогам. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The figure starts from a blintz: the four corners go to the centre, the model is turned over, and the flaps hidden behind are brought out. The top flap becomes the head, the side flaps come out with slanting folds from the shoulders and spread behind the back as the wedges of the cape, and the bottom flap becomes the legs. The tips of the head and the legs are folded over the front to show the gold reverse side, which gives the mask and the boots. We left out a chest emblem: the hero is recognised by the cape, the mask and the boots. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['superhero', 'cape', 'mask', 'colour-change', 'gallery:violet-comet'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.purple', back: 'paper.gold', kinds: ['kami', 'duo'] },
  difficulty: 2,
  minutes: 12,
  steps: hero,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.violet-comet */ [[-0.0439, 0.3912], [0.1464, 0.8536], [0.1747, 0.8536], [0.3586, 1.0374], [0.6414, 1.0374], [0.8253, 0.8536], [0.8536, 0.8536], [1.0439, 0.3912], [0.8536, 0.3128], [0.8536, 0.1464], [0.7404, 0.1464], [0.5778, -0.0162], [0.4222, -0.0162], [0.2596, 0.1464], [0.1464, 0.1464], [0.1464, 0.3128]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.violet-comet.v2',
      title: bi('Фиолетовая Комета в перчатках', 'Violet Comet with gauntlets'),
      difficulty: 2,
      minutes: 15,
      note: bi(
        'Тот же герой, у которого на концах плаща появляются золотые уголки, похожие на перчатки поднятых рук: пятнадцать шагов.',
        'The same hero, with gold corners at the ends of the cape that look like the gauntlets of raised arms: fifteen steps.',
      ),
      steps: [
        ...hero,
        {
          do: [valley({ line: O2(tip('tl'), on(X, c('tl'), 0.85)), moving: tip('tl') })],
          say: bi(
            'Загните самый кончик левого клина плаща к фигуре. Золотой уголок станет перчаткой.',
            'Fold the very tip of the left wedge of the cape towards the figure. The gold corner becomes a gauntlet.',
          ),
          check: bi('На конце левого клина виден золотой уголок.', 'A gold corner shows at the end of the left wedge.'),
          mistakes: [
            {
              do: [valley({ line: O2(tip('tl'), on(X, c('tl'), 0.6)), moving: tip('tl') })],
              why: bi(
                'Загнуто слишком много, и плащ стал коротким. Разверните сгиб и загните только самый кончик.',
                'Too much was folded, and the cape became short. Undo the fold and fold only the very tip.',
              ),
            },
          ],
        },
        {
          do: [valley({ line: O2(tip('br'), on(X, c('br'), 0.85)), moving: tip('br') })],
          say: bi('Так же сделайте перчатку справа. Герой готов.', 'Make the gauntlet on the right in the same way. The hero is finished.'),
          check: bi('На обоих концах плаща видны одинаковые золотые уголки.', 'Matching gold corners show at both ends of the cape.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.violet-comet.v2 */ [[-0.0116, 0.4698], [0.1464, 0.8536], [0.1747, 0.8536], [0.3586, 1.0374], [0.6414, 1.0374], [0.8253, 0.8536], [0.8536, 0.8536], [1.0116, 0.4698], [0.9653, 0.3589], [0.8536, 0.3128], [0.8536, 0.1464], [0.7404, 0.1464], [0.5778, -0.0162], [0.4222, -0.0162], [0.2596, 0.1464], [0.1464, 0.1464], [0.1464, 0.3128], [0.0347, 0.3589]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const violetCometGallery = {
  slug: 'violet-comet',
  name: bi('Фиолетовая Комета', 'Violet Comet'),
  archetype: bi('супергерой в плаще', 'a caped superhero'),
  recognisedBy: bi(
    'Героя узнают по широкому плащу, который раскрывается за плечами, по золотой маске и золотым сапогам на фиолетовом костюме.',
    'The hero is recognised by the wide cape spreading behind the shoulders and by the gold mask and gold boots on the violet suit.',
  ),
  rightsCheck: bi(
    'Плащ и маска — общие черты жанра; у Кометы фиолетово-золотой костюм без букв, летучих мышей и красно-сине-жёлтой гаммы, а имя придумано для курса.',
    'A cape and a mask are common features of the genre; the Comet wears a violet and gold suit with no letters, bats or red-blue-yellow scheme, and the name was invented for the course.',
  ),
  models: ['origami.model.violet-comet', 'origami.model.violet-comet.v2'],
};
