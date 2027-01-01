// Lesson origami.heptagon «Правильный семиугольник» (plan §7, module 13,
// lesson 7). The case: a seven-pointed star or a box with a heptagonal lid.
// The Gauss–Wantzel theorem forbids the compass; the vertex cosine
// 2cos(2π/7) is a root of x³ + x² − 2x − 1 = 0, Beloch's fold finds it, and
// two O-steps turn the root into a vertex. Construction published by
// Benedetto Scimemi in 1989.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, howto, mcq, more, opts, quiz, txt } from './shared';
import { HEPTAGON_TASKS } from './tasks';

export const HEPTAGON_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.polygon-needs-o6',
    bi(
      'Какой из этих правильных многоугольников нельзя построить складыванием без операции О6?',
      'Which of these regular polygons cannot be constructed by folding without operation O6?',
    ),
    opts(
      bi('Девятиугольник', 'The nonagon'),
      [bi('Восьмиугольник', 'The octagon'), bi('Центральный угол восьмиугольника равен 45°, и его даёт биссектриса прямого угла, то есть операция О3.', 'The octagon’s central angle is 45°, and the bisector of a right angle gives it, that is, operation O3.')],
      [bi('Пятиугольник', 'The pentagon'), bi('Косинус угла 72° равен (√5 − 1)/4 и записывается квадратным корнем, поэтому пятиугольник строится операциями О1–О5, как циркулем и линейкой.', 'The cosine of 72° equals (√5 − 1)/4 and is written with a square root, so the pentagon is constructed with O1–O5, as with compass and straightedge.')],
      [bi('Двенадцатиугольник', 'The dodecagon'), bi('Центральный угол двенадцатиугольника равен 30°, а складку под 30° вы строили операцией О5 без кубических уравнений.', 'The dodecagon’s central angle is 30°, and you built a 30° fold with operation O5 without any cubic equation.')],
    ),
    ['origami.heptagon', 'origami.ruler-compass-limits', 'origami.angle-trisection'],
    bi('Центральный угол девятиугольника равен 40°, то есть трети от 120°. Косинус 40° — корень неприводимого кубического уравнения, как и у семиугольника, поэтому вершины девятиугольника даёт только трисекция угла складкой О6.', 'The nonagon’s central angle is 40°, a third of 120°. The cosine of 40° is a root of an irreducible cubic, as with the heptagon, so the vertices of the nonagon come only from trisecting an angle with an O6 fold.'),
  ),
  mcq(
    'origami.q.heptagon-steps',
    bi('Корень x ≈ 1,247 уравнения x³ + x² − 2x − 1 = 0 отложен от центра семиугольника в масштабе радиуса. Что нужно сделать с этой отметкой, прежде чем искать вершину?', 'The root x ≈ 1.247 of x³ + x² − 2x − 1 = 0 is laid off from the heptagon’s centre at the scale of the radius. What must be done with this mark before looking for the vertex?'),
    opts(
      bi('Разделить расстояние пополам: вершина лежит над точкой, отстоящей от центра на половину корня', 'Halve the distance: the vertex lies above the point half the root away from the centre'),
      [bi('Ничего: вершина лежит точно над отметкой корня, потому что корень и есть координата вершины на чертеже', 'Nothing: the vertex lies right above the root’s mark, because the root is the vertex’s coordinate on the drawing'), bi('Корень равен 2cos(2π/7), то есть вдвое больше косинуса. Над самой отметкой окружность не проходит: 1,247 больше радиуса.', 'The root equals 2cos(2π/7), twice the cosine. The circle does not pass above the mark itself: 1.247 is more than the radius.')],
      [bi('Удвоить расстояние: корень уравнения равен половине косинуса центрального угла, а не самому косинусу', 'Double the distance: the root of the equation is half the cosine of the central angle, not the cosine itself'), bi('Удваивать нужно было бы, если бы корень был равен половине косинуса, а он вдвое больше косинуса.', 'Doubling would be needed if the root were half the cosine, but it is twice the cosine.')],
    ),
    ['origami.heptagon'],
  ),
];

