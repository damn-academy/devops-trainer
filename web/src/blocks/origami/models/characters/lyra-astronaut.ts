import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, cut } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Lyra the Astronaut: a helmet portrait of our own astronaut.
// Recognisable by the round white helmet and the large dark visor across the face;
// no agency logos, flags or mission patches.

const c = P.corner;
/** A point of the flat sheet: x from the left edge, y from the bottom edge. */
const pt = (x: number, y: number) => P.paper(x, y);
const vertical = (x: number) => O1(pt(x, 0), pt(x, 1));
const horizontal = (y: number) => O1(pt(0, y), pt(1, y));

/** The white frame around the dark visor: the four edges folded in, the sides first. */
const frame = [
  {
    do: [valley({ line: vertical(0.14), moving: c('bl') })],
    say: bi(
      'Положите квадрат тёмно-синей стороной вверх. Сложите левый край к середине на узкую полоску, примерно на седьмую часть ширины листа.',
      'Lay the square dark blue side up. Fold the left edge in by a narrow strip, about a seventh of the sheet\'s width.',
    ),
    check: bi('Вдоль левого края лежит белая полоса, остальной лист тёмно-синий.', 'A white strip lies along the left edge, and the rest of the sheet is dark blue.'),
  },
  {
    do: [valley({ line: vertical(0.86), moving: c('br') })],
    say: bi('Так же сложите правый край. Белые полосы станут боками шлема.', 'Fold the right edge in the same way. The white strips become the sides of the helmet.'),
    check: bi('Две белые полосы получились одинаковой ширины, а между ними осталось широкое тёмно-синее поле.', 'The two white strips are the same width, with a wide dark blue field between them.'),
  },
  {
    do: [valley({ line: horizontal(0.82), moving: pt(0.5, 1), layers: 'all' })],
    say: bi(
      'Сложите верхний край вниз всеми слоями на полосу чуть шире боковых полос. Эта полоса станет куполом шлема над забралом.',
      'Fold the top edge down through all the layers by a strip a little wider than the side ones. This is the dome of the helmet above the visor.',
    ),
    check: bi('Сверху поперёк листа лежит белая полоса, и с боковыми полосами она образует букву П.', 'A white band lies across the top of the sheet, and together with the side strips it forms an upside-down U.'),
  },
  {
    do: [valley({ line: horizontal(0.2), moving: pt(0.5, 0), layers: 'all' })],
    say: bi(
      'Сложите нижний край вверх всеми слоями на такую же полосу. Тёмно-синее окно посередине станет забралом, за которым не видно лица.',
      'Fold the bottom edge up through all the layers by a band of the same width. The dark blue window in the middle becomes the visor that hides the face.',
    ),
    check: bi(
      'Тёмное забрало со всех сторон окружено белой рамкой, и его ширина больше высоты.',
      'The dark visor is framed in white on every side, and it is wider than it is tall.',
    ),
  },
];

/** The four corners folded behind: the helmet becomes round. */
const round = (top: number, bottom: number) => [
  {
    do: [
      mountain({ line: L.now([0.14, 0.82 - top], [0.14 + top, 0.82]), moving: P.now(0.15, 0.81), layers: 'all' }),
      mountain({ line: L.now([0.86, 0.82 - top], [0.86 - top, 0.82]), moving: P.now(0.85, 0.81), layers: 'all' }),
    ],
    say: bi('Отогните назад оба верхних угла косыми сгибами, чтобы купол шлема стал круглым.', 'Fold both top corners behind with slanting folds, so that the dome of the helmet becomes round.'),
    check: bi('Верхние углы срезаны одинаково, и белая рамка над забралом осталась целой.', 'The top corners are cut off equally, and the white frame above the visor is still whole.'),
  },
  {
    do: [
      mountain({ line: L.now([0.14, 0.2 + bottom], [0.14 + bottom, 0.2]), moving: P.now(0.15, 0.21), layers: 'all' }),
      mountain({ line: L.now([0.86, 0.2 + bottom], [0.86 - bottom, 0.2]), moving: P.now(0.85, 0.21), layers: 'all' }),
    ],
    say: bi('Так же отогните назад нижние углы, но меньше. Шлем космонавтки готов.', 'Fold the bottom corners behind in the same way, but less. The astronaut\'s helmet is finished.'),
    check: bi(
      'Шлем почти круглый и белый, а посередине, чуть выше центра, темнеет широкое забрало.',
      'The helmet is almost round and white, and a wide dark visor lies across the middle, a little above the centre.',
    ),
  },
];

/** The bust: helmet on shoulders. Two short cuts at the neck free the upper corners, which roll in as
 * the helmet's sides, while the paper below the cuts stays full width as the shoulders. */
