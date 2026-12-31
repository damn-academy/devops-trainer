import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Sheet ghost: a white sheet with two dark eyes, folded from a 1:2.5 strip with the black side up.
// The eyes are the uncovered black side of the paper: the pointed right end, folded back over the
// strip, leaves a white triangle on the black, and the folded-over left end closes the black patch
// just past the point of that triangle, so two black triangles remain. The long edges close the eyes
// from above and below, wedges taper the figure towards the head, and bevels round the head into a dome.

const c = P.corner;

interface Shape { f: number; g: number; e: number; k: number; t: number }

const T = (ru: string, en: string) => bi(ru, en);
const RATIO = 1 / 2.2;
const Hh = RATIO;
const m = Hh / 2;
const Xl = (x: number) => L.now([x, 0], [x, Hh]);
const Yl = (y: number) => L.now([0, y], [1, y]);
const pp = P.paper;

function ghostSteps(s: Shape, laid = false) {
  const { f, g, e, k, t } = s;
  const R = m - e - t;
  const cx = f - R;
  const cap = R * 0.12;
  /** A point of the dome outline at `deg` from the axis of the model, on the lower side, and its mirror on the upper side. */
  const q = (deg: number): [number, number] => [cx + R * Math.cos((deg * Math.PI) / 180), m - R * Math.sin((deg * Math.PI) / 180)];
  const qm = (deg: number): [number, number] => [q(deg)[0], Hh - q(deg)[1]];
  return [
    {
      do: [valley({ line: L.now([1 - k, 0], [1, m]), moving: c('br') })],
      say: T(
        `${laid ? '' : 'Положите полоску чёрной стороной вверх и длинной стороной к себе. '}Сложите правый нижний угол вверх по косой линии от точки на нижнем крае, отстоящей от правого конца примерно на треть длины, к середине правого края.`,
        `${laid ? '' : 'Lay the strip black side up with a long side towards you. '}Fold the lower right corner up along a slanted line from a point on the bottom edge about a third of the length from the right end to the middle of the right edge.`,
      ),
      check: T('Справа снизу лежит белый треугольник, его кончик заходит за середину высоты.', 'A white triangle lies at the lower right, and its tip reaches past the middle of the height.'),
    },
    {
      do: [valley({ line: L.now([1 - k, Hh], [1, m]), moving: c('tr') })],
      say: T(
        'Так же сложите вниз правый верхний угол. Правый конец полоски стал острым, как наконечник стрелы.',
        'Fold the upper right corner down in the same way. The right end of the strip is now pointed like an arrowhead.',
      ),
      check: T('Справа полоска заканчивается острием, обе косые стороны белые.', 'The strip ends in a point on the right, and both slanted sides are white.'),
    },
    {
      do: [valley({ line: Xl(f), moving: pp(0.97, m), layers: 'all' })],
      say: T(
        'Сложите острый конец влево по вертикальной линии через точки, где начинаются косые сгибы. Белый треугольник ляжет на чёрную полоску остриём влево.',
        'Fold the pointed end to the left along a vertical line through the points where the slanted folds begin. The white triangle lies on the black strip with its point to the left.',
      ),
      check: T('Правый край полоски снова прямой, на чёрном лежит белый треугольник.', 'The right edge of the strip is straight again, and a white triangle lies on the black paper.'),
    },
    {
      do: [valley({ line: Xl(g), moving: c('bl'), layers: 'all' })],
      say: T(
        'Сложите левый конец полоски вправо так, чтобы его край лёг чуть правее острия белого треугольника. Острие и край отворота разделяют чёрный участок на два треугольника: это будущие глаза.',
        'Fold the left end of the strip to the right so that its edge lies just to the right of the point of the white triangle. The point and the edge of the flap divide the black patch into two triangles, which will become the eyes.',
      ),
      check: T(
        'Между краем белого отворота и белым треугольником видны два чёрных треугольника, верхний и нижний.',
        'Two black triangles, an upper and a lower one, show between the edge of the white flap and the white triangle.',
      ),
    },
    {
      do: [valley({ line: Yl(e), moving: pp(0.5, 0.002), layers: 'all' })],
      say: T(
        'Подогните нижний длинный край вверх узкой полоской, примерно на седьмую часть ширины модели.',
        'Fold the lower long edge up as a narrow strip, about a seventh of the width of the model.',
      ),
      check: T('Нижний край модели белый и ровный, нижний глаз стал меньше.', 'The bottom edge of the model is white and straight, and the lower eye is smaller.'),
    },
    {
      do: [valley({ line: Yl(Hh - e), moving: pp(0.5, Hh - 0.002), layers: 'all' })],
      say: T(
        'Так же подогните вниз верхний длинный край. Теперь оба глаза закрыты белым со всех сторон.',
        'Fold the upper long edge down in the same way. Both eyes are now surrounded by white on every side.',
      ),
      check: T('Чёрного видно только два треугольника посередине.', 'Only two black triangles in the middle are still visible.'),
    },
    {
      do: [mountain({ line: L.now([g, e], [f, e + t]), moving: P.now(f - 0.003, e + 0.001), layers: 'all' })],
      say: T(
        'Отогните назад узкий клин вдоль нижнего длинного края: у левого конца клин сходит на нет, а к правому расширяется примерно до полусантиметра. Фигура станет чуть уже к макушке, а подол останется широким.',
        'Fold a narrow wedge behind along the lower long edge: the wedge starts at nothing at the left end and widens to about half a centimetre at the right end. The figure becomes slightly narrower towards the top of the head, and the hem stays wide.',
      ),
      check: T('Нижний край модели слегка скошен к правому концу.', 'The lower edge of the model slopes slightly towards the right end.'),
    },
    {
      do: [mountain({ line: L.now([g, Hh - e], [f, Hh - e - t]), moving: P.now(f - 0.003, Hh - e - 0.001), layers: 'all' })],
      say: T('Так же отогните назад клин вдоль верхнего длинного края.', 'Fold a wedge behind along the upper long edge in the same way.'),
      check: T('Модель сужается к правому концу одинаково с обеих сторон, а слева остались два острых угла подола.', 'The model narrows equally on both sides towards the right end, and two sharp corners of the hem remain on the left.'),
    },
    {
      do: [mountain({ line: L.now(q(90), q(45)), moving: P.now(f - 0.003, e + t + 0.001), layers: 'all' })],
      say: T(
        'Отогните назад правый нижний угол модели длинным пологим скосом: от нижнего края, отступив от правого конца на половину ширины модели, к правому концу.',
        'Fold the lower right corner of the model behind with a long, shallow bevel: from the lower edge, half the width of the model away from the right end, towards the right end.',
      ),
      check: T('Справа снизу угол срезан длинным пологим скосом.', 'The lower right corner is cut off with a long, shallow bevel.'),
    },
    {
      do: [mountain({ line: L.now(qm(90), qm(45)), moving: P.now(f - 0.003, Hh - e - t - 0.001), layers: 'all' })],
      say: T('Так же отогните назад правый верхний угол.', 'Fold the upper right corner behind in the same way.'),
      check: T('Правый конец модели скошен с обеих сторон одинаково.', 'The right end of the model is bevelled equally on both sides.'),
    },
    {
      do: [mountain({ line: L.now(q(45), q(0)), moving: P.now(f - 0.002, (q(0)[1] + q(45)[1]) / 2 - 0.01), layers: 'all' })],
      say: T(
        'Отогните назад уголок, который остался снизу у правого конца, вторым скосом, покруче первого.',
        'Fold the corner left at the lower side of the right end behind with a second bevel, steeper than the first.',
      ),
      check: T('Снизу правый конец скруглён двумя скосами.', 'The lower side of the right end is rounded with two bevels.'),
    },
    {
      do: [mountain({ line: L.now(qm(45), qm(0)), moving: P.now(f - 0.002, Hh - (q(0)[1] + q(45)[1]) / 2 + 0.01), layers: 'all' })],
      say: T('Так же отогните назад верхний уголок.', 'Fold the upper corner behind in the same way.'),
      check: T('Правый конец скруглён одинаково с обеих сторон.', 'The right end is rounded equally on both sides.'),
    },
    {
      do: [mountain({ line: L.now([f - cap, 0], [f - cap, Hh]), moving: P.now(f - 0.002, m), layers: 'all' })],
      say: T(
        'Отогните назад самый кончик правого конца по прямой линии поперёк модели. Правый конец стал округлым куполом: это макушка привидения.',
        'Fold the very tip of the right end behind along a straight line across the model. The right end is now a rounded dome: this is the top of the ghost’s head.',
      ),
      check: T('Правый конец модели похож на купол, а левый конец прямой, с двумя острыми углами подола.', 'The right end of the model looks like a dome, and the left end is straight with the two sharp corners of the hem.'),
    },
    {
      do: [rotate({ deg: 90 })],
      say: T(
        'Поверните модель так, чтобы макушка смотрела вверх. Привидение в белой простыне смотрит на вас двумя чёрными глазами.',
        'Turn the model so that the top of the head points up. The ghost in its white sheet looks at you with two black eyes.',
      ),
      check: T(
        'Белая фигура стоит макушкой вверх, под макушкой два чёрных глаза, скошенных к середине.',
        'The white figure stands with its head up, and below the top of the head there are two black eyes slanting towards the middle.',
      ),
    },
  ];
}

