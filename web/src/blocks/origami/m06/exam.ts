// The exam of module 6 «Коробки и вещи, которыми пользуются». Quiz tasks
// only: a virtual fold task cannot be an exam task yet (requests.md, P3
// item 5). The sheet calculation is critical; the three calculation tasks
// have two variants each (pools), so a retake after 24 hours gets other
// numbers. Weights sum to 100; the pass mark is 70 and the critical task.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { options } from '../m05/shared';

const item = (id: string, prompt: Bi, opts: ReturnType<typeof options>, concepts: string[], explain?: Bi): QuizItem => ({ id, kind: 'mcq', prompt, options: opts, concepts, ...(explain ? { explain } : {}) });

const sheetTask = (id: string, b: string, h: string, right: string, why: Bi, wrong: [Bi, Bi][]): ExamTask => ({
  id,
  weight: 30,
  critical: true,
  pool: 'sheet',
  kind: 'quiz',
  item: item(
    `origami.x.${id}`,
    bi(`Нужна масу с дном ${b}×${b}\u00a0см и высотой ${h}\u00a0см. Квадрат какого размера взять для самой коробки?`, `You need a masu with a ${b.replace(',', '.')} × ${b.replace(',', '.')} cm floor and a height of ${h.replace(',', '.')} cm. What size of square do you take for the box itself?`),
    options([bi(`Около ${right}\u00a0см.`, `About ${right.replace(',', '.')} cm.`), why], ...wrong),
    ['origami.box-size-formula'],
  ),
});

const forwardTask = (id: string, S: string, floor: string, height: string, half: string, quarter: string): ExamTask => ({
  id,
  weight: 15,
  pool: 'forward',
  kind: 'quiz',
  item: item(
    `origami.x.${id}`,
    bi(`Какая обычная масу получится из квадрата со стороной ${S}\u00a0см?`, `What ordinary masu does a square of side ${S} cm make?`),
    options(
      [bi(`Дно около ${floor}\u00a0см, высота около ${height}\u00a0см.`, `A floor of about ${floor.replace(',', '.')} cm and a height of about ${height.replace(',', '.')} cm.`), bi(`Дно равно S / (2√2), а высота вдвое меньше дна.`, `The floor is S / (2√2), and the height is half the floor.`)],
      [bi(`Дно ${half}\u00a0см, высота ${quarter}\u00a0см.`, `A floor of ${half.replace(',', '.')} cm and a height of ${quarter.replace(',', '.')} cm.`), bi('Это половина и четверть стороны листа. «Блинчик» сначала уменьшает сторону в √2 раз.', 'These are a half and a quarter of the sheet’s side. The blintz first shrinks the side by √2.')],
      [bi(`Дно ${quarter}\u00a0см, высота ${height}\u00a0см.`, `A floor of ${quarter.replace(',', '.')} cm and a height of ${height.replace(',', '.')} cm.`), bi('Дно масу — половина стороны «блинчика», а не четверть стороны листа, и высота равна половине дна.', 'The floor of a masu is half the side of the blintz, not a quarter of the sheet, and the height is half the floor.')],
    ),
    ['origami.box-size-formula'],
  ),
});

const deepTask = (id: string, b: string, h: string, right: string, std: string): ExamTask => ({
  id,
  weight: 15,
  pool: 'deep',
  kind: 'quiz',
  item: item(
    `origami.x.${id}`,
    bi(`Нужна высокая масу: дно ${b}×${b}\u00a0см, высота ${h}\u00a0см. Какой лист нужен?`, `You need a tall masu: a ${b.replace(',', '.')} × ${b.replace(',', '.')} cm floor and a height of ${h.replace(',', '.')} cm. Which sheet do you need?`),
    options(
      [bi(`Около ${right}\u00a0см.`, `About ${right.replace(',', '.')} cm.`), bi('Лист равен √2 · (b + 2h), и стороны «блинчика» сгибают к линиям на высоте стенки, а не к центру.', 'The sheet is √2 · (b + 2h), and the sides of the blintz are folded to lines at the height of the wall, not to the centre.')],
      [bi(`Около ${std}\u00a0см.`, `About ${std.replace(',', '.')} cm.`), bi('Это лист обычной масу с тем же дном. Формула 2√2 · b верна, только когда высота равна половине дна.', 'That is the sheet of an ordinary masu with the same floor. The formula 2√2 · b holds only when the height is half the floor.')],
      [bi('Такую коробку из масу сложить нельзя.', 'Such a box cannot be folded as a masu.'), bi('Можно: уголки «блинчика» доходят до центра дна при любой высоте стенок, потому что h + b/2 = a/2.', 'It can: the corners of the blintz reach the floor centre for any wall height, because h + b/2 = a/2.')],
    ),
    ['origami.box-size-formula'],
  ),
});

