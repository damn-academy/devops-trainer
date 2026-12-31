// Lesson origami.business-card «Кубы из визитных карточек» (plan §7, module 8,
// lesson 3). The traditional business-card unit, the cube of six cards, cover
// cards, and the Menger sponge: Jeannine Mosely's level-3 sponge is described
// and linked; the course's own level-1 sponge is joined with the course's
// joint strips.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { assembly, mcq, more, options, player, quiz, text } from './shared';
import { src } from './sources';
import { after, no, pick, yes } from '../pick-kit';

export const L3_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m08-menger-count',
    bi(
      'Губка Менгера второго уровня получается, если с каждым из двадцати кубов губки первого уровня проделать то же, что с исходным кубом. Сколько маленьких кубов в ней?',
      'A level-2 Menger sponge is made by doing to each of the twenty cubes of the level-1 sponge what was done to the original cube. How many small cubes does it have?',
    ),
    options(
      bi('400', '400'),
      [bi('27 × 20 = 540', '27 × 20 = 540'), bi('Из 27 частей каждого куба остаются только 20, поэтому каждый из 20 кубов даёт 20 новых: 20 × 20 = 400.', 'Only 20 of each cube\'s 27 parts remain, so each of the 20 cubes gives 20 new ones: 20 × 20 = 400.')],
      [bi('40', '40'), bi('40 получилось бы, если бы кубы складывались, а не делились: каждый куб первого уровня сам превращается в 20 кубов.', '40 would come out if the cubes were added rather than divided: each level-1 cube itself turns into 20 cubes.')],
    ),
    ['origami.business-card-cube'],
    bi('На каждом уровне кубов становится в двадцать раз больше: у губки третьего уровня, которую собрала Джинин Мозли, их 8000.', 'Every level multiplies the cubes by twenty: the level-3 sponge Jeannine Mosely built has 8,000 of them.'),
  ),
];

