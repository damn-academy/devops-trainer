import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver } from '../../../../engine/fold/ops';
import { O1, O2, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';
import { chinToTop, flapAcross, reverseEars, triangleInside } from '../animals/_faces';

// Dusk: a cat ninja of our own.
// Recognisable by the black hooded head with two pointed ears and a pale eye band in the mask,
// never by any comic, film or game ninja: no headband colours, no masks of known heroes, no turtles.

const c = P.corner;
const diagA = L.diag('a');
const diagB = L.diag('b');
/** A point on the bottom-left to top-right diagonal, t = 0 at the bottom left corner. */
const a = (t: number) => P.on(diagA, t);
/** A point of the unfolded sheet on a horizontal line, x and y in sixty-fourths of the side. */
const G = (x: number, y: number) => P.on(L.through(P.frac('left', y, 64), P.frac('right', y, 64)), x / 64);
/** A point of the unfolded sheet on a vertical line, x and y in sixty-fourths of the side. */
const H = (x: number, y: number) => P.on(L.through(P.frac('bottom', x, 64), P.frac('top', x, 64)), y / 64);

const rightEar = O1(G(34, 4), G(27, 21));
const leftEar = O1(H(4, 34), H(21, 27));

const face = [
  {
    do: [rotate({ deg: 45 })],
    say: bi(
      'Положите квадрат чёрной стороной вверх и поверните его ромбом, чтобы один угол смотрел вверх, а другой вниз.',
      'Lay the square black side up and turn it into a diamond so that one corner points up and another points down.',
    ),
    check: bi(
      'Перед вами чёрный ромб, углы которого смотрят вверх, вниз, влево и вправо.',
      'You see a black diamond with its corners pointing up, down, left and right.',
    ),
  },
  {
    do: [mountain({ line: diagB, moving: c('tr'), layers: 'all' as const })],
    say: bi(
      'Отогните верхнюю половину ромба назад по горизонтальной диагонали, чтобы верхний угол лёг на нижний с обратной стороны.',
      'Fold the top half of the diamond back along the horizontal diagonal so that the top corner lies on the bottom corner behind.',
    ),
    check: bi(
      'Получился чёрный треугольник: длинная сторона сверху, острый угол внизу.',
      'You have a black triangle with its long side at the top and its sharp corner at the bottom.',
    ),
  },
  {
    do: [valley({ line: O2(c('tl'), c('bl')), moving: c('tl'), layers: 'all' as const })],
    say: bi(
      'Сложите левый угол треугольника к нижнему углу через все слои.',
      'Fold the left corner of the triangle down to the bottom corner through all the layers.',
    ),
    check: bi(
      'Левый угол лежит точно на нижнем, а левая половина стала квадратной.',
      'The left corner lies exactly on the bottom corner, and the left half has become square.',
    ),
  },
  {
    do: [valley({ line: O2(c('br'), c('bl')), moving: c('br'), layers: 'all' as const })],
    say: bi(
      'Так же сложите правый угол к нижнему. Получился маленький ромб, в нижнем углу которого сошлись три угла.',
      'Fold the right corner down to the bottom corner in the same way. You now have a small diamond with three corners meeting at its bottom corner.',
    ),
    check: bi(
      'Ромб вдвое меньше исходного, верхний угол цельный, а снизу лежат два клапана.',
      'The diamond is half the size of the original, its top corner is closed, and two flaps lie at the bottom.',
    ),
  },
  {
    do: [valley({ line: rightEar, moving: G(60, 2), layers: { top: 2 } })],
    say: bi(
      'Поднимите правое ухо. Возьмите правый клапан вместе со слоем под ним и сложите его вверх и вправо так, чтобы нижний кончик вышел за правый верхний край ромба острым ухом.',
      'Raise the right ear. Take the right flap together with the layer under it and fold it up and to the right so that its lower tip comes out past the upper right edge of the diamond as a pointed ear.',
    ),
    check: bi(
      'Справа над головой торчит острое чёрное ухо, кончик которого смотрит вверх и в сторону.',
      'A pointed black ear sticks up on the right of the head, its tip pointing up and outwards.',
    ),
    mistakes: [
      {
        do: [valley({ line: rightEar, moving: c('br'), layers: 'all' as const })],
        why: bi(
          'Сложены все слои сразу, поэтому вверх ушла вся правая часть головы, а мордочки под ухом нет. Разверните сгиб и поднимите только верхний клапан со слоем под ним.',
          'All the layers were folded together, so the whole right side of the head went up and there is no face under the ear. Undo the fold and raise only the top flap with the layer under it.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: leftEar, moving: H(2, 60), layers: { top: 2 } })],
    say: bi(
      'Так же поднимите левое ухо, зеркально правому.',
      'Raise the left ear in the same way, as a mirror image of the right one.',
    ),
    check: bi(
      'Оба уха одинаковые и расходятся в стороны под одним углом.',
      'Both ears are the same size and spread outwards at the same angle.',
    ),
  },
  {
    do: [valley({ line: O2(c('bl'), a(0.34)), moving: G(4, 1.5), layers: { top: 1 } })],
    say: bi(
      'Поднимите нижний угол верхнего слоя к середине головы. Под ним откроется белая изнанка: из неё получатся глаза.',
      'Fold the bottom corner of the top layer up to the middle of the head. The white reverse side shows underneath it: the eyes will come from it.',
    ),
    check: bi(
      'На нижней половине головы появился белый треугольник вершиной вверх.',
      'A white triangle with its point up has appeared on the lower half of the head.',
    ),
  },
  {
    do: [turnOver({ axis: 'vertical' })],
    say: bi('Переверните голову на другую сторону.', 'Turn the head over.'),
    check: bi(
      'Сзади голова такая же: ромб с двумя ушами и клапаном внизу.',
      'The back of the head looks the same: a diamond with two ears and a flap at the bottom.',
    ),
  },
  {
    do: [valley({ line: O1(G(56.32, 49.92), G(49.92, 56.32)), moving: G(60, 60), layers: { top: 1 } })],
    say: bi(
      'Так же поднимите нижний угол на этой стороне к середине головы, чтобы снизу не торчал лишний клапан.',
      'Fold the bottom corner on this side up to the middle of the head in the same way, so that no loose flap sticks out at the bottom.',
    ),
    check: bi(
      'Нижний край головы стал прямым и ровным.',
      'The bottom edge of the head has become straight and even.',
    ),
  },
  {
    do: [turnOver({ axis: 'vertical' })],
    say: bi('Переверните голову обратно лицом к себе.', 'Turn the head back so that the face is towards you.'),
    check: bi(
      'Перед вами снова сторона с белым треугольником.',
      'The side with the white triangle faces you again.',
    ),
  },
  {
    do: [valley({ line: O4(a(0.24), L.through(a(0.24), a(0.4))), moving: G(4.5, 2), layers: { top: 1 } })],
    say: bi(
      'Опустите кончик белого треугольника вниз, чтобы чёрная сторона легла носом посередине. По бокам от носа останутся два белых треугольника: это прорези для глаз в чёрной маске.',
      'Fold the tip of the white triangle back down so that the black side lies in the middle as the nose. Two white triangles remain on either side of the nose: these are the eye slits in the black mask.',
    ),
    check: bi(
      'Между ушами чёрная голова, внизу посередине чёрный нос, а по бокам от него два белых глаза, и ниндзя готов.',
      'The black head sits between the ears, the black nose sits at the bottom in the middle with two white eyes on either side, and the ninja is finished.',
    ),
  },
];

/**
 * The head of the main version (third pass): the triangle with black outside, the ears made
 * by outside reverse folds, and the white inside of the paper uncovered as one eye band
 * between the black hood and the black lower half of the mask.
 */
const hooded = [
  triangleInside('белой', 'white'),
  reverseEars(
    0.02,
    [0.16, 0.22],
    'Сделайте из каждого верхнего угла острое ухо наружной обратной складкой: чуть раскройте слои угла, выверните угол вверх по линии от верхнего края к боковому и обхватите им голову спереди и сзади. Сгиб начинается у самого края макушки и уходит круто вниз, поэтому ухо выходит узким и высоким.',
    'Make each top corner into a pointed ear with an outside reverse fold: open the layers of the corner a little, turn the corner up along the line from the top edge to the side edge, and wrap it around the head at the front and at the back. The fold starts right at the end of the top edge and runs steeply down, so the ear comes out narrow and tall.',
    'Над макушкой стоят два одинаковых острых уха, белых изнутри, а голова между ними осталась чёрной.',
    'Two matching pointed ears, white on the inside, stand above the top of the head, and the head between them is still black.',
  ),
  chinToTop(
    'Поднимите подбородок только переднего слоя к середине макушки и прогладьте складку поперёк головы. Нижняя половина головы станет белой.',
    'Lift the chin of the front layer only to the middle of the top edge and crease across the head. The lower half of the head turns white.',
    'Вершина белого треугольника лежит точно в середине макушки, а задний слой внизу остался на месте.',
    'The point of the white triangle lies exactly at the middle of the top edge, and the back layer below has stayed where it was.',
  ),
  flapAcross(
    0.43,
    [0.95, 0.03],
    'Отогните самую вершину белого треугольника вниз совсем немного, на седьмую часть его высоты. Чёрный уголок станет краем капюшона над глазами.',
    'Fold the very point of the white triangle down just a little, by a seventh of its height. The black corner becomes the edge of the hood above the eyes.',
    'Под чёрным краем капюшона белеет широкая полоса в форме галочки.',
    'Under the black edge of the hood a wide white band shows in the shape of a V.',
  ),
  flapAcross(
    0.06,
    [0.01, 0.985],
    'Поднимите подбородок заднего слоя вперёд, на треть высоты головы. Он покажет чёрную сторону и станет нижней частью маски, а белая полоса между капюшоном и маской станет прорезью для глаз. Кот-ниндзя готов.',
    'Lift the chin of the back layer to the front, by a third of the height of the head. It shows its black side and becomes the lower part of the mask, and the white band between the hood and the mask becomes the eye slit. The cat ninja is finished.',
    'Чёрная голова с двумя острыми ушами, поперёк неё белая полоса глаз, а снизу чёрная маска закрывает нос и рот.',
    'A black head with two pointed ears, a white band of eyes across it, and a black mask covering the nose and mouth below.',
  ),
];

export const duskCatNinja: ModelDef = {
  id: 'origami.model.dusk-cat-ninja',
  title: bi('Сумрак: кот-ниндзя', 'Dusk: cat ninja'),
  blurb: bi(
    'Голова кота-ниндзя в чёрном капюшоне с острыми ушами и белой прорезью для глаз в маске, сложенная из квадрата за пять шагов.',
    'The head of a cat ninja in a black hood, with pointed ears and a white eye slit in the mask, folded from a square in five steps.',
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
    'В третьем проходе основная версия переделана, потому что слепой зритель принял прежнюю голову за летучую мышь. Теперь голова складывается из треугольника чёрной стороной наружу. Уши получаются наружными обратными складками верхних углов, как у голов зверей в этом курсе, и стоят над макушкой узко и высоко. Подбородок переднего слоя поднимается и открывает белую изнанку, его вершина отгибается обратно и становится краем капюшона, а подбородок заднего слоя поднимается вперёд чёрной стороной и закрывает низ лица. Между капюшоном и маской остаётся одна белая полоса глаз, поэтому голова читается как кот в маске ниндзя. Узнаваемость проверена рендером настоящего движка в том виде, в каком его показывает каталог. Прежняя последовательность из квадрата, сложенного вчетверо, осталась версией с подбородком. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'In the third pass the main version was redesigned, because a blind viewer took the earlier head for a bat. The head is now folded from a triangle with the black side outside. The ears are outside reverse folds of the top corners, as on the animal heads of this course, and stand narrow and tall above the crown. The chin of the front layer is lifted to show the white reverse side, its point is folded back to become the edge of the hood, and the chin of the back layer is lifted to the front with its black side out and covers the lower face. One white band of eyes remains between the hood and the mask, so the head reads as a cat in a ninja mask. Recognisability was checked on a render of the real engine as the catalogue shows it. The earlier sequence from a square folded into quarters remains as the version with a chin. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['cat', 'ninja', 'animal', 'face', 'colour-change', 'gallery:dusk-cat-ninja'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.outside-reverse', 'origami.mountain', 'origami.turn-over', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: hooded,
  alternatives: [
    {
      id: 'origami.model.dusk-cat-ninja.v2',
      title: bi('Сумрак: кот-ниндзя с подбородком', 'Dusk: cat ninja with a chin'),
      blurb: bi(
        'Тот же кот-ниндзя, но лист сначала размечен двумя диагоналями, а нос в конце притуплён и стал подбородком маски.',
        'The same cat ninja, but the sheet is first marked with both diagonals, and at the end the nose is blunted into the chin of the mask.',
      ),
      note: bi(
        'Версия посложнее: разметка диагоналями помогает сложить уши симметрично, а последний сгиб назад делает голову ровнее снизу.',
        'A harder version: marking the diagonals helps to fold the ears symmetrically, and the last fold behind makes the bottom of the head neater.',
      ),
      paper: { start: 'colour-up' },
      difficulty: 2,
      minutes: 12,
      steps: [
        {
          do: [foldUnfold({ line: diagA, moving: c('br'), layers: 'all', as: 'valley' })],
          say: bi(
            'Положите квадрат чёрной стороной вверх. Сложите его пополам по одной диагонали, продавите и разверните.',
            'Lay the square black side up. Fold it in half along one diagonal, crease and unfold.',
          ),
          check: bi(
            'Через лист от угла к углу идёт одна складка.',
            'One crease runs across the sheet from corner to corner.',
          ),
        },
        {
          do: [foldUnfold({ line: diagB, moving: c('tr'), layers: 'all', as: 'valley' })],
          say: bi(
            'Так же сложите и разверните лист по второй диагонали.',
            'Fold and unfold the sheet along the other diagonal in the same way.',
          ),
          check: bi(
            'Две складки пересекаются в центре листа крестом.',
            'The two creases cross at the centre of the sheet.',
          ),
        },
        ...face.slice(0, 10),
        { ...face[10], check: bi(
          'По бокам от чёрного носа видны два белых глаза.',
          'Two white eyes show on either side of the black nose.',
        ) },
        {
          do: [mountain({ line: O1(P.now(0.3, 0.06), P.now(0.7, 0.06)), moving: P.now(0.5, 0.02), layers: 'all' })],
          say: bi(
            'Отогните самый кончик носа назад через все слои по горизонтальной линии. Нижний край головы станет прямым, и у маски появится подбородок.',
            'Fold the very tip of the nose behind through all the layers along a horizontal line. The bottom edge of the head becomes straight, and the mask gets a chin.',
          ),
          check: bi(
            'Нижний край головы прямой, глаза остались на месте, и кот-ниндзя готов.',
            'The bottom edge of the head is straight, the eyes stay where they were, and the cat ninja is finished.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.dusk-cat-ninja.v2 */ [[-0.0419, 0.567], [0.4044, 0.4044], [0.5, 0.5], [0.5956, 0.4044], [1.0419, 0.567], [0.8483, 0.1517], [0.8536, 0.1464], [0.7671, 0.06], [0.5, 0.06], [0.2329, 0.06], [0.1464, 0.1464], [0.1517, 0.1517]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.dusk-cat-ninja */ [[0.8178,0.5],[0.1822,0.5],[0.1563,0.6817],[0.02,0.5],[0.24,0.06],[0.76,0.06],[0.98,0.5],[0.8437,0.6817]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const duskCatNinjaGallery = {
  slug: 'dusk-cat-ninja',
  name: bi('Сумрак', 'Dusk'),
  archetype: bi('кот-ниндзя в чёрном капюшоне', 'a cat ninja in a black hood'),
  recognisedBy: bi(
    'Сумрака узнают по чёрной голове в капюшоне с двумя острыми ушами и белой полосе глаз между капюшоном и маской; в версии с подбородком глаза — два белых треугольника по бокам от носа.',
    'Dusk is recognised by the black hooded head with two pointed ears and the white band of eyes between the hood and the mask; in the version with a chin the eyes are two white triangles on either side of the nose.',
  ),
  rightsCheck: bi(
    'Сумрак не повторяет ни одного ниндзя из комиксов, фильмов и игр: у него нет цветной повязки, оружия, панциря и маски известного героя, а имя придумано для курса.',
    'Dusk copies no ninja from comics, films or games: it has no coloured headband, no weapons, no shell and no mask of a known hero, and the name was invented for the course.',
  ),
  models: ['origami.model.dusk-cat-ninja', 'origami.model.dusk-cat-ninja.v2'],
};
