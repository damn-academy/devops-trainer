// Lesson origami.planes «Самолёты» (plan §7, М7 п. 4): the centre of gravity
// and the centre of pressure, stability and trim, the elevators of a paper
// plane; the living model «Аэродинамическая труба». Physics from the NASA
// Glenn Beginner's Guide to Aeronautics (centre of gravity, centre of
// pressure, rocket stability, trimmed aircraft). The dart task's reference
// solution was folded in the P3 shim (les7/tasks.ts, task-dart).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O5 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { callout, foldTask, howto, live, mcq, options, player, quiz, text } from '../m05/shared';
import { src7 } from './shared-extra';
import { no, pick, yes } from '../pick-kit';
import type { Pic } from '../pick-kit';
import type { Op } from '../../../engine/fold/types';

// The A4 sheet of the dart task, with its centre crease, folded three ways for the question after the task.
const axis = foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' });
const a4 = (list: Op[]): Pic => ({ ops: [axis, ...list], as: 'state', paper: { shape: 'a4', front: 'paper.white', back: 'paper.white' } });
const noseTop = valley({ line: O5(P.corner('tr'), L.crease('axis'), P.mid('right'), 1), moving: P.corner('tr') });
const noseBottom = valley({ line: O5(P.corner('br'), L.crease('axis'), P.mid('right'), 0), moving: P.corner('br') });

export const PLANES_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m07-dive',
    bi('Самолёт после броска сразу пикирует в пол. Крылья ровные, нос не помят. Что исправить?', 'Right after the throw the plane dives into the floor. The wings are even and the nose is not crushed. What should you fix?'),
    options(
      [bi('Слегка отогнуть вверх задние края крыльев.', 'Bend the trailing edges of the wings up slightly.'), bi('Отогнутые вверх задние края работают рулями высоты: воздух давит на них сверху, хвост опускается, а нос поднимается.', 'Trailing edges bent up work as elevators: the air presses on them from above, the tail goes down and the nose goes up.')],
      [bi('Добавить скрепку на нос, чтобы самолёт стал тяжелее спереди.', 'Add a paper clip to the nose to make the plane heavier in front.'), bi('Скрепка сдвинет центр тяжести ещё дальше вперёд, и нос перевесит сильнее: самолёт будет пикировать круче.', 'A clip moves the centre of gravity even farther forward, and the nose gets heavier still: the plane will dive more steeply.')],
      [bi('Бросать сильнее.', 'Throw harder.'), bi('Сильный бросок даёт только большую скорость; самолёт, который не сбалансирован, всё равно опустит нос, только быстрее.', 'A harder throw only gives more speed; a plane that is not trimmed will still drop its nose, just faster.')],
    ),
    ['origami.paper-airplane-cg'],
  ),
  mcq(
    'origami.q.m07-stall',
    bi('Самолёт взмывает, теряет скорость, клюёт носом и снова взмывает. Рули высоты отогнуты вверх на пять миллиметров. Что сделать?', 'The plane shoots up, loses speed, drops its nose and shoots up again. The elevators are bent up by five millimetres. What should you do?'),
    options(
      [bi('Вернуть задние края крыльев ближе к прямому положению.', 'Bring the trailing edges of the wings back towards straight.'), bi('Рули высоты задирают нос слишком сильно; уменьшите отгиб, или добавьте груз в нос, чтобы его уравновесить.', 'The elevators lift the nose too much; reduce the bend, or add weight to the nose to balance it.')],
      [bi('Отогнуть рули ещё выше.', 'Bend the elevators up even more.'), bi('Ещё больший отгиб задерёт нос сильнее, и самолёт будет терять скорость и сваливаться ещё резче.', 'An even bigger bend lifts the nose more, and the plane will lose speed and stall even more sharply.')],
      [bi('Срезать кончики крыльев.', 'Cut off the wing tips.'), bi('Площадь крыльев здесь не причина: волну даёт баланс между носом и рулями высоты.', 'Wing area is not the cause here: the wave comes from the balance between the nose and the elevators.')],
    ),
    ['origami.paper-airplane-cg'],
  ),
];

