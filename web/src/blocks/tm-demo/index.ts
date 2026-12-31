// A hidden showcase of the Turing machine engine (engine/tm): Turing's first
// machine from the 1936 paper, binary increment, a task with test tapes, a
// finite automaton, the universal machine executing another machine from
// its tape, and the busy beaver champions. It is not on the route map; the
// intro course builds its own lessons on the same widget. Open it at
// /ru/lesson/tm-demo.tour or /en/lesson/tm-demo.tour.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';
import type { TmWidgetProps } from '../../engine/tm/widget';
import { AB_STARTER, AB_TASK, ADD_STARTER, ADD_TASK } from './tasks';

const sources: Sources = {
  en: [
    { title: 'A. M. Turing. On Computable Numbers, with an Application to the Entscheidungsproblem. Proc. London Math. Soc. (2) 42 (1936), pp. 230–265', url: 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf' },
    { title: 'Turing Machines — Stanford Encyclopedia of Philosophy', url: 'https://plato.stanford.edu/entries/turing-machine/' },
    { title: 'Busy beaver champions — bbchallenge wiki', url: 'https://wiki.bbchallenge.org/wiki/Champions' },
    { title: 'turingmachine.io, the visual simulator whose text format this engine reads', url: 'https://turingmachine.io/' },
  ],
  ru: [
    { title: 'A. M. Turing. On Computable Numbers, with an Application to the Entscheidungsproblem (1936), англ.', url: 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf' },
    { title: 'Машина Тьюринга — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9C%D0%B0%D1%88%D0%B8%D0%BD%D0%B0_%D0%A2%D1%8C%D1%8E%D1%80%D0%B8%D0%BD%D0%B3%D0%B0' },
    { title: 'Чемпионы задачи о трудолюбивом бобре — вики bbchallenge, англ.', url: 'https://wiki.bbchallenge.org/wiki/Champions' },
    { title: 'turingmachine.io — наглядный симулятор, текстовый формат которого читает этот движок, англ.', url: 'https://turingmachine.io/' },
  ],
};

const lesson: Lesson = {
  id: 'tm-demo.tour',
  block: 'tm-demo',
  title: bi('Витрина машины Тьюринга: от таблицы 1936 года до трудолюбивого бобра', 'Turing machine showcase: from the table of 1936 to the busy beaver'),
  summary: bi('Скрытый урок ядра: лента, головка и таблица переходов, конечный автомат, универсальная машина и чемпионы задачи о трудолюбивом бобре.', 'A hidden lesson of the core: the tape, the head and the transition table, a finite automaton, the universal machine and the busy beaver champions.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  sources,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      body: bi(
        'Машина Тьюринга состоит из бесконечной в обе стороны ленты, головки, которая видит одну клетку, и таблицы правил. Каждое правило говорит, что делать, когда машина находится в таком-то состоянии и видит такой-то символ: какой символ написать, куда сдвинуть головку и в какое состояние перейти. Если подходящего правила нет, машина останавливается.\n\nПервую машину Алан Тьюринг описал в статье «О вычислимых числах», которую журнал получил 28 мая 1936 года. У неё четыре состояния, b, c, e и f, и она бесконечно печатает через клетку 0 и 1. Ниже эта таблица записана в нашем формате без изменений, только готические буквы заменены латинскими.',
        'A Turing machine consists of a tape infinite in both directions, a head that sees one cell, and a table of rules. Each rule says what to do when the machine is in a given state and sees a given symbol: which symbol to write, where to move the head and which state to go to. If no rule fits, the machine halts.\n\nAlan Turing described the first machine in his paper “On Computable Numbers”, which the journal received on 28 May 1936. It has four states, b, c, e and f, and it prints 0 and 1 on every other cell forever. Below, that table is written in our format unchanged, except that the gothic letters are replaced with Latin ones.',
      ),
    },
    {
      id: 'howto',
      kind: 'text',
      role: 'howto',
      title: bi('Как пользоваться машиной', 'How to use the machine'),
      body: bi(
        'Кнопка «Шаг» выполняет одно правило, и подпись над лентой объясняет его целым предложением, а использованное правило подсвечивается в таблице и на диаграмме. Кнопка «Назад» возвращает машину на шаг назад. Ползунок задаёт скорость от одного до тысячи шагов в секунду, а кнопка «До остановки» прогоняет машину без анимации. Таблицу можно править прямо в ячейках, удалять правила крестиком или переписать текст машины и нажать «Применить текст»: таблица, диаграмма и текст всегда показывают одну и ту же машину.',
        'The Step button executes one rule, the caption above the tape explains it in a full sentence, and the rule used lights up in the table and on the diagram. The Back button returns the machine one step back. The slider sets the speed from one to a thousand steps per second, and Run to halt runs the machine without animation. The table can be edited right in its cells, rules can be deleted with the cross, or the text of the machine can be rewritten and applied with Apply the text: the table, the diagram and the text always show the same machine.',
      ),
    },
    {
      id: 'turing',
      kind: 'widget',
      widget: 'tm',
      props: { id: 'turing', machine: 'turing-1936', edit: false, title: bi('Первая машина Тьюринга, 1936 год', 'Turing’s first machine, 1936') } satisfies TmWidgetProps,
    },
    {
      id: 'increment',
      kind: 'widget',
      widget: 'tm',
      props: { id: 'increment', machine: 'increment', inputs: ['1011', '111', '0', ''], title: bi('Прибавить единицу к двоичному числу', 'Add one to a binary number') } satisfies TmWidgetProps,
    },
    {
      id: 'add',
      kind: 'widget',
      step: 'practice',
      widget: 'tm',
      props: {
        id: 'unary-add',
        source: ADD_STARTER,
        title: bi('Задача: сложение в унарной записи', 'Task: addition in unary notation'),
        prompt: bi('Число n записано на ленте n единицами, а два числа разделены плюсом: 11+1 означает 2 + 1. Допишите машину так, чтобы после остановки на ленте осталась только сумма, например 111, а машина остановилась в состоянии без правил. Проверка прогоняет машину на нескольких лентах, часть из которых выбрана случайно.', 'The number n is written on the tape as n ones, and two numbers are separated by a plus: 11+1 means 2 + 1. Complete the machine so that after it halts only the sum is left on the tape, such as 111, and the machine halts in a state without rules. The check runs the machine on several tapes, some of them chosen at random.'),
        inputs: ['11+1', '+11', '+'],
        task: ADD_TASK,
      } satisfies TmWidgetProps,
    },
    {
      id: 'dfa-text',
      kind: 'text',
      body: bi(
        'Конечный автомат похож на машину Тьюринга, у которой головка умеет только читать и только двигаться вправо. Он читает строку один раз от начала до конца, а ответ даёт состояние, в котором он оказался: строка принята, если это состояние принимающее. Принимающие состояния на диаграмме обведены двойным кругом.',
        'A finite automaton resembles a Turing machine whose head can only read and only move right. It reads the string once from start to end, and the answer is the state it ends up in: the string is accepted if that state is accepting. Accepting states are drawn with a double circle on the diagram.',
      ),
    },
    {
      id: 'dfa',
      kind: 'widget',
      step: 'practice',
      widget: 'tm',
      props: {
        id: 'dfa-ab',
        mode: 'dfa',
        source: AB_STARTER,
        title: bi('Задача: строки, в которых встречается ab', 'Task: strings that contain ab'),
        prompt: bi('Постройте автомат над буквами a и b, который принимает строку, если в ней где-нибудь подряд стоят a и b, и отвергает все остальные строки.', 'Build an automaton over the letters a and b that accepts a string if a and b stand next to each other somewhere in it and rejects every other string.'),
        inputs: ['bab', 'ba', 'aab', ''],
        task: AB_TASK,
      } satisfies TmWidgetProps,
    },
    {
      id: 'utm-text',
      kind: 'text',
      body: bi(
        'Таблицу любой машины можно записать символами на ленту. Универсальная машина читает такую запись вместе со входом и делает то же, что делала бы записанная машина. В нашей записи правила каждого состояния собраны в группу, правило задаёт символ, сдвиг и номер следующего состояния, записанный единицами, а клетка под головкой моделируемой машины помечена заглавной буквой. Нижняя лента ниже настоящая, а верхняя восстановлена из её данных. Кнопка «Шаг моделируемой машины» выполняет столько шагов универсальной машины, сколько нужно для одного шага моделируемой.',
        'The table of any machine can be written in symbols on a tape. The universal machine reads such a record together with the input and does what the recorded machine would do. In our record the rules of each state form a group, a rule gives the symbol, the move and the number of the next state written in ones, and the cell under the head of the simulated machine is marked with a capital letter. The lower tape below is the real one, and the upper one is read back from its data. The Step of the simulated machine button executes as many steps of the universal machine as one step of the simulated machine needs.',
      ),
    },
    {
      id: 'utm',
      kind: 'widget',
      widget: 'tm',
      props: { id: 'utm', mode: 'utm', simulate: ['increment', 'bb2', 'turing-1936'], title: bi('Универсальная машина', 'The universal machine') } satisfies TmWidgetProps,
    },
    {
      id: 'beaver-text',
      kind: 'text',
      body: bi(
        'Трудолюбивый бобр — это машина с n состояниями и двумя символами, которая на пустой ленте работает дольше всех остальных таких машин и всё-таки останавливается. Задачу поставил Тибор Радо в 1962 году. Для пяти состояний рекорд в 47 176 870 шагов принадлежит машине, которую нашли Хайнер Марксен и Юрген Бунтрок в 1989 году, а в 2024 году участники проекта bbchallenge доказали, что дольше не работает ни одна машина с пятью состояниями. Ниже чемпионы для двух, трёх, четырёх и пяти состояний; машина с пятью состояниями работает в отдельном потоке и не останавливает страницу.',
        'A busy beaver is a machine with n states and two symbols that runs longer on a blank tape than any other such machine and still halts. Tibor Radó posed the problem in 1962. For five states the record of 47,176,870 steps belongs to a machine found by Heiner Marxen and Jürgen Buntrock in 1989, and in 2024 the participants of the bbchallenge project proved that no machine with five states runs longer. Below are the champions for two, three, four and five states; the machine with five states runs in a separate thread and does not freeze the page.',
      ),
    },
    {
      id: 'beaver',
      kind: 'widget',
      widget: 'tm',
      props: { id: 'beaver', mode: 'beaver', title: bi('Трудолюбивые бобры', 'Busy beavers') } satisfies TmWidgetProps,
    },
  ],
};

const block: Block = {
  id: 'tm-demo',
  order: 903,
  hidden: true,
  title: bi('Витрина машины Тьюринга', 'Turing machine showcase'),
  summary: bi('Скрытый блок ядра платформы: машины Тьюринга, конечные автоматы, универсальная машина и трудолюбивые бобры.', 'A hidden block of the platform core: Turing machines, finite automata, the universal machine and busy beavers.'),
  checklistStep: null,
  levels: {
    beginner: bi('Не слышал о машине Тьюринга', 'Has not heard of the Turing machine'),
    intermediate: bi('Знает, что такое алгоритм', 'Knows what an algorithm is'),
    experienced: bi('Изучал теорию вычислений', 'Has studied the theory of computation'),
  },
  hours: { beginner: 0.8, intermediate: 0.6, experienced: 0.4 },
  lessons: ['tm-demo.tour'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson] });
