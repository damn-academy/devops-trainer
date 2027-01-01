// Lessons of module 1 «Логика высказываний и предикатов» (plan §5, module 1):
// propositions and connectives, implication and equivalence, predicates and
// quantifiers, circuits and satisfiability, natural deduction, then the
// problems book, the proof workshop, the lab and the final lesson.

import { bi } from '../../../core/i18n';
import type { Lesson, SourceLink } from '../../../core/types';
import { S, both } from '../sources';
import { code, howto, history, math, mcq, model, options, proof, quiz, task, text, toExam } from '../shared';
import { foSpec, propSpec } from './logic';
import { ttColumn2, ttColumn2Basic, ttColumn3, ttColumn3Basic, trueRows } from './problems/truth';
import { AND_SWAP, ASSOC, CHAIN, DEMORGAN, DISJ, EXPORT, HYPO, MIRROR, OR_SWAP } from './proofs';
import { LAB_SAT_GAPS, LAB_SAT_GROWTH, LAB_SAT_SIG } from './tasks';

const src = (title: string, url: string): SourceLink => ({ title, url });
const boole = src('Boole G. An Investigation of the Laws of Thought (1854), ch. II §15; Project Gutenberg e-book 15114', 'https://www.gutenberg.org/ebooks/15114');
const shannon = src('Shannon C. E. A Symbolic Analysis of Relay and Switching Circuits. Transactions of the AIEE 57(12), 1938, 713–723', 'https://doi.org/10.1109/T-AIEE.1938.5057767');
const wason = src('Wason P. C. Reasoning about a Rule. Quarterly Journal of Experimental Psychology 20(3), 1968, 273–281', 'https://doi.org/10.1080/14640746808400161');
const lpl = src('Barwise J., Etchemendy J. Language, Proof and Logic: Tarski’s World and Fitch', 'https://www.gradegrinder.net/Products/lpl-index.html');
const libsolv = src('libsolv: a free package dependency solver using a satisfiability algorithm (README)', 'https://github.com/openSUSE/libsolv');

const id = (x: string) => `csmath.m01.${x}`;
const L = (slug: string) => `csmath.${slug}`;

/** The first lesson teaches only «не», «и», «или»: its panel does not name the arrows yet. */
const MATH_HOWTO_BASIC = howto(
  'math-howto',
  'Ответ вписывается в поле под задачей, а кнопка «Проверить» сразу говорит, верен ли он, и объясняет, что не сошлось. Формулы удобнее печатать в текстовом поле «Или текстом»: «не» пишется как ~, ¬ или !, «и» как &, ∧ или &&, «или» как |, ∨ или ||. Столбец таблицы истинности вписывается сверху вниз через запятую или через пробел: 1, 0, 0, 1 или 1 0 0 1.',
  'The answer goes into the field under the task, and the Check button says at once whether it is right and explains what did not match. Formulas are easiest to type in the Or as text field: “not” is ~, ¬ or !, “and” is &, ∧ or &&, “or” is |, ∨ or ||. A column of a truth table is typed top to bottom, separated by commas or spaces: 1, 0, 0, 1 or 1 0 0 1.',
);

const MATH_HOWTO = howto(
  'math-howto',
  'Ответ вписывается в поле под задачей, а кнопка «Проверить» сразу говорит, верен ли он, и объясняет, что не сошлось. Формулы логики удобнее печатать в текстовом поле: «не» пишется как ~ или ¬, «и» как & или ∧, «или» как | или ∨, «если…, то» как -> или →, «тогда и только тогда» как <->. Столбец таблицы истинности вписывается сверху вниз через запятую или через пробел: 1, 0, 0, 1 или 1 0 0 1.',
  'The answer goes into the field under the task, and the Check button says at once whether it is right and explains what did not match. Logic formulas are easiest to type in the text field: “not” is ~ or ¬, “and” is & or ∧, “or” is | or ∨, “if … then” is -> or →, “if and only if” is <->. A column of a truth table is typed top to bottom, separated by commas or spaces: 1, 0, 0, 1 or 1 0 0 1.',
);

// ── 1.1 Propositions and connectives ──

