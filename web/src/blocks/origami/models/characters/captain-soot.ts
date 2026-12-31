import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Captain Soot: a pirate captain of an imaginary harbour town.
// Recognisable by the black hat cocked to one side with its front point over one eye and the black beard,
// never by any film or book pirate: no skull and bones, no parrot, no named ship or coat.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const apex = P.frac('top', 5, 8);
// a paper point given by its distance from the left edge (x) and from the bottom edge (y)
const pt = (x: number, y: number) => on(on(c('bl'), c('tl'), y), on(c('br'), c('tr'), y), x);

export const captainSoot: ModelDef = {
  id: 'origami.model.captain-soot',
  title: bi('Капитан Сажа: портрет', 'Captain Soot: portrait'),
  blurb: bi(
    'Пиратский капитан в чёрной шляпе, сбитой набок, с острым углом шляпы над глазом и чёрной бородой: пять шагов.',
    'A pirate captain in a black hat cocked to one side, with the point of the hat over one eye and a black beard: five steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Шляпа сложена из двух неравных верхних углов, сходящихся в точке правее середины: левый угол больше и опускается ниже, поэтому шляпа сидит набок, а её острый передний угол закрывает глаз. Нижний край, поднятый полосой, даёт чёрную бороду, а два отгиба назад сужают подбородок. Узнаваемость держится на сбитой набок тёмной шляпе над светлым лицом и тёмной бороде. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The hat is made from two unequal top corners meeting at a point right of the middle: the left corner is larger and comes down lower, so the hat sits askew and its sharp front point covers one eye. The bottom edge, raised as a band, makes the black beard, and two folds behind narrow the chin. The character is recognised by the dark hat cocked over the pale face and the dark beard. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['pirate', 'hat', 'beard', 'colour-change', 'gallery:captain-soot'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: O1(apex, P.frac('left', 3, 5)), moving: c('tl') })],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите левый верхний угол вниз по линии от точки на верхнем крае, на пять восьмых ширины от левого угла, к точке на левом крае, на три пятых высоты от низа. Угол ляжет чуть левее середины листа: это острый передний угол шляпы над левым глазом.',
        'Lay the square white side up. Fold the top left corner down along a line from a point on the top edge, five eighths of the width from the left corner, to a point on the left edge, three fifths of the height from the bottom. The corner lands just left of the middle of the sheet: this is the sharp front point of the hat over the left eye.',
      ),
      check: bi(
        'Чёрный треугольник опускается наискосок, и его угол лежит ниже середины листа, левее вертикальной середины.',
        'The black triangle comes down at a slant, and its corner lies below the middle of the sheet, left of the vertical centre.',
      ),
    },
    {
      do: [valley({ line: O3(L.through(apex, c('tr')), L.through(apex, c('tl')), 1), moving: c('tr') })],
      say: bi(
        'Сложите правый верхний угол вниз так, чтобы правая часть верхнего края легла вдоль края левого треугольника, а сгиб прошёл через ту же точку на верхнем крае. Под шляпой не должно остаться белой щели.',
        'Fold the top right corner down so that the right part of the top edge lies along the edge of the left triangle, with the fold passing through the same point on the top edge. No white gap should remain under the hat.',
      ),
      check: bi(
        'Шляпа сплошь чёрная, её вершина правее середины, а правый угол лежит на краю левого клапана.',
        'The hat is solid black, its peak is right of the middle, and the right corner lies on the edge of the left flap.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(apex, P.frac('right', 5, 8)), moving: c('tr') })],
          why: bi(
            'Правый угол сложен под прямым углом к краю, и между двумя половинами шляпы осталась белая щель. Разверните угол и положите верхний край вдоль левого клапана.',
            'The right corner was folded at a right angle to the edge, and a white gap remains between the two halves of the hat. Undo the corner and lay the top edge along the left flap.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O2(c('bl'), on(c('bl'), c('tl'), 1 / 4)), moving: c('bl'), layers: 'all' })],
      say: bi(
        'Поднимите нижний край на восьмую часть высоты листа и сложите. Чёрная полоса внизу станет бородой капитана.',
        'Raise the bottom edge by an eighth of the height of the sheet and fold. The black band at the bottom becomes the captain\'s beard.',
      ),
      check: bi(
        'Внизу ровная чёрная полоса во всю ширину, а между ней и шляпой осталось белое лицо.',
        'An even black band runs across the whole width at the bottom, with the white face left between it and the hat.',
      ),
    },
    {
      do: [mountain({ line: O1(on(c('bl'), c('tl'), 0.325), on(on(c('bl'), c('tl'), 1 / 8), on(c('br'), c('tr'), 1 / 8), 0.2)), moving: on(c('bl'), c('tl'), 1 / 8), layers: 'all' })],
      say: bi(
        'Отогните назад левый нижний угол по линии от точки на нижнем крае, на пятую часть ширины от угла, к точке на левом крае, на пятую часть стороны выше нижнего сгиба. Подбородок станет уже.',
        'Fold the bottom left corner behind along a line from a point on the bottom edge, a fifth of the width from the corner, to a point on the left edge, a fifth of the side above the bottom fold. The chin becomes narrower.',
      ),
      check: bi(
        'Левый нижний угол срезан наискосок, а отогнутая часть спрятана сзади.',
        'The bottom left corner is cut off at a slant, and the folded part is hidden at the back.',
      ),
    },
    {
      do: [mountain({ line: O1(on(c('br'), c('tr'), 0.325), on(on(c('br'), c('tr'), 1 / 8), on(c('bl'), c('tl'), 1 / 8), 0.2)), moving: on(c('br'), c('tr'), 1 / 8), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый нижний угол. Капитан Сажа готов: шляпа набекрень, угол шляпы над глазом и чёрная борода.',
        'Fold the bottom right corner behind in the same way. Captain Soot is finished: a cocked hat, the point of the hat over one eye and a black beard.',
      ),
      check: bi(
        'Оба нижних угла срезаны одинаково, и борода сужается книзу.',
        'Both bottom corners are cut off the same way, and the beard narrows towards the bottom.',
      ),
    },
  ],
  alternatives: [
    {
      id: 'origami.model.captain-soot.v2',
      title: bi('Капитан Сажа: в бандане', 'Captain Soot: in a bandana'),
      blurb: bi(
        'Тот же капитан в чёрной бандане, с чёрной повязкой на левом глазу и чёрной бородой, сложенный за восемь шагов.',
        'The same captain in a black bandana, with a black patch over the left eye and a black beard, folded in eight steps.',
      ),
      note: bi(
        'Версия посложнее: повязка складывается из конца банданы через два слоя разом, а голову скругляют три сгиба назад по точным отметкам.',
        'A harder version: the eye patch is folded from the end of the bandana through two layers at once, and three folds behind at exact marks round off the head.',
      ),
      difficulty: 2,
      minutes: 8,
      steps: [
        {
          do: [valley({ line: O2(P.mid('top'), pt(0.5, 0.6)), moving: P.mid('top'), layers: 'all' })],
          say: bi(
            'Положите квадрат белой стороной вверх. Сложите верхний край вниз на пятую часть высоты листа. Чёрная полоса наверху станет банданой.',
            'Lay the square white side up. Fold the top edge down by a fifth of the height of the sheet. The black band at the top becomes the bandana.',
          ),
          check: bi('Наверху ровная чёрная полоса во всю ширину листа.', 'An even black band runs across the whole width at the top.'),
        },
        {
          do: [valley({ line: O2(P.mid('bottom'), pt(0.5, 0.25)), moving: P.mid('bottom'), layers: 'all' })],
          say: bi(
            'Поднимите нижний край на восьмую часть высоты листа. Нижняя чёрная полоса станет бородой.',
            'Raise the bottom edge by an eighth of the height of the sheet. The lower black band becomes the beard.',
          ),
          check: bi('Между банданой и бородой осталось широкое белое лицо.', 'A wide white face remains between the bandana and the beard.'),
        },
        {
          do: [mountain({ line: O2(P.mid('left'), pt(0.2, 0.5)), moving: P.mid('left'), layers: 'all' })],
          say: bi(
            'Отогните назад левый край на десятую часть ширины листа.',
            'Fold the left edge behind by a tenth of the width of the sheet.',
          ),
          check: bi('Слева появился ровный вертикальный сгиб, а отогнутая полоса спрятана сзади.', 'A straight vertical fold appears on the left, and the folded strip is hidden at the back.'),
        },
        {
          do: [mountain({ line: O2(P.mid('right'), pt(0.8, 0.5)), moving: P.mid('right'), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый край.',
            'Fold the right edge behind in the same way.',
          ),
          check: bi('Голова стала уже, и оба боковых края ровные.', 'The head is narrower, and both side edges are straight.'),
        },
        {
          do: [valley({ line: O1(pt(0.4, 0.8), pt(0.101, 0.5)), moving: pt(0.12, 0.79) })],
          say: bi(
            'Сложите левый конец банданы вниз наискосок по линии от точки на верхнем крае, на три восьмых ширины головы от левого края, к точке на левом крае, на треть высоты лица ниже банданы. Чёрный клапан ляжет на лицо и закроет левый глаз: это повязка.',
            'Fold the left end of the bandana down at a slant along a line from a point on the top edge, three eighths of the width of the head from the left side, to a point on the left side a third of the way down the face from the bandana. The black flap lies on the face and covers the left eye: this is the eye patch.',
          ),
          check: bi(
            'Под банданой слева появился чёрный прямоугольник, а левый верхний угол головы срезан наискосок.',
            'A black rectangle appears on the left under the bandana, and the top left corner of the head is cut off at a slant.',
          ),
        },
        {
          do: [mountain({ line: O1(pt(0.1, 0.25), pt(0.225, 0.125)), moving: pt(0.11, 0.135), layers: 'all' })],
          say: bi(
            'Отогните назад левый нижний угол головы, на восьмую часть высоты листа вдоль каждого края.',
            'Fold the bottom left corner of the head behind, by an eighth of the height of the sheet along each edge.',
          ),
          check: bi('Левый нижний угол срезан наискосок.', 'The bottom left corner is cut off at a slant.'),
        },
        {
          do: [mountain({ line: O1(pt(0.9, 0.25), pt(0.775, 0.125)), moving: pt(0.89, 0.135), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый нижний угол. Борода сузилась книзу.',
            'Fold the bottom right corner behind in the same way. The beard now narrows towards the bottom.',
          ),
          check: bi('Оба нижних угла срезаны одинаково.', 'Both bottom corners are cut off the same way.'),
        },
        {
          do: [mountain({ line: O1(pt(0.9, 0.7), pt(0.8, 0.8)), moving: pt(0.89, 0.79), layers: 'all' })],
          say: bi(
            'Отогните назад правый верхний угол банданы, на десятую часть ширины листа вдоль каждого края. Капитан Сажа готов.',
            'Fold the top right corner of the bandana behind, by a tenth of the width of the sheet along each edge. Captain Soot is finished.',
          ),
          check: bi(
            'Голова восьмиугольная, повязка закрывает левый глаз, а бандана и борода чёрные.',
            'The head is octagonal, the patch covers the left eye, and the bandana and the beard are black.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.captain-soot.v2 */ [[0.1, 0.499], [0.4, 0.8], [0.8, 0.8], [0.9, 0.7], [0.9, 0.25], [0.775, 0.125], [0.225, 0.125], [0.1, 0.25]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.captain-soot */ [[-0.0, 0.6], [0.625, 1.0], [1.0, 0.4141], [1.0, 0.325], [0.8, 0.125], [0.2, 0.125], [0.0, 0.325]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const captainSootGallery = {
  slug: 'captain-soot',
  name: bi('Капитан Сажа', 'Captain Soot'),
  archetype: bi('пират в треуголке с повязкой на глазу', 'a pirate in a cocked hat with an eye patch'),
  recognisedBy: bi(
    'Пирата узнают по чёрной шляпе, сбитой набок так, что её угол закрывает глаз, и по чёрной бороде под светлым лицом.',
    'The pirate is recognised by the black hat cocked so far that its point covers one eye, and by the black beard under the pale face.',
  ),
  rightsCheck: bi(
    'У капитана нет черепа с костями, попугая, названного корабля и узнаваемого костюма какого-либо киношного или книжного пирата, а имя придумано для курса.',
    'The captain has no skull and bones, no parrot, no named ship and no recognisable costume of any film or book pirate, and the name was invented for the course.',
  ),
  models: ['origami.model.captain-soot', 'origami.model.captain-soot.v2'],
};
