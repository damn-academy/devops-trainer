// Lesson 21.1 «ИИ как поиск» (csintro.ai-search): what artificial
// intelligence is as a field, Turing's question of 1950 and the Dartmouth
// proposal of 1955, a problem as a search in a space of states (the milkman's
// jugs, solved by breadth-first search), and in «Подробнее» the game tree
// with minimax: the model «Дерево игры» and the matches game.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, quiz, text } from '../shared';
import { R } from './refs';
import { POURS, WINS } from './tasks';
import { uses } from './uses';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m21.q1-state', bi('Программа ищет, как переправить через реку волка, козу и капусту в лодке, где кроме перевозчика помещается один груз. Что удобнее всего взять за состояние поиска?', 'A program searches for a way to ferry a wolf, a goat and a cabbage across a river in a boat that holds one load besides the ferryman. What is the most convenient state for the search?'),
    options(
      [bi('На каком берегу находятся перевозчик, волк, коза и капуста', 'On which bank the ferryman, the wolf, the goat and the cabbage are'), bi('Четыре признака по два значения дают 16 состояний, и поиск в ширину переберёт их мгновенно, отбросив те, где кого-то съедят.', 'Four features with two values each give 16 states, and breadth-first search goes through them in an instant, dropping those where someone gets eaten.')],
      [bi('Число уже сделанных переправ', 'The number of crossings already made'), bi('Число переправ не говорит, кто где находится, поэтому по нему нельзя понять, какие ходы возможны.', 'The number of crossings does not say who is where, so it cannot tell which moves are possible.')],
      [bi('Вся история переправ с начала', 'The whole history of crossings from the start'), bi('История однозначно задаёт положение, но одно и то же положение получит много разных историй, и поиск будет обходить его снова и снова.', 'The history does determine the position, but the same position gets many different histories, and the search would visit it again and again.')],
    ), { concepts: ['csintro.search-as-ai'] }),
  mcq('csintro.m21.q1-bfs', bi('В вашей функции `fewest_pours` очередь заменили на стек: `queue.pop()` вместо `queue.popleft()`. Что случится с ответом для кувшинов 3 и 5 и цели 4?', 'In your function `fewest_pours` the queue was replaced with a stack: `queue.pop()` instead of `queue.popleft()`. What happens to the answer for jugs of 3 and 5 and the target 4?'),
    options(
      [bi('Поиск найдёт какой-то путь, но не обязательно кратчайший, и ответ может оказаться больше 6', 'The search finds some path, but not necessarily the shortest, and the answer may be greater than 6'), bi('Со стеком получается поиск в глубину: он уходит по одной ветке далеко и первым находит не ближайшее состояние с целью.', 'With a stack it becomes depth-first search: it goes far along one branch and does not necessarily find the nearest state with the target first.')],
      [bi('Ответ не изменится', 'The answer does not change'), bi('Кратчайший путь гарантирует только очередь: она перебирает состояния слоями по числу шагов.', 'Only a queue guarantees the shortest path: it goes through the states in layers by the number of steps.')],
      [bi('Функция зациклится', 'The function loops forever'), bi('Множество `seen` не даёт ставить в очередь одно состояние дважды, поэтому поиск закончится.', 'The set `seen` does not let the same state be queued twice, so the search ends.')],
    ), { concepts: ['csintro.search-as-ai'] }),
];

