// Lesson 14.2 «Машина Тьюринга» (csintro.turing-machine): the
// Entscheidungsproblem of Hilbert and Ackermann (1928) and Turing's human
// computer, the machine of the tm engine with its table, diagram and the
// break (deleting a rule of the increment machine), the first machine of the
// 1936 paper, the increment machine of module 1 in full notation and two
// tasks: erase the tape, double a string of ones.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { history, howto, mcq, options, quiz, text } from '../shared';
import { DOUBLE, ERASE } from './machines';
import { R } from './refs';
import { tm, tmTask } from './tm';
import { uses } from './uses';

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m14.q2-rule', bi('Машина в состоянии `carry` видит на ленте `1`. В таблице для этой пары записано `{write: 0, L}`. Что она сделает?', 'The machine in the state `carry` sees `1` on the tape. The table says `{write: 0, L}` for this pair. What does it do?'),
    options(
      [bi('Запишет 0, сдвинется на клетку влево и останется в `carry`', 'Writes 0, moves one cell left and stays in `carry`'), bi('Правило говорит, что записать и куда сдвинуться, а раз новое состояние не названо, машина остаётся в прежнем.', 'The rule says what to write and where to move, and since no new state is named, the machine stays in the old one.')],
      [bi('Запишет 0 и остановится', 'Writes 0 and halts'), bi('Машина останавливается, только когда для пары нет правила, а здесь оно есть.', 'The machine halts only when there is no rule for the pair, and here there is one.')],
      [bi('Сдвинется влево, не меняя ленту', 'Moves left without changing the tape'), bi('Часть правила `write: 0` меняет символ в клетке под головкой, и только после этого головка сдвигается.', '`write: 0` changes the symbol in the cell under the head before the move.')],
    ), { concepts: ['csintro.transition-table', 'csintro.head'] }),
  mcq('csintro.m14.q2-config', bi('Что нужно знать о машине Тьюринга в некоторый момент, чтобы продолжить её работу с этого места?', 'What do you need to know about a Turing machine at some moment to continue its run from that point?'),
    options(
      [bi('Содержимое ленты, положение головки и текущее состояние', 'The contents of the tape, the position of the head and the current state'), bi('Эти три части вместе называют конфигурацией: таблица переходов не меняется, а всё остальное, от чего зависит работа машины, входит в них.', 'These three parts together are called the configuration: the transition table does not change, and everything else the run depends on is in them.')],
      [bi('Только текущее состояние', 'Only the current state'), bi('Одного состояния хватает конечному автомату, а машина Тьюринга хранит данные на ленте, и без них продолжить работу нельзя.', 'That holds for a finite automaton, while a Turing machine keeps its data on the tape, and without it the run cannot continue.')],
      [bi('Сколько шагов она уже сделала', 'How many steps it has already made'), bi('Число шагов на дальнейшую работу не влияет: следующий шаг зависит только от состояния и символа под головкой.', 'The number of steps does not affect the rest of the run: the next step depends only on the state and the symbol under the head.')],
    ), { concepts: ['csintro.configuration'] }),
  mcq('csintro.m14.q2-why', bi('Зачем Тьюрингу понадобилось точное определение механической процедуры?', 'Why did Turing need a precise definition of a mechanical procedure?'),
    options(
      [bi('Чтобы доказать, что процедуры, которую искали Гильберт и Аккерман, нет: для этого нужно говорить обо всех процедурах сразу', 'To prove that the procedure Hilbert and Ackermann were looking for does not exist: for that one has to speak about all procedures at once'), bi('Показать, что процедура есть, можно, предъявив её. Чтобы показать, что её нет, нужно точно знать, что считается процедурой.', 'To show that a procedure exists, it is enough to present one. To show that none exists, one has to know exactly what counts as a procedure.')],
      [bi('Чтобы построить первый электронный компьютер', 'To build the first electronic computer'), bi('В 1936 году статья была чисто математической; электронные машины появились позже, хотя идеи Тьюринга на них повлияли.', 'In 1936 the paper was purely mathematical; electronic machines came later, though Turing’s ideas influenced them.')],
      [bi('Чтобы ускорить вычисления людей-вычислителей', 'To speed up the work of human computers'), bi('Машина Тьюринга нарочно медленная и простая: она нужна для рассуждений, а не для скорости.', 'The Turing machine is deliberately slow and simple: it serves reasoning, not speed.')],
    ), { concepts: ['csintro.turing-machine', 'csintro.formal-model'] }),
];

