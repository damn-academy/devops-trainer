// Lesson origami.talking «Говорящие модели и гадалка» (plan §7, М7 п. 3): a
// mouth from two flaps on a hinge (the talking crow), the fortune teller from
// the blintz base folded twice, and the banger. The blintz task's reference
// solution was folded in the P3 shim (les7/tasks.ts, task-blintz).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O2 } from '../../../engine/fold/axioms';
import { P } from '../../../engine/fold/refs';
import { callout, foldTask, player, quiz, text } from '../m05/shared';
import { src7 } from './shared-extra';
import { after, dia, no, pick, yes } from '../pick-kit';

export const TALKING_QUIZ: QuizItem[] = [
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
    quiz('quiz-talking', 'origami.q.m07-teller-order'),
    pick('exit-crow-beak', {
      prompt: bi('Какой шаг схемы говорящей вороны делает голову и клюв?', 'Which step of the talking crow’s diagram makes the head and the beak?'),
      options: [
        yes({ pic: dia('origami.model.talking-crow', 7) }, bi('Это последний шаг: кончик шеи вгибают второй обратной складкой внутрь, и он смотрит вперёд. Две половины этого кончика и становятся клювом на шарнире.', 'This is the last step: the tip of the neck is turned in with a second reverse fold so that it points forwards. The two halves of that tip become the beak on its hinge.')),
        no({ pic: dia('origami.model.talking-crow', 6) }, bi('Этот шаг делает шею: узкий конец змея поднимают обратной складкой над спиной. Голова появится на следующем шаге, на конце шеи.', 'This step makes the neck: the narrow end of the kite is lifted above the back with a reverse fold. The head comes in the next step, at the end of the neck.')),
        no({ pic: dia('origami.model.talking-crow', 5) }, bi('Здесь змея складывают пополам горой по диагонали. Это подготовка тела: ни шеи, ни клюва ещё нет.', 'Here the kite is folded in half with a mountain fold along the diagonal. This prepares the body: there is no neck or beak yet.')),
      ],
    }),
    pick('exit-teller-second', {
      prompt: bi('Первый «блинчик» готов, и лист перевернули. Какая картинка показывает бумагу после того, как к центру снова загнули четыре угла?', 'The first blintz is done and the sheet has been turned over. Which picture shows the paper after the four corners are folded to the centre once more?'),
      options: [
        yes({ pic: after('origami.model.fortune-teller', 6) }, bi('Это второй «блинчик»: квадрат стал вдвое меньше по площади, и к центру сходятся четыре новых угла. Под ними лежат карманы для пальцев.', 'This is the second blintz: the square has half the area, and four new corners meet at the centre. The pockets for the fingers lie under them.')),
        no({ pic: after('origami.model.fortune-teller', 5) }, bi('Это лист сразу после переворота: углы второй раз ещё не загнуты, и карманов пока нет.', 'This is the sheet right after turning over: the corners have not been folded a second time yet, and there are no pockets.')),
        no({ pic: after('origami.model.fortune-teller', 2) }, bi('Здесь загнуты только два угла первого «блинчика»: до второго «блинчика» ещё два шага.', 'Only two corners of the first blintz are folded here: the second blintz is still two steps away.')),
      ],
    }),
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
