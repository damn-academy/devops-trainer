// Lesson origami.talking «Говорящие модели и гадалка» (plan §7, М7 п. 3): a
// mouth from two flaps on a hinge (the talking crow), the fortune teller from
// the blintz base folded twice, and the banger. The blintz task's reference
// solution was folded in the P3 shim (les7/tasks.ts, task-blintz).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O2 } from '../../../engine/fold/axioms';
import { P } from '../../../engine/fold/refs';
import { callout, foldTask, mcq, options, player, quiz, text } from '../m05/shared';
import { src7 } from './shared-extra';

export const TALKING_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m07-teller-base',
    bi('Из какой базовой формы складывают гадалку?', 'Which base is the fortune teller folded from?'),
    options(
      [bi('Из «блинчика», сложенного дважды: углы к центру, переворот и снова углы к центру.', 'From the blintz base folded twice: corners to the centre, turn over, and corners to the centre again.'), bi('Второй «блинчик» на обороте первого даёт четыре кармана для пальцев и восемь треугольников внутри.', 'The second blintz on the back of the first gives four pockets for the fingers and eight triangles inside.')],
      [bi('Из «водяной бомбочки».', 'From the waterbomb base.'), bi('В бомбочке нет карманов для пальцев: она складывается треугольником с клапанами по бокам.', 'A waterbomb base has no pockets for fingers: it folds into a triangle with flaps at the sides.')],
      [bi('Из «птицы».', 'From the bird base.'), bi('«Птица» даёт длинные клапаны для крыльев и шеи, а гадалке нужны четыре одинаковых кармана.', 'The bird base gives long flaps for wings and necks, while the fortune teller needs four equal pockets.')],
    ),
    ['origami.blintz-base', 'origami.action-model'],
  ),
  {
    id: 'origami.q.m07-teller-order',
    kind: 'order',
    prompt: bi('Расставьте шаги гадалки по порядку.', 'Put the steps of the fortune teller in order.'),
    steps: [
      { id: 'a', text: bi('Сделать предварительные складки по обеим диагоналям.', 'Precrease both diagonals.') },
      { id: 'b', text: bi('Загнуть все четыре угла к центру.', 'Fold all four corners to the centre.') },
      { id: 'c', text: bi('Перевернуть и снова загнуть четыре угла к центру.', 'Turn over and fold the four corners to the centre again.') },
      { id: 'd', text: bi('Сложить квадрат пополам и вставить пальцы в четыре кармана.', 'Fold the square in half and put your fingers into the four pockets.') },
    ],
    concepts: ['origami.blintz-base'],
  },
  mcq(
    'origami.q.m07-crow-mouth',
    bi('Как устроен клюв говорящей вороны?', 'How is the beak of the talking crow made?'),
    options(
      [bi('Два клапана соединены складкой-шарниром, и сжатие боков модели раскрывает их.', 'Two flaps are joined by a hinge fold, and squeezing the sides of the model opens them.'), bi('Бока модели работают рычагами: их сближают, и шарнир между половинами клюва раскрывается.', 'The sides of the model work as levers: you bring them together, and the hinge between the halves of the beak opens.')],
      [bi('Клюв вырезают ножницами.', 'The beak is cut with scissors.'), bi('В модели нет ни одного разреза: клюв сложен из клапанов.', 'The model has no cuts at all: the beak is folded from flaps.')],
      [bi('Клюв — одна плотно проглаженная складка.', 'The beak is one tightly pressed fold.'), bi('Плотно проглаженная складка не раскрывается много раз, а клюву нужно открываться и закрываться.', 'A tightly pressed fold does not open many times, and the beak has to open and close.')],
    ),
    ['origami.mechanism-hinge'],
  ),
];

