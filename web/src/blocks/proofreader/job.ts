// Module 1 «Работа корректора»: who edits a text and what the proofreader
// does, the path of a text from the manuscript to the reader, and the three
// places of the profession. Every lesson has the theory, a short quiz and a
// proofreading page on a text of a working genre; the module ends with a
// check made of questions, which an experienced proofreader passes instead of
// the lessons.

import { bi } from '../../core/i18n';
import type { QuizItem } from '../../core/types';
import { match, mcqMaker, moduleCheck, order, quizSection, topicLesson, trainer } from './common';

const mcq = mcqMaker();

/**
 * The trainers of module 1 plant only errors a learner knows from school
 * (roots, prefixes, -тся and -ться, «в течение», «вы» by the style guide,
 * commas before subordinate clauses and between homogeneous parts): the
 * spelling and punctuation rules themselves come in modules 3 and 4.
 */
const SCHOOL_RULES = ['orth.root', 'orth.word', 'orth.address', 'orth.prefix', 'orth.tsya', 'orth.derived-prep', 'orth.hyphen', 'orth.together', 'orth.capital', 'punct.subordinate', 'punct.homogeneous', 'punct.compound'];

const ROLES = topicLesson({
  id: 'proofreader.job-roles',
  title: bi('Кто правит текст и что делает корректор', 'Who edits a text and what a proofreader does'),
  summary: bi('Литературный, научный и выпускающий редакторы, фактчекер и корректор: чья это правка и почему корректор не переписывает автора', 'Copy editor, subject editor, managing editor, fact checker and proofreader: whose change it is and why a proofreader does not rewrite the author'),
  minutes: 15,
  body: [
    `Между автором и читателем текст проходит через руки нескольких людей, и у каждого из них своя задача. Если вы знаете, кто за что отвечает, вам ясно, какие правки ваши, а какие нужно передать другому. Этот модуль рассказывает о работе корректора: что он делает, через какие этапы проходит текст и где корректоры работают. Если вы уже работаете корректором, сдайте проверку в конце модуля: сданная проверка засчитает уроки модуля, и можно сразу перейти к следующему.

Литературный редактор работает со смыслом и стилем. Он решает, понятно ли написан текст, нет ли в нём лишнего и верно ли выстроены его части, и предлагает автору изменения, вплоть до перестановки абзацев и сокращения на треть. Научный редактор проверяет содержание по существу: верны ли термины, формулы, команды и выводы. В компаниях, которые пишут документацию к программам, эту работу часто называют технической редактурой, а в издательстве технический редактор отвечает за другое: за то, как текст оформлен и свёрстан. Фактчекер сверяет имена, даты, числа и цитаты с источниками. Выпускающий редактор ведёт текст по графику и отвечает за то, чтобы номер журнала или книга вышли в срок. Верстальщик размещает текст на полосах, а дизайнер отвечает за то, как выглядит издание.

Корректор вычитывает текст целиком после всех редакторов, уже в вёрстке. Он исправляет ошибки, которые нарушают нормы языка и правила оформления: орфографические, пунктуационные и грамматические, опечатки, ошибки набора и вёрстки. Кроме того, он следит за единообразием: одно и то же имя, термин, сокращение или число должно быть написано во всём тексте одинаково. Опорой ему служат словари и справочники, а в каждом издании ещё и список решений, о котором пойдёт речь в третьем уроке.

Главное ограничение профессии в том, что корректор не переписывает автора. Если предложение тяжеловесно, но грамотно («Участие в школе является бесплатным»), корректор его не трогает: менять стиль — решение редактора. Если фраза двусмысленна или факт вызывает сомнение, корректор ничего не исправляет сам, а задаёт вопрос. На бумажном оттиске вопрос пишут на поле рядом со строкой, в электронном документе оставляют комментарий, а ответ дают редактор или автор. Чем меньше в тексте следов корректора, кроме исправленных ошибок, тем лучше он поработал.

В небольших редакциях, агентствах и компаниях роли часто совмещают, и один человек правит стиль и вычитывает текст. Тогда важно не смешивать два прохода: сначала текст правят по смыслу и стилю и только потом вычитывают как корректор, потому что после стилистической правки в тексте появляются новые опечатки.

В тренажёре перед вами анонс на сайте городской газеты. В нём есть ошибки, которые должен исправить корректор, и места, написанные тяжело, но грамотно. Исправьте только ошибки: правка верного места снижает долю верных правок так же, как пропущенная ошибка снижает долю найденных ошибок. Ошибки в тренажёрах этого модуля простые и знакомы по школе: опечатки в корнях и приставках, «‑тся» и «‑ться», запятые перед придаточными; подробно эти правила разбирают модули об орфографии и пунктуации.`,
    `Between the author and the reader a text passes through the hands of several people, and each of them has a job of their own. Once you know who is responsible for what, you know which changes are yours and which you pass on to someone else. This module is about the proofreader’s work: what a proofreader does, the stages a text goes through and where proofreaders work. If you already work as a proofreader, take the check at the end of the module: passing it counts the module’s lessons as done, and you can go straight on to the next module.

The copy editor (in Russian, the literary editor, *литературный редактор*) works on meaning and style. They decide whether the text is clear, whether anything in it is superfluous and whether its parts are in the right order, and they suggest changes to the author, up to moving paragraphs and cutting the text by a third. A subject editor (in Russian, the scientific editor, *научный редактор*) checks the substance: the terms, formulas, commands and conclusions. Software companies often call this work technical editing, while in a Russian publishing house the technical editor (*технический редактор*) is responsible for something else: how the text is formatted and laid out. A fact checker checks names, dates, figures and quotations against the sources. The managing editor keeps the text on schedule and is responsible for getting the issue or the book out on time. The typesetter places the text on the pages, and the designer is responsible for how the publication looks.

The proofreader reads the whole text after all the editors, when it is already laid out. They correct the errors that break the norms of the language and the formatting rules: spelling, punctuation and grammar errors, typos, setting and layout errors. They also keep the text consistent: the same name, term, abbreviation or number must be written the same way throughout. They rely on dictionaries and reference books and, in every publication, on a style sheet, the list of house decisions, which the third lesson covers.

The main limit of the profession is that a proofreader does not rewrite the author. If a sentence is heavy but correct (*Участие в школе является бесплатным*, “participation in the school is free of charge”, in a stiff official register), the proofreader leaves it alone: changing the style is the editor’s decision. If a phrase is ambiguous or a fact looks doubtful, the proofreader does not fix anything but raises a query. On a paper proof the query is written in the margin next to the line; in an electronic document it is a comment; the editor or the author answers it. The fewer traces a proofreader leaves in the text apart from corrected errors, the better they have worked.

In small newsrooms, agencies and companies the roles are often combined, and one person both edits the style and proofreads. In that case it is important to keep the two passes separate: the text is edited for meaning and style first and proofread only after that, because stylistic editing brings new typos into a text.

The trainer shows an announcement on the website of a town newspaper. It has errors a proofreader must correct and places that are heavy but correct. Correct only the errors: changing a correct place costs you as much as missing an error. The errors in this module’s trainers are simple ones familiar from school: typos in roots and prefixes, *-тся* and *-ться*, commas before subordinate clauses; the spelling and punctuation modules cover these rules in detail.`,
  ],
  practice: [
    quizSection('roles', bi('Чья это правка', 'Whose change is it'), [
      match('job.roles.who', ['Кто исправит каждую из этих проблем?', 'Who fixes each of these problems?'], [
        [['В заметке написано «в течении недели»', 'The story says «в течении недели» (“during the week”)'], ['Корректор', 'The proofreader'], ['Это орфографическая ошибка в производном предлоге: её исправляет корректор.', 'This is a spelling error in a derived preposition, so the proofreader corrects it.']],
        [['Абзацы статьи стоят в нелогичном порядке', 'The paragraphs of an article are in an illogical order'], ['Литературный редактор', 'The copy editor'], ['Порядок частей — это структура текста, её правит редактор вместе с автором.', 'The order of the parts is the structure of the text, which the editor reworks with the author.']],
        [['В заметке неверно указан год постройки моста', 'The story gives the wrong year the bridge was built'], ['Фактчекер', 'The fact checker'], ['Дату сверяют с источниками, и это работа фактчекера.', 'A date is checked against the sources, which is the fact checker’s job.']],
        [['В руководстве неверно описана команда установки программы', 'A user guide describes the install command wrongly'], ['Научный редактор', 'The subject editor'], ['Верна ли команда, может сказать только специалист в предмете.', 'Only a specialist in the subject can tell whether a command is right.']],
        [['Номер журнала не успевает к сроку сдачи в типографию', 'The magazine issue will miss the printer’s deadline'], ['Выпускающий редактор', 'The managing editor'], ['График выпуска ведёт выпускающий редактор.', 'The managing editor runs the production schedule.']],
      ], ['За каждую проблему текста отвечает свой человек. Корректор исправляет нарушения норм и правил оформления, а содержание, структуру, факты и сроки передаёт тем, кто за них отвечает.', 'Every problem of a text has an owner. The proofreader corrects breaches of the norms and of the formatting rules and passes content, structure, facts and deadlines to those responsible for them.']),
      mcq('job.roles.heavy', ['В анонсе написано: «Участие в школе является бесплатным». Что делает корректор?', 'An announcement says *Участие в школе является бесплатным* (“participation in the school is free of charge”, grammatical but stiff). What does the proofreader do?'], ['Оставляет фразу как есть', 'Leaves the phrase as it is'], [
        [['Переписывает её: «Участие бесплатное»', 'Rewrites it as *Участие бесплатное*'], ['Фраза тяжеловесна, но грамотна. Менять стиль — решение редактора, а не корректора.', 'The phrase is heavy but correct. Changing the style is the editor’s decision, not the proofreader’s.']],
        [['Ставит на поле вопрос автору', 'Puts a query to the author in the margin'], ['Вопрос задают, когда смысл неясен или факт сомнителен. Здесь всё понятно и верно.', 'A query is for an unclear meaning or a doubtful fact. Here everything is clear and correct.']],
      ], ['Корректор исправляет ошибки, а не стиль. Грамотную фразу он оставляет, даже если сам написал бы иначе.', 'A proofreader corrects errors, not style. They leave a correct phrase alone even if they would have written it differently.']),
      mcq('job.roles.doubt', ['В интервью сказано, что библиотеку открыли в 1886 году, а в соседней заметке того же номера — что в 1896-м. Что делает корректор?', 'An interview says the library opened in 1886, and another story in the same issue says 1896. What does the proofreader do?'], ['Задаёт вопрос редактору', 'Queries the editor'], [
        [['Исправляет одну дату так, чтобы обе совпадали в номере', 'Changes one date so that the two match in the issue'], ['Корректор не знает, какая дата верна, и может исправить верную дату на неверную.', 'The proofreader does not know which date is right and may turn the correct place into an error.']],
        [['Ничего не делает: факты — не его дело', 'Does nothing: facts are not their business'], ['Исправлять факты корректор не должен, но заметить расхождение и задать вопрос — его прямая обязанность.', 'A proofreader must not correct facts, but noticing a mismatch and querying it is very much their job.']],
      ], ['Сомнение в факте корректор не решает сам: он отмечает место и задаёт вопрос тому, кто отвечает за содержание.', 'A proofreader does not settle a doubtful fact on their own: they mark the place and query whoever is responsible for the content.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка анонса', 'Proofreading an announcement'), { texts: ['own-job-roles-1', 'own-job-roles-2'], count: 7, mix: { orth: 2, 'punct-remove': 1 }, rules: SCHOOL_RULES }),
  ],
});

const PATH = topicLesson({
  id: 'proofreader.job-path',
  title: bi('Путь текста от рукописи до читателя', 'The path of a text from the manuscript to the reader'),
  summary: bi('Первая и вторая корректура, сверка и подписание в печать в книге, вычитка полос в газете, предпросмотр и исправления на сайте, правка текстов компаний', 'First and second proofs, revises and the press approval of a book, reading pages in a newspaper, preview and corrections on a website, editing company texts'),
  minutes: 20,
  body: [
    `Текст попадает к читателю не сразу после того, как автор поставил последнюю точку. Он проходит несколько этапов, и на каждом корректор делает свою часть работы. Если знать порядок этапов, понятно, почему корректуру читают дважды и почему поздняя правка стоит дорого.

В книжном издательстве путь начинается с рукописи. Редактор работает с автором над содержанием и стилем, автор отвечает на правку, и согласованный текст передают верстальщику. Верстальщик размещает текст на полосах, то есть на страницах будущего издания, и печатает первый оттиск — отпечаток свёрстанных полос. Его называют первой корректурой: корректор читает его целиком, сверяет с оригиналом, то есть с текстом рукописи после правки, и отмечает ошибки корректурными знаками. Верстальщик вносит исправления, и получается вторая корректура. Её снова читают целиком, потому что исправление в одной строке может сдвинуть соседние, создать новый перенос или висячую строку, то есть строку абзаца, оторванную от него на соседнюю полосу. Затем идёт сверка: корректор проверяет, что все исправления прошлого оттиска внесены и не принесли новых ошибок. Когда текст готов, издательство подписывает его в печать, и после этой подписи текст уже не меняют. Когда первые экземпляры тиража готовы, типография присылает их в издательство. По этим сигнальным экземплярам проверяют качество печати и брошюровки и комплектность издания, и только после этого издательство разрешает выпустить тираж в свет.

У каждого этапа своя цена исправления. Правка в рукописи стоит минуты редактора. Правка в вёрстке требует работы верстальщика и может сдвинуть страницы. Ошибку, найденную после подписания в печать, исправить уже очень дорого: издательству приходится отзывать подпись и менять печатную форму. А когда тираж отпечатан, остаётся перепечатать листы или вложить в книгу листок «Замеченные опечатки». Поэтому корректор читает внимательнее всего на первых оттисках.

В газете этапы те же, но сжаты в часы. Полосы вычитывают в день выпуска, иногда за час до отправки в типографию, поэтому газетный корректор работает быстро и в первую очередь читает то, что видят все: заголовки, подзаголовки, подписи к снимкам, имена и числа. Ошибку в заголовке на первой полосе заметит каждый читатель, а опечатку в середине длинного абзаца — немногие.

На сайте и в приложении бумажной вёрстки нет. Текст набирают в системе управления сайтом, смотрят в режиме предпросмотра и публикуют. Корректор читает текст в предпросмотре, потому что там видны заголовок, анонс, подписи к снимкам и то, как текст выглядит на телефоне. После публикации текст можно исправить в любой момент, но его к этому времени уже прочитали, скопировали и разослали. Поэтому во многих редакциях опечатку исправляют без пометки, а исправление числа, имени или факта отмечают в конце текста словом «Исправлено» и коротким объяснением, чтобы читатель знал, что изменилось.

Тексты компаний — рассылки, карточки товаров, документация, тексты интерфейса — проходят похожий путь: от автора к редактору или менеджеру продукта, затем к корректору и к публикации. Вычитывают их чаще всего в общем документе в режиме исправлений, когда каждая правка видна автору, а строки интерфейса — в таблице, где строки оторваны от экранов, на которых они появятся. Поэтому корректор интерфейса просит снимки экранов: без них не проверить, поместится ли надпись на кнопке и понятна ли она рядом с соседними.

В тренажёре перед вами новость на сайте городской газеты с припиской об исправлении. Вычитайте её так, как вычитали бы в предпросмотре перед публикацией.`,
    `A text does not reach the reader the moment the author types the last full stop. It goes through several stages, and at each of them the proofreader does a part of the work. Knowing the order of the stages explains why proofs are read twice and why a late correction is expensive.

At a book publisher the path starts with the manuscript. The editor works with the author on content and style, the author responds to the edits, and the agreed text goes to the typesetter. The typesetter places the text on pages, the pages of the future book, and prints the first proof, a printout of the laid-out pages. It is called the first proof: the proofreader reads all of it, checks it against the original, that is, the edited manuscript, and marks the errors with proofreading marks. The typesetter makes the corrections, and the second proof comes out. It is read in full again, because a correction in one line can shift the lines next to it and create a new hyphenation or a widow, a line of a paragraph cut off from it onto the next page. Then comes the revise: the proofreader checks that every correction of the previous proof has been made and has not brought new errors. When the text is ready, the publisher approves it for press, and after that approval the text is no longer changed. When the first copies of the run are ready, the printer sends them to the publisher. These advance copies are checked for the quality of printing and binding and for completeness, and only then does the publisher release the run.

A correction costs more at each later stage. A change in the manuscript costs the editor a minute. A change in the layout needs the typesetter’s work and may shift the pages. An error found after the press approval is very expensive to correct: the publisher has to withdraw the approval and change the printing plate. Once the run is printed, the sheets have to be reprinted, or an errata slip is inserted in the book. This is why a proofreader reads most carefully on the first proofs.

A newspaper has the same stages, squeezed into hours. Pages are read on the day the issue goes to press, sometimes an hour before they go to the printer, so a newspaper proofreader works fast and reads first what everyone sees: headlines, subheadings, photo captions, names and figures. Every reader notices an error in a front-page headline; few notice a typo in the middle of a long paragraph.

A website or an app has no paper layout. The text is entered in the content management system, viewed in preview and published. The proofreader reads it in preview, because the preview shows the headline, the teaser, the captions and how the text looks on a phone. After publication the text can be corrected at any moment, but by then it has been read, copied and shared. This is why many newsrooms correct a typo silently but mark a correction of a figure, a name or a fact at the end of the text with the word «Исправлено» (“Corrected”) and a short explanation, so that readers know what has changed.

Company texts, such as newsletters, product cards, documentation and interface text, follow a similar path: author, editor or product manager, proofreader, publication. They are usually proofread in a shared document in suggestion mode, and interface strings in a spreadsheet where each string stands apart from its screen. This is why a proofreader of interface text asks for screenshots: without them there is no way to check whether a label fits its button or reads well next to its neighbours.

The trainer shows a news story on the website of the town newspaper with a correction note. Proofread it as you would in preview before publication.`,
  ],
  practice: [
    quizSection('path', bi('Этапы', 'The stages'), [
      order('job.path.book', ['Расставьте этапы подготовки книги по порядку.', 'Put the stages of preparing a book in order.'], [
        [['Редактор и автор работают над рукописью', 'The editor and the author work on the manuscript'], ['Сначала текст правят по смыслу и стилю: в рукописи это дешевле всего.', 'The text is edited for meaning and style first: in the manuscript this costs least.']],
        [['Верстальщик выпускает первую корректуру', 'The typesetter produces the first proof'], ['Первая корректура — первый оттиск вёрстки.', 'The first proof is the first print of the layout.']],
        [['Корректор читает вторую корректуру целиком', 'The proofreader reads the whole second proof'], ['Вторую корректуру читают целиком, потому что исправления сдвигают строки.', 'The second proof is read in full because corrections shift lines.']],
        [['Сверка: проверка внесённых исправлений', 'The revise: checking that corrections were made'], ['Сверка подтверждает, что исправления внесены и не принесли новых ошибок.', 'The revise confirms the corrections were made and brought no new errors.']],
        [['Подписание в печать', 'Approval for press'], ['После подписи текст меняют только в крайнем случае, и это дорого.', 'After the approval the text is changed only in an emergency, at a high cost.']],
        [['Сигнальные экземпляры и выпуск тиража в свет', 'Advance copies and the release of the run'], ['По сигнальным экземплярам проверяют готовое издание, прежде чем выпустить тираж.', 'The advance copies are used to check the finished book before the run is released.']],
      ], ['Каждый следующий этап дороже предыдущего, поэтому ошибки ищут как можно раньше.', 'Each stage costs more than the one before, so errors are best caught as early as possible.']),
      mcq('job.path.second', ['Почему вторую корректуру читают целиком, а не только исправленные места?', 'Why is the second proof read in full rather than only at the corrected places?'], ['Правка сдвигает строки и создаёт новые переносы', 'A correction shifts lines and creates new breaks'], [
        [['Так требует автор, который хочет ещё раз прочитать книгу', 'Because the author wants to read the book once more'], ['Автор здесь ни при чём: причина в том, как устроена вёрстка.', 'The author has nothing to do with it; the reason is how layout works.']],
        [['Чтобы ещё раз поправить стиль и убрать повторы', 'To polish the style once more and remove repetitions'], ['Стиль правят в рукописи. В корректуре стилистическая правка стоит дорого и почти всегда лишняя.', 'Style is edited in the manuscript. In a proof a stylistic change is expensive and almost always out of place.']],
      ], ['После одного исправления может сдвинуться весь абзац, поэтому корректор читает весь оттиск, а сверку делает отдельно.', 'One correction can reset a paragraph, so the proofreader reads the whole proof and does the revise separately.']),
      mcq('job.path.web', ['В опубликованной на сайте новости неверно указан номер дома. Как поступают во многих редакциях?', 'A news story already on the website gives the wrong house number. What do many newsrooms do?'], ['Исправляют и добавляют в конце пометку «Исправлено» с объяснением', 'Correct it and add an «Исправлено» note at the end with an explanation'], [
        [['Исправляют без всякой пометки, как опечатку', 'Correct it without any note, like a typo'], ['Неверное число — это ошибка в факте. Читатель мог уже на него положиться, поэтому исправление отмечают.', 'A wrong number is an error of fact. Readers may already have relied on it, so the correction is marked.']],
        [['Ничего не меняют, потому что новость уже вышла', 'Change nothing, because the story is already out'], ['На сайте исправить можно в любой момент, и оставлять неверный факт нельзя.', 'On a website a correction is possible at any moment, and a wrong fact must not stay.']],
      ], ['Опечатку исправляют без пометки, а исправление факта отмечают, чтобы читатель знал, что изменилось.', 'A typo is corrected silently; a correction of fact is marked so that readers know what changed.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка новости на сайте', 'Proofreading a news story on a website'), { texts: ['own-job-path-1', 'own-job-path-2'], count: 8, mix: { orth: 2, 'punct-remove': 1 }, rules: SCHOOL_RULES }),
  ],
});

const PLACES = topicLesson({
  id: 'proofreader.job-places',
  title: bi('Где работает корректор', 'Where a proofreader works'),
  summary: bi('Газета, издательство и агентство: темп, инструменты и цена ошибки, список решений издания и руководство по стилю клиента', 'A newspaper, a publisher and an agency: pace, tools and the cost of an error, the house list of decisions and a client’s style guide'),
  minutes: 15,
  body: [
    `Корректоры работают в газетах и журналах, в книжных издательствах, в агентствах, которые пишут тексты для компаний, и в самих компаниях: в отделах маркетинга, документации и продукта. Многие работают внештатно и берут заказы у всех перечисленных. Нормы языка везде одни, а темп, инструменты и цена ошибки разные, и если знать, чем отличаются места работы, легче выбрать своё и быстрее освоиться на новом месте.

В этой профессии вы будете работать в трёх местах вымышленного города Верхнереченска. Газета «Городские вести» выходит раз в неделю на бумаге и каждый день на сайте. Здесь главное — скорость и внимание к заголовкам, именам и числам. Издательство «Река» выпускает книги по истории края и научно-популярную литературу. Здесь читают две корректуры и сверку, отмечают ошибки корректурными знаками и строго следуют правилам оформления изданий. Агентство «Слово и дело» пишет для компаний рассылки, карточки товаров, статьи для блогов, тексты интерфейса и справочные статьи. Здесь у каждого клиента свои правила, а корректор работает в общих документах и таблицах.

Во всех трёх местах корректору нужен список решений издания. Нормы языка часто разрешают выбор, и решение принимают один раз для всего издания: писать ли «ё» во всех словах или только там, где без неё слово можно прочитать неверно; писать ли числа до десяти словами или цифрами; писать ли «e-mail», «имейл» или «электронная почта»; как называть продукт и его разделы. В издательстве такой список составляют для каждой книги, а в агентстве и компании это руководство по стилю (style guide), которое клиент присылает вместе с заказом. Корректор следует списку, а не своему вкусу, и дописывает в него новые решения, чтобы спорный случай не решали дважды.

Хороший пример — обращение «вы». В письме одному человеку из вежливости пишут «Вы» с прописной буквы. Для текстов, которые читают многие, справочники расходятся: справочник Лопатина велит писать прописную и в анкетах, рекламе и листовках, а Розенталь советует строчную, когда адресат не определён. Поэтому в рассылках, на сайтах и в интерфейсах решение принимает издание или клиент. Если в руководстве по стилю клиента написано «вы» со строчной, корректор приводит весь текст к этому написанию.

В тренажёре перед вами уведомления фитнес-приложения и письма интернет-магазина, которые агентство пишет для клиентов. Руководства по стилю обоих клиентов требуют писать «вы» со строчной буквы. Вычитайте тексты по этому правилу и по нормам языка; кнопка «Другой вариант» открывает второй текст.`,
    `Proofreaders work at newspapers and magazines, at book publishers, at agencies that write texts for companies, and inside companies: in marketing, documentation and product teams. Many work freelance and take on work from all of them. The norms of the language are the same everywhere, but the pace, the tools and the cost of an error differ, and knowing how the workplaces differ makes it easier to choose your own and to settle in at a new one.

In this profession you will work in three places in the fictional town of Verkhnerechensk. The newspaper «Городские вести» (“Town News”) comes out weekly on paper and daily on its website. What matters most here is speed and attention to headlines, names and figures. The publisher «Река» (“River”) brings out books on local history and popular science. Here a book goes through two proofs and a revise, errors are marked with proofreading marks, and the rules of book presentation are followed strictly. The agency «Слово и дело» (“Word and Deed”) writes newsletters, product cards, blog articles, interface text and help pages for companies. Here every client has rules of their own, and the proofreader works in shared documents and spreadsheets.

In all three places the proofreader needs a list of house decisions. The norms of the language often allow a choice, and the decision is made once for the whole publication: whether to print *ё* in every word or only where a word could be misread without it; whether to write numbers up to ten in words or in figures; whether to write *e-mail*, *имейл* or *электронная почта*; what to call the product and its sections. A publisher draws up such a list for each book; at an agency or a company it is the style guide that the client sends with the order. The proofreader follows the list, not their own taste, and adds new decisions to it so that a disputed case is never settled twice.

The form of address *вы* (“you”) is a good example. In a letter to one person *Вы* is capitalised out of courtesy. For texts that many people read the references disagree: Lopatin’s reference asks for the capital in forms, advertisements and leaflets too, while Rosenthal recommends lowercase when the addressee is not a particular person. So in newsletters, on websites and in interfaces the publication or the client decides. If the client’s style guide says lowercase *вы*, the proofreader brings the whole text into line with it.

The trainer shows notifications from a fitness app and order emails from an online shop that the agency writes for its clients. Both clients’ style guides ask for a lowercase *вы*. Proofread the texts by this rule and by the norms of the language; the “Another variant” button opens the second text.`,
  ],
  practice: [
    quizSection('places', bi('Три места работы', 'Three workplaces'), [
      match('job.places.where', ['Где это важнее всего?', 'Where does this matter most?'], [
        [['Вычитать заголовки первой полосы за час до сдачи', 'Proofread the front-page headlines an hour before the deadline'], ['Газета', 'A newspaper'], ['В газете этапы сжаты в часы, и заголовки читают первыми.', 'In a newspaper the stages are squeezed into hours, and headlines are read first.']],
        [['Прочитать вторую корректуру и сверку, отмечая ошибки корректурными знаками', 'Read the second proof and the revise with proofreading marks'], ['Издательство', 'A book publisher'], ['Две корректуры и сверку проходит каждая книга в издательстве.', 'Two proofs and a revise are the path of a book.']],
        [['Привести рассылку к руководству по стилю клиента', 'Bring a newsletter into line with a client’s style guide'], ['Агентство', 'An agency'], ['У каждого клиента агентства свои правила.', 'Every client of an agency has rules of their own.']],
      ], ['Нормы языка одни, а темп и инструменты зависят от места работы.', 'The norms are the same; the pace and the tools depend on the workplace.']),
      mcq('job.places.you', ['В руководстве по стилю клиента написано «вы» со строчной, а в письме рассылки стоит «Вы». Что делает корректор?', 'The client’s style guide says lowercase *вы*, and the newsletter has *Вы*. What does the proofreader do?'], ['Исправляет на «вы»', 'Changes it to *вы*'], [
        [['Оставляет «Вы»: прописная вежливее', 'Keeps *Вы*: the capital is more polite'], ['Для текстов, которые читают многие, справочники допускают оба написания, и выбор уже сделал клиент.', 'For texts read by many people the references allow both, and the client has already chosen.']],
        [['Спрашивает автора, как ему больше нравится', 'Asks the author which they prefer'], ['Решение уже записано в руководстве по стилю, спрашивать не о чем.', 'The decision is already in the style guide; there is nothing to ask.']],
      ], ['В рассылках справочники расходятся, поэтому написание «вы» выбирает издание или клиент, а корректор следует его решению.', 'For newsletters the references disagree, so the publication or the client chooses how to write *вы*, and the proofreader follows that choice.']),
      mcq('job.places.list', ['В книге в одной главе написано «имейл», а в другой «e-mail». Оба написания встречаются. Что делает корректор?', 'One chapter of a book has *имейл*, another *e-mail*. Both spellings are in use. What does the proofreader do?'], ['Приводит текст к одному написанию по решению издания', 'Makes the spelling consistent, following the publication’s decision'], [
        [['Оставляет оба, потому что каждое написание встречается', 'Leaves both, because each spelling is in use somewhere'], ['Разнобой в одном издании — ошибка единообразия, даже если каждое написание возможно.', 'Inconsistency within one publication is an error, even if each spelling is possible.']],
        [['Выбирает написание, которое больше нравится ему самому', 'Picks the spelling they personally like better'], ['Решение принимает издание, и его записывают в список, чтобы все следовали одному.', 'The publication makes the decision and records it in the list so that everyone follows it.']],
      ], ['Единообразие — часть работы корректора, а выбор варианта — решение издания.', 'Consistency is part of the proofreader’s job; choosing the variant is the publication’s decision.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка уведомлений приложения', 'Proofreading app notifications'), { texts: ['own-job-places-1', 'own-job-places-2'], count: 7, mix: { orth: 2, 'punct-remove': 1 }, rules: SCHOOL_RULES }),
  ],
});

const CHECK_ITEMS: QuizItem[] = [
  mcq('job.check.last', ['Кто вычитывает текст целиком после всех редакторов, уже в вёрстке?', 'Who proofreads the whole text after all the editors, when it is already laid out?'], ['Корректор', 'The proofreader'], [
    [['Литературный редактор', 'The copy editor'], ['Редактор работает раньше, над рукописью.', 'The editor works earlier, on the manuscript.']],
    [['Верстальщик', 'The typesetter'], ['Верстальщик размещает текст и вносит исправления, но не вычитывает его.', 'The typesetter places the text and makes corrections but does not proofread it.']],
  ], ['Корректор читает текст последним и отвечает за нормы языка и оформления.', 'The proofreader reads the text last and answers for the norms of language and formatting.']),
  mcq('job.check.style', ['Предложение длинное и тяжёлое, но в нём нет ни одной ошибки. Что делает корректор?', 'A sentence is long and heavy but has no errors. What does the proofreader do?'], ['Ничего не меняет', 'Changes nothing'], [
    [['Делит его на два', 'Splits it in two'], ['Это стилистическая правка, решение редактора.', 'That is a stylistic edit, the editor’s decision.']],
    [['Ставит вопрос «стиль?» на поле', 'Writes “style?” in the margin'], ['Вопрос задают, когда смысл неясен или факт сомнителен, а не когда фраза не нравится.', 'A query is for an unclear meaning or a doubtful fact, not for a phrase one dislikes.']],
  ], ['Корректор исправляет ошибки, а не стиль.', 'A proofreader corrects errors, not style.']),
  mcq('job.check.ambiguous', ['Фраза двусмысленна, и непонятно, кто кому позвонил. Что делает корректор?', 'A phrase is ambiguous, and it is unclear who called whom. What does the proofreader do?'], ['Задаёт вопрос автору или редактору', 'Queries the author or the editor'], [
    [['Переписывает фразу так, как понял сам', 'Rewrites the phrase as they understood it'], ['Корректор может понять неверно и внести ошибку в смысл.', 'The proofreader may misunderstand and bring an error into the meaning.']],
    [['Оставляет без внимания', 'Ignores it'], ['Заметить неясность и спросить — часть работы корректора.', 'Noticing an ambiguity and asking is part of the job.']],
  ], ['Неясность решает тот, кто знает смысл: автор или редактор.', 'An ambiguity is settled by whoever knows the meaning: the author or the editor.']),
  mcq('job.check.first', ['Что такое первая корректура?', 'What is the first proof?'], ['Первый оттиск вёрстки, который корректор читает целиком', 'The first print of the layout, which the proofreader reads in full'], [
    [['Первое чтение рукописи редактором', 'The editor’s first reading of the manuscript'], ['Рукопись читает редактор до вёрстки; корректура — это уже свёрстанный текст.', 'The editor reads the manuscript before layout; a proof is already set text.']],
    [['Проверка внесённых исправлений', 'A check that corrections were made'], ['Это сверка, она идёт после корректур.', 'That is the revise, which comes after the proofs.']],
  ], ['Корректура — оттиск вёрстки. Первую и вторую читают целиком, а сверка проверяет внесённые исправления.', 'A proof is a print of the layout. The first and second are read in full; the revise checks the corrections.']),
  mcq('job.check.revise', ['Что проверяет корректор на сверке?', 'What does the proofreader check at the revise?'], ['Что все исправления прошлого оттиска внесены и не принесли новых ошибок', 'That every correction of the previous proof was made and brought no new errors'], [
    [['Стиль и логику текста', 'The style and logic of the text'], ['Это работа редактора над рукописью.', 'That is the editor’s work on the manuscript.']],
    [['Качество печати тиража', 'The print quality of the run'], ['Качество печати проверяют по сигнальным экземплярам.', 'Print quality is checked on the advance copies.']],
  ], ['Сверка — проверка исправлений, а не новое чтение всего текста.', 'The revise is a check of corrections, not a new reading of the whole text.']),
  mcq('job.check.cost', ['Ошибку нашли, когда тираж книги уже отпечатан. Что можно сделать?', 'An error is found when the book’s run is already printed. What can be done?'], ['Перепечатать листы или вложить список замеченных опечаток', 'Reprint the sheets or insert a list of errata'], [
    [['Попросить верстальщика исправить строку', 'Ask the typesetter to fix the line'], ['Тираж уже отпечатан, и правка в вёрстке его не изменит.', 'The run is already printed, and a change in the layout will not alter it.']],
    [['Исправить в следующей корректуре', 'Correct it in the next proof'], ['Корректур больше не будет: книга уже напечатана.', 'There are no more proofs: the book is already printed.']],
  ], ['Чем позже найдена ошибка, тем дороже её исправить.', 'The later an error is found, the more it costs to correct.']),
  mcq('job.check.news', ['Газетный корректор за час до сдачи успевает прочитать не всё. Что он читает первым?', 'A newspaper proofreader cannot read everything an hour before the deadline. What do they read first?'], ['Заголовки, подписи к снимкам, имена и числа', 'Headlines, captions, names and figures'], [
    [['Самый длинный материал номера', 'The longest story in the issue'], ['Ошибку в середине длинного текста заметят немногие, а заголовок видит каждый.', 'Few will notice an error in the middle of a long text, but everyone sees a headline.']],
    [['Рекламу', 'The advertisements'], ['Рекламу обычно присылают готовой и проверяют отдельно.', 'Advertisements usually come ready-made and are checked separately.']],
  ], ['Когда времени мало, сначала читают то, что видят все читатели.', 'Under time pressure, read first what every reader sees.']),
  mcq('job.check.web', ['На сайте опубликована новость с опечаткой в слове. Как её обычно исправляют?', 'A news story on a website has a typo in a word. How is it usually corrected?'], ['Исправляют без пометки', 'Corrected without a note'], [
    [['С пометкой «Исправлено» и объяснением', 'With an «Исправлено» note and an explanation'], ['Пометку ставят, когда исправлен факт, число или имя.', 'The note is for a corrected fact, figure or name.']],
    [['Снимают новость с сайта', 'Take the story down'], ['Опечатка не повод снимать новость.', 'A typo is no reason to take a story down.']],
  ], ['Опечатку исправляют без пометки, а исправление факта отмечают.', 'A typo is corrected silently; a correction of fact is marked.']),
  mcq('job.check.ui', ['Корректору прислали таблицу строк интерфейса. Что ещё ему нужно, чтобы вычитать их хорошо?', 'A proofreader gets a spreadsheet of interface strings. What else do they need to proofread them well?'], ['Снимки экранов, на которых стоят эти строки', 'Screenshots showing where the strings appear'], [
    [['Исходный код приложения', 'The app’s source code'], ['Код не покажет, как надпись выглядит рядом с соседними.', 'Code does not show how a label reads next to its neighbours.']],
    [['Ничего: строки и так видны', 'Nothing: the strings are visible anyway'], ['Без экрана не проверить, поместится ли надпись на кнопке и понятна ли она в контексте.', 'Without the screen there is no way to check whether a label fits or makes sense in context.']],
  ], ['Строку интерфейса вычитывают вместе с экраном, на котором она стоит.', 'An interface string is read together with its screen.']),
  mcq('job.check.list', ['Норма разрешает два написания слова. Кто решает, какое будет в издании?', 'The norm allows two spellings of a word. Who decides which one the publication uses?'], ['Издание: решение записывают в список решений или руководство по стилю', 'The publication: the decision goes into the house list or the style guide'], [
    [['Корректор, по своему вкусу', 'The proofreader, by taste'], ['Корректор следует списку решений, а новые предлагает редактору.', 'The proofreader follows the list and proposes new decisions to the editor.']],
    [['Никто: можно писать по-разному', 'Nobody: either is fine anywhere'], ['В одном издании разнобой — ошибка единообразия.', 'Within one publication inconsistency is an error.']],
  ], ['Выбор между вариантами нормы делает издание, а корректор следит, чтобы его соблюдали.', 'The publication chooses between variants; the proofreader makes sure it is kept.']),
];

// The alternates: the same points in other situations, one per question above.
const CHECK_ALTERNATES: QuizItem[] = [
  mcq('job.check.last-b', ['Литературный редактор, фактчекер и корректор работают над одной книгой. Кто из них вычитывает её текст целиком последним, уже в вёрстке?', 'A copy editor, a fact checker and a proofreader work on one book. Who reads the whole text last?'], ['Корректор', 'The proofreader'], [
    [['Фактчекер', 'The fact checker'], ['Фактчекер сверяет факты с источниками и обычно работает до вёрстки.', 'The fact checker checks facts against sources, usually before layout.']],
    [['Литературный редактор', 'The copy editor'], ['Редактор работает с рукописью, до корректуры.', 'The editor works on the manuscript, before the proofs.']],
  ], ['Корректор читает текст последним и отвечает за нормы языка и оформления.', 'The proofreader reads the text last and is responsible for the norms of language and formatting.']),
  mcq('job.check.style-b', ['Автор трижды подряд начинает предложение словом «Также». Ошибок в предложениях нет. Что делает корректор?', 'An author starts three sentences in a row with «Также» (“Also”). The sentences have no errors. What does the proofreader do?'], ['Ничего не меняет: это вопрос стиля', 'Changes nothing: it is a matter of style'], [
    [['Заменяет два «также» синонимами', 'Replaces two of them with synonyms'], ['Замена слов ради разнообразия — стилистическая правка, решение редактора.', 'Replacing words for variety is a stylistic edit, the editor’s decision.']],
    [['Удаляет лишние «также»', 'Deletes the extra ones'], ['Удалить слово, которое не нарушает норму, может только редактор или автор.', 'Only the editor or the author may delete a word that breaks no norm.']],
  ], ['Корректор исправляет ошибки, а не стиль.', 'A proofreader corrects errors, not style.']),
  mcq('job.check.ambiguous-b', ['В заметке написано: «Мэр встретился с директором завода после его отставки». Непонятно, чья это отставка. Что делает корректор?', 'A story says «Мэр встретился с директором завода после его отставки» (“The mayor met the factory director after his resignation”). It is unclear whose resignation it was. What does the proofreader do?'], ['Задаёт вопрос автору', 'Queries the author'], [
    [['Пишет «после отставки директора»', 'Writes «после отставки директора» (“after the director’s resignation”)'], ['Корректор может угадать неверно и внести в текст ошибку в факте.', 'The proofreader may guess wrong and put an error of fact into the text.']],
    [['Ничего не делает: ошибки в словах нет', 'Does nothing: no word is misspelt'], ['Неясность — повод для вопроса, даже если все слова написаны верно.', 'An ambiguity calls for a query even if every word is spelt right.']],
  ], ['Неясность решает тот, кто знает смысл: автор или редактор.', 'An ambiguity is settled by whoever knows the meaning: the author or the editor.']),
  mcq('job.check.first-b', ['Корректору принесли первый отпечаток свёрстанных полос книги. Как называется этот этап?', 'The proofreader is given the first printout of a book’s laid-out pages. What is this stage called?'], ['Первая корректура', 'The first proof'], [
    [['Сверка', 'The revise'], ['Сверка проверяет внесённые исправления и идёт после корректур.', 'The revise checks the corrections made and comes after the proofs.']],
    [['Сигнальный экземпляр', 'An advance copy'], ['Сигнальные экземпляры — первые экземпляры уже отпечатанного тиража.', 'Advance copies are the first copies of the printed run.']],
  ], ['Первая корректура — первый оттиск вёрстки, его читают целиком.', 'The first proof is the first printout of the layout, read in full.']),
  mcq('job.check.revise-b', ['Верстальщик внёс исправления второй корректуры. Что делает корректор на сверке?', 'The typesetter has made the corrections of the second proof. What does the proofreader do at the revise?'], ['Проверяет каждое исправление и строки вокруг него', 'Checks each correction and the lines around it'], [
    [['Заново читает книгу как рукопись', 'Rereads the book as a manuscript'], ['Сверка проверяет исправления, а не повторяет редактуру.', 'The revise checks corrections; it does not repeat the editing.']],
    [['Сравнивает цвет обложки с макетом', 'Compares the cover colour with the mock-up'], ['Цвет и качество печати проверяют по сигнальным экземплярам.', 'Colour and print quality are checked on the advance copies.']],
  ], ['Сверка — проверка исправлений: внесены ли они и не принесли ли новых ошибок рядом.', 'The revise checks whether corrections were made and brought no new errors nearby.']),
  mcq('job.check.cost-b', ['На каком этапе исправить ошибку дешевле всего?', 'At which stage is an error cheapest to correct?'], ['В рукописи', 'In the manuscript'], [
    [['Во второй корректуре', 'In the second proof'], ['В корректуре правку вносит верстальщик, и строки могут сдвинуться.', 'In a proof the typesetter makes the change, and lines may shift.']],
    [['После подписания в печать', 'After the press approval'], ['После подписи правка требует отозвать подпись и менять печатную форму, а после печати остаются перепечатка или список опечаток.', 'After the approval the text is not changed: only a reprint or an errata slip remain.']],
  ], ['Чем раньше найдена ошибка, тем дешевле её исправить.', 'The earlier an error is found, the cheaper it is to correct.']),
  mcq('job.check.news-b', ['До сдачи номера газеты в типографию осталось двадцать минут. В какой ошибке цена выше всего?', 'Twenty minutes are left before the newspaper goes to the printer. Which error costs most?'], ['В имени человека в заголовке', 'In a person’s name in a headline'], [
    [['В запятой в середине длинной статьи', 'In a comma in the middle of a long article'], ['Её заметят немногие, а имя в заголовке видит каждый, и ошибка в нём обидит человека.', 'Few will notice it, but everyone sees a name in a headline, and an error there offends the person.']],
    [['В переносе слова в колонке объявлений', 'In a word break in the classifieds'], ['Неудачный перенос заметен меньше, чем ошибка в имени.', 'A bad break is less visible than a wrong name.']],
  ], ['Когда времени мало, сначала читают заголовки, имена и числа.', 'When time is short, read headlines, names and figures first.']),
  mcq('job.check.web-b', ['В опубликованной новости неверно указана фамилия выступавшего. Как её исправляют во многих редакциях?', 'A published story gives the wrong surname for a speaker. How do many newsrooms correct it?'], ['Исправляют и ставят в конце пометку «Исправлено» с объяснением', 'Correct it and add an «Исправлено» note at the end with an explanation'], [
    [['Исправляют без пометки', 'Correct it silently'], ['Фамилия — факт, и о его исправлении сообщают читателю.', 'A surname is a fact, and readers are told it was corrected.']],
    [['Пишут новую новость с правильной фамилией', 'Publish a new story with the right surname'], ['Исправляют саму новость, а не выпускают её второй раз.', 'The story itself is corrected rather than published twice.']],
  ], ['Опечатку исправляют без пометки, а исправление факта, числа или имени отмечают.', 'A typo is corrected silently; a correction of a fact, figure or name is marked.']),
  mcq('job.check.ui-b', ['В таблице строк приложения есть строка «Сохранить изменения в профиле». Что корректор уточнит в первую очередь?', 'A spreadsheet of app strings has the string «Сохранить изменения в профиле» (“Save changes to the profile”). What does the proofreader check first?'], ['Где стоит строка и поместится ли она на кнопке', 'Where the string appears and whether it fits on its button'], [
    [['Сколько пользователей у приложения', 'How many users the app has'], ['Число пользователей не влияет на вычитку строки.', 'The number of users does not affect proofreading a string.']],
    [['На каком языке написан код', 'Which language the code is written in'], ['Язык программирования корректору не нужен.', 'The programming language is of no use to the proofreader.']],
  ], ['Строку интерфейса вычитывают вместе с экраном, на котором она стоит.', 'An interface string is proofread together with the screen it appears on.']),
  mcq('job.check.list-b', ['Руководство по стилю клиента требует писать «вы» со строчной буквы, а автор рассылки написал «Вы». Что делает корректор?', 'The client’s style guide asks for a lowercase *вы*, and the author of a newsletter wrote *Вы*. What does the proofreader do?'], ['Исправляет на «вы» по всему тексту', 'Changes it to *вы* throughout'], [
    [['Оставляет «Вы» из вежливости', 'Keeps *Вы* out of courtesy'], ['Решение уже записано в руководстве по стилю, и рассылка обращается ко многим.', 'The decision is already in the style guide, and a newsletter addresses many people.']],
    [['Спрашивает автора, как ему больше нравится', 'Asks the author which they prefer'], ['Вопрос уже решён клиентом, спрашивать не нужно.', 'The client has already decided; there is nothing to ask.']],
  ], ['Корректор следует руководству по стилю, а не вкусу автора или своему.', 'The proofreader follows the style guide, not the author’s taste or their own.']),
];

export const JOB_CHECK = moduleCheck('proofreader.m1.check', bi('Проверка модуля «Работа корректора»', 'Check: the proofreader’s job'), bi(
  'Десять вопросов по всему модулю: роли в редакции, путь текста от рукописи до читателя и правила разных мест работы. Если вы уже работаете корректором, начните с этой проверки: при 80 процентах верных ответов уроки модуля засчитываются, и можно сразу перейти к модулю о нормах и справочниках.',
  'Ten questions covering the whole module: the roles in a newsroom, the path of a text from the manuscript to the reader and the rules of different workplaces. If you already work as a proofreader, start with this check: if at least 80 per cent of your answers are correct the module’s lessons count as done, and you can go straight on to the module on norms and reference books.',
), CHECK_ITEMS.map((item, i) => [item, CHECK_ALTERNATES[i]]));

export const JOB_LESSONS = [ROLES, PATH, PLACES];
