import { bi } from '../../../../core/i18n';
import type { ModelDef, StepDef } from '../../../../engine/fold/types';
import { valley, mountain, rotate, collapse } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Snowman: a whole snowman in a black hat, folded from a long strip with the white side up.
// The waist is a pleat across the strip whose ends are narrowed by corner folds at 45 degrees:
// the outline pinches in between the balls, and the corners folded to the front show the black
// side as a scarf. A generic winter figure.

const RATIO = 3.5;
const W = 1 / RATIO;
type V2 = [number, number];

interface Neck { at: number; d: number; c: number }
interface Shape { necks: Neck[]; hat: number; crown: number; brim: number; hem: number }

/** Length after all the necks: each pleat takes up twice its depth. */
const total = (s: Shape) => 1 - s.necks.reduce((a, n) => a + 2 * n.d, 0);
/** Height on the table, after the strip was turned upright, of a point `u` along the folded strip. */
const Y = (u: number) => W / 2 + u - 0.5;
const X0 = 0.5 - W / 2;
const X1 = 0.5 + W / 2;
const Hl = (y: number) => L.now([0, y], [1, y]);

/** The corner folds that narrow one pleat, in paper coordinates of the flat strip (x along it). */
function neckCP(uB: number, n: Neck) {
  const uA = uB + n.d;
  const out: { a: V2; b: V2; assign: 'U' }[] = [
    { a: [uA, 0], b: [uA, W], assign: 'U' },
    { a: [uB, 0], b: [uB, W], assign: 'U' },
  ];
  for (const e of [0, 1]) {
    const y = (v: number) => (e === 0 ? v : W - v);
    out.push({ a: [uA, y(n.c)], b: [uA + n.c, y(0)], assign: 'U' });
    out.push({ a: [uA, y(n.c)], b: [uA - n.c, y(0)], assign: 'U' });
    out.push({ a: [uB, y(n.c)], b: [uB + n.c, y(0)], assign: 'U' });
    out.push({ a: [uB, y(n.c)], b: [uB - n.c, y(0)], assign: 'U' });
  }
  return out;
}

function neckSteps(s: Shape): StepDef[] {
  const steps: StepDef[] = [];
  s.necks.forEach((n, i) => {
    const first = i === 0;
    const uB = n.at;
    steps.push({
      do: [collapse({ cp: { creases: neckCP(uB, n) }, fixed: P.paper(0.05, W / 2) })],
      say: first
        ? bi(
            'Ниже середины полоски сложите поперёк неё гармошку: согните верхнюю часть вниз, а потом снова вверх, чтобы ступенька между сгибами была шириной примерно в треть ширины полоски. Не прижимая гармошку, сузьте её с обоих краёв: на каждом краю загните уголки гармошки под углом 45 градусов так, чтобы сгибы начинались почти от середины её ширины. Передние уголки ложатся на лицевую сторону и открывают чёрную изнанку, задние уходят назад, а средний слой гармошки поворачивается между ними. Теперь прижмите всё: контур сужается, это талия снеговика, а чёрные треугольники спереди стали шарфом.',
            'Below the middle of the strip fold a pleat across it: bend the upper part down and then up again, so that the step between the folds is about a third of the width of the strip. Without pressing the pleat flat, narrow it at both edges: at each edge fold the corners of the pleat in at 45 degrees, with the folds starting almost halfway across it. The front corners lie on the front and show the black side, the back corners go behind, and the middle layer of the pleat swivels between them. Now press everything flat: the outline pinches in, which is the snowman’s waist, and the black triangles at the front become a scarf.',
          )
        : bi(
            'Выше первой гармошки, примерно на две трети длины полоски, сложите вторую гармошку чуть уже первой и так же сузьте её края. Между гармошками окажется средний шар, над второй гармошкой голова, а чёрные треугольники второй гармошки станут шарфом под головой.',
            'Above the first pleat, about two thirds of the way along the strip, fold a second pleat a little narrower than the first and narrow its edges in the same way. The middle ball lies between the pleats, the head is above the second pleat, and the black triangles of the second pleat become a scarf below the head.',
          ),
      check: bi(
        'Контур сужается у гармошки с обеих сторон одинаково, спереди видны чёрные треугольники.',
        'The outline pinches in equally on both sides at the pleat, and black triangles show at the front.',
      ),
    });
  });
  return steps;
}