export const ghost: ModelDef = {
  id: 'origami.model.ghost',
  title: bi('Привидение-простыня', 'Sheet ghost'),
  blurb: bi(
    'Белое привидение в простыне с двумя чёрными глазами, сложенное из полоски бумаги. Глаза ничем не рисуют: это чёрная сторона листа, которую сгибы оставили открытой.',
    'A white ghost in a sheet with two black eyes, folded from a strip of paper. Nothing is drawn for the eyes: they are the black side of the sheet that the folds leave uncovered.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж общий, схема придумана для курса damn.academy.', 'The character is generic; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схему придумали для курса и проверили складыванием на движке: каждый шаг ложится плоско, а итоговый силуэт сверен с картинкой. Глаза здесь ничем не нарисованы, это открытый участок чёрной стороны полоски. Острый правый конец, отогнутый назад на полоску, кладёт на чёрное белый треугольник, а отворот левого конца закрывает чёрное чуть правее его острия, и от чёрного участка остаются два треугольника. Подогнутые длинные края закрывают глаза сверху и снизу, узкие клинья вдоль краёв сужают фигуру к макушке, так что подол выходит шире, а два скоса с каждой стороны и отогнутый кончик складывают из правого конца округлый купол. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram was designed for the course and checked by folding it on the engine: every step lies flat, and the final silhouette was compared with the picture. Nothing is drawn for the eyes: they are an open patch of the black side of the strip. The pointed right end, folded back over the strip, lays a white triangle on the black, and the folded-over left end covers the black just past the point of that triangle, so two black triangles remain. The long edges, folded in, close the eyes from above and below, narrow wedges along the edges taper the figure towards the top so that the hem comes out wider, and two bevels on each side plus the folded-back tip turn the right end into a rounded dome. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['ghost', 'eyes', 'colour-change', 'gallery:ghost'],
    occasions: ['party', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.rotate', 'origami.colour-change'],
  },
  paper: { shape: 'rect', ratio: 2.2, sizeCm: [12, 26.4], front: 'paper.black', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 6,
  steps: ghostSteps({ f: 0.7, g: 0.215, e: 0.06, k: 0.3, t: 0.02 }),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.ghost */ [[0.6159, -0.0064], [0.6027, 0.3151], [0.5528, 0.4355], [0.4913, 0.4609], [0.406, 0.4609], [0.3445, 0.4355], [0.2946, 0.3151], [0.2814, -0.0064]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.ghost.v2',
      title: bi('Сердитое привидение', 'Grumpy ghost'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Острый конец полоски длиннее, поэтому глаза выходят большими и сильно скошенными к середине, и привидение хмурится. Начинается схема с разметочной складки вдоль полоски.',
        'The pointed end of the strip is longer, so the eyes come out large and slanting steeply towards the middle, and the ghost frowns. The diagram starts with a reference crease along the strip.',
      ),
      steps: [
        {
          do: [foldUnfold({ line: Yl(m), moving: c('tr'), layers: 'all', as: 'valley' })],
          say: bi(
            'Положите полоску чёрной стороной вверх и длинной стороной к себе, сложите её пополам вдоль, совместив длинные края, и разверните. Складка посередине покажет, куда класть кончики косых сгибов на правом конце.',
            'Lay the strip black side up with a long side towards you, fold it in half lengthwise so that the long edges meet, and unfold. The crease along the middle shows where the slanted folds at the right end meet.',
          ),
          check: bi('Вдоль всей полоски посередине идёт одна складка.', 'One crease runs along the middle of the whole strip.'),
        },
        ...ghostSteps({ f: 0.74, g: 0.25, e: 0.05, k: 0.34, t: 0.02 }, true),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.ghost.v2 */ [[0.6628, -0.0083], [0.65, 0.3072], [0.5968, 0.4356], [0.5311, 0.4628], [0.44, 0.4628], [0.3744, 0.4356], [0.3212, 0.3072], [0.3083, -0.0083]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const ghostGallery = {
  slug: 'ghost',
  name: bi('Привидение', 'Ghost'),
  archetype: bi('привидение в белой простыне', 'a ghost in a white sheet'),
  recognisedBy: bi(
    'Привидение узнают по белой фигуре-простыне без рук и двум тёмным глазам.',
    'The ghost is recognised by the white sheet-like figure without arms and its two dark eyes.',
  ),
  rightsCheck: bi(
    'Привидение в простыне — общий образ; силуэт не повторяет ни одного персонажа из фильмов, игр или мультфильмов.',
    'The sheet ghost is a shared image; the silhouette copies no character from films, games or cartoons.',
  ),
  models: ['origami.model.ghost', 'origami.model.ghost.v2'],
};
