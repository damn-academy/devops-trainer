import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver, insideReverse, outsideReverse } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Pebble: a friendly long-necked plant-eating dinosaur of our own.
// Recognisable by the tall straight neck, the small head turned forward and the long tail,
// never by any film or cartoon dinosaur: no spikes, no plates, no costume details.

const c = P.corner;
const diag = L.diag('a');
/** A point on the bottom-left to top-right diagonal, t = 0 at the bottom left corner. */
const D = (t: number) => P.on(diag, t);
/** A point of the unfolded sheet: x from the left edge, y from the bottom edge, in sixty-fourths. */
const G = (x: number, y: number) =>
  P.on(L.through(P.frac('left', Math.round(y * 64), 64), P.frac('right', Math.round(y * 64), 64)), x);

const neckLine = O1(D(0.42), G(0.6, 0.42));
const headLine = O1(D(0.1), G(0.2, 0.1));
const jawLine = O1(D(0.045), G(0.045, 0.02));

/** The narrow diamond folded in half: the body of every version. */
const body = [
  {
    do: [foldUnfold({ line: diag, moving: c('br'), layers: 'all', as: 'valley' as const })],
    say: bi(
      'Положите квадрат салатовой стороной вверх. Сложите его пополам по диагонали от левого нижнего угла к правому верхнему и разверните: эта складка станет спиной динозавра.',
      'Lay the square lime side up. Fold it in half along the diagonal from the bottom left corner to the top right corner and unfold: this crease becomes the dinosaur\'s back.',
    ),
    check: bi(
      'Через весь лист наискосок идёт одна складка, лист снова лежит плоско.',
      'One crease runs across the sheet from corner to corner, and the sheet lies flat again.',
    ),
  },
  {
    do: [valley({ line: O3(L.edge('bottom'), diag), moving: c('br') })],
    say: bi(
      'Сложите нижний край к диагонали так, чтобы он лёг на складку по всей длине. Правый нижний угол уйдёт наверх.',
      'Fold the bottom edge up to the diagonal so that it lies along the crease for its whole length. The bottom right corner moves up.',
    ),
    check: bi(
      'Нижний край лежит на диагонали, а у левого нижнего угла получился острый кончик.',
      'The bottom edge lies on the diagonal, and the bottom left corner has become a sharp point.',
    ),
  },
  {
    do: [valley({ line: O3(L.edge('left'), diag), moving: c('tl') })],
    say: bi(
      'Так же сложите левый край к диагонали. Получился воздушный змей, острый конец которого смотрит в левый нижний угол.',
      'Fold the left edge to the diagonal in the same way. You now have a kite whose sharp end points to the bottom left corner.',
    ),
    check: bi(
      'Оба края встретились на диагонали без зазора и без нахлёста.',
      'The two edges meet on the diagonal with no gap and no overlap.',
    ),
  },
  {
    do: [valley({ line: O3(L.through(P.frac('right', 1, 2), c('tr')), diag), moving: P.frac('right', 1, 2) })],
    say: bi(
      'Теперь сузьте широкий конец змея. Сложите короткий правый край, который идёт к правому верхнему углу, так, чтобы он лёг на диагональ.',
      'Now narrow the wide end of the kite. Fold the short right edge that runs to the top right corner so that it lies on the diagonal.',
    ),
    check: bi(
      'Правая сторона широкого конца стала узкой, а её край лежит на диагонали.',
      'The right side of the wide end has become narrow, and its edge lies on the diagonal.',
    ),
  },
  {
    do: [valley({ line: O3(L.through(P.frac('top', 1, 2), c('tr')), diag, 0), moving: P.frac('top', 1, 2) })],
    say: bi(
      'Так же сложите короткий верхний край к диагонали. Получился узкий ромб с двумя острыми концами.',
      'Fold the short top edge to the diagonal in the same way. You now have a narrow diamond with two sharp ends.',
    ),
    check: bi(
      'Ромб симметричен относительно диагонали, и оба его конца острые.',
      'The diamond is symmetrical about the diagonal, and both of its ends are sharp.',
    ),
  },
  {
    do: [turnOver({ axis: 'vertical' })],
    say: bi(
      'Переверните ромб на другую сторону, чтобы клапаны оказались снизу.',
      'Turn the diamond over so that the flaps are underneath.',
    ),
    check: bi(
      'Сверху лежит гладкая зелёная сторона без клапанов.',
      'The smooth green side with no flaps is on top.',
    ),
  },
  {
    do: [mountain({ line: diag, moving: G(0.6, 0.5), layers: 'all' as const })],
    say: bi(
      'Сложите ромб пополам вдоль диагонали складкой горой, то есть отогните одну половину назад под другую. Клапаны окажутся внутри.',
      'Fold the diamond in half along the diagonal with a mountain fold, that is, fold one half back behind the other. The flaps end up inside.',
    ),
    check: bi(
      'Получился узкий треугольник, у которого прямой сгиб с одной стороны, а снизу выступает тупой угол.',
      'You have a narrow triangle with a straight fold on one side and a blunt corner sticking out on the other.',
    ),
  },
  {
    do: [rotate({ deg: -135 })],
    say: bi(
      'Поверните фигуру так, чтобы прямой сгиб лёг сверху горизонтально, а острый конец, который был в левом нижнем углу листа, смотрел влево. Сгиб станет спиной, тупой угол внизу — ногами, правый конец — хвостом.',
      'Turn the shape so that the straight fold lies horizontally at the top and the sharp end that was in the bottom left corner of the sheet points left. The fold becomes the back, the blunt corner underneath becomes the legs, and the right end becomes the tail.',
    ),
    check: bi(
      'Сгиб лежит сверху, оба острых конца смотрят в стороны, а тупой угол — вниз.',
      'The fold lies at the top, both sharp ends point sideways, and the blunt corner points down.',
    ),
  },
];

