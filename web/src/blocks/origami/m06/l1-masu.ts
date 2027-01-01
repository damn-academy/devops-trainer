// Lesson origami.masu «Масу и крышка к ней» (plan М6 п. 1): the traditional
// masu box, why it holds without glue, and why its lid is folded from a
// slightly larger sheet (living model origami.m06.lid-gap).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, Sources } from '../../../core/types';
import { valley } from '../../../engine/fold/ops';
import { O2 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { callout, foldTask, howto, live, mcq, options, photo, player, quiz, src, text } from '../m05/shared';
import { S6 } from './shared-extra';

const edgeMid = (a: ReturnType<typeof P.mid>, b: ReturnType<typeof P.mid>) => P.on(L.through(a, b), 0.5);

export const MASU_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.masu-lock',
    bi('Почему стенки масу не разваливаются, хотя клея в коробке нет?', 'Why do the walls of a masu not fall apart, although there is no glue in the box?'),
    options(
      [
        bi('Два уголка «блинчика» перегибают через торцевые стенки внутрь, и они прижимают ко дну загнутые углы соседних стенок.', 'Two corners of the blintz are folded over the end walls into the box, and they press the folded-in corners of the neighbouring walls to the floor.'),
        bi('Каждый уголок держит соседние слои, а его самого держит дно коробки, поэтому замок не раскрывается, пока коробку не развернут.', 'Each corner holds the neighbouring layers and is itself held by the floor, so the lock stays shut until the box is unfolded.'),
      ],
      [bi('Бумагу сминают так сильно, что складки сами держат форму.', 'The paper is creased so hard that the folds hold the shape by themselves.'), bi('Плотные складки помогают, но коробка из проглаженного листа без замка раскрывается, как только её отпускают.', 'Sharp creases help, but a creased sheet without a lock springs open as soon as you let go.')],
      [bi('Стенки держатся враспор, потому что дно меньше листа.', 'The walls stay up by pressing outwards, because the floor is smaller than the sheet.'), bi('Враспор держится перегородка внутри коробки, а самой коробке нужен замок из уголков.', 'A divider inside a box stays in place by pressing outwards; the box itself needs the lock of corners.')],
    ),
    ['origami.masu', 'origami.lock'],
  ),
  mcq(
    'origami.q.masu-lid',
    bi(
      'Вы сложили коробку и крышку из двух одинаковых квадратов по 15\u00a0см. Что произойдёт, когда вы попробуете надеть крышку?',
      'You folded a box and a lid from two identical 15 cm squares. What happens when you try to put the lid on?',
    ),
    options(
      [
        bi('Крышка не наденется или наденется, только если смять стенки.', 'The lid will not go on, or only if you squash the walls.'),
        bi('Расстояние между складками у обеих одинаковое, но слои стенок лежат внутри складок, поэтому крышка изнутри уже, чем коробка снаружи.', 'The distance between the creases is the same in both, but the wall layers lie inside the creases, so the lid is narrower inside than the box is outside.'),
      ],
      [bi('Крышка сядет плотно, потому что листы одинаковые.', 'The lid fits snugly, because the sheets are the same.'), bi('Одинаковые листы дают одинаковые складки, а толщину слоёв в стенках это не учитывает.', 'Identical sheets give identical creases, and that leaves out the thickness of the layers in the walls.')],
      [bi('Крышка наденется, но будет болтаться, потому что она выше коробки.', 'The lid goes on but wobbles, because it is taller than the box.'), bi('Высота крышки не влияет на то, насколько свободно она сидит: это решает ширина.', 'The height of the lid does not decide how loosely it sits: the width does.')],
    ),
    ['origami.box-lid-scaling'],
  ),
];

const sources: Sources = (() => {
  const s = src(['gilad-db']);
  return { en: [...s.en, S6['masu-measure-wiki']], ru: [...s.ru, S6['masu-measure-wiki']] };
})();

