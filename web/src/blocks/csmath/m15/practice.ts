// Practice lessons of module 15: the problems book (generated tasks that mix
// the lessons and end with three «find the error» arguments), the lab
// «Наименьшие квадраты» on plain Python lists and the closing lesson with the
// module quiz, the answer to the working problem and the way to the exam.
// The plan gives module 15 no proof workshop.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { S, both } from '../sources';
import { M13 } from '../m13/kit';
import { M14 } from '../m14/kit';
import { M15_EXAM } from './exam';
import { distLine2, gram32, gsStep, lsLine4, lsSystem3, orthoCoords, parabola5, projLine3, projMatLine, qrR } from './problems/least-squares';
import { FIND_CANCEL_AT, FIND_QQT, FIND_SUM_PROJ } from './proofs';
import { LAB_LSTSQ_BEGINNER, LAB_LSTSQ_EXPERIENCED } from './tasks';

const MOD = 'csmath.m15';

const gen = (id: string, title: Bi, prompt: Bi, g: MathGenerator): Section => task({ id: `${MOD}.p.${id}`, title, prompt, gen: g });

// ── problems book ──

export const PROBLEMS: Lesson = {
  id: 'csmath.m15.problems',
  block: 'csmath',
  title: bi('Задачник модуля 15', 'Problems book of module 15'),
  summary: bi(
    'Десять задач на проекции и наименьшие квадраты вперемешку: проекция на прямую и её матрица, расстояние до прямой, нормальные уравнения, подгонка прямой и параболы, координаты в ортонормированном базисе, процесс Грама — Шмидта и QR-разложение, а в конце три чужих рассуждения с ошибкой. Числа в каждой задаче меняются при каждой новой попытке.',
    'Ten mixed problems on projections and least squares: the projection onto a line and its matrix, the distance to a line, the normal equations, fitting a line and a parabola, coordinates in an orthonormal basis, the Gram–Schmidt process and the QR decomposition, and at the end three arguments by someone else with an error. The numbers of each problem change with every new attempt.',
  ),
  introduces: [],
  uses: ['csmath.orthogonality', 'csmath.projection', 'csmath.least-squares', 'csmath.normal-equations', 'csmath.orthonormal-basis', 'csmath.gram-schmidt', 'csmath.qr', 'csmath.regression-as-projection'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(M14.strang),
  sections: [
    text(
      'intro',
      'Задачи идут не по урокам, а вперемешку, потому что так их проще запомнить надолго: каждый раз приходится сначала понять, какой инструмент нужен. Первые задачи решаются в одно действие, дальше действий становится больше, а последние три просят найти ошибку в чужом рассуждении. Векторы записывайте в круглых скобках через запятую, например $(1, -2, 3)$, матрицы — по строкам, например $(1, 2), (3, 4)$, а дроби — как 3/2.',
      'The problems do not follow the lessons but come mixed together, because that makes them easier to remember for long: each time you first have to see which tool is needed. The first problems take one step, then the steps multiply, and the last three ask you to find the error in someone else’s argument. Write vectors in round brackets separated by commas, for example $(1, -2, 3)$, matrices by rows, for example $(1, 2), (3, 4)$, and fractions as 3/2.',
      'explain',
    ),
    gen('ortho-coords', bi('Координаты в ортонормированном базисе', 'Coordinates in an orthonormal basis'), bi('Даны ортонормированный базис {q1}, {q2} и вектор {b}. Найдите координаты $b$ в этом базисе.', 'Given the orthonormal basis {q1}, {q2} and the vector {b}. Find the coordinates of $b$ in this basis.'), orthoCoords),
    gen('proj-line3', bi('Проекция на прямую', 'A projection onto a line'), bi('Даны {a} и {b}. Найдите проекцию $b$ на прямую, натянутую на $a$.', 'Given {a} and {b}. Find the projection of $b$ onto the line spanned by $a$.'), projLine3),
    gen('gram', bi('Матрица нормальных уравнений', 'The matrix of the normal equations'), bi('Найдите $A^T A$ для {A} и запишите по строкам.', 'Find $A^T A$ for {A} and write it by rows.'), gram32),
    gen('proj-mat', bi('Матрица проекции', 'A projection matrix'), bi('Найдите матрицу проекции на прямую, натянутую на {a}, и запишите её по строкам.', 'Find the matrix of the projection onto the line spanned by {a} and write it by rows.'), projMatLine),
    gen('gs-step', bi('Шаг Грама — Шмидта', 'A Gram–Schmidt step'), bi('Даны {a1} и {a2}. Найдите остаток $w_2 = a_2 - \\dfrac{a_1 \\cdot a_2}{a_1 \\cdot a_1}\\, a_1$.', 'Given {a1} and {a2}. Find the rest $w_2 = a_2 - \\dfrac{a_1 \\cdot a_2}{a_1 \\cdot a_1}\\, a_1$.'), gsStep),
    gen('dist', bi('Расстояние до прямой', 'The distance to a line'), bi('Даны {a} и {b}. Найдите квадрат расстояния от конца $b$ до прямой, натянутой на $a$.', 'Given {a} and {b}. Find the squared distance from the tip of $b$ to the line spanned by $a$.'), distLine2),
    gen('line4', bi('Прямая по четырём точкам', 'A line through four points'), bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points {pts}, and write the pair $(c, d)$.'), lsLine4),
    gen('qr', bi('QR-разложение', 'The QR decomposition'), bi('Найдите верхнюю треугольную матрицу $R$ с положительной диагональю в разложении $A = QR$ для {A} и запишите её по строкам.', 'Find the upper triangular matrix $R$ with a positive diagonal in the decomposition $A = QR$ for {A} and write it by rows.'), qrR),
    gen('ls-system', bi('Несовместная система', 'An inconsistent system'), bi('Система $Ax = b$ с {A} и {b} не имеет решения. Найдите её решение по методу наименьших квадратов.', 'The system $Ax = b$ with {A} and {b} has no solution. Find its least-squares solution.'), lsSystem3),
    gen('parabola', bi('Парабола', 'A parabola'), bi('Найдите параболу $y = c + d t + e t^2$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите тройку $(c, d, e)$.', 'Find the parabola $y = c + d t + e t^2$ that is best by least squares for the points {pts}, and write the triple $(c, d, e)$.'), parabola5),
    text('errors-intro', 'Последние три задачи — чужие рассуждения с ошибкой. Найдите первый неверный шаг и объясните, что в нём не так: выберите причину из списка или напишите своими словами.', 'The last three problems are someone else’s arguments with an error. Find the first wrong step and explain what is wrong with it: pick a reason from the list or write it in your own words.', 'explain'),
    proof('err-sum-proj', FIND_SUM_PROJ, bi('Найдите ошибку: сумма проекций', 'Find the error: a sum of projections')),
    proof('err-cancel-at', FIND_CANCEL_AT, bi('Найдите ошибку: сокращение на Aᵀ', 'Find the error: cancelling Aᵀ')),
    proof('err-qqt', FIND_QQT, bi('Найдите ошибку: QQᵀ = I', 'Find the error: QQᵀ = I')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m15.lab-lstsq',
  block: 'csmath',
  title: bi('Лабораторная: наименьшие квадраты', 'Lab: least squares'),
  summary: bi(
    'Вы пишете на Python подгонку многочлена по наименьшим квадратам двумя способами, через нормальные уравнения и через QR-разложение, на обычных списках. Проверка сравнивает коэффициенты с эталоном на примерах, на скрытых и случайных данных и показывает, что на многочлене 12-й степени путь через QR сохраняет точность, которую нормальные уравнения теряют.',
    'You write in Python a least-squares polynomial fit in two ways, through the normal equations and through the QR decomposition, on plain lists. The check compares the coefficients with a reference on examples, on hidden and random data, and shows that on a polynomial of degree 12 the way through QR keeps the precision the normal equations lose.',
  ),
  introduces: [],
  uses: ['csmath.least-squares', 'csmath.normal-equations', 'csmath.gram-schmidt', 'csmath.qr', 'csmath.gaussian-elimination', 'csmath.python-calc'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(M14.strang, S.pythonTutorial),
  sections: [
    text(
      'task',
      'В уроках задачу наименьших квадратов решали двумя путями: нормальными уравнениями $A^T A \\hat x = A^T y$ и треугольной системой $R \\hat x = Q^T y$ после QR-разложения. На бумаге с точными дробями оба пути дают одно и то же. В компьютере числа хранятся с ограниченной точностью, примерно шестнадцать значащих цифр, и при подгонке многочлена высокой степени столбцы $1, t, t^2, \\dots$ становятся почти параллельными. Матрица $A^T A$ складывает их произведения, и округление съедает больше цифр, чем при работе с самой $A$. Лабораторная просит написать оба пути и увидеть разницу.\n\nДанные задачи — нагрузки $t_i$ и замеры $y_i$, степень многочлена $d$. Обе функции возвращают список коэффициентов $[c_0, c_1, \\dots, c_d]$. Метод Гаусса из прошлой лабораторной пригодится для нормальных уравнений, а для QR используйте модифицированный процесс Грама — Шмидта из урока 15.3.',
      'In the lessons least squares were solved in two ways: by the normal equations $A^T A \\hat x = A^T y$ and by the triangular system $R \\hat x = Q^T y$ after the QR decomposition. On paper with exact fractions both ways give the same. In a computer numbers are stored with limited precision, about sixteen significant digits, and when a polynomial of high degree is fitted the columns $1, t, t^2, \\dots$ become nearly parallel. The matrix $A^T A$ adds up their products, and rounding eats more digits than when working with $A$ itself. The lab asks you to write both ways and see the difference.\n\nThe data of the problem are the loads $t_i$ and the measurements $y_i$, and the degree of the polynomial $d$. Both functions return the list of coefficients $[c_0, c_1, \\dots, c_d]$. Gaussian elimination from the previous lab comes in handy for the normal equations, and for QR use the modified Gram–Schmidt process from lesson 15.3.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, а «Проверить» запускает обе функции на примерах, на скрытых данных и на тридцати случайных наборах точек и показывает первый, на котором ответ расходится с эталоном. Последняя проверка подгоняет многочлен 12-й степени и сообщает невязку fit_qr, если она больше 10⁻⁸. До запуска проверка читает синтаксическое дерево программы и не принимает решение с numpy, scipy, fractions или decimal и решение без циклов.',
      'The “Run” button runs the code, and “Check” runs both functions on examples, on hidden data and on thirty random sets of points and shows the first one on which the answer differs from the reference. The last check fits a polynomial of degree 12 and reports the residual of fit_qr if it is above 10⁻⁸. Before running, the check reads the syntax tree of the program and does not accept a solution with numpy, scipy, fractions or decimal, or a solution without loops.',
    ),
    code('lstsq-b', LAB_LSTSQ_BEGINNER, { levels: ['beginner'] }),
    code('lstsq-x', LAB_LSTSQ_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Посмотрите, что ловит последняя проверка. На 31 точке отрезка [0, 1] многочлен 12-й степени через модифицированный процесс Грама — Шмидта даёт невязку около $3 \\cdot 10^{-9}$, нормальные уравнения — около $2 \\cdot 10^{-7}$, а классический процесс, где тень берут от исходного столбца, — около $6 \\cdot 10^{-5}$. Числа маленькие, но это расстояние от замеров до подогнанной кривой: при точной арифметике все три пути дали бы одну и ту же наименьшую невязку, и всё, что сверх неё, — потерянная точность. Насколько сильно задача усиливает ошибки округления, объяснит урок о погрешностях вычислений в следующем модуле, а здесь важен вывод: библиотеки решают наименьшие квадраты через QR, а не через $A^T A$.',
      'Look at what the last check catches. On 31 points of the interval [0, 1] a polynomial of degree 12 through the modified Gram–Schmidt process gives a residual of about $3 \\cdot 10^{-9}$, the normal equations about $2 \\cdot 10^{-7}$, and the classical process, where the shadow is taken from the original column, about $6 \\cdot 10^{-5}$. The numbers are small, but this is the distance from the measurements to the fitted curve: with exact arithmetic all three ways would give the same least residual, and everything above it is lost precision. How strongly a problem amplifies rounding errors is explained in a lesson of the next module; here the lesson is that libraries solve least squares through QR, not through $A^T A$.',
      'explain',
      bi('Что проверяет проверка', 'What the check checks'),
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m15.final',
  block: 'csmath',
  title: bi('Итоги модуля 15', 'Summary of module 15'),
  summary: bi('Как прямая по шести замерам предсказывает время ответа сервиса, пять вопросов на весь модуль об ортогональности и наименьших квадратах и переход к экзамену.', 'How a line through six measurements predicts the response time of the service, five questions on orthogonality and least squares across the module, and the way to the exam.'),
  introduces: [],
  uses: ['csmath.orthogonality', 'csmath.projection', 'csmath.least-squares', 'csmath.normal-equations', 'csmath.orthonormal-basis', 'csmath.gram-schmidt', 'csmath.qr', 'csmath.regression-as-projection'],
  tier: 'core',
  minutes: 15,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'recap',
      'Модуль начался с вопроса: какая прямая лучше всего описывает шесть замеров времени ответа сервиса, и почему её дают формулой, а не подбором. Ответ собрался из трёх шагов. Сумма квадратов остатков — квадрат длины вектора ошибки $b - Ax$, где столбцы $A$ — единицы и нагрузки. Наименьшая длина достигается в проекции $b$ на пространство столбцов, и у проекции ошибка перпендикулярна каждому столбцу. Это условие и есть нормальные уравнения $A^T A \\hat x = A^T b$, два уравнения с двумя неизвестными, и для замеров сервиса они дают прямую $y = 2{,}4 + 0{,}743\\, t$.\n\nДальше модуль показал, что тот же ответ удобнее и точнее получать через ортонормированный базис: процесс Грама — Шмидта выпрямляет столбцы, разложение $A = QR$ записывает результат, и задача сводится к треугольной системе. Парабола и модели с несколькими признаками — та же задача с другими столбцами, потому что все они линейны по параметрам.',
      'The module began with a question: which line best describes six measurements of a service’s response time, and why it is given by a formula and not by trial. The answer was built in three steps. The sum of squared residuals is the squared length of the error vector $b - Ax$, where the columns of $A$ are ones and loads. The least length is reached at the projection of $b$ onto the column space, and at the projection the error is perpendicular to every column. This condition is the normal equations $A^T A \\hat x = A^T b$, two equations in two unknowns, and for the measurements of the service they give the line $y = 2.4 + 0.743\\, t$.\n\nThen the module showed that the same answer is handier and more precise to get through an orthonormal basis: the Gram–Schmidt process straightens the columns, the decomposition $A = QR$ records the result, and the problem reduces to a triangular system. A parabola and models with several features are the same problem with other columns, because all of them are linear in their parameters.',
      'review',
    ),
    quiz('final-quiz', [
      math(`${MOD}.f.forecast`, bi('По замерам сервиса получилась прямая $y = 2{,}4 + 0{,}75\\, t$, где $t$ — нагрузка в сотнях запросов в секунду, а $y$ — время ответа в миллисекундах. Какое время ответа она предсказывает при 1000 запросах в секунду?', 'The measurements of the service gave the line $y = 2.4 + 0.75\\, t$, where $t$ is the load in hundreds of requests per second and $y$ the response time in milliseconds. What response time does it predict at 1000 requests per second?'), { type: 'number', value: '9.9', tol: { abs: 0.01 }, mistakes: [{ id: 'units', answer: '752.4', why: bi('Нагрузка в модели измеряется в сотнях запросов в секунду: 1000 запросов — это t = 10.', 'The load in the model is in hundreds of requests per second: 1000 requests is t = 10.') }] }, { concepts: ['csmath.least-squares'] }),
      mcq(
        `${MOD}.f.perp`,
        bi('Какое условие выделяет решение по наименьшим квадратам среди всех векторов x?', 'Which condition singles out the least-squares solution among all vectors x?'),
        options(
          [bi('Ошибка b − Ax перпендикулярна всем столбцам A', 'The error b − Ax is perpendicular to all the columns of A'), bi('Это условие проекции, и оно записывается нормальными уравнениями.', 'This is the condition of the projection, and it is written as the normal equations.')],
          [bi('Ошибка b − Ax равна нулю', 'The error b − Ax is zero'), bi('Нулевой ошибки у несовместной системы не бывает.', 'An inconsistent system never has a zero error.')],
          [bi('Сумма самих остатков, без возведения в квадрат, наименьшая из возможных', 'The sum of the residuals themselves, not squared, is the least possible'), bi('Наименьшей делают сумму квадратов; сама сумма остатков у решения равна нулю, если в модели есть c.', 'It is the sum of squares that is made least; the sum of the residuals itself is zero at the solution if the model has c.')],
        ),
        { concepts: ['csmath.normal-equations', 'csmath.projection'] },
      ),
      math(`${MOD}.f.proj`, bi('Найдите матрицу проекции на прямую, натянутую на $(2, 1)$, и запишите её по строкам.', 'Find the matrix of the projection onto the line spanned by $(2, 1)$ and write it by rows.'), { type: 'matrix', value: [['4/5', '2/5'], ['2/5', '1/5']], mistakes: [{ id: 'no-divide', answer: '(4, 2), (2, 1)', why: bi('Это aaᵀ без деления на aᵀa = 5.', 'This is aaᵀ without dividing by aᵀa = 5.') }] }, { concepts: ['csmath.projection'] }),
      mcq(
        `${MOD}.f.qr`,
        bi('Зачем библиотеки решают задачу наименьших квадратов через QR, а не через AᵀA?', 'Why do libraries solve least squares through QR rather than through AᵀA?'),
        options(
          [bi('Чтобы не терять точность на почти параллельных столбцах', 'To avoid losing precision on nearly parallel columns'), bi('Лабораторная показала: на многочлене 12-й степени невязка через QR в десятки раз меньше.', 'The lab showed it: on a polynomial of degree 12 the residual through QR is dozens of times smaller.')],
          [bi('Потому что через QR получается другой ответ', 'Because QR gives another answer'), bi('В точной арифметике ответ тот же; разница только в округлениях.', 'In exact arithmetic the answer is the same; the difference is only in rounding.')],
          [bi('Потому что нормальные уравнения не всегда имеют решение', 'Because the normal equations do not always have a solution'), bi('При независимых столбцах A у них всегда единственное решение.', 'With independent columns of A they always have exactly one solution.')],
        ),
        { concepts: ['csmath.qr'] },
      ),
      mcq(
        `${MOD}.f.features`,
        bi('Какую модель можно подогнать как линейную задачу наименьших квадратов?', 'Which model can be fitted as a linear least-squares problem?'),
        options(
          [bi('y = c + d·ln t + e·t²', 'y = c + d·ln t + e·t²'), bi('Коэффициенты стоят множителями перед известными числами 1, ln tᵢ, tᵢ²: модель линейна по параметрам.', 'The coefficients are factors of the known numbers 1, ln tᵢ, tᵢ²: the model is linear in its parameters.')],
          [bi('y = c·t^d', 'y = c·t^d'), bi('d стоит в показателе; после логарифма ln y = ln c + d ln t задача становится линейной, но это уже подгонка для ln y.', 'd is in the exponent; after the logarithm ln y = ln c + d ln t the problem becomes linear, but that is a fit for ln y.')],
          [bi('y = c + 1/(t + d), где d стоит в знаменателе', 'y = c + 1/(t + d), where d sits in the denominator'), bi('d стоит внутри дроби, а не множителем.', 'd sits inside the fraction rather than as a factor.')],
        ),
        { concepts: ['csmath.regression-as-projection'] },
      ),
    ]),
    toExam('to-exam', M15_EXAM.id, 'Экзамен модуля проверяет, умеете ли вы решать задачу наименьших квадратов и строить матрицу проекции на прямую: это критические задания. Кроме них в экзамене проекция или шаг Грама — Шмидта, подгонка прямой или параболы, программа для матрицы проекции и задание за пределами уроков — подбор окружности по точкам.', 'The module exam checks whether you can solve a least-squares problem and build the matrix of the projection onto a line: these are the critical tasks. Besides them the exam has a projection or a Gram–Schmidt step, fitting a line or a parabola, a program for the projection matrix, and a task beyond the lessons, fitting a circle to points.'),
  ],
};
