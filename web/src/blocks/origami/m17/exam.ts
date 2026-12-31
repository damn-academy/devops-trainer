// The exam of module 17 «Оригами в инженерии». The critical task asks to pick
// a pattern for an engineering problem (two variants). Quiz tasks check the
// stent alloy, the self-folding gap, DNA origami and the airbag simulation on
// situations the lessons did not show; the beyond task asks how the paper's
// stiffness changes a Kresling tower's barrier, which the lessons did not
// discuss.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { mcq, options } from './kit';

const PICK_A: QuizItem = mcq(
  'origami.exam.m17.q-pick-array',
  bi(
    'Для спутника нужна квадратная солнечная батарея 12 на 12\u00a0м. Под обтекателем есть место для блока 3 на 3\u00a0м, а на раскрытие отведён один привод. Какой способ складывания выбрать?',
    'A satellite needs a square solar array 12 by 12\u00a0m. There is room for a 3 by 3\u00a0m block under the fairing, and one drive is allowed for opening it. Which way of folding should be chosen?',
  ),
  options(
    [bi('Узор Миуры.', 'The Miura pattern.'), bi('Миура сжимает панель в обе стороны, так что блок помещается в обтекатель, и раскрывается одним движением, когда разводят два противоположных угла. Одного привода для этого достаточно.', 'Miura compresses the panel both ways, so the block fits the fairing, and it opens with one motion when two opposite corners are pulled apart. One drive is enough for that.')],
    [bi('Гармошка в одну сторону.', 'An accordion in one direction.'), bi('Гармошка сжимает панель только в одну сторону, и блок останется длиной 12\u00a0м, а под обтекателем есть только 3\u00a0м.', 'An accordion compresses the panel in one direction only, and the block stays 12\u00a0m long, while there are only 3\u00a0m under the fairing.')],
    [bi('Складывание картой.', 'Folding like a map.'), bi('Карта поместится, но раскрывается в два этапа в строгом порядке, и одного привода для этого не хватит.', 'A map will fit, but it opens in two stages in a strict order, and one drive is not enough for that.')],
  ),
  ['origami.deployable-structure', 'origami.miura-ori'],
);

const PICK_B: QuizItem = mcq(
  'origami.exam.m17.q-pick-arm',
  bi(
    'Для мягкой руки робота нужно звено, которое по команде становится то гибким суставом, то жёстким, и держит выбранное состояние без постоянного питания. Какой узор выбрать?',
    'A soft robotic arm needs a link that on command becomes either a flexible joint or a stiff one and holds the chosen state with no continuous power. Which pattern should be chosen?',
  ),
  options(
    [bi('Ячейку Креслинга.', 'A Kresling cell.'), bi('Ячейка Креслинга бистабильна, и в каждом из двух устойчивых состояний её жёсткость своя. Переключить её можно толчком, а держать состояние она будет сама.', 'A Kresling cell is bistable, and its stiffness differs in each of its two stable states. A push switches it, and it holds the state by itself.')],
    [bi('Лист Миуры.', 'A Miura sheet.'), bi('Лист Миуры складывается жёстко и плавно, у него нет двух защёлкивающихся состояний, которые держались бы без питания.', 'A Miura sheet folds rigidly and smoothly; it has no two snapping states that would hold without power.')],
    [bi('Стент из фольги с памятью формы.', 'A stent of shape-memory foil.'), bi('Сплав с памятью формы раскрывается один раз, при нагреве, и сам обратно не складывается, поэтому многократного переключения не получится.', 'A shape-memory alloy opens once, when heated, and does not fold back by itself, so repeated switching will not work.')],
  ),
  ['origami.kresling', 'origami.metamaterial'],
);

const STENT_A: QuizItem = mcq(
  'origami.exam.m17.q-stent-cold',
  bi(
    'Стент из фольги с памятью формы хранили на складе при 28\u00a0°C, и он раскрылся ещё в упаковке. Что это говорит о сплаве?',
    'A shape-memory foil stent was stored in a warehouse at 28\u00a0°C, and it opened in its package. What does this say about the alloy?',
  ),
  options(
    [bi('Температура превращения сплава не выше 28\u00a0°C, и для этого склада она слишком низкая.', 'The alloy’s transformation temperature is no higher than 28\u00a0°C, too low for this warehouse.'), bi('Стент раскрывается, когда сплав доходит до температуры превращения. Раз он раскрылся при 28\u00a0°C, превращение наступает при этой температуре или ниже, и стент нужно хранить холоднее или взять сплав с более высокой температурой превращения, но ниже температуры тела.', 'A stent opens when the alloy reaches its transformation temperature. Since it opened at 28\u00a0°C, the transformation happens at that temperature or below, so the stent must be stored cooler or the alloy must transform higher, though still below body temperature.')],
    [bi('Сплав превращается выше температуры тела.', 'The alloy transforms above body temperature.'), bi('Тогда стент не раскрылся бы даже в сосуде, а тем более на складе при 28\u00a0°C.', 'Then the stent would not open even in the vessel, let alone in a warehouse at 28\u00a0°C.')],
    [bi('Складки стента нарушают теорему Маэкавы.', 'The stent’s creases break Maekawa’s theorem.'), bi('Нарушенная вершина мешала бы стенту сложиться, а не раскрыться от тепла. Раскрытие от тепла задаёт сплав.', 'A broken vertex would keep the stent from folding, not make it open with heat. Opening with heat is the alloy’s doing.')],
  ),
  ['origami.stent'],
);