const L11: Lesson = {
  id: L('propositions'),
  block: 'csmath',
  title: bi('Высказывания и связки', 'Propositions and connectives'),
  summary: bi('Вы узнаёте, какие утверждения логика называет высказываниями, как связки «не», «и», «или» строят из них новые, и учитесь строить таблицу истинности на модели из выключателей и лампы.', 'You learn which statements logic calls propositions, how the connectives “not”, “and” and “or” build new ones from them, and how to build a truth table on a model of switches and a lamp.'),
  introduces: ['csmath.proposition', 'csmath.connective', 'csmath.truth-table'],
  uses: [],
  tier: 'core',
  minutes: 30,
  sources: both(S.forallx, S.mcs),
  sections: [
    text(
      'hook',
      'В сервисе бронирования «Пристань» правило доступа записано так: «если пользователь не администратор и запрос пришёл не из внутренней сети, то запрос отклоняется, кроме случаев, когда у пользователя есть токен». Разработчики Ада и Борис спорят, что правило сделает с администратором, у которого нет токена и который зашёл снаружи. Ада говорит, что правило его пропустит, Борис уверен, что отклонит, и оба перечитывают одну и ту же фразу, находя в ней своё.\n\nСпор возник оттого, что обычный язык допускает несколько прочтений. Логика даёт язык, в котором у фразы одно прочтение и её значение можно вычислить. В этом модуле вы освоите этот язык и в последнем уроке разрешите спор Ады и Бориса сами.',
      'In the booking service “Wharf” the access rule reads: “if the user is not an administrator and the request does not come from the internal network, the request is rejected, except when the user has a token”. The developers Ada and Boris argue about what the rule does to an administrator with no token who connects from outside. Ada says the rule will let him in, Boris is sure it will reject him, and both reread the same sentence, each finding their own meaning in it.\n\nThe argument arose because ordinary language allows several readings. Logic gives a language in which a sentence has one reading and its value can be computed. In this module you will learn this language, and in the last lesson you will settle Ada and Boris’s argument yourself.',
      'hook',
    ),
    text(
      'look',
      'Начнём с модели, на которой логику видно глазами. Ниже собрана электрическая цепь из батарейки, лампы и двух выключателей, A и B, которые стоят друг за другом. Модель сначала показывает, как выключатели стоят сейчас, затем перебирает все четыре сочетания их положений и после каждого записывает в таблицу, горит ли лампа: 1 означает «горит», а 0 означает «не горит». На последнем шаге выключатели возвращаются в исходное положение. Под схемой подписана её формула A ∧ B: значок ∧ читается как «и», и формула значит «A и B». Когда проход закончится, нажмите на выключатель B на схеме и посмотрите, что сделает лампа.',
      'Let us start with a model where logic can be seen. Below is an electric circuit of a battery, a lamp and two switches, A and B, one after the other. The model first shows how the switches are set now, then goes through all four combinations of their positions and after each one writes into the table whether the lamp burns: 1 means “burns” and 0 means “dark”. On the last step the switches return to where they started. Under the circuit its formula A ∧ B is written: the sign ∧ reads “and”, and the formula means “A and B”. When the run is over, tap switch B in the circuit and see what the lamp does.',
      'look',
    ),
    model('switches', 'csmath.m01.switches', bi(
      'Выключатель переключается нажатием на него на схеме или флажком «Выключатель A включён» над схемой. Список «Схема» меняет соединение выключателей. Кнопки ◀ и ▶ проходят строки таблицы по одной, а «Проиграть» проходит их подряд. Флажок «Один выключатель залип во включённом положении» в группе «Сломать» заклинивает один выключатель, и найти его нужно по таблице.',
      'A switch flips when you tap it in the circuit or with the Switch A is on box above the circuit. The Circuit list changes how the switches are wired. The ◀ and ▶ buttons go through the rows of the table one at a time, and Play goes through them in a row. The One switch is jammed in the on position box in the Break it group jams one switch, and you find it from the table.',
    )),
    text(
      'proposition',
      '[[csmath.proposition|Высказыванием]] логика называет утверждение, которое либо истинно, либо ложно. «Запрос пришёл из внутренней сети» — высказывание: в каждом конкретном случае оно либо верно, либо нет. «Число 7 простое» — тоже высказывание, причём истинное, а «число 9 простое» — ложное. Зато «закройте дверь» не будет высказыванием: просьба не бывает ни истинной, ни ложной. Не будет высказыванием и «x больше 3», пока неизвестно, чему равно x; к таким утверждениям с неизвестными курс вернётся через два урока.\n\nВысказывания обозначают заглавными буквами. В правиле доступа три простых высказывания: A — «пользователь администратор», N — «запрос из внутренней сети» и T — «у пользователя есть токен». Значение высказывания записывают цифрой: 1 означает «истина», 0 означает «ложь». Поэтому единица в столбце «лампа» в таблице модели говорит, что высказывание «лампа горит» на этой строке истинно.',
      'Logic calls a statement that is either true or false a [[csmath.proposition|proposition]]. “The request came from the internal network” is a proposition: in each particular case it is either true or not. “The number 7 is prime” is a proposition too, and a true one, while “the number 9 is prime” is false. But “close the door” is not a proposition: a request is neither true nor false. Nor is “x is greater than 3” while the value of x is unknown; the course returns to statements with unknowns two lessons later.\n\nPropositions are denoted by capital letters. The access rule has three simple propositions: A, “the user is an administrator”, N, “the request is from the internal network”, and T, “the user has a token”. The value of a proposition is written as a digit: 1 means “true” and 0 means “false”. So a 1 in the “lamp” column of the model’s table says that the proposition “the lamp burns” is true on that row.',
    ),
    quiz('q-prop', [
      mcq(id('q-is-prop'), bi('Какое из этих предложений — высказывание?', 'Which of these sentences is a proposition?'), options(
        [bi('«Сервер отвечает дольше двух секунд»', '“The server takes longer than two seconds to respond”'), bi('Да: в каждый момент сервер либо отвечает дольше двух секунд, либо нет.', 'Yes: at any moment this is either so or not.')],
        [bi('«Перезапустите сервер, если он отвечает дольше двух секунд»', '“Restart the server if it takes longer than two seconds to respond”'), bi('Это предложение выражает просьбу, а просьба не бывает истинной или ложной.', 'This is a request, and a request is neither true nor false.')],
        [bi('«Почему сервер не отвечает?»', '“Why does the server not respond?”'), bi('Вопрос, как и просьба, не бывает ни истинным, ни ложным.', 'A question is not true or false either.')],
      ), { concepts: ['csmath.proposition'] }),
    ], bi('Проверьте себя', 'Check yourself')),
    text(
      'connectives',
      'Из простых высказываний строят сложные с помощью [[csmath.connective|логических связок]]. Цепь из модели уже показала первую из них. Когда выключатели стоят друг за другом, лампа горит, только если включены оба, и логика записывает это как конъюнкцию A ∧ B («A и B»): она истинна, только когда истинны оба высказывания. Если в списке «Схема» выбрать параллельное соединение, лампе хватит одного включённого выключателя. Так работает дизъюнкция A ∨ B («A или B»): она истинна, когда истинно хотя бы одно из высказываний, в том числе когда истинны оба. Этим логическое «или» отличается от «или» во фразе «чай или кофе», которое обычно не допускает «и то и другое». Кнопка с пружиной разрывает цепь, когда её нажимают, и работает как отрицание ¬A («не A»): оно истинно, когда A ложно, и ложно, когда A истинно.\n\nВ языках программирования те же связки пишутся своими знаками. В Python это слова `not`, `and` и `or`, а в JavaScript это знаки `!`, `&&` и `||`. Условие `!isAdmin && !internal` из кода JavaScript и есть формула ¬A ∧ ¬N.',
      'Compound propositions are built from simple ones with [[csmath.connective|logical connectives]]. The circuit in the model has already shown the first of them. When the switches stand one after the other, the lamp burns only if both are on, and logic writes this as the conjunction A ∧ B (“A and B”): it is true only when both propositions are true. If you choose the side-by-side wiring in the Circuit list, one switched-on switch is enough for the lamp. That is how the disjunction A ∨ B (“A or B”) works: it is true when at least one of the propositions is true, including when both are. This is where the logical “or” differs from the “or” in “tea or coffee”, which usually does not allow “both”. The spring button breaks the circuit when pressed and works as the negation ¬A (“not A”): it is true when A is false and false when A is true.\n\nProgramming languages write the same connectives with signs of their own. Python uses the words `not`, `and` and `or`, and JavaScript uses the signs `!`, `&&` and `||`. The JavaScript condition `!isAdmin && !internal` is the formula ¬A ∧ ¬N.',
      'explain',
    ),
    text(
      'truth-table',
      'Таблица, которую заполняла модель, называется [[csmath.truth-table|таблицей истинности]]. В ней по строке на каждое сочетание значений переменных, а в последнем столбце значение всей формулы на этой строке. При одной переменной строк две, при двух четыре, при трёх восемь: каждая новая переменная удваивает число строк, потому что каждую старую строку нужно рассмотреть и при 1, и при 0. В курсе строки идут в одном порядке: сначала 1, потом 0, и первая переменная меняется медленнее всех, поэтому для A и B строки идут так: 11, 10, 01, 00.\n\nСложная формула считается по частям. Возьмём (A ∨ B) ∧ ¬A. Сначала выпишем столбец A ∨ B: 1, 1, 1, 0. Затем столбец ¬A: 0, 0, 1, 1. Конъюнкция истинна только там, где истинны оба столбца, то есть в третьей строке, поэтому последний столбец формулы равен 0, 0, 1, 0. Формула истинна ровно тогда, когда A ложно, а B истинно.',
      'The table the model filled is called a [[csmath.truth-table|truth table]]. It has a row for each combination of the values of the variables, and the last column holds the value of the whole formula on that row. With one variable there are two rows, with two there are four, with three there are eight: each new variable doubles the number of rows, because every old row must be considered with both 1 and 0. In this course the rows go in one order: 1 first, then 0, and the first variable changes slowest, so for A and B the rows go 11, 10, 01, 00.\n\nA compound formula is computed in parts. Take (A ∨ B) ∧ ¬A. First write the column of A ∨ B: 1, 1, 1, 0. Then the column of ¬A: 0, 0, 1, 1. The conjunction is true only where both columns are true, that is, in the third row, so the last column of the formula is 0, 0, 1, 0. The formula is true exactly when A is false and B is true.',
      'explain',
    ),
    quiz('q-why', [
      mcq(id('q-why-third'), bi('В разобранном примере (A ∨ B) ∧ ¬A почему во второй строке (A = 1, B = 0) формула ложна?', 'In the worked example (A ∨ B) ∧ ¬A, why is the formula false in the second row (A = 1, B = 0)?'), options(
        [bi('Потому что ¬A там ложно', 'Because ¬A is false there'), bi('Верно: A ∨ B во второй строке истинно, но одной истинной части конъюнкции мало.', 'Right: A ∨ B is true in the second row, but one true part is not enough for a conjunction.')],
        [bi('Потому что A ∨ B там ложно', 'Because A ∨ B is false there'), bi('A ∨ B во второй строке истинно: A равно 1, а дизъюнкции хватает одной истинной части.', 'A ∨ B is true in the second row: A is 1, and one true part is enough for a disjunction.')],
        [bi('Потому что B равно 0', 'Because B is 0'), bi('B входит в формулу только через A ∨ B, а там его ложность ничего не решает, раз A истинно.', 'B enters the formula only through A ∨ B, and there its falsity decides nothing, since A is true.')],
      ), { concepts: ['csmath.truth-table'] }),
    ]),
    MATH_HOWTO_BASIC,
    task({ id: id('t-and-not'), title: bi('Столбец формулы A ∧ ¬B', 'The column of A ∧ ¬B'), prompt: bi('Выпишите последний столбец таблицы истинности формулы A ∧ ¬B для строк 11, 10, 01, 00.', 'Write the last column of the truth table of A ∧ ¬B for the rows 11, 10, 01, 00.'), spec: { type: 'sequence', value: ['0', '1', '0', '0'], hints: [bi('Конъюнкция истинна, только когда A = 1 и ¬B = 1, то есть B = 0.', 'The conjunction is true only when A = 1 and ¬B = 1, that is, B = 0.')] } }),
    task({ id: id('t-col2'), title: bi('Столбец формулы с двумя переменными', 'The column of a two-variable formula'), prompt: bi('Выпишите последний столбец таблицы истинности формулы {f} для строк 11, 10, 01, 00. Кнопка «Другой вариант» даёт другую формулу.', 'Write the last column of the truth table of {f} for the rows 11, 10, 01, 00. The Another variant button gives another formula.'), gen: ttColumn2Basic }),
    task({ id: id('t-translate'), title: bi('Из фразы в формулу', 'From a sentence to a formula'), prompt: bi('Пусть A — «пользователь администратор», N — «запрос из внутренней сети». Запишите формулой фразу «пользователь не администратор и запрос не из внутренней сети».', 'Let A be “the user is an administrator” and N “the request is from the internal network”. Write as a formula the sentence “the user is not an administrator and the request is not from the internal network”.'), spec: propSpec('¬A ∧ ¬N', ['A', 'N'], { mistakes: [{ id: 'not-and', answer: '~(A & N)', why: bi('Так записано «неверно, что пользователь администратор и запрос из сети одновременно». Эта формула истинна и для администратора снаружи, а фраза требует, чтобы оба высказывания были ложны.', 'This says “it is not true that the user is an administrator and the request is internal at the same time”. That formula is true for an administrator outside, while the sentence requires both propositions to be false.') }] }) }),
    task({ id: id('t-col3'), title: bi('Столбец формулы с тремя переменными', 'The column of a three-variable formula'), prompt: bi('Выпишите последний столбец таблицы истинности формулы {f}: в ней {n} строк, от 111 до 000.', 'Write the last column of the truth table of {f}: it has {n} rows, from 111 to 000.'), gen: ttColumn3Basic }, { levels: ['intermediate', 'experienced'] }),
    quiz('exit', [
      mcq(id('q-rows'), bi('Сколько строк в таблице истинности формулы с четырьмя переменными?', 'How many rows does the truth table of a formula with four variables have?'), options(
        [bi('16 строк', '16 rows'), bi('Да: каждая переменная удваивает число строк, 2 · 2 · 2 · 2 = 16.', 'Yes: each variable doubles the number of rows, 2 · 2 · 2 · 2 = 16.')],
        [bi('8 строк', '8 rows'), bi('Восемь строк в таблице формулы с тремя переменными, а четвёртая переменная удваивает их число.', 'Eight rows belong to a formula with three variables; the fourth doubles their number.')],
        [bi('4 строки', '4 rows'), bi('Четыре строки в таблице формулы с двумя переменными.', 'Four rows belong to a formula with two variables.')],
        [bi('32 строки', '32 rows'), bi('32 строки в таблице формулы с пятью переменными.', '32 rows belong to a formula with five variables.')],
      ), { concepts: ['csmath.truth-table'], key: true }),
    ]),
    text('next', 'Связки «не», «и», «или» описывают правило доступа лишь наполовину: в нём есть ещё «если…, то». Следующий урок разбирает эту связку, и начнётся он с задачи, на которой ошибается большинство людей.', 'The connectives “not”, “and” and “or” describe only half of the access rule: it also has “if … then”. The next lesson takes this connective apart, and it starts with a puzzle on which most people go wrong.', 'exit'),
  ],
};

// ── 1.2 Implication, equivalence and tautology ──