export const L2: Lesson = {
  id: 'csintro.turing-machine',
  block: 'csintro',
  title: bi('Машина Тьюринга', 'The Turing machine'),
  summary: bi(
    'Конечному автомату не хватило памяти. Урок рассказывает, как Алан Тьюринг в 1936 году описал машину, у которой есть бесконечная лента, и зачем ему это понадобилось. Вы запустите его первую машину, вернётесь к прибавлению единицы из модуля 1 в полной записи, сломаете её, удалив правило, и напишете две машины сами.',
    'The finite automaton did not have enough memory. The lesson tells how Alan Turing in 1936 described a machine with an infinite tape and why he needed it. You will run his first machine, return to adding one from module 1 in full notation, break it by deleting a rule and write two machines yourself.'),
  introduces: ['csintro.turing-machine', 'csintro.tape', 'csintro.head', 'csintro.transition-table', 'csintro.halt', 'csintro.configuration'],
  uses: uses('finite-automaton', 'state', 'transition', 'formal-model', 'algorithm', 'binary', 'binary-addition', 'carry'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.turing1936, R.sepDecision, R.sepTuring, R.turingScrapbook, R.turingBirth], en: [R.turing1936, R.sepDecision, R.sepTuring, R.turingScrapbook, R.turingBirth] },
  sections: [
    text('hook',
      'Автомат из прошлого урока не справился с проверкой скобок, потому что ему негде было вести счёт. Дадим машине память, но самую простую, какую можно придумать: полосу бумаги, разбитую на клетки, по которой можно ходить влево и вправо, читая и записывая по одному символу. Окажется, что этого достаточно, чтобы вычислить всё, что вычисляет любой компьютер. Но сначала расскажем, откуда взялась такая машина.',
      'The automaton of the previous lesson could not check brackets because it had nowhere to keep count. Let us give the machine memory, but the simplest memory one can think of: a strip of paper divided into cells, along which the machine can move left and right, reading and writing one symbol at a time. It will turn out that this is enough to compute everything any computer computes. But first, let us see where such a machine came from.',
      'hook'),
    ...history('history',
      bi('Человек с карандашом', 'A person with a pencil'),
      bi(
        'В 1928 году Давид Гильберт и Вильгельм Аккерман спросили, есть ли механическая процедура, которая для любой формулы логики решает, общезначима ли она. Чтобы ответить «нет», нужно было точно определить, что такое механическая процедура. Двадцатитрёхлетний Алан Тьюринг определил её через человека, который считает по правилам с карандашом и бумагой, и получил машину; его статья поступила в журнал 28 мая 1936 года.',
        'In 1928 David Hilbert and Wilhelm Ackermann asked whether there is a mechanical procedure that decides for any formula of logic whether it is valid. To answer “no”, one had to define precisely what a mechanical procedure is. The twenty-three-year-old Alan Turing defined it through a person computing by rules with a pencil and paper and obtained a machine; his paper reached the journal on 28 May 1936.'),
      bi(
        'В 1928 году вышла книга Давида Гильберта и Вильгельма Аккермана «Основы теоретической логики». Среди прочего авторы спрашивали, существует ли процедура, которая по любой формуле логики первого порядка за конечное число шагов узнаёт, общезначима ли она, то есть истинна ли при любом толковании входящих в неё символов. Гильберт и Аккерман назвали это главной задачей математической логики, а по-немецки она осталась в истории как Entscheidungsproblem, проблема разрешения. Если бы такая процедура нашлась, многие математические вопросы можно было бы решать, не придумывая доказательств, а механически проверяя формулы.\n\nОтвет оказался отрицательным, но, чтобы его получить, сначала нужно было понять, о чём идёт речь. Чтобы доказать, что процедура есть, достаточно предъявить её. Доказать, что её нет, можно, только если точно знаешь, что считается процедурой, и умеешь говорить обо всех процедурах сразу. Это и сделал молодой английский математик Алан Тьюринг. В статье «О вычислимых числах, с приложением к проблеме разрешения» он рассуждал о человеке-вычислителе, который считает с карандашом и бумагой. Такой человек видит за раз ограниченное число клеток, находится в одном из конечного числа состояний ума и на каждом шаге может изменить символ, перевести взгляд на соседнюю клетку и перейти в другое состояние. Отбросив всё лишнее, Тьюринг получил машину с лентой, головкой и таблицей правил.\n\nСтатья поступила в Proceedings of the London Mathematical Society 28 мая 1936 года, когда Тьюрингу было двадцать три года, и вышла в 42-м томе второй серии журнала; поправки к ней напечатали в 1937 году. Осенью 1936 года Тьюринг уехал учиться в Принстонский университет. Чем закончилась история с проблемой разрешения, вы узнаете в следующем модуле.',
        'In 1928 David Hilbert and Wilhelm Ackermann published the book “Principles of Theoretical Logic”. Among other things the authors asked whether there is a procedure that, given any formula of first-order logic, finds out in a finite number of steps whether it is valid, that is, true under every interpretation of its symbols. Hilbert and Ackermann called this the main problem of mathematical logic, and it went down in history under its German name, the Entscheidungsproblem. Had such a procedure been found, many mathematical questions could have been settled not by inventing proofs but by checking formulas mechanically.\n\nThe answer turned out to be negative, but to obtain it, one first had to understand what exactly was being asked. To prove that a procedure exists, it is enough to present one. To prove that none exists, one must know exactly what counts as a procedure and be able to speak about all procedures at once. This is what the young English mathematician Alan Turing did. In the paper “On Computable Numbers, with an Application to the Entscheidungsproblem” he reasoned about a human computer working with a pencil and paper. Such a person sees a limited number of cells at a time, is in one of a finite number of states of mind and at each step can change a symbol, shift attention to a neighbouring cell and move into another state. Discarding everything else, Turing obtained a machine with a tape, a head and a table of rules.\n\nThe paper reached the Proceedings of the London Mathematical Society on 28 May 1936, when Turing was twenty-three, and appeared in volume 42 of the journal’s second series; a correction was printed in 1937. In the autumn of 1936 Turing left to study at Princeton University. How the story of the Entscheidungsproblem ended, you will learn in the next module.')),
    text('machine',
      'Так выглядит **машина Тьюринга**. У неё есть **лента**, бесконечная в обе стороны полоса клеток, и в каждой клетке записан один символ или пусто. Над одной клеткой стоит **головка**: она читает символ в этой клетке, может записать вместо него другой и сдвинуться на клетку влево или вправо. И у машины есть конечный набор состояний, как у автомата. Программой машины служит **таблица переходов**: для каждой пары «состояние и прочитанный символ» в ней сказано, что записать, куда сдвинуться и в какое состояние перейти. Если для текущей пары правила нет, наступает **остановка**: машина заканчивает работу, и её ответом служит то, что осталось на ленте.\n\nЧтобы знать о машине всё в какой-то момент, достаточно трёх вещей: содержимого ленты, положения головки и текущего состояния. Эти три вещи вместе называют **конфигурацией**. Таблица не меняется, поэтому по конфигурации можно продолжить работу машины с любого места, как по записанной позиции можно продолжить шахматную партию.',
      'This is what a **Turing machine** looks like. It has a **tape**, a strip of cells infinite in both directions, and each cell holds one symbol or is blank. Over one cell stands the **head**: it reads the symbol in that cell, can write another in its place and move one cell left or right. And the machine has a finite set of states, like an automaton. The program of the machine is its **transition table**: for each pair of state and symbol read it says what to write, where to move and which state to enter. If there is no rule for the current pair, the machine comes to a **halt**: it finishes its run, and its answer is what is left on the tape.\n\nEverything you need to know about the machine at a given moment is the contents of the tape, the position of the head and the current state. Together these three things are called a **configuration**. The table does not change, so from a configuration the machine’s run can be continued from any point, just as a chess game can be continued from a recorded position.',
      'explain'),
    text('turing-intro',
      'Начнём с первой машины из статьи 1936 года. Тьюринг записал её таблицу из четырёх строк с состояниями b, c, e и f; у нас готические буквы заменены латинскими, а таблица та же. Предскажите, что машина напишет на пустой ленте, а потом пройдите десять шагов.',
      'Let us start with the first machine of the 1936 paper. Turing wrote down its table of four rows with the states b, c, e and f; here the gothic letters are replaced with Latin ones, and the table is the same. Predict what the machine will write on a blank tape, then go through ten steps.',
      'look'),
    howto('machine-howto',
      'Кнопка «Шаг» выполняет одно правило: оно подсвечивается в таблице и на диаграмме, а подпись над лентой пересказывает его полным предложением. Кнопка «Назад» отменяет шаг, ползунок задаёт скорость, кнопки «Пуск» и «Пауза» запускают и останавливают анимацию, а кнопка «До остановки» прогоняет машину без анимации. Лента прокручивается вслед за головкой, а счётчики внизу показывают, сколько сделано шагов и на скольких клетках побывала головка.',
      'The Step button executes one rule: it lights up in the table and on the diagram, and the caption above the tape retells it in a full sentence. Back undoes a step, the slider sets the speed, Run and Pause start and stop the animation, and Run to halt runs the machine without animation. The tape scrolls after the head, and below are counters of the steps and of the cells the head has visited.'),
    tm('turing', { machine: 'turing-1936', edit: false, title: bi('Первая машина Тьюринга, 1936 год', 'Turing’s first machine, 1936') }),
    text('turing-meaning',
      'Машина печатает 0 и 1 через клетку и никогда не останавливается: у каждого её состояния есть правило для пустой клетки, а других клеток она не встречает. Тьюринг и хотел такую машину, потому что в его статье машина вычисляет бесконечную двоичную дробь, цифру за цифрой, и в этом случае получается дробь 0,010101… Для нас важнее другое: таблица из четырёх строк уже полностью определяет, что будет происходить, и никакого понимания от машины не требуется.',
      'The machine prints 0 and 1 on every other cell and never halts: each of its states has a rule for a blank cell, and it meets no other cells. Turing wanted exactly such a machine, because in his paper a machine computes an infinite binary fraction digit by digit, in this case the fraction 0.010101… For us something else matters more: a table of four rows already determines completely what will happen, and no understanding is required of the machine.',
      'explain'),
    text('increment-intro',
      'Вторая машина вам знакома: она прибавляет единицу к двоичному числу, как вы делали в модуле 1. Состояние `scan` бежит вправо до конца числа, `carry` идёт обратно, превращая единицы в нули, пока не найдёт нуль или пустую клетку, а `done` служит конечным состоянием, для которого правил нет. Прогоните её на числе 1011 и посчитайте шаги. Затем сломайте машину: удалите крестиком правило `carry` для пустой клетки и подайте число 111.',
      'The second machine is familiar: it adds one to a binary number, as you did in module 1. The state `scan` runs right to the end of the number, `carry` goes back turning ones into zeros until it finds a zero or a blank cell, and `done` is a final state without rules. Run it on the number 1011 and count the steps. Then break it: use the cross to delete the rule of `carry` for a blank cell and give it the number 111.',
      'look'),
    tm('increment', { machine: 'increment', inputs: ['1011', '111', '0'], title: bi('Прибавить единицу к двоичному числу', 'Add one to a binary number') }),
    text('increment-meaning',
      'На числе 1011 машина делает восемь шагов и оставляет на ленте 1100. Без удалённого правила число 111 ломает её: `carry` превращает все три единицы в нули, приходит к пустой клетке слева от числа, и для пары (`carry`, пусто) правила нет. Машина останавливается, не дойдя до `done`, а на ленте остаётся 000. Так выглядит самая частая ошибка в таблицах переходов: автор забыл один из случаев. Машина не догадывается, что имелось в виду, она делает только то, что записано.',
      'On the number 1011 the machine makes eight steps and leaves 1100 on the tape. Without the deleted rule the number 111 breaks it: `carry` turns all three ones into zeros, reaches the blank cell to the left of the number, and there is no rule for the pair (`carry`, blank). The machine stops without reaching `done`, and 000 is left on the tape. This is what the most common mistake in transition tables looks like: the author forgot a case. The machine does not guess what was meant; it does only what is written.',
      'explain'),
    text('tasks-intro',
      'Теперь две машины напишете вы сами. Первая стирает с ленты двоичное число, оставляя пустую ленту, и останавливается в конечном состоянии. Вторая получает строку единиц и удваивает её: из 111 должно получиться 111111. Для удвоения придумайте, как отмечать уже скопированные единицы: машина может писать на ленту и другие символы, если в конце уберёт их.',
      'Now you write two machines yourself. The first erases a binary number from the tape, leaving the tape blank, and halts in a final state. The second gets a string of ones and doubles it: 111 must become 111111. For doubling, think of a way to mark the ones already copied: the machine may write other symbols on the tape too, as long as it removes them at the end.',
      'practice'),
    tmTask('erase', ERASE, {
      title: bi('Задача: стереть ленту', 'Task: erase the tape'),
      prompt: bi('Допишите машину так, чтобы она стёрла двоичное число и остановилась в состоянии `done` на пустой ленте.', 'Complete the machine so that it erases the binary number and halts in the state `done` on a blank tape.'),
      inputs: ['1011', '0', ''],
    }),
    tmTask('double', DOUBLE, {
      title: bi('Задача: удвоить строку единиц', 'Task: double a string of ones'),
      prompt: bi('Напишите машину, которая из n единиц делает 2n единиц подряд и останавливается в конечном состоянии. Проверка подаст строки до девяти единиц и пустую строку; посторонних символов на ленте после остановки быть не должно.', 'Write a machine that turns n ones into 2n ones in a row and halts in a final state. The check gives it strings of up to nine ones and the empty string; no other symbols may be left on the tape after the halt.'),
      inputs: ['111', '1', ''],
    }),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
