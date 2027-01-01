// Exam of part 6 «Оригами в мире» (modules 17–18): engineering and history.
// The critical task matches engineering applications with the folding
// mechanism each relies on; then a chain of events in which each rests on the
// one before, the packing step of an airbag simulation, the size of a wound
// film bundle, reading a diagram step by its symbols alone, and a task beyond
// the course in the FOLD specification. Two «explain» questions close the exam.
//
// Sources: Miura fold, https://en.wikipedia.org/wiki/Miura_fold («The 1996
// Space Flyer Unit deployed the 2D Array from a Miura folded configuration»);
// Kuribayashi et al., Materials Science and Engineering A 419 (2006) 131–137;
// Rothemund, Nature 440 (2006) 297–302; Felton et al., Science 345 (2014)
// 644–646; Bern & Hayes, SODA 1996; Hiden Senbazuru Orikata, 1797,
// https://www.metmuseum.org/art/collection/search/78714; Akira Yoshizawa,
// https://en.wikipedia.org/wiki/Akira_Yoshizawa («In 1954, his first
// monograph, Atarashii Origami Geijutsu (New Origami Art) was published»);
// Randlett, «The Art of Origami», 1961; Cabinet magazine interview with Lang,
// https://cabinetmagazine.org/issues/17/wertheim.php (EASi airbag simulation,
// «They built a five-meter prototype»); NASA Spinoff,
// https://spinoff.nasa.gov/Folding_NASA_Experience_into_an_Origamist%E2%80%99s_Toolkit
// («fold a 100-meter-wide thin-film lens into a rocket fairing»); FOLD format
// 1.2, https://github.com/edemaine/fold/blob/main/doc/spec.md (faceOrders).

import { bi } from '../../../core/i18n';
import type { ExamExplain, MatchItem, OrderItem } from '../../../core/types';
import { dia, no, pickTask, yes } from '../pick-kit';
import { mcq } from './shared';
import type { OrigamiExamDef } from './types';

export const engineering: MatchItem = {
  id: 'origami.exam.part6.engineering',
  kind: 'match',
  prompt: bi('Соедините каждое инженерное применение оригами с тем, как в нём работает складывание.', 'Match each engineering use of origami with how folding works in it.'),
  concepts: ['origami.deployable-structure', 'origami.stent', 'origami.dna-origami', 'origami.self-folding', 'origami.miura-ori'],
  pairs: [
    { id: 'array', left: bi('солнечная батарея спутника Space Flyer Unit, 1996 год', 'the solar array of the Space Flyer Unit, 1996'), right: bi('панель, сложенная складкой Миуры, раскрывается целиком одним движением', 'a panel folded in a Miura fold opens as a whole in one motion'), why: bi('Складка Миуры сцепляет все складки, поэтому для раскрытия хватает одного движения.', 'The Miura fold links all the creases, so one motion is enough to open it.') },
    { id: 'stent', left: bi('стент-графт Курибаяси и соавторов, 2006 год', 'the stent graft of Kuribayashi and colleagues, 2006'), right: bi('трубка, сложенная по узору бомбочек, проходит по сосуду узкой и раскрывается на месте', 'a tube folded on a waterbomb pattern travels through the vessel narrow and opens in place'), why: bi('Узор бомбочек позволяет трубке менять диаметр, не меняя материала.', 'The waterbomb pattern lets the tube change its diameter without changing its material.') },
    { id: 'dna', left: bi('ДНК-оригами Ротемунда, 2006 год', 'Rothemund’s DNA origami, 2006'), right: bi('длинную нить ДНК складывают в заданную форму короткие нити-скрепки', 'short staple strands fold a long DNA strand into a chosen shape'), why: bi('Каждая скрепка соединяет два участка длинной нити, и нить ложится в задуманный рисунок.', 'Each staple joins two stretches of the long strand, and the strand lies in the planned figure.') },
    { id: 'robot', left: bi('самоскладывающийся робот Фелтона и соавторов, 2014 год', 'the self-folding robot of Felton and colleagues, 2014'), right: bi('плоский многослойный лист сам складывается по шарнирам, когда их нагревают', 'a flat layered sheet folds itself along its hinges when they are heated'), why: bi('Слой, который сжимается от нагрева, сгибает шарниры, и плоская заготовка встаёт и уходит своим ходом.', 'A layer that shrinks when heated bends the hinges, and the flat blank stands up and walks away.') },
  ],
};

