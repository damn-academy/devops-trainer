// origami.ritual-paper — «Бумага для обряда: ориката и носи» (module 18,
// lesson 1). Paper reaches Japan, ceremonial folding grows up around gifts
// and weddings, and its rules are kept by the houses in charge of etiquette.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { after, dia, no, pick, yes } from '../pick-kit';
import { LessonText, mcq, model } from './shared';

const T = new LessonText();

export const RITUAL_QUIZ: QuizItem[] = [
  mcq('origami.q.m18-orikata-rule',
    bi('Вы собираетесь сложить три вещи: обёртку для денежного подарка на свадьбу, журавля для себя и новую лису, которую придумали сами. Какую из них по традиции ориката нельзя складывать по-своему?', 'You are about to fold three things: a wrapper for a wedding gift of money, a crane for yourself and a new fox you designed yourself. Which of them may not be folded your own way by the orikata tradition?'),
    bi('Обёртку для свадебного подарка', 'The wrapper for the wedding gift'),
    [
      [bi('Журавля', 'The crane'), bi('Журавля складывают для собственного удовольствия, и правила этикета на него не распространяются.', 'The crane is folded for one’s own pleasure, and the rules of etiquette do not apply to it.')],
      [bi('Лису', 'The fox'), bi('Лиса — ваша собственная модель: её можно менять как угодно, потому что она сложена для игры, а не для обряда.', 'The fox is your own model: you may change it as you like, because it is folded for play, not for ceremony.')],
    ],
    bi('Ориката складывают для того, кому дарят, по правилу этикета, которое нельзя менять. Фигурки, которые складывают для удовольствия, можно складывать и придумывать по-своему.', 'Orikata is folded for the person receiving the gift, by a rule of etiquette that cannot be changed. Figures folded for pleasure can be folded and invented your own way.'),
    ['origami.orikata']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Представьте, что вы дарите подарок в Японии. Его заворачивают в лист, сложенный по строгому правилу, а сверху прикрепляют маленький сложенный знак.', 'Imagine you are giving a present in Japan. It is wrapped in a sheet folded by a strict rule, and a small folded token is attached on top.'),
    T.f('Этот знак называется носи, и обычай складывать его старше любой книги о журавлях.', 'The token is called noshi, and the custom of folding it is older than any book of cranes.', 'ja-noshi', 'en-history'),
    T.p('Этот урок начинает историю складывания с самого начала: с того, как бумага попала в Японию и почему первые японские складки служили обряду, а не игре. К концу урока вы сложите носи сами и будете знать, откуда он взялся.', 'This lesson starts the history of folding from the very beginning: how paper reached Japan and why the first Japanese folds served ceremony rather than play. By the end you will fold a noshi yourself and know where it came from.'),
  ),
  T.text('paper', bi('Как бумага попала в Японию', 'How paper reached Japan'), 'explain',
    T.f('Бумага пришла в Японию из Китая через Корею, и случилось это не позже VII века.', 'Paper reached Japan from China through Korea, no later than the 7th century.', 'en-history'),
    T.f('Японская летопись «Нихон сёки» сообщает, что в 610 году правитель корейского царства Когурё прислал в Японию монаха Донтё, который хорошо умел делать краски, бумагу и тушь. Историки, впрочем, сомневаются, что он первым привёз в страну бумажное ремесло.', 'The Japanese chronicle Nihon Shoki reports that in 610 the king of the Korean kingdom of Goguryeo sent Japan the monk Donchō, who made colours, paper and ink well. Historians doubt, however, that he was the first to bring papermaking to the country.', 'en-damjing'),
    null,
    T.f('Когда в эпоху Хэйан японские мастера научились делать бумагу лучше, сложенную бумагу стали использовать для украшений и предметов религиозных обрядов.', 'When Japanese papermaking improved in the Heian period, folded paper began to be used for decorations and tools of religious ceremonies.', 'en-history'),
    T.p('Так складывание впервые получило назначение и стало сопровождать обряд.', 'This gave folding its first purpose, to accompany ceremony.'),
  ),
  T.text('orikata', bi('Ориката: складывание по правилам этикета', 'Orikata: folding by the rules of etiquette'), 'explain',
    T.p('Церемониальное складывание называют [[origami.orikata|ориката]], и к нему относятся обёртки для подарков, знаки, которые прикрепляют к подаркам, и фигуры для свадебного обряда.', 'Ceremonial folding is called [[origami.orikata|orikata]]. It covers gift wrappers, tokens attached to presents and figures for the wedding ceremony.'),
    T.f('В эпоху Муромати правила такого складывания разрабатывали дома Огасавара и Исэ.', 'In the Muromachi period the rules of such folding were developed by the Ogasawara and Ise houses.', 'en-history'),
    T.f('Японская Википедия поясняет разделение их обязанностей: дом Исэ ведал этикетом внутри дворца, а дом Огасавара — этикетом за его пределами, прежде всего правилами стрельбы из лука и верховой езды. Там же подчёркнуто, что школ ориката в строгом смысле не было.', 'The Japanese Wikipedia explains how their duties were divided: the Ise house was in charge of etiquette inside the palace, and the Ogasawara house of etiquette outside it, above all of archery and horsemanship. The same page stresses that orikata had no schools in the strict sense.', 'ja-orikata'),
    null,
    T.f('В XVIII веке Исэ Садатакэ (1718–1784) записал правила обёрток в книге «Хокэцу дзусэцу».', 'In the 18th century Ise Sadatake (1718–1784) set down the rules of wrapping in his book “Hōketsu zusetsu”.', 'ja-ise-sadatake'),
    T.p('Ориката отличается от того складывания, которому посвящён этот курс, назначением. Обёртку складывают для того, кому дарят, по правилу, которое нельзя менять, а фигурку из курса складывают для собственного удовольствия и можно придумать заново.', 'Orikata differs from the folding this course is about in purpose. A wrapper is folded for the person receiving the gift, by a rule that cannot be changed, while a figure from the course is folded for one’s own pleasure and can be invented anew.'),
  ),
  T.card('origami.history.noshi'),
  T.card('origami.history.butterflies'),
  T.card('origami.history.kabuto'),
  T.text('word', bi('Откуда слово «оригами»', 'Where the word “origami” comes from'), 'explain',
    T.f('В эпоху Эдо складывание обычно называли ориката или орисуэ.', 'In the Edo period folding was commonly called orikata or orisue.', 'en-origami'),
    T.f('Слово «оригами» в значении складывания для развлечения, по оценке британского историка Дэвида Листера, даже в самой Японии используется не больше ста лет. Похоже, его приняли в японских школах как слово, которое детям легко произнести.', 'The word “origami” for recreational folding, according to the British historian David Lister, has been used even in Japan for no more than about a hundred years. It appears to have been adopted in Japanese schools as a word children could use without difficulty.', 'bos-word'),
    T.p('Значит, само слово моложе многих моделей, которые им называют. Почему оно появилось в школах, станет ясно в уроке о Фрёбеле.', 'So the word itself is younger than many of the models it names. Why it appeared in schools will become clear in the lesson on Fröbel.'),
  ),
  T.text('practice', bi('Сложите носи', 'Fold a noshi'), 'practice',
    T.p(`Откройте [модель «Носи»](${model('noshi')}) в каталоге и сложите её из прямоугольного листа: красный или белый лист и узкая жёлтая полоска внутри повторяют современный вид знака. Сверьте результат с эталоном на последнем шаге «Смотреть сборку». Если под рукой есть подарок, прикрепите носи к нему: так этот знак используют и сейчас.`, `Open [the Noshi model](${model('noshi')}) in the catalogue and fold it from a rectangular sheet: a red or white sheet with a narrow yellow strip inside repeats the present-day look of the token. Compare the result with the reference on the last step of “Watch the fold”. If you have a present at hand, attach the noshi to it: this is how the token is still used.`),
  ),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: RITUAL_QUIZ.map((q) => q.id) },
  pick('pick-noshi', {
    prompt: bi('Вот последний шаг схемы носи. Какой станет модель после него?', 'Here is the last step of the noshi diagram. What will the model look like after it?'),
    figure: dia('origami.model.noshi', 3),
    options: [
      yes({ pic: after('origami.model.noshi', 3) }, bi('Нижний край отогнут назад горой, и неровные кончики клапанов спрятаны за моделью.', 'The bottom edge is folded back as a mountain, and the uneven tips of the flaps are hidden behind the model.')),
      no({ pic: after('origami.model.noshi', 2) }, bi('Это носи до последнего шага: нижний край ещё не отогнут, и кончики клапанов видны снизу.', 'This is the noshi before the last step: the bottom edge is not folded back yet, and the tips of the flaps show at the bottom.')),
      no({ pic: after('origami.model.noshi', 1) }, bi('Здесь загнута только левая часть листа, а правый клапан и нижний край ещё впереди.', 'Here only the left part of the sheet is folded, and the right flap and the bottom edge are still to come.')),
    ],
  }),
];

export const ritualPaper: Lesson = {
  id: 'origami.ritual-paper',
  block: 'origami',
  title: bi('Бумага для обряда: ориката и носи', 'Paper for ceremony: orikata and noshi'),
  summary: bi('Как бумага попала в Японию, кто разрабатывал правила церемониального складывания и что осталось от него сегодня.', 'How paper reached Japan, who developed the rules of ceremonial folding and what is left of it today.'),
  introduces: ['origami.orikata'],
  uses: [],
  tier: 'core',
  minutes: 25,
  sections,
  sources: T.sources(),
};
