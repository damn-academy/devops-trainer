// Module 14, lesson 1 «Модель как дерево». The design starts not with the
// paper but with a stick figure: what flaps the model needs and how long
// each one is. The lesson introduces the tree of a model and the uniaxial
// base, whose shadow is that tree; the living model is the tree editor of
// fold.design with the beetle of the course plan.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, note, options, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';

export const TREE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m14-tree-leaves',
    bi(
      'Вы хотите сложить оленя: голова с двумя рогами, четыре ноги и короткий хвост. Сколько листьев будет у дерева этой модели?',
      'You want to fold a deer: a head with two antlers, four legs and a short tail. How many leaves will the tree of this model have?',
    ),
    options(
      [bi('Семь: два рога, четыре ноги и хвост.', 'Seven: two antlers, four legs and the tail.'), bi('Каждый кончик, от которого ничего не растёт дальше, — лист. Голова здесь не лист, а развилка, из которой растут рога.', 'Every tip from which nothing grows further is a leaf. The head is not a leaf here but a branching from which the antlers grow.')],
      [bi('Восемь: голова, два рога, четыре ноги и хвост.', 'Eight: the head, two antlers, four legs and the tail.'), bi('Голова, из которой растут рога, — это развилка дерева, а не кончик. Если бы рогов не было, голова была бы листом.', 'A head with antlers growing from it is a branching of the tree, not a tip. Without antlers the head would be a leaf.')],
      [bi('Шесть: четыре ноги, голова и хвост.', 'Six: four legs, the head and the tail.'), bi('Рога — отдельные клапаны, и каждый из них лист. Голова при этом перестаёт быть листом.', 'The antlers are separate flaps, and each of them is a leaf. The head then stops being a leaf.')],
    ),
    ['origami.tree'],
  ),
  mcq(
    'origami.q.m14-shadow',
    bi(
      'Вы сложили незнакомую одноосную базу, положили её на стол и подняли все клапаны вертикально, как веер. Сверху видна звезда из пяти палочек одной длины, которые расходятся из одной точки. Для какой модели эта база подойдёт без лишних и недостающих клапанов?',
      'You folded an unfamiliar uniaxial base, laid it on the table and raised all its flaps upright like a fan. From above you see a star of five sticks of equal length spreading from one point. Which model will this base suit with no flaps missing and none to spare?',
    ),
    options(
      [bi('Морская звезда с пятью одинаковыми лучами.', 'A starfish with five equal arms.'), bi('Тень одноосной базы совпадает с деревом модели, а дерево морской звезды — пять палочек одной длины из одной развилки.', 'The shadow of a uniaxial base is the tree of the model, and the starfish’s tree is five sticks of equal length from one branching.')],
      [bi('Журавль.', 'The crane.'), bi('У дерева журавля четыре листа: голова, хвост и два крыла. Пятый клапан остался бы лишним.', 'The crane’s tree has four leaves: the head, the tail and two wings. The fifth flap would be left over.')],
      [bi('Олень с рогами, четырьмя ногами и хвостом.', 'A deer with antlers, four legs and a tail.'), bi('У оленя семь листьев, и они растут из разных развилок, соединённых туловищем, а в этой тени одна развилка и пять листьев.', 'The deer has seven leaves, and they grow from different branchings joined by a body, while this shadow has one branching and five leaves.')],
    ),
    ['origami.uniaxial-base', 'origami.tree'],
  ),
];

