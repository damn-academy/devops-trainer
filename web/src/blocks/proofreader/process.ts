// Module 7 «Процесс корректуры»: how a proofreader reads (passes, reading
// aloud with a partner, reading against the original), the proofreading marks
// in the line and in the margin (the proof.marks trainer), the rounds of
// proofs and the revise, editing in Word, Google Docs and PDF, and speed with
// accuracy on a timed page. The module ends with a check of questions and a
// page to mark, which an experienced proofreader passes instead of the lessons.

import { bi } from '../../core/i18n';
import type { QuizItem } from '../../core/types';
import { match, mcqMaker, moduleCheck, order, proofTask, quizSection, topicLesson, trainer } from './common';

const mcq = mcqMaker();
const NB = ' ';

/** Typesetting faults that a page trainer can show without paragraph breaks. */
const LINE_FAULTS = ['proof.transpose', 'proof.letter', 'proof.split', 'proof.join', 'proof.double', 'proof.case'];
/** A proofreading page of this module: spelling and punctuation of modules 3 and 4 plus typesetting faults. */
const PAGE = { mix: { proc: 3, orth: 1, 'punct-remove': 1 }, rules: ['orth.', 'punct.', ...LINE_FAULTS] };

const READING = topicLesson({
  id: 'proofreader.proc-reading',
  title: bi('Как читает корректор', 'How a proofreader reads'),
  summary: bi('Медленное чтение, несколько проходов с разными целями, отдельная проверка чисел и имён, считка вдвоём и сверка с оригиналом', 'Slow reading, several passes with different aims, a separate check of numbers and names, reading aloud with a partner and reading against the original'),
  minutes: 35,
  body: [
    `Вы знаете правила и всё равно пропускаете ошибки, потому что глаз читает быстрее, чем нужно для корректуры. Опытный читатель не разбирает слово по буквам: он узнаёт его по началу, концу и общему очертанию, а остальное достраивает по смыслу. Поэтому «сотрудинк» в знакомой фразе читается как «сотрудник», а слово, набранное дважды на стыке строк, проскакивает незамеченным. Корректор учится читать иначе, чем все остальные люди, и этот урок объясняет, какими приёмами он себе помогает.

Первый приём — медленное чтение. Корректор ведёт взгляд по строке слово за словом и в трудных местах проговаривает слово про себя по слогам. Многие кладут под строку линейку или лист бумаги: так глаз не перескакивает на следующую строку и не теряет место, если чтение прервал телефонный звонок. Скорость такого чтения в несколько раз ниже обычной, и это не недостаток корректора, а условие его работы.

Второй приём — несколько проходов с разными целями. За один проход трудно одновременно следить за смыслом, буквами и знаками, поэтому внимание делят. Первый проход идёт сплошным чтением: корректор читает текст целиком, правит всё, что заметил, и одновременно понимает, о чём текст, без чего не видно смысловых ошибок вроде «не» на месте «ни». Второй проход идёт по классам ошибок: корректор отдельно проверяет то, что сплошное чтение пропускает чаще всего. Это числа, даты, имена и названия, заголовки и подписи, которые глаз считает служебными, и места, где текст переходит с полосы на полосу.

Числа и имена корректор проверяет отдельно и по-другому. Перестановку цифр («1968» вместо «1986») смысл не выдаёт, поэтому число сверяют с источником или с другими упоминаниями в тексте, а длинные числа читают по группам, справа налево. Сумма в таблице сверяется с итогом, номер телефона — с номером на соседней странице, фамилия героя — с её написанием в начале статьи. Если источника нет, а два места текста расходятся, корректор не выбирает сам, а задаёт вопрос автору или редактору: этот порядок вы уже знаете по модулю о работе корректора.

Третий приём — считка, то есть чтение вдвоём. Один человек читает оригинал вслух, медленно и с проговариванием знаков препинания, а корректор следит по оттиску. Так проверяют тексты, где цена ошибки высока: договоры, таблицы, справочники, тексты с цифрами. Чтение вслух ловит пропущенные и лишние слова, которые глаз не замечает. Когда второго человека нет, корректор читает оттиск вслух сам: это медленнее, но пропущенное слово заметно по сбою в ритме фразы.

Четвёртый приём — сверка с оригиналом. Корректор кладёт рядом оригинал, то есть рукопись или утверждённый файл, по которому набран текст, и сравнивает их фразу за фразой. Сверка находит то, чего не видно при чтении одного оттиска: пропущенную при наборе строку, абзац, вставленный дважды, или исправление автора, которое не попало в вёрстку.

В тренажёре перед вами справочная страница интернет-магазина и страница каталога. В них заложены ошибки набора, которые глаз пропускает чаще всего: переставленные и пропущенные буквы, слова, разбитые пробелом и набранные слитно, повтор слова, строчная буква в начале предложения, а также орфографические и пунктуационные ошибки прошлых модулей. Прочитайте каждый текст медленно, в два прохода, и исправьте найденное прямо в тексте.`,
    `You know the rules and still miss errors, because the eye reads faster than proofreading needs. An experienced reader does not take a word apart letter by letter: they recognise it by its beginning, its end and its outline and fill in the rest from the sense. So *сотрудинк* in a familiar phrase reads as *сотрудник* (“employee”), and a word set twice where one line runs into the next slips by unnoticed. A proofreader learns to read unlike everyone else, and this lesson explains the techniques that help.

The first technique is slow reading. The proofreader moves along the line word by word and, at hard places, says the word to themselves syllable by syllable. Many put a ruler or a sheet of paper under the line: the eye then does not jump to the next line or lose its place when a phone call interrupts the reading. Such reading is several times slower than ordinary reading, and this is not a weakness of the proofreader but a condition of the work.

The second technique is several passes with different aims. In one pass it is hard to follow the meaning, the letters and the punctuation at once, so the attention is divided. The first pass is a straight read: the proofreader reads the whole text, corrects everything they notice and at the same time follows what the text says, without which errors of meaning, such as *не* standing for *ни*, stay invisible. The second pass goes by classes of errors: the proofreader checks separately what a straight read misses most often. These are numbers, dates, names and titles, the headings and captions the eye treats as furniture, and the places where the text runs from one page to the next.

Numbers and names are checked separately and differently. The sense does not betray transposed digits (*1968* for *1986*), so a number is checked against the source or against other mentions in the text, and long numbers are read in groups, from right to left. A sum in a table is checked against the total, a phone number against the number on another page, the surname of a person against its spelling at the start of the article. If there is no source and two places in the text disagree, the proofreader does not choose: they query the author or the editor, an order you already know from the module on the proofreader’s job.

The third technique is reading aloud with a partner, which Russian publishing calls *считка*. One person reads the original aloud, slowly, naming the punctuation marks, and the proofreader follows on the proof. This is how texts are checked where an error costs much: contracts, tables, reference books, texts full of figures. Reading aloud catches missing and extra words that the eye overlooks. When there is no partner, the proofreader reads the proof aloud alone: it is slower, but a missing word shows as a break in the rhythm of the phrase.

The fourth technique is reading against the original. The proofreader puts the original, that is, the manuscript or the approved file the text was set from, next to the proof and compares them phrase by phrase. This finds what reading the proof alone never shows: a line dropped in typesetting, a paragraph inserted twice, or an author’s correction that never reached the layout.

The trainer shows a help page of an online shop and a catalogue page. They carry the typesetting errors the eye misses most often: transposed and missing letters, words split by a space or run together, a doubled word, a lowercase letter at the start of a sentence, and the spelling and punctuation errors of the earlier modules. Read each text slowly, in two passes, and correct what you find directly in the text.`,
  ],
  practice: [
    quizSection('reading', bi('Приёмы вычитки', 'Reading techniques'), [
      mcq('proc.reading.why', ['Почему опытный читатель пропускает опечатку «сотрудинк» в знакомой фразе?', 'Why does an experienced reader miss the typo *сотрудинк* in a familiar phrase?'], ['Он узнаёт слово по началу, концу и очертанию и достраивает остальное по смыслу', 'They recognise the word by its beginning, end and outline and fill in the rest from the sense'], [
        [['Он плохо знает орфографию', 'Their spelling is poor'], ['Ошибку пропускают и люди, которые пишут безупречно: дело в том, как устроено быстрое чтение.', 'People with perfect spelling miss it too: the cause is how fast reading works.']],
        [['Такие опечатки не мешают понять текст, поэтому их не исправляют', 'Such typos do not hinder understanding, so nobody corrects them'], ['Любую опечатку корректор обязан исправить: читатель её заметит и перестанет доверять изданию.', 'A proofreader must correct every typo: readers notice it and stop trusting the publication.']],
      ], ['Глаз читает слова целиком, поэтому корректор замедляет чтение и проговаривает трудные слова по слогам.', 'The eye reads whole words, so the proofreader slows down and spells out hard words syllable by syllable.']),
      mcq('proc.reading.digits', ['В статье написано «основан в 1968 году», а в справке к ней — «в 1986 году». Как найти такую ошибку и что с ней делать?', 'An article says “founded in 1968” and its fact box says “in 1986”. How is such an error found, and what is done about it?'], ['Отдельным проходом по числам; расхождение корректор отмечает вопросом автору', 'In a separate pass over the numbers; the proofreader marks the mismatch with a query to the author'], [
        [['Сплошным чтением: смысл фразы подскажет верную дату', 'By a straight read: the sense of the phrase will reveal the right date'], ['Смысл фразы не меняется от перестановки цифр, поэтому сплошное чтение такую ошибку пропускает.', 'Transposed digits do not change the sense of the phrase, so a straight read misses them.']],
        [['Отдельным проходом по числам; корректор исправляет дату в справке по статье', 'In a separate pass over the numbers; the proofreader corrects the fact box to match the article'], ['Корректор не знает, какая из дат верна, и может испортить верное место.', 'The proofreader does not know which date is right and may spoil the correct place.']],
      ], ['Числа проверяют отдельно, а расхождение без источника решает автор или редактор.', 'Numbers are checked separately, and a mismatch without a source is for the author or editor to settle.']),
      match('proc.reading.which', ['Какой приём лучше всего находит каждую из этих ошибок?', 'Which technique is best at finding each of these errors?'], [
        [['При наборе выпала целая строка договора', 'A whole line of a contract was dropped in typesetting'], ['Сверка с оригиналом', 'Reading against the original'], ['Выпавшую строку видно, только если положить рядом текст, по которому набирали.', 'A dropped line shows only when the text it was set from lies next to the proof.']],
        [['В таблице цен 1340 вместо 1430', '1340 instead of 1430 in a price table'], ['Считка вдвоём', 'Reading aloud with a partner'], ['Цифры проговаривают вслух и сравнивают на слух с оригиналом.', 'The figures are read aloud and compared by ear with the original.']],
        [['«Не» вместо «ни» во фразе «где бы он не был»', '*Не* for *ни* in *где бы он не был*'], ['Сплошное чтение с пониманием смысла', 'A straight read that follows the meaning'], ['Ошибку в выборе частицы видно, только когда понимаешь смысл фразы.', 'A wrong particle shows only when you follow the meaning of the phrase.']],
      ], ['У каждого приёма своя задача, поэтому корректор сочетает их, а не выбирает один.', 'Each technique has its own job, so the proofreader combines them rather than choosing one.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка в два прохода', 'Proofreading in two passes'), { texts: ['own-proc-reading-1', 'own-proc-reading-2'], count: 8, ...PAGE }),
  ],
});

const MARKS = topicLesson({
  id: 'proofreader.proc-marks',
  title: bi('Корректурные знаки', 'Proofreading marks'),
  summary: bi('Зачем нужны знаки, как их ставят в строке и на поле, замена, вставка, выкидка, перестановка и пробелы; во второй части абзацные знаки, прописная и строчная буквы и отмена правки', 'Why marks are needed, how they go in the line and in the margin, replacement, insertion, deletion, transposition and spaces; in part two, the paragraph marks, capital and lowercase letters and cancelling a correction'),
  minutes: 45,
  body: [
    `На оттиске корректор не может переписать строку, как в своём файле: текст исправляет верстальщик, и он должен понять каждую правку с первого взгляда, без звонка корректору. Для этого в издательском деле есть корректурные знаки, общий язык корректора и верстальщика. В русской издательской практике их начертания и правила установлены стандартом ГОСТ${NB}7.62–2008, который принят как межгосударственный. Те же знаки ставят и на бумажном оттиске, и в PDF, где корректор рисует их инструментами примечаний или заменяет текстовыми пометками того же смысла.

Главное правило одно для всех знаков. Знак ставят в строке на месте ошибки и повторяют на ближайшем поле, на той же высоте, что и строка, а справа от знака на поле пишут то, что должно стоять в тексте. Верстальщик читает поле сверху вниз, находит рядом строку с тем же знаком и вносит исправление. Если в одной строке несколько ошибок, корректор ставит для них разные знаки, а на поле выписывает их в том же порядке, в каком ошибки идут в строке, так что верстальщик не перепутает, какая буква к какому месту относится. Между строками ничего не пишут: там правку легко не заметить или прочитать неверно.

Знак замены отмечает неверную букву, слово или знак препинания. Корректор перечёркивает неверное знаком замены, повторяет знак на поле и справа пишет верное. Пропущенную букву внутри слова обычно отмечают так же: перечёркивают соседнюю букву и на поле пишут её вместе с пропущенной, потому что вставить одну букву в середину слова отдельным знаком неудобно.

Знак вставки ставят в промежутке, куда нужно вставить слово или знак препинания, и повторяют на поле, а рядом пишут вставляемое. Так вставляют, например, пропущенную запятую: знак стоит в промежутке после слова, а на поле рядом со знаком стоит запятая.

Знак выкидки удаляет лишнее. Корректор перечёркивает лишнюю букву, слово или знак и ставит знак выкидки, похожий на петлю, а на поле повторяет только саму петлю: писать на поле нечего, потому что на месте лишнего ничего не должно остаться. Слово, набранное дважды, удаляют выкидкой, отмечая второй экземпляр.

Знак перестановки похож на дуги, которые охватывают соседние буквы или слова и показывают, что их нужно поменять местами. Две переставленные буквы («сотрудинк») отмечают одной перестановкой, а не двумя заменами: так верстальщик сразу видит, что буквы на месте, но в неверном порядке.

Два знака касаются пробелов. Если два слова набраны слитно, корректор ставит между ними знак «вставить пробел» и повторяет его на поле. Если слово разбито лишним пробелом, корректор ставит в этом пробеле знак сводки, две дуги, которые стягивают части слова, и тоже повторяет его на поле.

В тренажёре перед вами страница книги и рассылка книжного клуба. Нажмите на ошибку, выберите знак и напишите на поле то, что нужно. Тренажёр засчитывает ошибку целиком, только если и исправление, и знак выбраны верно: верное исправление с неверным знаком засчитывается за половину, потому что верстальщик его поймёт, но корректор так не работает.`,
    `On a proof the proofreader cannot rewrite a line as in their own file: the typesetter makes the corrections and must understand each one at a glance, without calling the proofreader. For this publishing has proofreading marks, the shared language of proofreader and typesetter. In Russian publishing practice their shapes and rules are set by the standard GOST${NB}7.62–2008, adopted as an interstate standard. The same marks are used on a paper proof and in a PDF, where the proofreader draws them with the annotation tools or replaces them with text notes of the same meaning.

One main rule holds for every mark. The mark goes in the line at the error and is repeated in the nearest margin, level with the line, and to the right of the mark in the margin the proofreader writes what must stand in the text. The typesetter reads the margin from top to bottom, finds the line with the same mark next to it and makes the correction. If one line has several errors, the proofreader gives them different marks and writes them in the margin in the order the errors come in the line, so that the typesetter does not mix up which letter belongs where. Nothing is written between the lines: a correction there is easy to miss or to misread.

The replacement mark marks a wrong letter, word or punctuation mark. The proofreader strikes the wrong text through with the replacement mark, repeats the mark in the margin and writes the right text to its right. A letter missing inside a word is usually marked the same way: the neighbouring letter is struck through and written in the margin together with the missing one, because inserting a single letter into the middle of a word with a separate mark is awkward.

The insertion mark goes in the space where a word or a punctuation mark must be inserted and is repeated in the margin, with the insertion written next to it. A missing comma, for example, is inserted this way: the mark stands in the space after the word, and the comma stands next to the mark in the margin.

The deletion mark removes what is superfluous. The proofreader strikes out the extra letter, word or mark and adds the deletion mark, which looks like a loop, and only the loop is repeated in the margin: there is nothing to write, because nothing must remain in place of the deleted text. A word set twice is removed with a deletion on its second copy.

The transposition mark looks like arcs that take in neighbouring letters or words and show that they change places. Two transposed letters (*сотрудинк* for *сотрудник*) take one transposition mark, not two replacements: the typesetter then sees at once that the letters are all there but in the wrong order.

Two marks deal with spaces. If two words are set as one, the proofreader puts the space mark between them and repeats it in the margin. If a word is split by an extra space, the proofreader puts the close-up mark in that space, two arcs that pull the parts of the word together, and repeats it in the margin too.

The trainer shows a page of a book and a book club newsletter. Tap an error, choose a mark and write in the margin what is needed. The trainer gives full credit only when both the correction and the mark are right: a right correction with a wrong mark counts as half, because a typesetter would understand it, but a proofreader does not work that way.`,
  ],
  practice: [
    quizSection('marks', bi('Знаки и их места', 'Marks and where they go'), [
      match('proc.marks.which', ['Каким знаком отмечают каждую ошибку?', 'Which mark is used for each error?'], [
        [['«Библиотека открыта по по субботам»', '*Библиотека открыта по по субботам* (a doubled word)'], ['Выкидка', 'Deletion'], ['Лишнее слово удаляют выкидкой на втором экземпляре.', 'The extra word is removed with a deletion on its second copy.']],
        [['«сотрудинк» вместо «сотрудник»', '*сотрудинк* for *сотрудник*'], ['Перестановка', 'Transposition'], ['Все буквы на месте, но две соседние стоят в неверном порядке.', 'All the letters are there, but two neighbours are in the wrong order.']],
        [['«читальныйзал»', '*читальныйзал* (two words run together)'], ['Вставить пробел', 'Insert a space'], ['Между словами не хватает пробела.', 'A space is missing between the words.']],
        [['«библио тека»', '*библио тека* (a word split by a space)'], ['Сводка', 'Close up'], ['Части слова стягивают знаком сводки.', 'The parts of the word are pulled together with the close-up mark.']],
      ], ['Знак называет характер ошибки, поэтому верстальщик понимает правку без объяснений.', 'The mark names the kind of error, so the typesetter understands the correction without explanations.']),
      mcq('proc.marks.margin', ['Где корректор пишет верную букву, которую нужно поставить вместо неверной?', 'Where does the proofreader write the right letter that must replace a wrong one?'], ['На ближайшем поле справа от повторённого знака', 'In the nearest margin, to the right of the repeated mark'], [
        [['Над неверной буквой между строками', 'Above the wrong letter, between the lines'], ['Между строками правку легко не заметить или прочитать неверно, поэтому там не пишут.', 'Between the lines a correction is easy to miss or misread, so nothing is written there.']],
        [['На полях в конце страницы списком всех правок', 'At the foot of the page, in a list of all corrections'], ['Верстальщик ищет правку на той же высоте, что и строка: список в конце страницы его запутает.', 'The typesetter looks for the correction level with its line; a list at the foot of the page would confuse them.']],
      ], ['Знак ставят в строке и повторяют на ближайшем поле, а верное пишут справа от знака на поле.', 'The mark goes in the line and is repeated in the nearest margin, and the right text is written to its right in the margin.']),
      mcq('proc.marks.two', ['В одной строке две ошибки рядом. Как их отметить?', 'One line has two errors close together. How are they marked?'], ['Разными знаками и на поле в том же порядке, в каком ошибки стоят в строке', 'With different marks, written in the margin in the order the errors come in the line'], [
        [['Одним знаком, а на поле написать обе буквы через запятую', 'With one mark, writing both letters in the margin separated by a comma'], ['Одинаковые знаки в одной строке верстальщик может перепутать.', 'The typesetter may mix up identical marks in one line.']],
        [['Переписать всю строку на поле целиком', 'Rewrite the whole line in the margin'], ['Переписанную строку верстальщику придётся сверять с оттиском буква за буквой, и он может внести новую ошибку.', 'The typesetter would have to compare a rewritten line with the proof letter by letter and might add a new error.']],
      ], ['Соседние ошибки отмечают разными знаками, чтобы каждая правка однозначно относилась к своему месту.', 'Neighbouring errors take different marks, so that each correction belongs unambiguously to its place.']),
    ]),
    trainer('trainer', 'proof.marks', bi('Корректурные знаки на странице книги', 'Proofreading marks on a book page'), { texts: ['own-proc-marks-1', 'own-proc-marks-2'], count: 7, mix: { proc: 3, orth: 1, 'punct-remove': 1 }, rules: ['orth.', 'punct.', ...LINE_FAULTS] }),
  ],
  more: {
    body: [
      `Кроме правки букв и слов корректор отмечает ошибки в устройстве текста: абзацы и регистр букв.

Если новый абзац пропущен и два абзаца набраны как один, корректор ставит абзацный знак, похожий на угол, перед первым словом предложения, с которого должен начаться новый абзац, и повторяет знак на поле. Если абзац лишний, то есть предложение без причины начато с новой строки, корректор ставит знак «в подбор»: ведёт линию от конца верхнего абзаца к началу следующего. Этот знак на поле не повторяют, потому что сама линия видна на полосе и её не спутать с другой правкой.

Замену строчной буквы прописной корректор отмечает знаком замены, а на поле пишет нужную букву и проводит под ней две короткие черты. Обратную замену, прописной буквы строчной, отмечают так же, но черты ставят над буквой. Чаще всего прописная буква нужна в начале предложения, где её потеряли при наборе, и в именах собственных.

Бывает, что корректор поставил знак, а потом понял, что исправлять было не нужно. Зачёркивать знак на оттиске нельзя, потому что верстальщик не поймёт, что именно отменено. Для этого есть знак «оставить как было»: под ошибочно исправленным местом проводят пунктирную линию, а знак на поле зачёркивают. Верстальщик видит пунктир и оставляет текст без изменений.

Во втором тренажёре перед вами страница книги, где ошибки набора затронули абзацы и прописные буквы. Чтобы поставить абзацный знак или знак «в подбор», нажмите на первое слово предложения или абзаца.`,
      `Besides corrections of letters and words, the proofreader marks errors in how the text is built: paragraphs and the case of letters.

If a new paragraph is missing and two paragraphs are set as one, the proofreader puts the new-paragraph mark, which looks like a corner, before the first word of the sentence that must open the new paragraph, and repeats the mark in the margin. If a paragraph break is wrong, that is, a sentence starts a new line for no reason, the proofreader puts the run-on mark: a line from the end of the upper paragraph to the start of the next one. This mark is not repeated in the margin, because the line itself is visible on the page and cannot be confused with another correction.

To change a lowercase letter into a capital, the proofreader uses the replacement mark and writes the letter needed in the margin with two short lines under it. The opposite change, a capital into a lowercase letter, is marked the same way, but the lines go above the letter. A capital is most often needed at the start of a sentence, where it was lost in typesetting, and in proper names.

Sometimes the proofreader places a mark and then sees that nothing needed correcting. Crossing out the mark on the proof is not allowed, because the typesetter would not see what exactly was cancelled. For this there is the “leave as it was” mark (stet): a dotted line is drawn under the place corrected by mistake, and the mark in the margin is crossed out. The typesetter sees the dots and leaves the text unchanged.

The second trainer shows a book page where typesetting errors have also affected the paragraphs and the capital letters. To place the new-paragraph mark or the run-on mark, tap the first word of the sentence or the paragraph.`,
    ],
    practice: [
      quizSection('marks-2', bi('Абзацы, регистр и отмена правки', 'Paragraphs, case and cancelling a correction'), [
        mcq('proc.marks.runon', ['Предложение посреди мысли без причины начато с новой строки. Какой знак нужен?', 'A sentence in the middle of a thought starts a new line for no reason. Which mark is needed?'], ['«В подбор»: линия от конца верхнего абзаца к началу следующего', 'The run-on mark: a line from the end of the upper paragraph to the start of the next'], [
          [['Абзацный знак перед первым словом этого предложения', 'The new-paragraph mark before the first word of that sentence'], ['Абзацный знак, наоборот, начинает новый абзац там, где его нет.', 'The new-paragraph mark does the opposite: it starts a paragraph where there is none.']],
          [['Выкидка перед первым словом', 'A deletion before the first word'], ['Выкидка удаляет буквы и слова, а не разрыв абзаца.', 'A deletion removes letters and words, not a paragraph break.']],
        ], ['Лишний абзац отменяют знаком «в подбор», который на поле не повторяют.', 'A wrong paragraph break is cancelled with the run-on mark, which is not repeated in the margin.']),
        mcq('proc.marks.stet', ['Корректор исправил «будучи» на «будущим», а потом понял, что первое написание было верным. Что он делает?', 'The proofreader changed *будучи* to *будущим* and then saw that the first spelling was right. What do they do?'], ['Подчёркивает место пунктиром и зачёркивает знак на поле: «оставить как было»', 'Underlines the place with a dotted line and crosses out the mark in the margin: “leave as it was”'], [
          [['Зачёркивает знак на оттиске', 'Crosses out the mark on the proof'], ['Зачёркнутый знак верстальщик может принять за новую правку.', 'The typesetter may take a crossed-out mark for a new correction.']],
          [['Ставит рядом второй знак замены с прежним словом', 'Adds a second replacement mark with the former word'], ['Две правки на одном месте запутают верстальщика; для отмены есть свой знак.', 'Two corrections at one place confuse the typesetter; cancelling has a mark of its own.']],
        ], ['Отменённую правку отмечают пунктиром под местом и зачёркнутым знаком на поле.', 'A cancelled correction is shown by a dotted line under the place and a crossed-out mark in the margin.']),
      ]),
      trainer('trainer-2', 'proof.marks', bi('Абзацы и прописные буквы', 'Paragraphs and capital letters'), { texts: ['own-proc-marks-2', 'own-proc-marks-1'], count: 6, mix: { proc: 3 }, rules: ['proof.para', 'proof.runon', 'proof.case', 'proof.double', 'proof.transpose'] }),
    ],
  },
});

const ROUNDS = topicLesson({
  id: 'proofreader.proc-rounds',
  title: bi('Корректуры и сверка', 'Rounds of proofs and the revise'),
  summary: bi('Что проверяют в первой и второй корректуре, как делать сверку, почему исправленная строка требует нового чтения и кто подписывает оттиск', 'What the first and second proofs are checked for, how to do the revise, why a corrected line must be read again and who signs the proof'),
  minutes: 30,
  body: [
    `В модуле о работе корректора вы видели путь книги: первая корректура, вторая корректура, сверка и подписание в печать. Этот урок объясняет, что корректор делает на каждом из этих этапов и почему число этапов не уменьшают даже тогда, когда сроки горят.

Первая корректура — это первый оттиск вёрстки. Корректор читает её целиком всеми приёмами, о которых шла речь в уроке о чтении: сплошное чтение, проход по числам и именам, сверка с оригиналом там, где есть сомнения. В первой корректуре ошибок больше всего, и правок на полях тоже больше всего. Здесь же корректор задаёт вопросы автору и редактору: чем раньше на них ответят, тем дешевле обойдётся исправление.

После первой корректуры верстальщик вносит правки, и выходит вторая корректура. Её тоже читают целиком, а не только исправленные места, потому что исправление меняет вёрстку. Одна вставленная буква может удлинить строку, и тогда абзац перебирается заново: меняются переносы, конец абзаца переходит на следующую строку, а иногда и на следующую полосу, где появляется висячая строка. Кроме того, верстальщик, исправляя одну букву, перенабирает или правит строку целиком, и в ней появляются новые опечатки.

Сверка — это отдельная работа с двумя оттисками: прошлым, с правками на полях, и новым. Корректор берёт каждую правку прошлого оттиска и проверяет, что она внесена и внесена верно. Затем он читает целиком строку, где была правка, и строки вокруг неё, потому что новая ошибка чаще всего появляется именно там. Если правка не внесена, корректор повторяет знак на новом оттиске, а не надеется, что верстальщик вспомнит о ней сам.

Последний оттиск, на котором больше нет правок, корректор подписывает: так он подтверждает, что прочитал его и отвечает за его чистоту. За ним подпись ставят редактор и другие ответственные, и после подписания в печать текст меняют только в крайнем случае. Поэтому подпись корректора стоит только на оттиске, который он прочитал целиком, а не на том, который он «проглядел по правкам».

В тренажёре перед вами вторая корректура буклета музея. Прочитайте её целиком и отметьте ошибки корректурными знаками: в исправленных строках при прошлой правке появились новые ошибки набора.`,
    `In the module on the proofreader’s job you saw the path of a book: the first proof, the second proof, the revise and approval for press. This lesson explains what the proofreader does at each of these stages and why the number of stages is not cut even when the deadline is burning.

The first proof is the first print of the layout. The proofreader reads it in full with every technique from the lesson on reading: a straight read, a pass over numbers and names, reading against the original wherever there is doubt. The first proof has the most errors and the most corrections in the margins. It is also where the proofreader queries the author and the editor: the sooner the queries are answered, the cheaper the correction.

After the first proof the typesetter makes the corrections, and the second proof comes out. It is read in full too, not only at the corrected places, because a correction changes the layout. One inserted letter can lengthen a line, and then the whole paragraph is reset: the hyphenation changes, the end of the paragraph moves to the next line and sometimes to the next page, where a widow appears. Besides, while correcting one letter the typesetter retypes or edits the whole line, and new typos appear in it.

The revise (*сверка*) is separate work with two proofs: the previous one, with corrections in the margins, and the new one. The proofreader takes each correction of the previous proof and checks that it was made and made correctly. Then they read in full the line where the correction was and the lines around it, because that is where a new error most often appears. If a correction was not made, the proofreader repeats the mark on the new proof rather than hoping the typesetter will remember it.

The last proof, which needs no more corrections, is signed by the proofreader: the signature confirms that they read it and answer for its cleanness. The editor and others responsible sign after them, and after approval for press the text is changed only in an emergency. This is why the proofreader signs only a proof they have read in full, not one they have glanced over at the corrected places.

The trainer shows the second proof of a museum booklet. Read it in full and mark the errors with proofreading marks: new typesetting errors appeared in the lines corrected in the previous round.`,
  ],
  practice: [
    quizSection('rounds', bi('Этапы и сверка', 'Stages and the revise'), [
      order('proc.rounds.revise', ['Расставьте шаги сверки по порядку.', 'Put the steps of the revise in order.'], [
        [['Положить рядом прошлый оттиск с правками и новый оттиск', 'Lay the previous proof with its corrections next to the new one'], ['Сверка всегда идёт по двум оттискам.', 'The revise always works with two proofs.']],
        [['Найти на новом оттиске место каждой прошлой правки', 'Find on the new proof the place of each previous correction'], ['Корректор идёт по полям прошлого оттиска сверху вниз и не пропускает ни одной правки.', 'The proofreader goes down the margins of the previous proof and skips no correction.']],
        [['Проверить, что правка внесена верно', 'Check that the correction was made correctly'], ['Правку могли внести не туда или внести с новой ошибкой.', 'A correction may land in the wrong place or carry a new error.']],
        [['Прочитать целиком исправленную строку и соседние строки', 'Read in full the corrected line and the lines around it'], ['Верстальщик правит строку целиком, и новые ошибки появляются рядом с правкой.', 'The typesetter edits the whole line, and new errors appear next to the correction.']],
        [['Повторить на новом оттиске знаки невнесённых правок', 'Repeat on the new proof the marks of corrections not made'], ['Невнесённая правка, о которой не напомнили, так и останется ошибкой.', 'A correction not made and not repeated stays an error.']],
      ], ['Сверка подтверждает, что правки внесены и не принесли новых ошибок.', 'The revise confirms that the corrections were made and brought no new errors.']),
      mcq('proc.rounds.why', ['Во второй корректуре исправлено одно слово в середине абзаца. Что ещё нужно проверить?', 'In the second proof one word in the middle of a paragraph was corrected. What else must be checked?'], ['Весь абзац до конца и начало следующей полосы: строки могли сдвинуться', 'The whole paragraph to its end and the top of the next page: the lines may have shifted'], [
        [['Только само исправленное слово', 'Only the corrected word itself'], ['Исправление меняет длину строки, и абзац перебирается заново.', 'A correction changes the length of the line, and the paragraph is reset.']],
        [['Ничего: вторую корректуру читает уже редактор', 'Nothing: the editor reads the second proof'], ['Вторую корректуру читает корректор, и читает целиком.', 'The proofreader reads the second proof, and reads it in full.']],
      ], ['Правка сдвигает строки, поэтому вслед за ней меняются переносы, концы абзацев и границы полос.', 'A correction shifts lines, so the hyphenation, the ends of paragraphs and the page breaks change after it.']),
    ]),
    trainer('trainer', 'proof.marks', bi('Вторая корректура буклета', 'The second proof of a booklet'), { text: 'own-proc-rounds-1', count: 7, mix: { proc: 3, orth: 1, 'punct-remove': 1 }, rules: ['orth.', 'punct.', ...LINE_FAULTS, 'proof.para', 'proof.runon'] }),
  ],
});

const DIGITAL = topicLesson({
  id: 'proofreader.proc-digital',
  title: bi('Правка в Word, Google Docs и PDF', 'Editing in Word, Google Docs and PDF'),
  summary: bi('Режим исправлений и режим предложений, комментарии вместо вопросов на полях, примечания в PDF и правила, которые не дают правке потеряться', 'Track changes and suggestion mode, comments in place of margin queries, PDF annotations and the rules that keep a correction from getting lost'),
  minutes: 30,
  body: [
    `Сегодня корректор чаще получает не бумажный оттиск, а файл. Рукопись и рекламный текст приходят в Word или в Google Docs, а свёрстанная книга или журнальная полоса — в PDF. Правила корректуры от этого не меняются: каждая правка должна быть видна, однозначна и обратима, а решение о спорном месте остаётся за автором или редактором. Меняются только инструменты.

В Word корректор работает в режиме исправлений, который включается на вкладке «Рецензирование». В этом режиме удалённый текст не исчезает, а остаётся зачёркнутым, вставленный выделен цветом, и у каждой правки записано, кто и когда её сделал. Автор или редактор потом принимает или отклоняет каждую правку по отдельности. Если править без этого режима, автор не увидит, что изменилось, и не сможет вернуть верное место, которое корректор испортил по ошибке. В Google Docs то же самое делает режим предложений: корректор переключает режим редактирования на «Предложения», и все его правки становятся предложениями, которые автор принимает или отклоняет.

Вопрос автору в файле оформляют комментарием, а не правкой. Корректор выделяет сомнительное место, добавляет комментарий и пишет вопрос полным предложением: «В статье сказано „в 1968 году“, а в справке — „в 1986 году“. Какая дата верна?». Если вместо вопроса исправить дату самому, правка будет выглядеть как исправленная опечатка, и автор может принять её, не заметив. Комментарий нельзя принять случайно: на него отвечают.

Корректор не принимает свои правки сам и не нажимает «Принять все». Принять правку значит согласиться с ней, а это решение автора или редактора. Если корректор примет всё за них, файл станет чистым, но никто, кроме него, так и не увидит, что изменилось.

PDF приходит, когда текст уже свёрстан, и править его напрямую нельзя: корректор только размечает. В программах для просмотра PDF есть инструменты примечаний: зачеркнуть текст, вставить текст в точку, заменить выделенное и добавить записку. Каждое примечание соответствует корректурному знаку: зачёркивание с текстом замены — знаку замены, зачёркивание без текста — выкидке, вставка в точку — знаку вставки. Верстальщик открывает список примечаний и идёт по нему, как по полю бумажного оттиска. Поэтому на один дефект ставят одно примечание, а текст в записке пишут так, чтобы его нельзя было понять двояко: не «тут что-то не так», а «вставить запятую после слова „восстановление“».

В тренажёре перед вами раздел инструкции к приложению, присланный в файле. Исправьте ошибки прямо в тексте, как вы сделали бы это в режиме исправлений: тренажёр проверит каждую правку и покажет, где вы изменили верный текст.`,
    `Today a proofreader more often receives a file than a paper proof. Manuscripts and advertising copy arrive in Word or Google Docs, and a laid-out book or magazine page arrives as a PDF. The rules of proofreading do not change: every correction must be visible, unambiguous and reversible, and the decision on a doubtful place stays with the author or the editor. Only the tools change.

In Word the proofreader works with track changes, which are switched on in the Review tab. In this mode deleted text does not disappear but stays struck through, inserted text is coloured, and each change records who made it and when. The author or the editor then accepts or rejects each change separately. Without this mode the author does not see what changed and cannot restore a correct place that the proofreader spoiled by mistake. In Google Docs suggestion mode does the same: the proofreader switches the editing mode to Suggesting, and all their changes become suggestions that the author accepts or rejects.

A query to the author is made in a file as a comment, not as a change. The proofreader selects the doubtful place, adds a comment and writes the question as a full sentence: “The article says ‘in 1968’, and the fact box says ‘in 1986’. Which date is right?” If the proofreader corrects the date instead of asking, the change looks like a fixed typo, and the author may accept it without noticing. A comment cannot be accepted by accident: it gets an answer.

The proofreader does not accept their own changes and does not press Accept All. Accepting a change means agreeing with it, and that is the author’s or the editor’s decision. If the proofreader accepts everything for them, the file becomes clean, but nobody else ever sees what changed.

A PDF arrives when the text is already laid out, and it cannot be edited directly: the proofreader only marks it up. PDF viewers have annotation tools: strike through text, insert text at a point, replace the selection and add a note. Each annotation corresponds to a proofreading mark: a strike-through with replacement text to the replacement mark, a strike-through without text to a deletion, an insertion at a point to the insertion mark. The typesetter opens the list of annotations and works down it as down the margin of a paper proof. So one defect gets one annotation, and the text of a note is written so that it cannot be read two ways: not “something is wrong here” but “insert a comma after the word *восстановление*”.

The trainer shows a section of an app’s user guide sent as a file. Correct the errors directly in the text, as you would with track changes on: the trainer checks every change and shows where you changed correct text.`,
  ],
  practice: [
    quizSection('digital', bi('Правка в файле', 'Editing a file'), [
      mcq('proc.digital.track', ['Автор прислал рукопись в Word. Как корректору внести правки?', 'An author has sent a manuscript in Word. How does the proofreader make the corrections?'], ['Включить режим исправлений и править в нём, чтобы автор принял или отклонил каждую правку', 'Switch on track changes and edit with them, so that the author can accept or reject each change'], [
        [['Исправить текст напрямую и прислать чистый файл', 'Correct the text directly and send back a clean file'], ['Автор не увидит, что изменилось, и не сможет вернуть место, испорченное по ошибке.', 'The author would not see what changed and could not restore a place spoiled by mistake.']],
        [['Выделить ошибки цветом и описать их в письме', 'Highlight the errors and describe them in an email'], ['Описание в письме оторвано от текста, и правку легко потерять при переносе.', 'A description in an email is separated from the text, and a correction is easily lost when it is carried over.']],
      ], ['Правка в файле должна быть видна и обратима, поэтому корректор работает в режиме исправлений.', 'A correction in a file must be visible and reversible, so the proofreader works with track changes.']),
      mcq('proc.digital.query', ['В Google Docs корректор сомневается, верно ли указана фамилия эксперта. Что он делает?', 'In Google Docs the proofreader doubts whether an expert’s surname is right. What do they do?'], ['Оставляет комментарий с вопросом полным предложением', 'Leaves a comment with the question written as a full sentence'], [
        [['Исправляет фамилию в режиме предложений', 'Corrects the surname in suggestion mode'], ['Автор может принять такое предложение как исправленную опечатку, не заметив, что это догадка.', 'The author may accept such a suggestion as a fixed typo without noticing that it is a guess.']],
        [['Ничего не делает, раз не уверен', 'Does nothing, being unsure'], ['Сомнение нужно отметить: заметить расхождение и спросить — прямая обязанность корректора.', 'The doubt must be marked: noticing a mismatch and asking is the proofreader’s job.']],
      ], ['Вопрос оформляют комментарием: его нельзя принять случайно, на него отвечают.', 'A query goes in a comment: it cannot be accepted by accident, it gets an answer.']),
      match('proc.digital.pdf', ['Какое примечание PDF соответствует каждому корректурному знаку?', 'Which PDF annotation corresponds to each proofreading mark?'], [
        [['Знак замены', 'The replacement mark'], ['Зачёркивание с текстом замены', 'A strike-through with replacement text'], ['Неверное зачёркивают и пишут верное, как на поле.', 'The wrong text is struck through and the right one written, as in the margin.']],
        [['Выкидка', 'Deletion'], ['Зачёркивание без текста', 'A strike-through without text'], ['На месте удалённого ничего не должно остаться.', 'Nothing must remain in place of the deleted text.']],
        [['Знак вставки', 'The insertion mark'], ['Вставка текста в точку', 'Inserting text at a point'], ['Вставку ставят в промежутке, как знак вставки на бумаге.', 'The insertion goes in the space, like the insertion mark on paper.']],
      ], ['Примечания PDF делают то же, что корректурные знаки, и верстальщик идёт по их списку, как по полю оттиска.', 'PDF annotations do what proofreading marks do, and the typesetter works down their list as down the margin of a proof.']),
    ]),
    trainer('trainer', 'proof.page', bi('Правка инструкции в файле', 'Correcting a user guide in a file'), { text: 'own-proc-docs-1', count: 7, ...PAGE }),
  ],
});

const SPEED = topicLesson({
  id: 'proofreader.proc-speed',
  title: bi('Скорость и точность', 'Speed and accuracy'),
  summary: bi('Почему спешка дороже медлительности, как распределить время на странице, когда остановиться и как читать страницу на время', 'Why haste costs more than slowness, how to share out the time on a page, when to stop and how to read a page against the clock'),
  minutes: 30,
  body: [
    `Работа корректора всегда идёт по графику: номер газеты уходит в типографию вечером, рассылка выходит в назначенный час, книжную вёрстку ждут к сроку. Поэтому корректору нужна не только точность, но и скорость, и он учится держать обе. Этот урок объясняет, как читать быстрее, не теряя ошибок.

Ошибку, пропущенную в спешке, исправить дороже, чем потратить на чтение лишние десять минут. Опечатку в заголовке газеты увидят все читатели, а неверную цену в рассылке магазину придётся объяснять покупателям. Поэтому скорость корректора растёт не от того, что он читает быстрее глазами, а от того, что он меньше возвращается назад и меньше колеблется.

Перед чтением корректор смотрит, сколько у него времени и какой объём текста, и делит время между проходами. На сплошное чтение уходит большая часть, а на проход по числам, именам и заголовкам он оставляет время в конце. Если времени не хватает на два полных прохода, второй проход сокращают до самых опасных мест: чисел, имён, заголовков и подписей. Сплошное же чтение не пропускают никогда.

Внутри прохода корректор не возвращается к уже прочитанным строкам, а сомнительное слово отмечает и идёт дальше: к сомнениям он вернётся в конце, со справочником. Если остановиться на первом же трудном месте, на последний абзац времени не хватит, а ошибки там не реже, чем в первом. Усталость тоже стоит учитывать: после часа непрерывного чтения внимание падает, и короткий перерыв возвращает больше времени, чем отнимает.

Когда время вышло, корректор сдаёт то, что успел, и честно говорит, какие части прочитаны одним проходом или не прочитаны вовсе. Так редактор знает, где риск, и может попросить ещё кого-нибудь прочитать эти места.

В тренажёре две страницы на время. Первую страницу, анонс городской газеты, вы правите прямо в тексте, а на второй, справке о смене тарифа, ставите корректурные знаки. Таймер включается кнопкой, а когда время выходит, тренажёр проверяет то, что вы успели отметить.`,
    `A proofreader’s work always runs to a schedule: a newspaper goes to the printer in the evening, a newsletter goes out at a set hour, a book layout is due by a deadline. So the proofreader needs speed as well as accuracy and learns to keep both. This lesson explains how to read faster without losing errors.

An error missed in haste costs more to put right than ten extra minutes of reading. Every reader sees a typo in a newspaper headline, and the shop has to explain a wrong price in a newsletter to its customers. So a proofreader grows faster not because the eyes move faster but because they go back less and hesitate less.

Before reading, the proofreader looks at the time available and the length of the text and shares the time between the passes. The straight read takes most of it, and the pass over numbers, names and headings gets the time at the end. If there is not enough time for two full passes, the second pass is cut down to the most dangerous places: numbers, names, headings and captions. The straight read is never skipped.

Within a pass the proofreader does not go back to lines already read; they mark a doubtful word and move on, coming back to the doubts at the end with a reference book. Stopping at the first hard place leaves no time for the last paragraph, and that paragraph has no fewer errors than the first. Fatigue matters too: after an hour of continuous reading attention drops, and a short break gives back more time than it takes.

When the time is up, the proofreader hands in what they have done and says plainly which parts were read in one pass only or not at all. The editor then knows where the risk lies and can ask someone else to read those parts.

The trainer has two timed pages. The first page, a city newspaper’s weekend listing, you correct directly in the text; on the second, a help page about changing a tariff, you place proofreading marks. A button starts the timer, and when the time is up the trainer checks what you have marked.`,
  ],
  practice: [
    quizSection('speed', bi('Время на странице', 'Time on a page'), [
      mcq('proc.speed.cut', ['До сдачи номера осталось меньше времени, чем нужно на два полных прохода. Что корректор сокращает?', 'There is less time before the issue goes than two full passes need. What does the proofreader cut?'], ['Второй проход: оставляет в нём числа, имена, заголовки и подписи', 'The second pass, keeping numbers, names, headings and captions'], [
        [['Сплошное чтение: читает только числа и заголовки', 'The straight read, checking only numbers and headings'], ['Без сплошного чтения пропадут все ошибки в тексте, а их больше всего.', 'Without the straight read every error in the running text is lost, and those are the most numerous.']],
        [['Последние абзацы: их читают реже', 'The last paragraphs, since fewer people read them'], ['Ошибки в конце текста не реже, чем в начале, и читатели их видят.', 'The end of a text has no fewer errors than the beginning, and readers see them.']],
      ], ['Сплошное чтение не пропускают никогда, а второй проход при нехватке времени сокращают до самых опасных мест.', 'The straight read is never skipped; when time is short the second pass is cut down to the most dangerous places.']),
      mcq('proc.speed.doubt', ['Во время сплошного чтения корректор сомневается, пишется ли слово слитно. Как поступить, чтобы успеть?', 'During the straight read the proofreader doubts whether a word is written as one word. What is the way to finish in time?'], ['Отметить слово и вернуться к нему в конце со справочником', 'Mark the word and come back to it at the end with a reference book'], [
        [['Остановиться и сразу найти ответ в справочнике', 'Stop and look it up at once'], ['Остановки на каждом сомнении съедают время, которого потом не хватит на последний абзац.', 'Stopping at every doubt eats the time the last paragraph will need.']],
        [['Оставить как есть и забыть', 'Leave it and forget it'], ['Сомнение нужно разрешить, иначе ошибка может остаться в тексте.', 'The doubt must be settled, or an error may stay in the text.']],
      ], ['Сомнения откладывают на конец прохода, чтобы не терять темп, но и не оставлять их без ответа.', 'Doubts are left to the end of the pass, so that the pace is kept and no doubt goes unanswered.']),
    ]),
    trainer('timed', 'proof.page', bi('Анонс на время', 'A timed listing'), { text: 'own-proc-speed-1', count: 8, timed: 300, ...PAGE }),
    trainer('timed-marks', 'proof.marks', bi('Корректурные знаки на время', 'Proofreading marks against the clock'), { text: 'own-proc-speed-2', count: 7, timed: 420, mix: { proc: 3, orth: 1, 'punct-remove': 1 }, rules: ['orth.', 'punct.', ...LINE_FAULTS, 'proof.para', 'proof.runon'] }),
  ],
});

const PRACTICE = topicLesson({
  id: 'proofreader.proc-practice',
  title: bi('Практика: корректура от начала до конца', 'Practice: a proof from start to finish'),
  summary: bi('Страница путеводителя корректурными знаками и итоговая страница на время', 'A guidebook page with proofreading marks and a final timed page'),
  minutes: 40,
  body: [
    `Этот урок собирает весь модуль в одну работу. Перед вами страница путеводителя по ботаническому саду, которую нужно вычитать так, как вы вычитывали бы настоящий оттиск: медленно, в два прохода, с отдельной проверкой чисел и названий. Все ошибки отметьте корректурными знаками, помня, что знак ставят на месте ошибки, а на поле пишут то, что нужно.

Последняя страница идёт на время. Это инструкция к приложению, и в ней те же ошибки набора, что и во всём модуле. Распределите время между проходами, отмечайте сомнения и возвращайтесь к ним в конце. Задание засчитывается при оценке не ниже 70${NB}из${NB}100.`,
    `This lesson brings the whole module together in one piece of work. Here is a page of a botanical garden guidebook to proofread as you would a real proof: slowly, in two passes, with a separate check of numbers and names. Mark every error with proofreading marks, remembering that the mark goes at the error and the margin says what is needed.

The last page is timed. It is a user guide for an app, with the same typesetting errors as the whole module. Share your time between the passes, mark your doubts and come back to them at the end. The exercise counts as done at a score of at least 70${NB}out of${NB}100.`,
  ],
  practice: [
    trainer('marks', 'proof.marks', bi('Страница путеводителя', 'A guidebook page'), { text: 'own-proc-practice-1', count: 8, mix: { proc: 3, orth: 1, 'punct-remove': 1 } }),
    trainer('timed', 'proof.page', bi('Итоговая страница на время', 'The final timed page'), { text: 'own-proc-docs-1', count: 8, timed: 360, ...PAGE }, 'exit'),
  ],
});

// ── The module check: every question slot has three variants on one point ─

const CHECK_SLOTS: QuizItem[][] = [
  [
    mcq('proc.check.passes', ['Зачем корректор читает текст в два прохода?', 'Why does a proofreader read a text in two passes?'], ['В первом проходе он следит за смыслом и всем текстом, во втором отдельно проверяет числа, имена и заголовки', 'The first pass follows the meaning and the whole text; the second checks numbers, names and headings separately'], [
      [['Чтобы во втором проходе поправить стиль', 'To polish the style in the second pass'], ['Стиль правит редактор в рукописи, а не корректор в оттиске.', 'Style is the editor’s job in the manuscript, not the proofreader’s in a proof.']],
      [['Чтобы прочитать текст дважды с одинаковым вниманием', 'To read the text twice with the same attention'], ['Повторное чтение с той же целью пропускает те же ошибки: смысл прохода в другой цели.', 'A second read with the same aim misses the same errors; the point of a pass is a different aim.']],
    ], ['За один проход трудно следить и за смыслом, и за буквами, поэтому внимание делят между проходами.', 'One pass cannot follow both meaning and letters well, so the attention is divided between passes.']),
    mcq('proc.check.passes-b', ['Какие места корректор проверяет отдельным проходом после сплошного чтения?', 'Which places does a proofreader check in a separate pass after the straight read?'], ['Числа, даты, имена, заголовки и подписи', 'Numbers, dates, names, headings and captions'], [
      [['Длинные предложения', 'Long sentences'], ['Длинные предложения хорошо видны при сплошном чтении.', 'Long sentences are well seen in the straight read.']],
      [['Слова, которые встречаются чаще всего', 'The most frequent words'], ['Частые слова не опаснее других; опасны места, которые глаз считает служебными.', 'Frequent words are no more dangerous than others; the danger is in the places the eye treats as furniture.']],
    ], ['Сплошное чтение чаще всего пропускает числа, имена и заголовки, поэтому их проверяют отдельно.', 'A straight read most often misses numbers, names and headings, so they are checked separately.']),
    mcq('proc.check.passes-c', ['Корректор прочитал справку один раз внимательно и сдал её. Что он, скорее всего, пропустил?', 'A proofreader read a help page once, carefully, and handed it in. What have they most probably missed?'], ['Перестановку цифр в номере телефона', 'Transposed digits in a phone number'], [
      [['Пропущенную запятую перед «который»', 'A missing comma before *который*'], ['Такую ошибку сплошное чтение находит хорошо: её выдаёт строй фразы.', 'A straight read finds such an error well: the structure of the phrase betrays it.']],
      [['Слово «не» вместо «ни»', '*Не* in place of *ни*'], ['Ошибку в смысле находит именно сплошное чтение.', 'An error of meaning is exactly what the straight read finds.']],
    ], ['Числа сплошное чтение пропускает чаще всего, поэтому для них нужен отдельный проход.', 'A straight read misses numbers most often, so they need a pass of their own.']),
  ],
  [
    mcq('proc.check.aloud', ['Как называют приём, при котором один человек читает оригинал вслух, а корректор следит по оттиску?', 'What is the technique called where one person reads the original aloud and the proofreader follows on the proof?'], ['Считка', 'Reading aloud with a partner (*считка*)'], [
      [['Сверка', 'The revise (*сверка*)'], ['Сверка — это проверка внесения правок по двум оттискам.', 'The revise checks that corrections were made, using two proofs.']],
      [['Подписание в печать', 'Approval for press'], ['Подписание завершает работу над оттиском, а не проверяет его.', 'Approval ends work on the proof; it does not check it.']],
    ], ['Считка ловит пропущенные и лишние слова и ошибки в цифрах.', 'Reading aloud with a partner catches missing and extra words and errors in figures.']),
    mcq('proc.check.aloud-b', ['Для какого текста считка вдвоём нужнее всего?', 'For which text is reading aloud with a partner most needed?'], ['Для прайс-листа с сотнями цен', 'For a price list with hundreds of prices'], [
      [['Для поста в блоге без цифр', 'For a blog post without figures'], ['Здесь хватит обычного чтения в два прохода.', 'Ordinary reading in two passes is enough here.']],
      [['Для подписи под фотографией', 'For a photo caption'], ['Короткую подпись корректор проверит сам.', 'The proofreader checks a short caption alone.']],
    ], ['Считку делают там, где ошибка в цифре или пропущенное слово стоят дороже всего.', 'Reading aloud with a partner is for texts where a wrong figure or a missing word costs most.']),
    mcq('proc.check.aloud-c', ['При наборе договора выпала строка. Какой приём её найдёт?', 'A line of a contract was dropped in typesetting. Which technique finds it?'], ['Сверка с оригиналом или считка', 'Reading against the original, or reading aloud with a partner'], [
      [['Медленное чтение одного оттиска', 'Slow reading of the proof alone'], ['Текст без строки может читаться гладко, и без оригинала пропуск не виден.', 'The text without the line may read smoothly, and without the original the gap is invisible.']],
      [['Проверка орфографии в программе', 'A spell checker'], ['Программа проверяет слова, которые есть, а не те, которых нет.', 'A program checks the words that are there, not the ones that are missing.']],
    ], ['Пропуск находят, только сравнивая оттиск с оригиналом.', 'A gap is found only by comparing the proof with the original.']),
  ],
  [
    mcq('proc.check.margin', ['Корректор поставил знак замены в строке. Что он делает дальше?', 'A proofreader put a replacement mark in the line. What do they do next?'], ['Повторяет знак на ближайшем поле и пишет справа верное', 'Repeat the mark in the nearest margin and write the right text to its right'], [
      [['Пишет верное над строкой', 'Write the right text above the line'], ['Между строками не пишут: правку там легко не заметить.', 'Nothing is written between the lines: a correction there is easy to miss.']],
      [['Больше ничего: знак в строке понятен сам', 'Nothing more: the mark in the line speaks for itself'], ['Верстальщик ищет правки по полю, и без повтора знака он её не найдёт.', 'The typesetter looks for corrections in the margin and will not find one without the repeated mark.']],
    ], ['Знак ставят в строке и повторяют на поле, а верное пишут справа от знака на поле.', 'The mark goes in the line and is repeated in the margin, with the right text to its right.']),
    mcq('proc.check.margin-b', ['Почему соседние ошибки в одной строке отмечают разными знаками?', 'Why are neighbouring errors in one line marked with different marks?'], ['Чтобы верстальщик не перепутал, какая правка к какому месту относится', 'So that the typesetter does not mix up which correction belongs where'], [
      [['Так красивее выглядит оттиск', 'Because the proof looks neater'], ['Дело не в красоте, а в однозначности правки.', 'It is not about looks but about an unambiguous correction.']],
      [['Каждый знак можно поставить в строке только один раз', 'Each mark may be used only once per line'], ['Такого запрета нет: разные знаки нужны, чтобы правки не спутали.', 'There is no such ban; different marks are needed so that corrections are not confused.']],
    ], ['Разные знаки делают каждую правку однозначной.', 'Different marks make each correction unambiguous.']),
    mcq('proc.check.margin-c', ['В какой последовательности корректор выписывает на поле знаки нескольких ошибок одной строки?', 'In what order does the proofreader write in the margin the marks of several errors in one line?'], ['В том же порядке, в каком ошибки стоят в строке', 'In the order the errors come in the line'], [
      [['От самой серьёзной ошибки к самой мелкой', 'From the most serious error to the least'], ['Верстальщик сопоставляет знаки со строкой по порядку, а не по серьёзности.', 'The typesetter matches the marks with the line by order, not by seriousness.']],
      [['В любом порядке, раз знаки разные', 'In any order, since the marks differ'], ['Порядок помогает верстальщику, поэтому его соблюдают.', 'The order helps the typesetter, so it is kept.']],
    ], ['Знаки на поле идут в том же порядке, что и ошибки в строке.', 'The marks in the margin follow the order of the errors in the line.']),
  ],
  [
    mcq('proc.check.transpose', ['В тексте набрано «пратнёр» вместо «партнёр». Какой знак нужен?', 'The text has *пратнёр* for *партнёр*. Which mark is needed?'], ['Перестановка', 'Transposition'], [
      [['Две замены', 'Two replacements'], ['Все буквы на месте, они только переставлены: для этого есть один знак.', 'All the letters are there, only transposed: one mark covers this.']],
      [['Выкидка', 'Deletion'], ['Лишних букв нет.', 'No letter is superfluous.']],
    ], ['Переставленные соседние буквы отмечают знаком перестановки.', 'Transposed neighbouring letters take the transposition mark.']),
    mcq('proc.check.transpose-b', ['В тексте набрано «ориагнизатор» с лишней буквой. Какой знак нужен?', 'The text has *ориагнизатор*, with an extra letter. Which mark is needed?'], ['Выкидка', 'Deletion'], [
      [['Перестановка', 'Transposition'], ['Буквы стоят в правильном порядке, одна просто лишняя.', 'The letters are in the right order; one is simply extra.']],
      [['Вставка', 'Insertion'], ['Вставка добавляет, а здесь нужно удалить.', 'Insertion adds, and here something must be removed.']],
    ], ['Лишнюю букву удаляют выкидкой.', 'An extra letter is removed with a deletion.']),
    mcq('proc.check.transpose-c', ['В тексте набрано «вовремя встречи» вместо «во время встречи». Какой знак нужен?', 'The text has *вовремя встречи* for *во время встречи*. Which mark is needed?'], ['Вставить пробел', 'Insert a space'], [
      [['Сводка', 'Close up'], ['Сводка убирает пробел, а здесь его не хватает.', 'Close-up removes a space, and here one is missing.']],
      [['Замена', 'Replacement'], ['Буквы верны, не хватает только пробела.', 'The letters are right; only a space is missing.']],
    ], ['Слова, набранные слитно, разделяют знаком «вставить пробел».', 'Words run together are separated with the space mark.']),
  ],
  [
    mcq('proc.check.para', ['Два абзаца набраны как один. Какой знак нужен?', 'Two paragraphs are set as one. Which mark is needed?'], ['Абзацный знак перед первым словом нового абзаца, повторённый на поле', 'The new-paragraph mark before the first word of the new paragraph, repeated in the margin'], [
      [['Знак «в подбор»', 'The run-on mark'], ['«В подбор» отменяет абзац, а здесь абзац нужно начать.', 'Run-on cancels a paragraph, and here one must be started.']],
      [['Вставка пустой строки между строками', 'Inserting a blank line between the lines'], ['Для абзаца есть свой знак; между строками ничего не пишут.', 'A paragraph has a mark of its own; nothing is written between lines.']],
    ], ['Пропущенный абзац отмечают абзацным знаком.', 'A missing paragraph break takes the new-paragraph mark.']),
    mcq('proc.check.para-b', ['Какой знак корректор не повторяет на поле?', 'Which mark does the proofreader not repeat in the margin?'], ['«В подбор»', 'Run-on'], [
      [['Замену', 'Replacement'], ['Знак замены повторяют на поле и пишут рядом верное.', 'The replacement mark is repeated in the margin with the right text next to it.']],
      [['Абзацный знак', 'The new-paragraph mark'], ['Абзацный знак повторяют на поле.', 'The new-paragraph mark is repeated in the margin.']],
    ], ['Линию «в подбор» видно на полосе, поэтому на поле её не повторяют.', 'The run-on line is visible on the page, so it is not repeated in the margin.']),
    mcq('proc.check.para-c', ['Предложение начато со строчной буквы: «вход свободный.» Как отметить ошибку?', 'A sentence starts with a lowercase letter: *вход свободный.* How is the error marked?'], ['Знаком замены, а на поле написать прописную «В» с двумя чертами под ней', 'With the replacement mark, writing a capital *В* in the margin with two lines under it'], [
      [['Знаком замены, а на поле написать «В» с двумя чертами над ней', 'With the replacement mark, writing *В* in the margin with two lines above it'], ['Черты над буквой означают замену прописной строчной.', 'Lines above the letter mean a capital changed into lower case.']],
      [['Абзацным знаком', 'With the new-paragraph mark'], ['Абзац здесь ни при чём: ошибка в регистре буквы.', 'The paragraph has nothing to do with it; the error is in the case of the letter.']],
    ], ['Строчную букву меняют на прописную знаком замены и двумя чертами под буквой на поле.', 'A lowercase letter is changed into a capital with the replacement mark and two lines under the letter in the margin.']),
  ],
  [
    mcq('proc.check.stet', ['Корректор ошибочно исправил верное слово. Как отменить правку?', 'A proofreader corrected a word that was right. How is the correction cancelled?'], ['Пунктир под словом и зачёркнутый знак на поле: «оставить как было»', 'A dotted line under the word and the mark in the margin crossed out: “leave as it was”'], [
      [['Зачеркнуть знак в строке', 'Cross out the mark in the line'], ['Верстальщик не поймёт, что именно отменено.', 'The typesetter would not see what exactly was cancelled.']],
      [['Стереть знак ластиком', 'Rub the mark out'], ['Следы правки останутся и запутают верстальщика; в PDF такого способа нет вовсе.', 'Traces of the correction remain and confuse the typesetter; in a PDF there is no such way at all.']],
    ], ['Для отмены правки есть свой знак: пунктир под местом и зачёркнутый знак на поле.', 'Cancelling a correction has its own mark: a dotted line under the place and the margin mark crossed out.']),
    mcq('proc.check.stet-b', ['Что означает пунктир под словом на оттиске?', 'What does a dotted line under a word on a proof mean?'], ['Сделанную правку нужно отменить и оставить слово как было', 'The correction made must be cancelled and the word left as it was'], [
      [['Слово нужно набрать курсивом', 'The word must be set in italics'], ['Для смены начертания есть другие знаки.', 'Changes of typeface have other marks.']],
      [['Слово нужно удалить', 'The word must be deleted'], ['Удаляют выкидкой, а пунктир, наоборот, сохраняет слово.', 'Deletion uses its own mark; the dotted line, on the contrary, keeps the word.']],
    ], ['Пунктир под местом — знак «оставить как было».', 'A dotted line under a place is the “leave as it was” mark.']),
    mcq('proc.check.stet-c', ['В PDF корректор поставил примечание с заменой, а потом понял, что текст был верен. Что разумнее всего сделать?', 'In a PDF the proofreader added a replacement annotation and then saw that the text was right. What is the most sensible thing to do?'], ['Удалить своё примечание, пока файл не отправлен верстальщику', 'Delete the annotation before the file goes to the typesetter'], [
      [['Добавить рядом записку «не исправлять»', 'Add a note next to it saying “do not correct”'], ['Пока файл у корректора, лишнее примечание проще удалить, чем объяснять две противоречащие пометки.', 'While the file is still with the proofreader, deleting the extra annotation is simpler than explaining two contradictory notes.']],
      [['Оставить примечание: верстальщик разберётся', 'Leave the annotation: the typesetter will work it out'], ['Верстальщик внесёт правку, и верный текст станет неверным.', 'The typesetter will make the change, and correct text will become wrong.']],
    ], ['На бумаге отменённую правку отмечают знаком «оставить как было», а в файле, который ещё не отправлен, примечание просто удаляют.', 'On paper a cancelled correction takes the “leave as it was” mark; in a file not yet sent, the annotation is simply deleted.']),
  ],
  [
    mcq('proc.check.second', ['Почему вторую корректуру читают целиком, а не только исправленные места?', 'Why is the second proof read in full and not only at the corrected places?'], ['Правки сдвигают строки и приносят новые опечатки в перенабранных строках', 'Corrections shift lines and bring new typos into the retyped lines'], [
      [['Так требует стандарт корректурных знаков', 'Because the standard of proofreading marks requires it'], ['Стандарт описывает знаки, а не число прочтений; причина в устройстве вёрстки.', 'The standard covers marks, not the number of readings; the reason is how layout works.']],
      [['Чтобы ещё раз поправить стиль', 'To polish the style once more'], ['Стилистическая правка в корректуре дорога и почти всегда лишняя.', 'Stylistic changes in a proof are costly and almost always out of place.']],
    ], ['Одна правка может перебрать весь абзац, поэтому вторую корректуру читают целиком.', 'One correction can reset a whole paragraph, so the second proof is read in full.']),
    mcq('proc.check.second-b', ['Что корректор делает при сверке, если правка прошлого оттиска не внесена?', 'In the revise, what does the proofreader do if a correction from the previous proof was not made?'], ['Повторяет знак на новом оттиске', 'Repeats the mark on the new proof'], [
      [['Звонит верстальщику и надеется, что тот запомнит', 'Calls the typesetter and hopes they will remember'], ['Устная просьба забывается, а знак на оттиске остаётся.', 'A spoken request is forgotten; a mark on the proof stays.']],
      [['Исправляет сам в файле вёрстки', 'Corrects it themselves in the layout file'], ['Вёрстку правит верстальщик, корректор только размечает.', 'The typesetter edits the layout; the proofreader only marks it.']],
    ], ['Невнесённую правку повторяют знаком на новом оттиске.', 'A correction not made is repeated with a mark on the new proof.']),
    mcq('proc.check.second-c', ['Где при сверке чаще всего появляются новые ошибки?', 'Where do new errors most often appear in the revise?'], ['В исправленной строке и в строках вокруг неё', 'In the corrected line and the lines around it'], [
      [['В заголовках, которые не правили', 'In headings nobody corrected'], ['Строки без правок верстальщик не трогает, и ошибки там появляются реже.', 'The typesetter does not touch uncorrected lines, so errors appear there less often.']],
      [['Только в самом исправленном слове', 'Only in the corrected word itself'], ['Верстальщик перенабирает строку целиком, и ошибка может оказаться в соседнем слове.', 'The typesetter retypes the whole line, and the error may be in a neighbouring word.']],
    ], ['Новые ошибки появляются там, где верстальщик правил текст, поэтому исправленные строки читают целиком.', 'New errors appear where the typesetter edited the text, so corrected lines are read in full.']),
  ],
  [
    mcq('proc.check.track', ['Как корректору править рукопись, присланную в Word?', 'How should a proofreader edit a manuscript sent in Word?'], ['В режиме исправлений, не принимая правки самому', 'With track changes, without accepting the changes themselves'], [
      [['Исправить текст напрямую и прислать чистый файл', 'Correct the text directly and send a clean file'], ['Автор не увидит, что изменилось, и не сможет отклонить неверную правку.', 'The author would not see what changed and could not reject a wrong correction.']],
      [['В режиме исправлений, а в конце нажать «Принять все»', 'With track changes, pressing Accept All at the end'], ['Принять правки — решение автора или редактора, а не корректора.', 'Accepting changes is the author’s or the editor’s decision, not the proofreader’s.']],
    ], ['Правка в файле должна быть видна и обратима, а принимает её автор или редактор.', 'A correction in a file must be visible and reversible, and the author or the editor accepts it.']),
    mcq('proc.check.track-b', ['Какой режим Google Docs делает правки корректора видимыми для автора?', 'Which Google Docs mode makes the proofreader’s changes visible to the author?'], ['Режим предложений', 'Suggesting mode'], [
      [['Режим редактирования', 'Editing mode'], ['В режиме редактирования правки сразу становятся частью текста.', 'In editing mode changes become part of the text at once.']],
      [['Режим просмотра', 'Viewing mode'], ['В режиме просмотра править нельзя.', 'Viewing mode allows no changes.']],
    ], ['В Google Docs правят в режиме предложений, чтобы автор принял или отклонил каждую правку.', 'In Google Docs one edits in suggesting mode so that the author accepts or rejects each change.']),
    mcq('proc.check.track-c', ['Корректор сомневается в дате в файле Word. Как это оформить?', 'A proofreader doubts a date in a Word file. How is this shown?'], ['Комментарием с вопросом полным предложением', 'In a comment, with the question as a full sentence'], [
      [['Исправлением в режиме исправлений', 'As a tracked change'], ['Исправление выглядит как исправленная опечатка, и автор может принять его, не заметив, что это догадка.', 'A change looks like a fixed typo, and the author may accept it without noticing that it is a guess.']],
      [['Выделением даты жёлтым цветом', 'By highlighting the date in yellow'], ['Цвет ничего не объясняет: автор не поймёт, в чём вопрос.', 'A colour explains nothing; the author will not know what the question is.']],
    ], ['Вопрос автору оформляют комментарием: на него отвечают, а не принимают.', 'A query goes in a comment: it is answered, not accepted.']),
  ],
  [
    mcq('proc.check.pdf', ['Как корректор отмечает лишнее слово в PDF?', 'How does a proofreader mark an extra word in a PDF?'], ['Примечанием «зачеркнуть» без текста замены', 'With a strike-through annotation without replacement text'], [
      [['Записывает в отдельный файл список лишних слов', 'Writes a list of extra words in a separate file'], ['Верстальщик идёт по примечаниям в самом PDF; отдельный список легко потерять.', 'The typesetter works down the annotations in the PDF itself; a separate list is easily lost.']],
      [['Удаляет слово в PDF', 'Deletes the word in the PDF'], ['PDF корректор не правит, а размечает: текст исправляют в файле вёрстки.', 'A proofreader marks a PDF up rather than editing it; the text is corrected in the layout file.']],
    ], ['Зачёркивание без текста в PDF соответствует выкидке.', 'A strike-through without text in a PDF corresponds to a deletion.']),
    mcq('proc.check.pdf-b', ['Какая записка к примечанию в PDF понятна верстальщику?', 'Which note on a PDF annotation is clear to the typesetter?'], ['«Вставить запятую после слова „восстановление“»', '“Insert a comma after the word *восстановление*”'], [
      [['«Тут что-то не так»', '“Something is wrong here”'], ['Верстальщик не знает, что именно исправить.', 'The typesetter does not know what to correct.']],
      [['«Проверить пунктуацию в абзаце»', '“Check the punctuation in this paragraph”'], ['Проверять пунктуацию — работа корректора, а не верстальщика.', 'Checking punctuation is the proofreader’s job, not the typesetter’s.']],
    ], ['Записка говорит, что и где сделать, так, что её нельзя понять двояко.', 'A note says what to do and where so that it cannot be read two ways.']),
    mcq('proc.check.pdf-c', ['Почему в PDF на один дефект ставят одно примечание?', 'Why does each defect in a PDF get one annotation?'], ['Верстальщик идёт по списку примечаний, и каждое должно означать одну правку', 'The typesetter works down the list of annotations, and each must mean one correction'], [
      [['Программа не позволяет больше одного примечания на строку', 'The program allows no more than one annotation per line'], ['Программы такого ограничения не ставят: дело в ясности правки.', 'Programs set no such limit; it is a matter of a clear correction.']],
      [['Так файл меньше весит', 'Because the file is smaller'], ['Размер файла здесь ни при чём.', 'File size has nothing to do with it.']],
    ], ['Список примечаний в PDF работает как поле оттиска: одна пометка — одна правка.', 'The annotation list in a PDF works like the margin of a proof: one note, one correction.']),
  ],
  [
    mcq('proc.check.speed', ['Времени не хватает на два полных прохода. Что сокращают?', 'There is not enough time for two full passes. What is cut?'], ['Второй проход до самых опасных мест', 'The second pass, down to the most dangerous places'], [
      [['Сплошное чтение', 'The straight read'], ['Без сплошного чтения пропадут ошибки в основном тексте.', 'Without the straight read the errors in the running text are lost.']],
      [['Проверку последних абзацев', 'The check of the last paragraphs'], ['В конце текста ошибок не меньше, чем в начале.', 'The end of a text has no fewer errors than the beginning.']],
    ], ['Сплошное чтение не сокращают никогда.', 'The straight read is never cut.']),
    mcq('proc.check.speed-b', ['Во время чтения на время корректор сомневается в написании слова. Как поступить?', 'While reading against the clock, the proofreader doubts the spelling of a word. What should they do?'], ['Отметить слово и проверить его в конце', 'Mark the word and check it at the end'], [
      [['Сразу искать ответ в справочнике', 'Look it up at once'], ['Остановки съедают время, которого не хватит на конец текста.', 'Stops eat the time the end of the text will need.']],
      [['Не трогать слово', 'Leave the word alone'], ['Сомнение нужно разрешить, иначе ошибка останется.', 'The doubt must be settled, or the error stays.']],
    ], ['Сомнения откладывают на конец прохода, чтобы держать темп.', 'Doubts wait until the end of the pass, so that the pace is kept.']),
    mcq('proc.check.speed-c', ['Время вышло, а последний раздел прочитан только одним проходом. Что делает корректор?', 'Time is up, and the last section has been read in one pass only. What does the proofreader do?'], ['Сдаёт работу и говорит редактору, какой раздел прочитан не полностью', 'Hands in the work and tells the editor which section was not fully read'], [
      [['Сдаёт работу молча, раз время вышло', 'Hands in the work without a word, since time is up'], ['Редактор не узнает, где риск, и не попросит дочитать это место.', 'The editor will not know where the risk is and will not ask for that part to be read.']],
      [['Не сдаёт работу, пока не дочитает', 'Does not hand in the work until finished'], ['Номер уйдёт по графику, и без работы корректора риск будет больше.', 'The issue goes on schedule, and without the proofreader’s work the risk is greater.']],
    ], ['Корректор сдаёт работу в срок и называет непрочитанные места, чтобы редактор знал о риске.', 'The proofreader hands in on time and names the unread parts so that the editor knows the risk.']),
  ],
];

export const PROCESS_CHECK = moduleCheck(
  'proofreader.m7.check',
  bi('Проверка модуля «Процесс корректуры»', 'Check: the proofreading process'),
  bi(
    'Десять вопросов по всему модулю: приёмы вычитки, корректурные знаки, корректуры и сверка, правка в файлах и работа на время. Последнее задание — страница, на которой нужно отметить ошибки корректурными знаками: правка засчитывается целиком, когда верны и исправление, и знак. Если вы уже работаете корректором, начните с этой проверки: при 80 процентах набранных баллов уроки модуля засчитываются.',
    'Ten questions covering the whole module: reading techniques, proofreading marks, rounds of proofs and the revise, editing files and working against the clock. The last task is a page on which you mark the errors with proofreading marks: a correction counts in full when both the correction and the mark are right. If you already work as a proofreader, start with this check: if you score at least 80 per cent, the module’s lessons count as done.',
  ),
  CHECK_SLOTS,
  [proofTask('marks-page', bi('Отметьте ошибки набора на странице журнала корректурными знаками и напишите на поле, что нужно поставить.', 'Mark the typesetting errors on the magazine page with proofreading marks and write in the margin what must stand there.'), { text: 'own-proc-check-1', count: 7, mix: { proc: 3, orth: 1, 'punct-remove': 1 } }, 'proof.marks', 4)],
);

export const PROCESS_LESSONS = [READING, MARKS, ROUNDS, DIGITAL, SPEED, PRACTICE];