export const talking: Lesson = {
  id: 'origami.talking',
  block: 'origami',
  title: bi('Говорящие модели, гадалка и хлопушка', 'Talking models, the fortune teller and the banger'),
  summary: bi(
    'Рот говорящей модели — два клапана на общем шарнире, которые раскрываются, когда сжимают бока модели. Гадалка складывается из «блинчика», сложенного дважды, а хлопушка хлопает, когда внутренний клапан резко выворачивается наружу.',
    'The mouth of a talking model is two flaps on a common hinge that open when you squeeze the sides of the model. The fortune teller is folded from the blintz base made twice, and the banger bangs when its inner flap swings out sharply.',
  ),
  introduces: [],
  uses: ['origami.action-model', 'origami.mechanism-hinge', 'origami.blintz-base', 'origami.precrease', 'origami.inside-reverse'],
  tier: 'core',
  minutes: 20,
  sources: src7(['paper-fortune-teller-wiki', 'action-origami-wiki'], ['paper-fortune-teller-wiki', 'ru-origami-wiki']),
  sections: [
    text(
      'hook',
      'У бумажной гадалки много имён: только по-английски её зовут cootie catcher, chatterbox, salt cellar и ещё несколькими словами. Дети складывают её из тетрадного листа без всякой схемы и передают друг другу из поколения в поколение. В этом уроке вы сложите три модели, которые открывают рот или хлопают: ворону, гадалку и хлопушку, и увидите, что механика у них общая.',
      'The paper fortune teller has many names: in English alone it is called a cootie catcher, a chatterbox, a salt cellar and several other words. Children fold it from a notebook page without any diagram and pass it on from one generation to the next. In this lesson you will fold three models that open their mouths or bang: the crow, the fortune teller and the banger, and see that their mechanics are the same.',
      'hook',
    ),
    text(
      'mouth',
      'Рот говорящей модели устроен из двух клапанов, которые соединены общей складкой, то есть шарниром. Сами клапаны неподвижны относительно своих половин модели, а половины соединены с боками, за которые вы держите модель. Когда вы сближаете бока, половины поворачиваются вокруг шарнира и клапаны расходятся: рот открывается. Когда вы разводите бока, рот закрывается. Бока здесь работают рычагами, так же как хвост машущей птицы.\n\nУ говорящей вороны клюв образуют два клапана на конце головы, а складка между ними служит шарниром. Сложите её по схеме и подержите за бока: клюв должен открываться при лёгком нажатии, без усилия.',
      'The mouth of a talking model is made of two flaps joined by a common fold, that is, a hinge. The flaps do not move relative to their halves of the model, and the halves are joined to the sides you hold the model by. When you bring the sides together, the halves turn about the hinge and the flaps move apart: the mouth opens. When you pull the sides apart, the mouth closes. The sides work here as levers, just like the tail of the flapping bird.\n\nIn the talking crow two flaps at the end of the head form the beak, and the fold between them serves as the hinge. Fold it from the diagram and hold it by the sides: the beak should open with a light press, without effort.',
    ),
    player('crow', 'origami.model.talking-crow'),
    text(
      'teller',
      'Гадалка устроена сложнее: у неё не один рот, а два, и открываются они по очереди. Её складывают из [[origami.blintz-base|«блинчика»]]: все четыре угла квадрата загибают к центру, лист переворачивают и загибают к центру четыре новых угла ещё раз. Потом квадрат складывают пополам, и снизу открываются четыре кармана для большого и указательного пальцев обеих рук.\n\nКогда пальцы обеих рук сводят вместе, гадалка открывается в одну сторону, а когда их разводят, она открывается в другую, поперёк первой. Внутри видны восемь треугольников, на которых пишут предсказания. Самое раннее однозначное изображение гадалки найдено в немецкой детской книге 1876 года, а сама складка «блинчиком» ещё старше: так в Центральной Европе XVII–XVIII веков складывали свидетельства о крещении.',
      'The fortune teller is more complex: it has not one mouth but two, and they open in turn. It is folded from the [[origami.blintz-base|blintz base]]: all four corners of the square are folded to the centre, the sheet is turned over, and the four new corners are folded to the centre once more. Then the square is folded in half, and four pockets open underneath for the thumbs and forefingers of both hands.\n\nWhen you bring the fingers of both hands together, the fortune teller opens one way, and when you spread them, it opens the other way, across the first. Inside you see eight triangles on which the fortunes are written. The earliest unambiguous picture of a fortune teller appears in a German children’s book of 1876, and the blintz fold itself is older still: baptismal certificates in Central Europe in the seventeenth and eighteenth centuries were folded this way.',
    ),
    foldTask('task-blintz', {
      id: 'origami.m07.task-blintz',
      prompt: bi(
        'Сложите первую ступень гадалки: сделайте предварительные складки по обеим диагоналям и загните все четыре угла к центру.',
        'Fold the first stage of the fortune teller: precrease both diagonals and fold all four corners to the centre.',
      ),
      paper: { shape: 'square', front: 'paper.yellow', back: 'paper.white' },
      goal: {
        ops: [
          foldUnfold({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('tl') }),
          foldUnfold({ line: O1(P.corner('br'), P.corner('tl')), moving: P.corner('tr') }),
          valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }),
          valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
          valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') }),
          valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }),
        ],
      },
      hints: [
        bi('Центр квадрата лежит на пересечении двух диагоналей: сначала отметьте его складками.', 'The centre of the square lies where the two diagonals cross: mark it with creases first.'),
        bi('Перетащите угол на центр: линия сгиба сама пройдёт посередине между ними.', 'Drag a corner onto the centre: the fold line will pass halfway between them by itself.'),
      ],
    }),
    player('teller-player', 'origami.model.fortune-teller'),
    text(
      'banger',
      'Хлопушка не говорит, а хлопает. Её складывают из прямоугольника так, что внутри, между двумя треугольными половинами, спрятан сложенный клапан. Модель держат за острые углы и резко взмахивают вниз: клапан выворачивается наружу, раскрывается и хлопает. Если хлопка нет, проверьте, что внутренний клапан не зажат пальцами и что вы держите модель за углы с той стороны, где нет открытых краёв.',
      'The banger does not talk; it bangs. It is folded from a rectangle so that a folded flap is hidden inside, between two triangular halves. You hold the model by the sharp corners and swing it down hard: the flap swings out, opens and bangs. If there is no bang, check that your fingers are not clamping the inner flap and that you are holding the model by the corners on the side without open edges.',
    ),
    player('banger-player', 'origami.model.banger', { mode: 'diagram' }),
    callout(
      'names',
      'note',
      'Кроме уже названных имён, по-английски гадалку зовут pepper pot, bugcatcher и whirlybird, а по-японски — «паку-паку», то есть «ам-ам». Как играют в гадалку, вы наверняка помните: игрок выбирает цвет или число, гадалку открывают столько раз, сколько букв в слове, и под выбранным клапаном читают предсказание.',
      'Besides the names above, in English the fortune teller is also called a pepper pot, a bugcatcher and a whirlybird, and in Japanese paku-paku, a word for gobbling. You probably remember how the game goes: a player picks a colour or a number, the fortune teller is opened as many times as there are letters in the word, and the fortune is read under the chosen flap.',
      bi('Имена гадалки', 'Names of the fortune teller'),
    ),
    quiz('quiz-talking', 'origami.q.m07-teller-base', 'origami.q.m07-teller-order', 'origami.q.m07-crow-mouth'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Рот говорящей модели — два клапана на шарнире, а бока модели — рычаги, которые его раскрывают. Гадалка складывается из «блинчика», сложенного дважды, и открывается в две стороны по очереди. Хлопушка хлопает внутренним клапаном, который выворачивается при резком взмахе.',
        'The mouth of a talking model is two flaps on a hinge, and the sides of the model are the levers that open it. The fortune teller is folded from the blintz base made twice and opens two ways in turn. The banger bangs with an inner flap that swings out when you swing the model hard.',
      ),
    },
  ],
};
