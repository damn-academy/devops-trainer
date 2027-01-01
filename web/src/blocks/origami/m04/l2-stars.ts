// Module 4, lesson 2 «Звёзды». Core idea: one technique, corners folded to
// the middle and their tips turned back out into points, gives a star from any
// regular polygon: four points from a square, five from a pentagon, six from a
// hexagon. A strip is folded differently: it is knotted into a pentagon, as in
// the lucky star, or bent at an angle, as in the candy cane. Introduces strip
// folding.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, model, options, quiz, summary, text, widget } from './shared';

export const STARS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m04-lucky-knot',
    bi('Полоску бумаги завязали простым узлом и аккуратно расплющили. Какой формы получится узел, и почему?', 'A strip of paper was tied in a simple overhand knot and carefully flattened. What shape does the knot take, and why?'),
    options(
      [bi('Правильный пятиугольник: у расплющенного узла пять сторон, и все они образованы краями одной полоски одинаковой ширины.', 'A regular pentagon: a flattened knot has five sides, all formed by the edges of one strip of the same width.'), bi('Узел складывает полоску по пяти линиям, и ширина полоски везде одна, поэтому стороны выходят равными, а углы по 108°. На этом приёме держится звезда удачи.', 'The knot folds the strip along five lines, and the strip is the same width everywhere, so the sides come out equal and the angles 108°. The lucky star rests on this trick.')],
      [bi('Квадрат, как исходный лист бумаги.', 'A square, like an ordinary sheet of paper.'), bi('Квадрат получился бы, если бы полоску сложили четыре раза под прямым углом. Узел складывает её по пяти линиям, и прямых углов в нём нет.', 'A square would come from folding the strip four times at right angles. A knot folds it along five lines, and there are no right angles in it.')],
      [bi('Треугольник: узел завязывают в три движения.', 'A triangle: a knot is tied in three movements.'), bi('Число движений рук не определяет число сторон. Расплющенный простой узел всегда даёт пять сторон.', 'The number of hand movements does not set the number of sides. A flattened overhand knot always gives five sides.')],
    ),
    ['origami.strip-folding'],
  ),
  mcq(
    'origami.q.m04-star-polygon',
    bi('Четырёхлучевую звезду курса складывают из квадрата: углы складывают к центру, а кончики отгибают наружу лучами. Тот же приём применили к правильному восьмиугольнику. Сколько лучей у звезды?', 'The course’s four-point star is folded from a square: the corners are folded to the centre and the tips are turned out as points. The same technique was applied to a regular octagon. How many points does the star have?'),
    options(
      [bi('Восемь: каждый угол многоугольника становится одним лучом.', 'Eight: each corner of the polygon becomes one point.'), bi('Приём работает с каждым углом по отдельности, поэтому у звезды столько лучей, сколько углов у листа: четыре у квадрата, пять у пятиугольника, шесть у шестиугольника и восемь у восьмиугольника.', 'The technique works on each corner separately, so the star has as many points as the sheet has corners: four for a square, five for a pentagon, six for a hexagon and eight for an octagon.')],
      [bi('Четыре, как у звезды из квадрата.', 'Four, like the star from a square.'), bi('Четыре луча у звезды из квадрата потому, что у квадрата четыре угла. У восьмиугольника углов восемь.', 'The star from a square has four points because a square has four corners. An octagon has eight.')],
      [bi('Шестнадцать: каждый угол многоугольника даёт по два луча, справа и слева.', 'Sixteen: each corner of the polygon gives two points, one on each side.'), bi('Каждый угол даёт один кончик, который отгибают наружу. Два луча с одного угла этот приём не даёт.', 'Each corner gives one tip, which is turned outwards. This technique does not give two points per corner.')],
    ),
    ['origami.pentagon-from-square', 'origami.hexagon-from-square'],
  ),
];

