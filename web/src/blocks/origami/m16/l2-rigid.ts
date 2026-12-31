// Module 16, lesson 2 «Жёсткое оригами». What changes when the material
// cannot bend: faces stay flat, creases are hinges. A degree-4 vertex has one
// degree of freedom, so a Miura sheet opens and closes with one motion; the
// shopping bag and the familiar bases need the paper to bend on the way.
// Living model: fold.design in mode rigid.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { design, mcq, more, note, options, quiz, src, text } from '../m14/kit';
import { M16_SOURCES as S } from './sources';

export const RIGID_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m16-miura-dof',
    bi(
      'Инженер складывает по узору Миуры лист пластика размером с ковёр, где сотни вершин. Он тянет за один угол листа. Что происходит с остальными складками?',
      'An engineer folds a carpet-sized plastic sheet with hundreds of vertices in the Miura pattern. He pulls one corner of the sheet. What happens to the other creases?',
    ),
    options(
      [bi('Все складки раскрываются одновременно и согласованно: угол одной складки задаёт углы всех остальных.', 'All creases open at once and in step: the angle of one crease sets the angles of all the others.'), bi('У жёстко складываемого листа Миуры одна степень свободы, поэтому одно движение управляет всеми вершинами сразу. На этом основан замысел Миуры раскрывать большие конструкции в космосе одним тянущим движением.', 'A rigidly foldable Miura sheet has one degree of freedom, so one motion controls all vertices at once. Miura’s idea of deploying large structures in space with one pulling motion rests on this.')],
      [bi('Раскрывается только ближайший к углу ряд складок, а остальные ряды нужно раскрывать по одному, начиная с соседнего.', 'Only the row of creases nearest the corner opens, and the other rows have to be opened one by one, starting with the next.'), bi('Так ведут себя листы с несколькими степенями свободы. У листа Миуры все вершины связаны, и положение одной складки определяет положение остальных.', 'That is how sheets with several degrees of freedom behave. In a Miura sheet all vertices are linked, and the position of one crease determines the position of the rest.')],
      [bi('Лист не двигается, пока грани не прогнутся.', 'The sheet does not move until the faces bend.'), bi('Прогиб граней нужен узорам, которые жёстко не складываются, например бумажному пакету. Узор Миуры складывается при плоских гранях на всём пути.', 'Bending of faces is needed by patterns that do not fold rigidly, such as the paper bag. The Miura pattern folds with flat faces all the way.')],
    ),
    ['origami.rigid-origami', 'origami.miura-ori'],
  ),
];

