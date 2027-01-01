import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Jumping star. A blintz whose four flaps have their tips turned back out
// past the edges gives an eight-pointed star; a narrow pleat across its
// middle makes the spring and keeps all eight points in view.

const C = P.center();
const ax = (m: 'top' | 'bottom' | 'left' | 'right') => L.through(C, P.mid(m));
const tipOut = (a: 'top' | 'bottom', b: 'left' | 'right') => O1(P.on(ax(a), 0.75), P.on(ax(b), 0.75));

export const jumpingStar: ModelDef = {
  id: 'origami.model.jumping-star',
  title: bi('Прыгающая звезда', 'Jumping star'),
  blurb: bi(
    'Восьмиконечная звезда с пружиной из складки-молнии поперёк: если нажать на складку и соскользнуть с неё пальцем, звезда подпрыгивает.',
    'An eight-pointed star with a spring pleat across it: press the pleat and slide your finger off, and the star jumps.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Звезда получается из «блинчика»: кончик каждого клапана отгибается обратно наружу по линии, которая проходит через точки на трёх четвертях пути от центра к двум соседним углам квадрата. Кончик при этом выходит за край квадрата маленьким треугольником, и вместе с углами «блинчика» получается восемь лучей. Пружина устроена как у прыгающей лягушки: поперёк звезды закладывают узкую складку-молнию из двух близких сгибов, поэтому звезда остаётся звездой и все восемь лучей видны, а складка распрямляется, когда палец соскальзывает с неё. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В ней есть прыгающие лягушки и звёзды-сюрикены, но прыгающей звезды с такой пружиной в базе нет.',
    'The star comes from a blintz: the tip of each flap is turned back out along a line through the points three quarters of the way from the centre to two neighbouring corners of the square. The tip then comes out past the edge of the square as a small triangle, and together with the corners of the blintz this gives eight points. The spring works like a jumping frog’s: a narrow pleat of two close folds runs across the star, so the star stays a star with all eight points in view, and the pleat straightens when the finger slides off it. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). It lists jumping frogs and throwing stars, but no jumping star with such a spring.',
  ),
  catalog: { category: 'action', tags: ['star', 'jumping', 'toy'], occasions: ['children', 'party', 'new-year'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.gold', back: 'paper.navy', kinds: ['kami', 'foil'] },
  difficulty: 3,
  minutes: 8,
  steps: [
    use('origami.base.blintz'),
    {
      do: [valley({ line: tipOut('bottom', 'left'), moving: P.now(0.375, 0.375) })],
      say: bi(
        'Возьмите левый нижний клапан и отогните его кончик обратно наружу. Сгиб проходит поперёк клапана на четверти пути от края квадрата к центру, так что кончик выходит за край маленьким треугольником.',
        'Take the lower left flap and turn its tip back outwards. The fold runs across the flap a quarter of the way from the edge of the square to the centre, so the tip comes out past the edge as a small triangle.',
      ),
      check: bi('Над левой нижней стороной квадрата выступил маленький острый треугольник.', 'A small sharp triangle sticks out over the lower left side of the square.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.now(0.5, 0.5), P.now(0.25, 0.25)), moving: P.now(0.45, 0.45) })],
          why: bi(
            'Сгиб провели посередине клапана, и кончик лёг точно на край квадрата, не выйдя за него. Тогда лучей не будет, и звезда останется квадратом. Разверните кончик и сделайте сгиб ближе к краю.',
            'The fold was made in the middle of the flap, so the tip lies exactly on the edge of the square without coming past it. There will be no points, and the star stays a square. Unfold the tip and make the fold closer to the edge.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: tipOut('bottom', 'right'), moving: P.now(0.625, 0.375) }),
        valley({ line: tipOut('top', 'right'), moving: P.now(0.625, 0.625) }),
        valley({ line: tipOut('top', 'left'), moving: P.now(0.375, 0.625) }),
      ],
      say: bi('Так же отогните наружу кончики трёх остальных клапанов.', 'Turn out the tips of the other three flaps in the same way.'),
      check: bi(
        'Получилась восьмиконечная звезда: четыре длинных луча образуют углы квадрата, а четыре коротких луча образуют отогнутые кончики.',
        'You have an eight-pointed star: the four long points are the corners of the square, and the four short ones are the turned-out tips.',
      ),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните звезду гладкой стороной вверх.', 'Turn the star over, smooth side up.'),
      check: bi('Сверху лежит гладкий квадрат, поставленный на угол, а из-за его сторон выглядывают короткие лучи.', 'A smooth square on its corner faces up, with the short points peeping out from behind its sides.'),
    },
    {
      do: [valley({ line: L.now([0, 0.525], [1, 0.525]), moving: P.mid('top'), layers: 'all', name: 'spring-a' })],
      say: bi(
        'Теперь сделайте пружину. Сложите звезду поперёк через все слои по прямой, которая проходит чуть выше её середины, на одну сороковую стороны квадрата выше линии между боковыми лучами. Верхняя половина звезды ляжет на нижнюю.',
        'Now make the spring. Fold the star across through all layers along a straight line just above its middle, one fortieth of the side of the square above the line between the side points. The upper half of the star comes down onto the lower half.',
      ),
      check: bi('Звезда сложилась почти пополам, и над сгибом осталась лишь узкая полоска нижней половины.', 'The star has folded almost in half, and only a narrow strip of the lower half shows above the fold.'),
    },
    {
      do: [valley({ line: L.now([0, 0.475], [1, 0.475]), moving: P.mid('top'), name: 'spring-b' })],
      say: bi(
        'Отогните опущенную половину обратно вверх по линии, которая на столько же ниже середины звезды. Два сгиба образовали узкую складку-молнию, как под спиной у прыгающей лягушки.',
        'Fold the lowered half back up along a line the same distance below the middle of the star. A narrow pleat now lies between the two folds, like the one under the back of a jumping frog.',
      ),
      check: bi('Звезда снова раскрыта и стала чуть короче, а поперёк неё лежит складка-молния.', 'The star is open again and a little shorter, with a pleat lying across it.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi(
        'Переверните звезду лицевой стороной вверх. Положите её на стол, нажмите пальцем на складку-молнию и резко соскользните с неё: складка распрямится и подбросит звезду.',
        'Turn the star over, front side up. Put it on the table, press the pleat with your finger and slide off it quickly: the pleat straightens and throws the star up.',
      ),
      check: bi('Сверху лежит тёмный квадрат, из-под его сторон выглядывают четыре золотых луча, и вместе с углами квадрата у звезды восемь лучей.', 'A dark square faces up with four gold points peeping out from under its sides, and together with the corners of the square the star has eight points.'),
    },
  ],
  final: {
    view: { yaw: -25, pitch: 25 },
    action: { kind: 'jump', frames: [] },
  },
  expect: {
    // Hand check: the star is the blintz diamond plus four tips beyond its
    // sides; the pleat at y = 0.475 and 0.525 shortens the upper half by 0.05
    // * 2 = 0.1, so the top point lands on (0.5, 0.9) and the upper square
    // corners on y = 0.775, while the lower half keeps its outline.
    flat: { silhouette: [[0.0000, 0.5000], [0.0250, 0.5250], [0.1250, 0.5250], [0.1250, 0.7750], [0.3750, 0.7750], [0.5000, 0.9000], [0.6250, 0.7750], [0.8750, 0.7750], [0.8750, 0.5250], [0.9750, 0.5250], [1.0000, 0.5000], [0.8750, 0.3750], [0.8750, 0.1250], [0.6250, 0.1250], [0.5000, 0.0000], [0.3750, 0.1250], [0.1250, 0.1250], [0.1250, 0.3750]], tol: 0.01 },
  },
};
