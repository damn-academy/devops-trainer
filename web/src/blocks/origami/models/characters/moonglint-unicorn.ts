import { bi } from '../../../../core/i18n';
import type { ModelDef, Step } from '../../../../engine/fold/types';
import { crimp, insideReverse, mountain, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Moonglint: a white unicorn of our own, standing in profile.
// Recognised by the horse body on two legs, the coloured neck like a mane and the single coloured
// horn rising from the head; never by any cartoon or toy unicorn: no rainbow mane, no wings, no stars.
// The bird base is narrowed, halved and turned on its side: one narrow flap becomes the front leg,
// the other the neck, the wide end the hind leg, and a crimp at the top of the neck gives the head
// with the horn.

const N = L.now;

/** The bird base with its lower flaps narrowed on both sides, as for the heron. */
const narrowed: Step[] = [
    use('origami.base.bird'),
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ],
      say: bi("Сложите нижние края двух передних слоёв к средней линии: сначала правый край, затем левый.", "Fold the lower edges of the two front layers to the centre line, first the right edge, then the left."),
      check: bi("Нижняя половина модели спереди стала вдвое уже, а верхний ромб остался прежним.", "The lower half is now half as wide at the front, and the upper diamond has not changed."),
      mistakes: [
        {
          do: [valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), layers: 'all' })],
          why: bi("Вместе с передним слоем сложились и задние, и сзади края уже не сложить отдельно. Разверните и захватите только два передних слоя.", "The back layers have been folded together with the front one, so the back edges can no longer be folded on their own. Unfold and take only the two front layers."),
        },
      ],
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель.", "Turn the model over."),
    },
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ],
      say: bi("Сложите так же нижние края слоёв этой стороны к средней линии.", "Fold the lower edges of the layers on this side to the centre line in the same way."),
      check: bi("Нижняя половина стала узкой с обеих сторон, а модель похожа на воздушного змея с ромбом наверху.", "The lower half is narrow on both sides, and the model looks like a kite with a diamond on top."),
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель обратно.", "Turn the model back over."),
    },
];

const halve: Step = {
  do: [mountain({ line: N([0.25, -1], [0.25, 2]), moving: P.now(0.3, 0.5), layers: 'all' })],
  say: bi(
    'Сложите модель пополам вдоль вертикальной средней линии складкой горой: правую половину отогните назад за левую.',
    'Fold the model in half along the vertical centre line with a mountain fold: fold the right half back behind the left one.',
  ),
  check: bi(
    'Получился узкий треугольник: прямой сгиб справа, широкий угол слева, узкие клапаны внизу.',
    'You have a narrow triangle: the straight fold on the right, the wide corner on the left and the narrow flaps at the bottom.',
  ),
};

const lieDown: Step = {
  do: [rotate({ deg: 90 })],
  say: bi(
    'Поверните модель на четверть оборота против часовой стрелки, чтобы сгиб лёг сверху горизонтально. Сгиб станет спиной единорога, широкий конец слева — задней ногой, узкие клапаны справа — шеей и передней ногой.',
    'Turn the model a quarter turn anticlockwise so that the fold lies horizontally at the top. The fold becomes the unicorn\'s back, the wide end on the left becomes the hind leg, and the narrow flaps on the right become the neck and the front leg.',
  ),
  check: bi(
    'Спина лежит сверху ровно, оба узких клапана смотрят вправо.',
    'The back lies straight at the top, and both narrow flaps point to the right.',
  ),
};

const frontLeg: Step = {
  do: [insideReverse({ line: N([0.3, 0.5], [0.42, 0.38]), moving: P.corner('tr') })],
  say: bi(
    'Опустите передний узкий клапан вниз внутренним обратным сгибом: раскройте его слои, вдавите кончик между ними по косой линии чуть правее середины спины и снова сожмите. Клапан встанет почти вертикально и станет передней ногой.',
    'Lower the front narrow flap with an inside reverse fold: open its layers, push the tip in between them along a slanted line just right of the middle of the back and press them together again. The flap stands almost upright and becomes the front leg.',
  ),
  check: bi(
    'Передняя нога смотрит прямо вниз, а второй узкий клапан по-прежнему лежит вправо.',
    'The front leg points straight down, and the second narrow flap still lies to the right.',
  ),
};

