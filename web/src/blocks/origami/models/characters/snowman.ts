import { bi } from '../../../../core/i18n';
import type { ModelDef, StepDef } from '../../../../engine/fold/types';
import { valley, mountain, rotate, collapse } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Snowman: a whole snowman in a black hat, folded from a long strip with the white side up.
// The neck is a pleat across the strip whose ends are narrowed by corner folds at 45 degrees:
// the outline pinches in between the balls, and the corners folded to the front show the black
// side as a scarf. A generic winter figure.

const RATIO = 3;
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
            'Ниже середины полоски сложите поперёк неё складку-молнию: согните верхнюю часть вниз, а потом снова вверх, так чтобы ступенька между двумя сгибами была шириной примерно в четверть ширины полоски. Пока складка не прижата, сузьте её с обоих краёв: на каждом краю загните уголки складки под углом 45 градусов так, чтобы сгибы начинались почти от середины её ширины. Передние уголки ложатся на лицевую сторону и открывают чёрную изнанку, задние уголки уходят назад, а средний слой складки поворачивается между ними. Теперь прижмите всю складку. Контур фигуры сузится и разделит снеговика на шары, а чёрные треугольники спереди станут шарфом.',
            'Below the middle of the strip, fold a pleat across it: fold the upper part down and then back up, so that the step between the two folds is about a quarter of the width of the strip. Before you press the pleat flat, narrow it at both edges: at each edge, fold the corners of the pleat in at 45 degrees, with the folds starting almost halfway across it. The front corners lie on the front and show the black side, the back corners go behind, and the middle layer of the pleat swivels between them. Now press the whole pleat flat. The outline pinches in and divides the snowman into balls, and the black triangles at the front become a scarf.',
          )
        : bi(
            'Выше первой складки-молнии, примерно на двух третях длины полоски, сложите вторую складку-молнию, чуть уже первой, и так же сузьте её края. Между двумя складками окажется средний шар, над второй складкой окажется голова, а чёрные треугольники второй складки станут шарфом под головой.',
            'Above the first pleat, about two thirds of the way along the strip, fold a second pleat a little narrower than the first and narrow its edges in the same way. The middle ball lies between the pleats, the head is above the second pleat, and the black triangles of the second pleat become a scarf below the head.',
          ),
      check: bi(
        'У складки-молнии контур фигуры сужается одинаково с обеих сторон, а спереди видны чёрные треугольники.',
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
        'Положите полоску белой стороной вверх и поверните её так, чтобы она лежала перед вами вертикально.',
        'Lay the strip white side up and turn it so that it lies upright in front of you.',
      ),
    },
    ...neckSteps(s),
    {
      do: [valley({ line: Hl(hatLine), moving: P.now(0.5, top - 0.005), layers: 'all' })],
      say: bi(
        'Согните верхний край фигуры вниз через все слои, так чтобы отогнутая полоса была шириной примерно в треть ширины фигуры. Чёрная изнанка, которая при этом откроется, станет шляпой.',
        'Fold the top edge of the figure down through all the layers, making a band about a third of the width of the figure. The black band that appears becomes the hat.',
      ),
      check: bi('Наверху лежит чёрная полоса во всю ширину головы.', 'A black band the full width of the head lies at the top.'),
    },
    {
      do: [mountain({ line: L.now([X0, brimY], [X0 + s.crown, newTop]), moving: P.now(X0 + 0.003, newTop - 0.003), layers: 'all' })],
      say: bi(
            'Отогните назад левый верхний угол фигуры по косой линии, которая начинается на левом краю головы, немного ниже шляпы, и выходит на верхний край. Голова сверху закруглится, а шляпа станет уже головы и сузится кверху.',
            'Fold the upper left corner of the figure behind along a slanted line that starts on the left edge of the head, a little below the hat, and runs to the top edge. The top of the head becomes rounded, and the hat becomes narrower than the head and tapers towards the top.',
          ),
      check: bi('Левый край шляпы и левая часть макушки теперь скошены.', 'The left side of the hat and the top left of the head now slope.'),
    },
    {
      do: [mountain({ line: L.now([X1, brimY], [X1 - s.crown, newTop]), moving: P.now(X1 - 0.003, newTop - 0.003), layers: 'all' })],
      say: bi('Так же отогните назад правый верхний угол фигуры.', 'Fold the upper right corner of the figure behind in the same way.'),
      check: bi('Чёрная шляпа сидит посередине круглой головы и сужается кверху.', 'The black hat sits in the middle of the round head and tapers towards the top.'),
    },
    {
      do: [mountain({ line: L.now([X0, bottom + s.hem], [X0 + s.hem, bottom]), moving: P.now(X0 + 0.003, bottom + 0.003), layers: 'all' })],
      say: bi(
        'Отогните назад левый нижний угол туловища широким скосом, чтобы нижний шар стал круглее.',
        'Fold the lower left corner of the body behind as a wide bevel, so that the bottom ball becomes rounder.',
      ),
      check: bi('Левый нижний угол туловища срезан наискосок.', 'The lower left corner of the body is cut off at a slant.'),
    },
    {
      do: [mountain({ line: L.now([X1, bottom + s.hem], [X1 - s.hem, bottom]), moving: P.now(X1 - 0.003, bottom + 0.003), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый нижний угол. Снеговик в шляпе и шарфе готов.',
        'Fold the lower right corner behind in the same way. The snowman in its hat and scarf is finished.',
      ),
      check: bi(
        'Сверху сидит чёрная шляпа, а под ней круглая голова. Под головой контур сужается и видны чёрные треугольники шарфа, а внизу стоит большое круглое туловище.',
        'The black hat sits on top, with the round head below it. Under the head, the outline pinches in and the black triangles of the scarf show, and the big round body stands at the bottom.',
      ),
    },
  ];
}

