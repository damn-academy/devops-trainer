// Lesson 14.1 «Конечный автомат» (csintro.finite-automaton): the formal
// model, the turnstile of the depot as an automaton with two states, the
// automaton widget of the tm engine with the two tasks of the plan (an even
// number of ones, a string ending in 01), the limit of automata (balanced
// brackets need a counter of any size) and, for the curious, regular
// expressions of the module `re`.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, more, options, quiz, text, type CsTask } from '../shared';
import { DFA_01, DFA_EVEN } from './machines';
import { R } from './refs';
import { tm, tmTask } from './tm';
import { uses } from './uses';

export const RE_PLAY: CsTask = {
  id: 'csintro-m14-re',
  title: bi('Автомат внутри модуля re', 'An automaton inside the module re'),
  prompt: bi(
    'Модуль `re` проверяет строки по шаблонам, которые называют регулярными выражениями. Шаблон `[01]*01` описывает те же строки, что и ваш второй автомат: сколько угодно нулей и единиц, а в конце 01. Запустите программу, затем замените шаблон на `0*(10*10*)*`, который описывает строки с чётным числом единиц, и сравните ответы с первым автоматом.',
    'The module `re` checks strings against patterns called regular expressions. The pattern `[01]*01` describes the same strings as your second automaton: any number of zeros and ones followed by 01. Run the program, then replace the pattern with `0*(10*10*)*`, which describes the strings with an even number of ones, and compare the answers with the first automaton.',
  ),
  starter: 'import re\n\npattern = "[01]*01"\nfor s in ["01", "1101", "10", "", "0110"]:\n    print(repr(s), re.fullmatch(pattern, s) is not None)\n',
  trace: false,
};

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m14.q1-trace', bi('Автомат турникета начинает в состоянии «закрыт». Жетон (`c`) переводит его в «открыт» из любого состояния, а проход (`p`) переводит его в «закрыт». В каком состоянии он окажется, прочитав строку `cpcc`?', 'The turnstile automaton starts in the state “locked”. A coin (`c`) moves it to “unlocked” from any state, and a push (`p`) to “locked”. Which state is it in after reading the string `cpcc`?'),
    options(
      [bi('«Открыт»', '“Unlocked”'), bi('c открывает, p закрывает, c снова открывает, а второй c оставляет турникет открытым: состояние зависит только от последнего символа.', 'c unlocks, p locks, c unlocks again, and the second c leaves the turnstile unlocked: the state depends only on the last symbol.')],
      [bi('«Закрыт»', '“Locked”'), bi('Турникет закрывает только проход, а строка кончается жетоном.', 'Only a push locks it, and the string ends with a coin.')],
      [bi('Автомат запомнит, что опущено три жетона', 'The automaton remembers that three coins were inserted'), bi('Кроме текущего состояния, у автомата нет памяти, а состояний у турникета всего два.', 'The automaton has no memory besides its current state, and the turnstile has only two states.')],
    ), { concepts: ['csintro.finite-automaton', 'csintro.state', 'csintro.transition'] }),
  mcq('csintro.m14.q1-limit', bi('Почему никакой конечный автомат не может проверить, что в строке из `(` и `)` скобки сбалансированы?', 'Why can no finite automaton check that the brackets in a string of `(` and `)` are balanced?'),
    options(
      [bi('Ему нужно помнить, сколько скобок открыто, а это число может быть больше числа его состояний', 'It would have to remember how many brackets are open, and that number can exceed the number of its states'), bi('Верно. Автомат с k состояниями, читая k + 1 открывающих скобок подряд, дважды попадёт в одно и то же состояние и дальше не отличит два разных количества открытых скобок.', 'Right. An automaton with k states, reading k + 1 opening brackets in a row, enters some state twice and from then on cannot tell two different counts of open brackets apart.')],
      [bi('Он не умеет читать символ `)`', 'It cannot read the symbol `)`'), bi('Алфавитом автомата может быть любой конечный набор символов, и скобки в такой набор входят.', 'The alphabet of an automaton can be any finite set of symbols, and the brackets belong to that set.')],
      [bi('Строка может оказаться пустой', 'The string may be empty'), bi('Пустую строку автомат принимает или отвергает по тому, принимающее ли у него начальное состояние, и проверять скобки это не мешает.', 'The automaton accepts or rejects the empty string depending on whether its start state is accepting, and that does not stop it from checking brackets.')],
    ), { concepts: ['csintro.finite-automaton', 'csintro.accept-reject'] }),
  mcq('csintro.m14.q1-accept', bi('Автомат «чётное число единиц» из урока прочитал строку `10101`. Что он ответит?', 'The automaton “an even number of ones” from the lesson has read the string `10101`. What does it answer?'),
    options(
      [bi('Отвергнет: единиц три, и чтение кончилось в состоянии «нечётно»', 'It rejects: there are three ones, and reading ends in the state “odd”'), bi('Каждая единица переключает состояние, а нули его не меняют. Три переключения из «чётно» дают «нечётно».', 'Each one switches the state, and zeros leave it unchanged. Three switches from “even” give “odd”.')],
      [bi('Примет: в строке пять символов', 'It accepts: the string has five symbols'), bi('Автомат следит за числом единиц, а не за длиной строки.', 'The automaton follows the number of ones, not the length of the string.')],
      [bi('Застрянет, потому что строка кончается единицей', 'It gets stuck because the string ends with a one'), bi('У автомата есть переход по каждому символу из каждого состояния; ответ даёт состояние после последнего символа.', 'The automaton has a transition on every symbol from every state; the answer is the state after the last symbol.')],
    ), { concepts: ['csintro.accept-reject', 'csintro.state'] }),
];

