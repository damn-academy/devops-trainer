// The last lesson of module 12: the module quiz (4–6 items, at least two
// kinds, an application item) and what comes next in the course. The file
// also defines the exam origami.exam.m12, which the casual course keeps off
// the learner's route. The exam runs the crease-pattern tasks in the tab (Exam.inTab with the
// widget origami.fold-exam, request R-P9-4), which reports facts.fold[<task id>].

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, quiz, text } from './shared';
import { S12, src } from './sources';
import { EXAM_TASKS } from './tasks';
import { FOLD_EXAM_WIDGET, foldFact } from './exam-widget';

export const M12_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m12-match',
    kind: 'match',
    prompt: bi('Сопоставьте правило с тем, что оно проверяет', 'Match each rule with what it checks'),
    pairs: [
      { id: 'mae', left: bi('теорема Маэкавы', 'Maekawa’s theorem'), right: bi('число гор и долин в вершине', 'the numbers of mountains and valleys at a vertex') },
      { id: 'kaw', left: bi('теорема Кавасаки', 'Kawasaki’s theorem'), right: bi('углы между складками вершины', 'the angles between the creases of a vertex') },
      { id: 'blb', left: bi('«большой — маленький — большой»', 'big–little–big'), right: bi('какие складки стоят у угла, который уже обоих соседних', 'which creases stand at an angle narrower than both neighbours') },
      { id: 'lay', left: bi('порядок слоёв', 'the layer order'), right: bi('как уложить слои всего листа', 'how the layers of the whole sheet stack') },
    ],
    concepts: ['origami.maekawa', 'origami.kawasaki', 'origami.big-little-big', 'origami.layer-order'],
  },
  mcq(
    'origami.q.m12-apply',
    bi(
      'Углы вершины по кругу равны 40°, 120°, 140° и 60°, складки по порядку: гора, долина, долина, долина. Сложится ли вершина?',
      'The angles of a vertex round it are 40°, 120°, 140° and 60°, and its creases in order are mountain, valley, valley, valley. Will the vertex fold?',
    ),
    bi('Да: углы через один дают 180°, долин на две больше, чем гор, а единственная гора стоит у самого узкого угла.', 'Yes: alternate angles make 180°, there are two more valleys than mountains, and the single mountain stands at the narrowest angle.'),
    [
      [bi('Нет: нарушена теорема Кавасаки.', 'No: Kawasaki’s theorem fails.'), bi('Суммы через один равны 40 + 140 = 180 и 120 + 60 = 180, так что теорема Кавасаки выполнена.', 'The alternate sums are 40 + 140 = 180 and 120 + 60 = 180, so Kawasaki’s theorem holds.')],
      [bi('Нет: у самого узкого угла складки одного вида.', 'No: the creases at the narrowest angle are of one kind.'), bi('Угол в 40° лежит между первой складкой, горой, и второй, долиной, то есть между складками разного вида.', 'The 40° angle lies between the first crease, a mountain, and the second, a valley: creases of different kinds.')],
    ],
    ['origami.maekawa', 'origami.kawasaki', 'origami.big-little-big'],
  ),
  {
    id: 'origami.q.m12-checks',
    kind: 'multi',
    prompt: bi('Какие из этих признаков сразу говорят, что узор плоско не сложится?', 'Which of these signs tell at once that a pattern will not fold flat?'),
    options: [
      { id: 'a', text: bi('В одной вершине сходятся пять складок.', 'Five creases meet at one vertex.'), correct: true },
      { id: 'b', text: bi('В одной вершине две горы и две долины.', 'One vertex has two mountains and two valleys.'), correct: true },
      { id: 'c', text: bi('У одной вершины углы через один дают 170° и 190°.', 'At one vertex the alternate angles give 170° and 190°.'), correct: true },
      { id: 'd', text: bi('В узоре больше ста вершин.', 'The pattern has more than a hundred vertices.'), why: bi('Число вершин ничего не решает: большие узоры складываются, если каждая вершина и слои всего листа в порядке.', 'The number of vertices decides nothing: large patterns fold if every vertex and the layers of the whole sheet are in order.') },
      { id: 'e', text: bi('Все вершины прошли проверки, но решатель ищет порядок слоёв дольше минуты.', 'Every vertex passed, but the solver has searched for a layer order for over a minute.'), why: bi('Долгий поиск говорит о трудности задачи, а не об ответе: порядок слоёв может найтись.', 'A long search tells how hard the problem is, not the answer: a layer order may still be found.') },
    ],
    concepts: ['origami.maekawa', 'origami.kawasaki', 'origami.local-vs-global'],
  },
  mcq(
    'origami.q.m12-colour',
    bi('Вы раскрашиваете грани узора в два цвета, и в одной вершине раскраска не сходится. Что это значит?', 'You colour the faces of a pattern in two colours, and the colouring fails at one vertex. What does it mean?'),
    bi('В этой вершине нечётное число складок, и узор плоско не сложится.', 'That vertex has an odd number of creases, and the pattern will not fold flat.'),
    [
      [bi('Нужно поменять горы и долины в этой вершине, и тогда раскраска сойдётся.', 'The mountains and valleys at that vertex must be swapped, and then the colouring will work out.'), bi('Раскраска зависит только от числа складок, а не от их назначения, поэтому перестановка гор и долин её не исправит.', 'The colouring depends only on the number of creases, not on their assignment, so swapping mountains and valleys does not fix it.')],
      [bi('Нужно взять бумагу другого цвета.', 'Paper of another colour is needed.'), bi('Раскраска граней — это рассуждение о том, как лежит каждая грань, а не о цвете бумаги.', 'The colouring of faces is reasoning about how each face lies, not about the paper’s colour.')],
    ],
    ['origami.two-colourability'],
  ),
  {
    id: 'origami.q.m12-order',
    kind: 'order',
    prompt: bi('Расположите шаги проверки одиночной вершины в том порядке, в котором их удобно делать', 'Put the steps of checking a single vertex in the order in which they are convenient'),
    steps: [
      { id: 's1', text: bi('Посчитать складки: их число должно быть чётным.', 'Count the creases: their number must be even.') },
      { id: 's2', text: bi('Сложить углы через один: каждая сумма должна быть 180°.', 'Add alternate angles: each sum must be 180°.') },
      { id: 's3', text: bi('Проверить, что складок одного вида на две больше, чем другого.', 'Check that one kind outnumbers the other by two.') },
      { id: 's4', text: bi('Сжимать самый узкий угол, проверяя, что складки по его краям разного вида, пока не останутся две складки.', 'Crimp the narrowest angle, checking that the creases at its sides differ, until two creases remain.') },
    ],
    concepts: ['origami.maekawa', 'origami.kawasaki', 'origami.big-little-big'],
  },
];