const neck: Step = {
  do: [insideReverse({ line: N([0.33, 0.5], [0.19, 0.38]), moving: P.corner('bl') })],
  say: bi(
    'Поднимите второй узкий клапан вверх тоже внутренним обратным сгибом, по линии, которая идёт от спины над передней ногой вниз и влево. Клапан встанет почти вертикально над передней ногой: это шея, и внутри неё открылась цветная сторона, похожая на гриву.',
    'Raise the second narrow flap with an inside reverse fold too, along a line that runs from the back above the front leg down and to the left. The flap stands almost upright above the front leg: this is the neck, and the coloured side inside it shows like a mane.',
  ),
  check: bi(
    'Шея поднимается над передней ногой и немного наклонена вперёд, складка у её основания одинакова спереди и сзади.',
    'The neck rises above the front leg and leans slightly forwards, and the crease at its base is the same at the front and at the back.',
  ),
  mistakes: [
    {
      do: [valley({ line: N([0.33, 0.5], [0.19, 0.38]), moving: P.corner('bl'), layers: 'all' })],
      why: bi(
        'Клапан поднят простым сгибом вместе со всеми слоями: шея легла поверх туловища, а цветная грива осталась спрятанной внутри. Разверните сгиб, раскройте слои клапана и вдавите его внутрь, между половинками туловища.',
        'The flap was raised with a plain fold through all the layers: the neck lies on top of the body, and the coloured mane stays hidden inside. Undo the fold, open the layers of the flap and push it inwards, between the halves of the body.',
      ),
    },
  ],
};

const hindLeg: Step = {
  do: [valley({ line: N([-0.05, 0.47], [-0.15, 0.33]), moving: P.corner('br'), layers: 'all' })],
  say: bi(
    'Сложите широкий левый конец вниз и вперёд через все слои по косой линии, которая идёт от спины вниз и влево. Конец ляжет наискосок под туловище и станет задней ногой.',
    'Fold the wide left end down and forwards through all the layers along a slanted line that runs from the back down and to the left. The end lies slanting under the body and becomes the hind leg.',
  ),
  check: bi(
    'Задняя нога опирается рядом с передней на ту же линию земли, а спина стала короче.',
    'The hind leg stands on the same ground line as the front leg, and the back is shorter.',
  ),
};

const headAndHorn = (a: number, b: number): Step => ({
  do: [crimp({ moving: P.corner('bl'), lineA: N([0.2, a], [0.42, a + 0.08]), lineB: N([0.2, b], [0.42, b + 0.08]) })],
  say: bi(
    'Сложите голову ступенькой у верха шеи: две обратные складки подряд через все слои, по двум параллельным косым линиям. Между ними получится белая голова, вытянутая вперёд и вниз, а кончик шеи над ней снова поднимется вверх цветным рогом.',
    'Crimp the head near the top of the neck: two reverse folds in a row through all the layers, along two parallel slanted lines. Between them you get a white head reaching forwards and down, and the tip of the neck above it rises up again as a coloured horn.',
  ),
  check: bi(
    'Белая голова смотрит вперёд и вниз, а над её концом торчит острый цветной рог.',
    'The white head points forwards and down, and a sharp coloured horn sticks up above its end.',
  ),
});

const kneeStep: Step = {
  do: [insideReverse({ line: N([0.25, 0.31], [0.45, 0.23]), moving: P.corner('tr') })],
  say: bi(
    'Согните переднюю ногу в колене внутренним обратным сгибом: на середине ноги вдавите её нижнюю часть между слоями так, чтобы копыто поднялось вперёд. Единорог встанет на дыбы.',
    'Bend the front leg at the knee with an inside reverse fold: halfway down the leg, push its lower part in between the layers so that the hoof rises forwards. The unicorn rears up.',
  ),
  check: bi(
    'Передняя нога согнута в колене, копыто поднято вперёд над землёй.',
    'The front leg is bent at the knee, and the hoof is raised forwards above the ground.',
  ),
};

