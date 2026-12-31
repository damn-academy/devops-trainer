// Practice lesson origami.m06.lab (plan М6 п. 5): real paper. Three models
// make the lesson (a masu with its lid, a tato, a phone stand); the other
// boxes of the module are under «Подробнее» for those who want more.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { callout, photo, player, src, text } from '../m05/shared';

const more = (id: string, model: string, ru: string, en: string): Section[] => [
  { ...text(`${id}-t`, ru, en, 'practice'), detail: true },
  { ...player(`${id}-p`, model, { mode: 'diagram' }), detail: true },
];

export const lab: Lesson = {
  id: 'origami.m06.lab',
  block: 'origami',
  title: bi('Практика: коробки и вещи на каждый день', 'Practice: boxes and everyday things'),
  summary: bi(
    'Сложите на настоящей бумаге масу с крышкой, тато и подставку для телефона, сверяясь с эталоном после каждого шага; остальные коробки модуля ждут в разделе «Подробнее».',
    'Fold a masu with its lid, a tato and a phone stand on real paper, checking against the reference after every step; the other boxes of the module wait under “More detail”.',
  ),
  introduces: [],
  uses: ['origami.masu', 'origami.box-lid-scaling', 'origami.box-size-formula', 'origami.tato', 'origami.divider', 'origami.lock'],
  tier: 'core',
  minutes: 40,
  sources: src(['gilad-db']),
  sections: [
    text(
      'intro',
      'В этом уроке всё складывается руками. Приготовьте три квадрата: два для масу и крышки, третий для тато, и лист A4 для подставки. Лист для крышки рассчитайте сами, как в уроке о масу: возьмите толщину своей бумаги, поставьте её в модель крышки и прибавьте к стороне квадрата столько, сколько модель покажет для плотной посадки.\n\nПосле каждого шага сверяйтесь с эталоном. Если ваша модель выглядит иначе, нажмите «Нет, иначе»: откроются частые ошибки этого шага и способ их исправить. Урок засчитан, когда вы прошли все шаги трёх моделей и подтвердили, что последний совпал.',
      'Everything in this lesson is folded by hand. Prepare three squares, two for the masu and its lid and a third for the tato, and an A4 sheet for the stand. Work out the sheet for the lid yourself, as in the masu lesson: take the thickness of your paper, set it in the lid model and add to the side of the square as much as the model shows for a snug fit.\n\nAfter each step, compare with the reference. If your model looks different, press “No, different”: the common mistakes of that step open with a way to fix them. The lesson counts as done when you have gone through all the steps of the three models and confirmed that the last one matches.',
      'hook',
    ),
    text('masu-t', 'Первой сложите масу с крышкой. Коробку складывают первой, крышку второй, и, прежде чем запирать крышку, примерьте её к коробке: если она туго идёт уже на этапе стенок, лист был мал.', 'Fold the masu with its lid first. The box comes first and the lid second, and before you lock the lid, try it on the box: if it is tight already at the stage of the walls, the sheet was too small.', 'practice'),
    player('masu-p', 'origami.model.masu-with-lid', { mode: 'learn' }),
    photo('masu-photo', 'origami.model.masu-with-lid'),
    text('tato-t', 'Затем тато. Проверьте замок, прежде чем считать модель готовой: переверните тато и слегка встряхните, клапаны не должны подниматься.', 'Next the tato. Test the lock before you call the model done: turn the tato over and shake it gently; the flaps must not lift.', 'practice'),
    player('tato-p', 'origami.model.tato', { mode: 'learn' }),
    photo('tato-photo', 'origami.model.tato'),
    text('stand-t', 'Последней сложите подставку для телефона. Поставьте на неё телефон и посмотрите, держит ли она его под углом, при котором удобно читать экран. Если подставка проседает, проверьте, плотно ли прижат её упор.', 'Last, fold the phone stand. Put a phone on it and see whether it holds the phone at an angle that is comfortable for reading the screen. If the stand sags, check that its rest is pressed firmly.', 'practice'),
    player('stand-p', 'origami.model.phone-stand', { mode: 'learn' }),
    photo('stand-photo', 'origami.model.phone-stand'),
    ...more('star', 'origami.model.star-box', 'Звёздная коробка с острыми лучами по краю подходит для конфет на праздничном столе.', 'The star box with sharp points around its rim suits sweets on a festive table.'),
    ...more('hex', 'origami.model.hexagonal-box', 'Шестиугольная коробка складывается по тем же правилам, что масу, только из шестиугольника, и у неё шесть стенок.', 'The hexagonal box follows the same rules as the masu, only from a hexagon, and it has six walls.'),
    ...more('env', 'origami.model.envelope-square', 'Квадратный конверт закрывается замком по кругу, как в уроке о тато.', 'The square envelope closes with a lock in a ring, as in the tato lesson.'),
    ...more('wallet', 'origami.model.wallet', 'Кошелёк из листа A4 держит купюры и карточки и складывается без клея.', 'The wallet from an A4 sheet holds notes and cards and is folded without glue.'),
    ...more('cup', 'origami.model.pencil-cup', 'Стаканчик-органайзер стоит на столе сам и держит карандаши.', 'The organiser cup stands on the desk by itself and holds pencils.'),
    ...more('heart', 'origami.model.heart-box', 'Коробка-сердце — самая сложная модель модуля, подарочная коробочка с крышкой в форме сердца.', 'The heart box is the hardest model of the module, a gift box with a heart-shaped lid.'),
    callout(
      'done',
      'note',
      'Когда три модели готовы, переходите к итогам модуля: там короткая проверка и экзамен.',
      'When the three models are ready, go on to the module wrap-up: a short quiz and the exam.',
      undefined,
      'review',
    ),
  ],
};