const L12: Lesson = {
  id: L('implication'),
  block: 'csmath',
  title: bi('Импликация, равносильность и тавтология', 'Implication, equivalence and tautology'),
  summary: bi('Вы решаете задачу о четырёх карточках, узнаёте, когда высказывание «если P, то Q» ложно, почему из лжи следует что угодно, и проверяете законы де Моргана по таблицам.', 'You solve the four-card puzzle, learn when the proposition “if P then Q” is false and why anything follows from a falsehood, and check De Morgan’s laws by truth tables.'),
  introduces: ['csmath.implication', 'csmath.logical-equivalence', 'csmath.tautology'],
  uses: ['csmath.proposition', 'csmath.connective', 'csmath.truth-table'],
  tier: 'core',
  minutes: 35,
  sources: both(S.forallx, S.mcs, wason),
  sections: [
    text(
      'hook',
      'На столе четыре карточки. У каждой с одной стороны буква, с другой число, и видны стороны E, K, 4 и 7. Проверяющий утверждает: «если на одной стороне гласная, то на другой чётное число». Какие карточки нужно перевернуть, чтобы проверить его слова, и при этом не переворачивать лишних? Психолог Питер Уэйсон описал эту задачу в статье 1968 года, и с тех пор её решали в сотнях опытов: большинство людей выбирает E и 4 или одну E. Ответьте на вопрос модели сами, прежде чем переворачивать карточки.',
      'Four cards lie on a table. Each has a letter on one side and a number on the other, and the visible sides are E, K, 4 and 7. A tester claims: “if one side has a vowel, the other side has an even number”. Which cards must be turned to test the claim, without turning any card in vain? The psychologist Peter Wason described this task in a 1968 paper, and it has been solved in hundreds of experiments since: most people choose E and 4, or E alone. Answer the model’s question yourself before turning the cards.',
      'hook',
    ),
    model('wason', 'csmath.m01.wason', bi(
      'Отметьте переключателями «Перевернуть карточку» те карточки, которые, по-вашему, нужно перевернуть, и нажмите «Перевернуть все». Перед переворотом модель спросит ваш прогноз. Затем кнопка «Шаг вперёд» проходит по карточкам, и про каждую сказано, могла ли она опровергнуть правило. Ручка «Оборотные стороны» выбирает раздачу, в которой правило выполнено или нарушено.',
      'Mark with the Turn the card toggles the cards you think must be turned, and press Turn them all. Before the turn the model asks for your prediction. Then the Step forward button goes through the cards and says of each whether it could have refuted the rule. The knob The backs chooses a deal in which the rule holds or fails.',
    )),
    text(
      'implication',
      'Правило с карточек имеет вид «если P, то Q». Такое высказывание называется [[csmath.implication|импликацией]] и записывается P → Q; P называют посылкой, Q — заключением. Импликация ложна только в одном случае: посылка истинна, а заключение ложно. Во всех остальных строках таблицы она истинна:\n\nP = 1, Q = 1: P → Q = 1\nP = 1, Q = 0: P → Q = 0\nP = 0, Q = 1: P → Q = 1\nP = 0, Q = 0: P → Q = 1\n\nПоэтому карточки E и 7 решают дело, а K и 4 — нет. Карточка K не может дать истинную посылку, а карточка 4 не может дать ложное заключение, и строку «1 → 0» ни одна из них показать не способна.',
      'The rule on the cards has the form “if P then Q”. Such a proposition is called an [[csmath.implication|implication]] and is written P → Q; P is called the premise and Q the conclusion. An implication is false in only one case: the premise is true and the conclusion is false. In every other row of the table it is true:\n\nP = 1, Q = 1: P → Q = 1\nP = 1, Q = 0: P → Q = 0\nP = 0, Q = 1: P → Q = 1\nP = 0, Q = 0: P → Q = 1\n\nThat is why the cards E and 7 decide the matter and K and 4 do not. The card K cannot give a true premise, and the card 4 cannot give a false conclusion, so neither of them can show the row “1 → 0”.',
    ),
    text(
      'false-premise',
      'Две нижние строки таблицы удивляют сильнее всего: если посылка ложна, импликация истинна при любом заключении. Это правило записывают коротко: «из лжи следует что угодно». Его смысл легко понять на обещании. Бригадир говорит: «если пойдёт дождь, я выдам всем плащи». Дождя не было, и плащей никто не выдал. Нарушил ли бригадир обещание? Нет: оно говорило только о дождливом дне. Не нарушил он его и тогда, когда выдал плащи в сухой день, потому что обещание этого не запрещало. Нарушить его можно одним способом: дождь пошёл, а плащей нет.',
      'The two bottom rows of the table surprise people most: if the premise is false, the implication is true whatever the conclusion. The rule is put briefly: “anything follows from a falsehood”. Its meaning is easy to see in a promise. A foreman says: “if it rains, I will give everyone raincoats”. It did not rain, and nobody got a raincoat. Did the foreman break his promise? No: it spoke only about a rainy day. Nor did he break it when he handed out raincoats on a dry day, because the promise did not forbid that. There is only one way to break it: it rains and there are no raincoats.',
    ),
    task({ id: id('t-imp-col'), title: bi('Столбец импликации', 'The column of an implication'), prompt: bi('Выпишите последний столбец таблицы формулы ¬B → A для строк 11, 10, 01, 00.', 'Write the last column of the table of ¬B → A for the rows 11, 10, 01, 00.'), spec: { type: 'sequence', value: ['1', '1', '1', '0'], hints: [bi('Импликация ложна только там, где посылка ¬B истинна, а заключение A ложно.', 'The implication is false only where the premise ¬B is true and the conclusion A is false.')] } }),
    text(
      'equivalence',
      'Две формулы называют [[csmath.logical-equivalence|равносильными]], если в каждой строке таблицы у них одно и то же значение. Равносильные формулы говорят одно и то же разными словами, и одну можно заменять другой. Самые полезные пары открыл Огастес де Морган: ¬(A ∧ B) равносильно ¬A ∨ ¬B, а ¬(A ∨ B) равносильно ¬A ∧ ¬B. Отрицание, пройдя внутрь скобки, меняет «и» на «или» и наоборот. «Неверно, что сервер и база работают» значит «не работает сервер или не работает база».\n\nИмпликация тоже выражается через уже знакомые связки: A → B равносильно ¬A ∨ B. Проверьте по таблице: ¬A ∨ B ложна только там, где ¬A ложно и B ложно, то есть при A = 1 и B = 0, и импликация ложна в той же строке.',
      'Two formulas are called [[csmath.logical-equivalence|logically equivalent]] if they have the same value in every row of the table. Equivalent formulas say the same thing in different words, and one may replace the other. The most useful pairs were found by Augustus De Morgan: ¬(A ∧ B) is equivalent to ¬A ∨ ¬B, and ¬(A ∨ B) is equivalent to ¬A ∧ ¬B. A negation passing inside a bracket swaps “and” for “or” and back. “It is not true that the server and the database both work” means “the server does not work or the database does not work”.\n\nThe implication too can be expressed with connectives you already know: A → B is equivalent to ¬A ∨ B. Check by the table: ¬A ∨ B is false only where ¬A is false and B is false, that is, at A = 1 and B = 0, exactly where the implication is.',
    ),
    task({ id: id('t-demorgan'), title: bi('Отрицание без «и»', 'A negation without “and”'), prompt: bi('Запишите формулу, равносильную ¬(A ∧ B), в которой нет связки ∧.', 'Write a formula equivalent to ¬(A ∧ B) that has no ∧ connective.'), spec: propSpec('¬A ∨ ¬B', ['A', 'B'], { rules: { without: ['and'], withoutWhy: bi('В ответе не должно быть связки ∧: задача в том, чтобы пронести отрицание внутрь по закону де Моргана.', 'The answer must not contain ∧: the task is to carry the negation inside by De Morgan’s law.') }, mistakes: [{ id: 'not-or', answer: '~A & ~B', why: bi('¬A ∧ ¬B равносильно ¬(A ∨ B), а не ¬(A ∧ B): пройдя внутрь, отрицание меняет «и» на «или».', '¬A ∧ ¬B is equivalent to ¬(A ∨ B), not to ¬(A ∧ B): passing inside, the negation turns “and” into “or”.') }] }) }),
    task({ id: id('t-imp-or'), title: bi('Импликация через «или»', 'An implication through “or”'), prompt: bi('Запишите формулу, равносильную A → ¬B, в которой нет связки →.', 'Write a formula equivalent to A → ¬B that has no → connective.'), spec: propSpec('¬A ∨ ¬B', ['A', 'B'], { rules: { without: ['imp', 'iff'], withoutWhy: bi('В ответе не должно быть стрелок: выразите импликацию через ¬ и ∨.', 'The answer must contain no arrows: express the implication with ¬ and ∨.') } }) }),
    text(
      'tautology',
      'Формулу, истинную в каждой строке своей таблицы, называют [[csmath.tautology|тавтологией]]. Тавтология истинна не из-за того, что известно о мире, а из-за своего устройства. A ∨ ¬A — тавтология: что бы ни означало A, одно из двух верно. Формула A ↔ B («A тогда и только тогда, когда B») истинна там, где у A и B одно значение, и две формулы F и G равносильны ровно тогда, когда F ↔ G — тавтология.',
      'A formula that is true in every row of its table is called a [[csmath.tautology|tautology]]. A tautology is true not because of what is known about the world but because of how it is built. A ∨ ¬A is a tautology: whatever A means, one of the two holds. The formula A ↔ B (“A if and only if B”) is true where A and B have the same value, and two formulas F and G are equivalent exactly when F ↔ G is a tautology.',
    ),
    task({ id: id('t-taut'), title: bi('Сколько строк истинны', 'How many rows are true'), prompt: bi('В скольких строках таблицы истинна формула (A → B) ∨ (B → A)?', 'In how many rows of the table is the formula (A → B) ∨ (B → A) true?'), spec: { type: 'number', value: '4', hints: [bi('Импликация A → B ложна только в строке 10, а B → A — только в строке 01. Может ли дизъюнкция двух импликаций быть ложной хоть где-нибудь?', 'The implication A → B is false only in the row 10, and B → A only in the row 01. Can the disjunction of the two implications be false anywhere?')] } }),
    quiz('exit', [
      mcq(id('q-imp-false'), bi('Когда высказывание «если сборка прошла, то тесты зелёные» ложно?', 'When is the proposition “if the build passed, the tests are green” false?'), options(
        [bi('Когда сборка прошла, а тесты не зелёные', 'When the build passed and the tests are not green'), bi('Да: импликация ложна только при истинной посылке и ложном заключении.', 'Yes: an implication is false only with a true premise and a false conclusion.')],
        [bi('Когда сборка не прошла', 'When the build did not pass'), bi('При ложной посылке импликация истинна, что бы ни было с тестами.', 'With a false premise the implication is true whatever happens to the tests.')],
        [bi('Когда тесты зелёные, а сборка не прошла', 'When the tests are green and the build did not pass'), bi('Такой случай соответствует строке «0 → 1», а в ней импликация истинна.', 'This is the row “0 → 1”, and in it the implication is true.')],
      ), { concepts: ['csmath.implication'], key: true }),
    ]),
    text('next', 'Пока высказывания говорили о чём-то одном: об этой карточке, об этом запросе. Следующий урок учит говорить «для каждого сервиса» и «найдётся пользователь», и для этого понадобятся новые знаки.', 'So far propositions have spoken about one thing: this card, this request. The next lesson teaches how to say “for every service” and “there is a user”, and new signs will be needed for that.', 'exit'),
  ],
};

// ── 1.3 Predicates and quantifiers ──