const wrong2 = (blintz: string, twice: string): [Bi, Bi][] => [
  [bi(`${blintz}\u00a0см.`, `${blintz.replace(',', '.')} cm.`), bi(`${blintz}\u00a0см — сторона «блинчика». Лист до складывания углов больше её в √2 раз.`, `${blintz.replace(',', '.')} cm is the side of the blintz. The sheet before the corners are folded is √2 times larger.`)],
  [bi(`${twice}\u00a0см.`, `${twice.replace(',', '.')} cm.`), bi('Сторону «блинчика» умножили на 2 вместо √2: угол сгибают к центру, а не к противоположной стороне.', 'The side of the blintz was multiplied by 2 instead of √2: the corner is folded to the centre, not to the opposite side.')],
];

export const M06_EXAM: Exam = {
  id: 'origami.exam.m06',
  block: 'origami',
  title: bi('Экзамен модуля 6: коробки и вещи', 'Module 6 exam: boxes and everyday things'),
  intro: bi(
    'Шесть заданий о коробках, конвертах и перегородках. Задание на расчёт листа обязательное. Под рукой можно держать бумагу и калькулятор; √2 ≈ 1,414.',
    'Six tasks on boxes, envelopes and dividers. The sheet calculation task is required. You may keep paper and a calculator at hand; √2 ≈ 1.414.',
  ),
  story: bi(
    'Друзья открывают маленькую мастерскую подарков и просят вас рассчитать и сложить упаковку: коробочки под кольца и чай, крышки к ним, конверты для открыток и органайзер для прилавка.',
    'Friends are opening a small gift workshop and ask you to work out and fold the packaging: little boxes for rings and tea, lids for them, envelopes for cards and an organiser for the counter.',
  ),
  minutes: 20,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    sheetTask('m06-sheet-a', '5', '2,5', '14,1', bi('b + 2h = 5 + 5 = 10\u00a0см, лист — 10 · √2 ≈ 14,1\u00a0см.', 'b + 2h = 5 + 5 = 10 cm, and the sheet is 10 · √2 ≈ 14.1 cm.'), wrong2('10', '20')),
    sheetTask('m06-sheet-b', '6', '3', '17,0', bi('b + 2h = 6 + 6 = 12\u00a0см, лист — 12 · √2 ≈ 17,0\u00a0см.', 'b + 2h = 6 + 6 = 12 cm, and the sheet is 12 · √2 ≈ 17.0 cm.'), wrong2('12', '24')),
    forwardTask('m06-forward-a', '20', '7,1', '3,5', '10', '5'),
    forwardTask('m06-forward-b', '12', '4,2', '2,1', '6', '3'),
    deepTask('m06-deep-a', '5', '5', '21,2', '14,1'),
    deepTask('m06-deep-b', '3', '4,5', '17,0', '8,5'),
    {
      id: 'm06-lid',
      weight: 15,
      kind: 'quiz',
      item: item(
        'origami.x.m06-lid',
        bi(
          'Крышка, сложенная из листа на 5\u00a0мм больше коробки, на тонкой бумаге садилась плотно. Ту же пару сложили из картона для поделок, и крышка не налезает. Почему?',
          'A lid folded from a sheet 5 mm larger than the box fitted snugly with thin paper. The same pair was folded from craft card, and the lid does not go on. Why?',
        ),
        options(
          [bi('Стенки из толстого листа толще, и крышка изнутри стала уже коробки снаружи.', 'Walls from the thick sheet are thicker, and the lid has become narrower inside than the box is outside.'), bi('Расстояние между складками не изменилось, а слои стенок съели прибавку: для толстого листа она нужна больше.', 'The distance between the creases has not changed, but the wall layers have eaten the extra size: thick sheets need more.')],
          [bi('Картон растягивается на сгибах, и коробка выросла.', 'Card stretches at the folds, and the box has grown.'), bi('Бумага и картон на сгибах не растягиваются; дело в толщине слоёв.', 'Paper and card do not stretch at the folds; the thickness of the layers is the cause.')],
          [bi('Крышку сложили неаккуратно, прибавка тут ни при чём.', 'The lid was folded carelessly; the extra size has nothing to do with it.'), bi('Неаккуратность возможна, но та же прибавка на толстом листе не налезет даже при точных складках.', 'Carelessness is possible, but the same extra size on a thick sheet will not fit even with exact creases.')],
        ),
        ['origami.box-lid-scaling'],
      ),
    },
    {
      id: 'm06-envelope',
      weight: 10,
      kind: 'quiz',
      item: item(
        'origami.x.m06-envelope',
        bi(
          'Конверт для открытки раскрывается, как только его берут в руки. Три угла загнуты к центру, четвёртый загнут поверх них. Что исправить?',
          'A card envelope opens as soon as it is picked up. Three corners are folded to the centre, and the fourth is folded on top of them. What should be fixed?',
        ),
        options(
          [bi('Заправить кончик четвёртого угла под первый загнутый угол.', 'Tuck the tip of the fourth corner under the first folded corner.'), bi('Тогда замок замкнётся в кольцо, и верхнего клапана, который можно поднять, не останется.', 'Then the lock closes into a ring, and no top flap is left that could be lifted.')],
          [bi('Прогладить все складки сильнее.', 'Crease all the folds harder.'), bi('Сильная складка без замка всё равно раскрывается.', 'A hard crease without a lock still springs open.')],
          [bi('Загнуть четвёртый угол горой назад, за обратную сторону конверта.', 'Mountain-fold the fourth corner backwards, behind the back of the envelope.'), bi('Тогда центр конверта останется открытым.', 'Then the centre of the envelope stays open.')],
        ),
        ['origami.tato', 'origami.lock'],
      ),
    },
    {
      id: 'm06-divider',
      weight: 15,
      kind: 'quiz',
      item: item(
        'origami.x.m06-divider',
        bi(
          'Для органайзера сложили масу из квадрата 20\u00a0см. Из какого листа сложить перегородку-крестовину, чтобы она держалась внутри без клея?',
          'For an organiser, a masu was folded from a 20 cm square. From which sheet should the cross divider be folded so that it stays inside without glue?',
        ),
        options(
          [bi('Около 7,1\u00a0см, как сторона дна коробки.', 'About 7.1 cm, the side of the box floor.'), bi('Дно масу из листа 20\u00a0см равно 20 / (2√2) ≈ 7,1\u00a0см. «Водяная бомбочка» из такого квадрата в центре высотой со стенку, а её клапаны дотягиваются до стенок.', 'The floor of a masu from a 20 cm sheet is 20 / (2√2) ≈ 7.1 cm. A waterbomb base from such a square is as high as the wall at the centre, and its flaps reach the walls.')],
          [bi('Из такого же квадрата 20\u00a0см.', 'From the same 20 cm square.'), bi('Такая перегородка почти втрое шире дна и в коробку не войдёт.', 'Such a divider is almost three times wider than the floor and will not go into the box.')],
          [bi('Из квадрата на 5\u00a0мм больше листа коробки, как крышку.', 'From a square 5 mm larger than the box sheet, like the lid.'), bi('Крышка надевается снаружи, а перегородка стоит внутри, на дне. Её квадрат считают по стороне дна.', 'The lid goes over the outside, while the divider stands inside on the floor. Its square is worked out from the side of the floor.')],
        ),
        ['origami.divider'],
      ),
    },
  ],
};
