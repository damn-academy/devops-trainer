// The last lesson of module 6: the module quiz (4–6 items, at least two kinds,
// one application item) and the way to the exam origami.exam.m06.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, src } from '../m05/shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m06-order',
    kind: 'order',
    prompt: bi('Расставьте этапы складывания масу по порядку', 'Put the stages of folding a masu in order'),
    steps: [
      { id: 'blintz', text: bi('Загнуть все четыре угла квадрата к центру', 'Fold all four corners of the square to the centre') },
      { id: 'pre', text: bi('Сложить каждую сторону «блинчика» к центру и разогнуть', 'Fold each side of the blintz to the centre and unfold') },
      { id: 'walls', text: bi('Раскрыть два противоположных уголка и поднять две стенки', 'Open two opposite corners and raise two walls') },
      { id: 'lock', text: bi('Вдавить углы стенок и перегнуть уголки через оставшиеся стенки на дно', 'Push in the corners of the walls and fold the corners over the remaining walls onto the floor') },
    ],
    concepts: ['origami.masu'],
  },
  {
    id: 'origami.q.m06-match',
    kind: 'match',
    prompt: bi('Сопоставьте вещь с тем, что удерживает её форму', 'Match each thing with what keeps its shape'),
    pairs: [
      { id: 'masu', left: bi('масу', 'a masu'), right: bi('уголки, перегнутые через стенки на дно', 'corners folded over the walls onto the floor') },
      { id: 'tato', left: bi('тато', 'a tato'), right: bi('клапаны, заправленные друг под друга по кругу', 'flaps tucked under each other in a ring') },
      { id: 'div', left: bi('перегородка', 'a divider'), right: bi('стенки коробки, в которые она упирается', 'the box walls it presses against') },
    ],
    concepts: ['origami.masu', 'origami.tato', 'origami.divider'],
  },
  mcq(
    'origami.q.m06-gift',
    bi(
      'Для подарка нужна масу с дном 7×7\u00a0см и обычными стенками высотой в половину дна. Какой квадрат взять для коробки?',
      'A present needs a masu with a 7 × 7 cm floor and ordinary walls half the floor high. Which square do you take for the box?',
    ),
    options(
      [bi('Около 19,8\u00a0см.', 'About 19.8 cm.'), bi('b + 2h = 7 + 7 = 14\u00a0см, и 14 · √2 ≈ 19,8\u00a0см.', 'b + 2h = 7 + 7 = 14 cm, and 14 · √2 ≈ 19.8 cm.')],
      [bi('14\u00a0см.', '14 cm.'), bi('14\u00a0см — сторона «блинчика», а лист больше её в √2 раз.', '14 cm is the side of the blintz, and the sheet is √2 times larger.')],
      [bi('28\u00a0см.', '28 cm.'), bi('Сторону «блинчика» умножили на 2 вместо √2.', 'The side of the blintz was multiplied by 2 instead of √2.')],
    ),
    ['origami.box-size-formula'],
  ),
  mcq(
    'origami.q.m06-thick',
    bi(
      'Вы перешли с тонкой бумаги на плотную и складываете ту же масу с крышкой. Как изменить лист крышки?',
      'You switched from thin paper to thick paper and fold the same masu with its lid. How should the lid sheet change?',
    ),
    options(
      [bi('Взять прибавку к листу крышки больше, чем раньше.', 'Make the extra size of the lid sheet larger than before.'), bi('Стенка из нескольких слоёв плотной бумаги толще, и крышка изнутри становится уже коробки на большую величину.', 'A wall of several layers of thick paper is thicker, and the lid becomes narrower inside than the box by a larger amount.')],
      [bi('Оставить прибавку прежней: размер листа зависит только от размера коробки.', 'Keep the same extra size: the sheet depends only on the size of the box.'), bi('Расстояние между складками от бумаги не зависит, а толщина стенок зависит, и зазор считается по обоим.', 'The distance between the creases does not depend on the paper, but the wall thickness does, and the gap depends on both.')],
      [bi('Взять для крышки такой же лист, как для коробки.', 'Take the same sheet for the lid as for the box.'), bi('С одинаковыми листами крышка не налезет даже на тонкой бумаге.', 'With identical sheets the lid does not go on even with thin paper.')],
    ),
    ['origami.box-lid-scaling'],
  ),
  {
    id: 'origami.q.m06-locks',
    kind: 'multi',
    prompt: bi('Какие из этих вещей держат форму без клея за счёт замка из самой бумаги? Отметьте все.', 'Which of these keep their shape without glue thanks to a lock made of the paper itself? Tick all.'),
    options: [
      { id: 'a', text: bi('масу', 'a masu'), correct: true, why: bi('Уголки, перегнутые через стенки, запирают коробку.', 'The corners folded over the walls lock the box.') },
      { id: 'b', text: bi('тато', 'a tato'), correct: true, why: bi('Клапаны тато заперты по кругу.', 'The flaps of a tato are locked in a ring.') },
      { id: 'c', text: bi('квадратный конверт', 'a square envelope'), correct: true, why: bi('Четвёртый угол заправлен под первый.', 'The fourth corner is tucked under the first.') },
      { id: 'd', text: bi('лист, сложенный пополам', 'a sheet folded in half'), why: bi('Складка без замка раскрывается, когда лист отпускают.', 'A fold without a lock springs open when the sheet is released.') },
    ],
    concepts: ['origami.lock', 'origami.masu', 'origami.tato'],
  },
];

export const final: Lesson = {
  id: 'origami.m06.final',
  block: 'origami',
  title: bi('Итоги модуля 6: проверка и экзамен', 'Module 6 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю спрашивает, на чём держатся коробки и конверты и как рассчитать лист для коробки, а экзамен проверяет расчёт размеров и чтение замков без подсказок.',
    'The module quiz asks what boxes and envelopes hold on and how to work out the sheet for a box, and the exam checks the size calculation and reading the locks without hints.',
  ),
  introduces: [],
  uses: ['origami.masu', 'origami.box-lid-scaling', 'origami.box-size-formula', 'origami.tato', 'origami.divider', 'origami.lock'],
  tier: 'core',
  minutes: 10,
  sources: src(['gilad-db']),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Модуль о коробках пройден. Проверка ниже состоит из пяти заданий и занимает около десяти минут. Она спрашивает, в каком порядке складывают масу, что держит форму масу, тато и перегородки, как рассчитать лист для коробки и как изменить крышку при другой бумаге.',
        'The module on boxes is done. The quiz below has five items and takes about ten minutes. It asks in what order a masu is folded, what keeps the shape of a masu, a tato and a divider, how to work out the sheet for a box, and how to change the lid for other paper.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/origami.exam.m06) шесть заданий. Самое важное из них — расчёт листа для коробки заданного размера: без него экзамен не засчитывается. Остальные задания спрашивают размер коробки из данного листа, лист для высокой масу, крышку при другой бумаге, замок конверта и посадку перегородки. На экзамен отведено 20 минут; если вы не уложитесь, экзамен не прервётся, а время только запишется в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решено задание на расчёт листа. Если экзамен не сдан, через сутки откроется пересдача с другими числами.',
        '[The module exam](#/exam/origami.exam.m06) has six tasks. The most important is working out the sheet for a box of a given size: the exam does not pass without it. The other tasks ask the size of a box from a given sheet, the sheet for a tall masu, the lid for other paper, the lock of an envelope and the fit of a divider. The exam takes 20 minutes; if you run over, it is not cut off, and the time only goes into the record. It passes with 70 points of 100 and the sheet calculation solved. If it does not pass, a retake with other numbers opens after a day.',
      ),
    },
  ],
};