export const L3: Lesson = {
  id: 'origami.business-card',
  block: 'origami',
  title: bi('Кубы из визитных карточек и губка Менгера', 'Business-card cubes and the Menger sponge'),
  summary: bi(
    'Как сложить куб из шести визиток без клея и линейки, закрыть его облицовкой и собрать из двадцати кубов губку Менгера первого уровня.',
    'How to fold a cube from six business cards without glue or a ruler, cover it, and build a level-1 Menger sponge from twenty cubes.',
  ),
  introduces: ['origami.business-card-cube'],
  uses: ['origami.unit', 'origami.tab-pocket', 'origami.euler-formula', 'origami.platonic-solids'],
  tier: 'core',
  minutes: 25,
  sections: [
    text(
      'hook',
      'После конференции у вас осталась пачка визиток, которые уже никому не раздать. Шесть из них за десять минут превращаются в крепкий кубик без клея и ножниц, а двадцать таких кубиков — в губку Менгера, фигуру из учебников по фракталам. Модуль из визитки устроен проще модуля Сонобе: он не требует квадратной бумаги и держится за счёт жёсткого картона. Этот урок показывает, как сложить модуль, как шесть модулей сцепляются в куб и как кубы соединяются друг с другом.',
      'After a conference you are left with a stack of business cards nobody will take. Six of them turn into a sturdy little cube in ten minutes without glue or scissors, and twenty such cubes into a Menger sponge, a figure from textbooks on fractals. The business-card unit is simpler than the Sonobe unit: it needs no square paper and holds by the stiffness of the card. This lesson shows how to fold the unit, how six units lock into a cube and how cubes are joined to each other.',
      'hook',
    ),
    text(
      'unit',
      'Модуль — это визитка, у которой оба коротких конца загнуты на одну сторону так, что между сгибами остался квадрат. Квадрат находят без линейки, одним складыванием. Если совместить правый край визитки с верхним, уголок сложится под 45°, и наклонная складка пересечёт нижний край на расстоянии высоты визитки от правого края: так на длинной стороне отмечается сторона квадрата. Поперечная складка через эту точку отделяет квадрат справа, такая же складка с левого угла — квадрат слева. Затем каждый конец визитки складывают к поперечной складке противоположного квадрата, и клапаны выходят одной ширины. У стандартной визитки 85 на 55 миллиметров каждый клапан получается шириной 15 миллиметров, а квадрат — 55 на 55.',
      'The unit is a business card with both short ends folded to the same side so that a square is left between the folds. The square is found by folding. If you lay the right edge of the card on the top edge, the corner folds at 45°, and the slanted crease crosses the bottom edge at a distance of the card\'s height from the right edge: this marks the side of the square on the long side. A crosswise crease through that point separates a square on the right, and the same crease from the left corner a square on the left. Then each end of the card is folded to the crosswise crease of the opposite square, and the flaps come out of equal width. On a standard 85 by 55 millimetre card each flap is 15 millimetres wide and the square is 55 by 55.',
    ),
    text(
      'player-intro',
      'Ниже те же четыре шага в плеере: кнопка «Дальше ›» складывает визитку на один шаг, а рядом с бумагой стоит схема этого шага в стандартной нотации. В жизни есть способ быстрее: положите на визитку вторую крест-накрест так, чтобы их середины совпали, и загните концы нижней через верхнюю; верхняя визитка послужит шаблоном квадрата.',
      'Below are the same four steps in the player: the “Next ›” button folds the card one step, and the diagram of that step in standard notation stands beside the paper. In real life there is a quicker way: lay a second card crosswise on the first with their centres together and fold the ends of the lower card over the upper one; the upper card serves as a template of the square.',
      'look',
    ),
    player('unit-player', 'origami.unit.business-card'),
    text(
      'cube',
      'Шесть модулей образуют куб так: квадрат каждого модуля становится гранью, а его два клапана ложатся снаружи на две соседние грани, противоположные друг другу. Удобно собирать модули парами: два модуля ставят крест-накрест, и их клапаны обхватывают друг друга, образуя открытую коробочку; три такие пары, повёрнутые по трём осям, закрывают все шесть граней. Куб держится трением: каждый клапан прижат клапанами соседних модулей, и тянуть его некуда. Последний модуль входит туго, поэтому клапаны соседей можно слегка отогнуть пальцем и потом прижать.',
      'Six units form a cube like this: the square of each unit becomes a face, and its two flaps lie outside on two neighbouring faces opposite each other. It is convenient to assemble the units in pairs: two units are set crosswise, and their flaps wrap round each other into an open box; three such pairs, turned along three axes, close all six faces. The cube holds by friction: every flap is pressed down by the flaps of neighbouring units and has nowhere to go. The last unit goes in tightly, so the neighbours\' flaps may be lifted slightly with a finger and pressed down again.',
    ),
    assembly('cube-assembly', 'origami.model.card-cube-6'),
    text(
      'covers',
      'Из-за клапанов снаружи сразу видно, что куб сложен из бумаги, и их закрывают облицовкой: ещё одна визитка, сложенная так же, надевается на грань, а её клапаны заходят под клапаны соседних граней. Облицовка нужна каждой грани, так что куб с облицовкой требует двенадцать визиток. Облицовкой удобно и красить куб: если облицовочные карточки цветные, а модули белые, на гранях видны только цвета.',
      'The flaps outside make the cube look recognisably "papery", and they are hidden with covers: one more card, folded the same way, is slipped over a face, and its flaps go under the flaps of the neighbouring faces. Every face needs a cover, so a covered cube takes twelve cards. Covers are also a handy way to colour the cube: if the cover cards are coloured and the units white, only the colours show on the faces.',
    ),
    text(
      'menger',
      'Губку Менгера описал математик Карл Менгер в 1926 году, когда изучал размерность фигур. Куб делят на 27 одинаковых кубиков, как кубик Рубика, и убирают центральный кубик и шесть кубиков в центрах граней; остаётся двадцать кубиков и три сквозных туннеля. Затем то же самое делают с каждым из двадцати кубиков, и так далее: на уровне n кубиков 20 в степени n, а объём с каждым шагом уменьшается: остаётся 20/27 прежнего. В 1994 году Джинин Мозли придумала, как соединять кубы из визиток в большие конструкции, а в 1995 году начала собирать губку третьего уровня: на неё ушло 66 048 визиток, и складывали их Мозли и около двухсот добровольцев до 2005 года. Мозли соединяет кубы, заводя клапан одного куба под клапаны соседнего; её способ описан на её странице, ссылка на которую есть в источниках урока.',
      'The Menger sponge was described by the mathematician Karl Menger in 1926, when he was studying the dimension of shapes. A cube is divided into 27 equal small cubes, like a Rubik\'s cube, and the central cube and the six cubes in the centres of the faces are removed; twenty cubes and three through tunnels remain. Then the same is done with each of the twenty cubes, and so on: level n has 20 to the power n cubes, and the volume shrinks with every step. In 1994 Jeannine Mosely invented a way of linking business-card cubes into large structures, and in 1995 she began building a level-3 sponge: it took 66,048 cards, folded by Mosely and about two hundred volunteers until 2005. Mosely links cubes by sliding a flap of one cube under the flaps of its neighbour; her method is described on her page, linked in the lesson\'s sources.',
    ),
    text(
      'our-sponge',
      'Наша губка — первого уровня, из двадцати кубов, и кубы в ней соединяются по-своему: планкой из визитки, сложенной вдоль вчетверо. Планка ложится под клапаны двух соседних кубов на плоскости, где у них обоих наружные грани, и стягивает кубы; сверху шов закрывает облицовка. Посчитаем визитки, как в прошлом уроке считали модули. Двадцать кубов — это 120 модулей. Наружных граней у губки 72, по облицовке на каждую. Пар соседних кубов 24, и у них 48 плоскостей, где можно положить планку. Всего 240 визиток: пачка, которую можно сложить за выходные.',
      'Our sponge is level one, twenty cubes, and its cubes are joined in our own way: with a strip of card folded lengthwise into quarters. The strip lies under the flaps of two neighbouring cubes on a plane where both have outer faces, and ties the cubes together; a cover hides the seam on top. Let us count the cards as the previous lesson counted units. Twenty cubes are 120 units. The sponge has 72 outer faces, one cover each. There are 24 pairs of neighbouring cubes, with 48 planes where a strip can go. That makes 240 cards in all: a stack you can fold over a weekend.',
    ),
    ...more(
      text(
        'megamenger',
        'После Мозли губки из визиток стали собирать коллективно. В 2014 году участники проекта MegaMenger, который вели Мэтт Паркер и Лора Таалман, собрали двадцать губок третьего уровня; вместе они образуют распределённую губку четвёртого уровня, а на всю её нужно 960 000 визиток, по шесть на каждый маленький куб.',
        'After Mosely, business-card sponges began to be built collectively. In 2014 the MegaMenger project, led by Matt Parker and Laura Taalman, built twenty level-3 sponges; together they form a distributed level-4 sponge, which takes 960,000 cards in all, six for each small cube.',
      ),
    ),
    quiz('exit', ...L3_QUIZ.map((q) => q.id)),
    pick('exit-card-unit', {
      prompt: bi('Какая картинка показывает готовый модуль из визитки, который уже можно ставить в куб?', 'Which picture shows a finished business-card unit, ready to go into a cube?'),
      options: [
        yes({ pic: after('origami.unit.business-card', 4) }, bi('Оба конца загнуты на одну сторону к поперечным складкам, между ними остался квадрат, а клапаны по бокам вышли одинаковой ширины. Квадрат станет гранью куба, а клапаны лягут на соседние грани.', 'Both ends are folded to the same side up to the crosswise creases, a square is left between them, and the side flaps are equally wide. The square becomes a face of the cube, and the flaps lie on the neighbouring faces.')),
        no({ pic: after('origami.unit.business-card', 3) }, bi('Загнут только левый конец. Без второго клапана модуль не зацепится за соседа с другой стороны.', 'Only the left end is folded. Without the second flap the unit cannot hold its neighbour on the other side.')),
        no({ pic: after('origami.unit.business-card', 2) }, bi('Это разметка: наклонные и поперечные складки намечены, но концы ещё не загнуты, и клапанов нет.', 'This is the marking: the slanted and crosswise creases are made, but the ends are not folded yet, and there are no flaps.')),
      ],
    }),
  ],
  sources: src(['wiki-jeannine-mosely', 'mosely-sponge', 'wiki-menger'], ['ru-menger']),
};