export const L1: Lesson = {
  id: 'csintro.ai-search',
  block: 'csintro',
  title: bi('ИИ как поиск', 'AI as search'),
  summary: bi(
    'Искусственный интеллект — область информатики, которая учит программы решать задачи, требующие от человека сообразительности. Первые программы ИИ искали решение перебором состояний задачи. Вы опишете головоломку о кувшинах молочника как поиск в пространстве состояний и решите её поиском в ширину, а в разделе «Подробнее» посмотрите, как программа выбирает ход в крестиках-ноликах.',
    'Artificial intelligence is the field of computer science that teaches programs to solve problems that require ingenuity from a person. The first AI programs searched for a solution by going through the states of a problem. You will describe the puzzle of the milkman’s jugs as a search in a state space and solve it with breadth-first search, and in the “More” section you will see how a program chooses a move in tic-tac-toe.'),
  introduces: ['csintro.artificial-intelligence', 'csintro.search-as-ai', 'csintro.game-tree'],
  uses: uses('algorithm', 'graph', 'vertex-edge', 'bfs', 'path', 'queue', 'set', 'tuple', 'recursion', 'tree', 'heuristic'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.turing1950, R.dartmouth, R.aima], en: [R.turing1950, R.dartmouth, R.aima] },
  sections: [
    text('hook',
      'К молочнику на рынке Брегенца-на-Лете пришла покупательница и попросила ровно четыре литра молока. У молочника есть бочка и два кувшина, на три литра и на пять, а мерных делений на кувшинах нет. Человек решает такую головоломку догадкой, пробуя переливать туда и обратно. Может ли программа найти решение без догадок, и будет ли это разумным поведением?',
      'A customer at the Bregenz-on-Lethe market has asked the milkman for exactly four litres of milk. The milkman has a barrel and two jugs, of three litres and of five, and the jugs have no marks on them. A person solves such a puzzle by guessing, trying to pour back and forth. Can a program find the solution without guesses, and would that be intelligent behaviour?',
      'hook'),
    text('ai',
      '**Искусственный интеллект**, или ИИ, — область информатики, которая строит программы для задач, где от человека требуется сообразительность: найти путь, выбрать ход в игре, узнать предмет на картинке, понять фразу. Это название области, а не обещание, что программа думает как человек. Разные задачи ИИ решаются разными способами, и первым из них был поиск.\n\nВ подходе **поиска в пространстве состояний** задачу описывают тремя вещами: каким бывает состояние, какие действия переводят одно состояние в другое и какое состояние считается целью. Для кувшинов состояние — пара чисел, сколько литров в каждом кувшине; действий шесть: наполнить любой кувшин, вылить любой кувшин или перелить из одного в другой; цель — четыре литра в одном из кувшинов. Состояния и действия образуют граф из модуля 12, и решение головоломки — путь в этом графе. Поиск в ширину найдёт кратчайший путь, то есть наименьшее число действий.',
      '**Artificial intelligence**, or AI, is the field of computer science that builds programs for problems where a person needs ingenuity: finding a way, choosing a move in a game, recognising an object in a picture, understanding a phrase. It is the name of a field, not a promise that the program thinks like a person. Different AI problems are solved in different ways, and the first of them was search.\n\nIn the approach of **search in a state space** a problem is described by three things: what a state looks like, which actions turn one state into another and which state counts as the goal. For the jugs a state is a pair of numbers, how many litres are in each jug; there are six actions: fill either jug, empty either jug or pour from one into the other; the goal is four litres in one of the jugs. The states and actions form a graph of module 12, and the solution of the puzzle is a path in this graph. Breadth-first search finds the shortest path, that is, the smallest number of actions.',
      'explain'),
    text('pours-intro',
      'Напишите поиск. Каркас очереди и множества уже готов, как в модуле 12, а вам нужно перечислить шесть соседних состояний. Самое хитрое действие — переливание: из первого кувшина во второй уходит столько, сколько есть в первом, но не больше, чем осталось места во втором.',
      'Write the search. The skeleton of the queue and the set is ready, as in module 12, and you need to list the six neighbouring states. The trickiest action is pouring: as much goes from the first jug into the second as the first holds, but no more than the room left in the second.',
      'practice'),
    code('pours', POURS, { step: 'practice' }),
    text('pours-meaning',
      'Для кувшинов на 3 и 5 литров поиск находит шесть действий, а для кувшинов на 2 и 4 литра отвечает, что три литра отмерить нельзя: из чётных объёмов переливанием получаются только чётные. Программа ничего не знает о молоке и чётности, она обходит состояния, пока не найдёт цель или не исчерпает их все. Для задач с огромным числом состояний такой перебор не годится, и ИИ дополняет его эвристиками, как алгоритм A* в модуле 12, или учит программу на примерах, о чём следующий урок.',
      'For jugs of 3 and 5 litres the search finds six actions, and for jugs of 2 and 4 litres it answers that three litres cannot be measured: pouring between even volumes gives only even ones. The program knows nothing about milk or evenness; it walks through the states until it finds the goal or runs out of them. For problems with a huge number of states such a search does not work, and AI adds heuristics to it, as the A* algorithm in module 12 did, or teaches the program on examples, which is the subject of the next lesson.',
      'explain'),
    ...history('history',
      bi('Откуда взялся искусственный интеллект', 'Where artificial intelligence came from'),
      bi(
        'В 1950 году Алан Тьюринг в статье «Вычислительные машины и разум» предложил заменить вопрос «могут ли машины думать?» игрой в имитацию. Само название «искусственный интеллект» придумал Джон Маккарти для заявки на летний семинар в Дартмутском колледже, датированной 31 августа 1955 года.',
        'In 1950 Alan Turing, in the paper “Computing Machinery and Intelligence”, proposed to replace the question “can machines think?” with the imitation game. The very name “artificial intelligence” was coined by John McCarthy for a proposal of a summer workshop at Dartmouth College dated 31 August 1955.'),
      bi(
        'Статья Алана Тьюринга «Вычислительные машины и разум» вышла в октябре 1950 года в философском журнале Mind и начинается словами: «Я предлагаю рассмотреть вопрос: могут ли машины думать?» Тьюринг сразу заменяет этот расплывчатый вопрос игрой в имитацию: судья переписывается с двумя собеседниками, которых не видит, и пытается понять, кто из них кто, а одного из собеседников заменяет машина. Тьюринг спрашивает, будет ли судья ошибаться так же часто, как в той же игре между двумя людьми.\n\nПять лет спустя Джон Маккарти, Марвин Минский, Натаниэль Рочестер и Клод Шеннон подали заявку на летний семинар в Дартмутском колледже. Заявка датирована 31 августа 1955 года и начинается предложением провести летом 1956 года двухмесячное исследование искусственного интеллекта силами десяти человек. Музей истории компьютеров называет эту заявку местом, где Маккарти придумал название области.',
        'Alan Turing’s paper “Computing Machinery and Intelligence” appeared in October 1950 in the philosophy journal Mind and begins with the words: “I propose to consider the question, ‘Can machines think?’” Turing at once replaces this vague question with the imitation game: a judge exchanges messages with two partners he cannot see and tries to tell which is which, and a machine takes the place of one of them. Turing asks whether the judge will be wrong as often as in the same game played between two people.\n\nFive years later John McCarthy, Marvin Minsky, Nathaniel Rochester and Claude Shannon submitted a proposal for a summer workshop at Dartmouth College. The proposal is dated 31 August 1955 and begins by proposing a two-month, ten-man study of artificial intelligence in the summer of 1956. The Computer History Museum names this proposal as the place where McCarthy coined the name of the field.')),
    ...more(
      text('game-tree',
        'Поиск выбирает и ходы в играх. В игре двое, и соперник мешает, поэтому путь к выигрышу нельзя просто найти: нужно, чтобы он вёл к выигрышу при любых ответах соперника. **Дерево игры** содержит все продолжения партии, а правило минимакса оценивает его от концов: где ходит программа, она берёт лучшую для себя оценку детей, а где соперник — худшую для программы. Модель ниже показывает это на конце партии в крестики-нолики.',
        'Search also chooses moves in games. A game has two players, and the opponent gets in the way, so a path to a win cannot simply be found: it must lead to a win whatever the opponent answers. The **game tree** holds all continuations of a game, and the minimax rule scores it from the ends: where the program moves, it takes the best score of the children for itself, and where the opponent moves, the worst for the program. The model below shows this on the end of a tic-tac-toe game.',
        'look'),
      { id: 'gametree', kind: 'explainer', step: 'look', explainer: 'csintro.gametree' },
      text('wins-intro',
        'Напишите минимакс для игры со спичками. Здесь у позиции две оценки: выигрышная и проигрышная. Позиция выигрышная, если хотя бы один ход ведёт в позицию, проигрышную для соперника.',
        'Write minimax for the matches game. Here a position has two scores: winning and losing. A position is winning if at least one move leads into a position losing for the opponent.',
        'practice'),
      code('wins', WINS, { step: 'practice' }),
    ),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
