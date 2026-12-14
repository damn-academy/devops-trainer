// Module 5 «Грамматические и речевые ошибки»: agreement of the predicate with
// the subject, agreement of attributes, appositions and abbreviations,
// government, participial and adverbial participle phrases, word order and
// ambiguity, and how a proofreader corrects such an error with the smallest
// change or queries the author. Every topic lesson has the theory, a quiz and
// a proofreading page on two texts of working genres whose errors are planted
// from hand-made gram.* candidates only (the heuristic candidates of the
// pipeline are skipped in these texts). The module ends with a check of
// questions and one proofreading page, which an experienced proofreader passes
// instead of the lessons.

import { bi } from '../../core/i18n';
import type { QuizItem } from '../../core/types';
import { match, mcqMaker, moduleCheck, order, proofTask, quizSection, topicLesson, trainer } from './common';

const mcq = mcqMaker();

/** Every error kind the module teaches: the practice pages and the check plant all of them. */
const MODULE_RULES = ['gram.predicate', 'gram.agreement', 'gram.apposition', 'gram.abbr', 'gram.govern-verb', 'gram.homogeneous', 'gram.adverbial', 'gram.participle', 'gram.order', 'gram.ambiguity'];

const PREDICATE = topicLesson({
  id: 'proofreader.gram-predicate',
  title: bi('Согласование сказуемого с подлежащим', 'Agreement of the predicate with the subject'),
  summary: bi('Сказуемое после придаточной части и оборота, несколько подлежащих, «кто» и «что», числительные на «один», вежливое «вы» и случаи, где норма допускает оба числа', 'The predicate after a clause or a phrase, several subjects, кто and что, numerals ending in один, the polite вы and the cases where the norm allows both numbers'),
  minutes: 25,
  body: [
    `Ошибку согласования корректор чаще всего находит там, где автор написал длинную фразу и к её концу забыл, с чего начал: «Список книг, которые поступили в декабре, опубликованы на сайте». Сказуемое здесь согласовано с ближайшим словом «книг», хотя подлежащее в предложении — «список». Каждое слово такой фразы написано верно, поэтому программа проверки орфографии ошибку не подчёркивает, и найти её может только человек, который видит, на чём держится предложение. Этот модуль разбирает такие ошибки: согласование, управление, обороты и порядок слов, а в конце учит исправлять их, не переписывая автора.

Поэтому первым делом корректор находит в предложении подлежащее и сказуемое и проверяет, что они согласованы в числе, а в прошедшем времени — ещё и в роде. Слова, которые стоят между ними, на согласование не влияют, даже если это целая придаточная часть или причастный оборот: «Список книг, которые поступили в декабре, опубликован на сайте»; «Каждый, кто обратился в поддержку, получает ответ в течение часа».

Если подлежащих несколько и они стоят перед сказуемым, сказуемое ставят во множественном числе: «Расписание и правила записи висят у входа». Когда сказуемое стоит перед подлежащими, оно может согласоваться с ближайшим из них: «У входа висит расписание и правила записи». Это не ошибка, и корректор такое сказуемое не исправляет.

Местоимение «кто» требует сказуемого в единственном числе и мужском роде: «Тот, кто хочет присоединиться, может оставить заявку». После «все, кто» и «те, кто» справочники тоже рекомендуют единственное число, но множественное («те, кто пришли») встречается и в хорошей прозе, поэтому корректор его не трогает, если руководство по стилю издания не решило иначе. Местоимение «что» требует единственного числа и среднего рода: «Всё, что вы заказали, будет ждать вас на полке выдачи».

Если числительное оканчивается на «один», сказуемое ставят в единственном числе, как после самого слова «один»: «Двадцать один читатель записался на курсы».

Ниже два вопроса, а затем вторая часть теории: о вежливом «вы» и о случаях, в которых норма допускает и единственное, и множественное число.`,
    `A proofreader most often finds an agreement error where the author wrote a long sentence and by its end forgot how it began: *Список книг, которые поступили в декабре, опубликованы на сайте* (“The list of books that arrived in December are published on the website”). The predicate agrees with the nearest word *книг* (“of books”), although the subject of the sentence is *список* (“the list”). Every word of such a sentence is spelt correctly, so a spell checker does not underline anything, and only a person who sees what holds the sentence together can find the error. This module covers such errors: agreement, government, participle phrases and word order, and at the end it shows how to correct them without rewriting the author.

So the proofreader first finds the subject and the predicate of the sentence and checks that they agree in number and, in the past tense, in gender. The words between them do not affect agreement, even a whole subordinate clause or a participial phrase: *Список книг, которые поступили в декабре, опубликован на сайте* (“The list of books that arrived in December is published on the website”); *Каждый, кто обратился в поддержку, получает ответ в течение часа* (“Everyone who has contacted support gets an answer within an hour”).

When there are several subjects and they stand before the predicate, the predicate is plural: *Расписание и правила записи висят у входа* (“The timetable and the sign-up rules hang by the entrance”). When the predicate comes first, it may agree with the nearest subject: *У входа висит расписание и правила записи* (literally “By the entrance hangs the timetable and the sign-up rules”, with the singular verb *висит*). This is not an error, and the proofreader leaves such a predicate alone.

The pronoun *кто* (“who”) takes a singular masculine predicate: *Тот, кто хочет присоединиться, может оставить заявку* (“Whoever wants to join can leave a request”). After *все, кто* (“all who”) and *те, кто* (“those who”) the reference books also recommend the singular, but the plural (*те, кто пришли*, “those who came”, with the plural verb *пришли*) occurs in good prose too, so the proofreader does not touch it unless the publication’s style guide says otherwise. The pronoun *что* (“what”, “that”) takes a singular neuter predicate: *Всё, что вы заказали, будет ждать вас на полке выдачи* (“Everything you have ordered will be waiting for you on the collection shelf”).

When a numeral ends in *один* (“one”), the predicate is singular, as after *один* itself: *Двадцать один читатель записался на курсы* (“Twenty-one readers have signed up for the course”, literally “twenty-one reader has signed up”).

Two questions follow, and then the second part of the theory: the polite *вы* and the cases where the norm allows both the singular and the plural.`,
  ],
  practice: [
    quizSection('agree', bi('Подлежащее и сказуемое', 'Subject and predicate'), [
      mcq('m5.pred.list', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Список победителей, которые получат призы, опубликован на сайте', 'Список победителей, которые получат призы, опубликован на сайте'], [
        [['Список победителей, которые получат призы, опубликованы на сайте', 'Список победителей, которые получат призы, опубликованы на сайте'], ['Подлежащее — «список», а не «победителей», поэтому сказуемое стоит в единственном числе.', 'The subject is список, not победителей, so the predicate is singular.']],
        [['Список победителей, которые получит призы, опубликован на сайте', 'Список победителей, которые получит призы, опубликован на сайте'], ['В придаточной части своё подлежащее — «которые», и с ним сказуемое согласуется во множественном числе: «получат».', 'The clause has its own subject, которые, and the predicate agrees with it in the plural: получат.']],
      ], ['Сказуемое согласуется со своим подлежащим, а не с ближайшим словом: «список … опубликован», «которые получат».', 'A predicate agrees with its own subject, not with the nearest word: список … опубликован (“the list … is published”), которые получат (“who will receive”).']),
      mcq('m5.pred.who', ['Как правильно?', 'Which is correct?'], ['Каждый, кто сдал работу, получит отзыв', 'Каждый, кто сдал работу, получит отзыв'], [
        [['Каждый, кто сдали работу, получит отзыв', 'Каждый, кто сдали работу, получит отзыв'], ['«Кто» требует сказуемого в единственном числе.', 'Кто takes a singular predicate.']],
        [['Каждый, кто сдал работу, получат отзыв', 'Каждый, кто сдал работу, получат отзыв'], ['Подлежащее главной части — «каждый», поэтому и здесь нужно единственное число.', 'The subject of the main clause is каждый (“everyone”), so the singular is needed here too.']],
      ], ['После «кто» и «каждый» сказуемое стоит в единственном числе: «каждый, кто сдал работу, получит отзыв».', 'After кто and каждый the predicate is singular: каждый, кто сдал работу, получит отзыв (“everyone who has handed in their work will get feedback”).']),
    ]),
  ],
  more: {
    body: [
      `Когда автор обращается на «вы» к одному человеку, глагол и краткое прилагательное или причастие ставят во множественном числе: «Вы записаны в клуб», «Вы получили посылку», «Вы готовы?». Полное прилагательное и существительное в сказуемом согласуются с тем, кто стоит за этим «вы», и остаются в единственном числе: «Вы сегодня такая внимательная», «Вы наш постоянный покупатель». Поэтому «вы записан» и «вы получил» — ошибки, а «вы наш постоянный покупатель» — норма.

Есть и случаи, в которых норма допускает оба числа, и корректор их не исправляет. Со словами «большинство», «меньшинство», «ряд», «часть» и существительным в родительном падеже множественного числа сказуемое обычно ставят в единственном числе («Большинство читателей уже знает о новом расписании»). Допустимо и множественное, и оно особенно уместно, когда речь идёт о людях, каждый из которых действует сам, и когда сказуемых несколько («Большинство читателей уже знают о новом расписании и приходят по вечерам»). Так же ведут себя сочетания с числительными: «пять курьеров работают по выходным» подчёркивает, что работает каждый из пяти, а «в группе осталось три места» говорит о количестве, и обе формы верны, как верны и «пять курьеров работает», и «остались три места». Со словами «всего», «только», «лишь» чаще выбирают единственное число: «пришло всего пять человек».

Решение в таких местах принадлежит автору, а если издание его закрепило, то руководству по стилю. В текстах тренажёров такие места тоже встречаются, и ключ принимает обе формы, а ошибками считаются только случаи, где норма однозначна.

В тренажёре перед вами рассылка городской библиотеки и справочная страница интернет-магазина. Найдите сказуемые, которые не согласованы со своим подлежащим, и не трогайте места, где норма допускает оба числа.`,
      `When an author addresses one person with the polite *вы* (“you”), the verb and the short adjective or participle are plural: *Вы записаны в клуб* (“You are signed up for the club”), *Вы получили посылку* (“You have received the parcel”), *Вы готовы?* (“Are you ready?”). A full adjective or a noun in the predicate agrees with the person behind the *вы* and stays singular: *Вы сегодня такая внимательная* (“You are so attentive today”, to a woman), *Вы наш постоянный покупатель* (“You are our regular customer”). So *вы записан* and *вы получил* are errors, while *вы наш постоянный покупатель* is the norm.

There are also cases where the norm allows both numbers, and the proofreader does not correct them. With *большинство* (“the majority”), *меньшинство* (“the minority”), *ряд* (“a number of”), *часть* (“part”) and a noun in the genitive plural, the predicate is usually singular (*Большинство читателей уже знает о новом расписании*, “Most readers already know about the new timetable”). The plural is allowed too, and it fits best when the sentence is about people who each act on their own and when there are several predicates (*Большинство читателей уже знают о новом расписании и приходят по вечерам*, “Most readers already know about the new timetable and come in the evenings”). Numeral phrases behave in the same way: *пять курьеров работают по выходным* (“five couriers work at weekends”) stresses that each of the five works, while *в группе осталось три места* (“three places are left in the group”) speaks of a quantity; both forms are right, as are *пять курьеров работает* and *остались три места*. With *всего*, *только* and *лишь* (“only”) the singular is the more usual choice: *пришло всего пять человек* (“only five people came”).

In such places the choice belongs to the author or, if the publication has fixed it, to the style guide. Such places also occur in the trainer texts, and the key accepts both forms; only the cases where the norm is unambiguous count as errors.

The trainer shows a town library’s newsletter and a help page of an online shop. Find the predicates that do not agree with their subjects, and leave alone the places where the norm allows both numbers.`,
    ],
    practice: [
      quizSection('you', bi('Вежливое «вы» и варианты нормы', 'The polite вы and variant norms'), [
        mcq('m5.pred.you', ['Клиентке пишут на «вы». Как правильно?', 'A client, a woman, is addressed with the polite вы. Which is correct?'], ['Вы зарегистрированы в программе лояльности', 'Вы зарегистрированы в программе лояльности'], [
          [['Вы зарегистрирована в программе лояльности', 'Вы зарегистрирована в программе лояльности'], ['Краткое причастие при вежливом «вы» стоит во множественном числе, даже если речь идёт об одной женщине.', 'A short participle with the polite вы is plural even when one woman is meant.']],
          [['Вы зарегистрирован в программе лояльности', 'Вы зарегистрирован в программе лояльности'], ['Краткая форма при «вы» всегда стоит во множественном числе.', 'The short form with вы is always plural.']],
        ], ['При вежливом «вы» глагол и краткие формы стоят во множественном числе: «вы зарегистрированы», а полное прилагательное — в единственном: «вы такая внимательная».', 'With the polite вы the verb and short forms are plural (вы зарегистрированы, “you are registered”), and a full adjective is singular (вы такая внимательная).']),
        mcq('m5.pred.variant', ['Автор написал: «Большинство участников уже знают о переносе встречи и придут в пятницу». Что делает корректор?', 'The author wrote *Большинство участников уже знают о переносе встречи и придут в пятницу* (“Most participants already know the meeting has moved and will come on Friday”). What does the proofreader do?'], ['Оставляет как есть', 'Leaves it as it is'], [
          [['Исправляет на «знает» и «придёт»', 'Changes it to знает and придёт'], ['Речь идёт о людях, и сказуемых два, поэтому множественное число допустимо, и исправлять его не нужно.', 'The sentence is about people and has two predicates, so the plural is allowed and needs no correction.']],
          [['Задаёт вопрос автору', 'Queries the author'], ['Смысл фразы ясен, а форма допустима, поэтому вопрос автору не нужен.', 'The meaning is clear and the form is allowed, so no query is needed.']],
        ], ['При «большинство» и существительном в родительном падеже множественного числа норма допускает оба числа, а когда речь идёт о людях, множественное особенно уместно; выбор принадлежит автору или руководству по стилю.', 'With большинство and a noun in the genitive plural the norm allows both numbers, and the plural fits especially well when people are meant; the choice belongs to the author or the style guide.']),
      ]),
      trainer('trainer', 'proof.page', bi('Вычитка: согласование сказуемого', 'Proofreading: agreement of the predicate'), { texts: ['own-gram-predicate-1', 'own-gram-predicate-2'], count: 6, mix: { gram: 1 }, rules: ['gram.predicate'] }),
    ],
  },
});