function snowmanSteps(s: Shape): StepDef[] {
  const top = Y(total(s));
  const hatLine = top - s.hat;
  const newTop = hatLine;
  const brimY = top - 2 * s.hat + s.brim;
  const bottom = Y(0);
  return [
    {
      do: [rotate({ deg: 90 })],
      say: bi(
        'Положите полоску белой стороной вверх и поверните её вертикально, длинной стороной от себя.',
        'Lay the strip white side up and turn it upright, with a long side pointing away from you.',
      ),
    },
    ...neckSteps(s),
    {
      do: [valley({ line: Hl(hatLine), moving: P.now(0.5, top - 0.005), layers: 'all' })],
      say: bi(
        'Сложите верхний край вниз полоской примерно в треть ширины фигуры. Открывшаяся чёрная полоса станет шляпой.',
        'Fold the top edge down as a band about a third of the width of the figure. The black band that appears becomes the hat.',
      ),
      check: bi('Наверху лежит чёрная полоса во всю ширину головы.', 'A black band the full width of the head lies at the top.'),
    },
    {
      do: [mountain({ line: L.now([X0, brimY], [X0 + s.crown, newTop]), moving: P.now(X0 + 0.003, newTop - 0.003), layers: 'all' })],
      say: bi(
            'Отогните назад левый верхний угол шляпы по косой линии от левого края, чуть выше нижней кромки шляпы, к верхнему краю. Шляпа сузится кверху, а внизу останутся поля.',
            'Fold the upper left corner of the hat behind along a slanted line from the left edge, just above the lower edge of the hat, to the top edge. The hat narrows towards the top, and a brim remains at the bottom.',
          ),
      check: bi('Левый бок шляпы скошен.', 'The left side of the hat now slopes.'),
    },
    {
      do: [mountain({ line: L.now([X1, brimY], [X1 - s.crown, newTop]), moving: P.now(X1 - 0.003, newTop - 0.003), layers: 'all' })],
      say: bi('Так же отогните назад правый верхний угол шляпы.', 'Fold the upper right corner of the hat behind in the same way.'),
      check: bi('Шляпа симметрична: сверху тулья, снизу поля.', 'The hat is symmetrical: the crown on top and the brim below.'),
    },
    {
      do: [mountain({ line: L.now([X0, bottom + s.hem], [X0 + s.hem, bottom]), moving: P.now(X0 + 0.003, bottom + 0.003), layers: 'all' })],
      say: bi(
        'Отогните назад левый нижний угол туловища широким скосом, чтобы нижний шар стал круглее.',
        'Fold the lower left corner of the body behind as a wide bevel, so that the bottom ball becomes rounder.',
      ),
      check: bi('Слева внизу угол срезан наискосок.', 'The lower left corner is cut off at a slant.'),
    },
    {
      do: [mountain({ line: L.now([X1, bottom + s.hem], [X1 - s.hem, bottom]), moving: P.now(X1 - 0.003, bottom + 0.003), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый нижний угол. Снеговик в шляпе и шарфе готов.',
        'Fold the lower right corner behind in the same way. The snowman in its hat and scarf is finished.',
      ),
      check: bi(
        'Сверху чёрная шляпа, под ней голова, у талии контур сужается и видны чёрные треугольники шарфа, внизу круглое туловище.',
        'The black hat is on top with the head below it; at the waist the outline pinches in and the black triangles of the scarf show; the round body is at the bottom.',
      ),
    },
  ];
}

const MAIN: Shape = { necks: [{ at: 0.4, d: 0.12, c: 0.11 }], hat: 0.08, crown: 0.05, brim: 0.012, hem: 0.09 };
const TALL: Shape = { necks: [{ at: 0.25, d: 0.1, c: 0.095 }, { at: 0.595, d: 0.09, c: 0.085 }], hat: 0.07, crown: 0.09, brim: 0.008, hem: 0.08 };

export const snowman: ModelDef = {
  id: 'origami.model.snowman',
  title: bi('Снеговик', 'Snowman'),
  blurb: bi(
    'Снеговик во весь рост: круглое туловище, голова, чёрная шляпа и чёрный шарф на талии. Его складывают из длинной полоски, и талию даёт гармошка, суженная по краям.',
    'A full-length snowman: a round body, a head, a black hat and a black scarf at the waist. It is folded from a long strip, and the waist is a pleat narrowed at its edges.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж общий для зимних праздников, схема придумана для курса damn.academy.', 'The character belongs to winter holidays in general; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схему придумали для курса и проверили складыванием на движке: каждый шаг ложится плоско, а итоговый силуэт сверен с картинкой. Снеговика узнают по контуру, который сужается между шарами, поэтому талия здесь главная деталь. Её дают гармошка поперёк полоски и уголки, загнутые по краям гармошки под 45 градусов. Передние уголки открывают чёрную сторону и становятся шарфом, а средний слой гармошки поворачивается между ними, поэтому эти уголки складывают одним движением. Верхний край, сложенный вниз, даёт чёрную шляпу, а скосы назад оформляют тулью, поля и круглый низ. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram was designed for the course and checked by folding it on the engine: every step lies flat, and the final silhouette was compared with the picture. A snowman is recognised by an outline that pinches in between the balls, so the waist is the key detail here. It comes from a pleat across the strip and corners folded in at 45 degrees at the edges of the pleat. The front corners show the black side and become a scarf, and the middle layer of the pleat swivels between them, so these corners are folded in one movement. The top edge, folded down, gives the black hat, and the bevels behind shape the crown, the brim and the round bottom. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['snowman', 'winter', 'new-year', 'hat', 'colour-change', 'gallery:snowman'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.rotate', 'origami.pleat', 'origami.swivel', 'origami.colour-change'],
  },
  paper: { shape: 'rect', ratio: RATIO, sizeCm: [8, 28], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: snowmanSteps(MAIN),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.snowman */ [[0.6429, 0.0329], [0.6429, 0.2549], [0.5929, 0.3229], [0.4071, 0.3229], [0.3571, 0.2549], [0.3571, 0.0329], [0.4071, -0.0171], [0.3571, -0.0671], [0.3571, -0.2671], [0.4471, -0.3571], [0.5529, -0.3571], [0.6429, -0.2671], [0.6429, -0.0671], [0.5929, -0.0171]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.snowman.v2',
      title: bi('Снеговик из трёх шаров', 'Three-ball snowman'),
      difficulty: 3,
      minutes: 12,
      note: bi(
        'Две гармошки вместо одной делят полоску на три шара, которые уменьшаются снизу вверх, а вторая гармошка даёт чёрные треугольники под головой.',
        'Two pleats instead of one divide the strip into three balls that get smaller from the bottom up, and the second pleat gives black triangles below the head.',
      ),
      steps: snowmanSteps(TALL),
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.snowman.v2 */ [[0.6429, 0.0329], [0.6429, 0.1309], [0.5529, 0.1929], [0.4471, 0.1929], [0.3571, 0.1309], [0.3571, 0.0329], [0.3971, -0.0071], [0.3571, -0.0471], [0.3571, -0.1121], [0.4021, -0.1571], [0.3571, -0.2021], [0.3571, -0.2771], [0.4371, -0.3571], [0.5629, -0.3571], [0.6429, -0.2771], [0.6429, -0.2021], [0.5979, -0.1571], [0.6429, -0.1121], [0.6429, -0.0471], [0.6029, -0.0071]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const snowmanGallery = {
  slug: 'snowman',
  name: bi('Снеговик', 'Snowman'),
  archetype: bi('снеговик в шляпе', 'a snowman in a hat'),
  recognisedBy: bi(
    'Снеговика узнают по белому контуру, который сужается между шарами, по чёрной шляпе с полями и чёрному шарфу на талии.',
    'The snowman is recognised by the white outline pinching in between the balls, the black hat with a brim and the black scarf at the waist.',
  ),
  rightsCheck: bi(
    'Снеговик — общий зимний образ; силуэт не повторяет ни одного персонажа из фильмов или мультфильмов.',
    'The snowman is a shared winter figure; the silhouette copies no character from films or cartoons.',
  ),
  models: ['origami.model.snowman', 'origami.model.snowman.v2'],
};
