// A hidden showcase of the mathcheck engine (engine/mathcheck): formulas in
// KaTeX, the answer field with its phone keyboard, and every kind of answer
// the engine checks, with known mistakes, hints and generated variants. It
// is not on the route map; the mathematics course builds its lessons on the
// same widgets. Open it at /ru/lesson/mathcheck-demo.tour or
// /en/lesson/mathcheck-demo.tour.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, MathItem, Section, Sources } from '../../core/types';
import type { FormulaProps, MathcheckProps } from '../../engine/mathcheck/widget';
import { eigenvalues, factorQuadratic, kernelLine, modInverse, polyAntiderivative, productRule } from './problems/demo';
import { ANTI_TASK, COUNTER_TASK, EIGEN_TASK, EXACT_TASK, INTERVAL_TASK, LINE_TASK, LOG_TASK, MATRIX_TASK, NUMBER_TASK, SET_TASK, SIN_TASK, SYSTEM_TASK, TOPO_TASK } from './tasks';

const sources: Sources = {
  en: [
    { title: 'KaTeX — options and output (HTML and MathML)', url: 'https://katex.org/docs/options' },
    { title: 'MathLive — the virtual keyboard', url: 'https://mathlive.io/mathfield/guides/virtual-keyboard/' },
    { title: 'Algebrite — symbolic mathematics in JavaScript', url: 'https://github.com/davidedc/Algebrite' },
  ],
  ru: [
    { title: 'KaTeX — настройки и вывод (HTML и MathML), англ.', url: 'https://katex.org/docs/options' },
    { title: 'MathLive — экранная клавиатура, англ.', url: 'https://mathlive.io/mathfield/guides/virtual-keyboard/' },
    { title: 'Algebrite — символьная математика на JavaScript, англ.', url: 'https://github.com/davidedc/Algebrite' },
  ],
};

const text = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', body: bi(ru, en) });
const task = (props: MathcheckProps): Section => ({ id: props.id, kind: 'widget', step: 'practice', widget: 'mathcheck', props });

const derivativeItem: MathItem = {
  id: 'mathcheck-demo.cube',
  kind: 'math',
  prompt: bi('Найдите производную функции $f(x) = x^3 - 4x$.', 'Find the derivative of $f(x) = x^3 - 4x$.'),
  spec: { type: 'expr', value: '3x^2 - 4', vars: { x: {} }, mistakes: [{ id: 'kept-power', answer: '3x^3 - 4', why: { ru: 'Показатель вынесен множителем, но не уменьшен на единицу: $(x^n)\' = n x^{n-1}$.', en: 'The exponent became a factor but was not reduced by one: $(x^n)\' = n x^{n-1}$.' } }] },
  explain: bi('Производная суммы равна сумме производных: $(x^3)\' = 3x^2$, а $(4x)\' = 4$.', 'The derivative of a sum is the sum of the derivatives: $(x^3)\' = 3x^2$ and $(4x)\' = 4$.'),
};

const inverseItem: MathItem = {
  id: 'mathcheck-demo.inverse',
  kind: 'math',
  prompt: bi('Найдите число $x$ от 1 до {m} − 1, для которого $${a} \\cdot x \\equiv 1 \\pmod{{m}}$$, то есть обратный к {a} элемент по модулю {m}.', 'Find the number $x$ from 1 to {m} − 1 such that $${a} \\cdot x \\equiv 1 \\pmod{{m}}$$, that is, the inverse of {a} modulo {m}.'),
  gen: modInverse,
  explain: bi('Обратный элемент находят расширенным алгоритмом Евклида или перебором: произведение должно давать остаток 1.', 'The inverse is found with the extended Euclidean algorithm or by trying values: the product must leave the remainder 1.'),
};

