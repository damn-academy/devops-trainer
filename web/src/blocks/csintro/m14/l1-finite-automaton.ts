// Lesson 14.1 «Конечный автомат» (csintro.finite-automaton): the formal
// model, the turnstile of the depot as an automaton with two states, the
// automaton widget of the tm engine with the two tasks of the plan (an even
// number of ones, a string ending in 01), the limit of automata (balanced
// brackets need a counter of any size) and, for the curious, regular
// expressions of the module `re`.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, quiz, text, type CsTask } from '../shared';
import { DFA_01, DFA_EVEN } from './machines';
import { R } from './refs';
import { tm, tmTask } from './tm';
import { uses } from './uses';

const TURNSTILE_LABELS = { locked: bi('закрыт', 'locked'), unlocked: bi('открыт', 'unlocked') };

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

/** The prediction asked right under the turnstile, before the learner feeds it `ppp`. */
export const PPP_ID = 'csintro.m14.q1-ppp';

export const L1_QUIZ: QuizItem[] = [
  mcq(PPP_ID, bi('Турникет закрыт, и три человека подряд толкают его, не опустив жетона. Автомат читает строку `ppp`. В каком состоянии он окажется?', 'The turnstile is locked, and three people in a row push it without inserting a coin. The automaton reads the string `ppp`. Which state does it end up in?'),
    options(
      [bi('«Закрыт»', '“Locked”'), bi('Проход переводит турникет в «закрыт» из любого состояния, поэтому закрытый турникет так и остаётся закрытым. Нажмите кнопку `ppp` у автомата и проверьте.', 'A push moves the turnstile into “locked” from any state, so a locked turnstile stays locked. Press the button `ppp` at the automaton and check.')],
      [bi('«Открыт»', '“Unlocked”'), bi('Открыть турникет может только жетон `c`, а в строке `ppp` жетона нет.', 'Only a coin `c` can unlock the turnstile, and the string `ppp` has no coin.')],
      [bi('Автомат остановится с ошибкой, потому что закрытый турникет толкать нельзя', 'The automaton stops with an error, because a locked turnstile cannot be pushed'), bi('У автомата есть переход по каждому символу из каждого состояния, в том числе по `p` из «закрыт»: эта стрелка-петля возвращает его в то же состояние.', 'The automaton has a transition on every symbol from every state, including on `p` from “locked”: this loop arrow brings it back to the same state.')],
    ), { concepts: ['csintro.state', 'csintro.transition'] }),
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
      'Турникет трамвайного депо, у которого вы в модуле 5 считали пассажиров, знает о мире одно: закрыт он или открыт. Жетон открывает его, а проход снова закрывает. Если записать жетон буквой `c`, а проход буквой `p`, вечер турникета превращается в строку вроде `cpcpp`. Подайте эту строку машине ниже и нажимайте «Шаг»: подсветка на диаграмме будет переходить по стрелке, подписанной прочитанной буквой.',
      'The turnstile of the tram depot, where you counted passengers in module 5, knows one thing about the world: whether it is locked or unlocked. A coin unlocks it, and a push locks it again. If we write a coin as the letter `c` and a push as the letter `p`, an evening of the turnstile becomes a string such as `cpcpp`. Give this string to the machine below and press Step: the highlight on the diagram moves along the arrow labelled with the letter read.',
      'hook'),
    tm('turnstile', { machine: 'dfa-turnstile', mode: 'dfa', edit: false, inputs: ['cpcpp', 'ppp', 'cccp'], title: bi('Турникет депо', 'The depot turnstile'), labels: TURNSTILE_LABELS }),
    quiz('predict', [PPP_ID], bi('Предсказание: в каком состоянии окажется турникет после строки ppp', 'Prediction: which state the turnstile ends in after the string ppp')),
    text('automaton',
      'То, что турникет знает о мире, «закрыт» или «открыт», называют его **состояниями**, а правила вида «из такого состояния по такому символу перейти в такое» называют **переходами**. Машину, у которой есть только конечный набор состояний, начальное состояние и переходы, называют **конечным автоматом**. Она читает строку по одному символу и помнит о прочитанном только текущее состояние. Часть состояний объявляют принимающими и обводят на диаграмме двойным кругом: если строка дочитана в принимающем состоянии, автомат её принимает, а иначе отвергает.',
      'What the turnstile knows about the world, “locked” or “unlocked”, is called its **states**, and rules of the form “from this state on this symbol go to that one” are called **transitions**. A machine that has only a finite set of states, a start state and transitions is called a **finite automaton**. It reads a string one symbol at a time and remembers about what it has read only its current state. Some states are declared accepting and drawn with a double circle: if the string is read to the end in an accepting state, the automaton accepts it, otherwise it rejects it.',
      'explain'),
    text('task1-intro',
      'Постройте автомат сами: он должен принимать строки из нулей и единиц, в которых чётное число единиц. У состояния «нечётно» пока нет правил. Добавьте их в форме «Новое правило» под таблицей: выберите состояние, впишите символ, который автомат читает, выберите, в какое состояние он перейдёт, и нажмите «Добавить правило».',
      'Build an automaton yourself: it must accept strings of zeros and ones with an even number of ones. The state “odd” has no rules yet. Add them in the «New rule» form under the table: pick a state, type the symbol the automaton reads, pick the state it goes to and press «Add rule».',
      'practice'),
    tmTask('even', DFA_EVEN, {
      title: bi('Задача: чётное число единиц', 'Task: an even number of ones'),
      prompt: bi('Допишите автомат так, чтобы он принимал строки из 0 и 1 с чётным числом единиц и отвергал остальные.', 'Complete the automaton so that it accepts strings of 0 and 1 with an even number of ones and rejects the rest.'),
      inputs: ['0110', '0111', '', '1'],
      labels: { even: bi('чётно', 'even'), odd: bi('нечётно', 'odd') },
    }),
    text('task2-intro',
      'Второй автомат принимает строки, которые оканчиваются на `01`. Здесь автомату нужно помнить последние прочитанные символы, но не все, а столько, сколько нужно, чтобы узнать окончание, и для этого автомату хватит трёх состояний.',
      'The second automaton accepts strings that end in `01`. Here the automaton needs to remember the last symbols read, not all of them but as many as it takes to recognise the ending, and three states are enough for that.',
      'practice'),
    tmTask('ends01', DFA_01, {
      title: bi('Задача: строка оканчивается на 01', 'Task: the string ends in 01'),
      prompt: bi('Допишите автомат так, чтобы он принимал строки из 0 и 1, которые оканчиваются на `01`, и отвергал остальные. Будьте внимательны со строкой `001`: после двух нулей подряд автомат всё ещё ждёт единицу.', 'Complete the automaton so that it accepts strings of 0 and 1 that end in `01` and rejects the rest. Be careful with the string `001`: after two zeros in a row the automaton is still waiting for a one.'),
      inputs: ['1101', '10', '001', '011'],
      labels: { s: bi('начало', 'start'), got0: bi('был 0', 'saw 0'), got01: bi('был 01', 'saw 01') },
    }),
    // Background, folded: what the automaton cannot do and the formal-model framing.
    ...more(
      text('turnstile-meaning',
        'Автомат не знает, сколько раз в него толкнули и сколько жетонов опустили, и в этом его сила и его слабость. Он быстр и прост, ему нужна одна клетка памяти под состояние, но всё, что нужно помнить о прошлом, приходится заранее разложить по конечному числу состояний.',
        'The automaton does not know how many times it was pushed or how many coins went in, and that is both its strength and its weakness. It is fast and simple and needs one cell of memory for its state, but everything it must remember about the past has to be laid out in advance over a finite number of states.',
        'explain'),
      text('formal',
        'Теперь поставим вопрос, с которого начинается теория вычислений: какая самая простая машина способна вычислить всё, что вычисляет ноутбук? В модуле 1 вы уже видели машину из правил, которая прибавляла единицу к числу из нулей и единиц на ленте. Чтобы рассуждать о таких машинах и доказывать что-то о них, нужно описать их совершенно точно. Такое описание называют **формальной моделью**, и турникет даёт первую из них.',
        'Now let us ask the question with which the theory of computation begins: what is the simplest machine that can compute everything a laptop computes? In module 1 you already saw a machine of rules that added one to a number of zeros and ones on a tape. To reason about such machines and prove things about them, we have to describe them completely precisely. Such a description is called a **formal model**, and the turnstile gives the first of them.',
        'explain'),
      text('limit',
        'Теперь попробуем задачу, которая выглядит не сложнее: принять строку из скобок `(` и `)`, если скобки в ней сбалансированы, как в `(()())`, и отвергнуть строку вроде `())(`. Человек решает её счётчиком: прибавляет единицу на каждой открывающей скобке, вычитает на закрывающей и следит, чтобы счётчик не уходил ниже нуля и в конце стал нулём. Автомату такой счётчик хранить негде. Пусть у автомата k состояний. Подадим ему k + 1 открывающих скобок подряд: по дороге он побывает в k + 1 состояниях, а разных у него только k, значит, после двух разных количеств скобок, скажем i и j, он окажется в одном и том же состоянии. Дальше он ведёт себя одинаково, и если допишем i закрывающих скобок, он ответит одно и то же на сбалансированную строку и на несбалансированную. Значит, хотя бы на одной из них он ошибётся.\n\nЭтот довод работает для любого k, поэтому никакой конечный автомат скобки не проверит. Чтобы решить такую задачу, машине нужна память, которая растёт вместе со входом. В следующем уроке мы дадим её машине в виде ленты, по которой можно ходить в обе стороны и на которой можно писать.',
        'Now let us try a problem that looks no harder: accept a string of brackets `(` and `)` if its brackets are balanced, as in `(()())`, and reject a string such as `())(`. A person solves it with a counter: add one on each opening bracket, subtract one on each closing bracket, and make sure the counter never drops below zero and ends at zero. An automaton has nowhere to keep such a counter. Suppose the automaton has k states. Give it k + 1 opening brackets in a row: on the way it visits k + 1 states, while it has only k different ones, so after two different numbers of brackets, say i and j, it is in the same state. From then on it behaves the same way, and if we append i closing brackets, it gives the same answer to a balanced string and to an unbalanced one. So on at least one of them it is wrong.\n\nThis argument works for any k, so no finite automaton checks brackets. To solve such a problem, a machine needs memory that grows with the input. In the next lesson we give the machine that memory in the form of a tape along which it can move both ways and on which it can write.',
        'explain'),
      text('regular',
        'Множество строк, которое принимает какой-нибудь конечный автомат, называют **регулярным языком**. Те же самые множества описывают регулярные выражения, знакомые программистам по поиску в тексте: в 1956 году Стивен Клини доказал, что выражения и автоматы описывают одни и те же языки. Модуль `re` в Python превращает шаблон в машину, которая читает строку, и для простых шаблонов эта машина и есть автомат. Современные шаблоны умеют больше, например ссылаться на уже найденную группу, и такие шаблоны выходят за пределы регулярных языков.',
        'A set of strings accepted by some finite automaton is called a **regular language**. The same sets are described by regular expressions, which programmers know from searching text: in 1956 Stephen Kleene proved that expressions and automata describe the same languages. The Python module `re` turns a pattern into a machine that reads the string, and for simple patterns this machine is an automaton. Modern patterns can do more, for example refer back to a group already found, and such patterns go beyond regular languages.'),
      code('re', RE_PLAY),
    ),
    text('limit-short',
      'У конечного автомата нет памяти, кроме текущего состояния, и этим он ограничен. Попробуйте проверить автоматом, что скобки `(` и `)` в строке сбалансированы, как в `(()())`. Человек считает открытые скобки, а автомату с k состояниями счётчик хранить негде: после k + 1 открывающих скобок он хотя бы дважды побывает в одном состоянии и дальше уже не отличит одно число скобок от другого. Подробный довод есть в разделе «Подробнее» выше.',
      'A finite automaton has no memory except its current state, and that limits it. Try to check with an automaton that the brackets `(` and `)` in a string are balanced, as in `(()())`. A person counts the open brackets, but an automaton with k states has nowhere to keep a counter: after k + 1 opening brackets it visits some state at least twice and from then on cannot tell one number of brackets from another. The full argument is under «More detail» above.',
      'explain'),
    quiz('exit', L1_QUIZ.filter((q) => q.id !== PPP_ID).map((q) => q.id)),
  ],
};
