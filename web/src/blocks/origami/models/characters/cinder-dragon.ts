import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver, insideReverse, outsideReverse } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Cinder: a small red dragon of our own.
// Recognisable by the snake-like neck with a hooked open jaw, the tail raised high
// and a folded wing on the back, never by any film or game dragon: no armour plates,
// no rider, no signature horns or colours of a known character.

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
const tailLine = O1(D(0.82), G(0.88, 0.71));
const wingLine = O1(G(0.5, 0.45), G(0.9, 0.62));

/** The narrow diamond folded in half: the body of every version. */
const body = [
  {
    do: [foldUnfold({ line: diag, moving: c('br'), layers: 'all', as: 'valley' as const })],
    say: bi(
      'Положите квадрат золотистой стороной вверх. Сложите его пополам по диагонали от левого нижнего угла к правому верхнему и разверните: эта складка станет спиной дракона.',
      'Lay the square gold side up. Fold it in half along the diagonal from the bottom left corner to the top right corner and unfold: this crease becomes the dragon\'s back.',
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
      'Сверху лежит гладкая красная сторона без клапанов.',
      'The smooth red side with no flaps is on top.',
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
    'Шея поднимается почти вертикально над передним краем туловища.',
    'The neck rises almost upright above the front of the body.',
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
  do: [insideReverse({ line: headLine, moving: c('bl') })],
  say: bi(
    'Сделайте голову внутренним обратным сгибом. На десятой части длины шеи от кончика вдавите кончик внутрь между слоями так, чтобы он вышел вперёд и смотрел влево.',
    'Make the head with an inside reverse fold. A tenth of the neck\'s length from the tip, push the tip in between the layers so that it comes out forwards and points left.',
  ),
  check: bi(
    'Голова смотрит вперёд, и на ней видна золотистая изнанка.',
    'The head points forwards, and the gold reverse side shows on it.',
  ),
};

const jawStep = {
  do: [outsideReverse({ line: jawLine, moving: c('bl') })],
  say: bi(
    'Сделайте пасть маленьким наружным обратным сгибом. На самом кончике морды раскройте слои и выверните острый кончик вниз так, чтобы он обхватил морду снаружи и стал крючком нижней челюсти.',
    'Make the mouth with a small outside reverse fold. At the very tip of the snout, open the layers and turn the sharp tip down so that it wraps around the outside of the snout and becomes the hooked lower jaw.',
  ),
  check: bi(
    'Кончик морды загнут вниз крючком, и пасть выглядит раскрытой.',
    'The tip of the snout hooks down, and the mouth looks open.',
  ),
};

const tailStep = {
  do: [outsideReverse({ line: tailLine, moving: c('tr') })],
  say: bi(
    'Поднимите хвост наружным обратным сгибом. На пятой части длины фигуры от правого кончика раскройте слои и выверните хвост вверх и немного назад.',
    'Raise the tail with an outside reverse fold. A fifth of the figure\'s length from the right tip, open the layers and turn the tail up and slightly back.',
  ),
  check: bi(
    'Хвост поднят высоко над спиной и смотрит вверх наискосок.',
    'The tail is raised high above the back and points up at a slant.',
  ),
};

const wingStep = {
  do: [valley({ line: wingLine, moving: G(0.69, 0.31), layers: { top: 1 } })],
  say: bi(
    'Поднимите крыло. Сложите только верхний слой туловища вверх по линии, которая идёт чуть ниже спины от основания шеи к основанию хвоста и немного расходится со спиной к хвосту. Нижний угол этого слоя выйдет над спиной.',
    'Raise the wing. Fold only the top layer of the body upwards along a line that runs just below the back from the base of the neck to the base of the tail and moves slightly away from the back towards the tail. The bottom corner of this layer comes up above the back.',
  ),
  check: bi(
    'Над спиной между шеей и хвостом поднимается треугольное сложенное крыло, а нижний край туловища на этой стороне стал прямым.',
    'A triangular folded wing rises above the back between the neck and the tail, and the lower edge of the body on this side has become straight.',
  ),
};

const crease = (line: typeof neckLine, moving: ReturnType<typeof c>, ru: string, en: string, checkRu: string, checkEn: string) => ({
  do: [foldUnfold({ line, moving, layers: 'all' as const, as: 'valley' as const })],
  say: bi(ru, en),
  check: bi(checkRu, checkEn),
});

export const cinderDragon: ModelDef = {
  id: 'origami.model.cinder-dragon',
  title: bi('Уголёк: маленький дракон', 'Cinder: little dragon'),
  blurb: bi(
    'Красный дракончик с высокой шеей, раскрытой пастью и высоко поднятым хвостом, сложенный из квадрата за двенадцать шагов.',
    'A little red dragon with a tall neck, an open mouth and a tail raised high, folded from a square in twelve steps.',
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
    'Туловище — узкий ромб, сложенный пополам вдоль диагонали. Шею поднимает наружный обратный сгиб, голову поворачивает вперёд внутренний, а третий, совсем маленький наружный сгиб на кончике морды загибает нижнюю челюсть крючком. Хвост поднят наружным обратным сгибом, поэтому силуэт выходит хищным, а не птичьим. Во второй версии верхний слой туловища поднят над спиной и становится сложенным крылом. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The body is a narrow diamond folded in half along the diagonal. An outside reverse fold raises the neck, an inside one turns the head forwards, and a third, very small outside fold at the tip of the snout hooks the lower jaw down. An outside reverse fold raises the tail, so the silhouette looks fierce rather than bird-like. In the second version the top layer of the body is raised above the back and becomes a folded wing. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['dragon', 'fantasy', 'profile', 'gallery:cinder-dragon'],
    occasions: ['children', 'party', 'new-year'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.turn-over', 'origami.inside-reverse', 'origami.outside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'duo'] },
  difficulty: 2,
  minutes: 12,
  steps: [...body, neckStep, headStep, jawStep, tailStep],
  alternatives: [
    {
      id: 'origami.model.cinder-dragon.v2',
      title: bi('Уголёк: дракон со сложенным крылом', 'Cinder: dragon with a folded wing'),
      blurb: bi(
        'Тот же дракончик, но шея и голова размечены заранее, а над спиной поднимается сложенное крыло.',
        'The same little dragon, but the neck and head are creased in advance, and a folded wing rises above the back.',
      ),
      note: bi(
        'Версия посложнее: обратные сгибы шеи и головы сначала намечаются складками через все слои, а в конце один верхний слой туловища поднимается над спиной и становится крылом.',
        'A harder version: the reverse folds of the neck and head are first marked with creases through all the layers, and at the end one top layer of the body is raised above the back to become a wing.',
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
          'Наметьте голову. На десятой части длины шеи от кончика сложите кончик вперёд через все слои, продавите и разверните.',
          'Mark the head. A tenth of the neck\'s length from the tip, fold the tip forwards through all the layers, crease and unfold.',
          'Возле кончика шеи появилась короткая складка поперёк.',
          'A short crease runs across the neck near its tip.'),
        headStep,
        jawStep,
        tailStep,
        wingStep,
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.cinder-dragon.v2 */ [[0.2822, 0.9206], [0.3005, 0.9412], [0.3774, 0.9525], [0.4714, 0.8729], [0.6072, 0.5636], [0.6929, 0.6011], [0.8004, 0.5], [0.8415, 0.5], [0.7543, 0.6597], [0.9525, 0.5], [0.909, 0.3765], [0.6307, 0.2612], [0.3869, 0.5], [0.3786, 0.8963], [0.2997, 0.9162], [0.2986, 0.8775]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.cinder-dragon */ [[0.2822, 0.9206], [0.3005, 0.9412], [0.3774, 0.9525], [0.4714, 0.8729], [0.6351, 0.5], [0.8415, 0.5], [0.7543, 0.6597], [0.9525, 0.5], [0.909, 0.3765], [0.6307, 0.2612], [0.3869, 0.5], [0.3786, 0.8963], [0.2997, 0.9162], [0.2986, 0.8775]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const cinderDragonGallery = {
  slug: 'cinder-dragon',
  name: bi('Уголёк', 'Cinder'),
  archetype: bi('маленький красный дракон', 'a little red dragon'),
  recognisedBy: bi(
    'Уголька узнают по высокой шее с раскрытой пастью-крючком и высоко поднятому хвосту; во второй версии над спиной поднимается сложенное крыло.',
    'Cinder is recognised by the tall neck with a hooked open mouth and the tail raised high; in the second version a folded wing rises above the back.',
  ),
  rightsCheck: bi(
    'Уголёк не повторяет ни одного дракона из фильмов, книг и игр: у него нет брони, всадника, фирменных рогов и раскраски известного героя, а имя придумано для курса.',
    'Cinder copies no dragon from films, books or games: it has no armour, no rider, no signature horns and no colouring of a known character, and the name was invented for the course.',
  ),
  models: ['origami.model.cinder-dragon', 'origami.model.cinder-dragon.v2'],
};
