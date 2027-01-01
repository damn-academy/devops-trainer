// Lesson origami.tato «Тато и конверты» (plan М6 п. 3): the flat folded
// purse whose flaps lock in a ring, and the square envelope closed by a tuck.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { valley } from '../../../engine/fold/ops';
import { O2 } from '../../../engine/fold/axioms';
import { P } from '../../../engine/fold/refs';
import { callout, foldTask, howto, mcq, options, photo, player, quiz, src, text } from '../m05/shared';

export const TATO_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.tato-ring',
    bi('Почему тато не раскрывается, хотя каждый его клапан только лежит на соседнем?', 'Why does a tato stay shut, although each of its flaps just lies on the next one?'),
    options(
      [
        bi('Последний клапан заправлен под первый, и клапаны прижимают друг друга по кругу.', 'The last flap is tucked under the first, and the flaps hold each other down in a ring.'),
        bi('У такого замка нет верхнего клапана: чтобы поднять любой, нужно сначала поднять соседний, а тот лежит под следующим.', 'Such a lock has no top flap: to lift any of them you first have to lift its neighbour, which lies under the next one.'),
      ],
      [bi('Клапаны держатся за счёт трения между гладкими слоями.', 'The flaps are held by friction between the smooth layers.'), bi('Трение помогает, но без заправки последнего клапана под первый верхний клапан поднимается сразу.', 'Friction helps, but if the last flap is not tucked under the first, the top flap lifts at once.')],
      [bi('Центр тато проглажен так сильно, что клапаны уже не могут разогнуться и раскрыть его.', 'The centre of the tato is creased so hard that the flaps can no longer unbend and open it.'), bi('Проглаженная складка без замка раскрывается, когда бумагу отпускают, это видно на любом сложенном пополам листе.', 'A crease without a lock springs open when the paper is released, as any sheet folded in half shows.')],
    ),
    ['origami.tato', 'origami.lock'],
  ),
  mcq(
    'origami.q.tato-envelope',
    bi(
      'Вы загнули к центру три угла квадрата, а четвёртый должен закрыть конверт. Что нужно сделать с четвёртым углом, чтобы конверт не раскрылся без клея?',
      'You have folded three corners of a square to the centre, and the fourth has to close the envelope. What must you do with the fourth corner so that the envelope stays shut without glue?',
    ),
    options(
      [bi('Загнуть его к центру и заправить кончик под первый загнутый угол.', 'Fold it to the centre and tuck its tip under the first folded corner.'), bi('Тогда первый угол лежит поверх четвёртого, а четвёртый поверх третьего, и замок замыкается в кольцо, как у тато.', 'Then the first corner lies over the fourth and the fourth over the third, and the lock closes into a ring, as in a tato.')],
      [bi('Загнуть его к центру поверх остальных.', 'Fold it to the centre on top of the others.'), bi('Верхний угол ничто не держит, и он поднимается, как только конверт берут в руки.', 'Nothing holds the top corner, and it lifts as soon as the envelope is picked up.')],
      [bi('Загнуть его горой назад.', 'Mountain-fold it backwards.'), bi('Угол, загнутый назад, не закрывает центр конверта, и содержимое выпадает.', 'A corner folded backwards does not cover the centre of the envelope, and the contents fall out.')],
    ),
    ['origami.tato', 'origami.lock'],
  ),
];