const L13: Lesson = {
  id: L('quantifiers'),
  block: 'csmath',
  title: bi('Предикаты и кванторы', 'Predicates and quantifiers'),
  summary: bi('Вы записываете утверждения «для каждого» и «существует» формулами, проверяете их на мире из фигур и учитесь отрицать формулы с кванторами.', 'You write statements with “for every” and “there exists” as formulas, check them on a world of figures and learn to negate formulas with quantifiers.'),
  introduces: ['csmath.predicate', 'csmath.quantifier', 'csmath.negation-rules'],
  uses: ['csmath.proposition', 'csmath.connective', 'csmath.implication', 'csmath.logical-equivalence'],
  tier: 'core',
  minutes: 40,
  sources: both(S.forallx, S.mcs, lpl),
  sections: [
    text(
      'hook',
      'Две фразы из регламента команды: «у каждого сервиса есть владелец» и «есть владелец у каждого сервиса». Первая требует, чтобы у любого сервиса нашёлся свой ответственный, хотя у разных сервисов они могут быть разными. Вторую легко прочесть так, будто есть один человек, который владеет всеми сервисами сразу. Слова почти те же, а смысл разный, и разница в том, в каком порядке стоят «каждый» и «есть». Языку высказываний из прошлых уроков эту разницу не выразить: он говорит только о конкретных запросах и карточках.',
      'Two sentences from a team’s rulebook: “every service has an owner” and “there is an owner of every service”. The first requires that each service have someone responsible for it, though different services may have different people. The second is easily read as if one person owned all the services at once. The words are almost the same, the meaning differs, and the difference lies in the order of “every” and “there is”. The language of propositions from the previous lessons cannot express this difference: it speaks only about particular requests and cards.',
      'hook',
    ),
    text(
      'predicate',
      '[[csmath.predicate|Предикат]] — это утверждение с переменными, которое становится высказыванием, когда вместо переменных подставлены предметы. «x — квадрат» само по себе ни истинно, ни ложно, но для конкретной фигуры становится истинным или ложным. Предикаты записывают заглавной буквой перед переменными: Sx значит «x — квадрат», а Lxy значит «x левее y». У предиката может быть одна переменная, как у Sx, или две, как у Lxy.\n\n[[csmath.quantifier|Кванторы]] говорят, для скольких предметов верен предикат. Квантор всеобщности ∀x читается «для каждого x», квантор существования ∃x — «существует x». Формула ∀x Sx значит «каждый предмет — квадрат», а ∃x Sx — «хотя бы один предмет — квадрат». Чаще всего ∀ сочетается с импликацией, а ∃ с конъюнкцией: «каждый квадрат большой» записывают ∀x (Sx → Bx), а «есть большой квадрат» — ∃x (Sx ∧ Bx).',
      'A [[csmath.predicate|predicate]] is a statement with variables that becomes a proposition when objects are put in place of the variables. “x is a square” is neither true nor false by itself, but it becomes true or false for a particular figure. Predicates are written as a capital letter before the variables: Sx means “x is a square”, and Lxy means “x is left of y”. A predicate may have one variable, like Sx, or two, like Lxy.\n\n[[csmath.quantifier|Quantifiers]] say for how many objects a predicate holds. The universal quantifier ∀x reads “for every x”, the existential quantifier ∃x reads “there exists x”. The formula ∀x Sx means “every object is a square”, and ∃x Sx “at least one object is a square”. Most often ∀ goes with an implication and ∃ with a conjunction: “every square is large” is written ∀x (Sx → Bx), and “there is a large square” ∃x (Sx ∧ Bx).',
    ),
    text(
      'world-intro',
      'Модель ниже — маленький мир, о котором говорят формулы. Её устроили по образцу учебной программы «Мир Тарского» Джона Барвайза и Джона Этчеменди. На доске шесть фигур, а модель проверяет формулу фигура за фигурой и отмечает фигуру, на которой решилось значение формулы. Для формулы с ∃ модель отмечает свидетеля, то есть фигуру, на которой выполнена часть формулы после квантора. Для формулы с ∀ она отмечает фигуру, на которой эта часть ложна.',
      'The model below is a small world that the formulas speak about. It was built after the teaching program “Tarski’s World” by Jon Barwise and John Etchemendy. Six figures stand on the board, and the model checks the formula figure by figure and marks the figure that decided its value. For a formula with ∃ the model marks a witness, the figure on which the part of the formula after the quantifier holds. For a formula with ∀ it marks the figure on which that part is false.',
      'look',
    ),
    model('world', 'csmath.m01.world', bi(
      'Ручка «Формула» выбирает формулу из списка, а поле под доской принимает вашу собственную. Ручка «Фигура, которую меняем» выбирает фигуру, а кнопки «Фигуру влево», «Сменить форму» и другие её меняют. Кнопка «Шаг вперёд» проверяет формулу на очередной фигуре. Начните с первой формулы, затем выберите вторую и ответьте на вопрос модели.',
      'The Formula knob picks a formula from the list, and the field under the board takes your own. The knob The figure to change picks a figure, and the Figure left, Change the shape and other buttons change it. The Step forward button checks the formula on the next figure. Start with the first formula, then choose the second and answer the model’s question.',
    )),
    text(
      'order',
      'Первая формула ∀x (Sx → ∃y (Cy ∧ Lyx)) говорит, что для каждого квадрата найдётся круг левее него, причём для разных квадратов это могут быть разные круги. Вторая ∃y (Cy ∧ ∀x (Sx → Lyx)) требует одного круга, который левее всех квадратов сразу. Из второй следует первая, а обратно нет, и в модели легко построить мир, где первая истинна, а вторая ложна. Так и с владельцами: «у каждого сервиса есть владелец» записывается ∀x (Sx → ∃y Oyx), а «есть один владелец всех сервисов» — ∃y ∀x (Sx → Oyx).',
      'The first formula ∀x (Sx → ∃y (Cy ∧ Lyx)) says that for every square there is a circle to its left, and different squares may have different circles. The second, ∃y (Cy ∧ ∀x (Sx → Lyx)), requires one circle that is left of all the squares at once. The first follows from the second but not the other way round, and in the model it is easy to build a world where the first is true and the second false. It is the same with owners: “every service has an owner” is written ∀x (Sx → ∃y Oyx), and “there is one owner of all services” ∃y ∀x (Sx → Oyx).',
    ),
    text(
      'negation',
      'Чтобы формула «для каждого квадрата найдётся круг левее» стала ложной, хватит одного квадрата, левее которого нет ни одного круга. В этом и состоят правила [[csmath.negation-rules|отрицания кванторов]]: ¬∀x P(x) равносильно ∃x ¬P(x), а ¬∃x P(x) равносильно ∀x ¬P(x). Отрицание, проходя через квантор, меняет его на противоположный.\n\nОтрицание сложной формулы проносят внутрь шаг за шагом. Начнём с ¬∀x (Sx → ∃y (Cy ∧ Lyx)). Сначала ¬∀ превращается в ∃¬, и получается ∃x ¬(Sx → ∃y (Cy ∧ Lyx)). Отрицание импликации P → Q равносильно P ∧ ¬Q, поэтому дальше выходит ∃x (Sx ∧ ¬∃y (Cy ∧ Lyx)). Затем ¬∃ превращается в ∀¬: ∃x (Sx ∧ ∀y ¬(Cy ∧ Lyx)). Закон де Моргана и ещё одна замена ¬P ∨ ¬Q на P → ¬Q дают итог ∃x (Sx ∧ ∀y (Cy → ¬Lyx)): есть квадрат, левее которого нет ни одного круга. Исходное отрицание и этот итог записаны в модели пятой и шестой формулами, и при любой расстановке фигур их значения совпадают.',
      'To make the formula “for every square there is a circle to its left” false, one square with no circle to its left is enough. This is what the rules of [[csmath.negation-rules|negating quantifiers]] say: ¬∀x P(x) is equivalent to ∃x ¬P(x), and ¬∃x P(x) is equivalent to ∀x ¬P(x). A negation passing through a quantifier turns it into the other one.\n\nThe negation of a compound formula is carried inside step by step. Start with ¬∀x (Sx → ∃y (Cy ∧ Lyx)). First ¬∀ turns into ∃¬, which gives ∃x ¬(Sx → ∃y (Cy ∧ Lyx)). The negation of an implication P → Q is equivalent to P ∧ ¬Q, so next comes ∃x (Sx ∧ ¬∃y (Cy ∧ Lyx)). Then ¬∃ turns into ∀¬: ∃x (Sx ∧ ∀y ¬(Cy ∧ Lyx)). De Morgan’s law and one more replacement of ¬P ∨ ¬Q by P → ¬Q give the result ∃x (Sx ∧ ∀y (Cy → ¬Lyx)): there is a square with no circle to its left. The original negation and this result are the fifth and sixth formulas of the model, and in every layout of figures their values match.',
      'explain',
    ),
    quiz('q-neg', [
      mcq(id('q-neg-all'), bi('Как отрицать «каждый запрос обработан меньше чем за секунду»?', 'How do you negate “every request was handled in under a second”?'), options(
        [bi('Есть запрос, обработанный за секунду или дольше', 'There is a request that took a second or longer'), bi('Да: ¬∀ превращается в ∃¬, и хватает одного медленного запроса.', 'Yes: ¬∀ turns into ∃¬, and one slow request is enough.')],
        [bi('Каждый запрос обработан за секунду или дольше', 'Every request took a second or longer to be handled'), bi('Такое утверждение гораздо сильнее отрицания: отрицание квантора меняет ∀ на ∃, а здесь ∀ остался.', 'This statement is much stronger than the negation: negating the quantifier turns ∀ into ∃, and here ∀ remains.')],
        [bi('Ни один запрос не обработан меньше чем за секунду', 'No request was handled in under a second'), bi('Эта фраза означает то же, что «каждый запрос обработан за секунду или дольше», и она сильнее отрицания.', 'This is the same as “every request took a second or longer”, and it is stronger than the negation.')],
      ), { concepts: ['csmath.negation-rules'] }),
    ]),
    task({ id: id('t-neg1'), title: bi('Отрицание формулы с одним квантором', 'Negating a formula with one quantifier'), prompt: bi('Запишите отрицание формулы ∀x (Px → Qx) так, чтобы знак ¬ стоял только перед предикатами.', 'Write the negation of ∀x (Px → Qx) so that the sign ¬ stands only before predicates.'), spec: foSpec('∃x (Px ∧ ¬Qx)', { inside: true, hints: [bi('Сначала ¬∀ превращается в ∃¬, затем отрицание импликации P → Q равносильно P ∧ ¬Q.', 'First ¬∀ turns into ∃¬, then the negation of the implication P → Q is equivalent to P ∧ ¬Q.')] }) }),
    task({ id: id('t-neg2'), title: bi('Отрицание формулы с двумя кванторами', 'Negating a formula with two quantifiers'), prompt: bi('Запишите отрицание формулы ∃x ∀y Rxy так, чтобы знак ¬ стоял только перед предикатом.', 'Write the negation of ∃x ∀y Rxy so that the sign ¬ stands only before the predicate.'), spec: foSpec('∀x ∃y ¬Rxy', { inside: true }) }),
    task({ id: id('t-owner'), title: bi('Регламент формулой', 'The rulebook as a formula'), prompt: bi('Пусть Sx значит «x — сервис», а Oyx — «y владеет x». Запишите формулой «у каждого сервиса есть владелец».', 'Let Sx mean “x is a service” and Oyx “y owns x”. Write as a formula “every service has an owner”.'), spec: foSpec('∀x (Sx → ∃y Oyx)') }),
    task({ id: id('t-neg3'), title: bi('Отрицание регламента', 'Negating the rulebook'), prompt: bi('С теми же предикатами запишите отрицание фразы «у каждого сервиса есть владелец» так, чтобы ¬ стоял только перед предикатами.', 'With the same predicates, write the negation of “every service has an owner” so that ¬ stands only before predicates.'), spec: foSpec('∃x (Sx ∧ ∀y ¬Oyx)', { inside: true }) }, { levels: ['intermediate', 'experienced'] }),
    quiz('exit', [
      mcq(id('q-order'), bi('Какая формула говорит, что у каждого сервиса есть свой владелец, возможно, у каждого другой?', 'Which formula says that every service has an owner, possibly a different one for each?'), options(
        ['∀x (Sx → ∃y Oyx)', bi('Да: в этой формуле для каждого сервиса x находится свой владелец y.', 'Yes: in this formula each service x has its own owner y.')],
        ['∃y ∀x (Sx → Oyx)', bi('В этой формуле один владелец y отвечает за все сервисы сразу, а это более сильное утверждение.', 'In this formula one owner y is responsible for all the services at once, which is a stronger statement.')],
        ['∃x (Sx ∧ ∃y Oyx)', bi('Эта формула говорит только, что хотя бы у одного сервиса есть владелец.', 'This formula says only that at least one service has an owner.')],
      ), { concepts: ['csmath.quantifier'], key: true }),
    ]),
    text('next', 'Следующий урок возвращается к логике высказываний и показывает, как формулы превращаются в электрические схемы и почему задача «найти значения, при которых формула истинна» стоит за установкой пакетов в операционных системах.', 'The next lesson returns to propositional logic and shows how formulas turn into electrical circuits and why the task “find the values that make a formula true” stands behind installing packages in operating systems.', 'exit'),
  ],
};

// ── 1.4 Circuits and satisfiability ──