export const chain: OrderItem = {
  id: 'origami.exam.part6.chain',
  kind: 'order',
  prompt: bi('Расставьте события так, чтобы каждое следующее опиралось на предыдущее.', 'Put the events in an order in which each one rests on the one before it.'),
  concepts: ['origami.froebel-gifts', 'origami.yoshizawa-randlett', 'origami.design-revolution', 'origami.molecule', 'origami.deployable-structure'],
  steps: [
    { id: 'school', text: bi('в Токио открывается детский сад по методу Фрёбеля, и складывание входит в японские школы', 'a kindergarten following Fröbel’s method opens in Tokyo, and folding enters Japanese schools'), why: bi('Это 1876 год. Без массового складывания в школах не выросло бы поколение, для которого придумывать модели стало делом жизни.', 'This is 1876. Without folding in schools there would be no generation for whom designing models became a life’s work.') },
    { id: 'symbols', text: bi('Ёсидзава вводит значки, и схему можно прочитать без автора', 'Yoshizawa introduces his symbols, and a diagram can be read without its author'), why: bi('Это 1954 год. Значки появились раньше, чем их узнал Запад.', 'This is 1954. The symbols appeared before the West learnt of them.') },
    { id: 'randlett', text: bi('Рэндлетт описывает значки по-английски, и общества оригами обмениваются схемами', 'Randlett describes the symbols in English, and origami societies exchange diagrams'), why: bi('Это 1961 год. Описать по-английски можно только систему, которая уже существует.', 'This is 1961. Only a system that already exists can be described in English.') },
    { id: 'treemaker', text: bi('Ланг пишет TreeMaker, и узор базы рассчитывают по дереву модели', 'Lang writes TreeMaker, and the pattern of a base is computed from the model’s tree'), why: bi('Это 1990 год. Метод вырос в сообществе авторов, которое собрал обмен схемами.', 'This is 1990. The method grew in the community of designers that the exchange of diagrams brought together.') },
    { id: 'airbag', text: bi('алгоритм универсальной молекулы укладывает подушку безопасности плоско для расчёта EASi', 'the universal molecule algorithm folds an airbag flat for EASi’s simulation'), why: bi('Алгоритм взят из теории деревьев, на которой стоит TreeMaker, поэтому он не мог появиться раньше неё.', 'The algorithm comes from the tree theory TreeMaker rests on, so it could not have come before it.') },
  ],
};

export const explainEngineering: ExamExplain = {
  id: 'p6-explain-engineering',
  prompt: bi('Объясните на складке Миуры, почему инженерам нужна складка, которая раскрывается одним движением, и что из этого вышло в космосе.', 'Using the Miura fold, explain why engineers need a fold that opens in one motion, and what came of it in space.'),
  keyPoints: [
    bi('В космосе некому раскладывать панель руками, и каждый лишний механизм — вес и риск отказа.', 'In space nobody can open a panel by hand, and every extra mechanism is weight and a risk of failure.'),
    bi('Зигзаг складки Миуры сцепляет все складки, поэтому лист раскрывается целиком, если потянуть за два противоположных края.', 'The zig-zag of the Miura fold links all creases, so the sheet opens as a whole when two opposite edges are pulled.'),
    bi('Сложенная панель компактна и помещается под обтекатель ракеты.', 'The folded panel is compact and fits under the rocket fairing.'),
    bi('Спутник Space Flyer Unit в 1996 году раскрыл солнечную батарею, сложенную складкой Миуры.', 'The Space Flyer Unit deployed a solar array folded in a Miura fold in 1996.'),
  ],
};

export const explainHistory: ExamExplain = {
  id: 'p6-explain-history',
  prompt: bi('Объясните, как система значков Ёсидзавы — Рэндлетта привела к тому, что модели стали придумывать и обмениваться ими по всему миру.', 'Explain how the Yoshizawa–Randlett system of symbols led to models being designed and shared all over the world.'),
  keyPoints: [
    bi('До общей системы модели передавали показом из рук в руки или рисунками, которые каждый автор делал по-своему.', 'Before a common system models passed by being shown hand to hand or in drawings each author made his own way.'),
    bi('Ёсидзава предложил значки для долины, горы и движений бумаги, а Рэндлетт и Харбин закрепили их в книгах на английском.', 'Yoshizawa proposed symbols for the valley, the mountain and the movements of paper, and Randlett and Harbin established them in English-language books.'),
    bi('Схему стало можно прочитать без автора и без общего языка, поэтому модели начали печатать, переводить и пересылать.', 'A diagram could now be read without the author and without a shared language, so models began to be printed, translated and sent around.'),
    bi('Обмен схемами вырастил сообщество авторов, из которого вышла волна новых моделей и затем математика проектирования.', 'The exchange of diagrams grew a community of designers, which produced a wave of new models and then the mathematics of design.'),
  ],
};