const neckStep = {
  do: [outsideReverse({ line: neckLine, moving: c('bl') })],
  say: bi(
    'Поднимите шею наружным обратным сгибом. Наметьте линию от точки на спине чуть левее середины наискосок вниз и вправо, раскройте левый конец и выверните его наверх так, чтобы слои обхватили фигуру снаружи. Шея встанет почти вертикально.',
    'Raise the neck with an outside reverse fold. Mark a line from a point on the back just left of the middle running down and to the right, open the left end and turn it up so that its layers wrap around the outside of the shape. The neck stands almost upright.',
  ),
  check: bi(
    'Шея поднимается вверх над передним краем туловища, а её слои с обеих сторон охватывают туловище.',
    'The neck rises above the front of the body, and its layers wrap the body on both sides.',
  ),
  mistakes: [
    {
      do: [insideReverse({ line: neckLine, moving: c('bl') })],
      why: bi(
        'Сделан внутренний обратный сгиб, поэтому шея ушла вниз между слоями туловища и стала похожа на третью ногу. Разверните сгиб и выверните кончик наружу и вверх.',
        'An inside reverse fold was made, so the neck went down between the body layers and looks like a third leg. Undo the fold and turn the tip outwards and up.',
      ),
    },
  ],
};

const headStep = {
  do: [insideReverse({ line: headLine, moving: c('bl') })],
  say: bi(
    'Сделайте голову внутренним обратным сгибом. Возле самого верха шеи, на десятой части её длины от кончика, вдавите кончик внутрь между слоями так, чтобы он вышел вперёд и смотрел влево.',
    'Make the head with an inside reverse fold. Near the top of the neck, a tenth of its length from the tip, push the tip in between the layers so that it comes out forwards and points left.',
  ),
  check: bi(
    'Маленькая голова смотрит вперёд под прямым углом к шее, и на ней видна светлая изнанка.',
    'The small head points forwards at a right angle to the neck, and the pale reverse side shows on it.',
  ),
};

