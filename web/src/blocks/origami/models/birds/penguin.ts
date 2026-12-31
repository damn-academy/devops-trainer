// Penguin seen from the front: three corners folded to the centre give the black
// head and back, the white middle of the sheet stays as the belly, and mountain
// folds round the head and narrow the body towards the feet.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

const pp = P.paper;

export const penguin: ModelDef = {
  id: 'origami.model.penguin',
  title: bi('Пингвин', 'Penguin'),
  blurb: bi(
    'Пингвин, который смотрит прямо на вас: чёрная голова и спина, белое брюшко и узкие плечи, девять простых складок.',
    'A penguin looking straight at you: a black head and back, a white belly and narrow shoulders, in nine simple folds.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  designNote: bi(
    'Модель придумана для курса во второй проход по каталогу, потому что прежний пингвин на слепой проверке читался как чёрно-белое пятно. Пингвин стоит лицом к зрителю: три угла квадрата, сложенные к центру, дают чёрные голову и бока, а нетронутая середина листа остаётся белым брюшком, которое расширяется книзу, как у настоящего пингвина. Складки горой скругляют голову и сужают тело к лапам. Приём «углы к центру» встречается во многих простых моделях, и среди 17 традиционных пингвинов базы Гилада Ахарони есть похожие по замыслу; последовательность и пропорции подобраны для курса и сложены движком курса без разрывов. База хранит названия, авторов и книги, но не схемы, поэтому сверка с ней не может доказать, что ни одна модель не складывается так же.',
    'Designed for the course in the second pass over the catalogue, because the earlier penguin was read as a black and white blob in the blind check. The penguin faces the viewer: three corners of the square folded to the centre give the black head and sides, and the untouched middle of the sheet stays as the white belly, which widens towards the bottom as on a real penguin. Mountain folds round the head and narrow the body towards the feet. Folding corners to the centre is a move of many simple models, and among the 17 traditional penguins in Gilad Aharoni\'s database there are some with a similar idea; the sequence and the proportions were chosen for the course and folded by the course engine without tearing. The database lists titles, designers and books but not diagrams, so the check cannot prove that no model folds the same way.',
  ),
  catalog: {
    category: 'birds', tags: ['bird', 'simple', 'winter'], occasions: ['children', 'new-year'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.rotate', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 8,
  steps: [
    {
      do: [valley({ line: L.through(pp(0, 0.5), pp(0.5, 1)), moving: P.corner('tl') })],
      say: bi(
        'Положите лист белой стороной вверх углом к себе. Сложите левый угол к центру листа.',
        'Lay the sheet white side up with a corner towards you. Fold the left corner to the centre of the sheet.',
      ),
      check: bi(
        'Слева лежит чёрный треугольник, и его вершина точно в центре листа.',
        'A black triangle lies on the left, and its tip is exactly at the centre of the sheet.',
      ),
    },
    {
      do: [valley({ line: L.through(pp(0.5, 0), pp(1, 0.5)), moving: P.corner('br') })],
      say: bi('Так же сложите правый угол к центру.', 'Fold the right corner to the centre in the same way.'),
      check: bi(
        'Два чёрных треугольника встретились вершинами в центре листа.',
        'The two black triangles meet tip to tip at the centre of the sheet.',
      ),
    },
    {
      do: [valley({ line: L.through(pp(1, 0.5), pp(0.5, 1)), moving: P.corner('tr'), layers: 'all' })],
      say: bi(
        'Сложите верхний угол вниз к центру вместе со всеми слоями под ним. Этот чёрный треугольник станет головой.',
        'Fold the top corner down to the centre together with all the layers under it. This black triangle becomes the head.',
      ),
      check: bi(
        'Верх листа стал чёрным, а внизу остался белый треугольник, острый угол которого смотрит вниз.',
        'The top of the sheet has turned black, and a white triangle with its sharp corner pointing down is left below.',
      ),
    },
    {
      do: [mountain({ line: L.through(pp(0.2, 0), pp(0, 0.2)), moving: P.corner('bl'), layers: 'all' })],
      say: bi(
        'Отогните кончик нижнего угла назад складкой горой, чтобы у пингвина появилось плоское основание.',
        'Fold the tip of the bottom corner back with a mountain fold, so that the penguin gets a flat base.',
      ),
      check: bi(
        'Нижний угол срезан прямой линией, и сзади лежит маленький треугольник.',
        'The bottom corner is cut off by a straight line, and a small triangle lies behind.',
      ),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi(
        'Поверните фигуру так, чтобы чёрный край оказался сверху горизонтально, а белое брюшко внизу.',
        'Turn the shape so that the black edge lies horizontally at the top and the white belly is at the bottom.',
      ),
      check: bi(
        'Сверху ровный чёрный край, по бокам чёрные полосы, а между ними внизу белое брюшко.',
        'There is a straight black edge at the top, black strips at the sides, and the white belly between them at the bottom.',
      ),
    },
    {
      do: [mountain({ line: L.now([0.36, 0.8536], [0.1464, 0.64]), moving: P.now(0.16, 0.84), layers: 'all' })],
      say: bi(
        'Скруглите голову: отогните левый верхний угол назад складкой горой.',
        'Round off the head: fold the top left corner back with a mountain fold.',
      ),
      check: bi('Левый верхний угол срезан наискосок.', 'The top left corner is cut off at a slant.'),
    },
    {
      do: [mountain({ line: L.now([0.64, 0.8536], [0.8536, 0.64]), moving: P.now(0.84, 0.84), layers: 'all' })],
      say: bi('Так же отогните назад правый верхний угол.', 'Fold the top right corner back in the same way.'),
      check: bi(
        'Голова сверху сузилась и стала похожа на купол.',
        'The head has narrowed at the top and looks like a dome.',
      ),
    },
    {
      do: [mountain({ line: L.now([0.1464, 0.5], [0.24, 0.05]), moving: P.now(0.15, 0.2), layers: 'all' })],
      say: bi(
        'Сузьте тело к лапам: отогните назад узкую полоску левого края по линии от середины бока к нижнему углу.',
        'Narrow the body towards the feet: fold a narrow strip of the left edge back along a line from the middle of the side to the bottom corner.',
      ),
      check: bi(
        'Левый бок пингвина идёт наискосок и сужается книзу.',
        'The left side of the penguin slants in and narrows towards the bottom.',
      ),
    },
    {
      do: [mountain({ line: L.now([0.8536, 0.5], [0.76, 0.05]), moving: P.now(0.85, 0.2), layers: 'all' })],
      say: bi('Так же отогните назад полоску правого края.', 'Fold a strip of the right edge back in the same way.'),
      check: bi(
        'Тело сужается к лапам с обеих сторон, белое брюшко обрамлено чёрными боками. Пингвин готов.',
        'The body narrows towards the feet on both sides, and the white belly is framed by the black sides. The penguin is finished.',
      ),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.6414, -0.0657], [0.7608, 0.0537], [0.8536, 0.4998], [0.8536, 0.64], [0.64, 0.8536], [0.36, 0.8536], [0.1464, 0.64], [0.1464, 0.4998], [0.2392, 0.0537], [0.3586, -0.0657]], tol: 0.01 },
  },
};