export const masu: Lesson = {
  id: 'origami.masu',
  block: 'origami',
  title: bi('Масу: коробка без клея и крышка к ней', 'The masu: a box without glue and its lid'),
  summary: bi(
    'Масу складывают из одного квадрата: «блинчик», складки к центру, стенки, замок из уголков. Крышку складывают так же, но из листа на несколько миллиметров больше, потому что стенки коробки толще одного слоя бумаги.',
    'A masu is folded from one square: a blintz, creases to the centre, walls, and a lock of corners. The lid is folded the same way from a sheet a few millimetres larger, because the walls of the box are thicker than one layer of paper.',
  ),
  introduces: ['origami.masu', 'origami.box-lid-scaling'],
  uses: ['origami.blintz-base', 'origami.precrease', 'origami.lock', 'origami.layer', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources,
  sections: [
    text(
      'hook',
      'На столе рассыпаны скрепки, кнопки и мелкие детали от конструктора, и каждая норовит закатиться под клавиатуру. За десять минут из квадрата бумаги со стороной 15\u00a0см можно сложить коробочку, в которой всё это будет лежать, а из второго квадрата чуть побольше — крышку к ней. Ни клея, ни ножниц не понадобится: коробка держится на замке, который бумага образует сама.\n\nЭта коробка называется масу. Так же в Японии называют квадратный деревянный короб, которым раньше отмеряли рис, а сегодня чаще пьют из него саке, и бумажная коробка на этот короб похожа. В этом уроке вы сложите масу, поймёте, на чём держится её замок, и подберёте лист для крышки так, чтобы она садилась плотно и не болталась.',
      'Paper clips, drawing pins and small toy parts are scattered over the desk, and each of them keeps rolling under the keyboard. In ten minutes, a 15 cm square of paper becomes a small box to keep them in, and a slightly larger square becomes its lid. You need neither glue nor scissors: the box holds on a lock that the paper forms by itself.\n\nThis box is called a masu. The same name belongs to the square wooden box once used in Japan to measure rice, and nowadays more often to drink sake from, and the paper box looks like it. In this lesson you will fold a masu, see what its lock rests on, and choose the sheet for a lid so that it fits snugly without wobbling.',
      'hook',
    ),
    text(
      'plan',
      'Масу складывается в четыре этапа, и каждый из них вы уже встречали. Сначала из квадрата делают [[origami.blintz-base|«блинчик»]]: все четыре угла сгибают к центру, и получается квадрат поменьше, повёрнутый на сорок пять градусов. Затем каждую сторону этого квадрата сгибают к центру и разгибают обратно: так появляются предварительные складки, по которым позже встанут стенки и ляжет дно. Потом два противоположных уголка «блинчика» раскрывают, а две другие стороны сгибают к центру ещё раз и поднимают — это первые две стенки. Последний этап превращает плоскую заготовку в коробку: углы стенок вдавливают внутрь по готовым складкам, а раскрытые уголки перегибают через оставшиеся две стенки и опускают на дно.\n\nНа этом последнем движении держится вся коробка. Уголок, перегнутый через стенку, прижимает ко дну загнутые углы соседних стенок, а сам он прижат этими углами и дном. Получается [[origami.lock|замок]], у которого нет начала и конца: каждая часть держит соседнюю и держится сама. Поэтому масу не раскрывается, пока её не развернут нарочно.',
      'A masu is folded in four stages, and you have met each of them before. First the square becomes a [[origami.blintz-base|blintz]]: all four corners are folded to the centre, giving a smaller square turned through forty-five degrees. Then each side of that square is folded to the centre and unfolded again: this adds the precreases along which the walls will stand and the floor will lie. Next, two opposite corners of the blintz are opened out, while the other two sides are folded to the centre again and raised as the first two walls. The last stage turns the flat blank into a box: the corners of the walls are pushed in along the existing creases, and the opened corners are folded over the remaining two walls and down onto the floor.\n\nThe whole box rests on this last move. A corner folded over a wall presses the folded-in corners of the neighbouring walls to the floor, and is itself pressed by those corners and the floor. The result is a [[origami.lock|lock]] with no beginning and no end: every part holds its neighbour and is held in turn. That is why a masu stays shut until it is unfolded on purpose.',
    ),
    howto(
      'player-howto',
      '«Дальше» складывает следующий шаг, «Назад» его отменяет. На последних шагах, где заготовка становится коробкой, поверните модель мышью или пальцем и посмотрите, куда уходят уголки. Если ваша коробка после шага выглядит иначе, чем эталон, ответьте «Нет, иначе»: откроются частые ошибки этого шага.',
      '“Next” folds the next step and “Back” undoes it. On the last steps, where the blank becomes a box, turn the model with the mouse or a finger and see where the corners go. If your box looks different from the reference after a step, answer “No, different”: the common mistakes of that step will open.',
    ),
    player('player-masu', 'origami.model.masu'),
    {
      id: 'predict-masu',
      kind: 'widget',
      step: 'try',
      widget: 'fold.predict',
      props: { model: 'origami.model.masu', step: 6, prompt: bi('Это последний шаг масу: стороны поднимают по готовым складкам, и заготовка становится коробкой. Какой станет модель после него?', 'This is the last step of the masu: the sides are raised along the ready creases, and the blank becomes a box. What will the model look like after it?') },
    },
    text(
      'walls-intro',
      'Самый ответственный момент в масу — складки стенок. Если сторона «блинчика» ляжет не точно на центр, дно выйдет прямоугольным, а стенки разной высоты, и замок перестанет сходиться. Сложите эти складки сами на виртуальном листе: так вы увидите, к какой точке тянуть край.',
      'The most important moment in a masu is the creases of the walls. If a side of the blintz does not land exactly on the centre, the floor comes out rectangular, the walls differ in height, and the lock no longer closes. Fold these creases yourself on the virtual sheet: this shows you to which point the edge has to go.',
    ),
    foldTask('task-walls', {
      id: 'origami.t.masu-walls',
      prompt: bi(
        'Перед вами «блинчик». Сложите долиной правую нижнюю сторону к центру листа, а затем левую верхнюю сторону к центру. Обе складки проходят через все слои.',
        'Here is a blintz. Valley-fold the lower right side to the centre of the sheet, then the upper left side to the centre. Both folds go through all the layers.',
      ),
      paper: { shape: 'square', front: 'paper.crimson', back: 'paper.white' },
      start: { model: 'origami.base.blintz', step: 4 },
      goal: {
        ops: [
          valley({ line: O2(edgeMid(P.mid('bottom'), P.mid('right')), P.center()), moving: P.now(0.72, 0.3) }),
          valley({ line: O2(edgeMid(P.mid('top'), P.mid('left')), P.center()), moving: P.now(0.28, 0.7) }),
        ],
      },
      hints: [
        bi('Центр листа — точка, в которой сходятся все четыре уголка «блинчика».', 'The centre of the sheet is the point where all four corners of the blintz meet.'),
        bi('Тяните середину стороны «блинчика» к этой точке: тогда сторона ляжет вдоль линии, которая проходит через центр.', 'Pull the middle of the blintz side to that point: then the side lies along a line through the centre.'),
      ],
      allow: { mirror: true, rotate: true },
    }),
    quiz('quiz-lock', 'origami.q.masu-lock'),
    text(
      'lid-why',
      'Теперь займёмся крышкой. Её складывают точно так же, как коробку, и она тоже получается масу, только перевёрнутой. Если взять для неё такой же лист, крышка не наденется. Дело в том, что стенка масу — это не один слой бумаги, а несколько: края «блинчика», сложенные пополам, и уголки, перегнутые внутрь. Все эти слои лежат по внутреннюю сторону складок. Поэтому коробка снаружи такой же ширины, как расстояние между её складками, а крышка внутри уже этого расстояния на две толщины стенки. Чтобы крышка налезла, [[origami.box-lid-scaling|её лист берут чуть больше]]. Насколько больше, зависит от размера коробки, от толщины бумаги и от того, сколько слоёв в стенке, и это удобнее всего увидеть на модели.',
      'Now for the lid. It is folded exactly like the box and also comes out as a masu, only upside down. If you take the same sheet for it, the lid will not go on. The wall of a masu is not one layer of paper but several: the edges of the blintz folded in half and the corners folded inside. All of these layers lie on the inner side of the creases. So the box is as wide on the outside as the distance between its creases, and the lid is narrower on the inside than that distance by two wall thicknesses. To make the lid fit, [[origami.box-lid-scaling|its sheet is taken slightly larger]]. How much larger depends on the size of the box, the thickness of the paper and the number of layers in a wall, and the model shows it best.',
      'explain',
    ),
    text(
      'lid-look-intro',
      'Модель ниже показывает коробку и надетую на неё крышку в разрезе, как если бы их распилили посередине. Коробка нарисована цветом крафтовой бумаги, крышка — полупрозрачным красным поверх неё. Зелёная черта слева — зазор между внутренней стороной крышки и внешней стороной коробки; если она красная, крышка уже коробки и не наденется. Под рисунком модель пишет ширину коробки снаружи, ширину крышки внутри, зазор и самую маленькую прибавку к листу крышки, при которой она ещё налезает.',
      'The model below shows the box and the lid on it in cross-section, as if both were sawn through the middle. The box is drawn in the colour of kraft paper, the lid in translucent red over it. The green bar on the left is the gap between the inside of the lid and the outside of the box; when it turns red, the lid is narrower than the box and will not go on. Under the picture the model gives the outer width of the box, the inner width of the lid, the gap, and the smallest extra size of the lid sheet at which it still fits.',
      'look',
    ),
    live(
      'lid-gap',
      'origami.m06.lid-gap',
      bi(
        'Начните с ползунка «На сколько лист крышки больше»: поставьте его на ноль и посмотрите, на сколько миллиметров крышка уже коробки. Затем увеличивайте прибавку, пока надпись не скажет, что крышка садится плотно. После этого поменяйте толщину бумаги и число слоёв в стенке: толстая бумага требует большей прибавки. Числа под рисунком пересчитываются сразу.',
        'Start with the slider “How much larger the lid sheet is”: set it to zero and see by how many millimetres the lid is narrower than the box. Then increase the extra size until the caption says the lid fits snugly. After that, change the paper thickness and the number of layers in a wall: thick paper needs a larger extra size. The numbers under the picture update at once.',
      ),
      { sheetCm: 15, extraMm: 0, thicknessMm: 0.1, layers: 4 },
    ),
    text(
      'lid-after',
      'Для коробки из листа 15\u00a0см на обычной бумаге толщиной около десятой доли миллиметра модель даёт зазор в полмиллиметра с каждой стороны, когда лист крышки больше на 5\u00a0мм. Толщину своей бумаги легко узнать без микрометра: если пачка из 500 листов толщиной 5\u00a0см, один лист толщиной 0,1\u00a0мм. Перед тем как резать лист для крышки, измерьте свою бумагу, поставьте её толщину в модели и прибавьте к стороне квадрата столько, сколько модель покажет для плотной посадки.',
      'For a box from a 15 cm sheet of ordinary paper about a tenth of a millimetre thick, the model gives a gap of half a millimetre on each side when the lid sheet is 5 mm larger. You can find the thickness of your paper without a micrometer: if a pack of 500 sheets is 5 cm thick, one sheet is 0.1 mm. Before you cut the sheet for the lid, measure your paper, set its thickness in the model and add to the side of the square as much as the model shows for a snug fit.',
    ),
    player('player-lid', 'origami.model.masu-with-lid', { mode: 'diagram' }),
    quiz('quiz-lid', 'origami.q.masu-lid'),
    photo('photo-masu', 'origami.model.masu'),
    callout(
      'summary',
      'note',
      'Масу складывают из «блинчика»: стороны сгибают к центру, поднимают стенки и запирают их уголками, которые перегибают через торцевые стенки на дно. Замок держится потому, что каждая его часть прижимает соседнюю. Крышка — та же масу из листа на несколько миллиметров больше, и прибавка тем больше, чем толще бумага и чем больше слоёв в стенке. В следующем уроке вы выведете, какой лист нужен для коробки заданного размера.',
      'A masu is folded from a blintz: the sides are folded to the centre, the walls are raised and locked with the corners folded over the end walls onto the floor. The lock holds because each of its parts presses on the next. The lid is the same masu from a sheet a few millimetres larger, and the extra size grows with the thickness of the paper and the number of layers in a wall. In the next lesson you will work out which sheet a box of a given size needs.',
      undefined,
      'review',
    ),
  ],
};