export const pebbleDinosaur: ModelDef = {
  id: 'origami.model.pebble-dinosaur',
  title: bi('Галька: длинношеий динозавр', 'Pebble: long-necked dinosaur'),
  blurb: bi(
    'Добродушный травоядный динозавр с высокой шеей, маленькой головой и длинным хвостом, сложенный из квадрата за десять шагов.',
    'A good-natured plant-eating dinosaur with a tall neck, a small head and a long tail, folded from a square in ten steps.',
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
    'Туловище — узкий ромб, сложенный пополам вдоль диагонали: сгиб становится спиной, тупой угол внизу даёт ноги, а два острых конца — шею и хвост. Шею поднимает наружный обратный сгиб, а внутренний обратный сгиб у её кончика поворачивает голову вперёд и открывает светлую изнанку. Узнаваемость держится на высокой прямой шее над низким туловищем. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The body is a narrow diamond folded in half along the diagonal: the fold becomes the back, the blunt corner underneath gives the legs, and the two sharp ends give the neck and the tail. An outside reverse fold raises the neck, and an inside reverse fold near its tip turns the head forwards and shows the pale reverse side. The character is recognised by the tall straight neck above the low body. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['dinosaur', 'animal', 'profile', 'gallery:pebble-dinosaur'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.turn-over', 'origami.inside-reverse', 'origami.outside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.lime', kinds: ['kami', 'duo'] },
  difficulty: 2,
  minutes: 10,
  steps: [...body, neckStep, headStep],
  alternatives: [
    {
      id: 'origami.model.pebble-dinosaur.v2',
      title: bi('Галька: динозавр с открытой пастью', 'Pebble: dinosaur with an open mouth'),
      blurb: bi(
        'Та же Галька, но шея и голова размечены заранее, а у кончика морды появилась нижняя челюсть.',
        'The same Pebble, but the neck and head are creased in advance, and a lower jaw appears at the tip of the snout.',
      ),
      note: bi(
        'Версия посложнее: каждый обратный сгиб сначала намечается складкой через все слои, а на самом кончике головы делается ещё один маленький обратный сгиб.',
        'A harder version: every reverse fold is first marked with a crease through all the layers, and one more small reverse fold is made at the very tip of the head.',
      ),
      difficulty: 2,
      minutes: 15,
      steps: [
        ...body,
        {
          do: [foldUnfold({ line: neckLine, moving: c('bl'), layers: 'all', as: 'valley' })],
          say: bi(
            'Наметьте шею. Сложите левый конец вверх по линии от точки на спине чуть левее середины наискосок вниз и вправо, хорошо продавите сгиб через все слои и разверните.',
            'Mark the neck. Fold the left end up along a line from a point on the back just left of the middle running down and to the right, crease firmly through all the layers and unfold.',
          ),
          check: bi(
            'На туловище видна косая складка, и фигура снова лежит, как до этого шага.',
            'A slanted crease shows on the body, and the shape lies as it did before this step.',
          ),
        },
        neckStep,
        {
          do: [foldUnfold({ line: headLine, moving: c('bl'), layers: 'all', as: 'valley' })],
          say: bi(
            'Наметьте голову. На десятой части длины шеи от кончика сложите кончик вперёд через все слои, продавите и разверните.',
            'Mark the head. A tenth of the neck\'s length from the tip, fold the tip forwards through all the layers, crease and unfold.',
          ),
          check: bi(
            'Возле кончика шеи появилась короткая складка поперёк.',
            'A short crease runs across the neck near its tip.',
          ),
        },
        headStep,
        {
          do: [outsideReverse({ line: jawLine, moving: c('bl') })],
          say: bi(
            'Сделайте нижнюю челюсть маленьким наружным обратным сгибом. На самом кончике морды раскройте слои и выверните острый кончик вниз так, чтобы он обхватил морду снаружи.',
            'Make the lower jaw with a small outside reverse fold. At the very tip of the snout, open the layers and turn the sharp tip down so that it wraps around the outside of the snout.',
          ),
          check: bi(
            'Кончик морды загнут вниз, и пасть выглядит приоткрытой.',
            'The tip of the snout turns down, and the mouth looks slightly open.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.pebble-dinosaur.v2 */ [[0.2822, 0.9206], [0.3005, 0.9412], [0.3774, 0.9525], [0.4714, 0.8729], [0.6351, 0.5], [1.2071, 0.5], [0.6307, 0.2612], [0.3869, 0.5], [0.3786, 0.8963], [0.2997, 0.9162], [0.2986, 0.8775]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.pebble-dinosaur */ [[0.2375, 0.9319], [0.3774, 0.9525], [0.4714, 0.8729], [0.6351, 0.5], [1.2071, 0.5], [0.6307, 0.2612], [0.3869, 0.5], [0.3786, 0.8963]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const pebbleDinosaurGallery = {
  slug: 'pebble-dinosaur',
  name: bi('Галька', 'Pebble'),
  archetype: bi('добродушный длинношеий травоядный динозавр', 'a good-natured long-necked plant-eating dinosaur'),
  recognisedBy: bi(
    'Гальку узнают по высокой прямой шее над низким туловищем, маленькой голове, повёрнутой вперёд, и длинному хвосту; во второй версии у неё приоткрыта пасть.',
    'Pebble is recognised by the tall straight neck above the low body, the small head turned forwards and the long tail; in the second version the mouth is slightly open.',
  ),
  rightsCheck: bi(
    'Галька не повторяет ни одного динозавра из фильмов, мультфильмов и игр: у неё нет шипов, пластин, одежды и фирменных цветов, а имя придумано для курса.',
    'Pebble copies no dinosaur from films, cartoons or games: it has no spikes, no plates, no clothing and no signature colours, and the name was invented for the course.',
  ),
  models: ['origami.model.pebble-dinosaur', 'origami.model.pebble-dinosaur.v2'],
};
