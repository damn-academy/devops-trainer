// Lesson origami.dividers «Перегородки и коробка-органайзер» (plan М6 п. 4):
// the cross divider from a waterbomb base whose square equals the masu floor
// (catalogue model origami.model.masu-with-divider: the box and the divider
// standing in it, from two sheets), and the desk organiser.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { callout, foldTask, mcq, options, player, quiz, src, text } from '../m05/shared';

export const DIVIDERS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.divider-sheet',
    bi('Масу сложена из листа 15\u00a0см. Квадрат какого размера взять для перегородки-крестовины?', 'A masu is folded from a 15 cm sheet. What size of square do you take for the cross divider?'),
    options(
      [
        bi('Около 5,3\u00a0см, как сторона дна коробки.', 'About 5.3 cm, the side of the box floor.'),
        bi('«Водяная бомбочка» из квадрата b в центре высотой b/2, а середины сторон квадрата отстоят от центра тоже на b/2. Если b равно стороне дна, перегородка достаёт до края коробки и упирается в стенки.', 'A waterbomb base from a square b is b/2 high at the centre, and the midpoints of the square’s sides are also b/2 from the centre. When b equals the side of the floor, the divider reaches the rim and touches the walls.'),
      ],
      [bi('15\u00a0см, такой же лист, из которого сложена сама коробка.', '15 cm, the same sheet the box itself was folded from.'), bi('Из такого листа выйдет «водяная бомбочка» почти втрое шире дна, и в коробку она не войдёт.', 'Such a sheet gives a waterbomb base almost three times wider than the floor, and it will not go into the box.')],
      [bi('2,65\u00a0см, как высота стенки.', '2.65 cm, the height of the wall.'), bi('Перегородка выйдет вдвое ниже стенки и вдвое уже дна, и её клапаны не дотянутся до стенок.', 'The divider comes out half as high as the wall and half as wide as the floor, and its flaps will not reach the walls.')],
    ),
    ['origami.divider', 'origami.box-size-formula'],
  ),
  mcq(
    'origami.q.divider-tight',
    bi(
      'Вы сложили масу и перегородку из плотной бумаги, и перегородка не встаёт на дно: клапаны упираются в стенки раньше, чем она опускается. Что сделать?',
      'You folded a masu and a divider from thick paper, and the divider will not sit on the floor: its flaps hit the walls before it goes down. What do you do?',
    ),
    options(
      [bi('Сложить перегородку заново из квадрата на миллиметр-другой меньше.', 'Fold the divider again from a square a millimetre or two smaller.'), bi('Это та же задача, что с крышкой, только наоборот: стенки из нескольких слоёв плотной бумаги делают дно внутри уже, чем расчётная сторона дна.', 'This is the lid problem the other way round: walls of several layers of thick paper make the floor inside narrower than its calculated side.')],
      [bi('Вдавить перегородку силой.', 'Force the divider in.'), bi('Перегородка сомнёт стенки коробки изнутри, и замок масу может раскрыться.', 'The divider will crush the box walls from the inside, and the masu lock may open.')],
      [bi('Сложить перегородку из квадрата побольше, чтобы она стала устойчивее.', 'Fold the divider from a larger square so that it is steadier.'), bi('Бо́льшая перегородка ещё сильнее упрётся в стенки и не войдёт совсем.', 'A larger divider presses on the walls even harder and does not go in at all.')],
    ),
    ['origami.divider', 'origami.box-lid-scaling'],
  ),
];