const L14: Lesson = {
  id: L('circuits-sat'),
  block: 'csmath',
  title: bi('Логика в схемах и задача выполнимости', 'Logic in circuits and the satisfiability problem'),
  summary: bi('Вы видите формулу в виде схемы из вентилей, узнаёте, что такое задача выполнимости и конъюнктивная нормальная форма, и знакомитесь с Джорджем Булем, который превратил логику в алгебру.', 'You see a formula as a circuit of gates, learn what the satisfiability problem and conjunctive normal form are, and meet George Boole, who turned logic into algebra.'),
  introduces: ['csmath.boolean-circuit', 'csmath.sat', 'csmath.cnf'],
  uses: ['csmath.proposition', 'csmath.connective', 'csmath.truth-table', 'csmath.implication'],
  tier: 'core',
  minutes: 30,
  sources: both(S.mcs, boole, shannon, libsolv),
  sections: [
    text(
      'hook',
      'Менеджер пакетов собирается поставить редактор. Редактору нужна библиотека шрифтов версии 2 или 3, библиотеке версии 3 нужна новая библиотека изображений, а уже установленная программа просмотра несовместима с этой новой библиотекой. Можно ли выбрать версии так, чтобы все требования выполнялись одновременно? Каждое требование — это высказывание о том, какой пакет стоит, и вопрос сводится к тому, можно ли сделать истинными их все.',
      'A package manager is about to install an editor. The editor needs the font library in version 2 or 3, version 3 of the library needs the new image library, and an already installed viewer is incompatible with that new library. Can versions be chosen so that all the requirements hold at once? Each requirement is a proposition about which package is installed, and the question comes down to whether all of them can be made true.',
      'hook',
    ),
    text(
      'circuit',
      'Каждую формулу логики высказываний можно собрать в [[csmath.boolean-circuit|логическую схему]] из вентилей. Вентиль И выдаёт 1, когда на обоих его входах 1; вентиль ИЛИ выдаёт 1, когда хотя бы на одном входе 1; вентиль НЕ переворачивает значение. Вентили соединяют в том же порядке, в каком считают формулу: сначала внутренние части, потом главная связка. Процессор компьютера состоит из миллиардов таких вентилей, собранных из транзисторов.',
      'Every formula of propositional logic can be built as a [[csmath.boolean-circuit|boolean circuit]] of gates. An AND gate gives 1 when both its inputs are 1; an OR gate gives 1 when at least one input is 1; a NOT gate flips the value. The gates are connected in the same order in which the formula is computed: inner parts first, then the main connective. A computer’s processor consists of billions of such gates built from transistors.',
      'look',
    ),
    model('gates', 'csmath.m01.gates', bi(
      'Ручка «Формула» выбирает формулу, по которой строится схема, а переключатели «Вход A = 1» и другие задают значения на входах. Кнопка «Шаг вперёд» заставляет вентили срабатывать по одному. Ручка «Что делает модель» переключает модель в режим перебора всех строк. Переключатель «Сломать» заменяет ближайший к выходу вентиль И или ИЛИ другим вентилем, и в режиме перебора видно, в каких строках схема разошлась с формулой.',
      'The Formula knob picks the formula the circuit is built from, and the Input A = 1 toggles and the others set the values at the inputs. The Step forward button fires the gates one by one. The knob What the model does switches the model to trying every row. The Break it switch replaces the AND or OR gate nearest the output with a different gate, and in search mode you can see in which rows the circuit differs from the formula.',
    )),
    text(
      'sat',
      'В режиме перебора модель решала [[csmath.sat|задачу выполнимости]], которую называют SAT: даны формула и вопрос, есть ли такие значения переменных, при которых она истинна. Формулу, у которой такие значения есть, называют выполнимой. Перебор отвечает на этот вопрос всегда, но число строк удваивается с каждой переменной: у формулы со ста переменными строк больше, чем можно проверить за всё время существования Вселенной. Программы-решатели SAT устроены хитрее перебора и на практических формулах с тысячами переменных часто находят ответ за секунды. Например, свободная библиотека libsolv, которая разрешает зависимости пакетов, описывает себя как решатель на алгоритме выполнимости.\n\nРешатели принимают формулы в [[csmath.cnf|конъюнктивной нормальной форме]], сокращённо КНФ: это конъюнкция скобок, а внутри каждой скобки стоит дизъюнкция переменных или их отрицаний. Скобки называют дизъюнктами. Требования к пакетам так и записываются. Требование «шрифты версии 2 или 3» даёт дизъюнкт (F2 ∨ F3). Требование «если стоят шрифты версии 3, то стоит и новая библиотека изображений» даёт дизъюнкт (¬F3 ∨ I). Требование «программа просмотра несовместима с новой библиотекой изображений» даёт дизъюнкт (¬I). Формула (F2 ∨ F3) ∧ (¬F3 ∨ I) ∧ (¬I) выполнима: подходит F2 = 1, F3 = 0, I = 0.',
      'In search mode the model was solving the [[csmath.sat|satisfiability problem]], known as SAT: given a formula, are there values of its variables on which it is true? A formula that has such values is called satisfiable. Brute force always answers the question, but the number of rows doubles with every variable: a formula with a hundred variables has more rows than could be checked in the whole lifetime of the universe. SAT solver programs are cleverer than brute force and on practical formulas with thousands of variables often find the answer in seconds. For example, the free library libsolv, which resolves package dependencies, describes itself as a solver built on a satisfiability algorithm.\n\nSolvers take formulas in [[csmath.cnf|conjunctive normal form]], CNF for short: a conjunction of brackets, each holding a disjunction of variables or their negations. The brackets are called clauses. Package requirements are written exactly this way. The requirement “fonts in version 2 or 3” gives the clause (F2 ∨ F3). The requirement “if fonts version 3 is installed, the new image library is installed too” gives the clause (¬F3 ∨ I). The requirement “the viewer is incompatible with the new image library” gives the clause (¬I). The formula (F2 ∨ F3) ∧ (¬F3 ∨ I) ∧ (¬I) is satisfiable: F2 = 1, F3 = 0, I = 0 fits.',
    ),
    task({ id: id('t-rows'), title: bi('Число строк перебора', 'The number of rows to search'), prompt: bi('Формула зависимостей содержит 12 переменных. Сколько строк придётся проверить перебору в худшем случае?', 'A dependency formula has 12 variables. How many rows must brute force check in the worst case?'), spec: { type: 'number', value: '4096', mistakes: [{ id: 'times', answer: '24', why: bi('Каждая переменная не прибавляет две строки, а удваивает их число: 2 · 2 · … · 2, двенадцать раз.', 'Each variable does not add two rows, it doubles their number: 2 · 2 · … · 2, twelve times.') }, { id: 'square', answer: '144', why: bi('12² не подходит: число строк равно 2 в степени числа переменных.', '12² does not fit: the number of rows is 2 to the power of the number of variables.') }] } }),
    task({
      id: id('t-sat'),
      title: bi('Найдите выполняющий набор', 'Find a satisfying assignment'),
      prompt: bi('Найдите значения A, B, C, при которых истинна формула (A ∨ B) ∧ (¬A ∨ C) ∧ (¬B ∨ ¬C) ∧ (¬C ∨ A). Впишите три числа 1 или 0 через запятую в порядке A, B, C.', 'Find values of A, B, C on which the formula (A ∨ B) ∧ (¬A ∨ C) ∧ (¬B ∨ ¬C) ∧ (¬C ∨ A) is true. Type three numbers 1 or 0 separated by commas, in the order A, B, C.'),
      spec: {
        type: 'predicate', parse: 'list', example: '1, 0, 1',
        test: (inp) => {
          if (inp.kind !== 'list' || inp.values.length !== 3 || inp.values.some((v) => v !== 0 && v !== 1)) return { pass: false, why: bi('Нужны три числа, каждое 1 или 0.', 'Three numbers are needed, each 1 or 0.') };
          const [a, b, c] = inp.values.map((v) => v === 1);
          const cl = [a || b, !a || c, !b || !c, !c || a];
          const bad = cl.findIndex((x) => !x);
          return bad < 0 ? true : { pass: false, why: bi(`При этих значениях ложен дизъюнкт номер ${bad + 1}, а в КНФ должны быть истинны все.`, `With these values clause number ${bad + 1} is false, and in CNF all of them must be true.`) };
        },
      },
    }),
    task({ id: id('t-count'), title: bi('Сколько наборов подходят', 'How many assignments fit'), prompt: bi('В скольких из восьми строк таблицы истинна формула {f}?', 'In how many of the eight rows of the table is the formula {f} true?'), gen: trueRows }),
    ...history(
      'boole',
      bi('Откуда взялась алгебра логики', 'Where the algebra of logic came from'),
      bi('В 1854 году Джордж Буль предложил алгебру, где переменные принимают только значения 0 и 1, а в 1938 году Клод Шеннон показал, что по её законам работают релейные схемы.', 'In 1854 George Boole proposed an algebra in which variables take only the values 0 and 1, and in 1938 Claude Shannon showed that relay circuits obey its laws.'),
      bi(
        'Английский математик Джордж Буль хотел записать законы рассуждения так же, как записывают законы арифметики. В книге «Исследование законов мышления» 1854 года он заметил, что символы его логики подчиняются особому закону x² = x, а среди чисел этому закону подчиняются только 0 и 1. Отсюда он вывел, что логику можно считать алгеброй, в которой переменные принимают только значения 0 и 1, и эта алгебра теперь называется булевой.\n\nПочти сто лет она оставалась разделом логики. В 1938 году молодой инженер Клод Шеннон опубликовал статью «Символический анализ релейных и переключательных схем» и показал, что последовательно соединённые контакты реле работают как «и», параллельные — как «или», а значит, схему можно рассчитать и упростить по законам Буля, не собирая её. Модель «Выключатели и лампа» из урока «Высказывания и связки» повторяет наблюдение Шеннона, и вентили из модели этого урока выросли из той же идеи.',
        'The English mathematician George Boole wanted to write the laws of reasoning the way the laws of arithmetic are written. In his 1854 book “An Investigation of the Laws of Thought” he noticed that the symbols of his logic obey a special law, x² = x, and among numbers only 0 and 1 obey it. From this he concluded that logic can be treated as an algebra whose variables take only the values 0 and 1, and this algebra is now called Boolean.\n\nFor almost a hundred years it remained a part of logic. In 1938 the young engineer Claude Shannon published the paper “A Symbolic Analysis of Relay and Switching Circuits” and showed that relay contacts connected one after another work as “and” and those connected side by side as “or”, so a circuit can be calculated and simplified by Boole’s laws without building it. The Switches and a lamp model of the lesson “Propositions and connectives” repeats Shannon’s observation, and the gates in this lesson’s model grew out of the same idea.',
      ),
    ),
    quiz('exit', [
      mcq(id('q-cnf'), bi('Какая из формул записана в конъюнктивной нормальной форме?', 'Which formula is written in conjunctive normal form?'), options(
        ['(A ∨ ¬B) ∧ (B ∨ C) ∧ ¬C', bi('Да: это конъюнкция скобок, внутри каждой только дизъюнкция переменных и их отрицаний.', 'Yes: a conjunction of brackets, each holding only a disjunction of variables and their negations.')],
        ['(A ∧ B) ∨ (C ∧ ¬A) ∨ ¬B', bi('Здесь главная связка — дизъюнкция, а внутри скобок конъюнкции; в КНФ всё наоборот.', 'Here the main connective is a disjunction with a conjunction inside the bracket; CNF is the other way round.')],
        ['¬(A ∨ B) ∧ (C ∨ ¬A) ∧ B', bi('Отрицание стоит перед скобкой, а в КНФ оно может стоять только перед переменной.', 'The negation stands before a bracket, while in CNF it may stand only before a variable.')],
      ), { concepts: ['csmath.cnf'], key: true }),
    ]),
    text('next', 'Таблицы и перебор проверяют формулу механически, но таблица вырастает вдвое с каждой новой переменной. Следующий урок даёт другой способ убедиться, что из одних формул следует другая: вывод по правилам, шаг за шагом.', 'Tables and brute force check a formula mechanically, but the table doubles with every new variable. The next lesson gives another way to be sure that one formula follows from others: deduction by rules, step by step.', 'exit'),
  ],
};

// ── 1.5 Natural deduction ──

const FITCH_HOWTO = howto(
  'fitch-howto',
  'Доказательство пишется строками. В каждой строке три поля: формула, правило и номера строк, на которые правило ссылается. Посылки задачи стоят в начале с правилом PR. Кнопка «Открыть подвывод» начинает вложенную лесенку с допущения (правило AS), кнопка «Закрыть подвывод» возвращает на уровень выше, а кнопка «Закрыть и начать соседний подвывод» сразу открывает второй подвывод рядом с первым, как требует правило ∨E. Первая строка каждого подвывода отмечена уголком ┌. Правило выбирается из списка «Правило» в той же строке, а строка «Что значат правила в списке «Правило»» над выводом раскрывает памятку: что разрешает каждое правило. Ссылка на подвывод записывается диапазоном строк: 3–5. Кнопка «Проверить» отмечает каждую строку и объясняет, что не так в неверной строке.',
  'A proof is written in lines. Each line has three fields: the formula, the rule and the numbers of the lines the rule cites. The premises of the problem come first with the rule PR. The Open subproof button starts a nested ladder with an assumption (the rule AS), Close subproof returns one level up, and Close it and start the next subproof opens a second subproof right next to the first, as the rule ∨E requires. The first line of every subproof is marked with a corner ┌. The rule is chosen from the Rule list in the same line, and the line What the rules in the Rule list mean above the proof opens a reminder of what each rule allows. A citation of a subproof is written as a range of lines: 3–5. The Check button marks every line and explains what is wrong in an incorrect one.',
);

