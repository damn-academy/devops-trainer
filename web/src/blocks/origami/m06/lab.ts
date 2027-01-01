// Practice lesson origami.m06.lab (plan М6 п. 5): real paper. Three models
// make the lesson (a masu with its lid, a tato, a phone stand); the other
// boxes of the module, the star box and the sanbo among them, are under
// «Подробнее» for those who want more.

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
      'В этом уроке всё складывается руками. Приготовьте три квадрата: два для масу и крышки, третий для тато, и лист A4 для подставки. Лист для крышки рассчитайте сами, как в уроке о масу: возьмите толщину своей бумаги, поставьте её в модель крышки и прибавьте к стороне квадрата столько, сколько модель покажет для плотной посадки.\n\nПосле каждого шага сверяйтесь с эталоном. Если ваша модель выглядит иначе, нажмите «Нет, иначе»: откроются частые ошибки этого шага и способ их исправить. Три модели готовы, когда последний шаг каждой из них совпал с эталоном.',
      'Everything in this lesson is folded by hand. Prepare three squares, two for the masu and its lid and a third for the tato, and an A4 sheet for the stand. Work out the sheet for the lid yourself, as in the masu lesson: take the thickness of your paper, set it in the lid model and add to the side of the square as much as the model shows for a snug fit.\n\nAfter each step, compare with the reference. If your model looks different, press “No, different”: the common mistakes of that step open with a way to fix them. The three models are done when the last step of each matches the reference.',
      'hook',
    ),
    text('masu-t', 'Первой сложите масу с крышкой. Коробку складывают первой, крышку второй, и, прежде чем запирать крышку, примерьте её к коробке: если она туго идёт уже на этапе стенок, лист был мал.', 'Fold the masu with its lid first. The box comes first and the lid second, and before you lock the lid, try it on the box: if it is tight already at the stage of the walls, the sheet was too small.', 'practice'),
    player('masu-p', 'origami.model.masu-with-lid', { mode: 'learn' }),
    photo('masu-photo', 'origami.model.masu-with-lid'),
    text('tato-t', 'Затем сложите тато. Проверьте замок, прежде чем считать модель готовой: переверните тато и слегка встряхните, клапаны не должны подниматься.', 'Next fold the tato. Test the lock before you call the model done: turn the tato over and shake it gently; the flaps must not lift.', 'practice'),
    player('tato-p', 'origami.model.tato', { mode: 'learn' }),
    photo('tato-photo', 'origami.model.tato'),
    text('stand-t', 'Последней сложите подставку для телефона. Поставьте на неё телефон и посмотрите, держит ли она его под углом, при котором удобно читать экран. Если подставка проседает, проверьте, плотно ли прижат её упор.', 'Last, fold the phone stand. Put a phone on it and see whether it holds the phone at an angle that is comfortable for reading the screen. If the stand sags, check that its rest is pressed firmly.', 'practice'),
    player('stand-p', 'origami.model.phone-stand', { mode: 'learn' }),
    photo('stand-photo', 'origami.model.phone-stand'),
    ...more('hex', 'origami.model.hexagonal-box', 'Шестиугольная коробка складывается из шестиугольника: шесть стенок поднимаются вокруг дна, а лишняя бумага в углах встаёт рёбрами.', 'The hexagonal box is folded from a hexagon: six walls rise round the floor, and the spare paper at the corners stands up as fins.'),
    ...more('env', 'origami.model.envelope-square', 'Квадратный конверт закрывается замком по кругу, как в уроке о тато.', 'The square envelope closes with a lock in a ring, as in the tato lesson.'),
    ...more('wallet', 'origami.model.wallet', 'Кошелёк из листа A4 держит купюры и карточки и складывается без клея.', 'The wallet from an A4 sheet holds notes and cards and is folded without glue.'),
    ...more('cup', 'origami.model.pencil-cup', 'Стаканчик-органайзер стоит на столе сам и держит карандаши.', 'The organiser cup stands on the desk by itself and holds pencils.'),
    ...more('heart', 'origami.model.heart-box', 'Сердце с кармашком — самая сложная модель модуля: в кармашек на обороте помещается записка или открытка.', 'The heart with a pocket is the hardest model of the module: the pocket on its back holds a note or a card.'),
    ...more('star', 'origami.model.star-box', 'Звёздная коробка — традиционная японская модель для благовоний, конфет и мелочей: над её краями расходятся четыре острых луча. Её начинают с предварительной базовой формы, четыре клапана которой раскрывают и расплющивают, а дно получается из сгиба поперёк модели, который на развёрнутом листе образует правильный восьмиугольник.', 'The star box is a traditional Japanese model for incense, sweets and small things: four sharp points flare out above its rim. It starts from the preliminary base and four squash folds, and the floor comes from a crease across the model that forms a regular octagon on the unfolded sheet.'),
    ...more('sanbo', 'origami.model.sanbo', 'Санбо называют традиционную японскую коробочку на подставке. Её форма повторяет деревянную подставку на ножке, на которой в храмах и на Новый год подносят рисовые лепёшки и другие дары: из одного квадрата получается открытая коробка с приподнятым дном и двумя широкими клапанами по бокам.', 'The sanbo is a traditional Japanese box on a stand. Its shape repeats the wooden stand on a foot on which rice cakes and other offerings are presented in temples and at the New Year: one square becomes an open box with a raised bottom and two wide flaps on its sides.'),
    callout(
      'done',
      'note',
      'Когда три модели готовы, переходите к итогам модуля: там вопросы по всему модулю помогут вспомнить, на чём держатся коробки и как рассчитать для них лист.',
      'When the three models are ready, go on to the module wrap-up: its questions on the whole module help you recall what holds a box together and how to work out its sheet.',
      undefined,
      'review',
    ),
  ],
};