export const tato: Lesson = {
  id: 'origami.tato',
  block: 'origami',
  title: bi('Тато и конверты: замок по кругу', 'Tato and envelopes: a lock in a ring'),
  summary: bi(
    'Тато — плоский кошелёк, у которого каждый клапан лежит на соседнем, а последний заправлен под первый. Такой замок по кругу держит сам себя, и на нём же держится квадратный конверт без клея.',
    'A tato is a flat purse in which every flap lies on the next one and the last is tucked under the first. Such a lock in a ring holds itself, and the square envelope without glue rests on it too.',
  ),
  introduces: ['origami.tato'],
  uses: ['origami.lock', 'origami.flap', 'origami.layer', 'origami.blintz-base'],
  tier: 'core',
  minutes: 25,
  sources: src(['tato-wiki', 'gilad-db']),
  sections: [
    text(
      'hook',
      'Нужно передать подруге щепотку семян, несколько бусин или записку, так чтобы по дороге ничего не высыпалось, а ни клея, ни скотча под рукой нет. Подойдёт квадрат бумаги, который запирается сам: его клапаны цепляются друг за друга по кругу, и, пока замок закрыт, конверт не раскроется. В этом уроке вы сложите два таких предмета, тато и квадратный конверт, и поймёте, почему замок по кругу надёжнее, чем кажется.',
      'You need to pass a friend a pinch of seeds, a few beads or a note so that nothing spills on the way, and there is neither glue nor tape at hand. A square of paper that locks itself will do: its flaps catch each other in a ring, and as long as the lock is closed, the envelope will not open. In this lesson you will fold two such things, a tato and a square envelope, and see why a lock in a ring is more reliable than it looks.',
      'hook',
    ),
    text(
      'what',
      'В Японии сложенную бумажную обёртку называют татогами. Так называют, например, обёртку из плотной бумаги, в которой хранят кимоно: её складывают втрое, а концы загибают так, чтобы содержимое не выпало. В оригами от этого слова произошло название [[origami.tato|тато]] — плоского кошелька или конверта, в котором клапаны лежат по кругу, каждый на соседнем, а последний заправлен под первый.\n\nУ такого [[origami.lock|замка]] нет верхнего клапана. Чтобы поднять любой клапан, нужно сначала освободить его край из-под соседнего, а тот, в свою очередь, прижат следующим. Поэтому тато раскрывают одним движением, повернув все клапаны сразу, а случайно, от встряски или в кармане, он не раскрывается. Тот же приём держит квадратный конверт: три угла загибают к центру, а четвёртый заправляют под первый.',
      'In Japan a folded paper wrapper is called tatōgami. One example is the wrapper of stiff paper in which a kimono is stored: it is folded in three and its ends are turned in so that the contents cannot fall out. In origami the word gave its name to the [[origami.tato|tato]], a flat purse or envelope whose flaps lie in a ring, each on the next, with the last tucked under the first.\n\nSuch a [[origami.lock|lock]] has no top flap. To lift any flap you first have to free its edge from under its neighbour, and that one is held down by the next. So a tato is opened with one movement that turns all the flaps at once, while it does not open by accident, from a shake or in a pocket. The same trick holds the square envelope: three corners are folded to the centre and the fourth is tucked under the first.',
    ),
    text(
      'envelope-intro',
      'Начните с конверта: в нём замок по кругу виден лучше всего, потому что у конверта всего четыре клапана и все они одинаковые. Сначала сложите на виртуальном листе первые три угла, а потом посмотрите в схеме, как заправляется четвёртый.',
      'Start with the envelope: the lock in a ring is easiest to see there, because an envelope has only four flaps and they are all alike. First fold the first three corners on the virtual sheet, then watch in the diagram how the fourth is tucked in.',
    ),
    foldTask('task-three', {
      id: 'origami.t.tato-three-corners',
      prompt: bi(
        'Загните долиной к центру листа левый нижний, правый нижний и правый верхний углы, по очереди. Четвёртый угол оставьте на месте.',
        'Valley-fold the lower left, lower right and upper right corners to the centre of the sheet, one after another. Leave the fourth corner where it is.',
      ),
      paper: { shape: 'square', front: 'paper.blue', back: 'paper.white' },
      start: { ops: [] },
      goal: {
        ops: [
          valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }),
          valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
          valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') }),
        ],
      },
      hints: [
        bi('Центр листа удобно отметить заранее: сложите лист по обеим диагоналям и разверните.', 'It helps to mark the centre first: fold the sheet along both diagonals and unfold.'),
        bi('Угол ложится точно в центр, если линия сгиба проходит через середины двух соседних сторон.', 'A corner lands exactly on the centre when the fold line passes through the midpoints of two neighbouring sides.'),
      ],
      allow: { mirror: true, rotate: true },
    }),
    howto(
      'player-howto',
      'Нажимайте «Дальше», пока конверт не дойдёт до последнего шага, и включите «Просвет» в меню «Ещё»: бумага станет полупрозрачной, и будет видно, как кончик четвёртого угла уходит под первый. Модель можно повернуть и посмотреть на неё сбоку, где видны слои.',
      'Press “Next” until the envelope reaches its last step, then switch on “X-ray” in the “More” menu: the paper becomes translucent, and you can see the tip of the fourth corner going under the first. You can turn the model and look at it from the side, where the layers show.',
    ),
    player('player-envelope', 'origami.model.envelope-square'),
    quiz('quiz-envelope', 'origami.q.tato-envelope'),
    text(
      'tato',
      'Тато устроен сложнее конверта: его клапаны не только загибают к центру, а поворачивают, и каждый следующий клапан ложится на предыдущий со сдвигом, так что сверху получается узор-вертушка. Зато тато складывает весь квадрат в плоский кошелёк, который открывается поворотом клапанов, а конверт закрывает только середину листа. Сложите его по схеме ниже. Самое трудное место — последний клапан: его край нужно провести под первый клапан, приподняв его ногтем, и только потом прогладить.',
      'A tato is more involved than the envelope: its flaps are not simply folded to the centre but turned, and each flap lies on the previous one with an offset, so a pinwheel pattern appears on top. In exchange, a tato folds the whole square into a flat purse that opens by turning the flaps, while the envelope only covers the middle of the sheet. Fold it from the diagram below. The hardest place is the last flap: its edge has to go under the first flap, which you lift with a fingernail, and only then is it creased.',
    ),
    player('player-tato', 'origami.model.tato'),
    {
      id: 'predict-tato',
      kind: 'widget',
      step: 'try',
      widget: 'fold.predict',
      props: { model: 'origami.model.tato', step: 5, prompt: bi('Это последний шаг тато: четвёртую часть складывают так, чтобы она легла на соседнюю и зашла под первую. Какой станет модель после него?', 'This is the last step of the tato: the fourth part is folded so that it lies on its neighbour and goes under the first. What will the model look like after it?') },
    },
    quiz('quiz-ring', 'origami.q.tato-ring'),
    photo('photo-tato', 'origami.model.tato'),
    { ...player('player-octagon', 'origami.model.tato-octagon', { mode: 'diagram' }), detail: true },
    {
      ...text(
        'letter',
        'Замок держит и конверт для письма. Лист A4 с самим письмом складывают в длинный конверт, острый клапан которого складывается как нос бумажного самолёта и заправляется под соседние слои, так что конверт держится закрытым без клея и наклейки. Здесь замок уже не по кругу, и держит его один клапан, заправленный глубоко под слои.',
        'A lock also holds the letter envelope. An A4 sheet with the letter on it is folded into a long envelope whose pointed flap is folded like the nose of a paper plane and tucked under the neighbouring layers, so the envelope stays shut without glue or a sticker. Here the lock is no longer a ring: one flap tucked deep under the layers holds it.',
      ),
      detail: true,
    },
    { ...player('player-letter', 'origami.model.envelope-letter', { mode: 'diagram' }), detail: true },
    { ...text('octagon', 'Тот же замок работает с любым числом клапанов. Восьмиугольное тато складывают из правильного восьмиугольника, и у него восемь клапанов вместо четырёх: узор сверху получается мельче, а замок по кругу держит так же.', 'The same lock works with any number of flaps. The octagonal tato is folded from a regular octagon and has eight flaps instead of four: the pattern on top is finer, and the lock in a ring holds in the same way.'), detail: true },
    callout(
      'summary',
      'note',
      'Тато и квадратный конверт держатся на замке по кругу: каждый клапан лежит на соседнем, а последний заправлен под первый, поэтому верхнего клапана, который можно поднять, нет. Конверт закрывает только середину листа, а тато складывает весь квадрат в плоский кошелёк.',
      'The tato and the square envelope hold on a lock in a ring: every flap lies on the next one and the last is tucked under the first, so there is no top flap that can be lifted. The envelope covers only the middle of the sheet, while the tato folds the whole square into a flat purse.',
      undefined,
      'review',
    ),
  ],
};
