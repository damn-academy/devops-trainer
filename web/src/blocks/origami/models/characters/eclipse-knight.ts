import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Eclipse Knight: a dark helmeted knight of an imaginary star order.
// Recognisable by the closed black helmet with a silver T-shaped slit, the shape of a
// historical closed helm; never by any film helmet: no mouth grille, no flared neck guard, no lenses.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const centre = L.through(P.mid('bottom'), P.mid('top'));
/** A point of the flat sheet: x from the left edge, y from the bottom edge. */
const row = (x: number, y: number) => P.paper(x, y);

export const eclipseKnight: ModelDef = {
  id: 'origami.model.eclipse-knight',
  title: bi('Рыцарь Затмения: шлем', 'Eclipse Knight: helmet'),
  blurb: bi(
    'Чёрный закрытый шлем рыцаря звёздного ордена с серебристой прорезью в виде буквы Т, сложенный из квадрата за шесть шагов.',
    'The black closed helmet of a knight of a star order, with a silver T-shaped slit, folded from a square in six steps.',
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
    'Шлем сложен без базовой формы. Два нижних угла поднимаются наискосок так, что их края не доходят до средней складки, и серебристая сторона бумаги между ними становится вертикальной прорезью для дыхания. Верхняя полоса опускается не до конца, и между ней и треугольниками остаётся щель для глаз. Вместе прорези складываются в букву Т, как на закрытых шлемах средневековых рыцарей, а острый подбородок и скруглённая макушка дают силуэт шлема. Первая версия читалась слепым зрителем как лодка или шляпа, поэтому во втором проходе силуэт и прорезь переделаны; узнаваемость проверена рендером настоящего движка. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The helmet uses no base. The two bottom corners are folded up at a slant so that their edges stop short of the middle crease, and the silver side of the paper between them becomes the vertical breathing slit. The top band is folded down not quite far enough, which leaves an eye slit between it and the triangles. Together the slits form the letter T, as on the closed helms of medieval knights, and the pointed chin and rounded crown give the outline of a helmet. A blind viewer read the first version as a boat or a hat, so the second pass redesigned the outline and the slit; the result was checked on a render of the real engine. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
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
        'Положите квадрат серебристой стороной вверх. Сложите его пополам справа налево и разверните: вертикальная складка посередине станет ориентиром для всех следующих сгибов.',
        'Lay the square silver side up. Fold it in half from right to left and unfold: the vertical crease down the middle is the landmark for all the folds that follow.',
      ),
      check: bi(
        'Посередине листа сверху вниз идёт одна ровная складка, и лист снова лежит плоско.',
        'One straight crease runs down the middle of the sheet, and the sheet lies flat again.',
      ),
    },
    {
      do: [valley({ line: O1(row(0, 0.47), row(0.47, 0)), moving: c('bl') })],
      say: bi(
        'Поднимите левый нижний угол наискосок так, чтобы нижний край встал вертикально и остановился чуть левее средней складки, не доходя до неё на ширину спички.',
        'Fold the bottom left corner up at a slant so that the bottom edge stands upright and stops just left of the middle crease, a matchstick\'s width short of it.',
      ),
      check: bi(
        'Слева внизу лежит чёрный треугольник, а между его вертикальным краем и средней складкой остаётся узкая серебристая полоска.',
        'A black triangle lies at the bottom left, and a narrow silver strip remains between its upright edge and the middle crease.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(row(0, 0.5), row(0.5, 0)), moving: c('bl') })],
          why: bi(
            'Край доведён до самой средней складки, поэтому прорезь для дыхания закрылась. Разверните угол и остановите край чуть раньше.',
            'The edge was taken all the way to the middle crease, so the breathing slit has closed. Unfold the corner and stop the edge a little earlier.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O1(row(0.53, 0), row(1, 0.47)), moving: c('br') })],
      say: bi(
        'Так же поднимите правый нижний угол. Два треугольника станут нижней частью забрала, а серебристая полоска между ними — вертикальной прорезью для дыхания.',
        'Fold the bottom right corner up in the same way. The two triangles become the lower part of the visor, and the silver strip between them becomes the vertical breathing slit.',
      ),
      check: bi(
        'Низ листа сузился к середине острым клином, а посередине клина сверху донизу идёт ровная серебристая прорезь.',
        'The bottom of the sheet now narrows to the middle in a sharp wedge, and an even silver slit runs down the middle of the wedge.',
      ),
    },
    {
      do: [valley({ line: O1(row(0, 0.76), row(1, 0.76)), moving: c('tl'), layers: 'all' })],
      say: bi(
        'Сложите верхний край вниз по горизонтали так, чтобы его край остановился немного выше верхних уголков треугольников. Между чёрной полосой и треугольниками останется серебристая щель для глаз.',
        'Fold the top edge down horizontally so that it stops a little above the top corners of the triangles. A silver eye slit remains between the black band and the triangles.',
      ),
      check: bi(
        'Поперёк шлема идёт узкая серебристая щель, и вместе с вертикальной прорезью она складывается в букву Т.',
        'A narrow silver slit runs across the helmet, and together with the vertical slit it forms the letter T.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(row(0, 0.735), row(1, 0.735)), moving: c('tl'), layers: 'all' })],
          why: bi(
            'Полоса опущена слишком низко и закрыла щель для глаз. Разверните сгиб и опустите край чуть меньше.',
            'The band was folded down too far and covers the eye slit. Unfold it and bring the edge down a little less.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: L.now([0, 0.6], [0.16, 0.76]), moving: P.now(0.01, 0.75), layers: 'all' })],
      say: bi(
        'Отогните левый верхний угол шлема назад косым сгибом, чтобы скруглить макушку.',
        'Fold the top left corner of the helmet behind with a slanting fold to round off the crown.',
      ),
      check: bi('Левый верхний угол срезан наискосок, и всё отогнутое спрятано сзади.', 'The top left corner is cut off at a slant, and everything folded is hidden at the back.'),
    },
    {
      do: [mountain({ line: L.now([1, 0.6], [0.84, 0.76]), moving: P.now(0.99, 0.75), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый верхний угол. Закрытый шлем рыцаря с прорезью в виде буквы Т готов.',
        'Fold the top right corner behind in the same way. The knight\'s closed helmet with its T-shaped slit is finished.',
      ),
      check: bi(
        'Шлем симметричен: сверху скруглённая чёрная макушка, посередине серебристая буква Т, внизу острый подбородок.',
        'The helmet is symmetrical: a rounded black crown at the top, a silver letter T in the middle and a pointed chin at the bottom.',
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
        flat: { silhouette: /* sil:origami.model.eclipse-knight.v2 */ [[0, 0.25], [1, 0.25], [1, 0.375], [0.875, 0.5], [0.75, 0.75], [0.5625, 0.9375], [0.4375, 0.9375], [0.25, 0.75], [0.125, 0.5], [0, 0.375]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.eclipse-knight */ [[0.47, 0], [0.53, 0], [1, 0.47], [1, 0.6], [0.84, 0.76], [0.16, 0.76], [0, 0.6], [0, 0.47]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const eclipseKnightGallery = {
  slug: 'eclipse-knight',
  name: bi('Рыцарь Затмения', 'Eclipse Knight'),
  archetype: bi('тёмный рыцарь в закрытом шлеме', 'a dark knight in a closed helmet'),
  recognisedBy: bi(
    'Рыцаря узнают по чёрному закрытому шлему: в простой версии на нём серебристая прорезь в виде буквы Т и острый подбородок, в бюсте — две косые прорези для глаз над широкими плечами.',
    'The knight is recognised by the black closed helmet: in the simple version it carries a silver T-shaped slit and a pointed chin, in the bust two slanted eye slits above broad shoulders.',
  ),
  rightsCheck: bi(
    'Прорезь в виде буквы Т взята у исторических закрытых шлемов, которые давно стали общественным достоянием. Шлем не повторяет ни одного киношного: у него нет решётки рта, линз и расширенного назатыльника, а имя придумано для курса.',
    'The T-shaped slit comes from historical closed helms, which have long been in the public domain. The helmet copies no film helmet: it has no mouth grille, no lenses and no flared neck guard, and the name was invented for the course.',
  ),
  models: ['origami.model.eclipse-knight', 'origami.model.eclipse-knight.v2'],
};
