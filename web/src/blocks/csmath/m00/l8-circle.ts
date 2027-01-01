// Lesson 0.8 «Углы, синус и косинус» (csmath.unit-circle): rotating a
// picture on screen, the unit circle, radians as arc length, sine and cosine
// as the coordinates of a point on the circle and their waves.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { math, mcq, model, only, options, quiz, task, text } from '../shared';
import { check } from './kit';

export const UNIT_CIRCLE: Lesson = {
  id: 'csmath.unit-circle',
  block: 'csmath',
  title: bi('Углы, синус и косинус', 'Angles, sine and cosine'),
  summary: bi(
    'Точка на окружности радиуса 1, повёрнутая на угол, имеет координаты (cos θ; sin θ), а сам угол удобно измерять длиной дуги, то есть в радианах. На этом держатся повороты картинок на экране и многие формулы следующих модулей.',
    'A point on the circle of radius 1 turned by an angle has the coordinates (cos θ; sin θ), and the angle itself is conveniently measured by the arc length, in radians. Rotations of pictures on screen rest on this, and so do many formulas of later modules.',
  ),
  introduces: ['csmath.angle-radian', 'csmath.sine-cosine'],
  uses: ['csmath.function', 'csmath.graph-of-function', 'csmath.root', 'csmath.python-calc'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.pythonMath, S.mcs),
  sections: [
    text(
      'hook',
      'Редактор картинок поворачивает фотографию на 30°. Каждый пиксель при этом перемещается на новое место, и компьютер должен вычислить его новые координаты. Угол поворота превращается в числа через окружность радиуса 1 с центром в начале координат: точка, повёрнутая от (1; 0) на угол θ против часовой стрелки, имеет координаты, которые и нужны для поворота.\n\nВ модели ниже показаны такая окружность и точка на ней. Подвигайте ручку «Угол в градусах» и следите за бирюзовым горизонтальным и тёмно-серым вертикальным отрезками. Потом переключите подпись угла в радианы и включите переключатель «Развернуть в волну».',
      'A picture editor rotates a photo by 30°. Every pixel moves to a new place, and the computer must compute its new coordinates. The angle of rotation turns into numbers through the circle of radius 1 centred at the origin: the point turned from (1; 0) by an angle θ counterclockwise has exactly the coordinates a rotation needs.\n\nIn the model below there is such a circle with a point on it. Move the knob Angle in degrees and watch the teal horizontal and the dark grey vertical segments. Then switch the angle label to radians and turn on Unroll into a wave.',
      'hook',
    ),
    model(
      'circle',
      'csmath.m00.unit-circle',
      bi(
        'Ручка «Угол в градусах» поворачивает точку шагами по 15°, ручка «В чём подписан угол» переключает градусы и радианы, а переключатель «Развернуть в волну» рисует справа координаты точки над каждым углом. Под моделью две задачи; когда угол впервые дойдёт до 120°, модель спросит о знаке косинуса.',
        'The knob Angle in degrees turns the point in steps of 15°, the knob How the angle is labelled switches between degrees and radians, and Unroll into a wave draws the coordinates of the point above each angle on the right. Under the model there are two tasks; when the angle first reaches 120°, the model asks about the sign of the cosine.',
      ),
    ),
    text(
      'radian',
      'Угол можно измерять не градусами, а длиной дуги, которую точка прошла по окружности радиуса 1. Угол, у которого дуга равна радиусу, называется [[csmath.angle-radian|радианом]]; на модели его показывает красная дуга, и это около 57,3°. Длина всей окружности радиуса 1 равна 2π, поэтому полный оборот равен 2π радиан, половина оборота равна π, а прямой угол равен π/2. Чтобы перевести градусы в радианы, умножают на π/180: 30° = π/6 ≈ 0,524. Радианы удобнее, потому что в них угол и длина пути — одно и то же число, и формулы анализа в модуле 17 записываются без лишних множителей.\n\nКоординаты точки на окружности и есть [[csmath.sine-cosine|косинус и синус]] угла: горизонтальная координата равна cos θ, а вертикальная равна sin θ. Так их определяют для любого угла, даже больше 90° или отрицательного, где школьный прямоугольный треугольник уже не построишь. Из теоремы Пифагора для радиуса 1 сразу следует $\\cos^2\\theta + \\sin^2\\theta = 1$.',
      'An angle can be measured not in degrees but by the length of the arc the point travelled along the circle of radius 1. The angle whose arc equals the radius is called a [[csmath.angle-radian|radian]]; on the model the red arc shows it, and it is about 57.3°. The whole circle of radius 1 has length 2π, so a full turn is 2π radians, a half turn π, and a right angle π/2. To convert degrees into radians, multiply by π/180: 30° = π/6 ≈ 0.524. Radians are more convenient because in them the angle and the length of the path are one and the same number, and the formulas of calculus in module 17 are written without extra factors.\n\nThe coordinates of the point on the circle are the [[csmath.sine-cosine|cosine and sine]] of the angle: the horizontal coordinate is cos θ, the vertical one sin θ. They are defined this way for any angle, even above 90° or negative, where the school right triangle can no longer be drawn. Pythagoras’ theorem for radius 1 gives at once $\\cos^2\\theta + \\sin^2\\theta = 1$.',
    ),
    task({
      id: 'deg-to-rad',
      title: bi('Градусы в радианы', 'Degrees into radians'),
      prompt: bi('Переведите 135° в радианы. Ответ запишите через pi, например 3*pi/4.', 'Convert 135° into radians. Write the answer with pi, for example 3*pi/4.'),
      spec: {
        type: 'number',
        value: '3*pi/4',
        tol: { abs: 1e-6 },
        mistakes: [{ id: 'inverse', answer: '135*180/pi', why: bi('Градусы переводят в радианы умножением на π/180, а не на 180/π.', 'Degrees are converted into radians by multiplying by π/180, not by 180/π.') }],
      },
    }),
    text(
      'worked',
      'Разберём пример: найдём координаты точки, повёрнутой на 150°. 150° = 180° − 30°, поэтому точка симметрична точке на 30° относительно вертикальной оси. У точки на 30° координаты (√3/2; 1/2) ≈ (0,866; 0,5). При отражении горизонтальная координата меняет знак, а вертикальная остаётся: точка на 150° стоит в (−√3/2; 1/2). Значит, cos 150° = −√3/2 ≈ −0,866, а sin 150° = 1/2.',
      'Here is a worked example: find the coordinates of the point turned by 150°. 150° = 180° − 30°, so the point mirrors the point at 30° in the vertical axis. The point at 30° has the coordinates (√3/2; 1/2) ≈ (0.866; 0.5). Under the mirroring the horizontal coordinate changes sign and the vertical one stays: the point at 150° stands at (−√3/2; 1/2). So cos 150° = −√3/2 ≈ −0.866 and sin 150° = 1/2.',
    ),
    check('why-mirror', [
      mcq(
        'csmath.unit-circle.why-mirror',
        bi('Почему в разобранном примере у точки на 150° вертикальная координата та же, что у точки на 30°?', 'Why in the worked example does the point at 150° have the same vertical coordinate as the point at 30°?'),
        options(
          [bi('Отражение меняет только x', 'Mirroring changes only x'), bi('Отражение относительно вертикальной оси меняет только горизонтальную координату.', 'Mirroring in the vertical axis changes only the horizontal coordinate.')],
          [bi('У всех точек окружности одна и та же высота', 'All points of the circle have the same height'), bi('Высота меняется: при 90° она равна 1, а при 270° равна −1.', 'The height changes: at 90° it is 1, at 270° it is −1.')],
          [bi('Потому что 150 делится на 30', 'Because 150 is divisible by 30'), bi('Делимость здесь ни при чём: у точки на 120° высота другая, хотя 120 тоже делится на 30.', 'Divisibility has nothing to do with it: the point at 120° has another height, although 120 is divisible by 30 too.')],
        ),
        { concepts: ['csmath.sine-cosine'] },
      ),
    ]),
    task({
      id: 'point',
      title: bi('Точка на окружности', 'A point on the circle'),
      prompt: bi('Найдите координаты точки окружности радиуса 1, повёрнутой от (1; 0) на 240° против часовой стрелки. Ответ запишите парой (x, y), можно через sqrt.', 'Find the coordinates of the point of the circle of radius 1 turned from (1; 0) by 240° counterclockwise. Write the answer as a pair (x, y); you may use sqrt.'),
      spec: {
        type: 'tuple',
        value: ['-1/2', '-sqrt(3)/2'],
        tol: { abs: 1e-3 },
        mistakes: [
          { id: 'swap', answer: '(-sqrt(3)/2, -1/2)', why: bi('Вы переставили координаты: при 240° точка ближе к вертикальной оси, поэтому горизонтальная координата меньше по модулю, −1/2.', 'The coordinates are swapped: at 240° the point is nearer the vertical axis, so the horizontal coordinate is smaller in size, −1/2.') },
          { id: 'sign', answer: '(-1/2, sqrt(3)/2)', why: bi('Точка на 240° лежит ниже горизонтальной оси, поэтому синус отрицателен.', 'The point at 240° lies below the horizontal axis, so the sine is negative.') },
        ],
      },
    }),
    task({
      id: 'pythagoras',
      title: bi('Основное тождество', 'The basic identity'),
      prompt: bi('Известно, что $\\sin\\theta = 0{,}6$ и угол θ лежит между 90° и 180°. Найдите $\\cos\\theta$.', 'It is known that $\\sin\\theta = 0.6$ and the angle θ lies between 90° and 180°. Find $\\cos\\theta$.'),
      spec: { type: 'number', value: '-0.8', mistakes: [{ id: 'sign', answer: '0.8', why: bi('Между 90° и 180° точка левее вертикальной оси, поэтому косинус отрицателен.', 'Between 90° and 180° the point is left of the vertical axis, so the cosine is negative.') }, { id: 'minus', answer: '0.4', why: bi('cos²θ = 1 − sin²θ = 1 − 0,36 = 0,64, а не 1 − 0,6.', 'cos²θ = 1 − sin²θ = 1 − 0.36 = 0.64, not 1 − 0.6.') }] },
    }),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'Поворот на угол θ переводит точку (x; y) в (x cos θ − y sin θ; x sin θ + y cos θ). Эту формулу модуль 14 запишет как умножение на матрицу поворота; в Python для неё нужны `math.cos` и `math.sin`, которые принимают угол в радианах.',
        'A rotation by the angle θ sends the point (x; y) to (x cos θ − y sin θ; x sin θ + y cos θ). Module 14 writes this formula as multiplication by a rotation matrix; in Python it needs `math.cos` and `math.sin`, which take the angle in radians.',
      ),
    ),
    quiz('exit', [
      math(
        'csmath.unit-circle.exit-sin',
        bi('Вычислите $\\sin(\\pi/2) + \\cos(\\pi)$.', 'Compute $\\sin(\\pi/2) + \\cos(\\pi)$.'),
        { type: 'number', value: '0', mistakes: [{ id: 'two', answer: '2', why: bi('cos π = −1: точка на половине оборота стоит в (−1; 0).', 'cos π = −1: the point at half a turn stands at (−1; 0).') }] },
        { concepts: ['csmath.sine-cosine', 'csmath.angle-radian'] },
      ),
      mcq(
        'csmath.unit-circle.exit-python',
        bi('Программа вызывает `math.sin(30)` и ждёт 0,5. Что пошло не так?', 'A program calls `math.sin(30)` and expects 0.5. What went wrong?'),
        options(
          [bi('`math.sin` ждёт радианы', '`math.sin` expects radians'), bi('`math.sin` принимает радианы, а 30 радиан — это не 30°; нужно `math.sin(math.radians(30))`.', '`math.sin` takes radians, and 30 radians is not 30°; it should be `math.sin(math.radians(30))`.')],
          [bi('Ничего, sin 30 = 0,5', 'Nothing, sin 30 = 0.5'), bi('Синус 30 градусов равен 0,5, а синус 30 радиан примерно −0,988.', 'The sine of 30 degrees is 0.5, while the sine of 30 radians is about −0.988.')],
          [bi('`math.sin` работает только для углов меньше 1', '`math.sin` works only for angles below 1'), bi('Функция принимает любой угол, но в радианах.', 'The function takes any angle, but in radians.')],
        ),
        { concepts: ['csmath.angle-radian'] },
      ),
    ]),
  ],
};