export const L1: Lesson = {
  id: 'csintro.finite-automaton',
  block: 'csintro',
  title: bi('Конечный автомат', 'The finite automaton'),
  summary: bi(
    'В модуле 1 вы исполняли правила на ленте, не задумываясь, что такое правило и что такое машина. Этот урок начинает разговор всерьёз с самой простой машины, конечного автомата: у него есть только состояния и переходы между ними. Вы проследите автомат турникета, построите два автомата сами и увидите задачу, которую автомат решить не может.',
    'In module 1 you carried out rules on a tape without asking what a rule or a machine is. This lesson starts the serious conversation with the simplest machine, the finite automaton, which has nothing but states and transitions between them. You will trace the automaton of a turnstile, build two automata yourself and see a problem an automaton cannot solve.'),
  introduces: ['csintro.formal-model', 'csintro.finite-automaton', 'csintro.state', 'csintro.transition', 'csintro.accept-reject', 'csintro.regular-language'],
  uses: uses('algorithm', 'computation', 'string', 'while-loop', 'binary', 'program-state'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.sepTuring, R.kleene1956, R.pyRe], en: [R.sepTuring, R.kleene1956, R.pyRe] },
  sections: [
    text('hook',
      'В модуле 1 вы прибавляли единицу к двоичному числу, двигаясь по ленте и исполняя правила, а в модуле 5 считали пассажиров у турникета трамвайного депо. Теперь поставим вопрос, с которого начинается теория вычислений: какая самая простая машина способна вычислить всё, что вычисляет ноутбук? Чтобы на него ответить, сначала нужно договориться, что такое машина, и описать её так точно, чтобы о ней можно было рассуждать и доказывать. Такое описание называют **формальной моделью**. Начнём с модели, у которой почти ничего нет.',
      'In module 1 you added one to a binary number by moving along a tape and carrying out rules, and in module 5 you counted passengers at the turnstile of the tram depot. Now let us ask the question with which the theory of computation begins: what is the simplest machine that can compute everything a laptop computes? To answer it, we first need to agree what a machine is and describe it so precisely that we can reason about it and prove things. Such a description is called a **formal model**. Let us start with a model that has almost nothing.',
      'hook'),
    text('automaton',
      'Механизм турникета знает о мире одно: закрыт он или открыт. Это его **состояния**. Жетон переводит турникет в состояние «открыт», а проход переводит его в «закрыт», и такие правила называют **переходами**: из какого состояния по какому событию машина попадает в какое. Если записать события символами, `c` для жетона и `p` для прохода, то вечер турникета превращается в строку вроде `cpcpp`, а механизм читает её по символу и после каждого символа переходит в новое состояние.\n\nМашина, которая устроена так, называется **конечным автоматом**: у неё конечный набор состояний, одно из них начальное, и переходы по каждому символу из каждого состояния, и больше у неё ничего нет. Автомат не может записать число, вернуться назад по строке или заглянуть вперёд, и всё, что он знает о прочитанном, умещается в одно текущее состояние. Часть состояний объявляют принимающими: если строка дочитана в принимающем состоянии, автомат её принимает, а иначе отвергает. Так любой автомат отвечает «да» или «нет» на вопрос о строке.',
      'The mechanism of a turnstile knows one thing about the world: whether it is locked or unlocked. These are its **states**. A coin moves the turnstile into the state “unlocked”, and a push into “locked”; such rules are called **transitions**: from which state, on which event, the machine moves into which state. If we write the events as symbols, `c` for a coin and `p` for a push, an evening of the turnstile becomes a string such as `cpcpp`, and the mechanism reads it symbol by symbol, moving into a new state after each one.\n\nA machine built this way is called a **finite automaton**: it has a finite set of states, one of them the start state, and a transition on every symbol from every state. It has nothing else. An automaton cannot write down a number, go back along the string or look ahead, and everything it knows about what it has read fits into its one current state. Some states are declared accepting. If the string has been read to the end in an accepting state, the automaton accepts it, otherwise it rejects it, and in this way every automaton answers yes or no to a question about a string.',
      'explain'),
    text('turnstile-intro',
      'Ниже автомат турникета. Подайте ему строку `cpcpp`, пройдите её по шагам и следите за подсвеченным состоянием на диаграмме: подсветка переходит по стрелке, подписанной прочитанным символом. Затем подайте строку `ppp` и предскажите, в каком состоянии окажется автомат.',
      'Below is the turnstile automaton. Give it the string `cpcpp`, step through it and watch the highlighted state on the diagram: the highlight moves along the arrow labelled with the symbol read. Then give it the string `ppp` and predict which state the automaton will end up in.',
      'look'),
    howto('turnstile-howto',
      'Выберите строку кнопкой под лентой или впишите свою в поле «Вход на ленте» и нажмите «Поставить на ленту». Кнопка «Шаг» читает один символ, а подпись над лентой говорит, какой переход сработал. Кнопка «Назад» отменяет шаг, а кнопка «До остановки» сразу дочитывает строку до конца. Принимающие состояния на диаграмме обведены двойным кругом; у турникета оба состояния принимающие, потому что здесь нас интересует не ответ, а сами переходы.',
      'Pick a string with a button under the tape or type your own into “Input on the tape” and press “Put on the tape”. The Step button reads one symbol, and the caption above the tape says which transition fired. Back undoes a step, and Run to halt reads the rest of the string at once. Accepting states are drawn with a double circle; both states of the turnstile are accepting, because here we care not about the answer but about the transitions themselves.'),
    tm('turnstile', { machine: 'dfa-turnstile', mode: 'dfa', edit: false, inputs: ['cpcpp', 'ppp', 'cccp'], title: bi('Турникет депо', 'The depot turnstile') }),
    text('turnstile-meaning',
      'На строке `ppp` автомат ни разу не сменил состояние: проход через закрытый турникет оставляет его закрытым. Автомат не знает, сколько раз в него толкнули и сколько жетонов опустили, и в этом его сила и его слабость. Он быстр и прост, ему нужна одна клетка памяти под состояние, но всё, что нужно помнить о прошлом, приходится заранее разложить по конечному числу состояний.',
      'On the string `ppp` the automaton never changed its state: pushing a locked turnstile leaves it locked. The automaton does not know how many times it was pushed or how many coins went in, and that is both its strength and its weakness. It is fast and simple and needs one cell of memory for its state, but everything it must remember about the past has to be laid out in advance over a finite number of states.',
      'explain'),
    text('task1-intro',
      'Постройте автомат сами. Строки теперь из нулей и единиц, и автомат должен принять строку, если единиц в ней чётное число, а нуль единиц тоже чётное число. Подумайте сначала, что автомату нужно помнить о прочитанном: само число единиц ему не нужно, хватит одного признака.',
      'Now build an automaton yourself. The strings are now made of zeros and ones, and the automaton must accept a string if it has an even number of ones; zero ones is an even number too. First think about what the automaton needs to remember about what it has read: it does not need the number of ones itself, one feature is enough.',
      'practice'),
    howto('task-howto',
      'Таблицу можно править прямо в ячейках или переписать текст машины и нажать «Применить текст». В тексте после `table:` перечислены состояния, под каждым состоянием записаны символы и то состояние, в которое ведёт переход по символу, а строка `accept states:` перечисляет принимающие состояния. Кнопка «Проверить» прогоняет автомат на нескольких строках, часть которых выбрана случайно, и показывает строку, на которой он ошибся.',
      'The table can be edited right in its cells, or you can rewrite the text of the machine and press “Apply the text”. In the text, the states are listed after `table:`, under each state come the symbols and the state each transition leads to, and the line `accept states:` lists the accepting states. The Check button runs the automaton on several strings, some of them chosen at random, and shows a string on which it was wrong.'),
    tmTask('even', DFA_EVEN, {
      title: bi('Задача: чётное число единиц', 'Task: an even number of ones'),
      prompt: bi('Допишите автомат так, чтобы он принимал строки из 0 и 1 с чётным числом единиц и отвергал остальные.', 'Complete the automaton so that it accepts strings of 0 and 1 with an even number of ones and rejects the rest.'),
      inputs: ['0110', '0111', '', '1'],
    }),
    text('task2-intro',
      'Второй автомат принимает строки, которые оканчиваются на `01`. Здесь автомату нужно помнить последние прочитанные символы, но не все, а столько, сколько нужно, чтобы узнать окончание, и для этого автомату хватит трёх состояний.',
      'The second automaton accepts strings that end in `01`. Here the automaton needs to remember the last symbols read, not all of them but as many as it takes to recognise the ending, and three states are enough for that.',
      'practice'),
    tmTask('ends01', DFA_01, {
      title: bi('Задача: строка оканчивается на 01', 'Task: the string ends in 01'),
      prompt: bi('Допишите автомат так, чтобы он принимал строки из 0 и 1, которые оканчиваются на `01`, и отвергал остальные. Будьте внимательны со строкой `001`: после двух нулей подряд автомат всё ещё ждёт единицу.', 'Complete the automaton so that it accepts strings of 0 and 1 that end in `01` and rejects the rest. Be careful with the string `001`: after two zeros in a row the automaton is still waiting for a one.'),
      inputs: ['1101', '10', '001', '011'],
    }),
    text('limit',
      'Теперь попробуем задачу, которая выглядит не сложнее: принять строку из скобок `(` и `)`, если скобки в ней сбалансированы, как в `(()())`, и отвергнуть строку вроде `())(`. Человек решает её счётчиком: прибавляет единицу на каждой открывающей скобке, вычитает на закрывающей и следит, чтобы счётчик не уходил ниже нуля и в конце стал нулём. Автомату такой счётчик хранить негде. Пусть у автомата k состояний. Подадим ему k + 1 открывающих скобок подряд: по дороге он побывает в k + 1 состояниях, а разных у него только k, значит, после двух разных количеств скобок, скажем i и j, он окажется в одном и том же состоянии. Дальше он ведёт себя одинаково, и если допишем i закрывающих скобок, он ответит одно и то же на сбалансированную строку и на несбалансированную. Значит, хотя бы на одной из них он ошибётся.\n\nЭтот довод работает для любого k, поэтому никакой конечный автомат скобки не проверит. Чтобы решить такую задачу, машине нужна память, которая растёт вместе со входом. В следующем уроке мы дадим её машине в виде ленты, по которой можно ходить в обе стороны и на которой можно писать.',
      'Now let us try a problem that looks no harder: accept a string of brackets `(` and `)` if its brackets are balanced, as in `(()())`, and reject a string such as `())(`. A person solves it with a counter: add one on each opening bracket, subtract one on each closing bracket, and make sure the counter never drops below zero and ends at zero. An automaton has nowhere to keep such a counter. Suppose the automaton has k states. Give it k + 1 opening brackets in a row: on the way it visits k + 1 states, while it has only k different ones, so after two different numbers of brackets, say i and j, it is in the same state. From then on it behaves the same way, and if we append i closing brackets, it gives the same answer to a balanced string and to an unbalanced one. So on at least one of them it is wrong.\n\nThis argument works for any k, so no finite automaton checks brackets. To solve such a problem, a machine needs memory that grows with the input. In the next lesson we give the machine that memory in the form of a tape along which it can move both ways and on which it can write.',
      'explain'),
    ...more(
      text('regular',
        'Множество строк, которое принимает какой-нибудь конечный автомат, называют **регулярным языком**. Те же самые множества описывают регулярные выражения, знакомые программистам по поиску в тексте: в 1956 году Стивен Клини доказал, что выражения и автоматы описывают одни и те же языки. Модуль `re` в Python превращает шаблон в машину, которая читает строку, и для простых шаблонов эта машина и есть автомат. Современные шаблоны умеют больше, например ссылаться на уже найденную группу, и такие шаблоны выходят за пределы регулярных языков.',
        'A set of strings accepted by some finite automaton is called a **regular language**. The same sets are described by regular expressions, which programmers know from searching text: in 1956 Stephen Kleene proved that expressions and automata describe the same languages. The Python module `re` turns a pattern into a machine that reads the string, and for simple patterns this machine is an automaton. Modern patterns can do more, for example refer back to a group already found, and such patterns go beyond regular languages.'),
      code('re', RE_PLAY),
    ),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
