// origami.ritual-paper — «Бумага для обряда: ориката и носи» (module 18,
// lesson 1). Paper reaches Japan, ceremonial folding grows up around gifts
// and weddings, and its rules are kept by the houses in charge of etiquette.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, mcq, model } from './shared';

const T = new LessonText();

export const RITUAL_QUIZ: QuizItem[] = [
  mcq('origami.q.m18-noshi',
    bi('Что первоначально заворачивали в бумажный знак носи, который прикрепляют к подарку?', 'What was originally wrapped in the paper token noshi that is attached to a gift?'),
    bi('Вытянутое и высушенное мясо морского ушка', 'Stretched and dried abalone'),
    [
      [bi('Записку с именем дарителя', 'A note with the giver’s name'), bi('Имя дарителя пишут на обёртке, а носи по японской Википедии первоначально был связан с высушенным морским ушком.', 'The giver’s name is written on the wrapper; according to the Japanese Wikipedia, noshi was originally tied to dried abalone.')],
      [bi('Сложенного бумажного журавля', 'A folded paper crane'), bi('Журавль — модель для развлечения, а носи появился как часть обряда дарения.', 'The crane is a model for pleasure, while noshi arose as part of the gift ceremony.')],
    ],
    bi('Сегодня морское ушко заменяет жёлтая бумажная полоска внутри красно-белой обёртки, но форма обычая сохранилась.', 'Today a yellow paper strip inside a red-and-white wrapper stands in for the abalone, but the form of the custom has survived.'),
    ['origami.orikata']),
  mcq('origami.q.m18-orikata-who',
    bi('Кто в Японии эпохи Муромати разрабатывал правила церемониального складывания?', 'Who in Muromachi Japan developed the rules of ceremonial folding?'),
    bi('Дома Огасавара и Исэ, ведавшие этикетом', 'The Ogasawara and Ise houses, in charge of etiquette'),
    [
      [bi('Монахи храма в Кувана, знаменитые своими журавлями', 'The monks of a temple in Kuwana, famous for their cranes'), bi('Монах из Кувана придумал связанных журавлей для книги 1797 года, то есть гораздо позже и для развлечения.', 'A monk from Kuwana designed the linked cranes for the 1797 book, much later and for pleasure.')],
      [bi('Учителя детских садов', 'Kindergarten teachers'), bi('Детские сады появились в Японии только в 1876 году и пришли из Европы.', 'Kindergartens appeared in Japan only in 1876 and came from Europe.')],
    ],
    bi('Ориката была частью этикета, поэтому её правила хранили дома, которые этикетом ведали.', 'Orikata was part of etiquette, so its rules were kept by the houses in charge of etiquette.'),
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