export const rigidLesson: Lesson = {
  id: 'origami.rigid',
  block: 'origami',
  title: bi('Жёсткое оригами', 'Rigid origami'),
  summary: bi(
    'Если материал не гнётся, складки работают как шарниры, а грани остаются плоскими. Урок показывает, какие узоры так складываются: у вершины из четырёх складок одна степень свободы, поэтому лист Миуры раскрывается одним движением, а бумажный пакет и многие базы без прогиба бумаги не складываются.',
    'If the material does not bend, creases work as hinges and faces stay flat. The lesson shows which patterns fold this way: a vertex of four creases has one degree of freedom, so a Miura sheet opens with one motion, while the paper bag and many bases do not fold without bending the paper.',
  ),
  introduces: ['origami.rigid-origami'],
  uses: ['origami.crease-pattern', 'origami.bird-base', 'origami.petal-fold', 'origami.miura-ori'],
  tier: 'core',
  minutes: 30,
  sources: src([S.rigidWiki, S.miuraWiki, S.schenkGuest, S.bags, S.rigidNp, S.gfa], [S.rigidWiki, S.miuraWiki, S.schenkGuest, S.gfa]),
  sections: [
    text(
      'hook',
      'Возьмите вместо бумаги лист картона и попробуйте сложить из него журавля: на лепестковой складке картон начнёт сопротивляться, потому что по дороге бумаге нужно на время прогнуться, а картон не прогибается. С той же трудностью сталкиваются инженеры, которые складывают солнечные батареи, листы металла и панели из стекла. Им нужны узоры, которые складываются, когда каждая грань между складками остаётся плоской на всём пути, а двигаются только сами складки. В этом уроке вы узнаете, какие узоры так умеют и почему.',
      'Take a sheet of card instead of paper and try to fold a crane from it: at the [[origami.petal-fold|petal fold]] the card starts to resist, because on the way the paper has to bend for a while, and card does not bend. Engineers who fold solar panels, metal sheets and glass panels face the same difficulty. They need patterns that fold while every face between creases stays flat all the way, and only the creases themselves move. In this lesson you will learn which patterns can do this and why.',
      'hook',
    ),
    text(
      'idea',
      'Складывание, при котором грани остаются плоскими, а складки работают как дверные петли, называют [[origami.rigid-origami|жёстким оригами]]. Модель жёсткого оригами — набор плоских пластинок, соединённых шарнирами по краям. Важно, что речь идёт обо всём пути складывания, а не только о конечной форме: журавль в конце тоже состоит из плоских граней, но на лепестковой складке бумага между складками изгибается, и без этого изгиба базу-птицу из плоского листа не сложить. Многие привычные базы жёстким движением не складываются.\n\nКлассический пример — бумажный пакет для продуктов. В 2004 году Девин Балкком, Эрик и Мартин Демейны показали, что стандартный пакет нельзя сложить и раскрыть жёстко: по дороге бумага изгибается, и напряжение от этого изгиба заставляет пакет защёлкиваться в одно из двух плоских состояний, раскрытое или сложенное.',
      'Folding in which the faces stay flat while the creases work like door hinges is called [[origami.rigid-origami|rigid origami]]. A model of rigid origami is a set of flat plates joined by hinges along their edges. What matters is the whole path of folding, not only the final shape: a crane also consists of flat faces in the end, but at the petal fold the paper between creases bends, and without this bending the [[origami.bird-base|bird base]] cannot be folded from a flat sheet. Many familiar bases do not fold with a rigid motion.\n\nThe classic example is the paper grocery bag. In 2004 Devin Balkcom, Erik Demaine and Martin Demaine showed that the standard bag cannot be folded and unfolded rigidly: on the way the paper bends, and the tension from this bending makes the bag snap into one of its two flat states, open or folded.',
    ),
    text(
      'vertex',
      'Почему одни узоры складываются жёстко, а другие нет, легче всего понять на одной вершине. Пусть в вершине сходятся четыре складки, как в каждой вершине [[origami.miura-ori|складки Миуры]]. Если зафиксировать одну грань и согнуть одну складку на какой-то угол, положения трёх остальных граней определяются однозначно: им некуда деваться, потому что каждая соединена шарнирами с соседями. Поэтому говорят, что у такой вершины одна степень свободы: одно число, угол одной складки, задаёт положение всей вершины.\n\nКогда вершин много, их степени свободы должны согласоваться: складка, общая для двух вершин, сгибается на один и тот же угол в обеих. В большинстве узоров согласовать их не удаётся, и лист складывается только при изгибе граней. В складке Миуры все грани — одинаковые параллелограммы, и согласование выполняется само: каждая вершина повторяет соседнюю. Поэтому у всего листа, сколько бы вершин в нём ни было, остаётся одна степень свободы, и он раскрывается одним движением.',
      'Why some patterns fold rigidly and others do not is easiest to see at a single vertex. Suppose four creases meet at a vertex, as at every vertex of the [[origami.miura-ori|Miura fold]]. If one face is held still and one crease is bent to some angle, the positions of the other three faces are determined uniquely: they have nowhere else to go, because each is joined to its neighbours by hinges. That is why such a vertex is said to have one degree of freedom: one number, the angle of one crease, sets the position of the whole vertex.\n\nWhen there are many vertices, their degrees of freedom have to agree: a crease shared by two vertices bends to the same angle in both. In most patterns they cannot be made to agree, and the sheet folds only if the faces bend. In the Miura fold all faces are identical parallelograms, and the agreement holds by itself: each vertex repeats its neighbour. So the whole sheet, however many vertices it has, keeps one degree of freedom and opens with one motion.',
    ),
    ...design(
      'try-rigid',
      { mode: 'rigid', task: { kind: 'rigid', id: 'origami.m16.t-rigid-quarter', prompt: bi('Сложите лист Миуры так, чтобы его след на столе занял не больше четверти площади развёрнутого листа.', 'Fold the Miura sheet until its footprint on the table takes no more than a quarter of the flat sheet’s area.'), maxArea: 0.25 } },
      bi(
        'На модели лист с узором Миуры, сделанный из жёстких пластинок. Начните с почти плоского листа и медленно ведите ползунок угла складки: следите, как все вершины складываются одновременно, хотя вы управляете одним числом. Затем посмотрите на счётчик площади следа и на подсветку граней: грани не меняют цвета, потому что ни одна из них не растягивается и не гнётся.',
        'The model shows a sheet with the Miura pattern, made of rigid plates. Start with an almost flat sheet and move the fold-angle slider slowly: watch all the vertices fold at once, although you control a single number. Then look at the footprint-area counter and at the face shading: faces do not change colour, because none of them stretches or bends.',
      ),
      bi(
        'Ползунок «Угол складки» сгибает лист от плоского до полностью сложенного. Перетаскивание модели вращает её, колесо мыши или щипок приближают. Ползунки «Наклон параллелограмма» и «Ряды и столбцы» меняют узор, а счётчик под моделью показывает, какую долю исходной площади занимает след листа на столе.',
        'The “Fold angle” slider bends the sheet from flat to fully folded. Dragging the model rotates it; the mouse wheel or a pinch zooms. The “Parallelogram slant” and “Rows and columns” sliders change the pattern, and the counter under the model shows what share of the original area the sheet’s footprint on the table takes.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает ещё одно свойство Миуры: лист сжимается сразу в двух направлениях. Обычный материал, если его растягивать в одну сторону, сужается в другую, а лист Миуры при раскрытии расширяется и вдоль, и поперёк. Марк Шенк и Саймон Гест в 2013 году описали это как отрицательный коэффициент Пуассона в плоскости листа. Для инженера это удобно: сложенная панель занимает мало места в обоих направлениях, а раскрывается за один угол. Коорё Миура предложил свой узор в 1985 году именно для упаковки и раскрытия больших плёнок в космосе.',
      'The model shows one more property of the Miura fold: the sheet contracts in two directions at once. An ordinary material stretched one way narrows the other way, while a Miura sheet expands both lengthwise and crosswise as it opens. Mark Schenk and Simon Guest described this in 2013 as a negative Poisson’s ratio in the plane of the sheet. For an engineer this is convenient: the folded panel takes little room in both directions and opens from one corner. Koryo Miura proposed his pattern in 1985 for packing and deploying large membranes in space.',
    ),
    quiz('quiz-1', 'origami.q.m16-miura-dof'),
    ...more(
      text(
        'np',
        'Можно ли по узору складок быстро понять, складывается ли он жёстко? В общем случае нет: в 2020 году Хьюго Акитая, Эрик Демейн, Такаси Хорияма, Томас Халл, Джейсон Ку и Томохиро Тати доказали, что эта задача NP-трудна, то есть для неё неизвестен способ заметно быстрее перебора вариантов. Трудность остаётся, даже если требовать, чтобы лист лишь чуть-чуть отошёл от плоского состояния. Поэтому инженеры обычно берут узоры, у которых жёсткая складываемость доказана заранее, как у Миуры, и строят из них свои конструкции.',
        'Can one tell quickly from a [[origami.crease-pattern|crease pattern]] whether it folds rigidly? In general, no: in 2020 Hugo Akitaya, Erik Demaine, Takashi Horiyama, Thomas Hull, Jason Ku and Tomohiro Tachi proved that the problem is NP-hard, that is, no method noticeably faster than trying the options is known. The difficulty remains even if the sheet is only required to move slightly away from flat. So engineers usually take patterns whose rigid foldability has been proven in advance, like Miura’s, and build their structures from them.',
      ),
    ),
    note(
      'summary',
      'В жёстком оригами грани остаются плоскими на всём пути, а складки работают как шарниры. У вершины из четырёх складок одна степень свободы, и в складке Миуры одинаковые вершины согласуются между собой, поэтому весь лист раскрывается одним движением и сжимается сразу в двух направлениях. Бумажный пакет и многие базы, в том числе база-птица, жёстко не складываются: по дороге бумага изгибается.',
      'In rigid origami the faces stay flat all the way and the creases work as hinges. A vertex of four creases has one degree of freedom, and in the Miura fold the identical vertices agree with each other, so the whole sheet opens with one motion and contracts in two directions at once. The paper bag and many bases, the bird base among them, do not fold rigidly: the paper bends on the way.',
    ),
  ],
};
