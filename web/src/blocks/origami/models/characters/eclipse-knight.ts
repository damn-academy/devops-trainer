import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Eclipse Knight: a dark helmeted knight of an imaginary star order.
// Recognisable by the closed silver helmet with one narrow black eye slit, the shape of a
// historical closed helm; never by any film helmet: no T-shaped visor, no mouth grille, no flared neck guard, no lenses.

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
    'Серебристый закрытый шлем рыцаря звёздного ордена с узкой чёрной смотровой прорезью, сложенный из квадрата за шесть шагов.',
    'The silver closed helmet of a knight of a star order, with a narrow black eye slit, folded from a square in six steps.',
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
    'Шлем сложен без базовой формы. Края листа подгибаются узкими полосами, затем верхняя и нижняя створки складываются навстречу друг другу так, что между ними остаётся узкая щель, и чёрная изнанка в этой щели становится смотровой прорезью, как у закрытых шлемов средневековых рыцарей. Боковые края отгибаются назад и оставляют у концов прорези серебристую кайму, поэтому прорезь лежит внутри шлема, а не режет его поперёк. Во втором проходе шлем был чёрным с серебристой прорезью в виде буквы Т, и слепой зритель принял его за драгоценный камень или рубашку; к тому же прорезь в виде буквы Т напоминает шлемы известных киногероев. В третьем проходе цвета поменялись местами, прорезь стала одной горизонтальной щелью, а силуэт получил купол. Узнаваемость проверена рендером настоящего движка в том виде, в каком его показывает каталог. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The helmet uses no base. The edges of the sheet are folded in as narrow strips, then the upper and lower flaps are folded towards each other so that a narrow gap stays open between them, and the black reverse side in this gap becomes the eye slit, as on the closed helms of medieval knights. The side edges are folded behind and leave a silver border at the ends of the slit, so the slit lies inside the helmet instead of cutting across it. In the second pass the helmet was black with a silver T-shaped slit, and a blind viewer took it for a gem or a shirt; a T-shaped slit also recalls the helmets of well-known film heroes. In the third pass the colours were swapped, the slit became one horizontal gap, and the outline got a dome. Recognisability was checked on a render of the real engine as the catalogue shows it. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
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
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.silver', back: 'paper.black', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 6,
  steps: [
    {
      do: [
        valley({ line: L.now([0.12, 0], [0.12, 1]), moving: row(0.01, 0.5), layers: 'all' }),
        valley({ line: L.now([0.88, 0], [0.88, 1]), moving: row(0.99, 0.5), layers: 'all' }),
      ],
      say: bi(
        'Положите квадрат чёрной стороной вверх. Подогните левый и правый края к середине на узкие полосы, примерно на восьмую часть ширины листа каждая. Серебристые полосы станут краями забрала.',
        'Lay the square black side up. Fold the left and right edges towards the middle as narrow strips, each about an eighth of the width of the sheet. The silver strips become the edges of the visor.',
      ),
      check: bi(
        'По бокам лежат две одинаковые серебристые полосы, а между ними осталось широкое чёрное поле.',
        'Two matching silver strips lie at the sides, and a wide black field remains between them.',
      ),
    },
    {
      do: [valley({ line: L.now([0, 0.84], [1, 0.84]), moving: row(0.5, 0.99), layers: 'all' })],
      say: bi(
        'Сложите верхний край вниз всеми слоями так, чтобы он лёг немного выше середины листа. Серебристая створка станет лбом и макушкой шлема.',
        'Fold the top edge down through all the layers so that it lies a little above the middle of the sheet. The silver flap becomes the forehead and crown of the helmet.',
      ),
      check: bi(
        'Верхняя серебристая створка закрывает верхнюю треть, а её нижний край идёт ровно поперёк листа.',
        'The upper silver flap covers the top third, and its lower edge runs straight across the sheet.',
      ),
    },
    {
      do: [valley({ line: L.now([0, 0.33], [1, 0.33]), moving: row(0.5, 0.01), layers: 'all' })],
      say: bi(
        'Сложите нижний край вверх всеми слоями так, чтобы он не дошёл до края верхней створки на ширину спички. Между створками останется узкая чёрная щель: это смотровая прорезь шлема.',
        'Fold the bottom edge up through all the layers so that it stops a matchstick\'s width short of the edge of the upper flap. A narrow black gap remains between the flaps: this is the eye slit of the helmet.',
      ),
      check: bi(
        'Поперёк шлема выше середины идёт ровная чёрная прорезь, а по её концам видны серебристые полосы краёв.',
        'An even black slit runs across the helmet above its middle, and the silver edge strips show at its ends.',
      ),
      mistakes: [
        {
          do: [valley({ line: L.now([0, 0.34], [1, 0.34]), moving: row(0.5, 0.01), layers: 'all' })],
          why: bi(
            'Нижняя створка дошла до верхней и закрыла прорезь. Разверните сгиб и поднимите край чуть меньше.',
            'The lower flap reached the upper one and closed the slit. Undo the fold and bring the edge up a little less.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: L.now([0.19, 0], [0.19, 1]), moving: P.now(0.15, 0.5), layers: 'all' }),
        mountain({ line: L.now([0.81, 0], [0.81, 1]), moving: P.now(0.85, 0.5), layers: 'all' }),
      ],
      say: bi(
        'Отогните оба боковых края назад через все слои, чтобы от серебристых полос у концов прорези осталось по узкой кайме. Шлем станет чуть шире, чем выше, как настоящий закрытый шлем спереди.',
        'Fold both side edges behind through all the layers, so that only a narrow border of each silver strip remains at the ends of the slit. The helmet becomes a little wider than it is tall, like a real closed helm seen from the front.',
      ),
      check: bi(
        'Прорезь не доходит до боковых краёв шлема: с обеих сторон её закрывает серебристая кайма.',
        'The slit stops short of the sides of the helmet: a silver border closes it on both sides.',
      ),
    },
    {
      do: [
        mountain({ line: L.now([0.19, 0.72], [0.31, 0.84]), moving: P.now(0.2, 0.83), layers: 'all' }),
        mountain({ line: L.now([0.81, 0.72], [0.69, 0.84]), moving: P.now(0.8, 0.83), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад оба верхних угла косыми сгибами, которые срезают по пятой части ширины верхнего края. Макушка шлема станет куполом.',
        'Fold both top corners behind with slanting folds that each cut a fifth of the width off the top edge. The crown of the helmet becomes a dome.',
      ),
      check: bi(
        'Верх шлема сужается к плоской макушке, а оба среза одинаковы.',
        'The top of the helmet narrows to a flat crown, and both cuts match.',
      ),
    },
    {
      do: [
        mountain({ line: L.now([0.19, 0.45], [0.31, 0.33]), moving: P.now(0.2, 0.34), layers: 'all' }),
        mountain({ line: L.now([0.81, 0.45], [0.69, 0.33]), moving: P.now(0.8, 0.34), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад оба нижних угла косыми сгибами, чтобы низ шлема сузился. Закрытый шлем рыцаря со смотровой прорезью готов.',
        'Fold both bottom corners behind with slanting folds, so that the bottom of the helmet narrows. The knight\'s closed helmet with its eye slit is finished.',
      ),
      check: bi(
        'Серебристый шлем с куполом наверху, поперёк него у верха узкая чёрная прорезь для глаз.',
        'A silver helmet with a domed top, and a narrow black eye slit across it near the top.',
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
      paper: { front: 'paper.black', back: 'paper.silver', kinds: ['kami'] },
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
    flat: { silhouette: /* sil:origami.model.eclipse-knight */ [[0.31,0.33],[0.69,0.33],[0.81,0.45],[0.81,0.72],[0.69,0.84],[0.31,0.84],[0.19,0.72],[0.19,0.45]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const eclipseKnightGallery = {
  slug: 'eclipse-knight',
  name: bi('Рыцарь Затмения', 'Eclipse Knight'),
  archetype: bi('тёмный рыцарь в закрытом шлеме', 'a dark knight in a closed helmet'),
  recognisedBy: bi(
    'Рыцаря узнают по закрытому шлему: в простой версии он серебристый, с куполом и узкой чёрной смотровой прорезью, в бюсте — чёрный, с двумя косыми прорезями для глаз над широкими плечами.',
    'The knight is recognised by the closed helmet: in the simple version it is silver, with a dome and a narrow black eye slit, in the bust it is black, with two slanted eye slits above broad shoulders.',
  ),
  rightsCheck: bi(
    'Горизонтальная смотровая прорезь взята у исторических закрытых шлемов, которые давно стали общественным достоянием. Шлем не повторяет ни одного киношного: у него нет прорези в виде буквы Т, решётки рта, линз и расширенного назатыльника, а имя придумано для курса.',
    'The horizontal eye slit comes from historical closed helms, which have long been in the public domain. The helmet copies no film helmet: it has no T-shaped visor, no mouth grille, no lenses and no flared neck guard, and the name was invented for the course.',
  ),
  models: ['origami.model.eclipse-knight', 'origami.model.eclipse-knight.v2'],
};