const STENT_B: QuizItem = mcq(
  'origami.exam.m17.q-stent-fever',
  bi(
    'Стент со сплавом, который превращается при 39\u00a0°C, установили пациенту с температурой тела 36,6\u00a0°C. Что произойдёт?',
    'A stent whose alloy transforms at 39\u00a0°C was placed in a patient with a body temperature of 36.6\u00a0°C. What will happen?',
  ),
  options(
    [bi('Стент останется сложенным, и его придётся раскрывать нагревом или механически.', 'The stent will stay folded, and it will have to be opened by heating or mechanically.'), bi('Тело не нагреет сплав до 39\u00a0°C, высокотемпературная фаза не наступит. Курибаяси и соавторы пишут, что такой стент можно раскрыть и механически.', 'The body will not warm the alloy to 39\u00a0°C, so the high-temperature phase will not appear. Kuribayashi and colleagues write that such a stent can also be opened mechanically.')],
    [bi('Стент раскроется, но медленнее.', 'The stent will open, only more slowly.'), bi('Раскрытие начинается при температуре превращения; ниже неё сплав не переходит в высокотемпературную фазу, сколько бы времени ни прошло.', 'Opening starts at the transformation temperature; below it the alloy does not enter the high-temperature phase, however long one waits.')],
    [bi('Стент раскроется ещё в катетере.', 'The stent will open while still in the catheter.'), bi('Так бывает со сплавом, который превращается ниже комнатной температуры, а здесь наоборот.', 'That happens with an alloy that transforms below room temperature; here it is the opposite.')],
  ),
  ['origami.stent'],
);

const GAP_A: QuizItem = mcq(
  'origami.exam.m17.q-gap-60',
  bi(
    'Шарнир самоскладывающегося листа должен согнуться на 60°. Какой ширины зазор сделать в бумаге толщиной t?',
    'A hinge of a self-folding sheet has to bend by 60°. How wide a gap should be cut in paper of thickness t?',
  ),
  options(
    [bi('Около 1,15t.', 'About 1.15t.'), bi('По формуле θ = 2·arctg(w / 2t): arctg(w / 2t) = 30°, w / 2t = tg 30° ≈ 0,577, w ≈ 1,15t.', 'By θ = 2·arctan(w / 2t): arctan(w / 2t) = 30°, w / 2t = tan 30° ≈ 0.577, w ≈ 1.15t.')],
    [bi('2t.', '2t.'), bi('Зазор 2t даёт угол 90°.', 'A gap of 2t gives an angle of 90°.')],
    [bi('0,5t.', '0.5t.'), bi('Зазор 0,5t даёт 2·arctg(0,25), около 28°.', 'A gap of 0.5t gives 2·arctan(0.25), about 28°.')],
  ),
  ['origami.self-folding'],
);

const GAP_B: QuizItem = mcq(
  'origami.exam.m17.q-gap-150',
  bi(
    'Конструктор хочет, чтобы шарнир самоскладывающегося листа Фелтона согнулся на 150°, и делает зазор шириной 7,5t. Что получится?',
    'A designer wants a hinge of Felton’s self-folding sheet to bend by 150° and cuts a gap 7.5t wide. What will happen?',
  ),
  options(
    [bi('Шарнир согнётся меньше, примерно до 120°: по данным авторов, больше этот способ не даёт.', 'The hinge will bend less, to about 120°: according to the authors, the method gives no more.'), bi('Формула θ = 2·arctg(w / 2t) при w = 7,5t даёт около 150°, но Фелтон и соавторы указывают, что этим способом получается угол не больше примерно 120°, поэтому на 150° рассчитывать нельзя.', 'The formula θ = 2·arctan(w / 2t) with w = 7.5t gives about 150°, but Felton and colleagues state that the method gives angles of up to about 120°, so 150° cannot be counted on.')],
    [bi('Ровно 150°, как по формуле.', 'Exactly 150°, as the formula says.'), bi('Формула описывает упор краёв бумаги, но предел самого способа, по данным авторов, около 120°.', 'The formula describes the paper edges meeting, but the method itself is limited to about 120°, according to the authors.')],
    [bi('Шарнир не согнётся совсем.', 'The hinge will not bend at all.'), bi('Широкий зазор не мешает полистиролу сжиматься, поэтому шарнир согнётся, только не на весь угол.', 'A wide gap does not stop the polystyrene from shrinking, so the hinge will bend, only not through the whole angle.')],
  ),
  ['origami.self-folding'],
);

