// Module 14, lesson 6 «От базы к модели». A base is not a model yet: its
// flaps are wide and of equal thickness, the body is a flat pile. The lesson
// covers corner, edge and middle flaps, thinning, reverse folds for joints
// and shaping, then shows the course's lizard model from its base to the end.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, howto, mcq, note, options, player, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';

export const BASE_MODEL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m14-flap-kind',
    bi(
      'У модели должен быть тонкий длинный ус и толстое туловище. Где на листе выгоднее поставить кончик уса?',
      'A model needs a thin, long feeler and a thick body. Where on the sheet is the tip of the feeler best placed?',
    ),
    options(
      [bi('В углу квадрата: угловому клапану достаётся четверть круга бумаги, и он выходит самым тонким.', 'In a corner of the square: a corner flap gets a quarter of a circle of paper and comes out thinnest.'), bi('Клапан у края получает половину круга, клапан из середины листа — круг целиком, и они толще.', 'A flap at an edge gets half a circle, a flap from the middle of the sheet a whole circle, and they are thicker.')],
      [bi('В середине листа: там вокруг кончика больше всего бумаги, поэтому ус выйдет и длиннее, и тоньше остальных клапанов.', 'In the middle of the sheet: there is the most paper around the tip there, so the feeler comes out both longer and thinner than the other flaps.'), bi('Длину клапана задаёт радиус круга, а не место. Срединный клапан получает больше бумаги, но эта бумага уходит в толщину.', 'The length of a flap is set by the circle’s radius, not by its place. A middle flap gets more paper, but that paper goes into thickness.')],
      [bi('Без разницы: длина и толщина клапана зависят только от дерева.', 'It makes no difference: length and thickness depend only on the tree.'), bi('Длина зависит только от дерева и масштаба, а толщина — от того, сколько бумаги вокруг кончика попало в клапан.', 'Length depends only on the tree and the scale, but thickness depends on how much paper around the tip went into the flap.')],
    ),
    ['origami.circle-packing'],
  ),
];

