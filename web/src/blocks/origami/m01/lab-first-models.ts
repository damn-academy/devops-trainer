// Lesson 4 of module 1, practice on real paper (plan §7, module 1, lesson 4):
// the cup, the paper hat and the boat folded from it, the sailboat, the tulip with its stem, the
// faces of a dog and a cat. All traditional; each in the player with
// «Смотреть сборку» and the self-check after each step, then the photo check.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { BLOCK, NB, photo, player, text } from './kit';
import { S1, src } from './sources';

export const labFirstModels: Lesson = {
  id: 'origami.lab-first-models',
  block: BLOCK,
  title: bi('Практика: первые модели на настоящей бумаге', 'Practice: first models on real paper'),
  summary: bi(
    'Семь моделей из складок долиной и горой: стаканчик, шапка и кораблик из неё, парусник, тюльпан со стеблем, мордочки собаки и кошки. Шесть из них традиционные, а парусник придуман для курса. Каждую можно смотреть по шагам в трёх измерениях и сверять с эталоном после каждого шага.',
    'Seven models made of valley and mountain folds: a cup, a hat and the boat folded from it, a sailboat, a tulip with its stem, the faces of a dog and a cat. Six of them are traditional, and the sailboat was designed for the course. Each can be watched step by step in three dimensions and checked against the reference after every step.',
  ),
  introduces: [],
  uses: ['origami.valley', 'origami.mountain', 'origami.notation', 'origami.landmark', 'origami.precrease', 'origami.turn-over', 'origami.diagram-step'],
  tier: 'core',
  minutes: 40,
  sources: src([S1.giladTraditional, S1.historyOrigami], [S1.ruOrigami, S1.giladTraditional]),
  sections: [
    text(
      'hook',
      `Положите рядом стопку квадратов со стороной 15${NB}см или квадраты из офисной бумаги, которые вы научились делать в прошлом уроке. За сорок минут из них получится семь моделей. Шесть из них складывают дети и взрослые во многих странах уже не одно поколение: у этих моделей нет автора, они традиционные, а седьмую, парусник, придумали для курса. В моделях есть только складки долиной и горой, переворот и поворот, а кораблик ещё раскрывают в квадрат, как покажет его плеер, так что вы сложите их по схеме, не зная ничего, кроме трёх предыдущих уроков.\n\nУ каждой модели есть плеер. Новичку он сразу показывает «Смотреть сборку»: нажимайте «Дальше», смотрите, как складывается бумага, и повторяйте на своём листе. После каждого шага плеер спрашивает, похожа ли ваша модель на эталон, и если нет, показывает ошибки, которые на этом шаге делают чаще всего. Когда модель готова, её можно сфотографировать камерой телефона и совместить с контуром эталона.`,
      `Put a stack of 15${NB}cm squares beside you, or the squares of office paper you learnt to make in the last lesson. In forty minutes they will become seven models. Children and adults in many countries have folded six of them for generations: these models have no author, they are traditional, and the seventh, the sailboat, was designed for the course. The models contain only valley and mountain folds, turning over and rotation, and the boat is also opened into a square, as its player shows, so you will fold them from the diagram knowing nothing beyond the three previous lessons.\n\nEach model has a player. For a beginner it opens “Watch it fold” right away: press “Next”, watch the paper fold, and repeat on your own sheet. After every step the player asks whether your model looks like the reference, and if not, it shows the mistakes most often made at that step. When the model is finished, you can photograph it with your phone camera and lay the reference outline over the picture.`,
      'hook',
    ),
    text(
      'cup',
      'Начните со стаканчика. Его складывают из квадрата по диагонали в треугольник, а потом два угла треугольника переносят на противоположные стороны, и опорные точки здесь видно сразу: угол ложится на край. Карманы, которые получаются на последних шагах, держат края стаканчика, поэтому он не раскрывается сам, если поставить его на стол.',
      'Start with the cup. It is folded from a square along the diagonal into a triangle, and then two corners of the triangle are carried across to the opposite sides, with reference points visible at once: a corner lands on an edge. The pockets made in the last steps hold the rim of the cup, so it does not spring open when you stand it on the table.',
      'practice',
    ),
    ...player('cup-player', 'origami.model.cup'),
    photo('cup-photo', 'origami.model.cup'),
    text(
      'hat',
      'Шапку складывают из прямоугольного листа, например из газеты или листа А4, и из газетного листа она выходит такого размера, что её можно надеть. Из той же шапки складывают кораблик: шапку раскрывают снизу и складывают в квадрат, поднимают его нижние углы, снова раскрывают получившийся треугольник в квадрат и растягивают за два верхних уголка, и тогда посередине корпуса встаёт парус. Рядом с шапкой и корабликом стоит парусник. Нижнюю полосу листа загибают вверх, и изнанка становится корпусом, а верхний правый угол и угол корпуса отгибают назад горой, так что над корпусом встаёт треугольный парус.',
      'The hat is folded from a rectangular sheet, a newspaper or an A4 sheet for example, and from a newspaper sheet it comes out big enough to wear. The same hat becomes a paper boat: open the hat from below and flatten it into a square, fold its bottom corners up, open the resulting triangle into a square again and pull it apart by its two top points, and a sail rises in the middle of the hull. Next to the hat and the boat comes a sailboat. The bottom strip of the sheet is folded up so that the back of the paper becomes the hull, then the top right part and a corner of the hull are mountain folded behind, and a triangular sail rises above the hull.',
      'practice',
    ),
    ...player('hat-player', 'origami.model.paper-hat'),
    ...player('paper-boat-player', 'origami.model.paper-boat'),
    ...player('sailboat-player', 'origami.model.sailboat'),
    photo('sailboat-photo', 'origami.model.sailboat'),
    text(
      'tulip',
      'Тюльпан складывают из двух квадратов: из красного или жёлтого получается цветок, из зелёного стебель с листом. Цветок — это треугольник, у которого два нижних угла подняты вверх за верхний край, так что получаются лепестки. Стебель складывают из узкого ромба, и в нём встречается приём, который понадобится в следующем модуле: стороны квадрата кладут на диагональ, и угол листа становится острым.',
      'The tulip is folded from two squares: a red or yellow one makes the flower, a green one the stem with its leaf. The flower is a triangle with its two bottom corners raised up past the top edge, which makes the petals. The stem is folded from a narrow diamond, and it contains a move you will need in the next module: the sides of the square are laid on the diagonal, and the corner of the sheet becomes sharp.',
      'practice',
    ),
    ...player('tulip-player', 'origami.model.tulip'),
    photo('tulip-photo', 'origami.model.tulip'),
    text(
      'faces',
      'Мордочки собаки и кошки складывают из треугольника, и обе отличаются только тем, куда загнуты уши: у собаки они висят вниз, у кошки стоят вверх. Нос и подбородок получаются одним маленьким уголком, загнутым горой. Нарисуйте фломастером глаза и нос, и такие мордочки можно наклеить на открытку или сделать из них закладки.',
      'The faces of a dog and a cat are folded from a triangle, and they differ only in where the ears go: the dog’s hang down, the cat’s stand up. The nose and the chin are made by one small corner folded back as a mountain. Draw the eyes and the nose with a marker, and the faces can go on a card or become bookmarks.',
      'practice',
    ),
    ...player('dog-player', 'origami.model.dog-face'),
    ...player('cat-player', 'origami.model.cat-face'),
    photo('cat-photo', 'origami.model.cat-face'),
    text(
      'exit',
      'Вы сложили семь моделей по схеме и после каждого шага сверялись с эталоном. Последний урок модуля проверит, как вы читаете схемы без бумаги в руках: значок нужно связать с движением, шаги стаканчика поставить по порядку и найти шаг, на котором схема разошлась с моделью. После него идёт экзамен модуля.',
      'You have folded seven models from the diagram and checked yourself against the reference after every step. The last lesson of the module checks how you read diagrams without paper in your hands: connect a symbol with its movement, put the steps of the cup in order and find the step where the diagram and the model parted ways. The module exam follows it.',
      'exit',
    ),
  ],
};
