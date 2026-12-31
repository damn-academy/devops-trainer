// The exam of module 13 (plan §5, module 13). Every task serves goal 9 of the
// course (linear algebra); ExamTask has no field for it, so it is recorded
// here. Critical: whether a vector lies in the span of two others and with
// which coefficients (25), cosine similarity (20). Then independence and
// dimension (15), length and angle (15), a program for search results (15),
// and the beyond task, a basis of the solutions of one equation in R⁴ (10).
// Every slot except the program is a pool of two variants with numbers from
// generators, so a retake gives other tasks.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { codeTask, examTab, math, mathTask } from '../shared';
import { angleDeg, coords3, dimSpan, examCos4, examDepK, examPlaneBasis, examSpanParam, unitVec } from './problems/vectors';
import { EXAM_RANK } from './tasks';

const E = 'csmath.exam.m13';

const RANK = codeTask(`${E}.rank`, EXAM_RANK, EXAM_RANK.prompt, { weight: 15, concepts: ['csmath.cosine-similarity', 'csmath.python-calc'] });

export const M13_EXAM: Exam = {
  id: E,
  block: 'csmath',
  title: bi('Экзамен модуля 13', 'Module 13 exam'),
  intro: bi(
    'В экзамене шесть заданий. Нужно проверить, лежит ли вектор в оболочке двух других, и найти коэффициенты, посчитать косинусное сходство, определить размерность оболочки или координаты в базисе, найти угол или единичный вектор, написать программу для выдачи поиска и, в задании за пределами уроков, найти базис решений одного уравнения с четырьмя неизвестными. Первые два задания критические: без них экзамен не засчитывается, даже если остальные решены. Справочник курса открыт на всё время экзамена.',
    'The exam has six tasks. You check whether a vector lies in the span of two others and find the coefficients, compute a cosine similarity, find the dimension of a span or coordinates in a basis, find an angle or a unit vector, write a program for search results, and, in a task beyond the lessons, find a basis of the solutions of one equation in four unknowns. The first two tasks are critical: without them the exam does not count even if the others are solved. The course handbook is open for the whole exam.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['csmath-handbook'],
  inTab: examTab([RANK]),
  tasks: [
    mathTask(`${E}.span-param`, math(`${E}.span-param-q`, bi('Даны {u}, {v} и {w}. При каком $c$ вектор $w$ лежит в оболочке $u$ и $v$, и с какими коэффициентами $a$, $b$ выполняется $au + bv = w$? Запишите тройку $(c, a, b)$.', 'Given {u}, {v} and {w}. For which $c$ does the vector $w$ lie in the span of $u$ and $v$, and with which coefficients $a$, $b$ does $au + bv = w$ hold? Write the triple $(c, a, b)$.'), examSpanParam, { concepts: ['csmath.span', 'csmath.linear-combination'] }), { weight: 25, critical: true, pool: 'span' }),
    mathTask(`${E}.dep-k`, math(`${E}.dep-k-q`, bi('Векторы {u} и {v} не лежат на одной прямой. При каком $k$ вектор {w} лежит в их оболочке?', 'The vectors {u} and {v} do not lie on one line. For which $k$ does the vector {w} lie in their span?'), examDepK, { concepts: ['csmath.span', 'csmath.linear-independence'] }), { weight: 25, critical: true, pool: 'span' }),
    mathTask(`${E}.cos-a`, math(`${E}.cos-a-q`, bi('Вектор запроса {u}, вектор товара {v}. Найдите их косинусное сходство; ответ можно записать дробью.', 'The query vector is {u}, the product vector is {v}. Find their cosine similarity; the answer may be a fraction.'), examCos4, { concepts: ['csmath.cosine-similarity'] }), { weight: 20, critical: true, pool: 'cos' }),
    mathTask(`${E}.cos-b`, math(`${E}.cos-b-q`, bi('Два документа описаны векторами {u} и {v}. Найдите косинусное сходство документов; ответ можно записать дробью.', 'Two documents are described by the vectors {u} and {v}. Find the cosine similarity of the documents; the answer may be a fraction.'), examCos4, { concepts: ['csmath.cosine-similarity'] }), { weight: 20, critical: true, pool: 'cos' }),
    mathTask(`${E}.dim`, math(`${E}.dim-q`, bi('Найдите размерность оболочки векторов {u}, {v} и {w}.', 'Find the dimension of the span of the vectors {u}, {v} and {w}.'), dimSpan, { concepts: ['csmath.dimension', 'csmath.linear-independence'] }), { weight: 15, pool: 'basis' }),
    mathTask(`${E}.coords`, math(`${E}.coords-q`, bi('Найдите координаты вектора {w} в базисе $(1, 0, 0)$, $(1, 1, 0)$, $(1, 1, 1)$ и запишите тройку.', 'Find the coordinates of the vector {w} in the basis $(1, 0, 0)$, $(1, 1, 0)$, $(1, 1, 1)$ and write the triple.'), coords3, { concepts: ['csmath.basis'] }), { weight: 15, pool: 'basis' }),
    mathTask(`${E}.angle`, math(`${E}.angle-q`, bi('Найдите угол между векторами {u} и {v} в градусах.', 'Find the angle between the vectors {u} and {v} in degrees.'), angleDeg, { concepts: ['csmath.angle-cosine', 'csmath.dot-product'] }), { weight: 15, pool: 'metric' }),
    mathTask(`${E}.unit`, math(`${E}.unit-q`, bi('Найдите единичный вектор того же направления, что {v}.', 'Find the unit vector with the same direction as {v}.'), unitVec, { concepts: ['csmath.norm'] }), { weight: 15, pool: 'metric' }),
    RANK.task,
    mathTask(`${E}.plane-basis`, math(`${E}.plane-basis-q`, bi('Решения уравнения {eq} образуют подпространство в $\\mathbb{R}^4$. Найдите его базис и запишите векторы через запятую, например $(1, 0, 0, 0), (0, 1, 0, 0)$. В уроках было уравнение с тремя неизвестными; здесь их четыре.', 'The solutions of the equation {eq} form a subspace of $\\mathbb{R}^4$. Find its basis and write the vectors separated by commas, for example $(1, 0, 0, 0), (0, 1, 0, 0)$. The lessons had an equation in three unknowns; here there are four.'), examPlaneBasis, { concepts: ['csmath.subspace', 'csmath.basis'] }), { weight: 10, beyond: true }),
  ],
  explain: [
    {
      id: `${E}.explain-cosine`,
      prompt: bi('Объясните, почему для поиска похожих товаров косинусное сходство лучше расстояния между концами векторов.', 'Explain why cosine similarity is better than the distance between the tips of vectors for finding similar products.'),
      keyPoints: [
        bi('Подробное описание удлиняет вектор товара, не меняя его направления.', 'A detailed description lengthens a product vector without changing its direction.'),
        bi('Расстояние меняется при удлинении вектора, а косинус угла нет, потому что длины сокращаются.', 'The distance changes when a vector is lengthened, and the cosine of the angle does not, because the lengths cancel.'),
        bi('Сходство товаров — это сходство направлений, а косинус сравнивает именно направления.', 'Similarity of products is similarity of directions, and the cosine compares exactly the directions.'),
      ],
    },
  ],
};

export const M13_EXAMS: Exam[] = [M13_EXAM];