export const m12Final: Lesson = {
  id: 'origami.m12.final',
  block: 'origami',
  title: bi('Итоги модуля: плоская складываемость и что дальше', 'Module summary: flat foldability and what comes next'),
  summary: bi(
    'Урок повторяет весь модуль: что вы теперь умеете делать с узором складок, квиз по правилам Маэкавы и Кавасаки, правилу «большой — маленький — большой» и порядку слоёв, а в конце рассказ о том, чем займётся следующий модуль.',
    'The lesson goes over the whole module: what you can now do with a crease pattern, a quiz on the Maekawa and Kawasaki rules, the big–little–big rule and the layer order, and at the end a word on what the next module is about.',
  ),
  introduces: [],
  uses: ['origami.crease-pattern', 'origami.maekawa', 'origami.kawasaki', 'origami.big-little-big', 'origami.two-colourability', 'origami.layer-order', 'origami.local-vs-global'],
  tier: 'core',
  minutes: 15,
  sources: src([S12.gfa, S12.hull, S12.mathFolding, S12.bernHayes], [S12.ruMathFolding, S12.gfa, S12.hull, S12.bernHayes]),
  sections: [
    text(
      'recap',
      'review',
      'В этом модуле вы научились смотреть на развёрнутую модель как на чертёж. Узор складок показывает, какие линии сложены, а назначение гор и долин — в какую сторону. Каждую вершину проверяют три правила: теорема Маэкавы считает горы и долины, теорема Кавасаки складывает углы, а правило «большой — маленький — большой» ищет, какая складка стоит у самого узкого угла, и позволяет сжимать вершину до двух складок. Раскраска граней в два цвета даёт ещё одну быструю проверку, а порядок слоёв связывает вершины в целый лист. Вы узнали и то, что узор может сложиться в каждой вершине и не сложиться целиком и что быстрого способа проверить это для любого узора, по-видимому, нет.',
      'In this module you learnt to see an unfolded model as a drawing. The crease pattern shows which lines are folded, and the assignment shows which way. Three rules check each vertex: Maekawa’s theorem counts mountains and valleys, Kawasaki’s theorem adds angles, and the big–little–big rule finds which crease stands at the narrowest angle and lets you crimp a vertex down to two creases. The two-colouring of faces gives one more quick test, and the layer order ties vertices into a whole sheet. You also learnt that a pattern may fold at every vertex yet not as a whole, and that there seems to be no fast way to check this for every pattern.',
      ['Что вы теперь умеете', 'What you can do now'],
    ),
    quiz('quiz', M12_FINAL_QUIZ, ['Квиз модуля', 'Module quiz']),
    {
      id: 'next',
      kind: 'callout',
      tone: 'note',
      step: 'exit',
      title: bi('Что дальше', 'What comes next'),
      body: bi(
        'Если какой-то вопрос поставил вас в тупик, вернитесь к уроку о теореме Кавасаки и проверьте вершину сами: сложите противолежащие углы и посмотрите, дают ли они 180°. В тринадцатом модуле складки перестают быть предметом проверки и становятся инструментом: вы будете строить складыванием точки и углы, делить отрезок на любое число частей и делить угол на три равные части.',
        'If a question left you stuck, go back to the lesson on Kawasaki’s theorem and check a vertex yourself: add the alternate angles and see whether they give 180°. In the thirteenth module creases stop being something to check and become a tool: you will construct points and angles by folding, divide a segment into any number of parts and trisect an angle.',
      ),
    },
  ],
};