export const stars: Lesson = {
  id: 'origami.stars',
  block: 'origami',
  title: bi('Звёзды из многоугольников и из полоски', 'Stars from polygons and from a strip'),
  summary: bi(
    'Звезда — многоугольник, у которого углы превратились в лучи. Урок показывает приём, который даёт звезду из любого правильного многоугольника: углы складывают к центру, а их кончики отгибают обратно наружу. Из квадрата выходит четырёхлучевая звезда, из пятиугольника — пятиконечная, из шестиугольника — шестилучевая. Потом урок переходит к полоске: завязанная узлом, она даёт пятиугольник звезды удачи, а перегнутая под углом — леденец-трость.',
    'A star is a polygon whose corners have turned into points. The lesson shows a technique that gives a star from any regular polygon: the corners are folded to the centre, and their tips are turned back out. A square gives a four-point star, a pentagon a five-point one, a hexagon a six-point one. Then the lesson turns to the strip: tied in a knot it gives the pentagon of the lucky star, and bent at an angle it gives a candy cane.',
  ),
  introduces: ['origami.strip-folding'],
  uses: ['origami.pentagon-from-square', 'origami.hexagon-from-square', 'origami.valley', 'origami.precrease', 'origami.landmark', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources: src([M.pentagon], [M.ruPentagon]),
  sections: [
    text(
      'idea',
      'В прошлом уроке вы научились получать из квадрата пятиугольник и шестиугольник. Теперь из них получатся звёзды, и для этого хватит одного приёма. Каждый угол многоугольника складывают к центру, а потом отгибают его кончик обратно наружу, за край листа. Кончик становится лучом, и у звезды выходит столько лучей, сколько углов было у листа. Начнём с квадрата, потому что на нём приём виден лучше всего.',
      'In the last lesson you learned to get a pentagon and a hexagon from a square. Now they become stars, and one technique is enough for that. Each corner of the polygon is folded to the centre, and then its tip is turned back out beyond the edge of the sheet. The tip becomes a point, and the star gets as many points as the sheet had corners. We start with the square, because the technique shows most clearly on it.',
      'hook',
    ),
    text(
      'four',
      'Четырёхлучевую звезду курса складывают из квадрата за пять шагов. Сначала обе диагонали намечают и разворачивают, чтобы найти центр. Потом все четыре угла складывают к центру, и получается квадрат поменьше, поставленный на угол, а на нём сходятся четыре цветных треугольника. Вершину каждого треугольника складывают к середине его наружной складки и разворачивают, чтобы отметить поперечную линию. На последнем шаге вершину отгибают наружу так, чтобы эта линия легла на наружную складку, и кончик выходит за край квадрата лучом.',
      'The course’s four-point star is folded from a square in five steps. First both diagonals are creased and unfolded to find the centre. Then all four corners are folded to the centre, giving a smaller square standing on a corner, with four coloured triangles meeting on it. The tip of each triangle is folded to the middle of its outer crease and unfolded to mark a cross line. In the last step the tip is turned outwards so that this line lies on the outer crease, and the tip goes beyond the edge of the square as a point.',
    ),
    ...widget(
      'play-four',
      'fold.player',
      model('star-four'),
      bi('Схема четырёхлучевой звезды показывает все пять шагов на одном листе, а кнопка «Смотреть сборку» открывает трёхмерную сборку с того шага, который вам непонятен.', 'The diagram of the four-point star shows all five steps on one sheet, and the button «Смотреть сборку» opens the 3D fold at the step you do not understand.'),
      bi('В режиме схемы прокрутите лист до нужного шага и нажмите «Смотреть сборку» над ним. В сборке «Дальше» и «Назад» переходят между шагами, модель вращается мышью или пальцем, а «Просвет» делает бумагу полупрозрачной. После каждого шага модель спрашивает «Ваша модель выглядит так?»; ответ «Нет, иначе» открывает типичные ошибки этого шага.', 'In diagram mode scroll to the step you need and press «Смотреть сборку» above it. In the build «Next» and «Back» move between steps, the model rotates with the mouse or a finger, and «Просвет» makes the paper translucent. After each step the model asks «Does yours look like this?»; the answer «No, different» opens the typical mistakes of that step.'),
      bi('Самое трудное место — последний шаг: если поперечная линия не легла точно на наружную складку, луч выходит коротким. Сложите звезду из квадрата со стороной 15 см, и все четыре луча будут хорошо видны.', 'The hardest part is the last step: if the cross line does not lie exactly on the outer crease, the point comes out short. Fold the star from a 15 cm square, and all four points will be clearly visible.'),
    ),
    text(
      'five',
      'Пятиконечная звезда курса складывается тем же приёмом, только из пятиугольника, который вы научились получать в первом уроке. Сначала пятиугольник складывают пополам по каждой из пяти осей и разворачивают. Потом каждый угол складывают внутрь по линии, которая соединяет середины двух соседних сторон, и получается пятиугольник поменьше, перевёрнутый относительно прежнего; между белыми треугольниками в середине проступает цветная пятиконечная звезда. Последние два шага повторяют звезду из квадрата: вершину каждого треугольника отмечают поперечной линией и отгибают наружу, и у звезды появляются пять внешних лучей.\n\nШестилучевая звезда на макушку ёлки складывается из шестиугольника за первые три шага того же приёма: когда все шесть углов сложены внутрь, в середине между цветными треугольниками проступает белая шестилучевая звезда, и кончики наружу уже не отгибают. Вы сложите её в практике модуля.',
      'The course’s five-point star is folded with the same technique, but from the pentagon you learned to get in the first lesson. First the pentagon is folded in half along each of its five axes and unfolded. Then each corner is folded inwards along the line joining the midpoints of the two neighbouring sides, giving a smaller pentagon turned upside down relative to the first; between the white triangles in the middle a coloured five-point star shows through. The last two steps repeat the star from a square: the tip of each triangle is marked with a cross line and turned outwards, and the star gets five outer points.\n\nThe six-point star for the top of the tree is folded from a hexagon in the first three steps of the same technique: once all six corners are folded in, a white six-point star shows in the middle between the coloured triangles, and the tips are not turned out. You will fold it in the module practice.',
    ),
    ...widget(
      'play-five',
      'fold.player',
      model('star-five'),
      bi('Сравните схему пятиконечной звезды со схемой четырёхлучевой: шаги те же, меняется только число углов.', 'Compare the diagram of the five-point star with that of the four-point star: the steps are the same, only the number of corners changes.'),
      bi('Прокрутите схему до шага, который непонятен, и нажмите «Смотреть сборку». В сборке «Дальше» и «Назад» переходят между шагами, а самопроверка после шага спрашивает, похожа ли ваша модель на образец.', 'Scroll the diagram to the step that is unclear and press «Смотреть сборку». In the build «Next» and «Back» move between steps, and the self-check after a step asks whether your model looks like the reference.'),
      bi('Если лучи вышли разной длины, вспомните первый урок: скорее всего, пятиугольник был неточным, и одна его сторона короче остальных.', 'If the points came out of different lengths, remember the first lesson: most likely the pentagon was inexact, with one side shorter than the others.'),
    ),
    text(
      'strip',
      'Звезду можно сложить и совсем иначе, из полоски. [[origami.strip-folding|Складывание полоски]] работает с длинным узким листом, у которого длина во много раз больше ширины. Полоску не делят на клапаны, как квадрат: её завязывают, оборачивают вокруг уже сложенной части или перегибают под углом.\n\nЗвезда удачи обычно начинается с простого узла. Если завязать полоску простым узлом и аккуратно расплющить, узел превращается в правильный пятиугольник: ширина полоски везде одинакова, поэтому все пять сторон выходят равными. Короткий конец прячут внутрь, а длинным оборачивают пятиугольник, складывая полоску каждый раз по его стороне, пока она не кончится, и заправляют остаток под последний слой. В конце пятиугольник надувают, вдавливая середину каждой стороны ногтем.\n\nВ схеме курса узел заменён двумя косыми сгибами в начале полоски: короткий конец загибают треугольником, а длинную часть отгибают назад под тем же наклоном в другую сторону. Эти два сгиба заменяют узел и задают наклон, под которым полоска дальше ложится по сторонам пятиугольника; по шагам их показать легче, чем узел, а дальше полоска так же обходит пятиугольник, около пятнадцати раз. Нарежьте из обычного листа полоски шириной около сантиметра и сложите первую звезду по схеме ниже; когда руки привыкнут, попробуйте начать её с узла.',
      'A star can also be folded quite differently, from a strip. [[origami.strip-folding|Strip folding]] works with a long narrow sheet whose length is many times its width. A strip is not divided into flaps like a square: it is knotted, wrapped round the part already folded or bent at an angle.\n\nThe lucky star usually starts with a simple knot. Tie a strip in an overhand knot and flatten it carefully, and the knot becomes a regular pentagon: the strip is the same width everywhere, so all five sides come out equal. The short end is hidden inside, and the long one is wrapped round the pentagon, folding the strip along one of its sides each time until it runs out, and the rest is tucked under the last layer. Finally the pentagon is puffed up by pressing in the middle of each side with a fingernail.\n\nIn the course diagram the knot is replaced by two slanted folds at the start of the strip: the short end is folded up as a triangle, and the long part is folded behind at the same slant the other way. These two folds stand in for the knot and set the slant at which the strip then lies along the sides of the pentagon; they are easier to show step by step than a knot, and after them the strip goes round the pentagon in the same way, about fifteen times. Cut strips about a centimetre wide from an ordinary sheet and fold your first star by the diagram below; once your hands are used to it, try starting it with the knot.',
    ),
    ...widget(
      'play-lucky',
      'fold.player',
      model('star-lucky', { mode: 'build' }),
      bi('Звезда удачи открывается в режиме сборки: на первых двух шагах видно, как косые сгибы делают из конца полоски угол пятиугольника.', 'The lucky star opens in build mode: the first two steps show how the slanted folds turn the end of the strip into a corner of the pentagon.'),
      bi('«Дальше» показывает следующий шаг, а подсвеченная линия показывает, где сгибать. Модель вращается мышью или пальцем. На последнем шаге пятиугольник надувается: так выглядит звезда, когда середину каждой стороны вдавили ногтем.', '«Next» shows the next step; the highlighted line is the fold line. The model rotates with the mouse or a finger. At the last step the pentagon puffs up: this is how the star looks once the middle of each side has been pressed in with a fingernail.'),
      bi('Если пятиугольник выходит кривым, полоску перекрутили или натянули: отгибайте её каждый раз точно по краю уже сложенной фигуры. Готовые звёзды складывают в стеклянную банку или нанизывают на нитку для гирлянды.', 'If the pentagon comes out crooked, the strip was twisted or pulled too tight: fold it each time exactly along the edge of the shape already folded. Finished stars go into a glass jar or onto a thread for a garland.'),
    ),
    text(
      'cane',
      'Полоску не обязательно вырезать ножницами: её можно сложить из квадрата. Так начинается леденец-трость из каталога курса. Квадрат складывают пополам и разворачивают, края кладут к средней линии, а получившуюся полосу ещё дважды складывают вдоль, и она становится тонкой палочкой. Потом верхний конец палочки перегибают под углом в 45°, а затем ещё раз, и палочка загибается крючком трости. Каждый перегиб под 45° поворачивает полоску на прямой угол, поэтому два перегиба разворачивают её конец вниз.',
      'A strip does not have to be cut with scissors: it can be folded from a square. This is how the candy cane of the course catalogue begins. The square is folded in half and unfolded, the edges are laid on the centre crease, and the resulting strip is folded lengthwise twice more, becoming a thin stick. Then the top end of the stick is bent at 45°, and then once more, and the stick curls into the hook of the cane. Each 45° bend turns the strip through a right angle, so two bends turn its end downwards.',
    ),
    ...widget(
      'play-cane',
      'fold.player',
      model('candy', { mode: 'build' }),
      bi('Трость открывается в режиме сборки: в трёхмерной модели лучше видно, как перегиб под 45° поворачивает полоску.', 'The cane opens in build mode: the 3D model shows better how a 45° bend turns the strip.'),
      bi('«Дальше» показывает следующий шаг, подсвеченная линия — линия перегиба. Модель вращается мышью или пальцем. «Посмотреть сзади» поворачивает модель, чтобы проверить, что все слои полоски сложены вместе.', '«Next» shows the next step; the highlighted line is the bend line. The model rotates with the mouse or a finger. «Посмотреть сзади» turns the model round so you can check that all the layers of the strip are folded together.'),
      bi('Чем плотнее прогладить полосу перед перегибами, тем ровнее выйдет трость. Сложите её из красной бумаги, а на ёлку повесьте за крючок.', 'The firmer you crease the strip before the bends, the neater the cane. Fold it from red paper and hang it on the tree by its hook.'),
    ),
    quiz('check', 'origami.q.m04-lucky-knot', 'origami.q.m04-star-polygon'),
    summary(
      'Звезда из правильного многоугольника складывается одним приёмом: углы к центру, кончики наружу, и у звезды столько лучей, сколько углов у листа. Полоску не делят на клапаны: завязанная узлом, она даёт пятиугольник звезды удачи, а перегнутая под 45°, поворачивается на прямой угол, как трость. В следующем уроке квадрат станет ёлочными игрушками, подарком и гирляндой.',
      'A star from a regular polygon is folded with one technique: corners to the centre, tips out, and the star has as many points as the sheet has corners. A strip is not divided into flaps: tied in a knot it gives the pentagon of the lucky star, and bent at 45° it turns through a right angle, like the cane. In the next lesson the square becomes tree decorations, a gift and a garland.',
    ),
  ],
};