export const baseToModelLesson: Lesson = {
  id: 'origami.base-to-model',
  block: 'origami',
  title: bi('От базы к модели', 'From base to model'),
  summary: bi(
    'Сложенная база — ещё не модель: клапаны широкие, слои распределены неравно, тело плоское. Угловые клапаны выходят тонкими, клапаны у края толще, а клапаны из середины листа самые толстые. Широкие клапаны истончают складками и утапливанием, суставы делают обратными складками, а объём и характер модели придают лепкой.',
    'A folded base is not yet a model: the flaps are wide, the layers are unevenly shared, the body is flat. Corner flaps come out thin, edge flaps thicker, and flaps from the middle of the sheet the thickest. Wide flaps are thinned with folds and sinks, joints are made with reverse folds, and shaping gives the model its volume and character.',
  ),
  introduces: [],
  uses: ['origami.uniaxial-base', 'origami.circle-packing', 'origami.river', 'origami.flap', 'origami.crease-pattern', 'origami.open-sink', 'origami.shaping'],
  tier: 'core',
  minutes: 30,
  sources: src([S.ods, S.gfa]),
  sections: [
    text(
      'hook',
      'Первая спроектированная база всегда немного разочаровывает. Вы сложили квадрат точно по узору, и клапанов столько же, сколько у ящерицы лап, головы и хвоста, но сама ящерица на этот ворох плоских треугольников не похожа: ноги широкие, как лопаты, хвост толще туловища, а голова не отличается от лапы. Между базой и моделью лежит работа, которую программа не делает, и этот урок о ней.',
      'The first base you design is always a little disappointing. You folded the square exactly by the pattern, and there are exactly as many flaps as the lizard has legs, but the lizard looks nothing like this pile of flat triangles: the legs are as wide as spades, the tail is thicker than the body, and the head is no different from a leg. Between a base and a model lies work that no program does, and this lesson is about it.',
      'hook',
    ),
    text(
      'thickness',
      'Начните с того, что посмотрите на упаковку ещё раз. [[origami.flap|Клапан]], кончик которого стоит в углу квадрата, получает бумагу только из четверти своего круга, остальные три четверти лежат за краем листа. Клапан у края получает половину круга, а клапан, выросший из середины листа, — весь круг. Длина у всех троих одинаковая, её задают дерево и [[origami.scale-of-base|масштаб]], а вот толщина разная: угловой клапан выходит тонким, а в срединный уходит вчетверо больше бумаги, и он заметно толще.\n\nЭто правило подсказывает, куда ставить какие части. Тонкие усы, хвосты и рога лучше растить из углов, лапы — из краёв, а голову или туловище, которым нужна толщина для лепки, — из середины листа. Хорошая расстановка учитывает это ещё на этапе кругов, даже если масштаб от этого немного падает.',
      'Start by looking at the packing once more. A [[origami.flap|flap]] whose tip stands in a corner of the square gets paper only from a quarter of its circle; the other three quarters lie beyond the edge of the sheet. A flap at an edge gets half its circle, and a flap grown from the middle of the sheet gets the whole circle. All three have the same length, which the tree and the [[origami.scale-of-base|scale]] set, but their thickness differs: the corner flap comes out thin, while four times as much paper goes into the middle one, and it is much thicker.\n\nThis rule suggests where each part goes. Thin feelers, tails and antlers are best grown from corners, legs from edges, and a head or body that needs thickness for [[origami.shaping|shaping]] from the middle of the sheet. A good arrangement takes this into account already at the stage of circles, even if the scale drops a little.',
    ),
    text(
      'thinning',
      'Клапан базы широкий у основания, потому что в него ушла бумага всего круга. Чтобы превратить его в ногу, клапан истончают: подгибают края к средней линии долинами, как при складывании воздушного змея, а если слоёв много, утапливают их внутрь открытым утапливанием, чтобы спрятать края. Каждое истончение уменьшает ширину клапана примерно вдвое и добавляет слои, поэтому самые толстые клапаны истончают первыми.\n\nСуставы — колени, локти, шею — делают обратными складками: клапан выворачивают внутрь себя, и он меняет направление, не теряя длины. Последний этап — [[origami.shaping|лепка]]: туловищу придают объём, слегка раздвигая слои, хвост изгибают, лапам дают опору. Лепка не меняет узора складок, но в ней база и становится существом с характером.',
      'A flap of the base is wide at the root because the paper of a whole circle went into it. To turn it into a leg, the flap is thinned: its edges are folded to the centre line with valleys, as when folding a kite, and if there are many layers, they are pushed inside with an [[origami.open-sink|open sink]] to hide the edges. Every thinning roughly halves the flap’s width and adds layers, so the thickest flaps are thinned first.\n\nJoints — knees, elbows, a neck — are made with reverse folds: the flap is turned inside itself and changes direction without losing length. The last stage is shaping: the body gets volume as the layers are spread a little, the tail is curved, the legs get a stance. Shaping does not change the [[origami.crease-pattern|crease pattern]], but it is where the base becomes a creature with character.',
    ),
    text('look-lizard-intro', 'Посмотрите, как это выглядит на ящерице курса. Её шесть частей разложены по клапанам базовой формы «лягушка», а шаги после базы — истончение клапанов, обратные складки передних лап, сужение хвоста и отведённые в стороны задние лапы — вы увидите в объёме, шаг за шагом.', 'See how this looks on the course’s lizard. Its six parts are laid out on the flaps of the frog base, and the steps after the base — thinning the flaps, reverse folds for the front legs, narrowing the tail and swinging the hind legs out — you will see in 3D, step by step.', 'look'),
    howto(
      'look-lizard-how',
      'Кнопка «Дальше» показывает следующий шаг складывания в объёме, «Назад» возвращает предыдущий. Модель вращается перетаскиванием и приближается колёсиком или двумя пальцами. Под сценой — текст шага и его схема в нотации.',
      'The “Next” button shows the next folding step in 3D, “Back” returns to the previous one. Drag to rotate the model, use the wheel or two fingers to zoom. Under the stage are the step’s text and its diagram in notation.',
    ),
    player('look-lizard', 'origami.model.design-lizard', 'build'),
    quiz('quiz', 'origami.q.m14-flap-kind'),
    note(
      'summary',
      'Длину клапана задают дерево и масштаб, а толщину — место кончика на листе: угловой клапан получает четверть круга бумаги, клапан у края — половину, срединный — круг целиком. Поэтому тонкие части растят из углов, а толстые из середины. После базы клапаны истончают складками и утапливанием, суставы делают обратными складками, а лепка придаёт модели объём и характер.',
      'The length of a flap is set by the tree and the scale, its thickness by where its tip lies on the sheet: a corner flap gets a quarter of a circle of paper, an edge flap half, a middle flap the whole circle. So thin parts grow from corners and thick ones from the middle. After the base, flaps are thinned with folds and sinks, joints are made with reverse folds, and shaping gives the model volume and character.',
    ),
  ],
};