export const dividers: Lesson = {
  id: 'origami.dividers',
  block: 'origami',
  title: bi('Перегородки и коробка-органайзер', 'Dividers and an organiser box'),
  summary: bi(
    'Перегородку-крестовину складывают из «водяной бомбочки», а сторону её квадрата берут равной стороне дна масу: тогда перегородка в центре достаёт до края коробки, а её клапаны упираются в стенки. Несколько коробок с перегородками и стаканчик вместе дают органайзер для стола.',
    'The cross divider is folded from a waterbomb base, and the side of its square equals the side of the masu floor: then the divider reaches the rim at the centre and its flaps touch the walls. Several boxes with dividers and a cup together make a desk organiser.',
  ),
  introduces: ['origami.divider'],
  uses: ['origami.masu', 'origami.box-lid-scaling', 'origami.box-size-formula', 'origami.waterbomb-base', 'origami.precrease', 'origami.flap'],
  tier: 'core',
  minutes: 25,
  sources: src(['gilad-db']),
  sections: [
    text(
      'hook',
      'Вы сложили масу для мелочей, и через неделю в ней перемешались пуговицы, бусины и булавки: чтобы найти одну булавку, приходится высыпать всё. Коробке не хватает отделений. Их дают перегородки, то есть отдельные сложенные вставки, которые делят коробку на части и держатся без клея.',
      'You folded a masu for small things, and a week later the buttons, beads and pins in it are all mixed up: to find one pin you have to tip everything out. The box needs compartments. Dividers give them: separate folded inserts that split the box into parts and stay in place without glue.',
      'hook',
    ),
    text(
      'idea',
      'Самая простая [[origami.divider|перегородка]] для масу — крестовина из [[origami.waterbomb-base|«водяной бомбочки»]]. Её четыре клапана разводят под прямым углом, и они делят дно на четыре отделения. Остаётся подобрать лист, и здесь снова помогает геометрия из урока о размере коробки.\n\n«Водяная бомбочка» из квадрата со стороной b — это треугольник, вершина которого в центре листа поднимается на высоту b/2. Если раскрыть клапаны крестом, середины сторон исходного квадрата отойдут от центра тоже на b/2. Высота стенки обычной масу равна половине дна, поэтому, если взять b равным стороне дна, перегородка в центре достанет до края коробки, а её клапаны дотянутся до середин стенок. Для коробки из листа 15\u00a0см это квадрат со стороной 5,3\u00a0см, то есть примерно треть листа коробки.\n\nНа плотной бумаге расчёт нужно поправить так же, как для крышки, только в обратную сторону. Стенки коробки состоят из нескольких слоёв, и дно внутри получается чуть уже, чем расчётная сторона дна. Если перегородка упирается в стенки и не встаёт на дно, её складывают заново из квадрата на миллиметр-другой меньше, а не вдавливают силой: перегородка, которую вдавили, сминает стенки изнутри и может раскрыть замок масу.',
      'The simplest [[origami.divider|divider]] for a masu is a cross from a [[origami.waterbomb-base|waterbomb base]]. Its four flaps are spread at right angles, and they split the floor into four compartments. What is left is choosing the sheet, and the geometry of the box size lesson helps again.\n\nA waterbomb base from a square of side b is a triangle whose apex, at the centre of the sheet, rises to a height of b/2. When the flaps are spread into a cross, the midpoints of the original square’s sides also end up b/2 from the centre. The wall of an ordinary masu is half the floor high, so if b equals the side of the floor, the divider reaches the rim at the centre and its flaps reach the middle of the walls. For a box from a 15 cm sheet this is a square of side 5.3 cm, about a third of the box sheet.\n\nWith thick paper the calculation needs the same correction as for the lid, only in the other direction. The box walls are made of several layers, and the floor inside comes out slightly narrower than its calculated side. If the divider hits the walls and will not sit on the floor, it is folded again from a square a millimetre or two smaller instead of being forced in: a divider that has been forced in crushes the walls from the inside and can open the masu lock.',
    ),
    quiz('quiz-sheet', 'origami.q.divider-sheet'),
    text(
      'task-intro',
      'Самый важный шаг перегородки — сборка «водяной бомбочки» по готовым складкам. На виртуальном листе уже проложены две диагонали-долины и две средние линии-горы. Сведите середины двух противоположных сторон вниз, друг к другу, и лист сложится в треугольник.',
      'The key step of the divider is collapsing the waterbomb base along the existing creases. The virtual sheet already has two valley diagonals and two mountain middle lines. Bring the midpoints of two opposite sides down towards each other, and the sheet folds into a triangle.',
    ),
    foldTask('task-collapse', {
      id: 'origami.t.divider-collapse',
      prompt: bi(
        'Сложите из листа с готовыми складками базовую форму «водяная бомбочка»: треугольник, у которого центр листа на вершине, а углы листа в нижних углах.',
        'Collapse the precreased sheet into the waterbomb base: a triangle with the centre of the sheet at the apex and the corners of the sheet at the bottom corners.',
      ),
      paper: { shape: 'square', front: 'paper.gold', back: 'paper.white' },
      start: { model: 'origami.base.waterbomb', step: 3 },
      goal: { model: 'origami.base.waterbomb', step: 4 },
      hints: [
        bi('Средние линии — горы, поэтому середины сторон уходят внутрь, а диагонали-долины выходят наружу.', 'The middle lines are mountains, so the midpoints of the sides go inwards, while the valley diagonals come outwards.'),
        bi('Если получился квадрат, а не треугольник, это «предварительная» форма: переверните лист и сводите середины сторон, а не углы.', 'If you get a square rather than a triangle, that is the preliminary base: turn the sheet over and bring together the midpoints of the sides, not the corners.'),
      ],
      allow: { mirror: true, rotate: true, turnOver: true },
    }),
    text(
      'divider-intro',
      'Плеер ниже складывает обе части из двух листов: сначала масу из листа 15\u00a0см, потом крестовину из квадрата со стороной 5,3\u00a0см, и в конце ставит крестовину в коробку, так что видно, как клапаны упираются в стенки.',
      'The player below folds both parts from two sheets: first the masu from a 15\u00a0cm sheet, then the cross from a square with a 5.3\u00a0cm side, and at the end it stands the cross in the box, so you can see the flaps touch the walls.',
    ),
    player('player-divider', 'origami.model.masu-with-divider'),
    text(
      'organiser',
      'Из масу, перегородок и стаканчиков собирают органайзер для стола. Удобно начать с одной большой масу и поставить в неё перегородку, а для карандашей сложить отдельный стаканчик из листа A4. Все размеры считаются по формуле из урока о размере коробки. Если вы хотите, чтобы четыре маленькие масу встали в большую двумя рядами по две, дно большой масу должно быть вдвое шире маленькой коробки и ещё немного на толщину стенок, а лист для неё считают по формуле S = √2 · (b + 2h) с нужной высотой.',
      'Masu boxes, dividers and cups make a desk organiser. It is convenient to start with one large masu, put a divider into it, and fold a separate cup for pencils from an A4 sheet. All sizes come from the formula of the box size lesson. If you want four small masu boxes to stand in a large one in two rows of two, the floor of the large masu must be twice as wide as a small box plus a little for the thickness of the walls, and its sheet is worked out with S = √2 · (b + 2h) for the height you need.',
    ),
    player('player-cup', 'origami.model.pencil-cup', { mode: 'diagram' }),
    quiz('quiz-tight', 'origami.q.divider-tight'),
    callout(
      'summary',
      'note',
      'Перегородку-крестовину складывают из «водяной бомбочки», а сторону её квадрата берут равной стороне дна масу, то есть примерно трети листа коробки: тогда перегородка достаёт до края и упирается в стенки. На плотной бумаге квадрат перегородки уменьшают на миллиметр-другой. Из коробок, перегородок и стаканчиков, рассчитанных по одной формуле, собирают органайзер.',
      'The cross divider is folded from a waterbomb base, and the side of its square equals the side of the masu floor, about a third of the box sheet: then the divider reaches the rim and touches the walls. With thick paper the divider square is made a millimetre or two smaller. Boxes, dividers and cups worked out with one formula make an organiser.',
      undefined,
      'review',
    ),
  ],
};