/** A task of the exam judged by the in-tab widget: solved when the machine `fold` reports it solved. */
const foldTask = (id: string, prompt: Bi, weight: number, critical = false): ExamTask => ({
  id,
  weight,
  ...(critical ? { critical: true } : {}),
  kind: 'real',
  real: {
    prompt,
    goals: [{ id: `${id}.solved`, label: bi('Задача решена', 'The task is solved'), on: 'fold', check: { when: (f: Facts) => foldFact(f, id)?.solved === true } }],
  },
});

export const M12_EXAM: Exam = {
  id: 'origami.exam.m12',
  block: 'origami',
  title: bi('Экзамен модуля 12: плоская складываемость', 'Module 12 exam: flat foldability'),
  intro: bi(
    'Четыре задачи на узоры складок в этой вкладке. Засчитывается состояние узора, а не путь к нему, поэтому годится любое верное назначение и любое верное направление новой складки. Экзамен сдан, если решены три задачи из четырёх и среди них первая.',
    'Four crease-pattern tasks in this tab. The state of the pattern counts, not the way to it, so any correct assignment and any correct direction of a new crease will do. The exam passes with three tasks of four, the first among them.',
  ),
  minutes: 25,
  pass: 0.75,
  allowedDocs: [],
  tasks: EXAM_TASKS.map((t, i) => foldTask(t.id, t.prompt, 1, i === 0)),
  inTab: {
    widget: FOLD_EXAM_WIDGET,
    props: { cp: EXAM_TASKS },
    how: [
      bi('Задачи открываются над этим списком по одной, и к следующей ведёт кнопка «Следующая задача».', 'The tasks open above this list one at a time, and the “Next task” button leads to the next one.'),
      bi('В задачах на назначение и на достраивание вершины нажмите «Проверить», а в остальных щёлкните ответ на узоре. Ответ сразу попадает в протокол экзамена, и до конца экзамена его можно изменить.', 'In the tasks on assigning and on completing a vertex press “Check”, and in the others click the answer on the pattern. The answer goes straight into the exam record and can be changed until the exam ends.'),
    ],
  },
  explain: [
    {
      id: 'origami.exam.m12.explain-local',
      prompt: bi('Почему узор, в котором складывается каждая вершина, может не сложиться целиком?', 'Why can a pattern in which every vertex folds fail to fold as a whole?'),
      keyPoints: [
        bi('Проверки вершин смотрят только на кружок вокруг каждой вершины.', 'Vertex checks look only at a disc round each vertex.'),
        bi('Слои из далёких частей листа могут лечь друг на друга и потребовать несовместимого порядка.', 'Layers from distant parts of the sheet can land on each other and demand incompatible orders.'),
        bi('В общем случае задача NP-трудна (Берн и Хейс, 1996).', 'In general the problem is NP-hard (Bern and Hayes, 1996).'),
      ],
    },
  ],
};