const DNA_A: QuizItem = mcq(
  'origami.exam.m17.q-dna-cool',
  bi(
    'Лаборант по ошибке нагрел смесь для ДНК-оригами только до 60\u00a0°C, а не до 95\u00a0°C, и затем остудил. Фигур получилось мало, много спутанных клубков. Почему?',
    'A technician heated a DNA origami mix only to 60\u00a0°C instead of 95\u00a0°C and then cooled it. Few shapes came out, and many tangled coils. Why?',
  ),
  options(
    [bi('Нить не распалась на одиночную и не распутала прежние ошибочные связи, и скрепкам было трудно найти свои места.', 'The strand did not fully separate or undo earlier wrong pairings, so the staples had trouble finding their places.'), bi('Нагрев до 95\u00a0°C разрывает все связи, и при медленном охлаждении каждая скрепка садится на своё место. Без полного нагрева часть нити остаётся спутанной, и фигура не собирается.', 'Heating to 95\u00a0°C breaks every pairing, and during slow cooling each staple binds to its own place. Without full heating, part of the strand stays tangled, and the shape does not assemble.')],
    [bi('При 60\u00a0°C скрепки разрушаются.', 'At 60\u00a0°C the staples are destroyed.'), bi('Скрепки выдерживают и 95\u00a0°C; при нагреве разрываются только связи между нитями.', 'The staples survive even 95\u00a0°C; heating only breaks the pairings between strands.')],
    [bi('Длинная нить при 60\u00a0°C укорачивается.', 'The long strand shortens at 60\u00a0°C.'), bi('Длина нити от нагрева не меняется; меняется только то, с чем она связана.', 'Heating does not change the strand’s length; it changes only what the strand is paired with.')],
  ),
  ['origami.dna-origami'],
);

const AIRBAG: QuizItem = mcq(
  'origami.exam.m17.q-airbag-flat',
  bi(
    'Новая подушка безопасности сшита из двух круглых панелей, а старая была объёмной, с боковыми вставками. Какой шаг подготовки расчёта для новой подушки упрощается?',
    'A new airbag is sewn from two round panels, while the old one was a 3D bag with side inserts. Which step of preparing the computation becomes simpler for the new bag?',
  ),
  options(
    [bi('Уплощение, потому что плоской подушке не нужны складки, чтобы лечь плоско.', 'Flattening, because a flat bag needs no creases to lie flat.'), bi('Подушка из двух плоских панелей уже лежит плоско, и алгоритм поиска складок уплощения ей не нужен. Складывать в пакет и рассчитывать раскрытие всё равно придётся.', 'A bag of two flat panels already lies flat and needs no algorithm to find flattening creases. Folding it into a packet and computing the opening are still needed.')],
    [bi('Расчёт раскрытия подушки, который для плоской подушки теперь можно пропустить целиком.', 'The opening computation, which a flat bag can now skip altogether.'), bi('Ради расчёта раскрытия всё и делается, пропустить его нельзя.', 'The opening computation is the point of it all and cannot be skipped.')],
    [bi('Ничего не упрощается.', 'Nothing becomes simpler.'), bi('Упрощается первый шаг: искать складки, при которых объёмный многогранник ложится плоско, больше не нужно.', 'The first step does: there is no longer any need to find creases that bring a 3D polyhedron flat.')],
  ),
  ['origami.deployable-structure', 'origami.molecule'],
);

const BEYOND: QuizItem = mcq(
  'origami.exam.m17.q-kresling-stiff',
  bi(
    'Башенку Креслинга той же формы сложили из более толстой и жёсткой бумаги. Что изменится в её поведении?',
    'A Kresling tower of the same shape is folded from thicker, stiffer paper. What changes in its behaviour?',
  ),
  options(
    [bi('Барьер станет выше, и перещёлкнуть башенку будет труднее, а высоты двух устойчивых состояний останутся прежними.', 'The barrier gets higher, so the tower is harder to snap, while the heights of the two stable states stay the same.'), bi('Устойчивые состояния задаёт геометрия: в них грани плоские, и от материала это не зависит. Энергия же на полпути запасается в деформированных гранях, и для более жёсткого материала её нужно больше.', 'The geometry sets the stable states: in them the facets are flat, which does not depend on the material. The energy halfway is stored in the deformed facets, and a stiffer material needs more of it.')],
    [bi('Башенка перестанет быть бистабильной.', 'The tower stops being bistable.'), bi('Бистабильность следует из геометрии узора, а жёсткость меняет лишь высоту барьера. Только абсолютно жёсткие грани не дали бы башенке сложиться вовсе.', 'Bistability follows from the pattern’s geometry, and stiffness changes only the barrier height. Only perfectly rigid facets would keep the tower from folding at all.')],
    [bi('Сложенная башенка станет выше.', 'The folded tower gets taller.'), bi('Высоту сложенного состояния задают длины складок, и при той же форме она та же. Толщина бумаги чуть добавит к ней, но не изменит состояния.', 'The height of the folded state is set by the crease lengths, and for the same shape it is the same. The paper thickness adds a little but does not change the state.')],
  ),
  ['origami.kresling', 'origami.metamaterial'],
);

