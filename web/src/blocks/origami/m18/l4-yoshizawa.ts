// origami.yoshizawa — «Акира Ёсидзава: оригами как искусство» (module 18,
// lesson 4). Creative origami (sōsaku), wet-folding, the 1954 book and the
// notation it introduced, and Japanese authors of the same time.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, mcq, lessonLink } from './shared';

const T = new LessonText();

export const YOSHIZAWA_QUIZ: QuizItem[] = [
  mcq('origami.q.m18-sosaku-which',
    bi('Какая из этих работ — творческое оригами, сосаку, в том смысле, который вкладывал в это слово Ёсидзава?', 'Which of these works is creative origami, sōsaku, in the sense Yoshizawa gave the word?'),
    bi('Вы придумали и сложили собственную модель лисы, которой нет ни в одной книге', 'You designed and folded your own fox that is in no book'),
    [
      [bi('Вы сложили журавля по схеме 1797 года', 'You folded a crane from the 1797 diagram'), bi('Это повторение традиционной модели, а творческое оригами начинается с того, что автор придумывает новую.', 'That repeats a traditional model, while creative origami starts with the author inventing a new one.')],
      [bi('Вы точно повторили дракона Камии по его книге', 'You repeated Kamiya’s dragon exactly from his book'), bi('Дракон — творческая модель Камии, а вы её повторили, но не придумали.', 'The dragon is Kamiya’s creative model; you repeated it but did not invent it.')],
    ],
    bi('Творческое оригами отличается от складывания по схеме тем, что автор придумывает свою модель, а не повторяет известную.', 'Creative origami differs from folding from a diagram in that the author invents a model instead of repeating a known one.'),
    ['origami.creative-origami']),
  mcq('origami.q.m18-wet-when',
    bi('Вы складываете медведя из плотной акварельной бумаги и хотите, чтобы морда и спина вышли округлыми и держали форму. Что сделать?', 'You are folding a bear from thick watercolour paper and want its muzzle and back to come out rounded and keep their shape. What should you do?'),
    bi('Слегка смочить бумагу, вылепить округлости и дать модели высохнуть в нужной форме', 'Dampen the paper slightly, shape the curves and let the model dry in that shape'),
    [
      [bi('Сильно намочить лист, чтобы он стал совсем мягким', 'Soak the sheet so that it becomes completely soft'), bi('Мокрая бумага рвётся легче сухой, поэтому её смачивают слегка.', 'Wet paper tears more easily than dry, so it is only dampened.')],
      [bi('Склеить слои водой вместо клея', 'Glue the layers with water instead of glue'), bi('Вода не склеивает слои, а делает бумагу податливой для лепки.', 'Water does not glue the layers; it makes the paper pliable for shaping.')],
      [bi('Взять вместо неё тонкую бумагу для журавлей', 'Use thin crane paper instead'), bi('Тонкая бумага от влаги раскисает, а сухая не держит округлую форму. Поэтому мокрое складывание чаще всего применяют к толстой бумаге.', 'Thin paper goes limp when damp, and dry it does not hold a rounded shape. That is why wet-folding is most often used with thick paper.')],
    ],
    bi('Влажную толстую бумагу легче лепить, а после высыхания она держит форму, которую ей придали.', 'Damp thick paper is easier to shape, and once dry it holds the form it was given.'),
    ['origami.creative-origami', 'origami.wet-folding']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.f('Человек, о котором этот урок, по собственной оценке 1989 года придумал больше пятидесяти тысяч моделей, а схемы нарисовал лишь для нескольких сотен из них, в восемнадцати книгах.', 'The man this lesson is about estimated in 1989 that he had created more than fifty thousand models, yet only a few hundred of them were presented as diagrams, in his eighteen books.', 'en-yoshizawa'),
    T.f('Его считают великим мастером оригами, и ему приписывают превращение оригами из ремесла в живое искусство.', 'He is considered the grandmaster of origami and is credited with raising origami from a craft to a living art.', 'en-yoshizawa'),
    T.p('Этого человека звали Акира Ёсидзава, и из урока вы узнаете, что он изменил в складывании и почему каждая схема этого курса нарисована на придуманном им языке.', 'This is Akira Yoshizawa. In this lesson you will learn what he changed in folding and why every diagram of this course is drawn in the language he invented.'),
  ),
  T.text('life', bi('Чертёжник, который учил геометрии на складках', 'A draughtsman who taught geometry by folding'), 'explain',
    T.f('Акира Ёсидзава родился 14 марта 1911 года и в тринадцать лет пошёл работать на завод в Токио.', 'Akira Yoshizawa was born on 14 March 1911 and went to work in a factory in Tokyo at thirteen.', 'en-yoshizawa', 'ru-yoshizawa'),
    T.f('Позже, уже чертёжником, он учил молодых рабочих геометрии и объяснял её на сложенной бумаге.', 'Later, as a draughtsman, he taught junior employees geometry and explained it with folded paper.', 'en-yoshizawa'),
    null,
    T.f('В 1954 году вышла его первая книга, «Атарасий оригами гэйдзюцу» («Новое искусство оригами»), и в ней он ввёл систему значков для схем. В том же году он основал в Токио Международный центр оригами.', 'In 1954 his first book came out, “Atarashii Origami Geijutsu” (“New Origami Art”), and in it he established a system of symbols for diagrams. In the same year he founded the International Origami Centre in Tokyo.', 'en-yoshizawa'),
    T.f('В октябре 1955 года Гершон Легман устроил первую зарубежную выставку его работ, в музее Стеделейк в Амстердаме.', 'In October 1955 Gershon Legman organised the first exhibition of his work abroad, at the Stedelijk Museum in Amsterdam.', 'en-yoshizawa'),
    T.f('В 1983 году Ёсидзава получил орден Восходящего солнца пятой степени, а скончался 14 марта 2005 года, в свой девяносто четвёртый день рождения, в больнице токийского района Итабаси.', 'In 1983 Yoshizawa received the Order of the Rising Sun, fifth class, and he died on 14 March 2005, his ninety-fourth birthday, in a hospital in Itabashi, Tokyo.', 'en-yoshizawa'),
  ),
  T.text('creative', bi('Творческое оригами', 'Creative origami'), 'explain',
    T.p('В прошлых уроках речь шла о моделях, которые складывают по образцу: журавль из книги 1797 года, обёртки по правилам этикета, фигуры из детского сада Фрёбеля. Когда автор придумывает новую модель, а не повторяет известную, такое складывание называют [[origami.creative-origami|творческим оригами]], по-японски сосаку оригами.', 'The previous lessons were about models folded after a pattern: the crane from the 1797 book, wrappers by the rules of etiquette, figures from Fröbel’s kindergarten. When an author invents a new model instead of repeating a known one, such folding is called [[origami.creative-origami|creative origami]], in Japanese sōsaku origami.'),
    T.f('Одна из его книг так и называется, «Сосаку оригами», то есть «Творческое оригами».', 'One of his books is called just that, “Sōsaku Origami”, “Creative Origami”.', 'en-yoshizawa'),
    T.f('Ёсидзава никогда не продавал своих фигур, и ему приписывают слова о том, что, когда складываешь, обряд и сам акт творчества важнее конечного результата.', 'Yoshizawa never sold his figures. He is credited with saying that when you fold, the ritual and the act of creation are more important than the final result.', 'en-yoshizawa'),
    T.f('Это слово вошло и в название японской группы «Сосаку оригами 67», в журнале которой в 1968 году напечатали куб из модулей Сонобе.', 'The word also went into the name of the Japanese Sōsaku Origami Group ’67, whose magazine printed a cube of Sonobe units in 1968.', 'en-sonobe'),
  ),
  T.text('wet', bi('Мокрое складывание', 'Wet-folding'), 'explain',
    T.f('Среди многих приёмов, которые Ёсидзава ввёл первым, одним из самых важных считается [[origami.wet-folding|мокрое складывание]], при котором бумагу слегка смачивают перед тем, как сложить. Влажную бумагу легче мять и лепить, поэтому этот приём применяют чаще всего к толстой бумаге.', 'Of the many techniques Yoshizawa pioneered, one of the most significant is [[origami.wet-folding|wet-folding]], in which the paper is slightly dampened before a fold is made. Damp paper is easier to manipulate and shape, so the technique is most often used with thicker paper.', 'en-yoshizawa'),
    T.p(`Поэтому модель, сложенную мокрым способом, можно не только сложить, но и вылепить, придав ей округлые формы. Как этим приёмом пользоваться, подробно разбирает [урок о мокром складывании](${lessonLink('origami.wet-folding')}).`, `So a wet-folded model can be not only folded but also shaped into rounded forms. How to use the technique is covered in detail in [the lesson on wet-folding](${lessonLink('origami.wet-folding')}).`),
  ),
  T.text('contemporaries', bi('Японские авторы того же времени', 'Japanese authors of the same time'), 'explain',
    T.f('Рядом с Ёсидзавой работали и другие японские авторы. Утияма Косё (1912–1998), дзэн-буддийский священник школы Сото, писал книги о складывании, в их числе «Ёку вакару оригами» (1956) и «Дзюнсуй оригами» (1979).', 'Other Japanese authors worked alongside Yoshizawa. Kōshō Uchiyama (1912–1998), a priest of the Sōtō school of Zen, wrote books on folding, among them “Yoku wakaru origami” (1956) and “Junsui origami” (1979).', 'ja-uchiyama', 'en-uchiyama'),
    T.f('Кунихико Касахара, родившийся в 1941 году, написал множество книг, придумал больше сотни моделей, а самая известная его книга на английском — «Origami Omnibus».', 'Kunihiko Kasahara, born in 1941, wrote many books and created more than a hundred models, and his best-known book in English is “Origami Omnibus”.', 'en-kasahara'),
  ),
  T.text('practice', bi('Схема на языке Ёсидзавы', 'A diagram in Yoshizawa’s language'), 'practice',
    T.p('Откройте в каталоге любую модель, которую уже складывали, и посмотрите на её схему. Пунктир на ней означает сгиб долиной, линия из точек и чёрточек означает сгиб горой, а стрелки показывают, куда двигается бумага. Эти значки ввёл Ёсидзава в книге 1954 года. Следующий урок рассказывает, как его система стала мировым стандартом.', 'Open any model you have already folded in the catalogue and look at its diagram. A dashed line on it means a valley fold, a line of dots and dashes means a mountain fold, and arrows show where the paper moves. Yoshizawa introduced these symbols in his 1954 book. The next lesson tells how his system became the world standard.'),
  ),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: YOSHIZAWA_QUIZ.map((q) => q.id) },
];

T.use('en-yr');

export const yoshizawa: Lesson = {
  id: 'origami.yoshizawa',
  block: 'origami',
  title: bi('Акира Ёсидзава: оригами как искусство', 'Akira Yoshizawa: origami as an art'),
  summary: bi('Жизнь Акиры Ёсидзавы, творческое оригами, мокрое складывание и японские авторы его времени.', 'The life of Akira Yoshizawa, creative origami, wet-folding and the Japanese authors of his time.'),
  introduces: ['origami.creative-origami'],
  uses: ['origami.senbazuru', 'origami.froebel-gifts', 'origami.wet-folding', 'origami.notation', 'origami.sonobe-unit'],
  tier: 'core',
  minutes: 35,
  sections,
  sources: T.sources(),
};