export const treeLesson: Lesson = {
  id: 'origami.tree',
  block: 'origami',
  title: bi('Модель как дерево', 'A model as a tree'),
  summary: bi(
    'Проектирование модели начинается с палочной фигуры: каждый клапан — палочка нужной длины, развилки — места, где клапаны отходят от тела. Такую фигуру называют деревом модели. Одноосная база складывает все клапаны вдоль одной оси, и сверху она выглядит как это дерево.',
    'Designing a model starts with a stick figure: every flap is a stick of the length it needs, and the branchings are the places where flaps leave the body. This figure is called the tree of the model. A uniaxial base folds all flaps along one axis, and from above it looks like that tree.',
  ),
  introduces: ['origami.tree', 'origami.uniaxial-base'],
  uses: ['origami.flap', 'origami.crease-pattern', 'origami.bird-base', 'origami.frog-base'],
  tier: 'core',
  minutes: 30,
  sources: src([S.ods, S.algorithm, S.gfa]),
  sections: [
    text(
      'hook',
      'Вам хочется сложить жука-оленя: шесть ног, два длинных рога-жвала, брюшко. Ни одна из девяти баз, которые вы знаете, столько клапанов не даёт: у «птицы» их четыре, у «лягушки» пять, и сколько ни вытягивай журавлиную базу, лишних ног у неё не вырастет. Мастера старшего поколения решали такие задачи годами, пробуя сгиб за сгибом. С начала 1990-х годов складыватели научились рассчитывать базу заранее: сначала нарисовать будущую модель палочками, а потом геометрией найти на квадрате место для каждой палочки. Этот модуль учит такому расчёту, и к его концу вы спроектируете и сложите базу ящерицы, которую не придумывал до вас никто, кроме вас самих.',
      'You want to fold a stag beetle: six legs, two long mandibles, an abdomen. None of the nine bases you know gives that many flaps: the [[origami.bird-base|bird base]] has four, the [[origami.frog-base|frog base]] five, and however you stretch the crane’s base, no extra legs will grow from it. Folders of the older generation solved such problems for years, trying crease after crease. From the early 1990s folders learnt to compute a base in advance: first draw the future model in sticks, then use geometry to find room on the square for every stick. This module teaches that computation, and by its end you will design and fold a lizard base that nobody but you has come up with.',
      'hook',
    ),
    text(
      'idea',
      'Первым делом забудьте о бумаге и нарисуйте модель палочками, как рисуют человечка дети. У жука это туловище, от которого отходят шесть ног, голова с двумя жвалами и брюшко. Каждой палочке припишите длину: нога жука длиннее его жвала, а брюшко короче ноги. Получилось [[origami.tree|дерево модели]]. Математики называют деревом фигуру из точек и отрезков без замкнутых петель, и наша палочная фигура такова: из любой точки в любую другую ведёт единственный путь.\n\nУ дерева два сорта точек. **Листья** — кончики, от которых больше ничего не растёт: ступня, кончик жвала, конец брюшка. Каждый лист станет клапаном базы. **Развилки** — точки, где сходятся несколько палочек: плечо, место, где голова переходит в туловище. Палочки, которые ведут к листьям, называют концевыми, а палочки между развилками — внутренними; внутренние палочки описывают тело и задают, на каком расстоянии друг от друга растут группы клапанов.',
      'First of all forget the paper and draw the model in sticks, the way children draw a stick man. For the beetle that is a body with six legs leaving it, a head with two mandibles and an abdomen. Give each stick a length: the beetle’s leg is longer than its mandible, and the abdomen is shorter than a leg. What you have is the [[origami.tree|tree of the model]]. Mathematicians call a figure of points and segments without closed loops a tree, and our stick figure is one: from any point to any other there is exactly one path.\n\nA tree has two sorts of points. **Leaves** are tips from which nothing else grows: a foot, the tip of a mandible, the end of the abdomen. Every leaf will become a [[origami.flap|flap]] of the base. **Branchings** are points where several sticks meet: a shoulder, the place where the head joins the body. Sticks that lead to leaves are called leaf sticks, and sticks between branchings are inner sticks; the inner sticks describe the body and set how far apart groups of flaps grow.',
    ),
    text(
      'uniaxial',
      'Зачем рисовать дерево, если складывать всё равно квадрат? Затем, что у большинства моделей животных и насекомых база устроена одинаково. Возьмите сложенную журавлиную базу «птица», положите её на стол и поднимите все четыре клапана вертикально, как пластины веера. Все клапаны держатся на одной прямой у основания, и если посмотреть сверху, вы увидите крест из четырёх палочек одной длины, то есть дерево журавля с одной развилкой и четырьмя листьями. Такую базу называют [[origami.uniaxial-base|одноосной]]: все её клапаны лежат вдоль одной оси, а тень базы совпадает с деревом модели.\n\nЗначит, задачу проектировщика можно поставить точно: по заданному дереву найти [[origami.crease-pattern|схему сгибов]], или развёртку, которая складывает квадрат в одноосную базу с этой тенью. Роберт Ланг доказал в 1996 году, что для любого дерева такая схема существует, и описал алгоритм, который её строит. Следующие уроки модуля разбирают этот алгоритм по частям, а в этом уроке достаточно научиться рисовать дерево.',
      'Why draw a tree if you fold a square anyway? Because the bases of most animals and insects share one structure. Take the folded bird base of the crane, lay it on the table and raise all four flaps upright, like the plates of a fan. All the flaps hang from one straight line at their roots, and from above you see a cross of four sticks of equal length, that is, the crane’s tree with one branching and four leaves. A base like this is called [[origami.uniaxial-base|uniaxial]]: all its flaps lie along one axis, and the shadow of the base is the tree of the model.\n\nSo the designer’s problem can be stated exactly: given a tree, find a [[origami.crease-pattern|crease pattern]] that folds the square into a uniaxial base with that shadow. Robert Lang proved in 1996 that such a pattern exists for every tree and described an algorithm that builds it. The next lessons of the module take that algorithm apart piece by piece; in this lesson it is enough to learn to draw the tree.',
    ),
    ...design(
      'try-tree',
      {
        mode: 'tree',
        preset: 'beetle',
        task: {
          kind: 'tree',
          id: 'origami.m14.tree-deer',
          prompt: bi(
            'Начните с жука, а потом нарисуйте дерево оленя: голова с двумя рогами, четыре ноги и хвост, то есть семь листьев.',
            'Start with the beetle, then draw the tree of a deer: a head with two antlers, four legs and a tail, that is, seven leaves.',
          ),
          leaves: 7,
        },
      },
      bi(
        'Перед вами дерево жука-оленя из начала урока: шесть ног, два жвала и брюшко, всего девять листьев. Посчитайте листья и развилки, затем удлините одно жвало и посмотрите, как меняются длины путей в таблице. Когда освоитесь, сотрите жука и нарисуйте оленя.',
        'Here is the stag beetle tree from the start of the lesson: six legs, two mandibles and an abdomen, nine leaves in all. Count the leaves and the branchings, then lengthen one mandible and watch the path lengths change in the table. Once you are comfortable, clear the beetle and draw a deer.',
      ),
      bi(
        'Щелчок по пустому месту рядом с точкой дерева выращивает из неё новую палочку. Перетащите конец палочки, чтобы изменить её длину; число на палочке показывает длину. Щелчок по листу выделяет его, а таблица справа показывает длину пути от него до каждого другого листа. Кнопка «Очистить» оставляет одну точку, кнопка «Жук» возвращает исходное дерево.',
        'A click on empty space next to a point of the tree grows a new stick from it. Drag the end of a stick to change its length; the number on the stick shows the length. A click on a leaf selects it, and the table on the right shows the length of the path from it to every other leaf. The “Clear” button leaves a single point, the “Beetle” button brings the starting tree back.',
      ),
      'try',
    ),
    text(
      'paths',
      'Таблица путей рядом с деревом понадобится в следующем уроке, поэтому присмотритесь к ней уже сейчас. Путь между двумя листьями — это сумма длин всех палочек, по которым нужно пройти по дереву от одного кончика до другого. Путь от передней ноги жука до задней проходит через ногу, кусок туловища и вторую ногу, и он длиннее пути между двумя передними ногами, которые растут из одной точки. Эти числа и решат, как далеко друг от друга должны лежать на квадрате точки, из которых вырастут клапаны.',
      'The table of paths next to the tree is needed in the next lesson, so look at it closely now. The path between two leaves is the sum of the lengths of all sticks you walk along the tree from one tip to the other. The path from a front leg of the beetle to a hind leg runs through a leg, a stretch of body and the second leg, and it is longer than the path between the two front legs, which grow from one point. These very numbers will decide how far apart on the square the points must lie from which the flaps grow.',
    ),
    quiz('quiz', 'origami.q.m14-tree-leaves', 'origami.q.m14-shadow'),
    note(
      'summary',
      'Проектирование начинается с дерева модели: палочной фигуры, где каждая палочка имеет длину, листья становятся клапанами, а внутренние палочки описывают тело. Одноосная база складывает все клапаны вдоль одной оси, и её тень совпадает с деревом. Ланг доказал, что для любого дерева есть схема сгибов, которая даёт такую базу, а длины путей между листьями скажут, где на квадрате будут кончики клапанов.',
      'Design starts with the tree of the model: a stick figure where every stick has a length, the leaves become flaps and the inner sticks describe the body. A uniaxial base folds all flaps along one axis, and its shadow is the tree. Lang proved that every tree has a crease pattern giving such a base, and the path lengths between leaves will tell where on the square the tips of the flaps lie.',
    ),
  ],
};
