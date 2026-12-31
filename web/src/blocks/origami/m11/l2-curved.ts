// Module 11, lesson 2 «Кривая складка»: why a sheet with a curved crease has
// to bend, what surfaces paper can take without stretching (developable
// surfaces) and the straight rulings they are made of. Three living models:
// our own `origami.m11.rulings` (an exact curved-crease fold of a strip, the
// rulings on both sides, the two sides bending in opposite senses), fold.sim
// with a curve the learner draws, and fold.sim on the catalogue model
// origami.model.curved-arc.

import type { Lesson, QuizItem } from '../../../core/types';
import { M11, src } from './sources';
import { bi, howto, mcq, multi, note, opt, options, text, widget } from './shared';

export const CURVED_QUIZ: QuizItem[] = [
  multi(
    'origami.q.m11-curved-developable',
    bi(
      'Какие поверхности можно получить из листа бумаги, изгибая его без складок, растяжения и разрывов? Отметьте все.',
      'Which surfaces can be made from a sheet of paper by bending it without creases, stretching or tearing? Mark all of them.',
    ),
    [
      opt('cyl', true, bi('Боковая поверхность цилиндра', 'The side of a cylinder'), bi('Лист сворачивается в трубку без растяжения, и трубку можно развернуть обратно в лист.', 'A sheet rolls into a tube without stretching, and the tube unrolls back into a sheet.')),
      opt('cone', true, bi('Боковая поверхность конуса без вершины', 'The side of a cone without its apex'), bi('Конус склеивают из сектора круга: это тоже развёртывающаяся поверхность.', 'A cone is glued from a sector of a circle: it is also a developable surface.')),
      opt('sphere', false, bi('Кусок сферы', 'A piece of a sphere'), bi('Попробуйте обернуть мяч листом: бумага пойдёт морщинами, потому что сферу нельзя развернуть на плоскость без растяжения.', 'Try wrapping a ball in a sheet: the paper wrinkles, because a sphere cannot be unrolled onto a plane without stretching.')),
      opt('saddle', false, bi('Седло гиперболического параболоида', 'The saddle of a hyperbolic paraboloid'), bi('На седле лежат прямые, но развернуть его на плоскость без растяжения нельзя. Поэтому гипару и нужны мелкие лишние складки.', 'Straight lines lie on the saddle, but it cannot be unrolled onto a plane without stretching. That is why the hypar needs small extra creases.')),
    ],
    ['origami.developable-surface'],
    bi(
      'Развёртывающаяся поверхность — та, которую можно раскатать по столу, ничего не растягивая: цилиндр, конус, плоскость. Сфера и седло такими не являются, поэтому гладкий лист без складок их не повторит.',
      'A developable surface is one that can be rolled out on a table without stretching anything: a cylinder, a cone, a plane. A sphere and a saddle are not, so a smooth sheet without creases cannot reproduce them.',
    ),
  ),
  mcq(
    'origami.q.m11-curved-why',
    bi('Почему лист нельзя сложить по кривой складке так, чтобы обе его половины остались плоскими?', 'Why can a sheet not be folded along a curved crease so that both halves stay flat?'),
    options(
      bi('Две плоскости пересекаются по прямой, а складка кривая, поэтому хотя бы одна половина обязана изогнуться.', 'Two planes meet along a straight line, and the crease is curved, so at least one half has to bend.'),
      [
        bi('Бумага слишком толстая, тонкая калька сложилась бы плоско.', 'The paper is too thick; thin tracing paper would fold flat.'),
        bi('Толщина здесь ни при чём: рассуждение о плоскостях верно и для бумаги без толщины.', 'Thickness has nothing to do with it: the argument about planes holds for paper without thickness too.'),
      ],
      [
        bi('Кривая складка сминает бумагу и растягивает её.', 'A curved crease crumples the paper and stretches it.'),
        bi('Бумага по сторонам кривой складки изгибается, но не растягивается: каждая половина остаётся развёртывающейся поверхностью.', 'The paper on the sides of a curved crease bends but does not stretch: each half stays a developable surface.'),
      ],
    ),
    ['origami.curved-crease'],
    bi(
      'Если обе половины плоские, место их встречи — прямая. Кривая складка не может лежать на прямой, значит, бумага вокруг неё изгибается, и лист выходит в объём сам.',
      'If both halves are flat, the place where they meet is a straight line. A curved crease cannot lie on a straight line, so the paper around it bends, and the sheet rises into 3D by itself.',
    ),
  ),
  mcq(
    'origami.q.m11-curved-ruling',
    bi(
      'Вы сложили полоску по дуге и провели по ней пальцем в разных направлениях. Где бумага остаётся прямой?',
      'You have folded a strip along an arc and run a finger over it in different directions. Where does the paper stay straight?',
    ),
    options(
      bi('Вдоль линейчатых линий: прямых отрезков, которые идут от складки к краю полоски.', 'Along the rulings: straight segments that run from the crease to the edge of the strip.'),
      [
        bi('Вдоль самой складки.', 'Along the crease itself.'),
        bi('Складка кривая и в объёме остаётся кривой; прямых участков на ней нет.', 'The crease is curved and stays curved in 3D; it has no straight stretches.'),
      ],
      [
        bi('Нигде: изогнутая бумага кривая во всех направлениях.', 'Nowhere: bent paper is curved in every direction.'),
        bi('Так ведёт себя сфера, а не бумага. Изогнутый лист в каждой точке прямой хотя бы в одном направлении.', 'That is how a sphere behaves, not paper. A bent sheet is straight in at least one direction at every point.'),
      ],
    ),
    ['origami.ruling'],
    bi(
      'Изогнутая бумага состоит из прямых отрезков, линейчатых линий, которые идут от края до края или от края до складки. Вдоль них лист не гнётся, а гнётся только поперёк.',
      'Bent paper is made of straight segments, the rulings, which run from edge to edge or from an edge to a crease. The sheet does not bend along them, only across them.',
    ),
  ),
  mcq(
    'origami.q.m11-curved-press',
    bi(
      'Ученица наметила дугу на полоске и, складывая, прижимает всю полоску к столу ладонью. Складка мнётся, а на бумаге появляются заломы. Что ей сделать?',
      'A learner has scored an arc on a strip and, while folding, presses the whole strip flat on the table with her palm. The crease crumples, and kinks appear in the paper. What should she do?',
    ),
    options(
      bi('Складывать на весу, слегка сжимая складку пальцами по всей длине и давая бумаге по сторонам выгнуться.', 'Fold in the air, pinching the crease lightly along its whole length and letting the paper on both sides curve.'),
      [
        bi('Нажимать сильнее, чтобы складка легла плоско.', 'Press harder so that the crease lies flat.'),
        bi('Плоско кривая складка не ляжет никогда: чем сильнее давить, тем больше заломов.', 'A curved crease never lies flat: the harder you press, the more kinks you get.'),
      ],
      [
        bi('Взять бумагу толще, чтобы она не мялась.', 'Take thicker paper so that it does not crumple.'),
        bi('Плотная бумага держит изгиб лучше, но прижимание к столу ломает и её; дело в способе, а не в бумаге.', 'Thick paper holds a bend better, but pressing it on the table breaks it too; the problem is the method, not the paper.'),
      ],
    ),
    ['origami.curved-crease', 'origami.developable-surface'],
    bi(
      'Кривой складке нужно место, чтобы бумага вокруг неё изогнулась. Её складывают в воздухе, постепенно, сжимая складку по всей длине, и форма появляется сама.',
      'A curved crease needs room for the paper around it to bend. It is folded in the air, gradually, pinching the crease along its whole length, and the shape appears by itself.',
    ),
  ),
];

