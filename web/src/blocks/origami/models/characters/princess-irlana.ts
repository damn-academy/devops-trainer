import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Princess Irlana: a warrior princess of an imaginary mountain kingdom.
// Recognisable by the pale face under a golden diadem and the long golden hair falling past the shoulders,
// never by any film, comic or game heroine: no tiara of a known design, no emblem, no named armour.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const axis = L.diag('a');
const a = (t: number) => P.on(axis, t);

export const princessIrlana: ModelDef = {
  id: 'origami.model.princess-irlana',
  title: bi('Принцесса Ирлана: портрет', 'Princess Irlana: portrait'),
  blurb: bi(
    'Принцесса с длинными золотыми волосами и диадемой на лбу, сложенная из квадрата за шесть шагов.',
    'A princess with long golden hair and a diadem on her brow, folded from a square in six steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Модель начинается с треугольника, сложенного пополам по диагонали. Кончик верхнего слоя, отогнутый вниз, открывает светлую сторону и вместе с вершиной даёт лицо. Два нижних угла сложены вниз через все слои по линиям, близким к сторонам треугольника, и свисают по бокам золотыми прядями. Отогнутая вершина даёт золотую диадему с подвеской на лбу. Узнаваемость держится на светлом лице в рамке длинных золотых волос. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The model starts from a triangle folded along the diagonal. The tip of the top layer, folded down, shows the pale side and together with the apex forms the face. The two bottom corners are folded down through all layers along lines close to the sides of the triangle and hang at the sides as golden locks. The folded apex makes a golden diadem with a pendant on the brow. The character is recognised by the pale face framed by long golden hair. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['princess', 'warrior', 'hair', 'diadem', 'gallery:princess-irlana'],
    occasions: ['children', 'party', 'birthday'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.gold', back: 'paper.ivory', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [rotate({ deg: 45 })],
      say: bi(
        'Положите квадрат светлой стороной вверх и поверните его углом к себе. Светлая сторона станет лицом, золотая — волосами, платьем и диадемой.',
        'Lay the square pale side up and turn it so that a corner points towards you. The pale side becomes the face, and the golden side becomes the hair, the dress and the diadem.',
      ),
    },
    {
      do: [valley({ line: L.diag('b'), moving: c('bl') })],
      say: bi(
        'Поднимите нижний угол к верхнему и сложите квадрат пополам по диагонали. Получился золотой треугольник вершиной вверх.',
        'Bring the bottom corner up to the top corner and fold the square in half along the diagonal. You now have a golden triangle pointing up.',
      ),
      check: bi(
        'Углы сошлись наверху точно один на другом, основание треугольника лежит горизонтально.',
        'The corners meet exactly on top of each other at the top, and the base of the triangle lies level.',
      ),
    },
    {
      do: [valley({ line: O2(c('bl'), a(0.625)), moving: c('bl') })],
      say: bi(
        'Отогните вниз только верхний слой вершины так, чтобы угол лёг на середину треугольника на четверть его высоты выше основания. Открылся светлый ромб: это лицо принцессы.',
        'Fold only the top layer of the apex down so that its corner lands on the middle of the triangle a quarter of its height above the base. A pale diamond appears: this is the princess\'s face.',
      ),
      check: bi(
        'В верхней части треугольника светлый ромб, его нижний угол смотрит на середину основания.',
        'A pale diamond sits in the upper part of the triangle, with its lower corner pointing at the middle of the base.',
      ),
    },
    {
      do: [valley({ line: O1(on(c('tl'), c('br'), 0.2), on(c('tl'), c('tr'), 0.8)), moving: c('tl'), layers: 'all' })],
      say: bi(
        'Сложите левую часть треугольника через все слои по линии от точки на основании, на пятую часть его длины от левого угла, к точке на левой стороне, на пятую часть ниже вершины. Угол уйдёт вниз и свесится ниже основания золотой прядью.',
        'Fold the left part of the triangle through all layers along a line from a point on the base, a fifth of its length from the left corner, to a point on the left side, a fifth of the way down from the apex. The corner swings down and hangs below the base as a golden lock of hair.',
      ),
      check: bi(
        'Слева вдоль лица идёт золотая полоса волос, и её острый конец свисает ниже основания.',
        'A golden band of hair runs down the left of the face, and its pointed end hangs below the base.',
      ),
    },
    {
      do: [valley({ line: O1(on(c('br'), c('tl'), 0.2), on(c('br'), c('tr'), 0.8)), moving: c('br'), layers: 'all' })],
      say: bi(
        'Так же сложите правую часть треугольника. Две пряди обрамляют лицо и падают на плечи.',
        'Fold the right part of the triangle in the same way. The two locks frame the face and fall over the shoulders.',
      ),
      check: bi(
        'Пряди одинаковой длины, а между ними внизу видно золотое платье.',
        'The locks are the same length, and the golden dress shows between them at the bottom.',
      ),
    },
    {
      do: [valley({ line: O2(c('tr'), a(0.875)), moving: c('tr'), layers: 'all' })],
      say: bi(
        'Отогните вершину вниз через все слои на шестнадцатую часть диагонали квадрата. Золотой треугольник на лбу станет диадемой с подвеской, и принцесса готова.',
        'Fold the apex down through all layers by a sixteenth of the diagonal of the square. The golden triangle on the brow becomes a diadem with a pendant, and the princess is finished.',
      ),
      check: bi(
        'Верх лица срезан ровно, а на лоб опускается небольшой золотой треугольник.',
        'The top of the face is cut off straight, and a small golden triangle hangs down on the brow.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(c('tr'), a(0.75)), moving: c('tr'), layers: 'all' })],
          why: bi(
            'Вершина отогнута слишком глубоко, на восьмую часть диагонали, и диадема закрыла почти всё лицо. Разверните сгиб и отогните вершину вдвое меньше.',
            'The apex was folded too deep, by an eighth of the diagonal, and the diadem covers almost the whole face. Undo the fold and fold the apex half as far.',
          ),
        },
      ],
    },
  ],
  alternatives: [
    {
      id: 'origami.model.princess-irlana.v2',
      title: bi('Принцесса Ирлана: корона с двумя зубцами', 'Princess Irlana: two-pointed crown'),
      blurb: bi(
        'Та же принцесса в золотой короне с двумя зубцами и светлым камнем между ними, сложенная за семь шагов.',
        'The same princess in a golden crown with two points and a pale stone between them, folded in seven steps.',
      ),
      note: bi(
        'Версия посложнее: вершина складывается дважды, сначала через все слои, затем один верхний слой обратно, и из этой складки получается корона.',
        'A harder version: the apex is folded twice, first through all layers and then the top layer back, and this pleat makes the crown.',
      ),
      difficulty: 2,
      minutes: 7,
      steps: [
        {
          do: [rotate({ deg: 45 })],
          say: bi(
            'Положите квадрат светлой стороной вверх и поверните его углом к себе.',
            'Lay the square pale side up and turn it so that a corner points towards you.',
          ),
        },
        {
          do: [valley({ line: L.diag('b'), moving: c('bl') })],
          say: bi(
            'Поднимите нижний угол к верхнему и сложите квадрат пополам по диагонали.',
            'Bring the bottom corner up to the top corner and fold the square in half along the diagonal.',
          ),
          check: bi('Получился золотой треугольник вершиной вверх.', 'You now have a golden triangle pointing up.'),
        },
        {
          do: [valley({ line: O2(c('bl'), a(0.625)), moving: c('bl') })],
          say: bi(
            'Отогните вниз только верхний слой вершины так, чтобы угол лёг на середину треугольника на четверть его высоты выше основания. Открылся светлый ромб лица.',
            'Fold only the top layer of the apex down so that its corner lands on the middle of the triangle a quarter of its height above the base. The pale diamond of the face appears.',
          ),
          check: bi('В верхней части треугольника светлый ромб.', 'A pale diamond sits in the upper part of the triangle.'),
        },
        {
          do: [valley({ line: O1(on(c('tl'), c('br'), 0.2), on(c('tl'), c('tr'), 0.8)), moving: c('tl'), layers: 'all' })],
          say: bi(
            'Сложите левую часть треугольника вниз через все слои по линии от точки на основании, на пятую часть его длины от левого угла, к точке на левой стороне, на пятую часть ниже вершины. Свесилась левая прядь.',
            'Fold the left part of the triangle down through all layers along a line from a point on the base, a fifth of its length from the left corner, to a point on the left side, a fifth of the way down from the apex. The left lock hangs down.',
          ),
          check: bi('Слева вдоль лица идёт золотая прядь.', 'A golden lock runs down the left of the face.'),
        },
        {
          do: [valley({ line: O1(on(c('br'), c('tl'), 0.2), on(c('br'), c('tr'), 0.8)), moving: c('br'), layers: 'all' })],
          say: bi(
            'Так же сложите правую часть. Две пряди обрамляют лицо.',
            'Fold the right part in the same way. The two locks frame the face.',
          ),
          check: bi('Пряди одинаковой длины.', 'The locks are the same length.'),
        },
        {
          do: [valley({ line: O2(c('tr'), a(0.8)), moving: c('tr'), layers: 'all' })],
          say: bi(
            'Отогните вершину вниз через все слои на десятую часть диагонали квадрата. На лбу лёг золотой треугольник.',
            'Fold the apex down through all layers by a tenth of the diagonal of the square. A golden triangle lies on the brow.',
          ),
          check: bi('Верх лица срезан ровно, на лбу золотой треугольник.', 'The top of the face is cut off straight, and a golden triangle lies on the brow.'),
        },
        {
          do: [valley({ line: O2(c('tr'), a(0.86)), moving: on(c('tr'), P.center(), 0.01) })],
          say: bi(
            'Отогните кончик золотого треугольника обратно вверх, примерно на треть его высоты, только верхним слоем. Между двумя золотыми зубцами показался светлый камень, и принцесса готова.',
            'Fold the tip of the golden triangle back up, about a third of its height, in the top layer only. A pale stone shows between two golden points, and the princess is finished.',
          ),
          check: bi(
            'Корона на лбу похожа на букву «М»: два золотых зубца и светлый треугольник между ними.',
            'The crown on the brow looks like the letter M: two golden points with a pale triangle between them.',
          ),
          mistakes: [
            {
              do: [valley({ line: O2(c('tr'), a(0.86)), moving: on(c('tr'), P.center(), 0.01), layers: 'all' })],
              why: bi(
                'Кончик сложен вместе со всеми слоями, и вверх поднялась вся верхняя часть головы. Разверните сгиб и отогните только кончик треугольника.',
                'The tip was folded together with all the layers, and the whole top of the head came up. Undo the fold and fold back only the tip of the triangle.',
              ),
            },
          ],
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.princess-irlana.v2 */ [[0.0757, 0.5], [0.3586, 1.0657], [0.6414, 1.0657], [0.9243, 0.5], [0.7546, 0.2737], [0.7222, 0.5], [0.2778, 0.5], [0.2454, 0.2737]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.princess-irlana */ [[0.0757, 0.5], [0.3586, 1.0657], [0.4116, 1.1187], [0.5884, 1.1187], [0.6414, 1.0657], [0.9243, 0.5], [0.7546, 0.2737], [0.7222, 0.5], [0.2778, 0.5], [0.2454, 0.2737]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const princessIrlanaGallery = {
  slug: 'princess-irlana',
  name: bi('Принцесса Ирлана', 'Princess Irlana'),
  archetype: bi('принцесса-воительница', 'a warrior princess'),
  recognisedBy: bi(
    'Принцессу узнают по светлому лицу под диадемой и длинным золотым прядям, падающим ниже плеч.',
    'The princess is recognised by the pale face under a diadem and the long golden locks falling below her shoulders.',
  ),
  rightsCheck: bi(
    'Простая диадема и прямые пряди не повторяют причёски, короны или доспехов какой-либо героини фильмов, комиксов и игр, а имя придумано для курса.',
    'A plain diadem and straight locks copy no hairstyle, crown or armour of any heroine of films, comics or games, and the name was invented for the course.',
  ),
  models: ['origami.model.princess-irlana', 'origami.model.princess-irlana.v2'],
};
