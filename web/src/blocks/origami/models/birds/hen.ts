// Hen: a white farmyard hen with a red head and a red tail, from the kite base
// folded in half with the flaps inside. A short neck rises by an inside reverse
// fold, an outside reverse fold turns the head inside out to show the red side,
// and a second inside reverse fold stands the tail up above the back.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const hen: ModelDef = {
  id: 'origami.model.hen',
  title: bi('Курица', 'Hen'),
  blurb: bi(
    'Белая деревенская курица с красной головой и красным хвостом: она сидит на гнезде, у неё короткая шея и хвост торчком.',
    'A white farmyard hen with a red head and a red tail, sitting on its nest with a short neck and its tail sticking up.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'birds', tags: ['bird', 'farm', 'simple'], occasions: ['children'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.turn-over', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  designNote: bi(
    'Модель придумана для курса во второй проход по каталогу, потому что первая курица на слепой проверке читалась как рыба, а вторая — как лебедь: у неё была длинная гладкая шея и плоская спина. Тело — воздушный змей, сложенный пополам так, что клапаны остались внутри, а сгиб лёг снизу: курица сидит на нём, как на гнезде. Шею поднимает внутренняя обратная складка, а голова, сделанная наружной обратной складкой, сидит низко и забирает лишний конец шеи, поэтому шея выходит короткой. Наружная складка выворачивает кончик и показывает красную сторону листа, так что голова читается как гребень с бородкой. Хвост поднимает вторая внутренняя обратная складка у широкого конца змея: там клапанов нет, поэтому хвост тоже выходит красным. Все шаги сложены движком курса без разрывов и проверкой сторон обратных складок, а вид спереди и объёмный вид мы сверили на отрисовке. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 109 моделей со словом «hen» в названии, из них 4 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.',
    'Designed for the course in the second pass over the catalogue, because the first hen was read as a fish in the blind check and the second as a swan, with a long smooth neck and a flat back. The body is a kite folded in half with the flaps inside and the fold at the bottom: the hen sits on it as on a nest. An inside reverse fold raises the neck, and the head, made with an outside reverse fold, sits low and takes up the spare end of the neck, so the neck comes out short. The outside fold turns the tip inside out and shows the red side of the sheet, so the head reads as a comb with a wattle. A second inside reverse fold at the wide end of the kite raises the tail: there are no flaps there, so the tail comes out red as well. Every step was folded by the course engine without tearing and with the side check of the reverse folds, and we checked the front view and the 3D view on the render. On 31 December 2026 we checked the model against Gilad Aharoni\'s origami database. It lists 109 models with "hen" in the title, 4 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way.',
  ),
  steps: [
    use('origami.base.kite'),
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi(
        'Змея для курицы складывают красной стороной вверх, поэтому его клапаны белые. Переверните змея на другую сторону, чтобы оба клапана оказались снизу.',
        'For the hen the kite is folded red side up, so its flaps are white. Turn the kite over so that both flaps are underneath.',
      ),
      check: bi('Сверху лежит гладкая белая сторона без клапанов.', 'The smooth white side with no flaps is on top.'),
    },
    {
      do: [mountain({ line: L.diag('a'), moving: P.paper(0.2, 0.6), layers: 'all' })],
      say: bi(
        'Сложите змея пополам вдоль длинной диагонали складкой горой, то есть отогните одну половину назад. Клапаны окажутся внутри.',
        'Fold the kite in half along its long diagonal with a mountain fold, that is, fold one half back. The flaps end up inside.',
      ),
      check: bi(
        'Получился белый треугольник с прямым сгибом и тупым углом напротив него.',
        'You have a white triangle with a straight fold and a blunt corner opposite it.',
      ),
      mistakes: [
        {
          do: [valley({ line: L.diag('a'), moving: P.paper(0.2, 0.6), layers: 'all' })],
          why: bi(
            'Сложенный долиной змей прячет белую сторону внутрь, и курица выйдет красной. Разверните его и сложите горой.',
            'Folded as a valley, the kite hides the white side inside and the hen comes out red. Unfold it and fold it as a mountain.',
          ),
        },
      ],
    },
    {
      do: [rotate({ deg: 225 })],
      say: bi(
        'Поверните фигуру так, чтобы сгиб лёг снизу горизонтально, длинный острый конец смотрел влево, а тупой угол — вверх. Сгиб станет грудкой и брюшком, тупой угол — спиной.',
        'Turn the shape so that the fold lies horizontally at the bottom, the long sharp end points left and the blunt corner points up. The fold becomes the breast and belly, and the blunt corner becomes the back.',
      ),
      check: bi(
        'Сгиб лежит снизу, острый конец смотрит влево, а тупой угол стоит ближе к правому краю.',
        'The fold lies at the bottom, the sharp end points left, and the blunt corner stands nearer the right end.',
      ),
    },
    {
      do: [insideReverse({ line: L.now([0.3, 0.5], [0.185, 0.596]), moving: P.corner('bl') })],
      say: bi(
        'Поднимите шею внутренней обратной складкой. Наметьте линию от точки на сгибе, отстоящей от острого конца примерно на треть длины, наискосок вверх и влево, раскройте слои и вдавите острый конец между ними так, чтобы он встал почти вертикально и чуть наклонился вперёд.',
        'Raise the neck with an inside reverse fold. Mark a line from a point on the fold about a third of the length from the sharp end, running up and to the left, open the layers and push the sharp end in between them so that it stands almost upright, leaning slightly forward.',
      ),
      check: bi(
        'Шея стоит у левого конца тела и поднимается над спиной, а грудка под ней выступает вперёд углом.',
        'The neck stands at the left end of the body and rises above the back, and the breast below it juts forward in a corner.',
      ),
    },
    {
      do: [outsideReverse({ line: L.now([0.239, 0.845], [0.157, 0.902]), moving: P.corner('bl') })],
      say: bi(
        'Сделайте голову наружной обратной складкой. Отступите от кончика шеи на треть её высоты, наметьте линию, идущую вверх и влево, раскройте слои и выверните кончик вперёд так, чтобы он обхватил шею снаружи.',
        'Make the head with an outside reverse fold. Measure a third of the neck\'s height down from its tip, mark a line running up and to the left, open the layers and turn the tip forward so that it wraps around the outside of the neck.',
      ),
      check: bi(
        'Голова вывернута наизнанку и стала красной, как гребень и бородка курицы, а её острый кончик, клюв, смотрит вперёд и чуть вниз. Шея под головой осталась короткой.',
        'The head has turned inside out and become red like a hen\'s comb and wattle, and its sharp tip, the beak, points forward and slightly down. The neck below the head has stayed short.',
      ),
    },
    {
      do: [insideReverse({ line: L.now([0.62, 0.5], [0.778, 0.623]), moving: P.corner('tr') })],
      mistakes: [
        {
          do: [insideReverse({ line: L.now([0.72, 0.5], [0.884, 0.615]), moving: P.corner('tr') })],
          why: bi(
            'Если начать складку слишком близко к правому концу, хвост выйдет коротким и едва поднимется над спиной. Разверните его и начните линию левее, под самой высокой точкой спины.',
            'If the fold starts too close to the right end, the tail comes out short and barely rises above the back. Unfold it and start the line further left, below the highest point of the back.',
          ),
        },
      ],
      say: bi(
        'Поднимите хвост внутренней обратной складкой. Наметьте линию от точки на сгибе под самой высокой точкой спины полого вверх и вправо, раскройте слои у правого конца и вдавите его между ними так, чтобы конец встал торчком над спиной.',
        'Raise the tail with an inside reverse fold. Mark a line from a point on the fold below the highest point of the back, running gently up and to the right, open the layers at the right end and push it in between them so that the end sticks up above the back.',
      ),
      check: bi(
        'Красный хвост торчит вверх выше спины, а задний край тела стал косым. Курица готова.',
        'The red tail sticks up higher than the back, and the rear edge of the body has become slanted. The hen is finished.',
      ),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.1318, 0.6404], [0.3, 0.5], [0.62, 0.5], [0.9501, 0.757], [0.764, 1.0692], [0.7168, 0.8827], [0.2645, 0.6954], [0.2371, 0.8463], [0.1843, 0.883], [0.0844, 0.8191], [0.1739, 0.8351]], tol: 0.01 },
  },
};