const TASKS: ExamTask[] = [
  { id: 'q-pick-array', weight: 25, critical: true, pool: 'pick', kind: 'quiz', item: PICK_A },
  { id: 'q-pick-arm', weight: 25, critical: true, pool: 'pick', kind: 'quiz', item: PICK_B },
  { id: 'q-stent-cold', weight: 15, pool: 'stent', kind: 'quiz', item: STENT_A },
  { id: 'q-stent-fever', weight: 15, pool: 'stent', kind: 'quiz', item: STENT_B },
  { id: 'q-gap-60', weight: 15, pool: 'gap', kind: 'quiz', item: GAP_A },
  { id: 'q-gap-150', weight: 15, pool: 'gap', kind: 'quiz', item: GAP_B },
  { id: 'q-dna-cool', weight: 15, kind: 'quiz', item: DNA_A },
  { id: 'q-airbag-flat', weight: 15, kind: 'quiz', item: AIRBAG },
  { id: 'q-kresling-stiff', weight: 15, beyond: true, kind: 'quiz', item: BEYOND },
];

export const M17_EXAM: Exam = {
  id: 'origami.exam.m17',
  block: 'origami',
  title: bi('Экзамен модуля 17: оригами в инженерии', 'Module 17 exam: origami in engineering'),
  intro: bi(
    'Шесть вопросов о задачах, которых не было в уроках. Экзамен засчитан, если набрано 70 баллов из 100 и выполнено обязательное задание с выбором узора. Подсказок нет; пересдача открывается через сутки с другим вариантом.',
    'Six questions on problems the lessons did not show. The exam passes with 70 points of 100 and the required pattern-choice task done. There are no hints; a retake opens after a day with another variant.',
  ),
  story: bi(
    'Инженерное бюро получает заказы из космической отрасли, медицины, лаборатории и автомобильной компании. Нужно выбрать узор для изделия, проверить сплав для стента и шарнир самоскладывающегося листа и ответить заказчикам на вопросы о ДНК-оригами, подушке безопасности и башенке Креслинга.',
    'An engineering bureau gets orders from the space industry, medicine, a laboratory and a car company. You need to choose a pattern for a product, check an alloy for a stent and a hinge of a self-folding sheet, and answer customers’ questions about DNA origami, an airbag and a Kresling tower.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: [],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      pool: 'explain',
      prompt: bi('Заказчик спрашивает, почему солнечную батарею складывают по Миуре, если картой она укладывается плотнее. Объясните ему.', 'A customer asks why a solar array is folded by Miura if it packs more compactly as a map. Explain it to him.'),
      keyPoints: [
        bi('лист Миуры раскрывается одним движением, когда разводят два противоположных угла', 'a Miura sheet opens with one motion when two opposite corners are pulled apart'),
        bi('каждое движение в космосе требует привода и может отказать, поэтому меньше движений надёжнее', 'every motion in space needs a drive and can fail, so fewer motions are more reliable'),
        bi('карту раскрывают в два этапа в строгом порядке', 'a map opens in two stages in a strict order'),
      ],
    },
    {
      id: 'e2',
      pool: 'explain',
      prompt: bi('Коллега спрашивает, что складывает фигуру в ДНК-оригами, если никакого инструмента нет. Объясните ему.', 'A colleague asks what folds the shape in DNA origami if there is no tool. Explain it to him.'),
      keyPoints: [
        bi('скрепки комплементарны двум участкам длинной нити в соседних рядах и стягивают их', 'the staples match two pieces of the long strand in neighbouring rows and pull them together'),
        bi('смесь нагревают и медленно остужают, и скрепки находят свои места сами', 'the mix is heated and slowly cooled, and the staples find their places by themselves'),
        bi('форму задаёт выбор скрепок, а без скрепок в фигуре остаётся дыра', 'the choice of staples sets the shape, and without staples the shape has a hole'),
      ],
    },
  ],
};