const L15: Lesson = {
  id: L('deduction'),
  block: 'csmath',
  title: bi('Вывод по правилам', 'Deduction by rules'),
  summary: bi('Вы осваиваете естественный вывод в системе Фитча: у каждой связки есть правило введения и правило удаления, а допущения действуют только внутри вложенных подвыводов. Первые три вывода вы строите сами, и проверка отмечает каждую строку.', 'You learn natural deduction in the Fitch system: every connective has an introduction rule and an elimination rule, and assumptions hold only inside nested subproofs. You build the first three proofs yourself, and the check marks every line.'),
  introduces: ['csmath.natural-deduction'],
  uses: ['csmath.proposition', 'csmath.connective', 'csmath.implication', 'csmath.truth-table', 'csmath.tautology'],
  tier: 'core',
  minutes: 35,
  sources: both(S.forallx, lpl),
  sections: [
    text(
      'hook',
      'Таблица истинности формулы с тридцатью переменными занимает больше миллиарда строк, и никто не станет её выписывать. Математики так и не делают: они выводят одно утверждение из другого короткими шагами, каждый из которых очевидно верен. [[csmath.natural-deduction|Естественный вывод]] делает такие шаги точными. У каждой связки в нём есть правило введения, которое говорит, как получить формулу с этой связкой, и правило удаления, которое говорит, что из неё можно извлечь. Этот урок пользуется записью Фитча из открытого учебника «forall x: Calgary»: вывод выглядит как лесенка, где каждая вложенная ступень начинается с допущения.',
      'The truth table of a formula with thirty variables has over a billion rows, and nobody is going to write it out. Mathematicians do not: they derive one statement from another in short steps, each of which is plainly valid. [[csmath.natural-deduction|Natural deduction]] makes such steps precise. In it every connective has an introduction rule, which says how to obtain a formula with that connective, and an elimination rule, which says what can be extracted from it. This lesson uses Fitch’s notation from the open textbook “forall x: Calgary”: a proof looks like a ladder in which every nested step begins with an assumption.',
      'hook',
    ),
    text(
      'rules',
      'Правила для «и» самые простые. Удаление ∧E: из строки A ∧ B можно записать A или B. Введение ∧I: из строк A и B можно записать A ∧ B. Для импликации удаление →E знакомо по обычным рассуждениям: из A → B и A следует B. Введение →I устроено иначе: чтобы доказать A → B, откройте подвывод с допущением A, выведите внутри него B и закройте подвывод. Пока подвывод открыт, допущение действует, а после закрытия на строки внутри него ссылаться нельзя, можно сослаться только на подвывод целиком, диапазоном строк.\n\nДля отрицания есть особая формула ⊥, «противоречие». Удаление ¬E: из A и ¬A можно записать ⊥. Введение ¬I: если допущение A привело внутри подвывода к ⊥, закройте подвывод и запишите ¬A. Правило X позволяет из ⊥ записать любую формулу; это и есть «из лжи следует что угодно» из урока «Импликация, равносильность и тавтология». Введение ∨I из A даёт A ∨ B. Удаление ∨E разбирает A ∨ B двумя подвыводами: если из допущения A выводится C и из допущения B выводится C, то C следует из A ∨ B. Правило R повторяет строку, которая уже есть выше.',
      'The rules for “and” are the simplest. Elimination ∧E: from a line A ∧ B you may write A or B. Introduction ∧I: from lines A and B you may write A ∧ B. For the implication, the elimination →E is familiar from everyday reasoning: from A → B and A follows B. The introduction →I works differently: to prove A → B, open a subproof with the assumption A, derive B inside it and close the subproof. While the subproof is open the assumption holds, and after it is closed the lines inside it cannot be cited; only the whole subproof can be cited, as a range of lines.\n\nFor negation there is a special formula ⊥, “contradiction”. Elimination ¬E: from A and ¬A you may write ⊥. Introduction ¬I: if the assumption A led to ⊥ inside a subproof, close the subproof and write ¬A. The rule X lets you write any formula from ⊥; this is the “anything follows from a falsehood” of the lesson “Implication, equivalence and tautology”. Introduction ∨I gives A ∨ B from A. Elimination ∨E takes A ∨ B apart with two subproofs: if C follows from the assumption A and C follows from the assumption B, then C follows from A ∨ B. The rule R repeats a line already written above.',
      'explain',
    ),
    FITCH_HOWTO,
    proof('p-and-swap', AND_SWAP, bi('Переставить члены конъюнкции', 'Swap the conjuncts'), bi('Выведите B ∧ A из посылки A ∧ B. Понадобятся только правила ∧E и ∧I.', 'Derive B ∧ A from the premise A ∧ B. Only the rules ∧E and ∧I are needed.')),
    proof('p-chain', CHAIN, bi('Цепочка импликаций', 'A chain of implications'), bi('Выведите C из посылок A, A → B и B → C.', 'Derive C from the premises A, A → B and B → C.')),
    text(
      'subproof',
      'Третий вывод требует подвывода. Цель — импликация A → C, а значит, по правилу →I нужно допустить A и внутри подвывода дойти до C. Внутри подвывода пригодятся обе посылки: из A и A → B следует B, а из B и B → C следует C. Когда C получено, подвывод закрывается, и последняя строка ссылается на него целиком.',
      'The third proof needs a subproof. The goal is the implication A → C, so by the rule →I you must assume A and reach C inside the subproof. Both premises help there: B follows from A and A → B, and C follows from B and B → C. Once C is obtained, the subproof is closed, and the last line cites it as a whole.',
    ),
    proof('p-hypo', HYPO, bi('Импликация через подвывод', 'An implication through a subproof'), bi('Выведите A → C из посылок A → B и B → C.', 'Derive A → C from the premises A → B and B → C.')),
    quiz('exit', [
      mcq(id('q-closed'), bi('Подвывод с допущением A закрыт на строке 5. Можно ли в строке 7 сослаться на строку 4 этого подвывода?', 'A subproof with the assumption A was closed at line 5. May line 7 cite line 4 of that subproof?'), options(
        [bi('Нет, допущение A снято', 'No, the assumption A is withdrawn'), bi('Верно: допущение A снято, и поэтому закрытый подвывод цитируют только целиком.', 'Right: the assumption A is withdrawn, which is why a closed subproof is cited only as a whole.')],
        [bi('Да, если строка 4 верна', 'Yes, if line 4 is correct'), bi('Строка 4 верна лишь при допущении A; вне подвывода это допущение снято.', 'Line 4 is correct only under the assumption A; outside the subproof the assumption is withdrawn.')],
      ), { concepts: ['csmath.natural-deduction'], key: true }),
    ]),
    text('next', 'В мастерской доказательств модуля вас ждут ещё шесть выводов, от того, что члены конъюнкции можно поменять местами, до закона, который связывает A → B с ¬B → ¬A; второй модуль даст этому закону имя и сделает его способом доказательства.', 'The module’s proof workshop holds six more proofs, from swapping the conjuncts of a conjunction to the law that connects A → B with ¬B → ¬A; the second module gives this law a name and turns it into a method of proof.', 'exit'),
  ],
};

// ── problems book ──