const MAIN: Shape = { necks: [{ at: 0.43, d: 0.085, c: 0.08 }], hat: 0.1, crown: 0.115, brim: -0.07, hem: 0.12 };
const TALL: Shape = { necks: [{ at: 0.25, d: 0.1, c: 0.095 }, { at: 0.595, d: 0.07, c: 0.065 }], hat: 0.08, crown: 0.1, brim: -0.05, hem: 0.1 };

export const snowman: ModelDef = {
  id: 'origami.model.snowman',
  title: bi('Снеговик', 'Snowman'),
  blurb: bi(
    'Снеговик стоит во весь рост: у него круглое туловище, голова поменьше, чёрная шляпа и чёрный шарф под головой. Его складывают из длинной полоски, а шею образует складка-молния, суженная по краям.',
    'A full-length snowman with a round body, a smaller head, a black hat and a black scarf below the head. It is folded from a long strip, and the neck is a pleat narrowed at its edges.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж общий для зимних праздников, схема придумана для курса damn.academy.', 'The character belongs to winter holidays in general; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Снеговика узнают по контуру, который сужается между шарами, поэтому талия здесь главная деталь. Талию образуют складка-молния поперёк полоски и уголки, загнутые по краям складки под углом 45 градусов. Передние уголки открывают чёрную сторону и становятся шарфом, а средний слой складки поворачивается между ними, поэтому все уголки складывают одним движением. Верхний край, сложенный вниз, даёт чёрную шляпу. Скосы назад начинаются ниже шляпы, поэтому они закругляют верх головы и делают шляпу уже головы, а скосы внизу закругляют нижний шар. Голова меньше туловища, поэтому чёрные треугольники складки оказываются под головой, на месте шарфа. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'A snowman is recognised by an outline that pinches in between the balls, so the waist is the key detail here. It comes from a pleat across the strip and corners folded in at 45 degrees at the edges of the pleat. The front corners show the black side and become a scarf, and the middle layer of the pleat swivels between them, so these corners are folded in one movement. The top edge, folded down, gives the black hat. The bevels behind start below the hat, so they round the top of the head and make the hat narrower than the head, and the bevels at the bottom round the lower ball. The head is smaller than the body, so the black triangles of the pleat sit below the head, where a scarf would be. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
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
  paper: { shape: 'rect', ratio: RATIO, sizeCm: [8, 24], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: snowmanSteps(MAIN),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.snowman */ [[0.6667, -0.2133], [0.6667, 0.0167], [0.6292, 0.0542], [0.6667, 0.0917], [0.6667, 0.2267], [0.5517, 0.3967], [0.4483, 0.3967], [0.3333, 0.2267], [0.3333, 0.0917], [0.3708, 0.0542], [0.3333, 0.0167], [0.3333, -0.2133], [0.4533, -0.3333], [0.5467, -0.3333]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.snowman.v2',
      title: bi('Снеговик из трёх шаров', 'Three-ball snowman'),
      difficulty: 3,
      minutes: 12,
      note: bi(
        'Две складки-молнии вместо одной делят полоску на три шара, которые уменьшаются снизу вверх, а вторая складка даёт чёрные треугольники под головой.',
        'Two pleats instead of one divide the strip into three balls that get smaller from the bottom up, and the second pleat gives black triangles below the head.',
      ),
      steps: snowmanSteps(TALL),
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.snowman.v2 */ [[0.6667, -0.0883], [0.6667, -0.0033], [0.6367, 0.0267], [0.6667, 0.0567], [0.6667, 0.1167], [0.5667, 0.2467], [0.4333, 0.2467], [0.3333, 0.1167], [0.3333, 0.0567], [0.3633, 0.0267], [0.3333, -0.0033], [0.3333, -0.0883], [0.3783, -0.1333], [0.3333, -0.1783], [0.3333, -0.2333], [0.4333, -0.3333], [0.5667, -0.3333], [0.6667, -0.2333], [0.6667, -0.1783], [0.6217, -0.1333]], tol: 0.01 },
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
    'Снеговика узнают по белому контуру, который сужается между шарами, по чёрной шляпе, которая уже головы, и по чёрному шарфу под головой.',
    'The snowman is recognised by the white outline pinching in between the balls, the black hat, narrower than the head, and the black scarf below the head.',
  ),
  rightsCheck: bi(
    'Снеговик принадлежит к общим зимним образам, а наш силуэт не повторяет ни одного персонажа из фильмов или мультфильмов.',
    'The snowman is a shared winter figure, and our silhouette copies no character from films or cartoons.',
  ),
  models: ['origami.model.snowman', 'origami.model.snowman.v2'],
};
