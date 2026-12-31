// The exam of module 7 «Модели с действием, самолёты и флексагоны».
// Quiz tasks and one picture question (the fortune teller), which the exam
// board mounts. Two tasks are critical: fixing a diving plane
// (two variants in a pool) and the order of assembling a flexagon. A pool
// counts once; the weights sum to 100 and the pass mark is 70 with both
// critical tasks.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O2 } from '../../../engine/fold/axioms';
import { P } from '../../../engine/fold/refs';
import { options } from '../m05/shared';
import { toExam } from '../exams/adapter';
import type { FoldTask } from '../exams/types';
import { after, no, ops, pickTask, yes } from '../pick-kit';

// The blintz base as ops: both diagonals precreased, then the four corners to the centre.
const BLINTZ = [
  foldUnfold({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('tl') }),
  foldUnfold({ line: O1(P.corner('br'), P.corner('tl')), moving: P.corner('tr') }),
  valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }),
  valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
  valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') }),
  valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }),
];

const YELLOW = { front: 'paper.yellow', back: 'paper.white' };

const item = (id: string, prompt: Bi, opts: ReturnType<typeof options>, concepts: string[]): QuizItem => ({ id, kind: 'mcq', prompt, options: opts, concepts });

// ── the diving plane (critical, 25) ──

const diveA: ExamTask = {
  id: 'dive-a', weight: 25, critical: true, pool: 'dive', kind: 'quiz',
  item: item(
    'origami.x.m07-dive-a',
    bi('Ваш планер после броска сразу опускает нос и врезается в пол. Скрепки на носу нет, задние края крыльев прямые. Что изменить?', 'Right after the throw your glider drops its nose and hits the floor. There is no clip on the nose, and the trailing edges of the wings are straight. What do you change?'),
    options(
      [bi('Отогнуть задние края крыльев вверх на два-три миллиметра.', 'Bend the trailing edges of the wings up by two or three millimetres.'), bi('Рули высоты, отогнутые вверх, опускают хвост и поднимают нос, и самолёт становится сбалансированным.', 'Elevators bent up push the tail down and lift the nose, and the plane becomes trimmed.')],
      [bi('Надеть скрепку на нос.', 'Put a clip on the nose.'), bi('Скрепка утяжелит нос, и самолёт будет пикировать ещё круче.', 'A clip makes the nose heavier, and the plane will dive more steeply still.')],
      [bi('Отогнуть задние края крыльев вниз.', 'Bend the trailing edges of the wings down.'), bi('Рули, отогнутые вниз, опускают нос ещё сильнее.', 'Elevators bent down lower the nose even more.')],
    ),
    ['origami.paper-airplane-cg'],
  ),
};

const diveB: ExamTask = {
  id: 'dive-b', weight: 25, critical: true, pool: 'dive', kind: 'quiz',
  item: item(
    'origami.x.m07-dive-b',
    bi('На носу «стрелы» две скрепки, задние края крыльев прямые, и самолёт пикирует. Какое изменение сделает полёт ровным, а не кувыркающимся?', 'The dart has two clips on its nose, the trailing edges of the wings are straight, and the plane dives. Which change makes the flight steady rather than tumbling?'),
    options(
      [bi('Снять одну скрепку и, если самолёт всё ещё пикирует, слегка отогнуть задние края крыльев вверх.', 'Take off one clip and, if the plane still dives, bend the trailing edges of the wings up slightly.'), bi('Одна скрепка держит центр тяжести впереди центра давления, а рули высоты уравновешивают оставшийся вес носа.', 'One clip keeps the centre of gravity ahead of the centre of pressure, and the elevators balance the remaining nose weight.')],
      [bi('Снять обе скрепки и оставить рули прямыми.', 'Take off both clips and leave the elevators straight.'), bi('Без груза центр тяжести «стрелы» может уйти за центр давления, и самолёт начнёт кувыркаться.', 'Without weight the dart’s centre of gravity may move behind the centre of pressure, and the plane will start tumbling.')],
      [bi('Бросать сильнее и выше.', 'Throw harder and higher.'), bi('Сила броска не меняет баланс: самолёт так же опустит нос, только с большей высоты.', 'The force of the throw does not change the balance: the plane drops its nose just the same, only from higher up.')],
    ),
    ['origami.paper-airplane-cg'],
  ),
};

// ── the flexagon assembly (critical, 25) ──

