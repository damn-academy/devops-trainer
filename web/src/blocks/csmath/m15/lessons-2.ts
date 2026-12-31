// Lessons 15.3–15.4 of module 15 «Ортогональность и наименьшие квадраты»
// (plan §5, module 15): orthonormal bases, the Gram–Schmidt process with the
// model «выпрямление базиса» and the QR decomposition, and regression as a
// projection: a line, a parabola and features as columns of the matrix, what
// «linear in the parameters» means, and the story of Legendre and Gauss.
// Lesson 15.4 names regression, which module 24 introduces, as a preview.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from '../m13/kit';
import { M14 } from '../m14/kit';
import { M15 } from './kit';
import { gsStep, lsLine4, orthoCoords, parabola5, qrR } from './problems/least-squares';
import { QTQ } from './proofs';

const MOD = 'csmath.m15';

// ── 15.3 Orthonormal bases, Gram–Schmidt and QR ──────────────────────────

export const L153: Lesson = {
  id: 'csmath.orthonormal-qr',
  block: 'csmath',
  title: bi('Ортонормированный базис, Грам — Шмидт и QR', 'Orthonormal bases, Gram–Schmidt and QR'),
  summary: bi(
    'Вы узнаёте, почему с перпендикулярными векторами длины 1 проекции считаются одними скалярными произведениями, по шагам выпрямляете косой базис и записываете результат как разложение A = QR, которым компьютеры решают задачу наименьших квадратов.',
    'You learn why with perpendicular vectors of length 1 projections take nothing but dot products, straighten a skewed basis step by step and write the result as the decomposition A = QR, which computers use to solve least squares.',
  ),
  introduces: ['csmath.orthonormal-basis', 'csmath.gram-schmidt', 'csmath.qr'],
  uses: ['csmath.projection', 'csmath.orthogonality', 'csmath.normal-equations', 'csmath.least-squares', 'csmath.basis', 'csmath.dot-product', 'csmath.matrix-multiplication', 'csmath.inverse-matrix'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'hook',
      'В уроке об ортогональной проекции проекция на плоскость с перпендикулярными векторами a₁ и a₂ оказалась суммой двух теней, а с косыми векторами пришлось решать нормальные уравнения. В уроке о наименьших квадратах матрица $A^T A$ для замеров сервиса была полна сумм, и для многочлена высокой степени эти суммы растут так быстро, что компьютер начинает терять в них точность. Хорошо бы всегда работать с перпендикулярными векторами. Этот урок показывает, что любой базис можно выпрямить, не меняя плоскости, которую он натягивает, и что это выпрямление записывается разложением матрицы.',
      'In the lesson on orthogonal projection the projection onto a plane with perpendicular vectors a₁ and a₂ turned out to be the sum of two shadows, while with skewed vectors the normal equations had to be solved. In the lesson on least squares the matrix $A^T A$ for the measurements of the service was full of sums, and for a polynomial of high degree these sums grow so fast that a computer starts to lose precision in them. It would be good to work with perpendicular vectors all the time. This lesson shows that any basis can be straightened without changing the plane it spans, and that the straightening is written as a decomposition of the matrix.',
      'hook',
    ),
    model(
      'gram-schmidt',
      'csmath.m15.gram-schmidt',
      bi(
        'Модель сама проигрывает первые шаги: a₁ становится вектором q₁ длины 1, а из a₂ вычитается его красная тень на q₁. Дальше ведите шаги кнопкой ▶ над рисунком и следите за таблицей qᵢ·qⱼ слева: зелёные единицы на диагонали и нули вне её значат, что базис ортонормирован. Отмеченная ручка «Исходные векторы» берёт другой набор, а флажок «Сломать формулу тени» вычитает (a₁·a) a₁ вместо (q₁·a) q₁.',
        'The model plays the first steps by itself: a₁ becomes the vector q₁ of length 1, and the red shadow of a₂ on q₁ is subtracted from a₂. Then move through the steps with the ▶ button above the drawing and watch the table qᵢ·qⱼ on the left: green ones on the diagonal and zeros off it mean that the basis is orthonormal. The marked knob “The original vectors” takes another set, and the checkbox “Break the shadow formula” subtracts (a₁·a) a₁ instead of (q₁·a) q₁.',
      ),
      bi('После вычитания теней остаток каждый раз вставал под прямым углом ко всем готовым векторам, даже когда исходные векторы смотрели почти в одну сторону. Без деления на длину a₁ прямой угол пропадал уже на втором векторе.', 'After the shadows were subtracted the rest stood at a right angle to all the finished vectors every time, even when the original vectors pointed almost the same way. Without dividing by the length of a₁ the right angle was lost already at the second vector.'),
    ),
    text(
      'orthonormal',
      'Векторы $q_1, \\dots, q_n$ называют ортонормированными, если они попарно ортогональны и каждый имеет длину 1: $q_i \\cdot q_j = 0$ при $i \\ne j$ и $q_i \\cdot q_i = 1$. Если они ещё и базис подпространства, это [[csmath.orthonormal-basis|ортонормированный базис]]. Стандартный базис $\\hat\\imath, \\hat\\jmath$ — такой, и векторы $(3/5;\\ 4/5)$ и $(-4/5;\\ 3/5)$ — тоже.\n\nВ таком базисе всё считается скалярными произведениями. Координаты вектора $b$ равны $c_i = q_i \\cdot b$: умножьте $b = c_1 q_1 + c_2 q_2$ скалярно на $q_1$, и все слагаемые, кроме первого, исчезнут. Проекция на подпространство — сумма теней $p = (q_1 \\cdot b)\\, q_1 + \\dots + (q_n \\cdot b)\\, q_n$, и делить на $q_i \\cdot q_i$ не нужно, потому что это 1. В матричной записи, где $Q$ — матрица со столбцами $q_i$, условие ортонормированности выглядит как $Q^T Q = I$, нормальные уравнения превращаются в $\\hat x = Q^T b$, а проекция — в $p = Q Q^T b$.\n\nКвадратную матрицу с ортонормированными столбцами называют ортогональной матрицей. У неё $Q^{-1} = Q^T$: обратную матрицу не нужно искать, достаточно транспонировать. Такая матрица сохраняет длины и углы, это повороты и отражения.',
      'Vectors $q_1, \\dots, q_n$ are called orthonormal if they are pairwise orthogonal and each has length 1: $q_i \\cdot q_j = 0$ for $i \\ne j$ and $q_i \\cdot q_i = 1$. If they also form a basis of a subspace, it is an [[csmath.orthonormal-basis|orthonormal basis]]. The standard basis $\\hat\\imath, \\hat\\jmath$ is one, and so are the vectors $(3/5,\\ 4/5)$ and $(-4/5,\\ 3/5)$.\n\nIn such a basis everything is computed with dot products. The coordinates of a vector $b$ are $c_i = q_i \\cdot b$: take the dot product of $b = c_1 q_1 + c_2 q_2$ with $q_1$, and every term but the first vanishes. The projection onto the subspace is the sum of shadows $p = (q_1 \\cdot b)\\, q_1 + \\dots + (q_n \\cdot b)\\, q_n$, and there is no need to divide by $q_i \\cdot q_i$, because it is 1. In matrix form, with $Q$ the matrix whose columns are the $q_i$, orthonormality reads $Q^T Q = I$, the normal equations turn into $\\hat x = Q^T b$, and the projection into $p = Q Q^T b$.\n\nA square matrix with orthonormal columns is called an orthogonal matrix. It has $Q^{-1} = Q^T$: the inverse need not be searched for, transposing is enough. Such a matrix keeps lengths and angles; these are turns and mirror images.',
      'explain',
      bi('Удобство ортонормированного базиса', 'Why an orthonormal basis is convenient'),
    ),
    check('coords-check', [
      mcq(
        `${MOD}.q.coords`,
        bi('Базис q₁ = (3/5; 4/5), q₂ = (−4/5; 3/5) ортонормирован. Как найти координаты b = (5; 0) в этом базисе?', 'The basis q₁ = (3/5, 4/5), q₂ = (−4/5, 3/5) is orthonormal. How do you find the coordinates of b = (5, 0) in this basis?'),
        options(
          [bi('Взять q₁·b = 3 и q₂·b = −4', 'Take q₁·b = 3 and q₂·b = −4'), bi('В ортонормированном базисе координата — скалярное произведение с базисным вектором; проверка: 3q₁ − 4q₂ = (5; 0).', 'In an orthonormal basis a coordinate is the dot product with the basis vector; a check: 3q₁ − 4q₂ = (5, 0).')],
          [bi('Решить систему методом Гаусса — иначе нельзя', 'Solve the system by elimination; there is no other way'), bi('Можно и так, но в ортонормированном базисе система не нужна: хватает скалярных произведений.', 'This works too, but in an orthonormal basis no system is needed: dot products are enough.')],
          [bi('Координаты те же, (5; 0)', 'The coordinates are the same, (5, 0)'), bi('5q₁ = (3; 4) ≠ b: новый базис повёрнут, и координаты меняются.', '5q₁ = (3, 4) ≠ b: the new basis is turned, and the coordinates change.')],
        ),
        { concepts: ['csmath.orthonormal-basis'] },
      ),
    ]),
    text(
      'look-intro',
      'Как получить ортонормированный базис из косого? Модель выше делает это для трёх векторов пространства, по одному шагу на кнопку ▶. Серые стрелки — исходные векторы a₁, a₂, a₃, бирюзовые — построенные q. На шаге вычитания очередной вектор становится коричневым, его тени на уже построенные q рисуются красным, а бирюзовый остаток w показывает, что от вектора осталось после вычитания. После первого вычитания модель спросит, когда остаток встаёт под прямым углом.\n\nПройдите все шаги и следите за таблицей в углу: в ней скалярные произведения построенных векторов. Потом выберите почти параллельные векторы и пройдите снова. В конце включите поломку, при которой тень берут на исходный a₁ без деления на его длину, и найдите шаг, где пропадает прямой угол.',
      'How do you get an orthonormal basis from a skewed one? The model above does it for three vectors of space, one step per press of ▶. The grey arrows are the original vectors a₁, a₂, a₃, the teal ones the vectors q built. On a subtraction step the next vector turns brown, its shadows on the vectors q already built are drawn red, and the teal rest w shows what is left of the vector after the subtraction. After the first subtraction the model will ask when the rest stands at a right angle.\n\nGo through all the steps and watch the table in the corner: it holds the dot products of the vectors built. Then choose the nearly parallel vectors and go through again. At the end turn on the break that takes the shadow on the original a₁ without dividing by its length, and find the step where the right angle is lost.',
      'look',
    ),
    text(
      'process',
      'Модель выполняла [[csmath.gram-schmidt|процесс Грама — Шмидта]]. Первый вектор только укорачивают до длины 1: $q_1 = a_1 / |a_1|$. Из второго вычитают его тень на $q_1$, и остаток $w_2 = a_2 - (q_1 \\cdot a_2)\\, q_1$ ортогонален $q_1$: $q_1 \\cdot w_2 = q_1 \\cdot a_2 - (q_1 \\cdot a_2)(q_1 \\cdot q_1) = 0$. Его делят на длину и получают $q_2$. Из третьего вычитают тени на $q_1$ и $q_2$, и так далее: каждый следующий остаток ортогонален всем уже построенным векторам.\n\nПлоскость при этом не меняется: $q_1$ и $q_2$ — комбинации $a_1$ и $a_2$, а $a_1$ и $a_2$ — комбинации $q_1$ и $q_2$. Процесс ломается, только если очередной остаток нулевой, то есть вектор уже был комбинацией предыдущих; для независимых векторов так не бывает. Почти параллельные векторы дают короткие остатки, и в точных числах это не страшно, а в компьютерных округление съедает их точность. Поэтому в программах вычитают тень из уже обновлённого остатка, а не из исходного вектора; такой вариант называют модифицированным процессом Грама — Шмидта, и лабораторная модуля его использует.',
      'The model ran the [[csmath.gram-schmidt|Gram–Schmidt process]]. The first vector is only shortened to length 1: $q_1 = a_1 / |a_1|$. From the second its shadow on $q_1$ is subtracted, and the rest $w_2 = a_2 - (q_1 \\cdot a_2)\\, q_1$ is orthogonal to $q_1$: $q_1 \\cdot w_2 = q_1 \\cdot a_2 - (q_1 \\cdot a_2)(q_1 \\cdot q_1) = 0$. It is divided by its length to give $q_2$. From the third the shadows on $q_1$ and $q_2$ are subtracted, and so on: each next rest is orthogonal to all the vectors already built.\n\nThe plane does not change on the way: $q_1$ and $q_2$ are combinations of $a_1$ and $a_2$, and $a_1$ and $a_2$ are combinations of $q_1$ and $q_2$. The process breaks only if the next rest is zero, that is, the vector was already a combination of the previous ones; for independent vectors this does not happen. Nearly parallel vectors give short rests, which is harmless with exact numbers, while with computer numbers rounding eats up their precision. That is why programs subtract the shadow from the rest already updated, not from the original vector; this variant is called the modified Gram–Schmidt process, and the lab of the module uses it.',
      'explain',
      bi('Процесс Грама — Шмидта', 'The Gram–Schmidt process'),
    ),
    formula('gs-f', 'w_k = a_k - \\sum_{i<k} (q_i \\cdot a_k)\\, q_i, \\qquad q_k = \\frac{w_k}{|w_k|}', bi('Шаг процесса: вычесть тени на готовые векторы и укоротить остаток до длины 1', 'A step of the process: subtract the shadows on the finished vectors and shorten the rest to length 1')),
    text(
      'qr',
      'Запишем процесс матрицами. Каждый исходный вектор восстанавливается из построенных: $a_1 = |w_1|\\, q_1$, $a_2 = (q_1 \\cdot a_2)\\, q_1 + |w_2|\\, q_2$, а в $a_3$ участвуют $q_1$, $q_2$ и $q_3$. Коэффициенты складываются в верхнюю треугольную матрицу $R$, у которой $r_{ij} = q_i \\cdot a_j$ над диагональю и длины остатков на диагонали, а ниже диагонали нули: вектор $a_j$ не использует векторы $q$ с номерами больше $j$. Получается [[csmath.qr|QR-разложение]] $A = QR$, где столбцы $Q$ ортонормированы.\n\nНормальные уравнения с ним упрощаются. Подставим $A = QR$ в $A^T A \\hat x = A^T b$: $R^T Q^T Q R \\hat x = R^T Q^T b$, и поскольку $Q^T Q = I$, а $R$ обратима, остаётся $R \\hat x = Q^T b$. Это треугольная система, она решается обратным ходом снизу вверх, а матрицу $A^T A$ вычислять не нужно. Так задачу наименьших квадратов решают библиотеки, и лабораторная модуля покажет, насколько точнее этот путь на многочлене высокой степени.',
      'Let us write the process with matrices. Every original vector is restored from the ones built: $a_1 = |w_1|\\, q_1$, $a_2 = (q_1 \\cdot a_2)\\, q_1 + |w_2|\\, q_2$, and $a_3$ involves $q_1$, $q_2$ and $q_3$. The coefficients form an upper triangular matrix $R$ with $r_{ij} = q_i \\cdot a_j$ above the diagonal, the lengths of the rests on the diagonal and zeros below it: the vector $a_j$ does not use the vectors $q$ numbered above $j$. This gives the [[csmath.qr|QR decomposition]] $A = QR$, where the columns of $Q$ are orthonormal.\n\nThe normal equations become simpler with it. Substitute $A = QR$ into $A^T A \\hat x = A^T b$: $R^T Q^T Q R \\hat x = R^T Q^T b$, and since $Q^T Q = I$ and $R$ is invertible, what remains is $R \\hat x = Q^T b$. This is a triangular system solved by back substitution from the bottom up, and the matrix $A^T A$ need not be computed. This is how libraries solve least squares, and the lab of the module will show how much more precise this way is on a polynomial of high degree.',
      'explain',
      bi('QR-разложение', 'The QR decomposition'),
    ),
    formula('qr-f', 'A = QR, \\quad Q^T Q = I, \\quad R \\hat x = Q^T b', bi('A — произведение матрицы с ортонормированными столбцами и верхней треугольной; задача наименьших квадратов сводится к треугольной системе', 'A is the product of a matrix with orthonormal columns and an upper triangular one; least squares reduces to a triangular system')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nПусть $a_1 = (3;\\ 4)$ и $a_2 = (1;\\ 2)$.\n\nДлина $a_1$ равна 5, поэтому $q_1 = (3/5;\\ 4/5)$.\n\nТень $a_2$ на $q_1$: $q_1 \\cdot a_2 = 3/5 + 8/5 = 11/5$.\n\nОстаток $w_2 = (1;\\ 2) - \\frac{11}{5}(3/5;\\ 4/5) = (1 - 33/25;\\ 2 - 44/25) = (-8/25;\\ 6/25)$, его длина $10/25 = 2/5$, и $q_2 = (-4/5;\\ 3/5)$.\n\nПроверка: $q_1 \\cdot q_2 = -12/25 + 12/25 = 0$.\n\nМатрица $R$ составлена из найденных чисел: $R = \\begin{pmatrix} 5 & 11/5 \\\\ 0 & 2/5 \\end{pmatrix}$.\n\nВторой столбец $QR$ равен $\\frac{11}{5} q_1 + \\frac{2}{5} q_2 = (33/25 - 8/25;\\ 44/25 + 6/25) = (1;\\ 2)$, то есть $a_2$, как и должно быть.',
        'Let us work through an example in full.\n\nLet $a_1 = (3,\\ 4)$ and $a_2 = (1,\\ 2)$.\n\nThe length of $a_1$ is 5, so $q_1 = (3/5,\\ 4/5)$.\n\nThe shadow of $a_2$ on $q_1$: $q_1 \\cdot a_2 = 3/5 + 8/5 = 11/5$.\n\nThe rest is $w_2 = (1,\\ 2) - \\frac{11}{5}(3/5,\\ 4/5) = (1 - 33/25,\\ 2 - 44/25) = (-8/25,\\ 6/25)$, its length is $10/25 = 2/5$, and $q_2 = (-4/5,\\ 3/5)$.\n\nA check: $q_1 \\cdot q_2 = -12/25 + 12/25 = 0$.\n\nThe matrix $R$ is made of the numbers found: $R = \\begin{pmatrix} 5 & 11/5 \\\\ 0 & 2/5 \\end{pmatrix}$.\n\nThe second column of $QR$ is $\\frac{11}{5} q_1 + \\frac{2}{5} q_2 = (33/25 - 8/25,\\ 44/25 + 6/25) = (1,\\ 2)$, that is, $a_2$, as it should be.',
      ),
    ),
    text('practice-intro', 'Задачи идут с новыми числами при каждой попытке: координаты в ортонормированном базисе, один шаг процесса Грама — Шмидта и матрица $R$ разложения $A = QR$. В последней задаче столбцы $Q$ состоят из третей, и все числа $R$ получаются целыми.', 'The tasks come with new numbers on every attempt: coordinates in an orthonormal basis, one step of the Gram–Schmidt process and the matrix $R$ of the decomposition $A = QR$. In the last task the columns of $Q$ consist of thirds, and all the numbers of $R$ come out whole.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.ortho-coords`, title: bi('Координаты в ортонормированном базисе', 'Coordinates in an orthonormal basis'), prompt: bi('Даны ортонормированный базис {q1}, {q2} и вектор {b}. Найдите координаты $b$ в этом базисе.', 'Given the orthonormal basis {q1}, {q2} and the vector {b}. Find the coordinates of $b$ in this basis.'), gen: orthoCoords }),
    task({ id: `${MOD}.t.gs-step`, title: bi('Шаг Грама — Шмидта', 'A Gram–Schmidt step'), prompt: bi('Даны {a1} и {a2}. Найдите остаток $w_2 = a_2 - \\dfrac{a_1 \\cdot a_2}{a_1 \\cdot a_1}\\, a_1$, перпендикулярный $a_1$.', 'Given {a1} and {a2}. Find the rest $w_2 = a_2 - \\dfrac{a_1 \\cdot a_2}{a_1 \\cdot a_1}\\, a_1$, perpendicular to $a_1$.'), gen: gsStep }),
    task({ id: `${MOD}.t.qr`, title: bi('Матрица R', 'The matrix R'), prompt: bi('Найдите верхнюю треугольную матрицу $R$ с положительной диагональю в разложении $A = QR$ для {A} и запишите её по строкам.', 'Find the upper triangular matrix $R$ with a positive diagonal in the decomposition $A = QR$ for {A} and write it by rows.'), gen: qrR }),
    text(
      'proof-intro',
      'Соберите доказательство того, что ортонормированность столбцов — то же самое, что равенство $Q^T Q = I$. Осторожнее с квадратом $QQ^T$: для прямоугольной матрицы он ведёт себя иначе.',
      'Assemble the proof that orthonormal columns amount to the equality $Q^T Q = I$. Be careful with $QQ^T$: for a rectangular matrix it behaves differently.',
      'explain',
    ),
    proof('qtq-proof', QTQ, bi('Ортонормированные столбцы и QᵀQ = I', 'Orthonormal columns and QᵀQ = I'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишний оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous one aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-153`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Столбцы $Q$ размера $3 \\times 2$ ортонормированы: $q_1 = (1, 0, 0)$, $q_2 = (0, 3/5, 4/5)$. Найдите проекцию $b = (2, 5, 0)$ на плоскость столбцов, то есть $QQ^T b$.', 'The columns of a $3 \\times 2$ matrix $Q$ are orthonormal: $q_1 = (1, 0, 0)$, $q_2 = (0, 3/5, 4/5)$. Find the projection of $b = (2, 5, 0)$ onto the plane of the columns, that is, $QQ^T b$.'), spec: { type: 'vector', value: ['2', '9/5', '12/5'], mistakes: [{ id: 'coords', answer: '(2, 3)', why: bi('Это Qᵀb, координаты проекции в базисе q₁, q₂. Сама проекция — Q(Qᵀb) = 2q₁ + 3q₂.', 'This is Qᵀb, the coordinates of the projection in the basis q₁, q₂. The projection itself is Q(Qᵀb) = 2q₁ + 3q₂.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-153-why`,
          bi('Почему после вычитания тени остаток w₂ = a₂ − (q₁·a₂)q₁ перпендикулярен q₁?', 'Why is the rest w₂ = a₂ − (q₁·a₂)q₁ perpendicular to q₁ after the shadow is subtracted?'),
          options(
            [bi('Потому что q₁·w₂ = q₁·a₂ − (q₁·a₂)(q₁·q₁) = 0 при |q₁| = 1', 'Because q₁·w₂ = q₁·a₂ − (q₁·a₂)(q₁·q₁) = 0 with |q₁| = 1'), bi('Вычитается вся составляющая a₂ вдоль q₁, и вдоль q₁ ничего не остаётся.', 'The whole part of a₂ along q₁ is subtracted, and nothing is left along q₁.')],
            [bi('Потому что исходные векторы a₁ и a₂ с самого начала были перпендикулярны друг другу', 'Because the original vectors a₁ and a₂ were perpendicular to each other from the start'), bi('Процесс нужен как раз для косых векторов; модель брала векторы под углом 60°.', 'The process is needed for skewed vectors; the model took vectors at 60°.')],
            [bi('Потому что w₂ короче a₂', 'Because w₂ is shorter than a₂'), bi('Короче бывает и неперпендикулярный вектор; дело в том, что вычтено.', 'A non-perpendicular vector can be shorter too; the point is what was subtracted.')],
          ),
          { concepts: ['csmath.gram-schmidt'] },
        ),
        math(`${MOD}.q.exit-153-w`, bi('Найдите остаток $w_2$ процесса Грама — Шмидта для $a_1 = (1, 1)$ и $a_2 = (2, 0)$.', 'Find the rest $w_2$ of the Gram–Schmidt process for $a_1 = (1, 1)$ and $a_2 = (2, 0)$.'), { type: 'vector', value: ['1', '-1'], mistakes: [{ id: 'raw', answer: '(0, -2)', why: bi('Вы вычли (a₁·a₂)·a₁ = 2·(1; 1) без деления на a₁·a₁ = 2.', 'You subtracted (a₁·a₂)·a₁ = 2·(1, 1) without dividing by a₁·a₁ = 2.') }] }, { concepts: ['csmath.gram-schmidt'] }),
        mcq(
          `${MOD}.q.exit-153-r`,
          bi('Почему матрица R в разложении A = QR верхняя треугольная?', 'Why is the matrix R in the decomposition A = QR upper triangular?'),
          options(
            [bi('Вектор aⱼ — комбинация только q₁, …, qⱼ', 'The vector aⱼ is a combination of q₁, …, qⱼ only'), bi('qⱼ строится из a₁, …, aⱼ, поэтому и aⱼ выражается через первые j векторов q, а коэффициенты при остальных равны нулю.', 'qⱼ is built from a₁, …, aⱼ, so aⱼ is expressed through the first j vectors q, and the coefficients of the others are zero.')],
            [bi('Так договорились математики, чтобы запись разложения была короче', 'Mathematicians agreed on it so that the factorisation is shorter to write'), bi('Нули ниже диагонали следуют из процесса, а не из договорённости.', 'The zeros below the diagonal follow from the process, not from a convention.')],
            [bi('Потому что A верхняя треугольная', 'Because A is upper triangular'), bi('A может быть любой матрицей с независимыми столбцами.', 'A may be any matrix with independent columns.')],
          ),
          { concepts: ['csmath.qr'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 15.4 Regression as projection ────────────────────────────────────────

export const L154: Lesson = {
  id: 'csmath.regression-projection',
  block: 'csmath',
  title: bi('Регрессия как проекция', 'Regression as projection'),
  summary: bi(
    'Вы видите, что прямая, парабола и модель с несколькими признаками — одна и та же задача наименьших квадратов с разными столбцами матрицы, узнаёте, что значит «модель линейна по параметрам», и слушаете историю о том, как Лежандр и Гаусс поспорили о первенстве.',
    'You see that a line, a parabola and a model with several features are the same least-squares problem with different columns of the matrix, learn what “the model is linear in its parameters” means, and hear the story of how Legendre and Gauss disputed priority.',
  ),
  introduces: ['csmath.regression-as-projection'],
  previews: ['csmath.linear-regression'],
  uses: ['csmath.least-squares', 'csmath.normal-equations', 'csmath.projection', 'csmath.column-space', 'csmath.qr'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M14.strang, M15.stigler, M15.legendre, M15.gauss),
  sections: [
    text(
      'hook',
      'Команда добавила замеры при большой нагрузке, и время ответа там растёт быстрее, чем по прямой: очередь запросов начинает копиться. Прямая $y = c + d t$ уже плохо описывает точки, и хочется взять параболу $y = c + d t + e t^2$. А ещё время ответа зависит от размера запроса $s$, и модель $y = c + d t + e s$ учла бы оба признака. Нужно ли для каждой такой модели выводить формулы заново? Этот урок показывает, что нет: все они — одна задача из урока о наименьших квадратах, у которой меняются только столбцы матрицы.',
      'The team added measurements at high load, and there the response time grows faster than a line: the queue of requests starts to pile up. The line $y = c + d t$ no longer describes the points well, and one wants to take the parabola $y = c + d t + e t^2$. Besides, the response time depends on the size of the request $s$, and the model $y = c + d t + e s$ would take both features into account. Must the formulas be derived anew for each such model? This lesson shows that they need not: all of them are one problem from the lesson on least squares, in which only the columns of the matrix change.',
      'hook',
    ),
    model(
      'springs-again',
      'csmath.m15.springs',
      bi(
        'Это модель пружинок из урока о наименьших квадратах: прямая стоит горизонтально, и красные квадраты показывают её промахи по шести замерам. Нажмите отмеченную кнопку «Наклонить прямую круче», а потом «Отпустить прямую»: прямая встанет туда, где сумма квадратов наименьшая. Этот урок показывает, что та же машина подгоняет и параболу, и формулу с несколькими признаками.',
        'This is the springs model from the lesson on least squares: the line stands horizontal, and the red squares show how far it misses the six measurements. Press the marked button “Tilt the line steeper” and then “Release the line”: the line settles where the sum of squares is the least. This lesson shows that the same machine fits a parabola and a formula with several features too.',
      ),
      bi('Прямую поставила на место одна система нормальных уравнений. Для параболы изменится только матрица A: к столбцам единиц и нагрузок добавится столбец квадратов нагрузок.', 'One system of normal equations put the line in place. For a parabola only the matrix A changes: a column of squared loads joins the columns of ones and loads.'),
    ),
    text(
      'columns',
      'В уроке о наименьших квадратах у матрицы $A$ было два столбца: единицы и нагрузки. Каждый столбец — это то, на что умножается один неизвестный коэффициент: $c$ умножается на 1 в каждом замере, $d$ — на нагрузку. Для параболы добавляется третий столбец из квадратов нагрузок $t_i^2$, и коэффициент $e$ умножается на него. Для модели с размером запроса третий столбец — размеры $s_i$. Строка матрицы — один замер, столбец — один признак, и в обоих случаях задача та же: найти $\\hat x$ из нормальных уравнений $A^T A \\hat x = A^T y$ или из $R \\hat x = Q^T y$.\n\nЭту задачу называют линейной регрессией по наименьшим квадратам, и у неё ясная геометрия: [[csmath.regression-as-projection|предсказания регрессии]] $\\hat y = A \\hat x$ — проекция вектора замеров $y$ на пространство столбцов матрицы признаков. Новый признак добавляет столбец и расширяет это пространство, поэтому сумма квадратов остатков не может вырасти: старое решение по-прежнему доступно с нулевым коэффициентом при новом столбце. Отсюда и опасность: многочлен достаточно высокой степени пройдёт через все точки, но будет предсказывать шум, а не закономерность. О том, как с этим бороться, расскажет модуль о машинном обучении.',
      'In the lesson on least squares the matrix $A$ had two columns: ones and loads. Each column is what one unknown coefficient is multiplied by: $c$ is multiplied by 1 in every measurement, $d$ by the load. For the parabola a third column of squared loads $t_i^2$ is added, and the coefficient $e$ multiplies it. For the model with the size of the request the third column holds the sizes $s_i$. A row of the matrix is one measurement, a column is one feature, and in both cases the problem is the same: find $\\hat x$ from the normal equations $A^T A \\hat x = A^T y$ or from $R \\hat x = Q^T y$.\n\nThis problem is called linear regression by least squares, and it has a clear geometry: the [[csmath.regression-as-projection|predictions of regression]] $\\hat y = A \\hat x$ are the projection of the vector of measurements $y$ onto the column space of the feature matrix. A new feature adds a column and widens this space, so the sum of squared residuals cannot grow: the old solution is still available with a zero coefficient for the new column. Hence the danger: a polynomial of high enough degree passes through all the points but predicts the noise rather than the pattern. The module on machine learning tells how to deal with this.',
      'explain',
      bi('Признаки — это столбцы', 'Features are columns'),
    ),
    formula('design-f', '\\begin{pmatrix} 1 & t_1 & t_1^2 \\\\ 1 & t_2 & t_2^2 \\\\ \\vdots & \\vdots & \\vdots \\\\ 1 & t_n & t_n^2 \\end{pmatrix} \\begin{pmatrix} c \\\\ d \\\\ e \\end{pmatrix} \\approx \\begin{pmatrix} y_1 \\\\ y_2 \\\\ \\vdots \\\\ y_n \\end{pmatrix}, \\qquad \\hat y = A \\hat x', bi('Парабола как задача наименьших квадратов: каждый столбец — признак, каждая строка — замер, а предсказания — проекция y', 'A parabola as least squares: each column is a feature, each row a measurement, and the predictions are the projection of y')),
    text(
      'linear',
      'Парабола $c + d t + e t^2$ — кривая, и всё же задача её подгонки линейна. Дело в том, что линейность здесь нужна не по $t$, а по неизвестным коэффициентам: предсказание — сумма коэффициентов, умноженных на известные числа $1$, $t_i$, $t_i^2$. Признаком может быть любая функция замера, $t^2$, $\\sqrt t$ или $\\ln t$, лишь бы коэффициент стоял перед ней множителем. Такую модель называют линейной по параметрам.\n\nМодель $y = c\\, e^{d t}$ линейной по параметрам не является: $d$ сидит в показателе, и предсказание не равно сумме «коэффициент на известное число». Иногда помогает преобразование: логарифм даёт $\\ln y = \\ln c + d t$, и это уже прямая для чисел $\\ln y_i$ с коэффициентами $\\ln c$ и $d$. Но такая подгонка минимизирует квадраты ошибок логарифмов, а не самих $y$, и ответ немного другой. Модели, нелинейные по параметрам и без такого преобразования, решают итеративными методами, о которых пойдёт речь в части об оптимизации.',
      'The parabola $c + d t + e t^2$ is a curve, and yet fitting it is a linear problem. The point is that linearity is needed here not in $t$ but in the unknown coefficients: the prediction is a sum of coefficients times known numbers $1$, $t_i$, $t_i^2$. A feature can be any function of the measurement, $t^2$, $\\sqrt t$ or $\\ln t$, as long as the coefficient stands in front of it as a factor. Such a model is called linear in its parameters.\n\nThe model $y = c\\, e^{d t}$ is not linear in its parameters: $d$ sits in the exponent, and the prediction is not a sum of “coefficient times known number”. Sometimes a transformation helps: the logarithm gives $\\ln y = \\ln c + d t$, which is a line for the numbers $\\ln y_i$ with the coefficients $\\ln c$ and $d$. But such a fit minimises the squared errors of the logarithms rather than of $y$ itself, and the answer is slightly different. Models nonlinear in their parameters and without such a transformation are solved by iterative methods, which the part on optimisation discusses.',
      'explain',
      bi('Линейна по параметрам', 'Linear in the parameters'),
    ),
    check('linear-check', [
      mcq(
        `${MOD}.q.linear-params`,
        bi('Какую из моделей нельзя подогнать методом наименьших квадратов из этого модуля напрямую?', 'Which of the models cannot be fitted directly by the least squares of this module?'),
        options(
          [bi('y = c + sin(d·t)', 'y = c + sin(d·t)'), bi('Коэффициент d стоит внутри синуса, а не множителем перед известным числом, поэтому модель нелинейна по параметрам.', 'The coefficient d sits inside the sine rather than as a factor of a known number, so the model is nonlinear in its parameters.')],
          [bi('y = c + d·sin t', 'y = c + d·sin t'), bi('Это линейно по c и d: столбцы матрицы — единицы и sin tᵢ.', 'This is linear in c and d: the columns of the matrix are ones and sin tᵢ.')],
          [bi('y = c + d·t + e·t³', 'y = c + d·t + e·t³'), bi('Это линейно по c, d, e: столбцы — 1, tᵢ и tᵢ³.', 'This is linear in c, d, e: the columns are 1, tᵢ and tᵢ³.')],
        ),
        { concepts: ['csmath.regression-as-projection'] },
      ),
    ]),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Составим нормальные уравнения для параболы по пяти точкам с нагрузками $t = -2, -1, 0, 1, 2$; сдвиг нагрузки к нулю упрощает суммы.\n\nМатрица $A$ имеет столбцы $(1; 1; 1; 1; 1)$, $(-2; -1; 0; 1; 2)$ и $(4; 1; 0; 1; 4)$.\n\nТогда $A^T A$ состоит из сумм: $\\sum 1 = 5$, $\\sum t = 0$, $\\sum t^2 = 10$, $\\sum t^3 = 0$, $\\sum t^4 = 34$, и $A^T A = \\begin{pmatrix} 5 & 0 & 10 \\\\ 0 & 10 & 0 \\\\ 10 & 0 & 34 \\end{pmatrix}$.\n\nНули появились от симметрии нагрузок, и средний коэффициент $d$ находится отдельно: $d = \\sum t_i y_i / 10$.\n\nДля замеров $y = (5;\\ 2;\\ 1;\\ 2;\\ 5)$ получаем $A^T y = (15;\\ 0;\\ 44)$, откуда $d = 0$, а из $5c + 10e = 15$ и $10c + 34e = 44$ следует $e = 1$ и $c = 1$: точки лежат на параболе $y = 1 + t^2$ точно.',
        'Let us build the normal equations for a parabola through five points with loads $t = -2, -1, 0, 1, 2$; shifting the loads around zero simplifies the sums.\n\nThe matrix $A$ has the columns $(1, 1, 1, 1, 1)$, $(-2, -1, 0, 1, 2)$ and $(4, 1, 0, 1, 4)$.\n\nThen $A^T A$ is made of sums: $\\sum 1 = 5$, $\\sum t = 0$, $\\sum t^2 = 10$, $\\sum t^3 = 0$, $\\sum t^4 = 34$, and $A^T A = \\begin{pmatrix} 5 & 0 & 10 \\\\ 0 & 10 & 0 \\\\ 10 & 0 & 34 \\end{pmatrix}$.\n\nThe zeros came from the symmetry of the loads, and the middle coefficient $d$ is found separately: $d = \\sum t_i y_i / 10$.\n\nFor the measurements $y = (5,\\ 2,\\ 1,\\ 2,\\ 5)$ we get $A^T y = (15,\\ 0,\\ 44)$, so $d = 0$, and $5c + 10e = 15$ with $10c + 34e = 44$ give $e = 1$ and $c = 1$: the points lie on the parabola $y = 1 + t^2$ exactly.',
      ),
    ),
    text('practice-intro', 'Первая задача просит составить матрицу признаков, а следующие подгоняют прямую и параболу к новым числам при каждой попытке. Дроби записывайте как 3/2.', 'The first task asks you to build the feature matrix, and the next ones fit a line and a parabola to new numbers on every attempt. Write fractions as 3/2.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.design`, title: bi('Матрица признаков', 'The feature matrix'), prompt: bi('Три замера: при нагрузке $t = 1$ и размере запроса $s = 2$ время 5 мс, при $t = 2$, $s = 1$ — 6 мс, при $t = 3$, $s = 3$ — 9 мс. Запишите по строкам матрицу $A$ для модели $y = c + d t + e s$ с неизвестными $(c, d, e)$.', 'Three measurements: at load $t = 1$ and request size $s = 2$ the time is 5 ms, at $t = 2$, $s = 1$ it is 6 ms, at $t = 3$, $s = 3$ it is 9 ms. Write by rows the matrix $A$ for the model $y = c + d t + e s$ with the unknowns $(c, d, e)$.'), spec: { type: 'matrix', value: [['1', '1', '2'], ['1', '2', '1'], ['1', '3', '3']], mistakes: [{ id: 'no-ones', answer: '(1, 2), (2, 1), (3, 3)', why: bi('Не хватает столбца единиц: коэффициент c умножается на 1 в каждом замере.', 'The column of ones is missing: the coefficient c is multiplied by 1 in every measurement.') }, { id: 'y', answer: '(1, 1, 2, 5), (1, 2, 1, 6), (1, 3, 3, 9)', why: bi('Время ответа — правая часть y, а не столбец матрицы признаков.', 'The response time is the right-hand side y, not a column of the feature matrix.') }] } }),
    task({ id: `${MOD}.t.line4b`, title: bi('Прямая по четырём замерам', 'A line through four measurements'), prompt: bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points {pts}, and write the pair $(c, d)$.'), gen: lsLine4 }),
    task({ id: `${MOD}.t.parabola`, title: bi('Парабола', 'A parabola'), prompt: bi('Найдите параболу $y = c + d t + e t^2$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите тройку $(c, d, e)$.', 'Find the parabola $y = c + d t + e t^2$ that is best by least squares for the points {pts}, and write the triple $(c, d, e)$.'), gen: parabola5 }),
    ...history(
      'story',
      bi('Лежандр, Гаусс и спор о первенстве', 'Legendre, Gauss and the priority dispute'),
      bi(
        'Метод наименьших квадратов впервые напечатал французский математик Адриен Мари Лежандр, в приложении к книге об определении орбит комет. Через несколько лет Карл Фридрих Гаусс изложил тот же метод в книге о движении небесных тел (1809) и, признавая, что метод есть у Лежандра, заявил, что пользовался им раньше. Лежандр много лет добивался признания своего первенства. Статистик Стивен Стиглер назвал этот спор самым известным спором о первенстве в истории статистики и по новым документам заключил, что Гаусс, вероятно, владел методом задолго до Лежандра, но не сумел донести его до современников.',
        'The method of least squares was first printed by the French mathematician Adrien-Marie Legendre, in an appendix to a book on determining the orbits of comets. A few years later Carl Friedrich Gauss set out the same method in a book on the motion of celestial bodies (1809) and, while acknowledging that the method appears in Legendre, claimed that he had used it earlier. Legendre fought for many years to have his priority recognised. The statistician Stephen Stigler called this dispute the most famous priority dispute in the history of statistics and, from new documents, concluded that Gauss probably possessed the method well before Legendre but did not manage to communicate it to his contemporaries.',
      ),
      bi(
        'Метод наименьших квадратов впервые напечатал французский математик Адриен Мари Лежандр, в приложении к книге об определении орбит комет. Задача, на которой метод прославился, тоже была астрономической. 1 января 1801 года итальянский астроном Джузеппе Пьяцци открыл малую планету Цереру, но успел пронаблюдать лишь 9 градусов её орбиты, прежде чем она скрылась за Солнцем. Астрономы опубликовали несколько предсказаний того, где она появится снова, и предсказание молодого Гаусса сильно отличалось от остальных. 7 декабря 1801 года астроном Франц Ксавер фон Цах нашёл Цереру почти там, где предсказал Гаусс. Своих методов Гаусс тогда не раскрыл, хотя уже пользовался наименьшими квадратами.\n\nВ 1809 году Гаусс выпустил книгу «Теория движения небесных тел» и изложил в ней метод. Он признавал, что метод есть в книге Лежандра, но заявил, что пользовался им раньше. Лежандра это глубоко задело, и он много лет добивался признания своего первенства. Статистик Стивен Стиглер в статье 1981 года назвал этот спор самым известным спором о первенстве в истории статистики. По новым документам и по статистическому разбору он заключил, хотя и не окончательно, что Гаусс, вероятно, владел методом задолго до Лежандра, но не сумел донести его до современников.',
        'The method of least squares was first printed by the French mathematician Adrien-Marie Legendre, in an appendix to a book on determining the orbits of comets. The problem that made the method famous was astronomical too. On 1 January 1801 the Italian astronomer Giuseppe Piazzi discovered the small planet Ceres, but managed to observe only 9 degrees of its orbit before it disappeared behind the Sun. Astronomers published several predictions of where it would reappear, and the prediction of the young Gauss differed greatly from the others. On 7 December 1801 the astronomer Franz Xaver von Zach found Ceres almost exactly where Gauss had predicted. Gauss did not disclose his methods at the time, although he was already using least squares.\n\nIn 1809 Gauss published the book “Theory of the motion of the heavenly bodies” and set out the method in it. He acknowledged that the method appears in Legendre’s book, but claimed that he had used it earlier. This hurt Legendre deeply, and he fought for many years to have his priority recognised. The statistician Stephen Stigler, in a paper of 1981, called this dispute the most famous priority dispute in the history of statistics. From new documents and a statistical analysis he concluded, though not conclusively, that Gauss probably possessed the method well before Legendre but did not manage to communicate it to his contemporaries.',
      ),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-154-proj`,
          bi('Что геометрически означают предсказания ŷ = Ax̂ подгонки по наименьшим квадратам?', 'What do the predictions ŷ = Ax̂ of a least-squares fit mean geometrically?'),
          options(
            [bi('Проекцию вектора замеров на пространство столбцов A', 'The projection of the vector of measurements onto the column space of A'), bi('Среди всех комбинаций столбцов A ближе всего к y вектор Ax̂, а ближайшая точка — проекция.', 'Among all combinations of the columns of A, Ax̂ is the closest to y, and the closest point is the projection.')],
            [bi('Сам вектор замеров y', 'The vector of measurements y itself'), bi('y обычно не лежит в пространстве столбцов, иначе система решалась бы точно.', 'y usually does not lie in the column space, otherwise the system would be solved exactly.')],
            [bi('Вектор остатков y − ŷ, перпендикулярный пространству столбцов', 'The vector of residuals y − ŷ, perpendicular to the column space of A, rather than in it'), bi('Остатки y − ŷ перпендикулярны пространству столбцов, а ŷ лежит в нём.', 'The residuals y − ŷ are perpendicular to the column space, while ŷ lies in it.')],
          ),
          { concepts: ['csmath.regression-as-projection'] },
        ),
        mcq(
          `${MOD}.q.exit-154-cols`,
          bi('Сколько столбцов у матрицы A для модели y = c + d·t + e·t² + f·s по 20 замерам?', 'How many columns does the matrix A have for the model y = c + d·t + e·t² + f·s with 20 measurements?'),
          options(
            [bi('4', '4'), bi('По одному столбцу на коэффициент: 1, t, t², s.', 'One column per coefficient: 1, t, t², s.')],
            [bi('20', '20'), bi('20 — это число строк, по одной на замер.', '20 is the number of rows, one per measurement.')],
            [bi('3', '3'), bi('Столбец единиц для c тоже нужен.', 'The column of ones for c is needed too.')],
          ),
          { concepts: ['csmath.regression-as-projection'] },
        ),
        math(`${MOD}.q.exit-154-fit`, bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек $(0, 0)$, $(1, 2)$, $(2, 1)$, $(3, 3)$, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points $(0, 0)$, $(1, 2)$, $(2, 1)$, $(3, 3)$, and write the pair $(c, d)$.'), { type: 'tuple', value: ['3/10', '4/5'], tol: { abs: 0.01 }, mistakes: [{ id: 'ends', answer: '(0, 1)', why: bi('Это прямая через первую и последнюю точки; средние точки тоже входят в сумму квадратов.', 'This is the line through the first and the last points; the middle points enter the sum of squares too.') }] }, { concepts: ['csmath.least-squares'] }),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