const lesson: Lesson = {
  id: 'mathcheck-demo.tour',
  block: 'mathcheck-demo',
  title: bi('Витрина проверки математических ответов', 'Showcase of checking mathematical answers'),
  summary: bi('Скрытый урок ядра: формулы, поле ввода с клавиатурой для телефона и автоматическая проверка чисел, выражений, множеств, матриц и семейств ответов.', 'A hidden lesson of the core: formulas, an answer field with a phone keyboard and automatic checking of numbers, expressions, sets, matrices and families of answers.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  math: true,
  sources,
  sections: [
    text(
      'intro',
      'Математический ответ можно записать многими способами: $2\\sin x\\cos x$ и $\\sin 2x$ — одна и та же функция, а $0{,}64$ и $0.64$ — одно и то же число. Поэтому движок не сравнивает ответ с эталоном как строку. Он читает ответ как математический объект и решает, равен ли он верному: выражения сравниваются по значениям в 32 случайных точках области, числа сравниваются точно или с допуском, множества сравниваются без учёта порядка, а у семейств ответов проверяется их определяющее свойство. Ниже каждая задача показывает один вид ответа, и в каждой можно попробовать и верные, и неверные записи.',
      'A mathematical answer can be written in many ways: $2\\sin x\\cos x$ and $\\sin 2x$ are the same function, and $0.64$ and $0{,}64$ are the same number. So the engine does not compare an answer with the reference as a string. It reads the answer as a mathematical object and decides whether it equals the right one: expressions are compared by their values at 32 random points of the domain, numbers exactly or within a tolerance, sets without regard to order, and families of answers by their defining property. Each task below shows one kind of answer, and in each you can try both right and wrong forms.',
    ),
    {
      id: 'howto',
      kind: 'text',
      role: 'howto',
      title: bi('Как вводить ответ', 'How to enter an answer'),
      body: bi(
        'У каждой задачи два поля, и они дают один ответ. В поле формулы ответ набирается так, как он выглядит на бумаге: дробь, степень и корень ставятся кнопками, а на телефоне при касании поля открывается своя клавиатура с вкладками для чисел, переменных, функций и матриц. В текстовое поле ответ пишется строкой, например `2x sin(x) + x^2 cos(x)`: умножение можно не писать, степень обозначается знаком `^`, а десятичная дробь пишется и с запятой, и с точкой. Под полями показано, как движок прочитал ответ, поэтому ошибку набора видно до проверки. Кнопка «Проверить» или клавиша Enter проверяет ответ.',
        'Each task has two fields that give one answer. In the formula field the answer is typed as it looks on paper: fractions, powers and roots come from buttons, and on a phone touching the field opens its own keyboard with tabs for numbers, variables, functions and matrices. In the text field the answer is a line such as `2x sin(x) + x^2 cos(x)`: multiplication may be left out, a power is written with `^`, and a decimal may use a point or a comma. Under the fields you see how the engine read the answer, so a typing mistake shows before the check. The Check button or the Enter key checks the answer.',
      ),
    },
    text(
      'points',
      'Почему значения, а не символьные преобразования? Системы компьютерной алгебры иногда ошибаются как раз там, где ошибается ученик. Algebrite, например, считает тождеством $\\ln x^2 = 2\\ln x$, хотя при отрицательном $x$ левая часть определена, а правая нет. Движок вычисляет обе части в точках области и замечает, что при $x = -1$ ваш ответ не определён, а верный равен нулю. Algebrite остаётся только проверка формы ответа: разложен ли многочлен на множители до конца.',
      'Why values and not symbolic manipulation? Computer algebra systems sometimes go wrong exactly where a learner does. Algebrite, for example, takes $\\ln x^2 = 2\\ln x$ for an identity, although for a negative $x$ the left side is defined and the right one is not. The engine computes both sides at points of the domain and notices that at $x = -1$ your answer is undefined while the right one equals zero. Algebrite is left with checking only the form of an answer: whether a polynomial is fully factored.',
    ),
    { id: 'identity', kind: 'widget', widget: 'formula', props: { tex: '\\ln x^2 = 2\\ln|x| \\quad (x \\neq 0)', caption: bi('Верное тождество на всей области определения.', 'The identity that holds on the whole domain.') } satisfies FormulaProps },
    task({ id: LOG_TASK.id, title: bi('Логарифм квадрата', 'The logarithm of a square'), prompt: bi('Упростите $\\ln x^2$ так, чтобы равенство выполнялось при всех $x \\neq 0$. Попробуйте сначала ответ $2\\ln x$.', 'Simplify $\\ln x^2$ so that the equality holds for every $x \\neq 0$. Try the answer $2\\ln x$ first.'), spec: LOG_TASK.spec }),
    task({ id: SIN_TASK.id, title: bi('Синус двойного угла', 'The sine of a double angle'), prompt: bi('Запишите $\\sin 2x$ через $\\sin x$ и $\\cos x$. После неверного ответа появится подсказка.', 'Write $\\sin 2x$ in terms of $\\sin x$ and $\\cos x$. A hint appears after a wrong answer.'), spec: SIN_TASK.spec }),
    text(
      'variants',
      'Задача может иметь генератор: каждый раз он выбирает новые числа и сам вычисляет эталон, поэтому ответ нельзя подсмотреть у соседа, а кнопка «Другой вариант» даёт ещё одну попытку на других числах. Задача может перечислять и типичные ошибки: если ответ совпал с одной из них, ученик видит объяснение именно этой ошибки. Если ответ неверен и ни на что не похож, движок называет точку, в которой значения разошлись.',
      'A task may have a generator: each time it picks new numbers and computes the reference itself, so the answer cannot be copied from a neighbour, and the Another variant button gives one more try on other numbers. A task may also list typical mistakes: if the answer matches one of them, the learner sees the explanation of that very mistake. If the answer is wrong and matches nothing, the engine names a point where the values differ.',
    ),
    task({ id: 'product-rule', title: bi('Производная произведения', 'The derivative of a product'), prompt: bi('Найдите производную функции {f}.', 'Find the derivative of {f}.'), gen: productRule }),
    task({ id: 'factor', title: bi('Разложение на множители', 'Factoring'), prompt: bi('Разложите многочлен {p} на множители. Раскрытый многочлен засчитан не будет, даже если он равен верному.', 'Factor the polynomial {p}. An expanded polynomial does not count even though it equals the right one.'), gen: factorQuadratic }),
    text(
      'numbers',
      'Число можно записать дробью, десятичной дробью с запятой или точкой, выражением с корнем или процентом, если задача это разрешает. Задача задаёт допуск: абсолютный, относительный или по значащим цифрам. Если же нужен точный ответ, приближение $0{,}333$ вместо $\\tfrac13$ не засчитывается, и движок говорит, что это приближение, а не ошибка в рассуждении.',
      'A number may be written as a fraction, as a decimal with a point or a comma, as an expression with a root, or as a percent if the task allows it. The task sets the tolerance: absolute, relative or in significant digits. If an exact answer is needed, the approximation $0.333$ for $\\tfrac13$ does not count, and the engine says that this is an approximation rather than an error in reasoning.',
    ),
    task({ id: NUMBER_TASK.id, title: bi('Ложная тревога', 'A false alarm'), prompt: bi('Двадцать независимых проверок, и каждая ошибочно поднимает тревогу с вероятностью 0,05. С какой вероятностью хотя бы одна проверка поднимет ложную тревогу? Ответ дайте с точностью до 0,005.', 'Twenty independent checks, and each raises a false alarm with probability 0.05. What is the probability that at least one check raises a false alarm? Give the answer to within 0.005.'), spec: NUMBER_TASK.spec, keyboard: ['numbers'] }),
    task({ id: EXACT_TASK.id, title: bi('Точная вероятность', 'An exact probability'), prompt: bi('Какова вероятность, что на правильном кубике выпадет 5 или 6? Нужен точный ответ.', 'What is the probability that a fair die shows 5 or 6? An exact answer is needed.'), spec: EXACT_TASK.spec }),
    text(
      'structures',
      'Множество сравнивается без учёта порядка и повторов, вектор и набор — по порядку, матрица — поэлементно. Промежутки записываются скобками, и движок сам объединяет соседние части. Систему линейных уравнений засчитывает любая равносильная система, то есть с тем же множеством решений, а уравнение прямой засчитывается в любой записи.',
      'A set is compared without regard to order and repeats, a vector or a tuple in order, a matrix entry by entry. Intervals are written with brackets, and the engine joins adjacent parts itself. A system of linear equations is accepted in any equivalent form, that is, with the same set of solutions, and the equation of a line is accepted in any form.',
    ),
    task({ id: SET_TASK.id, title: bi('Корни уравнения', 'The roots of an equation'), prompt: bi('Запишите множество корней уравнения $x^2 - x - 6 = 0$.', 'Write the set of roots of $x^2 - x - 6 = 0$.'), spec: SET_TASK.spec }),
    task({ id: MATRIX_TASK.id, title: bi('Произведение матриц', 'A matrix product'), prompt: bi('Вычислите произведение $\\begin{pmatrix} 1 & 0 \\\\ 2 & 1 \\end{pmatrix} \\begin{pmatrix} 2 & 1 \\\\ 0 & 1 \\end{pmatrix}$.', 'Compute the product $\\begin{pmatrix} 1 & 0 \\\\ 2 & 1 \\end{pmatrix} \\begin{pmatrix} 2 & 1 \\\\ 0 & 1 \\end{pmatrix}$.'), spec: MATRIX_TASK.spec }),
    task({ id: INTERVAL_TASK.id, title: bi('Решение неравенства', 'Solving an inequality'), prompt: bi('Решите неравенство $\\dfrac{x + 1}{x - 2} \\ge 0$ и запишите ответ промежутками.', 'Solve the inequality $\\dfrac{x + 1}{x - 2} \\ge 0$ and write the answer as intervals.'), spec: INTERVAL_TASK.spec }),
    task({ id: SYSTEM_TASK.id, title: bi('Система уравнений', 'A system of equations'), prompt: bi('Решите систему $x + y = 3$, $x - y = 1$ и запишите ответ системой вида $x = \\ldots;\\ y = \\ldots$. Засчитывается и любая равносильная система.', 'Solve the system $x + y = 3$, $x - y = 1$ and write the answer as a system $x = \\ldots;\\ y = \\ldots$. Any equivalent system is accepted too.'), spec: SYSTEM_TASK.spec }),
    task({ id: LINE_TASK.id, title: bi('Уравнение прямой', 'The equation of a line'), prompt: bi('Запишите уравнение прямой, которая проходит через точку $(0, 1)$ с угловым коэффициентом 2.', 'Write the equation of the line through the point $(0, 1)$ with slope 2.'), spec: LINE_TASK.spec }),
    text(
      'families',
      'У некоторых задач верных ответов бесконечно много. Первообразная определена с точностью до постоянной, поэтому движок берёт производную ответа и сравнивает её с подынтегральной функцией. Собственный вектор определён с точностью до множителя, поэтому движок проверяет равенство $Av = \\lambda v$. Базис ядра проверяется тем, что каждый вектор лежит в ядре, векторы независимы и их столько, какова размерность ядра. Топологический порядок проверяется по рёбрам графа, а контрпример — подстановкой в утверждение.',
      'Some tasks have infinitely many right answers. An antiderivative is defined up to a constant, so the engine differentiates the answer and compares the result with the integrand. An eigenvector is defined up to a factor, so the engine checks $Av = \\lambda v$. A kernel basis is checked by three facts: every vector lies in the kernel, the vectors are independent, and their number equals the dimension of the kernel. A topological order is checked against the edges of the graph, and a counterexample by substitution into the claim.',
    ),
    task({ id: ANTI_TASK.id, title: bi('Интегрирование по частям', 'Integration by parts'), prompt: bi('Найдите первообразную $\\int x e^x\\,dx$.', 'Find the antiderivative $\\int x e^x\\,dx$.'), spec: ANTI_TASK.spec }),
    task({ id: 'poly-antiderivative', title: bi('Первообразная многочлена', 'An antiderivative of a polynomial'), prompt: bi('Найдите первообразную функции {f}.', 'Find an antiderivative of {f}.'), gen: polyAntiderivative }),
    task({ id: EIGEN_TASK.id, title: bi('Собственный вектор', 'An eigenvector'), prompt: bi('Найдите собственный вектор матрицы $\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$ для собственного значения 3.', 'Find an eigenvector of $\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$ for the eigenvalue 3.'), spec: EIGEN_TASK.spec }),
    task({ id: 'eigenvalues', title: bi('Собственные значения', 'Eigenvalues'), prompt: bi('Найдите множество собственных значений матрицы {A}.', 'Find the set of eigenvalues of {A}.'), gen: eigenvalues }),
    task({ id: 'kernel', title: bi('Базис ядра', 'A kernel basis'), prompt: bi('Найдите базис ядра матрицы {M}, то есть векторы $v$, для которых $Mv = 0$.', 'Find a basis of the kernel of {M}, that is, of the vectors $v$ with $Mv = 0$.'), gen: kernelLine }),
    task({ id: TOPO_TASK.id, title: bi('Порядок сборки', 'A build order'), prompt: bi('Компилятор собирается по шагам: разбор (parse) нужен проверке типов (check) и документации (docs), проверка нужна понижению (lower), а понижение нужно генерации кода (emit). Запишите шаги в порядке, в котором их можно выполнить.', 'A compiler is built in steps: parsing (parse) is needed by type checking (check) and by the documentation (docs), checking is needed by lowering (lower), and lowering is needed by code generation (emit). Write the steps in an order in which they can run.'), spec: TOPO_TASK.spec }),
    task({ id: COUNTER_TASK.id, title: bi('Контрпример', 'A counterexample'), prompt: bi('Значение $n^2 + n + 41$ — простое число при $n = 0, 1, 2, \\ldots, 39$. Найдите целое $n \\ge 0$, при котором оно составное.', 'The value $n^2 + n + 41$ is prime for $n = 0, 1, 2, \\ldots, 39$. Find an integer $n \\ge 0$ for which it is composite.'), spec: COUNTER_TASK.spec, keyboard: ['numbers'] }),
    text(
      'quiz-text',
      'Те же ответы проверяет и вид вопроса `math` в квизах и экзаменах: вопрос попадает в повторение по интервалам, как любой другой, а на экзамене объяснение ошибки показывается только в итогах попытки.',
      'The same answers are checked by the quiz item kind `math` in quizzes and exams: the item goes into spaced review like any other, and in an exam the explanation of a mistake appears only in the results of the attempt.',
    ),
    { id: 'quiz', kind: 'quiz', items: [derivativeItem, inverseItem] },
  ],
};

const block: Block = {
  id: 'mathcheck-demo',
  order: 905,
  hidden: true,
  title: bi('Витрина проверки математических ответов', 'Showcase of checking mathematical answers'),
  summary: bi('Скрытый блок ядра платформы: формулы, поле ввода формул и проверка математических ответов.', 'A hidden block of the platform core: formulas, the formula field and checking of mathematical answers.'),
  checklistStep: null,
  levels: {
    beginner: bi('Помнит школьную алгебру', 'Remembers school algebra'),
    intermediate: bi('Знает производные и матрицы', 'Knows derivatives and matrices'),
    experienced: bi('Свободно работает с линейной алгеброй и анализом', 'Works freely with linear algebra and calculus'),
  },
  hours: { beginner: 0.8, intermediate: 0.6, experienced: 0.4 },
  lessons: ['mathcheck-demo.tour'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson] });