export const moonglintUnicorn: ModelDef = {
  id: 'origami.model.moonglint-unicorn',
  title: bi('Лунный Блик: единорог', 'Moonglint: unicorn'),
  blurb: bi(
    'Белый единорог в профиль: стоит на двух ногах, у него цветная шея, похожая на гриву, белая голова и острый цветной рог. Складывается из базовой формы «птица».',
    'A white unicorn in profile: it stands on two legs and has a coloured neck like a mane, a white head and a sharp coloured horn. It folds from the bird base.',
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
    'Модель переделана во втором проходе: прежний единорог из узкого ромба читался как сидящая собака или лама, потому что у него не было ног. Теперь базовую форму «птица» сужают, как для цапли, складывают пополам и кладут на бок: один узкий клапан опускается передней ногой, второй поднимается шеей, а широкий конец складывается задней ногой. Шея после внутреннего обратного сгиба показывает цветную сторону бумаги, поэтому выглядит гривой. Ступенька у верха шеи даёт белую голову, а кончик над ней снова становится цветным и торчит рогом. Положение каждой складки подобрано на движке курса и проверено тестом складываемости. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The model was redesigned in the second pass: the earlier unicorn from a narrow diamond read as a sitting dog or a llama, because it had no legs. Now the bird base is narrowed as for the heron, folded in half and laid on its side: one narrow flap goes down as the front leg, the other rises as the neck, and the wide end folds into the hind leg. After its inside reverse fold the neck shows the coloured side of the paper, so it looks like a mane. A crimp at the top of the neck gives the white head, and the tip above it turns coloured again and sticks up as the horn. Every fold was placed on the course engine and checked by the fold test. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['unicorn', 'horse', 'fairy-tale', 'profile', 'gallery:moonglint-unicorn'],
    occasions: ['children', 'party', 'new-year'],
    sheets: 1,
    bases: ['origami.base.bird'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse', 'origami.crimp', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.white', back: 'paper.violet', kinds: ['kami'] },
  difficulty: 3,
  minutes: 20,
  steps: [...narrowed, halve, lieDown, frontLeg, neck, hindLeg, headAndHorn(0.58, 0.68)],
  alternatives: [
    {
      id: 'origami.model.moonglint-unicorn.v2',
      title: bi('Лунный Блик: единорог на дыбах', 'Moonglint: rearing unicorn'),
      blurb: bi(
        'Тот же единорог, но передняя нога согнута в колене, и он встаёт на дыбы.',
        'The same unicorn, but the front leg is bent at the knee, and it rears up.',
      ),
      note: bi(
        'Версия на один шаг длиннее: в конце переднюю ногу сгибают в колене ещё одним внутренним обратным сгибом.',
        'A version one step longer: at the end the front leg is bent at the knee with one more inside reverse fold.',
      ),
      difficulty: 3,
      minutes: 22,
      steps: [...narrowed, halve, lieDown, frontLeg, neck, hindLeg, headAndHorn(0.58, 0.68), kneeStep],
      final: { view: { yaw: 0, pitch: 10 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.moonglint-unicorn.v2 */ [[-0.0545, 0.4636], [-0.1145, 0.3797], [0.0306, 0.2152], [-0.0111, 0.3368], [0.0072, 0.3293], [0.3364, 0.3947], [0.3364, 0.2755], [0.3655, 0.2638], [0.4455, 0.3901], [0.3762, 0.3172], [0.3938, 0.4062], [0.3364, 0.4636], [0.2876, 0.4636], [0.3043, 0.5718], [0.3616, 0.5388], [0.3925, 0.55], [0.4123, 0.6776], [0.3722, 0.5678], [0.3119, 0.6207], [0.2553, 0.6001], [0.2055, 0.4636]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.moonglint-unicorn */ [[-0.0545, 0.4636], [-0.1145, 0.3797], [0.0306, 0.2152], [-0.0111, 0.3368], [0.0072, 0.3293], [0.3364, 0.3947], [0.3364, 0.1172], [0.3938, 0.4062], [0.3364, 0.4636], [0.2876, 0.4636], [0.3043, 0.5718], [0.3616, 0.5388], [0.3925, 0.55], [0.4123, 0.6776], [0.3722, 0.5678], [0.3119, 0.6207], [0.2553, 0.6001], [0.2055, 0.4636]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const moonglintUnicornGallery = {
  slug: 'moonglint-unicorn',
  name: bi('Лунный Блик', 'Moonglint'),
  archetype: bi('белый сказочный единорог', 'a white fairy-tale unicorn'),
  recognisedBy: bi(
    'Лунного Блика узнают по лошадиному туловищу на ногах, цветной шее, похожей на гриву, и одному острому цветному рогу над головой.',
    'Moonglint is recognised by the horse body on its legs, the coloured neck like a mane and the single sharp coloured horn above the head.',
  ),
  rightsCheck: bi(
    'Единорог не повторяет ни одного персонажа мультфильмов и игрушек: у него нет радужной гривы, крыльев, звёзд и фирменных значков, а имя придумано для курса.',
    'The unicorn copies no character from cartoons or toys: it has no rainbow mane, no wings, no stars and no signature marks, and the name was invented for the course.',
  ),
  models: ['origami.model.moonglint-unicorn', 'origami.model.moonglint-unicorn.v2'],
};