const NECK = 0.38;
const SIDE = 0.2;
const TOP = 0.84;
const BOTTOM = 0.24;
const DOME = 0.16;
const nowV = (x: number) => L.now([x, 0], [x, 1]);
const nowH = (y: number) => L.now([0, y], [1, y]);
const bust = [
  {
    do: [cut({ from: pt(0, NECK), to: pt(SIDE, NECK) }), cut({ from: pt(1, NECK), to: pt(1 - SIDE, NECK) })],
    say: bi(
      'Положите квадрат тёмно-синей стороной вверх. Ножницами сделайте два коротких горизонтальных надреза, один от левого края и другой от правого, чуть ниже середины листа и вглубь на пятую часть ширины.',
      'Lay the square dark blue side up. With scissors, make two short horizontal cuts: from the left and from the right edge, a little below the middle of the sheet, a fifth of the width deep.',
    ),
    check: bi(
      'По бокам листа видны два одинаковых надреза на одной высоте, а сам лист остался целым.',
      'Two matching cuts at the same height show on the sides of the sheet, and the sheet is still in one piece.',
    ),
  },
  {
    do: [valley({ line: nowV(SIDE / 2), moving: P.now(0.02, 0.7) }), valley({ line: nowV(1 - SIDE / 2), moving: P.now(0.98, 0.7) })],
    say: bi(
      'Сложите левый край над надрезом к концу надреза, а потом так же правый край. Часть листа под надрезами не сгибайте.',
      'Fold the left edge above the cut in to the end of the cut, and then the right edge in the same way. Leave the paper below the cuts unfolded.',
    ),
    check: bi(
      'Над надрезами по бокам лежат узкие белые полосы, а нижняя часть листа осталась тёмно-синей и широкой.',
      'Narrow white strips lie on the sides above the cuts, and the lower part of the sheet is still dark blue and wide.',
    ),
  },
  {
    do: [valley({ line: nowV(SIDE), moving: P.now(SIDE - 0.02, 0.7) }), valley({ line: nowV(1 - SIDE), moving: P.now(1 - SIDE + 0.02, 0.7) })],
    say: bi(
      'Сложите каждую полосу ещё раз внутрь по линии, которая продолжает конец надреза вверх. Белые полосы станут боками шлема.',
      'Fold each strip in once more along the line that runs up from the end of the cut. The white strips become the sides of the helmet.',
    ),
    check: bi(
      'Верхняя часть стала уже нижней, и по её бокам идут две белые полосы.',
      'The upper part is now narrower than the lower part, with a white strip down each side.',
    ),
  },
  {
    do: [valley({ line: nowH(TOP), moving: P.now(0.5, 0.99), layers: 'all' })],
    say: bi(
      'Сложите верхний край вниз всеми слоями на широкую полосу. Эта полоса станет куполом шлема над забралом.',
      'Fold the top edge down through all the layers by a wide band. This is the dome of the helmet above the visor.',
    ),
    check: bi(
      'Сверху лежит белая полоса, а под ней между боковыми полосами осталось тёмно-синее окно.',
      'A white band lies across the top, and a dark blue window is left below it between the side strips.',
    ),
  },
  {
    do: [valley({ line: nowH(BOTTOM), moving: P.now(0.5, 0.01), layers: 'all' })],
    say: bi(
      'Сложите нижний край вверх всеми слоями так, чтобы он лёг немного выше надрезов. Широкая белая полоса станет плечами скафандра, а тёмное окно над ней станет забралом.',
      'Fold the bottom edge up through all the layers so that it lies a little above the cuts. The wide white band becomes the shoulders of the spacesuit, and the dark window above it becomes the visor.',
    ),
    check: bi(
      'Внизу лежат широкие белые плечи, а над ними стоит узкий белый шлем с тёмным забралом.',
      'Wide white shoulders are at the bottom, with a narrower white helmet and a dark visor above them.',
    ),
  },
  {
    do: [
      mountain({ line: L.now([SIDE, TOP - DOME], [SIDE + DOME, TOP]), moving: P.now(SIDE + 0.01, TOP - 0.01), layers: 'all' }),
      mountain({ line: L.now([1 - SIDE, TOP - DOME], [1 - SIDE - DOME, TOP]), moving: P.now(1 - SIDE - 0.01, TOP - 0.01), layers: 'all' }),
      mountain({ line: L.now([0, NECK], [SIDE, 2 * BOTTOM]), moving: P.now(0.02, 2 * BOTTOM - 0.01), layers: { top: 1 } }),
      mountain({ line: L.now([1, NECK], [1 - SIDE, 2 * BOTTOM]), moving: P.now(0.98, 2 * BOTTOM - 0.01), layers: { top: 1 } }),
    ],
    say: bi(
      'Отогните назад верхние углы шлема, чтобы купол стал круглее, и подверните назад верхние углы плеч, чтобы плечи стали покатыми. Космонавтка Лира готова.',
      'Fold the top corners of the helmet behind so that the dome becomes rounder, and tuck the top corners of the shoulders behind so that the shoulders slope. Lyra the astronaut is finished.',
    ),
    check: bi(
      'Белый шлем с тёмным забралом стоит на широких покатых плечах скафандра.',
      'The white helmet with its dark visor sits on the wide, sloping shoulders of the spacesuit.',
    ),
  },
];