const flexOrder: ExamTask = {
  id: 'flexagon-order', weight: 25, critical: true, kind: 'quiz',
  item: {
    id: 'origami.x.m07-flexagon-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, которые превращают полоску бумаги в работающий тригексафлексагон.', 'Put in order the steps that turn a strip of paper into a working trihexaflexagon.'),
    steps: [
      { id: 'mark', text: bi('Разметить полоску на десять равносторонних треугольников.', 'Mark the strip into ten equilateral triangles.') },
      { id: 'crease', text: bi('Сложить по всем линиям между треугольниками в обе стороны.', 'Crease along every line between the triangles both ways.') },
      { id: 'hexagon', text: bi('Сложить полоску в плоский шестиугольник.', 'Fold the strip into a flat hexagon.') },
      { id: 'glue', text: bi('Приклеить десятый треугольник к первому, чтобы замкнуть кольцо.', 'Glue the tenth triangle to the first to close the loop.') },
      { id: 'flex', text: bi('Свести соседние треугольники на трёх чередующихся рёбрах и раскрыть из середины.', 'Pinch neighbouring triangles together on three alternate edges and open from the centre.') },
    ],
    concepts: ['origami.flexagon'],
  },
};

// ── the hinge (15) ──

const hinge: ExamTask = {
  id: 'hinge', weight: 15, kind: 'quiz',
  item: item(
    'origami.x.m07-hinge',
    bi('Говорящая ворона после двадцати раскрытий перестала открывать клюв: складка между его половинами надорвалась. Что вы сделаете иначе со следующей вороной?', 'After twenty openings the talking crow stopped opening its beak: the fold between its halves has torn. What will you do differently with the next crow?'),
    options(
      [bi('Согну эту складку чётко, но не стану проглаживать её ногтем до конца.', 'Fold that crease cleanly but not press it flat with a fingernail.'), bi('Складка служит шарниром; проглаженный до залома шарнир становится жёстким и рвётся.', 'The fold works as a hinge; a hinge pressed into a kink turns stiff and tears.')],
      [bi('Прогладить складку сильнее и несколько раз, чтобы она надёжно держала форму.', 'Press the fold harder, several times over, so that it holds its shape firmly.'), bi('Надорвался как раз жёсткий залом: шарниру нужна мягкая складка.', 'The stiff kink is what tore: a hinge needs a soft fold.')],
      [bi('Заклеить складку скотчем.', 'Tape over the fold.'), bi('Скотч не даст шарниру поворачиваться, и клюв перестанет открываться.', 'Tape stops the hinge from turning, and the beak no longer opens.')],
    ),
    ['origami.mechanism-hinge'],
  ),
};

// ── the frog spring (two variants, 15) ──

const frogA: ExamTask = {
  id: 'frog-a', weight: 15, pool: 'frog', kind: 'quiz',
  item: item(
    'origami.x.m07-frog-a',
    bi('Лягушка из картона толщиной 300\u00a0г/м² прыгает ниже, чем такая же лягушка из каталожной карточки. Почему?', 'A frog from 300\u00a0g/m² cardboard jumps lower than the same frog from an index card. Why?'),
    options(
      [bi('Картон толкает сильнее, но и весит намного больше, поэтому поднимается ниже.', 'Cardboard pushes harder but also weighs much more, so it rises less.'), bi('Высота прыжка зависит не только от силы пружины, но и от веса модели, которую она подбрасывает.', 'The height of the jump depends not only on the strength of the spring but also on the weight of the model it throws.')],
      [bi('Картон вообще не пружинит.', 'Cardboard does not spring at all.'), bi('Картон пружинит сильно, но его вес съедает этот выигрыш.', 'Cardboard springs strongly, but its weight eats up the gain.')],
      [bi('Ступенька в картоне получилась слишком мелкой.', 'The pleat in the cardboard came out too shallow.'), bi('Глубина ступеньки в обеих лягушках одинаковая, различается только бумага.', 'The pleat depth is the same in both frogs; only the paper differs.')],
    ),
    ['origami.action-model'],
  ),
};

const frogB: ExamTask = {
  id: 'frog-b', weight: 15, pool: 'frog', kind: 'quiz',
  item: item(
    'origami.x.m07-frog-b',
    bi('Вы углубили ступеньку у лягушки из тонкой бумаги для оригами, и она стала прыгать хуже. Почему?', 'You deepened the pleat of a frog from thin origami paper, and it began to jump worse. Why?'),
    options(
      [bi('Мягкая бумага в глубокой ступеньке заламывается и перестаёт пружинить.', 'Soft paper in a deep pleat kinks and stops springing.'), bi('У каждой бумаги есть глубина, после которой она не сгибается упруго, а ломается на сгибе.', 'Every paper has a depth beyond which it no longer bends elastically but breaks at the crease.')],
      [bi('Глубокая ступенька делает лягушку тяжелее.', 'A deep pleat makes the frog heavier.'), bi('Бумаги в лягушке столько же, меняется только то, как она сложена.', 'The frog has the same amount of paper; only the way it is folded changes.')],
      [bi('Ступенька должна быть как можно мельче.', 'The pleat must be as shallow as possible.'), bi('Слишком мелкая ступенька тоже даёт слабый прыжок: её почти некуда сжать.', 'A pleat that is too shallow also gives a weak jump: there is hardly any room to press it.')],
    ),
    ['origami.action-model'],
  ),
};