export const heptagon: Lesson = {
  id: 'origami.heptagon',
  block: 'origami',
  title: bi('Правильный семиугольник', 'The regular heptagon'),
  summary: bi(
    'Правильный семиугольник не строится циркулем и линейкой, но строится бумагой: косинус его центрального угла — корень кубического уравнения, который даёт складка Белох. Урок проводит весь путь от уравнения до вершины.',
    'The regular heptagon cannot be constructed with compass and straightedge, but paper constructs it: the cosine of its central angle is a root of a cubic, which Beloch’s fold provides. The lesson walks the whole way from the equation to the vertex.',
  ),
  introduces: ['origami.heptagon'],
  uses: ['origami.beloch-fold', 'origami.lill-method', 'origami.o5', 'origami.ruler-compass-limits'],
  tier: 'core',
  minutes: 30,
  sources: src13([S13.mathFolding, S13.constructiblePolygon, S13.hull, S13.lillMethod], [S13.ruMathFolding, S13.constructiblePolygon, S13.hull]),
  sections: [
    txt(
      'hook',
      'Для звезды с семью лучами, розетки из семи модулей или крышки шкатулки в форме семиугольника нужно разметить на листе правильный семиугольник. Транспортир даёт угол 51,43° лишь приблизительно, и за семь шагов ошибка накапливается так, что последняя сторона заметно отличается от первой. Циркуль здесь не поможет: правильный семиугольник — самый маленький многоугольник, который циркулем и линейкой построить нельзя. Бумаге хватает одной кубической складки.',
      'A seven-pointed star, a rosette of seven modules or a heptagonal box lid needs a regular heptagon marked on the sheet. A protractor gives the 51.43° angle only roughly, and over seven steps the error builds up so that the last side differs visibly from the first. The compass will not help: the regular heptagon is the smallest polygon that compass and straightedge cannot construct. Paper needs one cubic fold.',
      'hook',
    ),
    txt(
      'gauss',
      'Какие правильные многоугольники строятся циркулем и линейкой, говорит теорема Гаусса — Ванцеля. Карл Фридрих Гаусс в 1796 году показал, что правильный семнадцатиугольник построим, и нашёл достаточное условие: число сторон должно быть произведением степени двойки и различных простых чисел вида 2^(2^k) + 1, их называют простыми Ферма. Пьер Ванцель в 1837 году доказал, что это условие и необходимое. Простые Ферма — 3, 5, 17, 257 и 65 537, поэтому треугольник, пятиугольник, шестиугольник и восьмиугольник строятся, а [[origami.heptagon|семиугольник]] — нет: 7 не простое Ферма.',
      'The Gauss–Wantzel theorem says which regular polygons compass and straightedge construct. In 1796 Carl Friedrich Gauss showed that the regular 17-gon is constructible and found a sufficient condition: the number of sides must be a power of two times distinct primes of the form 2^(2^k) + 1, called Fermat primes. In 1837 Pierre Wantzel proved that the condition is also necessary. The Fermat primes are 3, 5, 17, 257 and 65 537, so the triangle, pentagon, hexagon and octagon are constructible, while the [[origami.heptagon|heptagon]] is not: 7 is not a Fermat prime.',
      'explain',
      bi('Почему циркуль здесь бессилен', 'Why the compass fails here'),
    ),
    txt(
      'equation',
      'Поставим центр семиугольника в начало координат и одну вершину в точку (1; 0). Соседняя вершина лежит под углом 2π/7, то есть на высоте sin(2π/7) над точкой (cos(2π/7); 0). Значит, всё построение сводится к одному числу, cos(2π/7).\n\nЭто число — корень кубического уравнения. Обозначим c = 2cos(2π/7). Числа 2cos(2π/7), 2cos(4π/7) и 2cos(6π/7) в сумме дают −1, попарные произведения — −2, а произведение всех трёх равно 1. Отсюда они — три корня уравнения x³ + x² − 2x − 1 = 0. Вы уже видели это уравнение на схеме Лилля в прошлом уроке под названием «семиугольник». Складка Белох находит его наибольший корень, c ≈ 1,247, а половина этого числа и есть косинус, которого не хватало.',
      'Place the heptagon’s centre at the origin and one vertex at (1, 0). The next vertex lies at angle 2π/7, that is at height sin(2π/7) above the point (cos(2π/7), 0). So the whole construction comes down to one number, cos(2π/7).\n\nThat number is a root of a cubic equation. Let c = 2cos(2π/7). The numbers 2cos(2π/7), 2cos(4π/7) and 2cos(6π/7) add up to −1, their pairwise products add up to −2, and the product of all three is 1. So they are the three roots of x³ + x² − 2x − 1 = 0. You saw this equation on Lill’s diagram in the previous lesson under the name «the heptagon». Beloch’s fold finds its largest root, c ≈ 1.247, and half of that number is the missing cosine.',
      'explain',
      bi('Семиугольник как кубическое уравнение', 'The heptagon as a cubic equation'),
    ),
    txt(
      'vertex',
      'Как превратить косинус в вершину? Пусть C — центр, A — вершина на расстоянии ρ правее центра, а вертикальная складка m стоит на расстоянии ρ·cos(2π/7) правее C. Сложите лист через C так, чтобы A лёг на m: это операция О5. Складка через C сохраняет расстояние до C, поэтому образ A лежит на окружности радиуса ρ и одновременно на m, то есть в точке под углом 2π/7 к лучу CA. Это и есть соседняя вершина. Перпендикуляр из A к складке отмечает её пересечением складок.\n\nТак строится семиугольник складыванием: О6 даёт корень, О3 делит его пополам, О5 поворачивает вершину. Построение правильного семиугольника складыванием показал итальянский математик Бенедетто Шимеми на встрече 1989 года, и задачи урока идут тем же путём через кубическое уравнение.',
      'How do you turn the cosine into a vertex? Let C be the centre, A a vertex ρ to the right of the centre, and let the vertical fold m stand ρ·cos(2π/7) to the right of C. Fold the sheet through C so that A lands on m: this is operation O5. A fold through C keeps the distance to C, so the image of A lies on the circle of radius ρ and on m at the same time, that is at the point at angle 2π/7 to the ray CA. That is the next vertex. The perpendicular from A to the fold marks it as a crossing of folds.\n\nThis is how the heptagon is folded: O6 gives the root, O3 halves it, O5 turns the vertex. The Italian mathematician Benedetto Scimemi published the first folding construction of the regular heptagon in 1989, and the tasks of the lesson follow the same route through the cubic equation.',
      'explain',
      bi('От косинуса к вершине', 'From the cosine to the vertex'),
    ),
    more(
      'vieta',
      'Почему суммы получаются такими? Обозначим ζ = cos(2π/7) + i·sin(2π/7). Сумма ζ + ζ² + … + ζ⁶ равна −1, потому что вместе с единицей это все корни уравнения z⁷ = 1, а их сумма равна нулю. Число 2cos(2πk/7) равно ζ^k + ζ^(−k), поэтому сумма трёх наших чисел равна ζ + ζ² + … + ζ⁶ = −1. Сумма попарных произведений и полное произведение считаются так же, через степени ζ, и дают −2 и 1. По теореме Виета эти три числа — корни уравнения x³ + x² − 2x − 1 = 0.',
      'Why do the sums come out this way? Let ζ = cos(2π/7) + i·sin(2π/7). The sum ζ + ζ² + … + ζ⁶ equals −1, because together with 1 these are all the roots of z⁷ = 1, and their sum is zero. The number 2cos(2πk/7) equals ζ^k + ζ^(−k), so the sum of our three numbers is ζ + ζ² + … + ζ⁶ = −1. The sum of pairwise products and the full product are computed the same way, through powers of ζ, and give −2 and 1. By Vieta’s formulas these three numbers are the roots of x³ + x² − 2x − 1 = 0.',
      bi('Откуда коэффициенты уравнения', 'Where the coefficients come from'),
    ),
    howto(
      'howto-tasks',
      'Три задачи проходят путь по частям. В первой складка Белох находит корень на схеме Лилля. Во второй отметка косинуса уже стоит, и нужно повернуть вершину. В третьей дан сам корень, и вы проходите остаток пути целиком: вертикаль через центр, середину, поворот и отметку вершины.',
      'The three tasks walk the path in parts. In the first, Beloch’s fold finds the root on Lill’s diagram. In the second, the cosine mark is already there, and you have to turn the vertex. In the third, the root itself is given, and you walk the rest of the path in full: the vertical through the centre, the midline, the turn and the vertex mark.',
    ),
    construct('tasks', HEPTAGON_TASKS),
    quiz('quiz', HEPTAGON_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'Теперь вы знаете все семь операций и пользовались каждой: делили стороны, строили квадратные корни, делили угол на три, удваивали куб, решали кубические уравнения и построили семиугольник. Практический урок соберёт эти приёмы в серию задач, а итоговый урок проверит, как они уложились.',
      'Now you know all seven operations and have used each: you divided sides, constructed square roots, trisected an angle, doubled the cube, solved cubic equations and constructed the heptagon. The practice lesson gathers these moves into a series of tasks, and the final lesson checks how they have settled.',
      'exit',
    ),
  ],
};