export const lyraAstronaut: ModelDef = {
  id: 'origami.model.lyra-astronaut',
  title: bi('Космонавтка Лира', 'Lyra the Astronaut'),
  blurb: bi(
    'Портрет космонавтки по грудь, у которой белый шлем с тёмным забралом стоит на широких плечах скафандра. Модель складывают из двухцветного квадрата с двумя короткими надрезами.',
    'An astronaut from the chest up: a white helmet with a dark visor on the wide shoulders of a spacesuit, folded from a two-coloured square with two short cuts.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Лира сложена по грудь, и её шлем стоит на плечах скафандра. Два коротких надреза на уровне шеи отделяют верхние углы листа, и эти углы дважды подворачиваются внутрь, становясь боками шлема. Бумага под надрезами остаётся во всю ширину и, когда нижний край сложен вверх, превращается в плечи. Верхний край, сложенный вниз, даёт купол, а тёмно-синяя сторона остаётся открытой только между куполом, боками и плечами, и этот участок служит забралом. Плечи здесь главная деталь: шлем без плеч, тёмное окно в белой рамке, легко принять за коробку или рамку для фотографии, а шлем на плечах узнаётся сразу. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Lyra is folded from the chest up, so the helmet sits on the shoulders of the spacesuit. Two short cuts at neck height free the top corners of the sheet, which are rolled in twice as the sides of the helmet, while the paper below the cuts keeps its full width and becomes the shoulders once the bottom edge is folded up. The top edge folded down gives the dome, and the dark blue side stays open only between the dome, the sides and the shoulders, which makes the visor. The shoulders are the key detail: a helmet alone, a dark window in a white frame, is easy to take for a box or a picture frame, while a helmet on shoulders is recognised at once. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['astronaut', 'space', 'helmet', 'colour-change', 'gallery:lyra-astronaut'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.white', back: 'paper.navy', kinds: ['kami'], cuts: true },
  difficulty: 1,
  minutes: 10,
  steps: bust,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.lyra-astronaut */ [[0.8, 0.48], [0.8, 0.68], [0.64, 0.84], [0.36, 0.84], [0.2, 0.68], [0.2, 0.48], [0, 0.38], [0, 0.24], [1, 0.24], [1, 0.38]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.lyra-astronaut.v2',
      title: bi('Космонавтка Лира: только шлем', 'Lyra the Astronaut: the helmet alone'),
      difficulty: 1,
      minutes: 8,
      note: bi(
        'В этом варианте складывается один шлем, без плеч и без ножниц. Все четыре края подогнуты к середине, а углы отогнуты назад неглубоко, поэтому шлем выходит восьмиугольным, с тёмным забралом в белой рамке.',
        'The helmet alone, without shoulders or scissors: all four edges are folded in to the middle and the corners are folded behind only a little, so the helmet comes out octagonal, with a dark visor in a white frame.',
      ),
      steps: [...frame, ...round(0.18, 0.12)],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.lyra-astronaut.v2 */ [[0.26, 0.2], [0.74, 0.2], [0.86, 0.32], [0.86, 0.64], [0.68, 0.82], [0.32, 0.82], [0.14, 0.64], [0.14, 0.32]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const lyraAstronautGallery = {
  slug: 'lyra-astronaut',
  name: bi('Космонавтка Лира', 'Lyra the Astronaut'),
  archetype: bi('космонавт в белом шлеме с тёмным забралом', 'an astronaut in a white helmet with a dark visor'),
  recognisedBy: bi(
    'Космонавтку узнают по белому шлему с тёмным забралом, в котором не видно лица, и по широким плечам скафандра под шлемом.',
    'The astronaut is recognised by the white helmet with a dark visor that hides the face, and by the wide shoulders of the spacesuit below it.',
  ),
  rightsCheck: bi(
    'Белый скафандр с тёмным забралом передаёт общий облик космонавтов и не принадлежит ничьему персонажу. На шлеме нет эмблем агентств, флагов и нашивок, а имя придумано для курса.',
    'A white suit with a dark visor is the common look of astronauts rather than anyone’s character; the helmet carries no agency logos, flags or patches, and the name was invented for the course.',
  ),
  models: ['origami.model.lyra-astronaut', 'origami.model.lyra-astronaut.v2'],
};