export const curved: Lesson = {
  id: 'origami.curved',
  block: 'origami',
  title: bi('Кривая складка', 'The curved crease'),
  summary: bi(
    'Лист, сложенный по кривой, не может остаться плоским: бумага по обе стороны складки изгибается и состоит из прямых линейчатых линий. Вы сложите полоску по дуге, увидите на живой модели, где лист прямой и где изогнут, и нарисуете свою кривую, чтобы решатель показал, во что она превратит квадрат.',
    'A sheet folded along a curve cannot stay flat: the paper on both sides of the crease bends and is made of straight rulings. You will fold a strip along an arc, see on a living model where the sheet is straight and where it bends, and draw your own curve so that the solver shows what it turns a square into.',
  ),
  introduces: ['origami.curved-crease', 'origami.developable-surface', 'origami.ruling'],
  uses: ['origami.hypar', 'origami.valley', 'origami.mountain', 'origami.crease', 'origami.sheet'],
  tier: 'core',
  minutes: 30,
  sources: src(
    [M11.reviewPdf, M11.review, M11.developable, M11.lens, M11.fuchsTabachnikov, M11.hyparGC],
    [M11.ruDevelopable, M11.reviewPdf, M11.review, M11.lens, M11.fuchsTabachnikov],
  ),
  sections: [
    text(
      'hook',
      'hook',
      'Проведите на полоске бумаги дугу по краю чашки и продавите её пустым стержнем шариковой ручки, а затем слегка сожмите полоску вдоль дуги. Полоска не ляжет плоско, как после обычной складки: она выгнется, приподнимет концы и будет держать эту форму сама. Так устроены лампы фирмы LeKlint, которые до сих пор складывают вручную из длинных пластиковых полос, и так же устроены скульптуры, о которых пойдёт речь в следующем уроке. В этом уроке вы разберётесь, почему кривая складка поднимает лист в объём, где бумага остаётся прямой, а где изгибается, и нарисуете свою кривую, чтобы посмотреть, что она сделает с квадратом.',
      'Draw an arc on a strip of paper along the rim of a cup, score it with an empty ballpoint refill, then pinch the strip gently along the arc. The strip will not lie flat as it does after an ordinary fold: it curves, lifts its ends and holds the shape by itself. Lamps by the LeKlint company, which are still folded by hand from long plastic strips, work this way, and so do the sculptures of the next lesson. In this lesson you will work out why a curved crease lifts a sheet into 3D, where the paper stays straight and where it bends, and draw your own curve to see what it does to a square.',
    ),
    text(
      'try',
      'try',
      'Повторите опыт руками, прежде чем читать дальше. Возьмите полоску 5 на 20\u00a0см из бумаги для оригами или офисной бумаги, положите на неё чашку так, чтобы край чашки прошёл дугой от одного длинного края полоски до другого, и обведите его карандашом. Продавите линию пустым стержнем, нажимая равномерно: бумага должна получить бороздку, но не порваться. Теперь возьмите полоску на весу и сожмите её вдоль бороздки двумя пальцами, понемногу, от одного конца к другому, так, чтобы бороздка стала долиной. Положите полоску на стол и посмотрите на неё сбоку. Затем попробуйте прижать её ладонью к столу: складка начнёт мяться, а бумага сломается заломами.',
      'Repeat the experiment with your hands before reading on. Take a 5 by 20\u00a0cm strip of origami or office paper, lay a cup on it so that its rim runs as an arc from one long edge of the strip to the other, and trace it with a pencil. Score the line with an empty refill, pressing evenly: the paper should get a groove but not tear. Now hold the strip in the air and pinch it along the groove with two fingers, a little at a time, from one end to the other, so that the groove becomes a valley. Put the strip on the table and look at it from the side. Then try to press it flat with your palm: the crease starts to crumple, and the paper breaks into kinks.',
    ),
    text(
      'why',
      'explain',
      'Почему лист повёл себя не так, как после обычной складки? Сложите обычную складку по прямой: обе половины листа остаются плоскими, и место их встречи — прямая линия, потому что две плоскости всегда пересекаются по прямой. А теперь представьте, что половины плоские, а складка кривая. Так быть не может: кривая не лежит на пересечении двух плоскостей. Значит, бумага по сторонам кривой складки обязана изогнуться, и лист выходит в объём не потому, что вы его так поставили, а потому, что иначе он сложиться не может. Складку, проведённую по кривой линии, называют [[origami.curved-crease|кривой складкой]]. Эрик и Мартин Демейны, Дюкс Кошиц и Томохиро Тати в обзоре 2011 года описывают её как смесь двух действий: складывания по линии и изгиба листа между складками. Обычное оригами из прямых складок — чистое складывание, и бумага в нём между складками остаётся плоской.',
      'Why did the sheet behave differently from an ordinary fold? Fold an ordinary crease along a straight line: both halves of the sheet stay flat, and the place where they meet is a straight line, because two planes always meet along a straight line. Now imagine that the halves are flat and the crease is curved. That cannot be: a curve does not lie on the intersection of two planes. So the paper on the sides of a curved crease has to bend, and the sheet rises into 3D not because you set it up that way but because it cannot fold otherwise. A crease made along a curved line is called a [[origami.curved-crease|curved crease]]. Erik and Martin Demaine, Duks Koschitz and Tomohiro Tachi, in a 2011 review, describe it as a mix of two actions: folding along a line and bending the sheet between creases. Ordinary origami of straight creases is pure folding, and in it the paper between creases stays flat.',
    ),
    text(
      'developable',
      'explain',
      'Во что может изогнуться бумага, если её нельзя растянуть? Лист не растягивается и не сжимается, поэтому из него получаются только такие поверхности, которые можно раскатать обратно по столу, ничего не растянув. Трубка, то есть боковая поверхность цилиндра, подходит: её разворачивают в прямоугольник. Конус тоже подходит, его склеивают из сектора круга. А мяч обернуть листом без морщин нельзя, и седло гипара из прошлого урока гладким листом тоже не повторить: в обоих случаях бумаге пришлось бы растянуться. Поверхность, которую можно развернуть на плоскость без растяжения и сжатия, называют [[origami.developable-surface|развёртывающейся поверхностью]]. Каждая половина листа по сторонам кривой складки — развёртывающаяся поверхность. Теперь понятно и то, почему гипару нужны мелкие лишние складки, о которых шла речь в прошлом уроке: настоящее седло неразвёртывающееся, и гладкий лист может только приблизиться к нему.',
      'What can paper bend into if it cannot be stretched? A sheet neither stretches nor shrinks, so it can only make surfaces that can be rolled back out on a table without stretching anything. A tube, the side of a cylinder, qualifies: it unrolls into a rectangle. A cone qualifies too: it is glued from a sector of a circle. But a ball cannot be wrapped in a sheet without wrinkles, and the saddle of the hypar from the last lesson cannot be reproduced with a smooth sheet either: in both cases the paper would have to stretch. A surface that can be unrolled onto a plane without stretching or shrinking is called a [[origami.developable-surface|developable surface]]. Each half of the sheet on the sides of a curved crease is a developable surface. This also explains why the hypar needs the small extra creases of the last lesson: a true saddle is not developable, and a smooth sheet can only approach it.',
    ),
    text(
      'ruling',
      'explain',
      'У изогнутой бумаги есть ещё одно свойство, которое легко проверить пальцем. Сверните лист в трубку и проведите по ней вдоль оси: палец идёт по прямой, а поперёк оси по дуге. Сверните конус: прямые линии на нём сходятся к вершине. В каждой точке изогнутого листа есть направление, в котором бумага прямая, и эти прямые отрезки тянутся от края до края листа или до складки. Такой отрезок, вдоль которого лист остаётся прямым, называют [[origami.ruling|линейчатой линией]]. Лист гнётся только поперёк линейчатых линий и никогда вдоль них, а значит, форму изогнутой бумаги задают две вещи: как расположены её линейчатые линии и насколько лист повёрнут вокруг каждой из них.',
      'Bent paper has one more property that is easy to check with a finger. Roll a sheet into a tube and run a finger along its axis: the finger moves in a straight line, and across the axis along an arc. Roll a cone: the straight lines on it meet at the apex. At every point of a bent sheet there is a direction in which the paper is straight, and these straight segments run from edge to edge of the sheet or to a crease. Such a segment is called a [[origami.ruling|ruling]]. A sheet bends only across its rulings and never along them, so the shape of bent paper is set by two things: how its rulings are arranged and how far the sheet turns about each of them.',
    ),
    text(
      'rulings-intro',
      'look',
      'Живая модель ниже показывает полоску, сложенную по одной кривой складке, и рассчитана точно, без приближений. Красная линия — сама складка, она складывается долиной, если смотреть на лицевую сторону. Синие отрезки — линейчатые линии по одну сторону складки, зелёные — по другую. Лицевая сторона полоски окрашена в цвет бумаги, изнанка белая, а в левом нижнем углу показана развёртка: тот же лист плоско, с той же складкой и теми же отрезками. Начните с ползунка «Насколько согнута складка» на нуле и ведите его вправо. Смотрите на три вещи: синие и зелёные отрезки остаются прямыми при любом изгибе; половины по разные стороны складки выгибаются в противоположные стороны; угол складки, который показан под моделью, различается посередине и у краёв. Потом переключите кривую на параболу и на синусоиду и сравните.',
      'The living model below shows a strip folded along one curved crease, computed exactly, without approximations. The red line is the crease itself; it folds as a valley seen from the front side. The blue segments are the rulings on one side of the crease and the green ones on the other. The front of the strip has the colour of the paper and the back is white, and the lower left corner shows the unfolded sheet: the same sheet flat, with the same crease and the same segments. Start with the slider «How far the crease is folded» at zero and move it to the right. Watch three things: the blue and green segments stay straight at any bend; the halves on the two sides of the crease curve in opposite senses; the fold angle shown under the model differs in the middle and at the ends. Then switch the curve to the parabola and to the sine wave and compare.',
    ),
    howto(
      'rulings-how',
      'Ползунок «Насколько согнута складка» сгибает полоску от плоского листа до сильного изгиба; с клавиатуры его двигают стрелками. В группе «Кривая на листе» выберите дугу окружности, параболу или синусоиду. Кнопка «Согнуть с нуля» показывает изгиб с самого начала. Модель поворачивается перетаскиванием, а если щёлкнуть по ней, то стрелками; клавиша 0 и кнопка «Вернуть вид» возвращают исходный вид. Переключатель «Показать линейчатые линии» прячет отрезки, чтобы была видна одна форма.',
      'The slider «How far the crease is folded» bends the strip from a flat sheet to a strong bend; from the keyboard it moves with the arrow keys. In the group «Curve on the sheet», choose the circular arc, the parabola or the sine wave. The «Fold from flat» button shows the bend from the very start. Turn the model by dragging it, or click it and use the arrow keys; the 0 key and the «Reset the view» button bring back the starting view. The «Show the rulings» switch hides the segments so that only the shape is visible.',
    ),
    widget('rulings', 'look', 'origami.m11.rulings', { curve: 'arc', bend: 0 }),
    text(
      'rulings-after',
      'explain',
      'На развёртке все линейчатые линии параллельны, а в объёме синие повернулись в одну сторону, зелёные в другую. Так устроена любая кривая складка: Эрик и Мартин Демейны, Дэвид Хаффман, Дюкс Кошиц и Томохиро Тати показали, что вдоль сложенной кривой складки половины листа по её сторонам изгибаются в противоположные стороны относительно лицевой стороны, а в каждую точку складки приходят линейчатые линии обеих половин. Эту модель построили способом, который описан в обзоре Демейнов, Кошица и Тати: изогнутый лист разрезают плоскостью и одну часть отражают в этой плоскости, как в зеркале. Модель следует за этим построением, поэтому её форма — настоящая форма бумаги, а не рисунок. Из модели следуют два правила для тех, кто складывает руками. Складывая по кривой, сжимайте складку, а не прижимайте лист к столу, потому что бумаге нужно место, чтобы изогнуться. Подправляя форму, проводите пальцем вдоль линейчатых линий, от складки к краю, а не поперёк: вдоль них лист прямой, и палец его не сломает.',
      'On the unfolded sheet all the rulings are parallel, while in 3D the blue ones have turned one way and the green ones the other. Every curved crease works like this: Erik and Martin Demaine, David Huffman, Duks Koschitz and Tomohiro Tachi showed that along a folded curved crease the halves of the sheet on its sides bend in opposite senses relative to the front side, and at every point of the crease the rulings of both halves meet it. The model is built by the method described in the review by the Demaines, Koschitz and Tachi: a bent sheet is cut by a plane, and one part is reflected in that plane as in a mirror. The model follows this construction, so its shape is the real shape of paper, not a drawing. Two rules for your hands follow from the model. When folding along a curve, pinch the crease rather than pressing the sheet to the table, because the paper needs room to bend. When adjusting the shape, run a finger along the rulings, from the crease to the edge, not across them: along them the sheet is straight, and the finger will not break it.',
    ),
    text(
      'draw-intro',
      'look',
      'Во второй модели кривую, по которой складывается лист, выбираете вы сами. На квадратном листе нарисуйте одну кривую: движок наметит её долиной, а решатель согнёт лист так, как согнула бы его бумага, и покажет форму в объёме. Начните с плавной дуги через весь лист, затем нарисуйте S-образную кривую, а потом кривую, которая начинается и кончается на одной стороне листа. Смотрите, какая часть листа поднимается, где лист остаётся плоским и как меняется форма, когда кривая становится круче.',
      'In the second model you choose the curve. Draw one curve on the square sheet: the engine scores it as a valley, and the solver bends the sheet the way paper would and shows the shape in 3D. Start with a gentle arc across the whole sheet, then draw an S-shaped curve, and then a curve that starts and ends on the same side of the sheet. Watch which part of the sheet rises, where the sheet stays flat and how the shape changes as the curve gets sharper.',
    ),
    howto(
      'draw-how',
      'Проведите кривую по листу, удерживая кнопку мыши или палец, от одного края листа к другому, и отпустите: решатель согнёт лист. Ползунок под моделью задаёт долю сложения, а перетаскивание поворачивает модель. Чтобы попробовать другую кривую, нарисуйте её заново.',
      'Draw a curve on the sheet while holding the mouse button or your finger down, from one edge of the sheet to another, and let go: the solver bends the sheet. The slider under the model sets how far it is folded, and dragging turns the model. To try another curve, draw it again.',
    ),
    widget('draw', 'try', 'fold.sim', { draw: 'curve', sheet: 'square' }),
    text(
      'draw-after',
      'explain',
      'Чем круче изгибается нарисованная кривая, тем сильнее изгибается лист возле неё, а участки далеко от складки остаются почти плоскими. Кривая, которая начинается и кончается на одной стороне, отгибает от листа «язычок», и он встаёт над плоскостью, как лепесток. Запомните эти наблюдения: по ним в практическом уроке вы будете проверять, правильно ли бумага приняла форму. Если кривая на модели складывается, а у вас лист мнётся, значит, бумаге не дали изогнуться.',
      'The sharper the drawn curve bends, the more the sheet bends near it, while areas far from the crease stay nearly flat. A curve that starts and ends on the same side turns a “tongue” away from the sheet, and it stands above the plane like a petal. Remember these observations: in the practice lesson you will use them to check whether the paper took its shape correctly. If the curve folds on the model but your sheet crumples, the paper was not allowed to bend.',
    ),
    text(
      'arc-intro',
      'practice',
      'Третья модель — первая модель каталога с кривой складкой, «Одна кривая складка»: квадрат с одной дугой. Ведите ползунок от нуля до конца и обратите внимание, что лист складывается постепенно, а не рывком, и что угол складки растёт вместе с изгибом бумаги. Модель складывается за десять минут, и после этого урока её стоит сложить руками, чтобы почувствовать, как сопротивляется бумага.',
      'The third model is the first catalogue model with a curved crease, “One curved crease”: a square with one arc. Move the slider from zero to the end and notice that the sheet folds gradually rather than with a jump, and that the fold angle grows together with the bend of the paper. The model takes ten minutes to fold, and after this lesson it is worth folding by hand to feel how the paper resists.',
    ),
    howto(
      'arc-how',
      'Ползунок под моделью задаёт долю сложения от 0 до 100\u00a0%, перетаскивание поворачивает модель.',
      'The slider under the model sets how far it is folded, from 0 to 100\u00a0%; dragging turns the model.',
      'practice',
    ),
    widget('arc', 'practice', 'fold.sim', { model: 'origami.model.curved-arc', slider: true }),
    note(
      'arc-after',
      'practice',
      'Сложите «Одну кривую складку» из квадрата 15 на 15\u00a0см по шагам на странице модели в каталоге. Сверяйтесь с живой моделью выше: если ваш лист изогнут так же, складка сложена верно.',
      'Fold “One curved crease” from a 15 by 15\u00a0cm square by the steps on the model’s catalogue page. Compare with the living model above: if your sheet bends the same way, the crease is folded correctly.',
      bi('Попробовать руками', 'Try it by hand'),
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по уроку', 'Lesson check'), items: CURVED_QUIZ.map((q) => q.id) },
  ],
};