const PROBLEMS: Lesson = {
  id: L('m01.problems'),
  block: 'csmath',
  title: bi('Задачник модуля 1', 'Problems of module 1'),
  summary: bi('Восемнадцать задач вперемешку по всем урокам модуля: таблицы истинности, перевод фраз в формулы, отрицание кванторов, выполнимость и разбор чужих ошибок.', 'Eighteen mixed problems across all the lessons of the module: truth tables, translating sentences into formulas, negating quantifiers, satisfiability and other people’s mistakes.'),
  introduces: [],
  uses: ['csmath.truth-table', 'csmath.implication', 'csmath.logical-equivalence', 'csmath.negation-rules', 'csmath.sat', 'csmath.cnf'],
  tier: 'core',
  minutes: 60,
  sources: both(S.forallx, S.mcs),
  sections: [
    text('intro', 'Задачи идут не по порядку уроков, а вперемешку: так тренируется умение узнать, какой приём нужен, а не только применить приём, о котором только что прочитали. Числа и формулы в задачах с кнопкой «Другой вариант» меняются от попытки к попытке. Последние задачи предлагают найти ошибку в чужом решении.', 'The problems are not in the order of the lessons but mixed: this trains the skill of recognising which method is needed, not only applying the one you have just read about. Numbers and formulas in the problems with the Another variant button change from attempt to attempt. The last problems ask you to find the mistake in someone else’s solution.', 'explain'),
    MATH_HOWTO,
    task({ id: id('pb-1'), title: bi('Задача 1', 'Problem 1'), prompt: bi('Выпишите последний столбец таблицы истинности формулы {f} для строк 11, 10, 01, 00.', 'Write the last column of the truth table of {f} for the rows 11, 10, 01, 00.'), gen: ttColumn2 }),
    task({ id: id('pb-2'), title: bi('Задача 2', 'Problem 2'), prompt: bi('Пусть S — «сборка прошла», T — «тесты зелёные». Запишите формулой «выкладка разрешена, только если сборка прошла и тесты зелёные», обозначив выкладку буквой D.', 'Let S be “the build passed” and T “the tests are green”. Write as a formula “deployment is allowed only if the build passed and the tests are green”, denoting deployment by D.'), spec: propSpec('D → (S ∧ T)', ['D', 'S', 'T'], { mistakes: [{ id: 'reversed', answer: '(S & T) -> D', why: bi('«D, только если X» означает D → X: без X выкладки нет. Ваша формула говорит обратное: при прошедшей сборке и зелёных тестах выкладка обязательна.', '“D only if X” means D → X: without X there is no deployment. Your formula says the opposite: with a passed build and green tests deployment is required.') }] }) }),
    task({ id: id('pb-3'), title: bi('Задача 3', 'Problem 3'), prompt: bi('Запишите отрицание формулы ∀x ∃y (Px → Rxy) так, чтобы ¬ стоял только перед предикатами.', 'Write the negation of ∀x ∃y (Px → Rxy) so that ¬ stands only before predicates.'), spec: foSpec('∃x ∀y (Px ∧ ¬Rxy)', { inside: true }) }),
    task({ id: id('pb-4'), title: bi('Задача 4', 'Problem 4'), prompt: bi('В скольких из восьми строк таблицы истинна формула {f}?', 'In how many of the eight rows of the table is the formula {f} true?'), gen: trueRows }),
    task({ id: id('pb-5'), title: bi('Задача 5', 'Problem 5'), prompt: bi('Запишите формулу, равносильную ¬(A ∨ ¬B), в которой отрицание стоит только перед переменными.', 'Write a formula equivalent to ¬(A ∨ ¬B) in which negation stands only before variables.'), spec: propSpec('¬A ∧ B', ['A', 'B']) }),
    task({ id: id('pb-6'), title: bi('Задача 6', 'Problem 6'), prompt: bi('Выпишите последний столбец таблицы истинности формулы {f}: в ней {n} строк, от 111 до 000.', 'Write the last column of the truth table of {f}: it has {n} rows, from 111 to 000.'), gen: ttColumn3 }),
    task({ id: id('pb-7'), title: bi('Задача 7', 'Problem 7'), prompt: bi('Пусть Ux значит «x — пользователь», Gx — «x — группа», Mxy — «x состоит в y». Запишите формулой «каждый пользователь состоит хотя бы в одной группе».', 'Let Ux mean “x is a user”, Gx “x is a group”, Mxy “x is a member of y”. Write as a formula “every user is a member of at least one group”.'), spec: foSpec('∀x (Ux → ∃y (Gy ∧ Mxy))') }),
    task({ id: id('pb-8'), title: bi('Задача 8', 'Problem 8'), prompt: bi('Запишите формулу, равносильную A ↔ B, в которой нет стрелок.', 'Write a formula equivalent to A ↔ B that contains no arrows.'), spec: propSpec('(A ∧ B) ∨ (¬A ∧ ¬B)', ['A', 'B'], { rules: { without: ['imp', 'iff'], withoutWhy: bi('В ответе не должно быть стрелок → и ↔.', 'The answer must contain no arrows → or ↔.') } }) }),
    task({
      id: id('pb-9'), title: bi('Задача 9', 'Problem 9'),
      prompt: bi('Найдите значения A, B, C, D, при которых истинна формула (A ∨ B) ∧ (¬A ∨ ¬B) ∧ (B ∨ C) ∧ (¬C ∨ D) ∧ (¬D ∨ ¬B). Впишите четыре числа через запятую в порядке A, B, C, D.', 'Find values of A, B, C, D on which the formula (A ∨ B) ∧ (¬A ∨ ¬B) ∧ (B ∨ C) ∧ (¬C ∨ D) ∧ (¬D ∨ ¬B) is true. Type four numbers separated by commas in the order A, B, C, D.'),
      spec: {
        type: 'predicate', parse: 'list', example: '1, 0, 1, 1',
        test: (inp) => {
          if (inp.kind !== 'list' || inp.values.length !== 4 || inp.values.some((v) => v !== 0 && v !== 1)) return { pass: false, why: bi('Нужны четыре числа, каждое 1 или 0.', 'Four numbers are needed, each 1 or 0.') };
          const [a, b, c, d] = inp.values.map((v) => v === 1);
          const cl = [a || b, !a || !b, b || c, !c || d, !d || !b];
          const bad = cl.findIndex((x) => !x);
          return bad < 0 ? true : { pass: false, why: bi(`При этих значениях ложен дизъюнкт номер ${bad + 1}, а в КНФ должны быть истинны все дизъюнкты.`, `With these values clause number ${bad + 1} is false, and in CNF every clause must be true.`) };
        },
      },
    }),
    task({ id: id('pb-10'), title: bi('Задача 10', 'Problem 10'), prompt: bi('Запишите отрицание фразы «есть сервер, который отвечает на каждый запрос», если Sx — «x — сервер», Qy — «y — запрос», Axy — «x отвечает на y». Отрицание должно стоять только перед предикатами.', 'Write the negation of “there is a server that answers every request”, where Sx is “x is a server”, Qy “y is a request”, Axy “x answers y”. The negation must stand only before predicates.'), spec: foSpec('∀x (Sx → ∃y (Qy ∧ ¬Axy))', { inside: true }) }),
    task({ id: id('pb-11'), title: bi('Задача 11', 'Problem 11'), prompt: bi('Сколько строк в таблице истинности формулы с 7 переменными?', 'How many rows does the truth table of a formula with 7 variables have?'), spec: { type: 'number', value: '128' } }),
    task({ id: id('pb-12'), title: bi('Задача 12', 'Problem 12'), prompt: bi('Выпишите последний столбец таблицы истинности формулы {f} для строк 11, 10, 01, 00.', 'Write the last column of the truth table of {f} for the rows 11, 10, 01, 00.'), gen: ttColumn2 }),
    task({ id: id('pb-13'), title: bi('Задача 13', 'Problem 13'), prompt: bi('Правило склада: «если заказ срочный, его отправляют сегодня, а если он не срочный, то завтра». Пусть U — «заказ срочный», D — «отправлен сегодня», M — «отправлен завтра». Запишите правило одной формулой.', 'A warehouse rule: “if an order is urgent, it ships today, and if it is not urgent, it ships tomorrow”. Let U be “the order is urgent”, D “shipped today”, M “shipped tomorrow”. Write the rule as one formula.'), spec: propSpec('(U → D) ∧ (¬U → M)', ['U', 'D', 'M']) }),
    task({ id: id('pb-14'), title: bi('Задача 14', 'Problem 14'), prompt: bi('Запишите формулу, равносильную ¬(A → B), без стрелок и так, чтобы отрицание стояло только перед переменными.', 'Write a formula equivalent to ¬(A → B) without arrows and with negation only before variables.'), spec: propSpec('A ∧ ¬B', ['A', 'B'], { rules: { without: ['imp', 'iff'], withoutWhy: bi('В ответе не должно быть стрелок.', 'The answer must contain no arrows.') } }) }),
    task({ id: id('pb-15'), title: bi('Задача 15', 'Problem 15'), prompt: bi('Выпишите последний столбец таблицы истинности формулы {f}: в ней {n} строк, от 111 до 000.', 'Write the last column of the truth table of {f}: it has {n} rows, from 111 to 000.'), gen: ttColumn3 }),
    task({ id: id('pb-16'), title: bi('Задача 16', 'Problem 16'), prompt: bi('Запишите отрицание формулы ∀x (Px ∨ ∃y Rxy) так, чтобы ¬ стоял только перед предикатами.', 'Write the negation of ∀x (Px ∨ ∃y Rxy) so that ¬ stands only before predicates.'), spec: foSpec('∃x (¬Px ∧ ∀y ¬Rxy)', { inside: true }) }),
    text('errors', 'В двух последних задачах приведены чужие решения, и в каждом из них есть ошибка. Найдите шаг, на котором рассуждение стало неверным.', 'The last two problems show someone else’s solutions, each with a mistake. Find the step at which the reasoning went wrong.', 'explain', bi('Найдите ошибку', 'Find the mistake')),
    quiz('pb-errors', [
      mcq(id('pb-17'), bi('Стажёр отрицает «каждый сервис отвечает быстро», ∀x (Sx → Fx), и пишет ∀x (Sx → ¬Fx). Где ошибка?', 'An intern negates “every service responds quickly”, ∀x (Sx → Fx), and writes ∀x (Sx → ¬Fx). Where is the mistake?'), options(
        [bi('Нужно было ∃x (Sx ∧ ¬Fx)', 'It should be ∃x (Sx ∧ ¬Fx)'), bi('Да: для отрицания достаточно одного медленного сервиса, а стажёр утверждает, что медленны все сервисы.', 'Yes: one slow service is enough for the negation, while the intern claims all of them are slow.')],
        [bi('Ошибки нет', 'There is no mistake'), bi('Мир, где один сервис быстрый, а другой медленный, делает ложными и исходную формулу, и формулу стажёра, а отрицание исходной в нём должно быть истинным.', 'In a world where one service is fast and another slow, both the original formula and the intern’s are false, while the negation of the original must be true there.')],
        [bi('Нужно было поставить ¬ перед Sx', 'The ¬ should have gone before Sx'), bi('Тогда формула говорила бы о предметах, которые не будут сервисами, а отрицание говорит о медленном сервисе.', 'Then the formula would speak about what is not a service, while the negation speaks about a slow service.')],
      ), { concepts: ['csmath.negation-rules'] }),
      mcq(id('pb-18'), bi('Студент проверяет, тавтология ли (A → B) → (B → A), и рассуждает: «в строке 11 обе импликации истинны, в строке 00 тоже, значит, это тавтология». Где ошибка?', 'A student checks whether (A → B) → (B → A) is a tautology and argues: “in the row 11 both implications are true, in the row 00 too, so it is a tautology”. Where is the mistake?'), options(
        [bi('Строка 01 не проверена', 'Row 01 was not checked'), bi('Да: тавтология должна быть истинна в каждой строке, и одна ложная строка её опровергает.', 'Yes: a tautology must be true in every row, and one false row refutes it.')],
        [bi('В строке 00 импликации ложны', 'In the row 00 the implications are false'), bi('При ложной посылке импликация истинна, так что в строке 00 обе импликации истинны.', 'With a false premise an implication is true, so in the row 00 both implications are true.')],
        [bi('Ошибки нет', 'There is no mistake'), bi('Строка 01 даёт значение 0, поэтому формула не тавтология.', 'The row 01 gives the value 0, so the formula is not a tautology.')],
      ), { concepts: ['csmath.tautology'] }),
    ]),
  ],
};

// ── proof workshop ──

const PROOFS: Lesson = {
  id: L('m01.proofs'),
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 1', 'Proof workshop of module 1'),
  summary: bi('Шесть выводов в системе Фитча: от скобок в конъюнкции до вывода ¬B → ¬A из A → B.', 'Six proofs in the Fitch system: from brackets in a conjunction to deriving ¬B → ¬A from A → B.'),
  introduces: [],
  uses: ['csmath.natural-deduction', 'csmath.implication', 'csmath.connective'],
  tier: 'core',
  minutes: 45,
  sources: both(S.forallx),
  sections: [
    text('intro', 'Выводы идут от простых к трудным. В первых двух хватает правил для «и» и «или», третий и четвёртый требуют подвыводов, а в последних двух подвывод вложен в подвывод. Если вывод не складывается, начните с конца: посмотрите на главную связку цели и вспомните её правило введения. Правила объяснены в уроке «Вывод по правилам», а над каждым выводом раскрывается памятка о том, что разрешает каждое правило.', 'The proofs go from easy to hard. The first two need only the rules for “and” and “or”, the third and fourth need subproofs, and in the last two a subproof is nested inside a subproof. If a proof does not come together, start from the end: look at the main connective of the goal and recall its introduction rule. The rules are explained in the lesson “Deduction by rules”, and above each proof a reminder opens with what each rule allows.', 'explain'),
    FITCH_HOWTO,
    proof('w-assoc', ASSOC, bi('Вывод 1. Скобки в конъюнкции', 'Proof 1. Brackets in a conjunction'), bi('Выведите (A ∧ B) ∧ C из A ∧ (B ∧ C).', 'Derive (A ∧ B) ∧ C from A ∧ (B ∧ C).')),
    proof('w-or-swap', OR_SWAP, bi('Вывод 2. Переставить члены дизъюнкции', 'Proof 2. Swap the disjuncts'), bi('Выведите B ∨ A из A ∨ B. Понадобится правило ∨E с двумя подвыводами.', 'Derive B ∨ A from A ∨ B. You will need the rule ∨E with two subproofs.')),
    proof('w-disj', DISJ, bi('Вывод 3. Исключить один вариант', 'Proof 3. Rule out one option'), bi('Выведите B из A ∨ B и ¬A. Правило ∨E требует двух подвыводов. В первом, с допущением A, получите ⊥ и воспользуйтесь правилом X, которое из противоречия выводит любую формулу. Второй подвывод, с допущением B, состоит из одной строки.', 'Derive B from A ∨ B and ¬A. The rule ∨E needs two subproofs. In the first, with the assumption A, obtain ⊥ and use the rule X, which derives any formula from a contradiction. The second subproof, with the assumption B, is one line long.')),
    proof('w-export', EXPORT, bi('Вывод 4. Два условия в одно', 'Proof 4. Two conditions into one'), bi('Выведите (A ∧ B) → C из A → (B → C).', 'Derive (A ∧ B) → C from A → (B → C).')),
    proof('w-demorgan', DEMORGAN, bi('Вывод 5. Закон де Моргана', 'Proof 5. De Morgan’s law'), bi('Выведите ¬A ∧ ¬B из ¬(A ∨ B). Каждое из ¬A и ¬B получается своим подвыводом, который приводит к ⊥.', 'Derive ¬A ∧ ¬B from ¬(A ∨ B). Each of ¬A and ¬B comes from its own subproof that leads to ⊥.')),
    proof('w-mirror', MIRROR, bi('Вывод 6. Импликация в зеркале', 'Proof 6. An implication in the mirror'), bi('Выведите ¬B → ¬A из A → B. Внутри подвывода с допущением ¬B откройте ещё один, с допущением A.', 'Derive ¬B → ¬A from A → B. Inside the subproof with the assumption ¬B open another one, with the assumption A.')),
  ],
};

