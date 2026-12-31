import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Eclipse Knight: a dark helmeted knight of an imaginary star order.
// Recognisable by the closed helmet with a narrow pale visor slit, never by any film helmet:
// the crest is a plain gable, there is no mouth grille, no flared neck guard and no lenses.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const centre = L.through(P.mid('bottom'), P.mid('top'));

export const eclipseKnight: ModelDef = {
  id: 'origami.model.eclipse-knight',
  title: bi('Рыцарь Затмения: шлем', 'Eclipse Knight: helmet'),
  blurb: bi(
    'Закрытый шлем рыцаря звёздного ордена с узкой светлой прорезью забрала, сложенный из квадрата за восемь шагов.',
    'The closed helmet of a knight of a star order, with a narrow pale visor slit, folded from a square in eight steps.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Персонаж и схема придуманы для курса damn.academy.',
      'The character and the diagram were designed for the damn.academy course.',
    ),
    sources: [],
  },
  designNote: bi(
    'Шлем сложен без базовой формы: два угла образуют двускатный гребень, нижний край даёт подбородник, а полоска, отогнутая обратно, открывает светлую сторону бумаги и становится прорезью забрала. Узнаваемость держится на тёмном закрытом силуэте и одной светлой горизонтальной прорези. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The helmet uses no base: two corners form a gabled crest, the bottom edge becomes the chin guard, and a strip folded back shows the pale side of the paper as the visor slit. The character is recognised by the dark closed silhouette and the single pale horizontal slit. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['knight', 'helmet', 'space', 'colour-change', 'gallery:eclipse-knight'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.silver', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: centre, moving: c('br'), layers: 'all', as: 'valley' })],
      say: bi(
        'Положите квадрат серебристой стороной вверх. Сложите его пополам справа налево и разверните: вертикальная складка посередине понадобится как ориентир.',
        'Lay the square silver side up. Fold it in half from right to left and unfold: the vertical crease down the middle is the landmark for the next folds.',
      ),
      check: bi(
        'Посередине листа сверху вниз идёт одна ровная складка, лист снова лежит плоско.',
        'One straight crease runs down the middle of the sheet, and the sheet lies flat again.',
      ),
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.mid('left')), moving: c('tl') })],
      say: bi(
        'Сложите левый верхний угол к середине так, чтобы верхний край листа лёг на вертикальную складку. Чёрный треугольник станет левым скатом гребня.',
        'Fold the top left corner towards the middle so that the top edge of the sheet lies on the vertical crease. The black triangle becomes the left slope of the crest.',
      ),
      check: bi(
        'Сгиб идёт от середины верхнего края к середине левого края, а уголок касается вертикальной складки.',
        'The fold runs from the middle of the top edge to the middle of the left edge, and the corner touches the vertical crease.',
      ),
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.mid('right')), moving: c('tr') })],
      say: bi(
        'Так же сложите правый верхний угол. Два чёрных треугольника сходятся на вертикальной складке и образуют острый гребень шлема.',
        'Fold the top right corner in the same way. The two black triangles meet on the vertical crease and form the pointed crest of the helmet.',
      ),
      check: bi(
        'Нижние края обоих треугольников лежат на одной горизонтальной линии посередине листа.',
        'The lower edges of both triangles lie on one horizontal line across the middle of the sheet.',
      ),
    },
    {
      do: [valley({ line: O2(c('bl'), P.mid('left')), moving: c('bl'), layers: 'all' })],
      say: bi(
        'Поднимите нижний край вверх и положите его вплотную к нижним краям треугольников. Чёрная полоса внизу станет подбородником шлема.',
        'Fold the bottom edge up and lay it right against the lower edges of the triangles. The black band at the bottom becomes the chin guard of the helmet.',
      ),
      check: bi(
        'Серебристой бумаги спереди больше не видно: чёрная полоса снизу встречается с треугольниками без зазора.',
        'No silver paper shows at the front any more: the black band meets the triangles with no gap.',
      ),
    },
    {
      do: [valley({ line: O2(c('bl'), on(c('bl'), c('tl'), 7 / 16)), moving: on(on(c('bl'), c('br'), 0.3), on(c('tl'), c('tr'), 0.3), 0.03), layers: { top: 1 } })],
      say: bi(
        'Отогните верхний край чёрной полосы вниз на четверть её ширины. На сгибе откроется серебристая сторона: это прорезь забрала, сквозь которую рыцарь смотрит на мир.',
        'Fold the top edge of the black band down by a quarter of its width. The fold shows the silver side of the paper: this is the visor slit the knight looks through.',
      ),
      check: bi(
        'Под гребнем поперёк шлема лежит ровная серебристая полоса, а ниже неё снова чёрная бумага.',
        'An even silver stripe runs across the helmet below the crest, with black paper again below it.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(c('bl'), on(c('bl'), c('tl'), 7 / 16)), moving: c('bl'), layers: 'all' })],
          why: bi(
            'Сложены все слои сразу, поэтому нижняя часть шлема ушла наверх и прорези нет. Разверните последний сгиб и отогните только верхний слой полосы.',
            'All the layers were folded together, so the lower part of the helmet went up and there is no slit. Undo the last fold and fold down only the top layer of the band.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: O1(on(on(c('bl'), c('tl'), 1 / 4), on(c('br'), c('tr'), 1 / 4), 1 / 8), P.mid('left')), moving: on(c('bl'), c('tl'), 1 / 4), layers: 'all' })],
      say: bi(
        'Отогните левый нижний край назад по линии от точки на нижнем крае, отстоящей от угла на восьмую часть ширины, к левому концу прорези. Шлем сузится книзу, к подбородку.',
        'Fold the lower left edge behind along a line from a point on the bottom edge, one eighth of the width in from the corner, to the left end of the slit. The helmet narrows towards the chin.',
      ),
      check: bi(
        'Левый край шлема идёт наискосок от прорези вниз и внутрь, а отогнутая часть спрятана сзади.',
        'The left side of the helmet slopes down and inwards from the slit, and the folded part is hidden at the back.',
      ),
    },
    {
      do: [mountain({ line: O1(on(on(c('br'), c('tr'), 1 / 4), on(c('bl'), c('tl'), 1 / 4), 1 / 8), P.mid('right')), moving: on(c('br'), c('tr'), 1 / 4), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый нижний край, чтобы шлем стал симметричным.',
        'Fold the lower right edge behind in the same way, so that the helmet is symmetrical.',
      ),
      check: bi(
        'Обе стороны шлема сходятся к подбородку под одинаковым углом.',
        'Both sides of the helmet slope towards the chin at the same angle.',
      ),
    },
    {
      do: [mountain({ line: O2(P.mid('top'), P.on(centre, 7 / 8)), moving: P.mid('top'), layers: 'all' })],
      say: bi(
        'Отогните кончик гребня назад так, чтобы вершина легла на вертикальную складку на одну восьмую стороны листа ниже. Верх шлема станет плоским, и рыцарь готов.',
        'Fold the tip of the crest behind so that the point lands on the vertical crease one eighth of the sheet lower. The top of the helmet becomes flat, and the knight is finished.',
      ),
      check: bi(
        'Верх шлема срезан по прямой, по бокам гребень сходит вниз двумя скатами, а прорезь осталась посередине.',
        'The top of the helmet is cut off evenly, the crest slopes down on both sides, and the slit stays in the middle.',
      ),
    },
  ],
  alternatives: [
    {
      id: 'origami.model.eclipse-knight.v2',
      title: bi('Рыцарь Затмения: бюст в доспехах', 'Eclipse Knight: armoured bust'),
      blurb: bi(
        'Рыцарь по плечи: шлем с двумя косыми прорезями для глаз и широкие плечи с серебристыми наплечниками.',
        'The knight from the shoulders up: a helmet with two slanted eye slits and broad shoulders with silver pauldrons.',
      ),
      note: bi(
        'Версия посложнее: глаза, сужение шлема и наплечники складываются из уголков, которые в первой версии оставались нетронутыми.',
        'A harder version: the eyes, the narrower helmet and the pauldrons are folded from corners that the first version leaves untouched.',
      ),
      difficulty: 2,
      minutes: 12,
      steps: [
        {
          do: [foldUnfold({ line: centre, moving: c('br'), layers: 'all', as: 'valley' })],
          say: bi(
            'Положите квадрат серебристой стороной вверх. Сложите его пополам справа налево и разверните, чтобы посередине осталась вертикальная складка.',
            'Lay the square silver side up. Fold it in half from right to left and unfold, leaving a vertical crease down the middle.',
          ),
          check: bi(
            'Посередине листа сверху вниз идёт одна ровная складка, лист лежит плоско.',
            'One straight crease runs down the middle of the sheet, and the sheet lies flat.',
          ),
        },
        {
          do: [valley({ line: O1(P.mid('top'), P.mid('left')), moving: c('tl') })],
          say: bi(
            'Сложите левый верхний угол к середине так, чтобы верхний край лёг на вертикальную складку. Чёрный треугольник станет левой половиной шлема.',
            'Fold the top left corner towards the middle so that the top edge lies on the vertical crease. The black triangle becomes the left half of the helmet.',
          ),
          check: bi(
            'Кончик угла лежит на вертикальной складке посередине высоты листа.',
            'The tip of the corner lies on the vertical crease exactly halfway up the sheet.',
          ),
        },
        {
          do: [valley({ line: O1(P.mid('top'), P.mid('right')), moving: c('tr') })],
          say: bi(
            'Так же сложите правый верхний угол. Два треугольника вместе образуют шлем с острым гребнем.',
            'Fold the top right corner in the same way. Together the two triangles form a helmet with a pointed crest.',
          ),
          check: bi(
            'Кончики обоих углов сходятся в центре листа, а их нижние края лежат на одной горизонтальной линии.',
            'The tips of both corners meet at the centre of the sheet, and their lower edges lie on one horizontal line.',
          ),
        },
        {
          do: [valley({ line: O1(on(c('tl'), P.mid('top'), 1 / 8), on(c('tl'), P.mid('left'), 1 / 2)), moving: c('tl') })],
          say: bi(
            'Отогните кончик левого треугольника наружу, вверх и влево. Линия сгиба идёт от точки на вертикальной складке, на шестнадцатую часть стороны выше кончика, к середине нижнего края треугольника. Серебристый уголок станет левым глазом, косой прорезью в шлеме.',
            'Fold the tip of the left triangle outwards, up and to the left. The fold runs from a point on the vertical crease, one sixteenth of the side above the tip, to the middle of the lower edge of the triangle. The silver corner becomes the left eye, a slanted slit in the helmet.',
          ),
          check: bi(
            'В нижней части шлема слева появился узкий серебристый треугольник, вытянутый вдоль нижнего края.',
            'A narrow silver triangle has appeared at the bottom of the helmet on the left, stretched along the lower edge.',
          ),
          mistakes: [
            {
              do: [valley({ line: O1(on(c('tl'), P.mid('top'), 1 / 2), on(c('tl'), P.mid('left'), 1 / 2)), moving: c('tl') })],
              why: bi(
                'Сгиб начат слишком высоко на вертикальной складке, поэтому глаз вышел широким треугольником и похож на маску. Разверните уголок и начните сгиб у самого кончика.',
                'The fold starts too high on the vertical crease, so the eye is a wide triangle that looks like a mask. Unfold the corner and start the fold right next to the tip.',
              ),
            },
          ],
        },
        {
          do: [valley({ line: O1(on(c('tr'), P.mid('top'), 1 / 8), on(c('tr'), P.mid('right'), 1 / 2)), moving: c('tr') })],
          say: bi(
            'Так же отогните кончик правого треугольника вверх и вправо. Две прорези сходятся к середине шлема, и взгляд рыцаря становится строгим.',
            'Fold the tip of the right triangle up and to the right in the same way. The two slits slope towards the middle of the helmet, which gives the knight a stern look.',
          ),
          check: bi(
            'Два серебристых глаза одинаковы по размеру и сходятся к вертикальной складке.',
            'The two silver eyes are the same size and slope towards the vertical crease.',
          ),
        },
        {
          do: [mountain({ line: O1(on(on(c('bl'), c('tl'), 1 / 2), on(c('br'), c('tr'), 1 / 2), 1 / 8), on(on(c('bl'), c('tl'), 3 / 4), on(c('br'), c('tr'), 3 / 4), 1 / 4)), moving: P.mid('left'), layers: 'all' })],
          say: bi(
            'Отогните левый край назад по линии от точки на нижнем крае шлема, в восьмой части ширины от левого края, к середине левого ската гребня. Шлем станет уже, а плечи останутся широкими.',
            'Fold the left side behind along a line from a point on the lower edge of the helmet, one eighth of the width in from the left edge, to the middle of the left slope of the crest. The helmet becomes narrower while the shoulders stay broad.',
          ),
          check: bi(
            'Левая сторона шлема стала круче гребня, а всё отогнутое спрятано сзади.',
            'The left side of the helmet is now steeper than the crest, and everything folded is hidden at the back.',
          ),
        },
        {
          do: [mountain({ line: O1(on(on(c('bl'), c('tl'), 1 / 2), on(c('br'), c('tr'), 1 / 2), 7 / 8), on(on(c('bl'), c('tl'), 3 / 4), on(c('br'), c('tr'), 3 / 4), 3 / 4)), moving: P.mid('right'), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый край, чтобы шлем стал симметричным.',
            'Fold the right side behind in the same way, so that the helmet is symmetrical.',
          ),
          check: bi(
            'Обе стороны шлема наклонены одинаково, а глаза остались целыми.',
            'Both sides of the helmet slope equally, and the eyes are still whole.',
          ),
        },
        {
          do: [valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), layers: 'all' })],
          say: bi(
            'Поднимите нижний край и положите его вплотную к нижнему краю шлема. Чёрная полоса станет плечами рыцаря, и они выступят по бокам шире шлема.',
            'Fold the bottom edge up and lay it right against the lower edge of the helmet. The black band becomes the knight\'s shoulders, which stick out wider than the helmet on both sides.',
          ),
          check: bi(
            'Верхний край полосы касается нижних краёв глаз, а по бокам от шлема видны ровные уступы плеч.',
            'The top edge of the band touches the lower edges of the eyes, and even shoulder steps show on both sides of the helmet.',
          ),
        },
        {
          do: [valley({ line: O1(on(c('bl'), c('br'), 1 / 8), on(c('bl'), c('tl'), 1 / 8)), moving: c('bl') })],
          say: bi(
            'Отогните левый верхний угол полосы вниз по линии, которая отсекает от верхнего и бокового края по восьмой части ширины листа. Серебристый треугольник станет наплечником.',
            'Fold the top left corner of the band down along a line that cuts one eighth of the sheet\'s width off the top and the side edge. The silver triangle becomes a pauldron.',
          ),
          check: bi(
            'На левом плече лежит серебристый треугольник, а его косой край идёт от плеча вниз и наружу.',
            'A silver triangle lies on the left shoulder, and its slanted edge runs from the shoulder down and outwards.',
          ),
        },
        {
          do: [valley({ line: O1(on(c('br'), c('bl'), 1 / 8), on(c('br'), c('tr'), 1 / 8)), moving: c('br') })],
          say: bi(
            'Так же отогните правый верхний угол полосы, чтобы наплечники были одинаковыми.',
            'Fold the top right corner of the band in the same way, so that the two pauldrons match.',
          ),
          check: bi(
            'Оба наплечника одного размера и лежат симметрично по сторонам от шлема.',
            'Both pauldrons are the same size and lie symmetrically on either side of the helmet.',
          ),
        },
        {
          do: [mountain({ line: O2(P.mid('top'), P.on(centre, 7 / 8)), moving: P.mid('top'), layers: 'all' })],
          say: bi(
            'Отогните кончик гребня назад так, чтобы вершина легла на вертикальную складку на одну восьмую стороны листа ниже. Верх шлема станет плоским, и бюст рыцаря готов.',
            'Fold the tip of the crest behind so that the point lands on the vertical crease one eighth of the sheet lower. The top of the helmet becomes flat, and the knight\'s bust is finished.',
          ),
          check: bi(
            'Верх шлема срезан по прямой, глаза смотрят вниз к середине, а плечи с наплечниками шире шлема.',
            'The top of the helmet is cut off evenly, the eyes slope down towards the middle, and the shoulders with their pauldrons are wider than the helmet.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.eclipse-knight.v2 */ [[0.0, 0.25], [0.0, 0.375], [0.125, 0.5], [0.25, 0.75], [0.4375, 0.9375], [0.5625, 0.9375], [0.75, 0.75], [0.875, 0.5], [1.0, 0.375], [1.0, 0.25]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.eclipse-knight */ [[0.0, 0.5], [0.4375, 0.9375], [0.5625, 0.9375], [1.0, 0.5], [0.875, 0.25], [0.125, 0.25]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const eclipseKnightGallery = {
  slug: 'eclipse-knight',
  name: bi('Рыцарь Затмения', 'Eclipse Knight'),
  archetype: bi('тёмный космический рыцарь в шлеме и плаще', 'a dark helmeted space knight with a cape'),
  recognisedBy: bi(
    'Рыцаря узнают по тёмному закрытому шлему с двускатным гребнем и узким светлым прорезям: в простой версии это одна прорезь забрала, в бюсте — две косые прорези для глаз над широкими плечами.',
    'The knight is recognised by the dark closed helmet with a gabled crest and narrow pale slits: one visor slit in the simple version, two slanted eye slits above broad shoulders in the bust.',
  ),
  rightsCheck: bi(
    'Шлем не повторяет ни одного киношного: у него двускатный гребень и прямые прорези, нет решётки рта, линз и расширенного назатыльника, а имя придумано для курса.',
    'The helmet copies no film helmet: it has a gabled crest and straight slits, with no mouth grille, no lenses and no flared neck guard, and the name was invented for the course.',
  ),
  models: ['origami.model.eclipse-knight', 'origami.model.eclipse-knight.v2'],
};
