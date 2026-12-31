import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver, insideReverse, outsideReverse } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Moonglint: a white unicorn of our own.
// Recognisable by the arched neck, the head held forward and the single horn on the forehead,
// never by any cartoon or toy unicorn: no rainbow mane, no wings, no stars, no costume.

const c = P.corner;
const diag = L.diag('a');
/** A point on the bottom-left to top-right diagonal, t = 0 at the bottom left corner. */
const D = (t: number) => P.on(diag, t);
/** A point of the unfolded sheet: x from the left edge, y from the bottom edge, in sixty-fourths. */
const G = (x: number, y: number) =>
  P.on(L.through(P.frac('left', Math.round(y * 64), 64), P.frac('right', Math.round(y * 64), 64)), x);

const neckLine = O1(D(0.4), G(0.55, 0.37));
const headLine = O1(D(0.16), G(0.25, 0.14));
const hornLine = O1(D(0.075), G(0.12, 0.07));
const tailLine = O1(D(0.86), G(0.95, 0.85));

/** The narrow diamond folded in half: the body of every version. */
const body = [
  {
    do: [foldUnfold({ line: diag, moving: c('br'), layers: 'all', as: 'valley' as const })],
    say: bi(
      'Положите квадрат розовой стороной вверх. Сложите его пополам по диагонали от левого нижнего угла к правому верхнему и разверните: эта складка станет спиной единорога.',
      'Lay the square pink side up. Fold it in half along the diagonal from the bottom left corner to the top right corner and unfold: this crease becomes the unicorn\'s back.',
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
      'Сверху лежит гладкая белая сторона без клапанов.',
      'The smooth white side with no flaps is on top.',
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
    'Поднимите шею наружным обратным сгибом. Наметьте линию от точки на спине чуть левее середины наискосок вниз и вправо, раскройте левый конец и выверните его наверх так, чтобы слои обхватили туловище снаружи.',
    'Raise the neck with an outside reverse fold. Mark a line from a point on the back just left of the middle running down and to the right, open the left end and turn it up so that its layers wrap around the outside of the body.',
  ),
  check: bi(
    'Шея поднимается над передним краем туловища и немного наклонена вперёд.',
    'The neck rises above the front of the body and leans slightly forwards.',
  ),
  mistakes: [
    {
      do: [insideReverse({ line: neckLine, moving: c('bl') })],
      why: bi(
        'Сделан внутренний обратный сгиб, поэтому шея ушла вниз между слоями туловища. Разверните сгиб и выверните кончик наружу и вверх.',
        'An inside reverse fold was made, so the neck went down between the body layers. Undo the fold and turn the tip outwards and up.',
      ),
    },
  ],
};

const headStep = {
  do: [outsideReverse({ line: headLine, moving: c('bl') })],
  say: bi(
    'Сделайте голову ещё одним наружным обратным сгибом. На шестой части длины шеи от кончика раскройте слои и выверните кончик вперёд так, чтобы голова смотрела влево и немного вниз.',
    'Make the head with another outside reverse fold. A sixth of the neck\'s length from the tip, open the layers and turn the tip forwards so that the head points left and slightly down.',
  ),
  check: bi(
    'Голова вытянута вперёд, а слои головы охватывают шею снаружи.',
    'The head reaches forwards, and its layers wrap around the outside of the neck.',
  ),
};

const hornStep = {
  do: [outsideReverse({ line: hornLine, moving: c('bl') })],
  say: bi(
    'Выверните рог. У самого кончика головы раскройте слои и поднимите острый кончик наружным обратным сгибом вверх: он встанет над лбом единорога.',
    'Turn out the horn. At the very tip of the head, open the layers and raise the sharp tip upwards with an outside reverse fold: it stands up above the unicorn\'s forehead.',
  ),
  check: bi(
    'Над передним краем головы торчит вверх тонкий острый рог.',
    'A thin sharp horn sticks up above the front of the head.',
  ),
};

const tailStep = {
  do: [insideReverse({ line: tailLine, moving: c('tr') })],
  say: bi(
    'Опустите хвост внутренним обратным сгибом. Недалеко от правого кончика вдавите его внутрь между слоями так, чтобы кончик повис вниз.',
    'Lower the tail with an inside reverse fold. Not far from the right tip, push it in between the layers so that the tip hangs down.',
  ),
  check: bi(
    'Кончик хвоста опущен вниз и спрятан между слоями у основания, единорог готов.',
    'The tip of the tail hangs down and is tucked between the layers at its base, and the unicorn is finished.',
  ),
};

const crease = (line: typeof neckLine, moving: ReturnType<typeof c>, ru: string, en: string, checkRu: string, checkEn: string) => ({
  do: [foldUnfold({ line, moving, layers: 'all' as const, as: 'valley' as const })],
  say: bi(ru, en),
  check: bi(checkRu, checkEn),
});

export const moonglintUnicorn: ModelDef = {
  id: 'origami.model.moonglint-unicorn',
  title: bi('Лунный Блик: единорог', 'Moonglint: unicorn'),
  blurb: bi(
    'Белый единорог с выгнутой шеей, головой, вытянутой вперёд, и острым рогом, сложенный из квадрата за двенадцать шагов.',
    'A white unicorn with an arched neck, a head reaching forwards and a sharp horn, folded from a square in twelve steps.',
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
    'Туловище — узкий ромб, сложенный пополам вдоль диагонали. Шею, голову и рог дают три наружных обратных сгиба подряд на одном и том же конце: каждый следующий сгиб меньше предыдущего и поворачивает кончик в новую сторону. Хвост опускает внутренний обратный сгиб на другом конце. Узнаваемость держится на одном рогу над головой: без него фигура читалась бы как лошадь. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The body is a narrow diamond folded in half along the diagonal. Three outside reverse folds in a row on the same end give the neck, the head and the horn: each fold is smaller than the one before and turns the tip in a new direction. An inside reverse fold at the other end lowers the tail. The character is recognised by the single horn above the head: without it the figure would read as a horse. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['unicorn', 'horse', 'fairy-tale', 'profile', 'gallery:moonglint-unicorn'],
    occasions: ['children', 'party', 'new-year'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.turn-over', 'origami.inside-reverse', 'origami.outside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.white', back: 'paper.pink', kinds: ['kami', 'duo'] },
  difficulty: 2,
  minutes: 12,
  steps: [...body, neckStep, headStep, hornStep, tailStep],
  alternatives: [
    {
      id: 'origami.model.moonglint-unicorn.v2',
      title: bi('Лунный Блик: единорог по разметке', 'Moonglint: unicorn from marked creases'),
      blurb: bi(
        'Тот же единорог, но шея, голова и хвост сначала размечаются складками, поэтому все обратные сгибы встают точно на свои места.',
        'The same unicorn, but the neck, the head and the tail are first marked with creases, so every reverse fold lands exactly where it belongs.',
      ),
      note: bi(
        'Версия посложнее: каждый большой обратный сгиб сначала намечается складкой через все слои, и ученик учится переводить разметку в обратный сгиб.',
        'A harder version: every large reverse fold is first marked with a crease through all the layers, and the learner practises turning a marked crease into a reverse fold.',
      ),
      difficulty: 2,
      minutes: 18,
      steps: [
        ...body,
        crease(neckLine, c('bl'),
          'Наметьте шею. Сложите левый конец вверх по линии от точки на спине чуть левее середины наискосок вниз и вправо, продавите сгиб через все слои и разверните.',
          'Mark the neck. Fold the left end up along a line from a point on the back just left of the middle running down and to the right, crease through all the layers and unfold.',
          'На туловище видна косая складка, и фигура снова лежит, как до этого шага.',
          'A slanted crease shows on the body, and the shape lies as it did before this step.'),
        neckStep,
        crease(headLine, c('bl'),
          'Наметьте голову. На шестой части длины шеи от кончика сложите кончик вперёд через все слои, продавите и разверните.',
          'Mark the head. A sixth of the neck\'s length from the tip, fold the tip forwards through all the layers, crease and unfold.',
          'Возле кончика шеи появилась короткая складка поперёк.',
          'A short crease runs across the neck near its tip.'),
        headStep,
        hornStep,
        crease(tailLine, c('tr'),
          'Наметьте хвост. Недалеко от правого кончика сложите его вниз через все слои, продавите и разверните.',
          'Mark the tail. Not far from the right tip, fold it down through all the layers, crease and unfold.',
          'У правого кончика появилась короткая складка поперёк.',
          'A short crease runs across the right end near its tip.'),
        tailStep,
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.moonglint-unicorn.v2 */ [[0.349, 0.8098], [0.3949, 0.9054], [0.3898, 0.8137], [0.4687, 0.8211], [0.5629, 0.7014], [0.5755, 0.5], [1.0091, 0.5], [1.06, 0.4391], [0.9738, 0.3052], [0.993, 0.4113], [0.5523, 0.2288], [0.3586, 0.5], [0.4406, 0.7391], [0.3866, 0.7557]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.moonglint-unicorn */ [[0.349, 0.8098], [0.3949, 0.9054], [0.3898, 0.8137], [0.4687, 0.8211], [0.5629, 0.7014], [0.5755, 0.5], [1.0091, 0.5], [1.06, 0.4391], [0.9738, 0.3052], [0.993, 0.4113], [0.5523, 0.2288], [0.3586, 0.5], [0.4406, 0.7391], [0.3866, 0.7557]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const moonglintUnicornGallery = {
  slug: 'moonglint-unicorn',
  name: bi('Лунный Блик', 'Moonglint'),
  archetype: bi('белый сказочный единорог', 'a white fairy-tale unicorn'),
  recognisedBy: bi(
    'Лунного Блика узнают по выгнутой шее, голове, вытянутой вперёд, и одному острому рогу над лбом.',
    'Moonglint is recognised by the arched neck, the head reaching forwards and the single sharp horn above the forehead.',
  ),
  rightsCheck: bi(
    'Единорог не повторяет ни одного персонажа мультфильмов и игрушек: у него нет радужной гривы, крыльев, звёзд и фирменных значков, а имя придумано для курса.',
    'The unicorn copies no character from cartoons or toys: it has no rainbow mane, no wings, no stars and no signature marks, and the name was invented for the course.',
  ),
  models: ['origami.model.moonglint-unicorn', 'origami.model.moonglint-unicorn.v2'],
};