export const planes: Lesson = {
  id: 'origami.planes',
  block: 'origami',
  title: bi('Самолёты: центр тяжести, центр давления и рули высоты', 'Planes: the centre of gravity, the centre of pressure and the elevators'),
  summary: bi(
    'Бумажный самолёт летит устойчиво, когда центр давления лежит позади центра тяжести, и ровно, когда рули высоты уравновешивают нос. Пикирование лечат отгибом задних краёв крыльев вверх, а волны со сваливанием — уменьшением этого отгиба или грузом в носу.',
    'A paper plane flies stably when the centre of pressure lies behind the centre of gravity, and steadily when the elevators balance the nose. A dive is cured by bending the trailing edges of the wings up, and waves with stalls by reducing that bend or by weight in the nose.',
  ),
  introduces: ['origami.paper-airplane-cg'],
  uses: ['origami.action-model', 'origami.valley', 'origami.mountain', 'origami.precrease', 'origami.landmark'],
  tier: 'core',
  minutes: 35,
  sources: src7(['nasa-cg', 'nasa-cp', 'nasa-rocket-stability', 'nasa-trim', 'paper-plane-wiki'], ['nasa-cg', 'nasa-cp', 'nasa-rocket-stability', 'nasa-trim', 'ru-paper-plane-wiki']),
  sections: [
    text(
      'hook',
      'Вы сложили самолёт по всем правилам, бросаете его, а он втыкается носом в пол в двух шагах от вас. Вы бросаете второй раз сильнее, и он делает то же самое, только быстрее. Дело не в силе броска и не в бумаге, а в том, как вес самолёта расположен относительно силы, с которой на крылья давит воздух. Этот урок объясняет, что происходит с самолётом в полёте, и учит исправлять его двумя движениями пальцев.',
      'You folded the plane by the book, you throw it, and it sticks its nose into the floor two steps away. You throw it a second time, harder, and it does the same, only faster. The cause is neither the throw nor the paper but how the plane’s weight is placed relative to the force with which the air presses on the wings. This lesson explains what happens to a plane in flight and teaches you to fix it with two movements of your fingers.',
      'hook',
    ),
    text(
      'two-points',
      'На летящий самолёт действуют две силы, о которых нужно знать. Первая — вес. Он распределён по всей бумаге, но для расчётов его считают приложенным в одной точке, которая называется центром тяжести: это среднее положение веса самолёта. Если положить сложенный самолёт на палец так, чтобы он не падал ни вперёд, ни назад, палец окажется под центром тяжести.\n\nВторая сила — давление воздуха на крылья и корпус. Оно тоже распределено по всей поверхности, и его тоже считают приложенным в одной точке, которая называется центром давления. Вместе эти две точки составляют понятие, которое в курсе называется [[origami.paper-airplane-cg|центр тяжести и центр давления]].\n\nВ полёте самолёт поворачивается вокруг своего центра тяжести. Если центр давления лежит позади центра тяжести, то при случайном подъёме носа воздух сильнее давит на заднюю часть и поворачивает нос обратно, к направлению полёта. Такой самолёт устойчив. Если же центр давления лежит впереди центра тяжести, любой случайный наклон носа только растёт, и самолёт кувыркается. Ракетчики добиваются устойчивости тем же способом: если ракета неустойчива, ей утяжеляют нос, чтобы центр тяжести ушёл вперёд. Бумажному самолёту для того же надевают на нос скрепку.',
      'Two forces act on a flying plane that you need to know about. The first is weight. It is spread over all of the paper, but for calculations it is taken to act at one point, called the centre of gravity: the average location of the plane’s weight. If you balance the folded plane on a finger so that it tips neither forwards nor backwards, the finger is under the centre of gravity.\n\nThe second force is the pressure of the air on the wings and the body. It is also spread over the whole surface, and it is also taken to act at one point, called the centre of pressure. Together these two points make up the concept the course calls the [[origami.paper-airplane-cg|centre of gravity and centre of pressure]].\n\nIn flight a plane turns about its centre of gravity. If the centre of pressure lies behind the centre of gravity, then when the nose rises by chance, the air presses harder on the rear part and turns the nose back towards the direction of flight. Such a plane is stable. If the centre of pressure lies ahead of the centre of gravity, any chance tilt of the nose only grows, and the plane tumbles. Rocket builders get stability the same way: if a rocket is unstable, they add weight to its nose so that the centre of gravity moves forward. For the same purpose a paper plane gets a paper clip on its nose.',
    ),
    text(
      'trim',
      'Устойчивость ещё не значит ровный полёт. Устойчивый самолёт с тяжёлым носом летит носом вниз и пикирует. Чтобы он летел ровно, нужно, чтобы он вообще не поворачивался вокруг центра тяжести; инженеры называют такой самолёт сбалансированным. На настоящем самолёте баланс держит горизонтальное оперение с рулём высоты: на него тоже действует сила воздуха, и её можно менять.\n\nУ бумажного самолёта рулями высоты служат задние края крыльев. Если отогнуть их чуть вверх, воздух давит на них сверху, хвост опускается, а нос поднимается. Если отогнуть вниз, нос опускается. Поэтому самолёт, который пикирует, лечат отгибом задних краёв вверх на два-три миллиметра. Самолёт, который взмывает, теряет скорость, клюёт носом и снова взмывает, наоборот, перебалансирован: рули задирают нос слишком сильно, и их отгиб нужно уменьшить или добавить груз в нос.',
      'Stability does not yet mean steady flight. A stable plane with a heavy nose flies nose down and dives. To fly steadily it must not turn about its centre of gravity at all; engineers call such a plane trimmed. On a real aircraft the balance is kept by the horizontal tail with its elevator: the air acts on it too, and that force can be varied.\n\nOn a paper plane the trailing edges of the wings serve as elevators. If you bend them up slightly, the air presses on them from above, the tail goes down and the nose goes up. If you bend them down, the nose goes down. So a plane that dives is cured by bending the trailing edges up by two or three millimetres. A plane that shoots up, loses speed, drops its nose and shoots up again is the opposite case: the elevators lift the nose too much, and their bend has to be reduced or weight added to the nose.',
    ),
    howto(
      'tunnel-howto',
      'Модель ниже — качественная аэродинамическая труба: она показывает, какой режим полёта получится, но не рассчитывает точную дальность. Первым ползунком задайте груз в носу, вторым — отгиб задних краёв крыльев, и нажмите «Бросить самолёт». Справа вверху нарисован самолёт сбоку: красная точка — центр тяжести, синий кружок — центр давления. Пунктир показывает путь самолёта от точки броска до пола, а подпись под ним называет режим полёта и объясняет, почему он такой. Начните с груза «груза нет, центр тяжести позади центра давления» и посмотрите, что будет, затем добейтесь ровного планирования.',
      'The model below is a qualitative wind tunnel: it shows which flight regime you get but does not compute the exact distance. Set the weight in the nose with the first slider and the bend of the trailing edges with the second, and press «Throw the plane». At the top right the plane is drawn from the side: the red dot is the centre of gravity and the blue circle the centre of pressure. The dashed line shows the plane’s path from the launch point to the floor, and the caption under it names the flight regime and explains why it happens. Start with «no weight, the centre of gravity is behind the centre of pressure» and see what happens, then get a steady glide.',
    ),
    live('tunnel', 'origami.m07.wind-tunnel', bi('Меняйте груз в носу и рули высоты и бросайте самолёт.', 'Change the nose weight and the elevators and throw the plane.')),
    text(
      'after-tunnel',
      'Режимы, которые вы видели в модели, у настоящего самолёта узнают по полёту. Если он пикирует, нужно отогнуть рули вверх. Если он волнами взмывает и сваливается, нужно опустить рули или добавить груз в нос. Если он кувыркается сразу после броска, центр тяжести слишком далеко сзади, и поможет скрепка на носу. Запомните эти три случая: они понадобятся сразу после того, как вы сложите первый самолёт.',
      'The regimes you saw in the model are recognised in a real plane by how it flies. If it dives, bend the elevators up. If it shoots up and stalls in waves, lower the elevators or add weight to the nose. If it tumbles right after the throw, the centre of gravity is too far back, and a paper clip on the nose will help. Remember these three cases: you will need them as soon as you fold your first plane.',
    ),
    text(
      'try-dart-intro',
      'Начнём со «стрелы», самого известного бумажного самолёта. Её нос получается из двух углов листа, которые загибают к средней складке. На виртуальном листе A4 средняя складка уже сделана; загните оба правых угла так, чтобы они легли на неё, а линии сгиба прошли через середину правого края.',
      'We start with the dart, the best-known paper plane. Its nose is made from two corners of the sheet folded to the centre crease. On the virtual A4 sheet the centre crease is already made; fold both right corners so that they lie on it while the fold lines pass through the middle of the right edge.',
      'try',
    ),
    foldTask('task-dart', {
      id: 'origami.m07.task-dart',
      prompt: bi('Загните правый верхний и правый нижний углы к средней складке так, чтобы линии сгиба прошли через середину правого края.', 'Fold the top right and bottom right corners to the centre crease so that the fold lines pass through the middle of the right edge.'),
      paper: { shape: 'a4', front: 'paper.white', back: 'paper.white' },
      start: { ops: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' })] },
      goal: {
        ops: [
          valley({ line: O5(P.corner('tr'), L.crease('axis'), P.mid('right'), 1), moving: P.corner('tr') }),
          valley({ line: O5(P.corner('br'), L.crease('axis'), P.mid('right'), 0), moving: P.corner('br') }),
        ],
      },
      hints: [
        bi('Перетащите правый верхний угол на среднюю складку, удерживая линию сгиба на середине правого края.', 'Drag the top right corner onto the centre crease while keeping the fold line on the middle of the right edge.'),
        bi('Угол должен лечь на складку на расстоянии половины ширины листа от правого края.', 'The corner should land on the crease half the sheet’s width away from the right edge.'),
      ],
    }),
    player('dart', 'origami.model.plane-dart'),
    text(
      'glider',
      'Планер устроен иначе, чем «стрела»: у него широкие крылья и тупой нос. Его бросают не резко, а плавно, почти горизонтально, и он не мчится, а медленно планирует. Журавль-планёр — модель курса, в которой журавль летит на собственных крыльях. Баланс у обоих настраивают так же, как у «стрелы»: рулями высоты на задних краях крыльев и, если нужно, скрепкой на носу.',
      'The glider is built differently from the dart: it has wide wings and a blunt nose. You throw it not hard but smoothly, almost level, and instead of rushing it glides slowly. The crane glider is a course model in which a crane flies on its own wings. Both are trimmed the same way as the dart: with elevators on the trailing edges of the wings and, if needed, a paper clip on the nose.',
    ),
    player('glider-player', 'origami.model.plane-glider', { mode: 'diagram' }),
    player('crane-glider', 'origami.model.crane-glider', { mode: 'diagram' }),
    callout(
      'test-flight',
      'why',
      'Испытывайте самолёт в помещении без сквозняка и бросайте каждый раз одинаково, с одной высоты и с одной силой. Меняйте за один раз только одно: отгиб рулей или груз в носу. Иначе вы не узнаете, какое из изменений помогло.',
      'Test the plane indoors without a draught and throw it the same way every time, from the same height and with the same force. Change only one thing at a time: the elevator bend or the nose weight. Otherwise you will not know what helped.',
      bi('Как испытывать самолёт', 'How to test a plane'),
      'practice',
    ),
    quiz('quiz-planes', 'origami.q.m07-dive', 'origami.q.m07-stall'),
    pick('exit-dart-nose', {
      prompt: bi('На какой картинке нос «стрелы» сложен так, как в задании выше?', 'In which picture is the nose of the dart folded as in the task above?'),
      options: [
        yes({ pic: a4([noseTop, noseBottom]) }, bi('Оба правых угла лежат на средней складке, а линии сгиба сходятся в середине правого края: нос получился острым и симметричным.', 'Both right corners lie on the centre crease, and the fold lines meet at the middle of the right edge: the nose is sharp and symmetric.')),
        no({ pic: a4([noseTop]) }, bi('Загнут только верхний угол. С одним загнутым углом самолёт несимметричен и в полёте заваливается набок.', 'Only the top corner is folded. With one corner folded the plane is not symmetric and rolls onto its side in flight.')),
        no({ pic: a4([valley({ line: O1(P.mid('right'), P.frac('top', 3, 4)), moving: P.corner('tr') }), valley({ line: O1(P.mid('right'), P.frac('bottom', 3, 4)), moving: P.corner('br') })]) }, bi('Линии сгиба проходят через середину правого края, но углы не доходят до средней складки, и нос получился шире, чем нужно. Каждый угол нужно положить точно на складку.', 'The fold lines pass through the middle of the right edge, but the corners stop short of the centre crease, and the nose came out too wide. Each corner has to lie exactly on the crease.')),
      ],
    }),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Самолёт поворачивается вокруг центра тяжести. Он устойчив, когда центр давления лежит позади центра тяжести, и летит ровно, когда сбалансирован, то есть не поворачивается вовсе. Пикирование исправляют отгибом задних краёв крыльев вверх, волны со сваливанием — уменьшением отгиба или грузом в носу, кувырки — скрепкой на носу.',
        'A plane turns about its centre of gravity. It is stable when the centre of pressure lies behind the centre of gravity, and it flies steadily when it is trimmed, that is, when it does not turn at all. A dive is fixed by bending the trailing edges of the wings up, waves with stalls by reducing the bend or adding weight to the nose, and tumbling by a paper clip on the nose.',
      ),
    },
  ],
};