const AGREEMENT = topicLesson({
  id: 'proofreader.gram-agreement',
  title: bi('Согласование определений, приложений и сокращений', 'Agreement of attributes, appositions and abbreviations'),
  summary: bi('Окончания прилагательных и причастий в длинной фразе, приложения и названия в кавычках, названия городов и станций, род сложносокращённых слов', 'The endings of adjectives and participles in a long phrase, appositions and names in quotation marks, the names of towns and stations, the gender of abbreviations'),
  minutes: 25,
  body: [
    `Неверное окончание определения читатель замечает сразу, и после него он перестаёт доверять всему тексту: в объявлении о транспорте или в карточке товара такая ошибка выглядит небрежностью, даже если все факты верны. Прилагательное и причастие согласуются со своим существительным в роде, числе и падеже. Пока они стоят рядом, ошибиться трудно, но в длинной фразе автор иногда меняет её построение на полпути и не поправляет окончание: «автобусы будут ходить через новый микрорайон, построенном на берегу реки». Автор начал думать «в микрорайоне» и согласовал причастие с формой, которой в предложении нет. Чтобы найти такую ошибку, корректор задаёт вопрос от существительного к определению: микрорайон (какой?) построенный.

Чаще всего в окончании ошибаются в причастном обороте после существительного, потому что между ними стоит запятая и иногда ещё несколько слов: «Проездные билеты, купленные в феврале, действуют до конца марта». Оборот согласуется с тем словом, к которому относится, и корректор проверяет это слово, а не ближайшее.

Приложение — это определение, выраженное существительным: «производитель — компания „Северный звук“», «город Северогорск». Приложение стоит в том же падеже, что и определяемое слово: «отправить производителю, компании „Северный звук“», а не «производителю, компания». Название в кавычках после родового слова, такого как «газета», «магазин», «киоск», «приложение», не склоняется: «в газете „Вечерний город“», «в приложении „Звуковой мастер“». Если родового слова нет, название склоняется: «статья в „Вечернем городе“».

Названия городов после слова «город» обычно согласуются: «в городе Северогорске». Иноязычные, составные и оканчивающиеся на «‑о» названия остаются в именительном падеже: «в городе Осло». В официальных текстах несогласованная форма («в городе Северогорск») встречается часто, поэтому издание закрепляет свой выбор в руководстве по стилю. Названия станций, портов, озёр и гор после родового слова по норме не согласуются: «до станции Озёрная», «на озере Белое». Согласованная форма встречается в художественной речи, а в остальных текстах корректор приводит её к норме или следует руководству по стилю.

Сложносокращённое слово получает род главного слова своей расшифровки: «ГТК (Городская транспортная компания) сообщила», потому что главное слово — «компания». Если аббревиатура читается как обычное слово и склоняется, она стала существительным и согласуется по своей форме: «вуз объявил набор». Когда расшифровки в тексте нет, корректор ищет её в словаре сокращений или спрашивает автора.

В тренажёре перед вами объявление транспортной компании и карточка товара в магазине техники. Проверьте окончания определений и приложений и род, в котором стоит сказуемое после сокращения.`,
    `A wrong ending on an attribute catches the reader’s eye at once, and after it they stop trusting the whole text: in a transport notice or a product card such an error looks careless even when every fact is right. An adjective or participle agrees with its noun in gender, number and case. While they stand side by side an error is unlikely, but in a long sentence the author sometimes changes course midway and does not fix the ending: *автобусы будут ходить через новый микрорайон, построенном на берегу реки* (“the buses will run through the new district built on the riverbank”, with the participle in the wrong case). The author started thinking *в микрорайоне* (“in the district”) and made the participle agree with that form, which is not in the sentence. To find such an error, the proofreader asks the question from the noun to the attribute: *микрорайон (какой?) построенный* (“the district, which one? the built one”).

Ending errors are most common in a participial phrase after the noun, because a comma and sometimes several words stand between them: *Проездные билеты, купленные в феврале, действуют до конца марта* (“Travel passes bought in February are valid until the end of March”). The phrase agrees with the word it belongs to, and the proofreader checks that word, not the nearest one.

An apposition is an attribute expressed by a noun: *производитель — компания «Северный звук»* (“the manufacturer, the company «Северный звук»”, Severny Zvuk, “Northern Sound”), *город Северогорск* (“the town of Severogorsk”). An apposition takes the case of its noun: *отправить производителю, компании «Северный звук»* (“send to the manufacturer, the company…”, both in the dative), not *производителю, компания*. A name in quotation marks after a generic word such as *газета* (“newspaper”), *магазин* (“shop”), *киоск* (“kiosk”) or *приложение* (“app”) does not decline: *в газете «Вечерний город»* (“in the newspaper «Вечерний город»”, “Evening Town”), *в приложении «Звуковой мастер»* (“in the app «Звуковой мастер»”, “Sound Master”). Without a generic word the name declines: *статья в «Вечернем городе»* (“an article in «Вечерний город»”).

Town names after *город* (“town”) usually agree: *в городе Северогорске* (“in the town of Severogorsk”). Foreign names, compound names and names ending in *-о* stay in the nominative: *в городе Осло* (“in the city of Oslo”). In official texts the unagreed form (*в городе Северогорск*) is common, so a publication fixes its choice in the style guide. The names of stations, ports, lakes and mountains after the generic word do not agree by the norm: *до станции Озёрная* (“as far as Ozyornaya station”), *на озере Белое* (“on Lake Beloye”). The agreed form occurs in fiction; in other texts the proofreader brings it into line with the norm or follows the style guide.

An abbreviation takes the gender of the head word of its full form: *ГТК (Городская транспортная компания) сообщила* (“the City Transport Company announced”, feminine), because the head word is *компания* (“company”). When an abbreviation is read as an ordinary word and declines, it has become a noun and agrees according to its own form: *вуз объявил набор* (“the university has announced admissions”, masculine). When the text does not give the full form, the proofreader looks it up in a dictionary of abbreviations or asks the author.

The trainer shows a transport company’s notice and a product card in an electronics shop. Check the endings of attributes and appositions and the gender of the predicate after an abbreviation.`,
  ],
  practice: [
    quizSection('agreement', bi('Определения, приложения и сокращения', 'Attributes, appositions and abbreviations'), [
      mcq('m5.agr.apposition', ['Как правильно?', 'Which is correct?'], ['Купить билет можно в киоске «Свежая пресса»', 'Купить билет можно в киоске «Свежая пресса»'], [
        [['Купить билет можно в киоске «Свежей прессе»', 'Купить билет можно в киоске «Свежей прессе»'], ['Название в кавычках после родового слова «киоск» не склоняется.', 'A name in quotation marks after the generic word киоск does not decline.']],
        [['Купить билет можно в киоске «Свежей прессы»', 'Купить билет можно в киоске «Свежей прессы»'], ['Родительный падеж здесь ничем не оправдан: название стоит в именительном падеже.', 'Nothing calls for the genitive here: the name stays in the nominative.']],
      ], ['После родового слова название в кавычках не склоняется: «в киоске „Свежая пресса“», но «купить в „Свежей прессе“».', 'After a generic word a name in quotation marks does not decline: в киоске «Свежая пресса», but купить в «Свежей прессе» (“buy at «Свежая пресса»”).']),
      mcq('m5.agr.abbr', ['ГТК — Городская транспортная компания. Как правильно?', 'ГТК stands for Городская транспортная компания (“City Transport Company”). Which is correct?'], ['ГТК продлила работу ночных трамваев', 'ГТК продлила работу ночных трамваев'], [
        [['ГТК продлил работу ночных трамваев', 'ГТК продлил работу ночных трамваев'], ['Род сокращения определяет главное слово расшифровки — «компания», а оно женского рода.', 'The gender comes from the head word of the full form, компания, which is feminine.']],
        [['ГТК продлило работу ночных трамваев', 'ГТК продлило работу ночных трамваев'], ['Средний род здесь ничем не оправдан: главное слово расшифровки — «компания».', 'Nothing calls for the neuter: the head word of the full form is компания.']],
      ], ['Сложносокращённое слово получает род главного слова расшифровки: «ГТК (компания) продлила».', 'An abbreviation takes the gender of the head word of its full form: ГТК (компания) продлила (“extended”, feminine).']),
      mcq('m5.agr.participle', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Чехол, сшитый из плотной ткани, входит в комплект', 'Чехол, сшитый из плотной ткани, входит в комплект'], [
        [['Чехол, сшитым из плотной ткани, входит в комплект', 'Чехол, сшитым из плотной ткани, входит в комплект'], ['Причастие согласуется с «чехол» и стоит в именительном падеже: «сшитый».', 'The participle agrees with чехол and is nominative: сшитый.']],
        [['Чехол, сшитая из плотной ткани, входит в комплект', 'Чехол, сшитая из плотной ткани, входит в комплект'], ['«Чехол» мужского рода, а причастие стоит в женском.', 'Чехол is masculine, but the participle is feminine.']],
      ], ['Причастный оборот согласуется со своим существительным: чехол (какой?) сшитый.', 'A participial phrase agrees with its noun: чехол (какой?) сшитый (“the cover, which one? sewn”).']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка: определения, приложения, сокращения', 'Proofreading: attributes, appositions, abbreviations'), { texts: ['own-gram-agreement-1', 'own-gram-agreement-2'], count: 6, mix: { gram: 1 }, rules: ['gram.agreement', 'gram.apposition', 'gram.abbr'] }),
  ],
});

const GOVERN = topicLesson({
  id: 'proofreader.gram-govern',
  title: bi('Управление', 'Government'),
  summary: bi('Слова, близкие по смыслу, с разным управлением, смешение двух конструкций и однородные члены, которые требуют разных падежей', 'Words close in meaning that govern differently, blends of two constructions, and homogeneous parts that govern different cases'),
  minutes: 25,
  body: [
    `Ошибку управления читатель слышит, даже если не может её назвать: фраза «интересуются о портрете» звучит неграмотно, и школа, которая так пишет, теряет доверие учеников. Управлением называют связь, при которой главное слово требует от зависимого определённого падежа, иногда с предлогом: «оплатить (что?) проезд», «заплатить (за что?) за проезд», «уверенность (в чём?) в успехе». В модуле о нормах вы уже видели, как ошибаются в падеже после предлогов «согласно» и «по». Здесь речь пойдёт о главной причине ошибок управления: автор берёт слово, но управление переносит с другого, близкого по смыслу.

Так рождается смешение двух конструкций. «Отмечать» и «подчёркивать» требуют винительного падежа или придаточной части с «что» («преподаватели отмечают, что…»), а «говорить» и «сообщать» — предложного падежа с «о»; из их смешения получается ошибка «отмечают о том, что». Так же из «свойственно кому» и «характерно для кого» рождается «свойственно для всех», из «интересоваться чем» и «спрашивать о чём» — «интересуются о портрете», из «указывать на что» и «говорить о чём» — «указывать о недостатках». Пары, которые стоит помнить: рецензия на книгу, но отзыв о книге (в значении официального заключения говорят и «отзыв на диссертацию»); благодарить кого, но благодарен кому; рад чему (рады отзывам), а «рад за кого» значит «радуюсь удаче другого человека»; обращать внимание на что, но уделять внимание чему.

Корректор исправляет такую ошибку, возвращая слову его управление, и меняет как можно меньше: «отмечают, что», а не новое предложение. Если сомневаетесь, проверьте управление в словаре: толковые словари показывают его в примерах, а справочник Розенталя «Управление в русском языке» собирает трудные случаи.

Однородные члены можно объединить общим дополнением, только если у них одинаковое управление: «оформить и оплатить заказ» верно, потому что оба глагола требуют винительного падежа. Если управление разное, общее дополнение превращается в ошибку: «Мы ценим и гордимся нашими учениками» — ценим (кого?) учеников, а гордимся (кем?) учениками. Корректор даёт каждому слову своё дополнение, а второе заменяет местоимением: «Мы ценим наших учеников и гордимся ими».

В тренажёре перед вами рассылка онлайн-школы рисования и отчёт управляющей компании для жильцов дома. Найдите слова, которые получили чужое управление, и однородные члены с общим дополнением, которое подходит только одному из них.`,
    `A reader hears a government error even without being able to name it: *интересуются о портрете* sounds illiterate, and a school that writes like that loses its students’ trust. Government is the link in which the head word requires a particular case of the dependent word, sometimes with a preposition: *оплатить (что?) проезд* (“to pay the fare”, accusative), *заплатить (за что?) за проезд* (“to pay for the fare”), *уверенность (в чём?) в успехе* (“confidence in success”). In the module on norms you saw errors in the case after the prepositions *согласно* and *по*. This lesson deals with the main cause of government errors: the author uses one word but carries over the government of another word close in meaning.

This is how two constructions get blended. *Отмечать* (“to note”) and *подчёркивать* (“to stress”) take the accusative or a clause with *что* (*преподаватели отмечают, что…*, “the teachers note that…”), while *говорить* (“to speak”) and *сообщать* (“to report”) take *о* with the prepositional; blending them gives the error *отмечают о том, что*. In the same way *свойственно кому* (“typical of someone”, dative) and *характерно для кого* (“characteristic of someone”) give *свойственно для всех*; *интересоваться чем* (“to be interested in something”, instrumental) and *спрашивать о чём* (“to ask about something”) give *интересуются о портрете*; *указывать на что* (“to point to”) and *говорить о чём* give *указывать о недостатках*. Pairs worth remembering: *рецензия на книгу* (“a review of a book”, a critic’s piece) but *отзыв о книге* (“feedback on a book”, a reader’s opinion; in the sense of an official assessment, *отзыв на диссертацию*, “a report on a thesis”, is also the norm); *благодарить кого* (“to thank someone”, accusative) but *благодарен кому* (“grateful to someone”, dative); *рад чему* (“glad of something”: *рады отзывам*, “glad of your feedback”), while *рад за кого* means “happy for someone else’s luck”; *обращать внимание на что* (“to pay attention to”) but *уделять внимание чему* (“to give attention to”).

The proofreader corrects such an error by giving the word back its own government, and changes as little as possible: *отмечают, что*, not a new sentence. When in doubt, check the government in a dictionary: explanatory dictionaries show it in their examples, and Rosenthal’s handbook *Управление в русском языке* (“Government in Russian”) collects the difficult cases.

Homogeneous parts may share an object only if they govern the same case: *оформить и оплатить заказ* (“to place and pay for an order”) is right, because both verbs take the accusative. If the government differs, a shared object becomes an error: *Мы ценим и гордимся нашими учениками* (“We value and are proud of our students”): *ценим (кого?) учеников* takes the accusative, while *гордимся (кем?) учениками* takes the instrumental. The proofreader gives each word its own object and replaces the second one with a pronoun: *Мы ценим наших учеников и гордимся ими* (“We value our students and are proud of them”).

The trainer shows a newsletter of an online drawing school and a building management company’s report to the residents. Find the words that took another word’s government and the homogeneous parts with a shared object that suits only one of them.`,
  ],
  practice: [
    quizSection('govern', bi('Управление', 'Government'), [
      match('m5.gov.pairs', ['Соедините слово с его управлением.', 'Match each word with its government.'], [
        [['рецензия', 'рецензия (“a review”)'], ['на книгу', 'на книгу'], ['Рецензию пишут на что-то: «рецензия на книгу».', 'A review is written on something: рецензия на книгу.']],
        [['отзыв', 'отзыв (“feedback”)'], ['о книге', 'о книге'], ['Отзыв читателя пишут о чём-то: «отзыв о книге». В значении официального заключения говорят и «отзыв на диссертацию».', 'A reader’s feedback is about something: отзыв о книге. In the sense of an official assessment, отзыв на диссертацию is also used.']],
        [['свойственно', 'свойственно (“typical”)'], ['всем, кто работает', 'всем, кто работает'], ['«Свойственно» требует дательного падежа без предлога.', 'Свойственно takes the dative without a preposition.']],
        [['характерно', 'характерно (“characteristic”)'], ['для всех, кто работает', 'для всех, кто работает'], ['«Характерно» требует предлога «для».', 'Характерно takes для.']],
      ], ['Близкие по смыслу слова часто управляют по-разному. Ошибка появляется, когда управление одного переносят на другое.', 'Words close in meaning often govern differently. The error appears when the government of one is carried over to the other.']),
      mcq('m5.gov.blend', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Совет дома подчеркнул, что весной нужно отремонтировать крышу', 'Совет дома подчеркнул, что весной нужно отремонтировать крышу'], [
        [['Совет дома подчеркнул о том, что весной нужно отремонтировать крышу', 'Совет дома подчеркнул о том, что весной нужно отремонтировать крышу'], ['Это смешение «подчеркнуть, что» и «сказать о том, что».', 'This blends подчеркнуть, что and сказать о том, что.']],
        [['Совет дома указал о том, что весной нужно отремонтировать крышу', 'Совет дома указал о том, что весной нужно отремонтировать крышу'], ['«Указать» требует «на»: «указал на то, что».', 'Указать takes на: указал на то, что.']],
      ], ['«Подчеркнуть, что», «указать на то, что», «сказать о том, что»: у каждого глагола своё управление.', 'подчеркнуть, что (“to stress that”), указать на то, что (“to point out that”), сказать о том, что (“to say that”): each verb has its own government.']),
      mcq('m5.gov.homogeneous', ['Как исправить «Сотрудники любят и заботятся о своём доме»?', 'How do you correct *Сотрудники любят и заботятся о своём доме* (“The staff love and take care of their building”)?'], ['«Сотрудники любят свой дом и заботятся о нём»', '«Сотрудники любят свой дом и заботятся о нём»'], [
        [['«Сотрудники любят и заботятся свой дом»', '«Сотрудники любят и заботятся свой дом»'], ['«Заботиться» требует «о»: общее дополнение по-прежнему подходит только одному глаголу.', 'Заботиться takes о, so the shared object still suits only one verb.']],
        [['Оставить как есть', 'Leave it'], ['Любят (что?) дом, а заботятся (о чём?) о доме: общее дополнение подходит только второму глаголу.', 'Любят takes the accusative and заботятся takes о: the shared object suits only the second verb.']],
      ], ['Если однородные члены требуют разных падежей, каждому дают своё дополнение, а второе заменяют местоимением.', 'When homogeneous parts govern different cases, each gets its own object, and the second becomes a pronoun.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка: управление', 'Proofreading: government'), { texts: ['own-gram-govern-1', 'own-gram-govern-2'], count: 6, mix: { gram: 1 }, rules: ['gram.govern-verb', 'gram.homogeneous'] }),
  ],
});

const PHRASES = topicLesson({
  id: 'proofreader.gram-phrases',
  title: bi('Деепричастные и причастные обороты', 'Adverbial participle and participial phrases'),
  summary: bi('Деепричастный оборот, действие которого совершает не подлежащее, допустимые безличные предложения, разорванный причастный оборот и причастия, которых нет в языке', 'An adverbial participle phrase whose action is not done by the subject, the impersonal sentences where it is allowed, a split participial phrase and participles the language does not have'),
  minutes: 30,
  body: [
    `Деепричастный оборот с чужим подлежащим превращает инструкцию в нелепость, над которой смеются читатели, а в договоре или банковской справке такая фраза может исказить смысл. Деепричастие называет второе действие того, кто совершает главное: «Выбрав срок и сумму, нажмите „Открыть“» — выбирает и нажимает один и тот же человек. Ошибка появляется, когда действие деепричастия совершает один, а подлежащим главной части назван другой: «Войдя в приложение, на главном экране появится кнопка». Входит в приложение человек, а появляется кнопка, и фраза сообщает, что кнопка вошла в приложение. Самый известный пример такой ошибки придумал Чехов в рассказе «Жалобная книга»: «Подъезжая к сией станцыи и глядя на природу в окно, у меня слетела шляпа»; Чехов нарочно исказил и орфографию.

Чаще всего ошибка прячется в трёх конструкциях. Первая — главная часть с другим подлежащим, как в примере с кнопкой; сюда же относятся фразы, где тот, кто действует, назван косвенным падежом: «Возвращаясь в лагерь, вас встретит дежурный» или чеховское «у меня слетела шляпа». Вторая — страдательный оборот, то есть конструкция, где подлежащее не действует, а испытывает действие: «Пополнив вклад, проценты будут начислены на новую сумму» (пополняет клиент, а начисляются проценты). Третья — безличное предложение без инфинитива, в котором нет подлежащего, а тот, кто действует, стоит в дательном падеже: «Подъезжая к городу, мне стало грустно».

Не всякое предложение без подлежащего ошибочно. Деепричастный оборот верен в повелительном предложении, потому что действует тот, к кому обращаются: «Собирая рюкзак, кладите тяжёлые вещи ближе к спине». Он верен и в безличном предложении с инфинитивом: «Собирая рюкзак, нужно класть тяжёлые вещи ближе к спине», потому что собирает и кладёт один и тот же человек.

Исправить такую ошибку можно двумя способами. Можно превратить деепричастный оборот в придаточную часть: «Когда вы войдёте в приложение, на главном экране появится кнопка». А можно сделать подлежащим того, кто действует: «Войдя в приложение, вы увидите на главном экране кнопку». Первый способ сохраняет главную часть автора, поэтому корректор чаще выбирает его. Если же предложение не удаётся исправить, не перестроив его целиком, корректор задаёт вопрос автору; об этом говорит последний урок модуля.

Ниже вопрос о деепричастиях, а затем вторая часть теории, о причастных оборотах.`,
    `An adverbial participle phrase with the wrong subject turns an instruction into nonsense that readers laugh at, and in a contract or a bank’s help page such a sentence can distort the meaning. English grammar calls the same fault a dangling participle: “Having entered the app, a button will appear” is wrong in English for the same reason. An adverbial participle names a second action of the one who does the main action: *Выбрав срок и сумму, нажмите «Открыть»* (“Having chosen the term and the amount, press «Open»”): the same person chooses and presses. The error appears when one person does the action of the adverbial participle and the main clause names someone else as its subject: *Войдя в приложение, на главном экране появится кнопка* (“Having entered the app, a button will appear on the home screen”). A person enters the app, but the button appears, and the sentence says the button entered the app. The best-known example of this error was invented by Chekhov in the story «Жалобная книга» (“The Complaints Book”): *Подъезжая к сией станцыи и глядя на природу в окно, у меня слетела шляпа* (“Approaching this station and looking at nature through the window, my hat flew off”); Chekhov misspelt it on purpose, too.

The error most often hides in three constructions. The first is a main clause with another subject, as in the example with the button; this also covers sentences where the doer appears in an oblique case, such as *Возвращаясь в лагерь, вас встретит дежурный* (“Returning to the camp, the person on duty will meet you”) or Chekhov’s *у меня слетела шляпа*. The second is a passive clause, a construction whose subject does not act but undergoes the action: *Пополнив вклад, проценты будут начислены на новую сумму* (“Having topped up the deposit, interest will be credited on the new amount”): the client tops up, but the interest is credited. The third is an impersonal sentence without an infinitive, which has no subject at all, while the doer stands in the dative: *Подъезжая к городу, мне стало грустно* (literally “Approaching the town, to me it became sad”).

Not every sentence without a subject is wrong. An adverbial participle phrase is right in an imperative sentence, because the doer is the person addressed: *Собирая рюкзак, кладите тяжёлые вещи ближе к спине* (“When packing your rucksack, put the heavy things closer to your back”). It is also right in an impersonal sentence with an infinitive: *Собирая рюкзак, нужно класть тяжёлые вещи ближе к спине* (“When packing a rucksack, one should put the heavy things closer to one’s back”), because the same person packs and puts.

Such an error can be corrected in two ways. The adverbial participle phrase can become a subordinate clause: *Когда вы войдёте в приложение, на главном экране появится кнопка* (“When you enter the app, a button will appear on the home screen”). Or the doer can become the subject: *Войдя в приложение, вы увидите на главном экране кнопку* (“Having entered the app, you will see a button on the home screen”). The first way keeps the author’s main clause, so the proofreader chooses it more often. If the sentence cannot be corrected without rebuilding it completely, the proofreader queries the author; the last lesson of the module covers this.

A question on adverbial participles follows, and then the second part of the theory, on participial phrases.`,
  ],
  practice: [
    quizSection('adverbial', bi('Деепричастный оборот', 'The adverbial participle phrase'), [
      mcq('m5.adv.which', ['В каком предложении нет ошибки?', 'Which sentence has no error?'], ['Выбрав срок вклада, нажмите «Открыть»', 'Выбрав срок вклада, нажмите «Открыть»'], [
        [['Выбрав срок вклада, откроется окно подтверждения', 'Выбрав срок вклада, откроется окно подтверждения'], ['Срок выбирает клиент, а открывается окно: подлежащее главной части — не тот, кто действует.', 'The client chooses the term, but the window opens: the subject of the main clause is not the doer.']],
        [['Выбрав срок вклада, договор будет подписан в приложении', 'Выбрав срок вклада, договор будет подписан в приложении'], ['В страдательном обороте подлежащее — «договор», а выбирает срок клиент.', 'In the passive clause the subject is договор (“the contract”), while the client chooses the term.']],
      ], ['Деепричастный оборот верен, когда его действие совершает тот же, кто действует в главной части; в повелительном предложении это тот, к кому обращаются.', 'An adverbial participle phrase is right when its action is done by the doer of the main clause; in an imperative sentence that is the person addressed.']),
      mcq('m5.adv.impersonal', ['Какое предложение норма допускает?', 'Which sentence does the norm allow?'], ['Уходя из зала, нужно выключить свет', 'Уходя из зала, нужно выключить свет'], [
        [['Уходя из зала, у меня погас свет', 'Уходя из зала, у меня погас свет'], ['Действующее лицо стоит в косвенном падеже, а подлежащее — «свет»: это ошибка, как в чеховском примере.', 'The doer stands in an oblique case and the subject is свет (“the light”): this is the error of Chekhov’s example.']],
        [['Уходя из зала, свет будет выключен', 'Уходя из зала, свет будет выключен'], ['Подлежащее страдательного оборота — «свет», а из зала уходит человек, поэтому фраза ошибочна.', 'The subject of the passive clause is свет (“the light”), while it is a person who leaves the hall, so the sentence is wrong.']],
      ], ['В безличном предложении с инфинитивом деепричастный оборот допустим: уходит и выключает один и тот же человек.', 'In an impersonal sentence with an infinitive an adverbial participle phrase is allowed: the same person leaves and switches off.']),
    ]),
  ],
  more: {
    body: [
      `Причастный оборот относится к одному определённому существительному и согласуется с ним: «Мы ждём отзывы участников, вернувшихся в город» — в город вернулись участники, а не отзывы, поэтому причастие стоит в родительном падеже, как и слово «участников». Если автор согласует причастие с другим словом («отзывы участников, вернувшиеся в город»), фраза сообщает, что вернулись отзывы.

Определяемое слово не должно разрывать причастный оборот. Оборот ставят либо целиком перед этим словом, без запятой («Записавшиеся на поход участники получат карту»), либо целиком после него, выделив запятыми («Участники, записавшиеся на поход, получат карту»). Ошибка «Записавшиеся участники на поход получат карту» разрывает оборот, и читатель не сразу понимает, к чему относится «на поход». Корректор исправляет её тем способом, который меньше меняет текст: обычно достаточно переставить существительное.

Причастий будущего времени в русском языке нет. От глаголов совершенного вида образуются только причастия прошедшего времени («открывший», «написавший»), а формы «откроющий» и «напишущий» не существуют. Если автору нужно будущее время, вместо причастия ставят придаточную часть: «Клиенты, которые откроют вклад до конца месяца, получат подарок».

Ошибки в окончании причастия, когда рядом нет другого существительного, с которым его можно связать («Документы, отправленных банком»), разбирал урок о согласовании, и тренажёр относит их к этому правилу. Запятые при оборотах разбирал модуль о пунктуации.

В тренажёре перед вами памятка туристического клуба и справка банка о вкладах. Найдите деепричастные обороты, действие которых совершает не подлежащее, разорванные обороты, причастия, которые относятся не к своему слову, и формы, которых нет в языке.`,
      `A participial phrase belongs to one particular noun and agrees with it: *Мы ждём отзывы участников, вернувшихся в город* (“We look forward to feedback from the participants who have returned to town”): the participants returned, not the feedback, so the participle is genitive, like *участников* (“of the participants”). If the author makes the participle agree with another word (*отзывы участников, вернувшиеся в город*), the sentence says the feedback returned.

The noun must not split the participial phrase. The phrase goes either wholly before the noun, without a comma (*Записавшиеся на поход участники получат карту*, “The participants signed up for the hike will get a map”), or wholly after it, set off by commas (*Участники, записавшиеся на поход, получат карту*). The error *Записавшиеся участники на поход получат карту* splits the phrase, and the reader does not see at once what *на поход* (“for the hike”) belongs to. The proofreader corrects it in the way that changes the text least: usually moving the noun is enough.

Russian has no future participles. Perfective verbs form only past participles (*открывший* “who opened”, *написавший* “who wrote”), and the forms *откроющий* and *напишущий* do not exist. When the author needs the future, a clause replaces the participle: *Клиенты, которые откроют вклад до конца месяца, получат подарок* (“Clients who open a deposit before the end of the month will get a gift”).

Errors in a participle’s ending where there is no other word to confuse it with (*Документы, отправленных банком*, “documents sent by the bank”, with the wrong case) were covered in the lesson on agreement, and the trainer names them by that rule. The commas around these phrases were covered in the punctuation module.

The trainer shows a hiking club’s guide and a bank’s help page about deposits. Find the adverbial participle phrases whose action is not done by the subject, split phrases, participles that belong to the wrong word and forms the language does not have.`,
    ],
    practice: [
      quizSection('participle', bi('Причастный оборот', 'The participial phrase'), [
        mcq('m5.part.split', ['Как исправить «Переведённые деньги на вклад до шести вечера начнут приносить доход»?', 'How do you correct *Переведённые деньги на вклад до шести вечера начнут приносить доход* (“Money transferred to the deposit before six in the evening starts earning”, with the phrase split)?'], ['«Переведённые на вклад до шести вечера деньги начнут…»', '«Переведённые на вклад до шести вечера деньги начнут…»'], [
          [['Поставить запятые: «Переведённые деньги, на вклад до шести вечера, начнут…»', 'Add commas: «Переведённые деньги, на вклад до шести вечера, начнут…»'], ['Запятые не соединяют разорванный оборот: определяемое слово по-прежнему стоит внутри него.', 'Commas do not join a split phrase: the noun is still inside it.']],
          [['Оставить как есть', 'Leave it'], ['Слово «деньги» разрывает оборот «переведённые на вклад до шести вечера».', 'The word деньги splits the phrase переведённые на вклад до шести вечера.']],
        ], ['Оборот ставят целиком перед определяемым словом или целиком после него, выделив запятыми.', 'The phrase goes wholly before the noun or wholly after it, set off by commas.']),
        mcq('m5.part.future', ['Как исправить «Клиенты, откроющие вклад до конца месяца, получат подарок»?', 'How do you correct *Клиенты, откроющие вклад до конца месяца, получат подарок* (“Clients who will open a deposit…”, with a non-existent participle)?'], ['«Клиенты, которые откроют вклад до конца месяца, получат подарок»', '«Клиенты, которые откроют вклад до конца месяца, получат подарок»'], [
          [['«Клиенты, открывающие вклад до конца месяца, получат подарок»', '«Клиенты, открывающие вклад до конца месяца, получат подарок»'], ['Причастие настоящего времени сдвигает смысл: подарок получат те, кто открывает вклад сейчас, а не те, кто откроет его до конца месяца.', 'A present participle shifts the meaning to those opening a deposit now, not by the end of the month.']],
          [['Оставить как есть', 'Leave it'], ['Формы «откроющий» в языке нет: от глаголов совершенного вида не образуются причастия будущего времени.', 'The form откроющий does not exist: perfective verbs form no future participles.']],
        ], ['Причастий будущего времени нет, поэтому будущее время передают придаточной частью с «который».', 'There are no future participles, so the future is expressed by a clause with который.']),
      ]),
      trainer('trainer', 'proof.page', bi('Вычитка: обороты', 'Proofreading: participle phrases'), { texts: ['own-gram-participle-1', 'own-gram-participle-2'], count: 6, mix: { gram: 1 }, rules: ['gram.adverbial', 'gram.participle', 'gram.agreement'] }),
    ],
  },
});

const ORDER = topicLesson({
  id: 'proofreader.gram-order',
  title: bi('Порядок слов и двусмысленность', 'Word order and ambiguity'),
  summary: bi('Зависимые слова не на своём месте, частицы «только» и «даже», совпадение подлежащего и дополнения, местоимение и «который» с неясным антецедентом и вопрос автору', 'Dependent words out of place, the particles только and даже, a subject and an object of the same form, a pronoun or который with an unclear antecedent, and the query to the author'),
  minutes: 20,
  body: [
    `Порядок слов в русском предложении свободный, но не произвольный: зависимое слово стоит рядом с тем, к которому относится. Когда автор ставит его дальше, оно цепляется за ближайшее слово, и получается смешное или ложное утверждение: «Продаётся коляска для ребёнка до трёх лет с большими колёсами» — колёса оказались у ребёнка. Корректор переставляет оборот туда, где он относится к своему слову: «Продаётся коляска с большими колёсами для ребёнка до трёх лет».

Частицы «только», «даже», «лишь» ставят перед тем словом, которое они выделяют. «Скидка действует только на лыжи» ограничивает товары, а «скидка только действует на лыжи» говорит что-то неясное о самой скидке. «Даже опытные лыжники приходят к нам за советом» и «опытные лыжники даже приходят к нам» значат разное, и смысл почти всегда подсказывает, где частице место. Придаточная часть с «который» тоже должна стоять сразу после своего слова: в «Мы дарим подарочную карту постоянным покупателям, которую можно потратить до весны» её отделяет от «карты» чужое дополнение, и корректор переставляет слова.

Иногда двусмысленность возникает, даже когда все слова на месте. В предложении «Мать любит дочь» формы именительного и винительного падежа совпадают, и читатель понимает первое слово как подлежащее; если автор имел в виду обратное, предложение придётся перестроить. Местоимения «он», «его», «их» и слово «который» относят к ближайшему подходящему существительному: в «Продавец подберёт ботинки к лыжам и проверит их размер» неясно, о размере ботинок или лыж идёт речь, а в «дочь соседки, которая работает в библиотеке» — кто работает в библиотеке.

Здесь проходит граница работы корректора. Если смысл понятен из текста, как в примере с ботинками (ботинки подбирают к лыжам, а размер проверяют у ботинок), корректор заменяет местоимение существительным: «проверит размер ботинок». Если же смысл можно понять двумя способами и текст не помогает выбрать, корректор ничего не исправляет сам, а задаёт вопрос автору: отмечает место и пишет на поле или в комментарии «Автору: кто работает в библиотеке, дочь или соседка?». Исправленный наугад смысл опаснее, чем двусмысленность, потому что читатель уже не заметит ошибки.

В тренажёре перед вами частные объявления на городском портале и зимняя рассылка спортивного магазина. Во всех фразах с ошибками в тренажёре смысл ясен из текста, поэтому каждую можно исправить перестановкой слов или заменой местоимения.`,
    `English calls the same fault a misplaced modifier. Word order in a Russian sentence is free but not arbitrary: a dependent word stands next to the word it belongs to. When the author puts it further away, it attaches to the nearest word, and the result is a funny or false statement: *Продаётся коляска для ребёнка до трёх лет с большими колёсами* (“For sale: a pushchair for a child under three with big wheels”): the wheels now belong to the child. The proofreader moves the phrase to where it belongs to its own word: *Продаётся коляска с большими колёсами для ребёнка до трёх лет* (“For sale: a pushchair with big wheels for a child under three”).

The particles *только*, *лишь* (“only”) and *даже* (“even”) stand before the word they single out. *Скидка действует только на лыжи* (“The discount applies only to skis”) limits the goods, while *скидка только действует на лыжи* says something unclear about the discount itself. *Даже опытные лыжники приходят к нам за советом* (“Even experienced skiers come to us for advice”) and *опытные лыжники даже приходят к нам* (“experienced skiers even come to us”) mean different things, and the meaning nearly always shows where the particle belongs. A clause with *который* (“which”, “who”) must also follow its word directly: in *Мы дарим подарочную карту постоянным покупателям, которую можно потратить до весны* (“We give a gift card to regular customers, which can be spent until spring”) another object separates it from *карту* (“the card”), and the proofreader reorders the words.

Sometimes ambiguity arises even when every word is in place. In *Мать любит дочь* the nominative and accusative forms coincide, so the sentence can mean “The mother loves the daughter” or “The daughter loves the mother”, and the reader takes the first word as the subject; if the author meant the opposite, the sentence has to be rebuilt. The pronouns *он* (“he”, “it”), *его* (“his”, “its”), *их* (“their”) and the word *который* are read as referring to the nearest suitable noun: in *Продавец подберёт ботинки к лыжам и проверит их размер* (“The assistant will match boots to the skis and check their size”) it is unclear whether the size of the boots or of the skis is meant, and in *дочь соседки, которая работает в библиотеке* (“the neighbour’s daughter, who works at the library”) it is unclear who works at the library.

Here lies the limit of the proofreader’s work. If the meaning is clear from the text, as in the example with the boots (it is the boots whose size is checked, and the skis they are matched to), the proofreader replaces the pronoun with the noun: *проверит размер ботинок* (“will check the size of the boots”). If the meaning can be read two ways and the text does not help to choose, the proofreader corrects nothing on their own and queries the author: they mark the place and write in the margin or in a comment *Автору: кто работает в библиотеке, дочь или соседка?* (“To the author: who works at the library, the daughter or the neighbour?”). A meaning corrected by guesswork is more dangerous than an ambiguity, because the reader will no longer notice the error.

The trainer shows private ads on a town portal and a sports shop’s winter newsletter. In every sentence with an error in the trainer the meaning is clear from the text, so each one can be corrected by moving words or replacing a pronoun.`,
  ],
  practice: [
    quizSection('order', bi('Порядок слов и вопрос автору', 'Word order and the query to the author'), [
      mcq('m5.order.particle', ['Скидка распространяется на лыжи и не распространяется на другие товары. Как написать?', 'The discount covers skis and nothing else. How should it be written?'], ['Скидка действует только на лыжи', 'Скидка действует только на лыжи'], [
        [['Скидка только действует на лыжи', 'Скидка только действует на лыжи'], ['Частица стоит перед глаголом и выделяет действие, а ограничить нужно товар.', 'The particle stands before the verb and singles out the action, but it is the goods that must be limited.']],
        [['Только скидка действует на лыжи', 'Только скидка действует на лыжи'], ['Так получается, что на лыжи действует одна лишь скидка, а не другие условия.', 'This says that only the discount, and nothing else, applies to skis.']],
      ], ['«Только», «лишь» и «даже» ставят перед словом, которое они выделяют.', 'Только, лишь and даже stand before the word they single out.']),
      mcq('m5.order.query', ['В тексте: «Директор попросил менеджера показать его отчёт». Из соседних фраз неясно, чей это отчёт. Что делает корректор?', 'The text says *Директор попросил менеджера показать его отчёт* (“The director asked the manager to show his report”). The surrounding sentences do not make it clear whose report it is. What does the proofreader do?'], ['Задаёт вопрос автору', 'Queries the author'], [
        [['Заменяет «его» на «свой»', 'Replaces его with свой'], ['«Свой» тоже можно отнести к обоим людям, и корректор выбрал бы смысл наугад.', 'Свой can refer to either person too, and the proofreader would choose the meaning at random.']],
        [['Пишет «отчёт менеджера»', 'Writes отчёт менеджера (“the manager’s report”)'], ['Корректор не знает, чей отчёт имел в виду автор, и может исказить смысл.', 'The proofreader does not know whose report the author meant and may distort the meaning.']],
      ], ['Когда смысл можно понять двумя способами и текст не помогает выбрать, корректор отмечает место и спрашивает автора.', 'When the meaning can be read two ways and the text does not help to choose, the proofreader marks the place and asks the author.']),
      { id: 'proofreader.m5.order.which-query', kind: 'multi', prompt: bi('В каких фразах корректор не исправляет сам, а задаёт вопрос автору? Соседние предложения смысл не проясняют.', 'In which sentences does the proofreader not correct anything but query the author? The surrounding sentences do not make the meaning clear.'), options: [
        { id: 'a', text: bi('«Дочь соседки, которая работает в библиотеке, обещала помочь с ремонтом»', '*Дочь соседки, которая работает в библиотеке, обещала помочь с ремонтом* (“The neighbour’s daughter, who works at the library, promised to help with the repairs”)'), correct: true, why: bi('Работать в библиотеке может и дочь, и соседка, и выбрать между ними корректор не может.', 'Either the daughter or the neighbour may work at the library, and the proofreader cannot choose between them.') },
        { id: 'b', text: bi('«Директор попросил менеджера показать его отчёт»', '*Директор попросил менеджера показать его отчёт* (“The director asked the manager to show his report”)'), correct: true, why: bi('Отчёт может принадлежать и директору, и менеджеру, поэтому нужен вопрос.', 'The report may be the director’s or the manager’s, so a query is needed.') },
        { id: 'c', text: bi('«Продаётся коляска для ребёнка до трёх лет с большими колёсами»', '*Продаётся коляска для ребёнка до трёх лет с большими колёсами* (“For sale: a pushchair for a child under three with big wheels”)'), why: bi('Колёса бывают только у коляски, поэтому смысл ясен, и корректор сам переставляет оборот.', 'Only the pushchair can have wheels, so the meaning is clear and the proofreader moves the phrase on their own.') },
        { id: 'd', text: bi('«Скидка только действует на лыжи»', '*Скидка только действует на лыжи* (“The discount only applies to skis”, with the particle before the verb)'), why: bi('Смысл ясен из соседних фраз о товарах, и корректор сам переносит частицу: «действует только на лыжи».', 'The meaning is clear from the sentences about the goods, and the proofreader moves the particle on their own: действует только на лыжи.') },
      ], explain: bi('Корректор исправляет сам, когда смысл ясен из текста, и спрашивает автора, когда фразу можно понять двумя способами и выбрать между ними нельзя.', 'The proofreader corrects on their own when the meaning is clear from the text, and queries the author when the sentence can be read two ways and there is no way to choose.') } as QuizItem,
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка: порядок слов', 'Proofreading: word order'), { texts: ['own-gram-order-1', 'own-gram-order-2'], count: 4, mix: { gram: 1 }, rules: ['gram.order', 'gram.ambiguity'] }),
  ],
});

const PRACTICE = topicLesson({
  id: 'proofreader.gram-practice',
  title: bi('Как исправить ошибку, не переписывая автора', 'Correcting an error without rewriting the author'),
  summary: bi('Наименьшая правка, варианты нормы, которые корректор оставляет, вопрос автору и вычитка по всем правилам модуля, в том числе на время', 'The smallest change, the variant norms a proofreader leaves alone, the query to the author, and proofreading against every rule of the module, including a timed page'),
  minutes: 35,
  body: [
    `Грамматическую ошибку почти всегда можно исправить несколькими способами, и корректор выбирает тот, который меньше всего меняет текст. Причина в разделении работы: за смысл и стиль отвечают автор и редактор, а корректор приводит текст к норме и не вмешивается в то, как автор строит фразу. Поэтому корректор меняет окончание, а не слово, слово, а не оборот, и оборот, а не предложение. В «Список книг опубликованы» он исправляет одно окончание, в «отмечают о том, что» убирает два лишних слова, в «Записавшиеся участники на поход» переставляет одно существительное.

Из нескольких верных исправлений корректор выбирает то, которое ближе к словам автора. Деепричастный оборот с чужим подлежащим проще всего превратить в придаточную часть: так главная часть остаётся нетронутой. Однородные члены с разным управлением получают каждый своё дополнение, но слова автора остаются на месте.

Варианты нормы корректор не исправляет. Если норма допускает обе формы, как «большинство читателей знает» и «знают», выбор принадлежит автору или руководству по стилю издания. Корректор вправе привести такие места к одному виду, только когда этого требует руководство по стилю.

Если ошибку нельзя исправить, не выбирая между двумя смыслами или не переписывая предложение целиком, корректор задаёт вопрос. На бумажном оттиске его пишут карандашом на поле напротив строки, в PDF оставляют комментарий, а в документе с режимом рецензирования — примечание. Вопрос формулируют так, чтобы на него можно было ответить коротко: «Автору: чей отчёт — директора или менеджера?». Исправлять такое место без вопроса нельзя, даже если корректор уверен, что угадал.

В этом уроке два тренажёра. Первый — страница правил фитнес-клуба с ошибками всех видов, которые разбирал модуль. Второй даёт пять минут на анонс выставки в городском музее: таймер запускается кнопкой «Начать вычитку на время», и когда время кончится, работа проверяется сама.`,
    `A grammar error can nearly always be corrected in several ways, and the proofreader chooses the one that changes the text least. The reason is the division of labour: the author and the editor are responsible for meaning and style, while the proofreader brings the text into line with the norm and does not interfere with how the author builds a sentence. So the proofreader changes an ending rather than a word, a word rather than a phrase, and a phrase rather than a sentence. In *Список книг опубликованы* they correct one ending, in *отмечают о том, что* they remove two superfluous words, and in *Записавшиеся участники на поход* they move one noun.

Of several correct fixes the proofreader chooses the one closer to the author’s words. An adverbial participle phrase with the wrong subject is most easily turned into a subordinate clause, which leaves the main clause untouched. Homogeneous parts that govern different cases each get their own object, but the author’s words stay in place.

The proofreader does not correct variant norms. When the norm allows both forms, like *большинство читателей знает* and *знают* (“most readers know”, singular and plural), the choice belongs to the author or to the publication’s style guide. The proofreader may bring such places into line only when the style guide requires it.

If an error cannot be corrected without choosing between two meanings or rewriting the whole sentence, the proofreader queries it. On a paper proof the query is written in pencil in the margin next to the line, in a PDF or a document with tracked changes it goes in a comment. The query is worded so that it can be answered briefly: *Автору: чей отчёт — директора или менеджера?* (“To the author: whose report, the director’s or the manager’s?”). Such a place must not be corrected without a query, even when the proofreader is sure they have guessed right.

This lesson has two trainers. The first is a fitness club’s rules page with errors of every kind the module covered. The second gives you five minutes for a museum’s exhibition announcement: the timer starts when you press “Start the timed page”, and when time runs out, the work is checked automatically.`,
  ],
  practice: [
    quizSection('minimal', bi('Наименьшая правка', 'The smallest change'), [
      mcq('m5.min.choose', ['Как корректор исправит «Пополнив вклад, проценты будут начислены на новую сумму»?', 'How does a proofreader correct *Пополнив вклад, проценты будут начислены на новую сумму* (“Having topped up the deposit, interest will be credited on the new amount”)?'], ['«Если вы пополните вклад, проценты будут начислены на новую сумму»', '«Если вы пополните вклад, проценты будут начислены на новую сумму»'], [
        [['«Пополнение вклада увеличивает сумму, на которую начисляются проценты»', '«Пополнение вклада увеличивает сумму, на которую начисляются проценты»'], ['Фраза верна, но написана заново: так правит редактор, а не корректор.', 'The sentence is correct but written anew: that is an editor’s change, not a proofreader’s.']],
        [['Задаст вопрос автору', 'Queries the author'], ['Смысл ясен, а исправление небольшое, поэтому вопрос не нужен.', 'The meaning is clear and the fix is small, so no query is needed.']],
      ], ['Деепричастный оборот проще всего превратить в придаточную часть: главная часть автора остаётся нетронутой.', 'The adverbial participle phrase is most easily turned into a subordinate clause, which leaves the author’s main clause untouched.']),
      order('m5.min.steps', ['Расставьте по порядку шаги, которые корректор делает, когда встречает подозрительную фразу.', 'Put in order the steps a proofreader takes on meeting a suspicious sentence.'], [
        [['Найти подлежащее, сказуемое и слово, к которому относится оборот', 'Find the subject, the predicate and the word the phrase belongs to'], ['Без этого не понять, есть ли ошибка.', 'Without this you cannot tell whether there is an error.']],
        [['Проверить по словарю или справочнику, не допускает ли норма обе формы', 'Check in a dictionary or a reference book whether the norm allows both forms'], ['Вариант нормы корректор не исправляет.', 'A proofreader does not correct a variant norm.']],
        [['Если смысл ясен, исправить ошибку наименьшей правкой', 'If the meaning is clear, correct the error with the smallest change'], ['Корректор меняет окончание, а не слово, и слово, а не предложение.', 'A proofreader changes an ending rather than a word, and a word rather than a sentence.']],
        [['Если смысл неясен, отметить место и задать вопрос автору', 'If the meaning is unclear, mark the place and query the author'], ['Исправлять наугад нельзя.', 'Correcting by guesswork is not allowed.']],
      ], ['Сначала понять, как устроена фраза, затем убедиться, что это ошибка, а не вариант нормы, и только потом исправлять или спрашивать.', 'First understand how the sentence is built, then make sure it is an error and not a variant norm, and only then correct it or query it.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка по всем правилам модуля', 'Proofreading against every rule of the module'), { text: 'own-gram-practice-1', count: 8, mix: { gram: 1 }, rules: MODULE_RULES }),
    trainer('timed', 'proof.page', bi('Страница на время', 'The timed page'), { timed: 300, text: 'own-gram-practice-2', count: 7, mix: { gram: 1 }, rules: MODULE_RULES }, 'exit'),
  ],
});

// The check: every slot asks one point in three situations, and the attempt's seed picks one of them.
const SLOTS: QuizItem[][] = [
  [
    mcq('m5.check.list-a', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Перечень документов, которые нужны для записи, висит у входа', 'Перечень документов, которые нужны для записи, висит у входа'], [
      [['Перечень документов, которые нужны для записи, висят у входа', 'Перечень документов, которые нужны для записи, висят у входа'], ['Подлежащее — «перечень», поэтому сказуемое стоит в единственном числе.', 'The subject is перечень (“the list”), so the predicate is singular.']],
      [['Перечень документов, которые нужен для записи, висит у входа', 'Перечень документов, которые нужен для записи, висит у входа'], ['В придаточной части подлежащее «которые», и сказуемое при нём стоит во множественном числе.', 'The subject of the clause is которые, so its predicate is plural.']],
    ], ['Сказуемое согласуется со своим подлежащим, а не с ближайшим словом.', 'A predicate agrees with its own subject, not with the nearest word.']),
    mcq('m5.check.list-b', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Расписание занятий, которые пройдут в январе, обновлено', 'Расписание занятий, которые пройдут в январе, обновлено'], [
      [['Расписание занятий, которые пройдут в январе, обновлены', 'Расписание занятий, которые пройдут в январе, обновлены'], ['Подлежащее — «расписание», а не «занятий».', 'The subject is расписание (“the timetable”), not занятий.']],
      [['Расписание занятий, которое пройдут в январе, обновлено', 'Расписание занятий, которое пройдут в январе, обновлено'], ['Пройдут занятия, поэтому в придаточной части нужно «которые».', 'It is the classes that will take place, so the clause needs которые.']],
    ], ['Слова между подлежащим и сказуемым на согласование не влияют.', 'Words between the subject and the predicate do not affect agreement.']),
    mcq('m5.check.list-c', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Стоимость билетов, проданных онлайн, указана в письме', 'Стоимость билетов, проданных онлайн, указана в письме'], [
      [['Стоимость билетов, проданных онлайн, указаны в письме', 'Стоимость билетов, проданных онлайн, указаны в письме'], ['Подлежащее — «стоимость», поэтому сказуемое стоит в единственном числе и женском роде.', 'The subject is стоимость (“the price”), so the predicate is singular and feminine.']],
      [['Стоимость билетов, проданных онлайн, указан в письме', 'Стоимость билетов, проданных онлайн, указан в письме'], ['«Стоимость» женского рода: «указана».', 'Стоимость is feminine: указана.']],
    ], ['Оборот между подлежащим и сказуемым не меняет их согласования.', 'A phrase between the subject and the predicate does not change their agreement.']),
  ],
  [
    mcq('m5.check.who-a', ['Как правильно?', 'Which is correct?'], ['Тот, кто опоздал на экскурсию, может присоединиться к следующей группе', 'Тот, кто опоздал на экскурсию, может присоединиться к следующей группе'], [
      [['Тот, кто опоздали на экскурсию, может присоединиться к следующей группе', 'Тот, кто опоздали на экскурсию, может присоединиться к следующей группе'], ['«Кто» требует единственного числа.', 'Кто takes the singular.']],
      [['Тот, кто опоздал на экскурсию, могут присоединиться к следующей группе', 'Тот, кто опоздал на экскурсию, могут присоединиться к следующей группе'], ['Подлежащее главной части — «тот», и сказуемое при нём стоит в единственном числе.', 'The subject of the main clause is тот, so its predicate is singular.']],
    ], ['После «тот, кто» сказуемые обеих частей стоят в единственном числе.', 'After тот, кто the predicates of both clauses are singular.']),
    mcq('m5.check.who-b', ['Как правильно?', 'Which is correct?'], ['Каждый, кто записался на мастер-класс, получит материалы', 'Каждый, кто записался на мастер-класс, получит материалы'], [
      [['Каждый, кто записались на мастер-класс, получит материалы', 'Каждый, кто записались на мастер-класс, получит материалы'], ['«Кто» требует единственного числа.', 'Кто takes the singular.']],
      [['Каждый, кто записался на мастер-класс, получат материалы', 'Каждый, кто записался на мастер-класс, получат материалы'], ['Подлежащее главной части — «каждый», и сказуемое при нём стоит в единственном числе.', 'The subject of the main clause is каждый (“everyone”), so its predicate is singular.']],
    ], ['После «каждый, кто» сказуемые обеих частей стоят в единственном числе.', 'After каждый, кто the predicates of both clauses are singular.']),
    mcq('m5.check.who-c', ['Как правильно?', 'Which is correct?'], ['Тот, кто первым ответит на вопрос, выиграет билет', 'Тот, кто первым ответит на вопрос, выиграет билет'], [
      [['Тот, кто первым ответят на вопрос, выиграет билет', 'Тот, кто первым ответят на вопрос, выиграет билет'], ['«Кто» требует единственного числа.', 'Кто takes the singular.']],
      [['Тот, кто первым ответит на вопрос, выиграют билет', 'Тот, кто первым ответит на вопрос, выиграют билет'], ['Подлежащее главной части — «тот», и сказуемое при нём стоит в единственном числе.', 'The subject of the main clause is тот, so its predicate is singular.']],
    ], ['«Тот, кто ответит, выиграет»: местоимение «кто» и слово «тот» требуют единственного числа.', 'Тот, кто ответит, выиграет (“whoever answers wins”): кто and тот take the singular.']),
  ],
  [
    mcq('m5.check.you-a', ['Покупателю пишут на «вы». Как правильно?', 'A customer is addressed with the polite вы. Which is correct?'], ['Вы записаны на примерку в пятницу', 'Вы записаны на примерку в пятницу'], [
      [['Вы записан на примерку в пятницу', 'Вы записан на примерку в пятницу'], ['Краткое причастие при вежливом «вы» стоит во множественном числе.', 'A short participle with the polite вы is plural.']],
      [['Вы записана на примерку в пятницу', 'Вы записана на примерку в пятницу'], ['Даже если покупатель — женщина, краткая форма при «вы» стоит во множественном числе.', 'Even for a woman, the short form with вы is plural.']],
    ], ['При вежливом «вы» глагол и краткие формы стоят во множественном числе.', 'With the polite вы the verb and short forms are plural.']),
    mcq('m5.check.you-b', ['Клиентке пишут на «вы». Какое предложение написано без ошибки?', 'A client, a woman, is addressed with the polite вы. Which sentence has no error?'], ['Вы наша постоянная клиентка', 'Вы наша постоянная клиентка'], [
      [['Вы наши постоянные клиентки', 'Вы наши постоянные клиентки'], ['Существительное в сказуемом согласуется с тем, кто стоит за «вы», и остаётся в единственном числе.', 'A noun in the predicate agrees with the person behind вы and stays singular.']],
      [['Вы были нашей постоянной клиенткой и получил скидку', 'Вы были нашей постоянной клиенткой и получил скидку'], ['Глагол при «вы» стоит во множественном числе: «получили».', 'The verb with вы is plural: получили.']],
    ], ['При «вы» глагол стоит во множественном числе, а существительное и полное прилагательное — в единственном.', 'With вы the verb is plural, while a noun or a full adjective is singular.']),
    mcq('m5.check.you-c', ['Покупателю пишут на «вы». Как правильно?', 'A customer is addressed with the polite вы. Which is correct?'], ['Вы уже оплатили заказ?', 'Вы уже оплатили заказ?'], [
      [['Вы уже оплатил заказ?', 'Вы уже оплатил заказ?'], ['Глагол при вежливом «вы» стоит во множественном числе.', 'The verb with the polite вы is plural.']],
      [['Вы уже оплатило заказ?', 'Вы уже оплатило заказ?'], ['Средний род при «вы» невозможен: глагол стоит во множественном числе.', 'The neuter is impossible with вы: the verb is plural.']],
    ], ['«Вы оплатили», «вы записаны»: при вежливом «вы» глагол стоит во множественном числе.', 'Вы оплатили (“you have paid”), вы записаны: with the polite вы the verb is plural.']),
  ],
  [
    mcq('m5.check.variant-a', ['Автор написал: «Ряд читателей прислали отзывы и попросили продлить выставку». Что делает корректор?', 'The author wrote *Ряд читателей прислали отзывы и попросили продлить выставку* (“A number of readers sent feedback and asked to extend the exhibition”). What does the proofreader do?'], ['Оставляет как есть', 'Leaves it as it is'], [
      [['Исправляет на «прислал» и «попросил»', 'Changes it to прислал and попросил'], ['Речь идёт о людях, и сказуемых два, поэтому множественное число допустимо.', 'The sentence is about people and has two predicates, so the plural is allowed.']],
      [['Задаёт вопрос автору', 'Queries the author'], ['Смысл ясен, форма допустима, и вопрос не нужен.', 'The meaning is clear and the form is allowed, so no query is needed.']],
    ], ['При «ряд», «большинство», «часть» и существительном в родительном падеже множественного числа норма допускает оба числа, а когда речь идёт о людях, множественное особенно уместно.', 'With ряд, большинство, часть and a noun in the genitive plural the norm allows both numbers, and the plural fits especially well when people are meant.']),
    mcq('m5.check.variant-b', ['Какая правка корректора лишняя?', 'Which of the proofreader’s changes is unnecessary?'], ['«В группе осталось три места» → «остались три места»', '«В группе осталось три места» → «остались три места»'], [
      [['«Двадцать один читатель записались» → «записался»', '«Двадцать один читатель записались» → «записался»'], ['Эта правка нужна: при числительном на «один» сказуемое стоит в единственном числе.', 'This change is needed: with a numeral ending in один the predicate is singular.']],
      [['«Вы записан» → «вы записаны»', '«Вы записан» → «вы записаны»'], ['Эта правка нужна: краткая форма при «вы» стоит во множественном числе.', 'This change is needed: the short form with вы is plural.']],
    ], ['При сочетании с числительным «три» норма допускает оба числа, и корректор такое сказуемое не исправляет.', 'With the numeral три the norm allows both numbers, and the proofreader leaves such a predicate alone.']),
    mcq('m5.check.variant-c', ['Автор написал: «Большинство заказов доставляется за сутки». Что делает корректор?', 'The author wrote *Большинство заказов доставляется за сутки* (“Most orders are delivered within a day”). What does the proofreader do?'], ['Оставляет как есть', 'Leaves it as it is'], [
      [['Исправляет на «доставляются»', 'Changes it to доставляются'], ['Единственное число при «большинство» — основной вариант, тем более что речь идёт о предметах.', 'The singular after большинство is the main option, all the more so with things rather than people.']],
      [['Задаёт вопрос автору', 'Queries the author'], ['Фраза верна и понятна, вопрос не нужен.', 'The sentence is correct and clear, so no query is needed.']],
    ], ['Со словом «большинство» сказуемое обычно стоит в единственном числе, а множественное тоже допустимо и особенно уместно, когда речь идёт о людях.', 'With большинство the predicate is usually singular; the plural is allowed too and fits especially well when the sentence is about people.']),
  ],
  [
    mcq('m5.check.apposition-a', ['Как правильно?', 'Which is correct?'], ['Статья вышла в журнале «Домашний мастер»', 'Статья вышла в журнале «Домашний мастер»'], [
      [['Статья вышла в журнале «Домашнем мастере»', 'Статья вышла в журнале «Домашнем мастере»'], ['После родового слова «журнал» название в кавычках не склоняется.', 'After the generic word журнал a name in quotation marks does not decline.']],
      [['Статья вышла в журнале «Домашнего мастера»', 'Статья вышла в журнале «Домашнего мастера»'], ['Родительный падеж здесь ничем не оправдан.', 'Nothing calls for the genitive here.']],
    ], ['«В журнале „Домашний мастер“», но «в „Домашнем мастере“».', 'в журнале «Домашний мастер» (“in the magazine «Домашний мастер»”), but в «Домашнем мастере».']),
    mcq('m5.check.apposition-b', ['Как правильно?', 'Which is correct?'], ['Претензию отправьте поставщику, компании «Чистый дом»', 'Претензию отправьте поставщику, компании «Чистый дом»'], [
      [['Претензию отправьте поставщику, компания «Чистый дом»', 'Претензию отправьте поставщику, компания «Чистый дом»'], ['Приложение «компания» стоит в том же падеже, что и «поставщику».', 'The apposition компания takes the case of поставщику.']],
      [['Претензию отправьте поставщику, компании «Чистому дому»', 'Претензию отправьте поставщику, компании «Чистому дому»'], ['Название в кавычках после слова «компания» не склоняется.', 'A name in quotation marks after компания does not decline.']],
    ], ['Приложение согласуется в падеже с определяемым словом, а название в кавычках после родового слова остаётся неизменным.', 'An apposition agrees in case with its noun, and a name in quotation marks after a generic word stays unchanged.']),
    mcq('m5.check.apposition-c', ['Как правильно?', 'Which is correct?'], ['Письмо пришло от организатора, фонда «Добрые соседи»', 'Письмо пришло от организатора, фонда «Добрые соседи»'], [
      [['Письмо пришло от организатора, фонд «Добрые соседи»', 'Письмо пришло от организатора, фонд «Добрые соседи»'], ['Приложение «фонд» стоит в том же падеже, что и «организатора».', 'The apposition фонд takes the case of организатора.']],
      [['Письмо пришло от организатора, фонда «Добрых соседей»', 'Письмо пришло от организатора, фонда «Добрых соседей»'], ['Название в кавычках после слова «фонд» не склоняется.', 'A name in quotation marks after фонд does not decline.']],
    ], ['Приложение согласуется в падеже с определяемым словом: «от организатора, фонда», а название в кавычках остаётся неизменным.', 'An apposition agrees in case with its noun (от организатора, фонда, both genitive), and the name in quotation marks stays unchanged.']),
  ],
  [
    mcq('m5.check.abbr-a', ['ЛТП — Лесное туристическое партнёрство. Как правильно?', 'ЛТП stands for Лесное туристическое партнёрство (“Forest Tourism Partnership”). Which is correct?'], ['ЛТП открыло новый маршрут', 'ЛТП открыло новый маршрут'], [
      [['ЛТП открыл новый маршрут', 'ЛТП открыл новый маршрут'], ['Главное слово расшифровки — «партнёрство», а оно среднего рода.', 'The head word of the full form is партнёрство, which is neuter.']],
      [['ЛТП открыла новый маршрут', 'ЛТП открыла новый маршрут'], ['Женский род здесь ничем не оправдан, потому что главное слово — «партнёрство».', 'Nothing calls for the feminine, because the head word is партнёрство.']],
    ], ['Сложносокращённое слово получает род главного слова расшифровки.', 'An abbreviation takes the gender of the head word of its full form.']),
    mcq('m5.check.abbr-b', ['ГТК — Городская транспортная компания. Как правильно?', 'ГТК stands for Городская транспортная компания (“City Transport Company”). Which is correct?'], ['ГТК закрыла на ремонт трамвайную линию', 'ГТК закрыла на ремонт трамвайную линию'], [
      [['ГТК закрыл на ремонт трамвайную линию', 'ГТК закрыл на ремонт трамвайную линию'], ['Главное слово расшифровки — «компания», а оно женского рода.', 'The head word of the full form is компания, which is feminine.']],
      [['ГТК закрыло на ремонт трамвайную линию', 'ГТК закрыло на ремонт трамвайную линию'], ['Средний род здесь ничем не оправдан, потому что главное слово — «компания».', 'Nothing calls for the neuter, because the head word is компания.']],
    ], ['Род сокращения определяет главное слово расшифровки: «ГТК (компания) закрыла».', 'The gender of an abbreviation comes from the head word of its full form: ГТК (компания) закрыла (“closed”, feminine).']),
    mcq('m5.check.abbr-c', ['ЦГБ — Центральная городская библиотека. Как правильно?', 'ЦГБ stands for Центральная городская библиотека (“Central City Library”). Which is correct?'], ['ЦГБ продлила часы работы', 'ЦГБ продлила часы работы'], [
      [['ЦГБ продлил часы работы', 'ЦГБ продлил часы работы'], ['Главное слово расшифровки — «библиотека», а оно женского рода.', 'The head word of the full form is библиотека, which is feminine.']],
      [['ЦГБ продлило часы работы', 'ЦГБ продлило часы работы'], ['Средний род здесь ничем не оправдан, потому что главное слово — «библиотека».', 'Nothing calls for the neuter, because the head word is библиотека.']],
    ], ['Сложносокращённое слово получает род главного слова расшифровки: «ЦГБ (библиотека) продлила».', 'An abbreviation takes the gender of the head word of its full form: ЦГБ (библиотека) продлила (“extended”, feminine).']),
  ],
  [
    mcq('m5.check.blend-a', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Эксперты отмечают, что спрос на велосипеды вырос', 'Эксперты отмечают, что спрос на велосипеды вырос'], [
      [['Эксперты отмечают о том, что спрос на велосипеды вырос', 'Эксперты отмечают о том, что спрос на велосипеды вырос'], ['Это смешение «отмечать, что» и «говорить о том, что».', 'This blends отмечать, что and говорить о том, что.']],
      [['Эксперты указывают о росте спроса на велосипеды', 'Эксперты указывают о росте спроса на велосипеды'], ['«Указывать» требует «на»: «указывают на рост».', 'Указывать takes на: указывают на рост.']],
    ], ['Глагол сохраняет своё управление: «отмечать, что», «указывать на», «говорить о».', 'A verb keeps its own government: отмечать, что; указывать на; говорить о.']),
    mcq('m5.check.blend-b', ['Как правильно?', 'Which is correct?'], ['Такая забота свойственна всем хорошим ветеринарам', 'Такая забота свойственна всем хорошим ветеринарам'], [
      [['Такая забота свойственна для всех хороших ветеринаров', 'Такая забота свойственна для всех хороших ветеринаров'], ['«Свойственно» требует дательного падежа без предлога; «для» пришло от слова «характерно».', 'Свойственно takes the dative without a preposition; для comes from характерно.']],
      [['Такая забота характерна всем хорошим ветеринарам', 'Такая забота характерна всем хорошим ветеринарам'], ['«Характерно» требует предлога «для»: «характерна для всех».', 'Характерно takes для: характерна для всех.']],
    ], ['«Свойственно кому», но «характерно для кого».', 'свойственно кому (dative), but характерно для кого.']),
    mcq('m5.check.blend-c', ['Как правильно?', 'Which is correct?'], ['Критик написал рецензию на новый роман', 'Критик написал рецензию на новый роман'], [
      [['Критик написал рецензию о новом романе', 'Критик написал рецензию о новом романе'], ['С предлогом «о» сочетается слово «отзыв», а рецензию пишут на книгу.', 'It is отзыв that combines with о; a review (рецензия) is written на a book.']],
      [['Критик написал рецензию по новому роману', 'Критик написал рецензию по новому роману'], ['Предлог «по» со словом «рецензия» не сочетается: рецензию пишут на книгу.', 'Рецензия does not combine with по: a review is written на a book.']],
    ], ['«Рецензия на книгу», но «отзыв о книге».', 'рецензия на книгу (“a review of a book”), but отзыв о книге (“feedback on a book”).']),
  ],
  [
    mcq('m5.check.homo-a', ['Как исправить «Мы поддерживаем и помогаем начинающим авторам»?', 'How do you correct *Мы поддерживаем и помогаем начинающим авторам* (“We support and help new authors”)?'], ['«Мы поддерживаем начинающих авторов и помогаем им»', '«Мы поддерживаем начинающих авторов и помогаем им»'], [
      [['«Мы поддерживаем и помогаем начинающих авторов»', '«Мы поддерживаем и помогаем начинающих авторов»'], ['Теперь дополнение не подходит второму глаголу: помогают кому, а не кого.', 'Now the object does not suit the second verb: помогать takes the dative.']],
      [['Оставить как есть', 'Leave it'], ['Поддерживают кого, а помогают кому: общее дополнение подходит только одному глаголу.', 'Поддерживать takes the accusative and помогать the dative: the shared object suits only one verb.']],
    ], ['Каждому из однородных членов с разным управлением дают своё дополнение, второе — местоимением.', 'Each homogeneous part that governs a different case gets its own object, the second as a pronoun.']),
    mcq('m5.check.homo-b', ['В каком предложении однородные члены объединены верно?', 'In which sentence are the homogeneous parts joined correctly?'], ['Оформите и оплатите заказ до пятницы', 'Оформите и оплатите заказ до пятницы'], [
      [['Изучите и следуйте инструкции перед установкой', 'Изучите и следуйте инструкции перед установкой'], ['Изучают что, а следуют чему: общее дополнение подходит только второму глаголу.', 'Изучить takes the accusative and следовать the dative: the shared object suits only the second verb.']],
      [['Проверьте и распишитесь в накладной', 'Проверьте и распишитесь в накладной'], ['Проверяют что, а расписываются в чём: управление разное.', 'Проверить takes the accusative and расписаться takes в: the government differs.']],
    ], ['Общее дополнение возможно, только когда оба слова требуют одного падежа: «оформите и оплатите заказ».', 'A shared object works only when both words take the same case: оформите и оплатите заказ (“place and pay for the order”).']),
    mcq('m5.check.homo-c', ['Как исправить «Жильцы любят и гордятся своим двором»?', 'How do you correct *Жильцы любят и гордятся своим двором* (“The residents love and are proud of their courtyard”)?'], ['«Жильцы любят свой двор и гордятся им»', '«Жильцы любят свой двор и гордятся им»'], [
      [['«Жильцы любят и гордятся свой двор»', '«Жильцы любят и гордятся свой двор»'], ['«Гордиться» требует творительного падежа, и теперь ошибка перешла на другой глагол.', 'Гордиться takes the instrumental, so the error has now moved to the other verb.']],
      [['Поставить запятую: «Жильцы любят, и гордятся своим двором»', 'Add a comma: «Жильцы любят, и гордятся своим двором»'], ['Запятая не исправляет управление, а перед одиночным «и» между однородными членами она не нужна.', 'A comma does not fix government, and no comma goes before a single и between homogeneous parts.']],
    ], ['Любят что, а гордятся чем: каждому глаголу своё дополнение.', 'Любить takes the accusative and гордиться the instrumental: each verb gets its own object.']),
  ],
  [
    mcq('m5.check.adv-a', ['В каком предложении нет ошибки?', 'Which sentence has no error?'], ['Оформив заказ, вы получите письмо с номером', 'Оформив заказ, вы получите письмо с номером'], [
      [['Оформив заказ, вам придёт письмо с номером', 'Оформив заказ, вам придёт письмо с номером'], ['Заказ оформляет покупатель, а подлежащее главной части — «письмо».', 'The customer places the order, but the subject of the main clause is письмо (“the letter”).']],
      [['Оформив заказ, письмо с номером будет отправлено', 'Оформив заказ, письмо с номером будет отправлено'], ['В страдательном обороте подлежащее — «письмо», а оформляет заказ покупатель.', 'In the passive clause the subject is письмо, while the customer places the order.']],
    ], ['Действие деепричастия совершает подлежащее главной части: оформляете и получаете вы.', 'The action of the adverbial participle is done by the subject of the main clause: you place and you receive.']),
    mcq('m5.check.adv-b', ['Какое предложение норма допускает?', 'Which sentence does the norm allow?'], ['Готовясь к походу, проверьте снаряжение', 'Готовясь к походу, проверьте снаряжение'], [
      [['Готовясь к походу, снаряжение было проверено', 'Готовясь к походу, снаряжение было проверено'], ['Готовится не снаряжение: в страдательном обороте действует не подлежащее.', 'It is not the equipment that prepares: in the passive clause the doer is not the subject.']],
      [['Готовясь к походу, у меня порвался рюкзак', 'Готовясь к походу, у меня порвался рюкзак'], ['Готовится человек, а подлежащее — «рюкзак»: ошибка, как в чеховском примере.', 'A person prepares, but the subject is рюкзак (“the rucksack”): the error of Chekhov’s example.']],
    ], ['В повелительном предложении деепричастие относится к тому, к кому обращаются, и оборот верен.', 'In an imperative sentence the adverbial participle refers to the person addressed, and the phrase is right.']),
    mcq('m5.check.adv-c', ['Как корректор исправит «Войдя в зал, гостей встречает экскурсовод»?', 'How does a proofreader correct *Войдя в зал, гостей встречает экскурсовод* (“Having entered the hall, the guide meets the guests”)?'], ['«Когда гости входят в зал, их встречает экскурсовод»', '«Когда гости входят в зал, их встречает экскурсовод»'], [
      [['Оставит как есть', 'Leave it'], ['В зал входят гости, а подлежащее главной части — «экскурсовод».', 'The guests enter the hall, but the subject of the main clause is экскурсовод (“the guide”).']],
      [['«Войдя в зал, гостей встречают экскурсоводы»', '«Войдя в зал, гостей встречают экскурсоводы»'], ['Число изменилось, но входят по-прежнему гости, а не экскурсоводы.', 'The number has changed, but it is still the guests who enter, not the guides.']],
    ], ['Деепричастный оборот с чужим подлежащим превращают в придаточную часть, сохранив главную часть автора.', 'An adverbial participle phrase with the wrong subject becomes a subordinate clause, and the author’s main clause stays.']),
  ],
  [
    mcq('m5.check.part-a', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Прибывшие на праздник гости получат программу', 'Прибывшие на праздник гости получат программу'], [
      [['Прибывшие гости на праздник получат программу', 'Прибывшие гости на праздник получат программу'], ['Слово «гости» разрывает оборот «прибывшие на праздник».', 'The word гости splits the phrase прибывшие на праздник.']],
      [['Прибывшие на праздник, гости получат программу', 'Прибывшие на праздник, гости получат программу'], ['Оборот перед определяемым словом запятой не выделяют.', 'A phrase before its noun takes no comma.']],
    ], ['Оборот стоит целиком перед определяемым словом без запятой или целиком после него с запятыми.', 'A phrase goes wholly before its noun without a comma or wholly after it with commas.']),
    mcq('m5.check.part-b', ['Как правильно?', 'Which is correct?'], ['Мы публикуем рассказы читателей, приславших их на конкурс', 'Мы публикуем рассказы читателей, приславших их на конкурс'], [
      [['Мы публикуем рассказы читателей, приславшие их на конкурс', 'Мы публикуем рассказы читателей, приславшие их на конкурс'], ['Прислали читатели, а причастие согласовано с «рассказы».', 'The readers sent them, but the participle agrees with рассказы.']],
      [['Мы публикуем рассказы читателей, пришлющих их на конкурс', 'Мы публикуем рассказы читателей, пришлющих их на конкурс'], ['Формы «пришлющий» нет: причастий будущего времени в языке не бывает.', 'The form пришлющий does not exist: there are no future participles.']],
    ], ['Причастие согласуется со словом, к которому относится по смыслу: читателей (каких?) приславших.', 'A participle agrees with the word it belongs to by meaning: читателей (каких?) приславших (“of the readers who sent”).']),
    mcq('m5.check.part-c', ['Как исправить «Участники, напишущие эссе, получат сертификат»?', 'How do you correct *Участники, напишущие эссе, получат сертификат* (“Participants who will write an essay…”, with a non-existent participle)?'], ['«Участники, которые напишут эссе, получат сертификат»', '«Участники, которые напишут эссе, получат сертификат»'], [
      [['«Участники, пишущие эссе, получат сертификат»', '«Участники, пишущие эссе, получат сертификат»'], ['Настоящее время меняет смысл: сертификат получат те, кто пишет эссе сейчас, а не те, кто его закончит.', 'The present tense changes the meaning: those who are writing now, not those who will finish.']],
      [['Оставить как есть', 'Leave it'], ['Формы «напишущий» в языке нет.', 'The form напишущий does not exist.']],
    ], ['Причастий будущего времени нет: будущее время передают придаточной частью с «который».', 'There are no future participles: the future is expressed by a clause with который.']),
  ],
  [
    mcq('m5.check.order-a', ['Какое объявление написано без ошибки?', 'Which ad has no error?'], ['Продаётся платье с короткими рукавами для девочки', 'Продаётся платье с короткими рукавами для девочки'], [
      [['Продаётся платье для девочки с короткими рукавами', 'Продаётся платье для девочки с короткими рукавами'], ['Оборот «с короткими рукавами» оказался рядом с «девочки» и относится к ней.', 'The phrase с короткими рукавами now stands next to девочки and belongs to her.']],
      [['Продаётся для девочки с короткими рукавами платье', 'Продаётся для девочки с короткими рукавами платье'], ['Рукава по-прежнему оказались у девочки.', 'The sleeves still belong to the girl.']],
    ], ['Зависимое слово ставят рядом с тем словом, к которому оно относится.', 'A dependent word goes next to the word it belongs to.']),
    mcq('m5.check.order-b', ['Какое объявление написано без ошибки?', 'Which ad has no error?'], ['Продаётся велосипед с дисковыми тормозами для подростка', 'Продаётся велосипед с дисковыми тормозами для подростка'], [
      [['Продаётся велосипед для подростка с дисковыми тормозами', 'Продаётся велосипед для подростка с дисковыми тормозами'], ['Оборот «с дисковыми тормозами» оказался рядом с «подростка», и тормоза достались подростку.', 'The phrase с дисковыми тормозами now stands next to подростка, and the brakes belong to the teenager.']],
      [['Продаётся для подростка с дисковыми тормозами велосипед', 'Продаётся для подростка с дисковыми тормозами велосипед'], ['Тормоза по-прежнему стоят рядом с «подростка» и относятся к нему.', 'The brakes still stand next to подростка and belong to him.']],
    ], ['Оборот ставят рядом с тем словом, к которому он относится: велосипед (какой?) с дисковыми тормозами.', 'A phrase goes next to the word it belongs to: велосипед (какой?) с дисковыми тормозами (“a bicycle with disc brakes”).']),
    mcq('m5.check.order-c', ['Какое объявление написано без ошибки?', 'Which ad has no error?'], ['Ищем няню с опытом работы для ребёнка трёх лет', 'Ищем няню с опытом работы для ребёнка трёх лет'], [
      [['Ищем няню для ребёнка трёх лет с опытом работы', 'Ищем няню для ребёнка трёх лет с опытом работы'], ['Оборот «с опытом работы» оказался рядом с «ребёнка», и опыт достался трёхлетнему ребёнку.', 'The phrase с опытом работы now stands next to ребёнка, and the experience belongs to the three-year-old.']],
      [['Ищем для ребёнка трёх лет с опытом работы няню', 'Ищем для ребёнка трёх лет с опытом работы няню'], ['Опыт работы по-прежнему стоит рядом с «ребёнка».', 'The experience still stands next to ребёнка.']],
    ], ['Зависимое слово ставят рядом с тем словом, к которому оно относится: няню (какую?) с опытом работы.', 'A dependent word goes next to the word it belongs to: няню (какую?) с опытом работы (“a nanny with experience”).']),
  ],
  [
    mcq('m5.check.query-a', ['В тексте: «Редактор передал автору рукопись, когда он вернулся из отпуска». Из соседних фраз неясно, кто вернулся. Что делает корректор?', 'The text says *Редактор передал автору рукопись, когда он вернулся из отпуска* (“The editor gave the author the manuscript when he came back from holiday”). The surrounding sentences do not say who came back. What does the proofreader do?'], ['Задаёт вопрос автору', 'Queries the author'], [
      [['Пишет «когда автор вернулся из отпуска»', 'Writes когда автор вернулся из отпуска'], ['Корректор не знает, кто вернулся, и может исправить смысл наугад.', 'The proofreader does not know who came back and would correct the meaning by guesswork.']],
      [['Оставляет как есть', 'Leaves it as it is'], ['Двусмысленность остаётся, и читатель может понять фразу неверно.', 'The ambiguity stays, and the reader may misread the sentence.']],
    ], ['Если местоимение можно отнести к двум людям и текст не помогает выбрать, корректор спрашивает автора.', 'When a pronoun may refer to two people and the text does not help to choose, the proofreader asks the author.']),
    mcq('m5.check.query-b', ['В тексте: «Хозяйка попросила соседку забрать её посылку». Из соседних фраз неясно, чья это посылка. Что делает корректор?', 'The text says *Хозяйка попросила соседку забрать её посылку* (“The landlady asked the neighbour to collect her parcel”). The surrounding sentences do not say whose parcel it is. What does the proofreader do?'], ['Задаёт вопрос автору', 'Queries the author'], [
      [['Пишет «посылку хозяйки»', 'Writes посылку хозяйки (“the landlady’s parcel”)'], ['Посылка может принадлежать и соседке, и корректор выбрал бы смысл наугад.', 'The parcel may be the neighbour’s, and the proofreader would choose the meaning by guesswork.']],
      [['Заменяет «её» на «свою»', 'Replaces её with свою (“her own”)'], ['«Свою» тоже можно отнести к обеим женщинам, поэтому двусмысленность остаётся.', 'Свою can refer to either woman too, so the ambiguity stays.']],
    ], ['Когда местоимение можно отнести к двум людям и текст не помогает выбрать, корректор отмечает место и спрашивает автора.', 'When a pronoun may refer to two people and the text does not help to choose, the proofreader marks the place and asks the author.']),
    mcq('m5.check.query-c', ['В рассылке лыжного магазина: «Продавец подберёт ботинки к вашим лыжам и проверит их размер». Что делает корректор?', 'A ski shop’s newsletter says *Продавец подберёт ботинки к вашим лыжам и проверит их размер* (“The assistant will match boots to your skis and check their size”). What does the proofreader do?'], ['Пишет «проверит размер ботинок»', 'Writes проверит размер ботинок (“will check the size of the boots”)'], [
      [['Задаёт вопрос автору', 'Queries the author'], ['Смысл ясен из текста: лыжи у покупателя уже есть, а размер проверяют у ботинок, которые подбирают. Вопрос здесь не нужен.', 'The meaning is clear from the text: the customer already has the skis, and the size is checked for the boots being matched. No query is needed.']],
      [['Оставляет как есть', 'Leaves it as it is'], ['Местоимение «их» можно отнести и к лыжам, и к ботинкам, поэтому фразу нужно исправить.', 'The pronoun их can refer to the skis or to the boots, so the sentence needs correcting.']],
    ], ['Когда смысл ясен из текста, корректор сам заменяет местоимение существительным, а вопрос задаёт, только когда выбрать между смыслами нельзя.', 'When the meaning is clear from the text, the proofreader replaces the pronoun with the noun on their own, and queries the author only when there is no way to choose between the meanings.']),
  ],
];

export const GRAMMAR_CHECK = moduleCheck(
  'proofreader.m5.check',
  bi('Проверка модуля «Грамматические и речевые ошибки»', 'Check: grammar and usage errors'),
  bi(
    'Двенадцать вопросов по всему модулю и одна страница на вычитку: согласование сказуемого, определений, приложений и сокращений, управление, деепричастные и причастные обороты, порядок слов и вопрос автору. Вопрос стоит один балл, а страница — три балла, из которых начисляется часть, пропорциональная оценке страницы. Если вы уже работаете корректором, начните с этой проверки: когда вы наберёте 80\u00A0процентов баллов уроки модуля засчитываются, и можно сразу перейти к следующему модулю.',
    'Twelve questions covering the whole module and one page to proofread: agreement of predicates, attributes, appositions and abbreviations, government, adverbial participle and participial phrases, word order and the query to the author. Each question is worth one point and the page three; for the page you get the same share of those three points as your page score. If you already work as a proofreader, start with this check: once you score at least 80 per cent, the module’s lessons count as done and you can go straight on to the next module.',
  ),
  SLOTS,
  [proofTask('page', bi('Вычитайте памятку курьерской службы: найдите и исправьте ошибки согласования, управления, оборотов и порядка слов. Варианты нормы не трогайте.', 'Proofread a courier service’s leaflet: find and correct the errors in agreement, government, participle phrases and word order. Leave variant norms alone.'), { text: 'own-gram-check-1', count: 7, mix: { gram: 1 }, rules: MODULE_RULES })],
);

export const GRAMMAR_LESSONS = [PREDICATE, AGREEMENT, GOVERN, PHRASES, ORDER, PRACTICE];