// ── lab ──

const LAB: Lesson = {
  id: L('m01.lab-sat'),
  block: 'csmath',
  title: bi('Лабораторная: перебор для задачи выполнимости', 'Lab: brute force for the satisfiability problem'),
  summary: bi('Вы пишете на Python проверку набора значений и подсчёт всех выполняющих наборов формулы в КНФ, а затем смотрите, как растёт перебор.', 'You write in Python a check of an assignment and a count of all satisfying assignments of a CNF formula, and then see how the search grows.'),
  introduces: [],
  uses: ['csmath.sat', 'csmath.cnf', 'csmath.truth-table', 'csmath.python-calc'],
  tier: 'core',
  minutes: 60,
  sources: both(S.mcs, libsolv, S.pythonTutorial),
  sections: [
    text('intro', 'Решатели SAT принимают формулы в КНФ, записанные числами: каждая переменная получает номер, отрицание обозначается минусом, а скобка — списком номеров. Формула (x1 ∨ ¬x2) ∧ (x2 ∨ x3) в такой записи выглядит как [[1, −2], [2, 3]]. В этой лабораторной вы напишете простейший решатель, который перебирает все наборы значений, и проверите его на 20 формулах.', 'SAT solvers take CNF formulas written in numbers: each variable gets a number, negation is marked with a minus, and a clause is a list of numbers. The formula (x1 ∨ ¬x2) ∧ (x2 ∨ x3) is written [[1, −2], [2, 3]]. In this lab you write the simplest solver, one that tries every assignment, and test it on 20 formulas.', 'hook'),
    howto('editor-howto', 'Кнопка «Запустить» выполняет программу, а кнопка «Проверить» запускает скрытые тесты и объясняет, что не сошлось. Код сохраняется в браузере, а кнопка «Сбросить» возвращает исходный текст. При первом запуске Python загружается несколько секунд.', 'The Run button runs the program, and the Check button runs the hidden tests and explains what did not match. The code is saved in the browser, and the Reset button brings back the original text. On the first run Python takes a few seconds to load.'),
    code('lab-gaps', LAB_SAT_GAPS, { levels: ['beginner'] }),
    code('lab-sig', LAB_SAT_SIG, { levels: ['intermediate', 'experienced'] }),
    text('growth-intro', 'Ваша функция проверяет 2ⁿ наборов, где n — число переменных. Программа ниже показывает, что это значит на деле.', 'Your function checks 2ⁿ assignments, where n is the number of variables. The program below shows what this means in practice.', 'try'),
    code('lab-growth', LAB_SAT_GROWTH),
    text('after', 'При 40 переменных перебор должен проверить больше триллиона наборов, а формулы зависимостей пакетов содержат тысячи переменных. Поэтому настоящие решатели не перебирают все наборы: они делают вывод из дизъюнктов, отбрасывают целые части таблицы сразу и возвращаются назад, когда заходят в тупик. Устройство таких решателей разбирает курс алгоритмов.', 'With 40 variables brute force must check over a trillion assignments, and package dependency formulas contain thousands of variables. That is why real solvers do not try every assignment: they draw conclusions from the clauses, discard whole parts of the table at once and backtrack when they reach a dead end. The algorithms course explains how such solvers work.'),
  ],
};

// ── final ──

const FINAL: Lesson = {
  id: L('m01.final'),
  block: 'csmath',
  title: bi('Итоги модуля 1', 'Module 1 summary'),
  summary: bi('Вы разрешаете спор о правиле доступа из начала модуля и отвечаете на вопросы по всему модулю перед экзаменом.', 'You settle the argument about the access rule from the start of the module and answer questions on the whole module before the exam.'),
  introduces: [],
  uses: ['csmath.implication', 'csmath.truth-table', 'csmath.negation-rules', 'csmath.sat', 'csmath.natural-deduction'],
  tier: 'core',
  minutes: 25,
  sources: both(S.forallx, S.mcs),
  sections: [
    text(
      'return',
      'Вернёмся к спору Ады и Бориса. Правило записано так: «если пользователь не администратор и запрос не из внутренней сети, то запрос отклоняется, кроме случаев, когда у пользователя есть токен». С высказываниями A (администратор), N (внутренняя сеть), T (токен) и D (запрос отклонён) оно записывается так: (¬A ∧ ¬N ∧ ¬T) → D. Слова «кроме случаев, когда есть токен» добавили в посылку условие ¬T.\n\nУ администратора без токена снаружи A = 1, N = 0, T = 0. Посылка ¬A ∧ ¬N ∧ ¬T ложна, потому что ¬A ложно, а при ложной посылке импликация истинна при любом D. Значит, правило ничего не требует: оно не велит отклонить такой запрос, но и не разрешает его. Ошиблись оба: Ада решила, что правило пропускает администратора, а Борис — что отклоняет, а правило о нём ничего не говорит. Чтобы спор не повторился, правило нужно дописать: например, добавить второе правило A → ¬D.',
      'Let us return to Ada and Boris’s argument. The rule reads: “if the user is not an administrator and the request does not come from the internal network, the request is rejected, except when the user has a token”. With the propositions A (administrator), N (internal network), T (token) and D (the request is rejected) it is written (¬A ∧ ¬N ∧ ¬T) → D. The words “except when the user has a token” added the condition ¬T to the premise.\n\nFor an administrator without a token connecting from outside, A = 1, N = 0, T = 0. The premise ¬A ∧ ¬N ∧ ¬T is false, because ¬A is false, and with a false premise the implication is true whatever D is. So the rule requires nothing: it does not order the request rejected, nor does it allow it. Both were wrong: Ada decided the rule lets the administrator in, Boris that it rejects him, and the rule says nothing about him. To stop the argument from coming back, the rule needs another line: for example, a second rule A → ¬D.',
      'hook',
    ),
    text('summary', 'В этом модуле вы научились записывать утверждения формулами, вычислять их по таблицам истинности, отрицать формулы с кванторами, видеть в формуле схему и задачу выполнимости и выводить одни формулы из других по правилам. Пять вопросов ниже проверяют всё это вместе, а после них открывается экзамен модуля.', 'In this module you learned to write statements as formulas, compute them by truth tables, negate formulas with quantifiers, see a circuit and a satisfiability problem in a formula, and derive formulas from others by rules. The five questions below check all of this together, and after them the module exam opens.'),
    quiz('final-quiz', [
      math(id('fq-rule'), bi('Новое правило: «запрос отклоняется, если у пользователя нет токена и запрос не из внутренней сети». Запишите его формулой с буквами T, N и D.', 'A new rule: “a request is rejected if the user has no token and the request is not from the internal network”. Write it as a formula with the letters T, N and D.'), propSpec('(¬T ∧ ¬N) → D', ['T', 'N', 'D']), { concepts: ['csmath.implication'] }),
      mcq(id('fq-rule-q'), bi('Что правило (¬T ∧ ¬N) → D говорит о запросе изнутри сети от пользователя без токена?', 'What does the rule (¬T ∧ ¬N) → D say about a request from inside the network by a user without a token?'), options(
        [bi('Ничего не говорит', 'Nothing'), bi('Да: запрос пришёл изнутри сети, поэтому ¬N ложно, а вместе с ним ложна вся посылка, и правило ничего не требует.', 'Yes: the request came from inside the network, so ¬N is false, the whole premise is false with it, and the rule requires nothing.')],
        [bi('Что запрос отклоняется', 'That the request is rejected'), bi('Отклонение следует только из истинной посылки, а здесь ¬N ложно.', 'Rejection follows only from a true premise, and here ¬N is false.')],
        [bi('Что запрос пропускается', 'That the request is allowed'), bi('Правило ничего не говорит о пропуске запроса: из ложной посылки не следует ни D, ни ¬D.', 'The rule does not speak about allowing at all: neither D nor ¬D follows from a false premise.')],
      ), { concepts: ['csmath.implication'] }),
      math(id('fq-neg'), bi('Запишите отрицание формулы ∀x ∃y Rxy так, чтобы ¬ стоял только перед предикатом.', 'Write the negation of ∀x ∃y Rxy so that ¬ stands only before the predicate.'), foSpec('∃x ∀y ¬Rxy', { inside: true }), { concepts: ['csmath.negation-rules'] }),
      mcq(id('fq-sat'), bi('Решатель SAT сообщил, что формула невыполнима. Что это значит?', 'A SAT solver reported that a formula is unsatisfiable. What does that mean?'), options(
        [bi('Формула ложна при всех значениях', 'The formula is false on every assignment'), bi('Да: в каждой строке таблицы невыполнимой формулы стоит 0.', 'Yes: every row of the table of an unsatisfiable formula has 0.')],
        [bi('Формула истинна при всех значениях', 'The formula is true on every assignment'), bi('Формулу, истинную при всех значениях, называют тавтологией, а невыполнимая формула, наоборот, ложна при всех значениях.', 'A formula true on every assignment is called a tautology, while an unsatisfiable formula is, on the contrary, false on every assignment.')],
        [bi('Решатель не успел досчитать', 'The solver did not finish counting'), bi('Ответ «невыполнима» решатель даёт, только доказав, что подходящих значений нет.', 'A solver answers “unsatisfiable” only after proving that no values fit.')],
      ), { concepts: ['csmath.sat'] }),
      mcq(id('fq-rule-ded'), bi('Какое правило вывода позволяет из A → B и A записать B?', 'Which rule of deduction lets you write B from A → B and A?'), options(
        ['→E', bi('Да: это правило удаления импликации.', 'Yes: this is the rule of implication elimination.')],
        ['→I', bi('Введение импликации требует подвывода и даёт формулу со стрелкой, а не B.', 'The introduction of the implication needs a subproof and gives a formula with an arrow, not B.')],
        ['∧E', bi('Правило ∧E извлекает член конъюнкции, а здесь конъюнкции нет.', 'The rule ∧E extracts a conjunct, and there is no conjunction here.')],
      ), { concepts: ['csmath.natural-deduction'] }),
    ]),
    toExam('to-exam', 'csmath.exam.m01', 'В экзамене модуля шесть заданий: отрицание формулы с двумя кванторами, перевод нового правила в формулу и ответ на вопрос о нём, таблица истинности, вывод в системе Фитча и задание за пределами уроков. Первые два задания критические. Справочник курса открыт на всё время экзамена.', 'The module exam has six tasks: negating a formula with two quantifiers, translating a new rule into a formula and answering a question about it, a truth table, a Fitch proof and a task beyond the lessons. The first two tasks are critical. The course handbook is open for the whole exam.'),
  ],
};

export const M01_LESSONS: Lesson[] = [L11, L12, L13, L14, L15, PROBLEMS, PROOFS, LAB, FINAL];
