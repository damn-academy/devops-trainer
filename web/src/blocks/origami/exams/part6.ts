// Exam of part 6 «Оригами в мире» (modules 17–18): engineering and history.
// The critical task matches engineering applications with the folding
// mechanism each relies on; then the order of the history, Lang's engineering
// work, Yoshizawa, and a task beyond the course in the FOLD specification. Two
// «explain» questions close the exam.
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

export const history: OrderItem = {
  id: 'origami.exam.part6.history',
  kind: 'order',
  prompt: bi('Расставьте события истории оригами по порядку, от самого раннего к самому позднему.', 'Put these events of origami history in order, from the earliest to the latest.'),
  concepts: ['origami.senbazuru', 'origami.yoshizawa-randlett', 'origami.design-revolution', 'origami.np-hard-flat-folding', 'origami.dna-origami'],
  steps: [
    { id: 'senbazuru', text: bi('в Киото выходит «Хидэн сэмбадзуру ориката», книга о связанных журавлях', 'Hiden Senbazuru Orikata, a book of connected cranes, is published in Kyoto'), why: bi('Книга вышла в 1797 году и считается старейшей известной книгой о складывании ради развлечения.', 'The book appeared in 1797 and is the oldest known book of recreational folding.') },
    { id: 'yoshizawa', text: bi('Акира Ёсидзава публикует первую книгу со своими моделями и значками схем', 'Akira Yoshizawa publishes his first book with his models and diagram symbols'), why: bi('Монография «Новое искусство оригами» вышла в 1954 году.', 'The monograph «New Origami Art» appeared in 1954.') },
    { id: 'randlett', text: bi('Сэмюэл Рэндлетт выпускает «The Art of Origami» и закрепляет значки Ёсидзавы на Западе', 'Samuel Randlett publishes The Art of Origami and establishes Yoshizawa’s symbols in the West'), why: bi('Книга Рэндлетта вышла в 1961 году.', 'Randlett’s book appeared in 1961.') },
    { id: 'np', text: bi('Берн и Хейз доказывают, что решить, сложится ли узор плоско, NP-трудно', 'Bern and Hayes prove that deciding whether a pattern folds flat is NP-hard'), why: bi('Статья «The complexity of flat origami» вышла в 1996 году.', 'The paper «The complexity of flat origami» appeared in 1996.') },
    { id: 'dna', text: bi('Пол Ротемунд складывает из ДНК фигуры размером в сотню нанометров', 'Paul Rothemund folds DNA into shapes a hundred nanometres across'), why: bi('Статья в Nature вышла в 2006 году.', 'The paper in Nature appeared in 2006.') },
    { id: 'robot', text: bi('Фелтон и соавторы показывают робота, который сам складывается из плоского листа и уходит', 'Felton and colleagues show a robot that folds itself from a flat sheet and walks away'), why: bi('Статья в Science вышла в 2014 году.', 'The paper in Science appeared in 2014.') },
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
    { id: 'p6-history', weight: 25, kind: 'quiz', item: history },
    {
      id: 'p6-lang',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part6.lang',
        bi('Роберт Ланг, физик и автор моделей оригами, помогал немецкой компании EASi Engineering. Какую задачу решал для неё его алгоритм плоского складывания?', 'Robert Lang, a physicist and origami designer, helped the German company EASi Engineering. What problem did his flat-folding algorithm solve for it?'),
        [bi('Как уложить подушку безопасности плоско, чтобы программа могла смоделировать её раскрытие.', 'How to fold an airbag flat so that the software could simulate it inflating.'), bi('EASi писала программу для моделирования подушек безопасности, и ей нужен был способ сложить подушку плоско в модели; Ланг дал алгоритм плоского складывания.', 'EASi was writing software to simulate airbags and needed a way to fold the bag flat in the model; Lang supplied a flat-folding algorithm.')],
        [
          [bi('Как сложить солнечную батарею спутника.', 'How to fold a satellite’s solar array.'), bi('Солнечные батареи складывают складкой Миуры; работа Ланга с EASi касалась подушек безопасности.', 'Solar arrays are folded in a Miura fold; Lang’s work with EASi was about airbags.')],
          [bi('Как упаковать картонные коробки для перевозки.', 'How to pack cardboard boxes for shipping.'), bi('Об упаковке коробок в этой работе речи не было: моделировали подушку безопасности.', 'Packing boxes was not part of that work: an airbag was simulated.')],
          [bi('Как сложить стент для сосуда.', 'How to fold a stent for a blood vessel.'), bi('Складной стент разработали Курибаяси и соавторы; с EASi Ланг работал над подушками безопасности.', 'The folding stent came from Kuribayashi and colleagues; with EASi Lang worked on airbags.')],
        ],
        ['origami.deployable-structure', 'origami.design-revolution'],
      ),
    },
    {
      id: 'p6-eyeglass',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part6.eyeglass',
        bi('В проекте космического телескопа Eyeglass Ливерморской национальной лаборатории Роберт Ланг предложил, как сложить главную деталь. Что нужно было сложить?', 'In the Eyeglass space telescope project of the Lawrence Livermore National Laboratory, Robert Lang proposed how to fold the main part. What had to be folded?'),
        [bi('Тонкую плёночную линзу шириной сто метров, чтобы она поместилась под обтекатель ракеты; по его проекту построили пятиметровый образец.', 'A thin-film lens a hundred metres wide, to fit under a rocket fairing; a five-metre prototype was built to his design.'), bi('Задача была в том, чтобы огромная линза сложилась в ракету и раскрылась в космосе.', 'The task was to fold a huge lens into a rocket and open it in space.')],
        [
          [bi('Зеркало телескопа из стеклянных сегментов.', 'A telescope mirror made of glass segments.'), bi('Стекло не складывают; в Eyeglass складывали тонкую плёночную линзу.', 'Glass is not folded; Eyeglass folded a thin-film lens.')],
          [bi('Солнечный парус для разгона аппарата.', 'A solar sail to propel the craft.'), bi('Парус — другая развёртываемая конструкция; Eyeglass — телескоп с линзой.', 'A sail is another deployable structure; Eyeglass is a telescope with a lens.')],
          [bi('Антенну связи на Луне.', 'A communication antenna on the Moon.'), bi('Проект Eyeglass задумывали как космический телескоп, а не лунную антенну.', 'Eyeglass was conceived as a space telescope, not a lunar antenna.')],
        ],
        ['origami.deployable-structure'],
      ),
    },
    {
      id: 'p6-yoshizawa',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part6.yoshizawa',
        bi('Почему Акиру Ёсидзаву считают одним из тех, кто изменил оригами в XX веке?', 'Why is Akira Yoshizawa counted among those who changed origami in the 20th century?'),
        [bi('Он придумывал собственные модели вместо повторения традиционных, ввёл значки, которыми рисуют схемы до сих пор, и развил мокрое складывание.', 'He designed his own models instead of repeating traditional ones, introduced the symbols diagrams use to this day, and developed wet folding.'), bi('Творческое оригами, нотация Ёсидзавы — Рэндлетта и мокрое складывание связаны с его именем.', 'Creative origami, the Yoshizawa–Randlett notation and wet folding are tied to his name.')],
        [
          [bi('Он первым напечатал книгу о связанных журавлях.', 'He was the first to print a book of connected cranes.'), bi('«Хидэн сэмбадзуру ориката» вышла в 1797 году, задолго до Ёсидзавы.', 'Hiden Senbazuru Orikata appeared in 1797, long before Yoshizawa.')],
          [bi('Он доказал теоремы о плоской складываемости.', 'He proved theorems on flat foldability.'), bi('Теоремы носят имена Маэкавы и Кавасаки; Ёсидзава был художником, а не математиком.', 'The theorems bear the names of Maekawa and Kawasaki; Yoshizawa was an artist, not a mathematician.')],
          [bi('Он придумал модуль Сонобе.', 'He invented the Sonobe unit.'), bi('Модуль придумал Мицунобу Сонобе в 1960-х годах.', 'The unit was invented by Mitsunobu Sonobe in the 1960s.')],
        ],
        ['origami.creative-origami', 'origami.yoshizawa-randlett', 'origami.wet-folding'],
      ),
    },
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