export const PART6: OrigamiExamDef = {
  id: 'origami.exam.part6',
  block: 'origami',
  kind: 'block',
  title: bi('Экзамен части 6: оригами в мире', 'Part 6 exam: origami in the world'),
  intro: bi(
    'Экзамен проверяет семнадцатый и восемнадцатый модули: инженерные применения оригами и его историю. Ключевое задание связывает каждое применение с механизмом складывания, на котором оно держится. В конце два вопроса «объясните», ответ на которые вы сверяете с ключевыми пунктами сами.',
    'The exam checks modules seventeen and eighteen: the engineering uses of origami and its history. The key task links every application with the folding mechanism it rests on. Two «explain» questions close the exam; you compare your answers with the key points yourself.',
  ),
  minutes: 35,
  pass: 0.7,
  allowedDocs: [],
  explain: [explainEngineering, explainHistory],
  tasks: [
    { id: 'p6-engineering', weight: 25, critical: true, kind: 'quiz', item: engineering },
    { id: 'p6-history', weight: 25, kind: 'quiz', item: chain },
    {
      id: 'p6-lang',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part6.airbag',
        bi('Инженер предлагает упростить расчёт подушки безопасности: пропустить укладку и сразу начать с надутой подушки. Почему так нельзя?', 'An engineer suggests simplifying the airbag simulation: skip the packing and start right away with the inflated bag. Why does that not work?'),
        [bi('Расчёт должен показать, как подушка раскрывается из пакета, а у надутой подушки раскрытие уже закончилось.', 'The simulation has to show how the bag opens from its packet, and in an inflated bag the opening is already over.'), bi('Поэтому EASi сначала укладывает многогранник подушки плоско и складывает пакет, и только потом газ наполняет его в расчёте.', 'That is why EASi first lays the bag’s polyhedron flat and folds the packet, and only then gas fills it in the simulation.')],
        [
          [bi('Надутую подушку нельзя описать многогранником.', 'An inflated bag cannot be described as a polyhedron.'), bi('Её как раз описывают жёстким многогранником, а трудность в том, чтобы найти складки, по которым он ляжет плоско.', 'It is described exactly as a rigid polyhedron; the difficulty is to find the creases along which it lies flat.')],
          [bi('Расчёт с надутой подушки идёт слишком долго.', 'A simulation from the inflated bag takes too long.'), bi('Дело не во времени: начав с надутой подушки, расчёт не увидит самого раскрытия, ради которого его делают.', 'Time is not the point: starting from the inflated bag, the simulation never sees the opening it is run for.')],
          [bi('Так можно, если подушка сшита из двух плоских панелей.', 'It works if the bag is sewn from two flat panels.'), bi('Плоскую подушку не нужно уплощать, но её всё равно складывают в пакет, и раскрытие считают из пакета.', 'A flat bag needs no flattening, but it is still folded into a packet, and the opening is computed from the packet.')],
        ],
        ['origami.deployable-structure', 'origami.molecule'],
      ),
    },
    {
      id: 'p6-eyeglass',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part6.bundle',
        bi('Двадцать плёночных лепестков длиной 10\u00a0м с пакетом толщиной 2\u00a0мм наматывают на корпус диаметром 1\u00a0м. Какого диаметра получится свёрток?', 'Twenty film petals 10\u00a0m long, each pack 2\u00a0mm thick, are wound round a body 1\u00a0m across. How wide will the bundle be?'),
        [bi('Около 1,23\u00a0м', 'About 1.23\u00a0m'), bi('Витки занимают кольцо, площадь которого равна суммарному сечению лепестков: 20 × 10 × 0,002 = 0,4\u00a0м². Круг корпуса и кольцо вместе дают π·D²/4 = 0,785 + 0,4, откуда D ≈ 1,23\u00a0м.', 'The turns fill a ring whose area equals the total cross-section of the petals: 20 × 10 × 0.002 = 0.4\u00a0m². The body’s circle and the ring together give π·D²/4 = 0.785 + 0.4, so D ≈ 1.23\u00a0m.')],
        [
          [bi('Около 1,4\u00a0м', 'About 1.4\u00a0m'), bi('Площадь 0,4\u00a0м² прибавили к диаметру, как будто это длина. Прибавлять её нужно к площади круга корпуса.', 'The area of 0.4\u00a0m² was added to the diameter as if it were a length. It must be added to the area of the body’s circle.')],
          [bi('Около 1,51\u00a0м', 'About 1.51\u00a0m'), bi('Это D², а не D: из 1,51 нужно ещё извлечь корень.', 'That is D², not D: the square root of 1.51 is still to be taken.')],
          [bi('Около 1,004\u00a0м', 'About 1.004\u00a0m'), bi('Так выйдет, если учесть один виток толщиной 2\u00a0мм. Каждый лепесток длиной 10\u00a0м делает много витков, и каждый добавляет толщину.', 'That comes from counting a single 2\u00a0mm turn. Each 10\u00a0m petal makes many turns, and every turn adds thickness.')],
        ],
        ['origami.deployable-structure'],
      ),
    },
    pickTask('p6-yoshizawa', {
      weight: 10,
      title: bi('Схема без слов', 'A diagram without words'),
      goal: bi('Шаг схемы прочитан по значкам', 'The diagram step is read from its symbols'),
      concepts: ['origami.yoshizawa-randlett', 'origami.notation'],
      prompt: bi('Подпись под этим шагом схемы японского шлема закрыта, остались только значки Ёсидзавы — Рэндлетта. Что просит сделать шаг?', 'The caption under this step of the Japanese helmet diagram is covered, and only the Yoshizawa–Randlett symbols remain. What does the step ask you to do?'),
      figure: dia('origami.model.kabuto', 9),
      options: [
        yes({ text: bi('Сложить оставшийся нижний угол назад, горой', 'Fold the remaining bottom corner back, as a mountain') }, bi('Линия сгиба нарисована точками и чёрточками, а так значки Ёсидзавы обозначают складку горой: бумага уходит за модель.', 'The fold line is drawn with dots and dashes, and that is how Yoshizawa’s symbols mark a mountain fold: the paper goes behind the model.')),
        no({ text: bi('Сложить нижний угол вперёд, долиной', 'Fold the bottom corner forward, as a valley') }, bi('Долину рисуют пунктиром из одних чёрточек, а здесь между чёрточками стоят точки.', 'A valley is drawn as a dashed line of dashes only, while here there are dots between the dashes.')),
        no({ text: bi('Перевернуть модель', 'Turn the model over') }, bi('Переворот обозначают петлёй со стрелкой, и линии сгиба на таком шаге нет.', 'Turning over is marked by a looped arrow, and such a step has no fold line.')),
      ],
    }),
    {
      id: 'p6-beyond-order',
      weight: 20,
      beyond: true,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part6.beyond-order',
        bi('Порядок слоёв сложенной модели формат FOLD хранит в поле `faceOrders` тройками [f, g, s]. Найдите в спецификации (https://github.com/edemaine/fold/blob/main/doc/spec.md), что означает s = +1.', 'The FOLD format keeps the layer order of a folded model in the field `faceOrders` as triples [f, g, s]. Find in the specification (https://github.com/edemaine/fold/blob/main/doc/spec.md) what s = +1 means.'),
        [bi('Грань f лежит над гранью g, со стороны, куда направлена нормаль грани g.', 'Face f lies above face g, on the side g’s normal points to.'), bi('Спецификация говорит, что +1 означает: f лежит над g, на стороне, куда указывает нормаль g в сложенном состоянии.', 'The specification says +1 means f lies above g, on the side pointed to by g’s normal in the folded state.')],
        [
          [bi('Грань f лежит под гранью g.', 'Face f lies below face g.'), bi('Это значение −1.', 'That is the value −1.')],
          [bi('Порядок граней f и g неизвестен.', 'The order of faces f and g is unknown.'), bi('Неизвестный порядок, например у граней, которые не перекрываются, обозначают нулём.', 'An unknown order, for faces that do not overlap for instance, is zero.')],
          [bi('Грани f и g соседние и разделены складкой-долиной.', 'Faces f and g are neighbours separated by a valley.'), bi('Назначение складок хранит поле `edges_assignment`, а `faceOrders` говорит только о том, какая грань выше.', 'Crease assignments are in `edges_assignment`; `faceOrders` says only which face is above.')],
        ],
        ['origami.layer-order'],
      ),
    },
  ],
};