// ── the fortune teller (10): a picture question on the exam board ──

const teller: FoldTask = pickTask('teller', {
  weight: 10,
  title: bi('Гадалка: второй «блинчик»', 'The fortune teller: the second blintz'),
  goal: bi('Выбрана картинка со вторым «блинчиком»', 'The picture with the second blintz is chosen'),
  concepts: ['origami.blintz-base'],
  prompt: bi('Ребёнок загнул четыре угла квадрата к центру и спрашивает, что делать дальше. Какая картинка показывает бумагу после следующих действий, из которых получится гадалка?', 'A child has folded the four corners of a square to the centre and asks what to do next. Which picture shows the paper after the next moves that lead to a fortune teller?'),
  figure: after('origami.model.fortune-teller', 4),
  options: [
    yes({ pic: after('origami.model.fortune-teller', 6) }, bi('Лист перевернули и снова загнули четыре угла к центру. Второй «блинчик» на обороте первого даёт четыре кармана для пальцев.', 'The sheet was turned over and the four corners folded to the centre again. The second blintz on the back of the first gives the four pockets for the fingers.')),
    no({ pic: ops([...BLINTZ, valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') })], 'state', YELLOW) }, bi('Новый угол загнули к центру, не перевернув лист. Второй слой ложится на ту же сторону, что и первый, и карманов для пальцев на обороте не будет.', 'A new corner was folded to the centre without turning the sheet over. The second layer lands on the same side as the first, and there will be no pockets for the fingers on the back.')),
    no({ pic: ops([...BLINTZ, valley({ line: O1(P.mid('left'), P.mid('right')), moving: P.mid('bottom') })], 'state', YELLOW) }, bi('«Блинчик» сложили по диагонали и получили треугольник. В треугольнике нет четырёх карманов, поэтому пальцы вставить некуда.', 'The blintz was folded along a diagonal into a triangle. A triangle has no four pockets, so there is nowhere to put the fingers.')),
  ],
});

// ── centre of gravity and centre of pressure (10) ──

const cgcp: ExamTask = {
  id: 'cg-cp', weight: 10, kind: 'quiz',
  item: item(
    'origami.x.m07-cg-cp',
    bi('Почему ракету или самолёт с центром давления впереди центра тяжести называют неустойчивыми?', 'Why is a rocket or plane with the centre of pressure ahead of the centre of gravity called unstable?'),
    options(
      [bi('Случайный поворот носа сила воздуха не исправляет, а усиливает.', 'The force of the air does not correct a chance turn of the nose but increases it.'), bi('Самолёт поворачивается вокруг центра тяжести, и сила, приложенная впереди него, разворачивает нос дальше от направления полёта.', 'The plane turns about its centre of gravity, and a force applied ahead of it turns the nose farther from the direction of flight.')],
      [bi('Такой самолёт слишком тяжёлый.', 'Such a plane is too heavy.'), bi('Вес здесь ни при чём: важно, где лежат две точки относительно друг друга.', 'Weight has nothing to do with it: what matters is where the two points lie relative to each other.')],
      [bi('У него слишком маленькие крылья.', 'Its wings are too small.'), bi('Размер крыльев сдвигает центр давления, но неустойчивость определяется положением точек, а не размером.', 'Wing size shifts the centre of pressure, but instability is decided by where the points lie, not by size.')],
    ),
    ['origami.paper-airplane-cg'],
  ),
};

export const M07_EXAM: Exam = toExam({
  id: 'origami.exam.m07',
  block: 'origami',
  title: bi('Экзамен модуля 7: модели с действием, самолёты и флексагоны', 'Module 7 exam: action models, planes and flexagons'),
  intro: bi(
    'Шесть вопросов о шарнирах, пружинах, полёте самолёта и флексагоне. Экзамен засчитан, если вы набрали 70\u00a0% баллов и ответили на оба обязательных вопроса: как исправить пикирующий самолёт и как собрать флексагон. Пересдать можно через 24 часа, и тогда часть вопросов будет в другом варианте.',
    'Six questions on hinges, springs, a plane’s flight and the flexagon. The exam passes if you score 70\u00a0% and answer both required questions: how to fix a diving plane and how to assemble a flexagon. You can retake it after 24 hours, and some questions will then come in another variant.',
  ),
  story: bi(
    'Вы ведёте кружок оригами на детском празднике: дети складывают лягушек, ворон, гадалки и самолёты и приносят вам модели, которые не прыгают, не открывают рот или не летят. Каждый вопрос экзамена — такая модель, которую нужно исправить.',
    'You are running an origami table at a children’s party: the children fold frogs, crows, fortune tellers and planes and bring you models that do not jump, do not open their mouths or do not fly. Each exam question is such a model that needs fixing.',
  ),
  minutes: 15,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: [],
  tasks: [diveA, diveB, flexOrder, hinge, frogA, frogB, teller, cgcp],
});
