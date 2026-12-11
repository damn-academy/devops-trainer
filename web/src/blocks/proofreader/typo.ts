// Module 6 «Типографика и вёрстка»: quotation marks and apostrophes, dashes
// and the minus, non-breaking spaces, lists, defects of the page proof, and a
// practice lesson with all three kinds of work. The typography trainer works
// on the course's own texts, set by hand as the reference, and a topic lesson
// exercises only the characters of its own rules; the layout trainer works on
// page proofs with fixed line breaks.

import { bi } from '../../core/i18n';
import type { Lesson } from '../../core/types';
import { topicLesson, trainer, SOURCES } from './common';

const NB = ' ';

/** The typography trainer on the lesson's sentence set and on a text of a working genre; «Другой текст» switches between them. */
const typo = (texts: string[], rules?: string[]) => trainer('trainer', 'proof.typo', bi('набор символов', 'setting the characters'), rules ? { texts, rules } : { texts });

const QUOTES = topicLesson({
  id: 'proofreader.typo-quotes',
  title: bi('Кавычки, апостроф и многоточие', 'Quotation marks, the apostrophe and the ellipsis'),
  summary: bi('«Ёлочки» и „лапки“, кавычки внутри кавычек, знаки рядом с кавычками, апостроф в иноязычных именах и многоточие одним знаком', 'Guillemets and low-high quotes, quotes within quotes, marks next to a closing quote, the apostrophe in foreign names and the ellipsis as one character'),
  minutes: 20,
  body: [
    `Орфография и пунктуация решают, какой знак нужен, а типографика — каким символом его набрать. На клавиатуре одна прямая кавычка, одна короткая чёрточка и один пробел, а в книжном наборе у каждого из них несколько начертаний с разным назначением. Автор набирает текст так, как ему удобно, и корректор заменяет символы клавиатуры на типографские. Те же правила действуют на сайтах и в интерфейсах программ: кнопка с надписью «Сохранить» набирается такими же «ёлочками», как книжная цитата.

Основные кавычки русского набора — «ёлочки». Если внутри цитаты или названия встречаются ещё одни кавычки, внутренние набирают „лапками“: *Автор написал: «Я перечитал „Войну и${NB}мир“ трижды».* В части изданий внутренние кавычки набирают в виде “английских лапок”, и корректор следует тому виду, который выбран для всей книги; этот курс набирает их „немецкими“. Когда внешние и внутренние кавычки закрываются рядом, в книжном наборе сохраняют обе, разного рисунка: *«Проверить цитату из „Капитанской дочки“».* Если же кавычки одинаковые, вторую закрывающую не ставят. Прямые кавычки \`"\` — знак пишущей машинки, в набранном тексте их заменяют.

Точка, запятая и тире после цитаты ставятся за закрывающей кавычкой. Точку перед закрывающей кавычкой не ставят, даже если цитата сама кончается точкой: её ставят после кавычки. Вопросительный и восклицательный знаки и многоточие стоят внутри кавычек, если относятся к цитате: *Он спросил: «Кто написал „Ревизора“?»* После такой цитаты точку не ставят.

Апостроф в иноязычных именах и фамилиях набирают типографским знаком ’, похожим на запятую над строкой, а не прямой чёрточкой \`'\`: «д’Артаньян», «О’Генри». Многоточие — один символ «…», а не три точки подряд: в наборе три отдельные точки могут разойтись или оказаться на разных строках.

Символы, которые разбирают следующие уроки, в тренажёре этого урока уже набраны верно.`,
    `Spelling and punctuation decide which mark a sentence needs; typography decides which character represents it on the page. A keyboard has one straight quote, one hyphen-minus and one space, while book typesetting has several characters for each, with different jobs. Authors type whatever is convenient, and the proofreader replaces the keyboard characters with typographic ones. The same rules hold on websites and in software interfaces: a button labelled «Сохранить» takes the same guillemets as a quotation in a book.

The main quotation marks of Russian typesetting are guillemets, «…», called *ёлочки* (“little fir trees”). Quotes inside a quotation or a title are set as low-high quotes, „…“, called *лапки* (“little paws”): *Автор написал: «Я перечитал „Войну и мир“ трижды».* Some editions set the inner quotes as English “…”, and the proofreader follows whichever form the book has chosen; this course uses „…“. When the inner and the outer quotes close together, book typesetting keeps both, of different shapes: *«Проверить цитату из „Капитанской дочки“».* If both quotes have the same shape, the second closing one is dropped. Straight quotes, \`"\`, are a typewriter sign and are replaced in a typeset text. This differs from English practice, where the Chicago Manual of Style puts double quotes outside and single quotes inside.

A full stop, a comma or a dash after a quotation goes outside the closing guillemet. A full stop never goes inside the closing guillemet, even when the quotation is a complete sentence with a full stop of its own: the full stop follows the guillemet. American usage, which Chicago follows, puts full stops and commas inside the quotation marks regardless of sense. A question mark, an exclamation mark or an ellipsis goes inside if it belongs to the quotation: *Он спросил: «Кто написал „Ревизора“?»* No full stop follows such a quotation.

The apostrophe in foreign names is the typographic ’, shaped like a raised comma, not the straight stroke \`'\`: *д’Артаньян*, *О’Генри*. The ellipsis is one character, …, not three full stops in a row: in typesetting three separate dots may drift apart or fall on different lines. Chicago, by contrast, sets an ellipsis as three spaced full stops.

In this lesson’s trainer the characters that later lessons cover are already set.`,
  ],
  practice: [typo(['own-typo-quotes-1', 'own-typo-quotes-2'], ['typo.quotes', 'typo.quotes-inner', 'typo.apostrophe', 'typo.ellipsis'])],
});

const DASHES = topicLesson({
  id: 'proofreader.typo-dashes',
  title: bi('Тире, дефис и минус', 'The dash, the hyphen and the minus'),
  summary: bi('Длинное тире с пробелами, короткое тире между цифрами, дефис внутри слов, минус в числах и тире в диалоге', 'The em dash with spaces, the en dash between figures, the hyphen inside words, the minus in numbers and the dash in dialogue'),
  minutes: 25,
  body: [
    `Автор набирает дефис везде, где нужна чёрточка, и корректор решает, где в тексте стоит тире, где дефис, где короткое тире и где минус. От этого выбора зависит, как читается фраза и как разорвётся строка.

Дефис — самая короткая чёрточка, он соединяет части слова и пишется без пробелов: «по-английски», «кто-то», «северо-западный». Через дефис пишется и приблизительное количество словами: «пять-шесть страниц», «три-четыре дня».

Длинное тире (—) — знак препинания между словами. Его отбивают пробелами с обеих сторон, причём пробел перед тире делают неразрывным, чтобы тире не начинало строку: «Корректор${NB}— последний читатель текста». В диалоге тире открывает реплику, и после него тоже ставят неразрывный пробел: «—${NB}Вы уже вычитали полосу?${NB}— спросил редактор».

Между цифрами, которые обозначают диапазон, ставят тире без пробелов: «страницы 45–48», «в${NB}1990–2000${NB}гг.», «13:00–14:00». В русском наборе для этого берут короткое тире (–), хотя многие издания ставят и длинное, поэтому тренажёр принимает оба. Если диапазон записан словами «от… до» или «с… до», тире не нужно: «от${NB}45 до 48${NB}страниц», «с${NB}8:00 до 20:00».

Минус (−) — математический знак, он шире дефиса и стоит на высоте середины цифр. Его набирают слитно с числом: «−25${NB}°C». Дефис вместо минуса короче и стоит ниже, поэтому в числе выглядит как случайная чёрточка.

В документации и интерфейсах то же правило действует для текста, но не для кода. В командах, ключах командной строки, именах файлов, адресах и фрагментах программ чёрточки не меняют: в «--force», «report-2026.pdf» и «x - 1» стоят дефисы, и тире там сломало бы команду. Такие места в рукописи обычно выделены моноширинным шрифтом, и корректор их не трогает. Для текста интерфейса правило прежнее: «версии 1.2–1.4», «шаг 1 из 3», «Загрузка${NB}— 40${NB}%».

Символы, которые разбирают другие уроки, в тренажёре этого урока уже набраны верно.`,
    `Authors type a hyphen wherever a stroke is needed, and the proofreader decides where the text needs an em dash, a hyphen, an en dash or a minus. The choice decides how a sentence reads and where a line can break.

The hyphen is the shortest; it joins the parts of a word and takes no spaces: *по-английски*, *кто-то*, *северо-западный*. An approximate number in words is hyphenated too: *пять-шесть страниц*, *три-четыре дня*.

The em dash (—) is a punctuation mark between words. In Russian it is set with a space on each side, and the space before it is non-breaking so that the dash never opens a line: *Корректор${NB}— последний читатель текста*. English practice differs: the Chicago Manual of Style sets the em dash closed up, without spaces. In dialogue the dash opens each speaker’s turn, and a non-breaking space follows it: *—${NB}Вы уже вычитали полосу?${NB}— спросил редактор*.

Figures that mark a range take a dash without spaces: *страницы 45–48*, *в${NB}1990–2000${NB}гг.*, *13:00–14:00*. Russian typesetting uses the en dash (–) here, as English does, though many Russian editions use the em dash, so the trainer accepts both. If the range is written with *от… до* or *с… до*, no dash is needed: *от${NB}45 до 48${NB}страниц*, *с${NB}8:00 до 20:00*.

The minus (−) is a mathematical sign, wider than the hyphen and sitting at the mid-height of the figures. It is set closed up to the number: *−25${NB}°C*. A hyphen in its place is shorter and sits lower, so in a number it looks like a stray mark.

In documentation and interfaces the same rule holds for prose but not for code. In commands, command-line options, file names, addresses and program fragments the strokes stay as they are: *--force*, *report-2026.pdf* and *x - 1* contain hyphens, and a dash would break the command. Such places are usually set in a monospaced font in the manuscript, and the proofreader leaves them alone. Interface text follows the usual rule: *версии 1.2–1.4*, *шаг 1 из 3*, *Загрузка${NB}— 40${NB}%*.

In this lesson’s trainer the characters that other lessons cover are already set.`,
  ],
  practice: [typo(['own-typo-dashes-1', 'own-typo-dashes-2'], ['typo.dash', 'typo.en-dash', 'typo.minus', 'typo.hyphen'])],
});

const NBSP = topicLesson({
  id: 'proofreader.typo-nbsp',
  title: bi('Неразрывный пробел', 'The non-breaking space'),
  summary: bi('Где строку нельзя разорвать: короткие слова, число и единица, инициалы, сокращения, знаки § и №, группы разрядов, запись чисел', 'Where a line must not break: short words, a number and its unit, initials, abbreviations, the § and № signs, digit groups, writing numbers'),
  minutes: 25,
  body: [
    `Неразрывный пробел выглядит как обычный, но программа вёрстки не разрывает на нём строку. Его ставят там, где разрыв мешает читать, и корректор проверяет такие места в рукописи до вёрстки, потому что после неё ошибка видна как неудачный перенос строки и исправлять её дороже. В веб-вёрстке тот же пробел набирают как \`&nbsp;\` или символ U+00A0, и в тексте интерфейса он не даёт подписи «Далее${NB}→» разорваться.

Неразрывный пробел ставят после однобуквенных слов: предлогов, союзов и местоимения «я» («в${NB}библиотеке», «с${NB}гранками», «а${NB}заявку», «Я${NB}перечитал»). Иначе короткое слово остаётся в конце строки, оторванное от слова, к которому относится. После двухбуквенных слов («по», «на», «от») многие издания тоже ставят неразрывный пробел, но правила этого не требуют, поэтому тренажёр принимает и обычный, и неразрывный пробел.

Число соединяют неразрывным пробелом с единицей измерения, с сокращённым словом и со словом, которое оно считает («245${NB}000${NB}рублей», «5${NB}страниц», «шаг${NB}1 из 3»): «12${NB}кг», «3${NB}км», «12${NB}500${NB}экз.», «с${NB}1926${NB}г.». Числа из пяти и более цифр делят на группы по три разряда, и между группами тоже стоит неразрывный пробел: «245${NB}000${NB}рублей». Четырёхзначные числа на группы не делят: «1926», «2500». Дробную часть отделяют запятой, а не точкой: «2,5${NB}кг». Единицы измерения сокращают без точки, а диапазон с единицей записывают так: «5–7${NB}кг».

Инициалы не отрывают друг от друга и от фамилии: «А.${NB}С.${NB}Белов», «И.${NB}Петров». Сокращения из нескольких слов тоже не разрывают: «т.${NB}е.», «и${NB}т.${NB}д.». Знаки параграфа и номера отделяют от числа неразрывным пробелом: «§${NB}12», «№${NB}7». Кроме того, неразрывный пробел ставят перед тире внутри предложения, о чём говорилось в прошлом уроке.

В тренажёре этого урока кавычки и тире уже набраны, а выбирать нужно пробелы.`,
    `A non-breaking space looks like an ordinary one, but layout software never breaks a line at it. It goes where a break would hinder reading, and a proofreader checks such places in the manuscript before layout: afterwards the error shows as a bad line break and costs more to fix. In web pages the same space is written \`&nbsp;\` or U+00A0, and in interface text it keeps a label such as «Далее${NB}→» from breaking.

A non-breaking space follows one-letter words: prepositions, conjunctions and the pronoun *я* (*в${NB}библиотеке*, *с${NB}гранками*, *а${NB}заявку*, *Я${NB}перечитал*). Otherwise the short word dangles at the end of a line, cut off from the word it belongs to. Many editions also put one after two-letter words (*по*, *на*, *от*), but the rules do not require it, so the trainer accepts either space there.

A number is joined by a non-breaking space to its unit, to an abbreviated word and to the word it counts (*245${NB}000${NB}рублей*, *5${NB}страниц*, *шаг${NB}1 из 3*): *12${NB}кг*, *3${NB}км*, *12${NB}500${NB}экз.*, *с${NB}1926${NB}г.* Numbers of five or more digits are split into groups of three, with a non-breaking space between the groups: *245${NB}000${NB}рублей*. Russian uses a space here, where English uses a comma. Four-digit numbers are not split: *1926*, *2500*. The decimal separator is a comma, not a point: *2,5${NB}кг*. Units are abbreviated without a full stop, and a range with a unit is written *5–7${NB}кг*.

Initials are never parted from each other or from the surname: *А.${NB}С.${NB}Белов*, *И.${NB}Петров*. Abbreviations of several words are not parted either: *т.${NB}е.*, *и${NB}т.${NB}д.* The section and number signs are joined to the number by a non-breaking space: *§${NB}12*, *№${NB}7*. Finally, a non-breaking space goes before a dash inside a sentence, as the previous lesson explained.

In this lesson’s trainer the quotes and dashes are already set, and you choose the spaces.`,
  ],
  practice: [typo(['own-typo-nbsp-1', 'own-typo-nbsp-2'], ['typo.nbsp', 'typo.space'])],
});

const LISTS = topicLesson({
  id: 'proofreader.typo-lists',
  title: bi('Перечни', 'Lists'),
  summary: bi('Перечни после двоеточия и перечни из предложений: строчная или прописная буква, точка с запятой или точка, номера со скобкой и с точкой', 'Lists after a colon and lists of sentences: lowercase or capital letters, semicolons or full stops, numbers with a bracket or a full stop'),
  minutes: 20,
  body: [
    `Перечни есть в каждой инструкции, памятке и отчёте, и в одном тексте их часто оформляют по-разному. Перечень оформляют по одному из двух образцов, и корректор следит, чтобы внутри перечня и во всём издании образец был один.

Если перечень продолжает фразу, которая кончается двоеточием, его пункты начинают со строчной буквы и заканчивают точкой с запятой, а последний пункт — точкой. Номера таких пунктов пишут цифрой или буквой со скобкой: «1)», «а)». Вместо номеров можно поставить тире или маркеры.

Если пункты — самостоятельные предложения, а вводная фраза — законченное предложение с точкой на конце, пункты начинают с прописной буквы и заканчивают точкой. Номера таких пунктов пишут цифрой с точкой: «1.», «2.».

Чаще всего корректор встречает смесь двух образцов: прописные буквы после двоеточия, точки внутри перечня из коротких пунктов, номера с точкой у пунктов, которые начинаются со строчной буквы. В тренажёре генератор вносит такие ошибки: меняет строчную букву на прописную и обратно, точку с запятой на точку и номер со скобкой на номер с точкой.`,
    `Lists turn up in every manual, leaflet and report, and one text often formats them in different ways. A list follows one of two patterns, and the proofreader makes sure that each list, and the whole edition, sticks to one.

If the list continues a phrase that ends in a colon, its items start with a lowercase letter and end with a semicolon, and the last one with a full stop. Such items are numbered with a figure or a letter and a bracket, *1)*, *а)*, or marked with dashes or bullets.

If the items are sentences of their own and the lead-in is a complete sentence ending in a full stop, the items start with a capital letter and end with a full stop. They are numbered with a figure and a full stop: *1.*, *2.*

What a proofreader meets most often is a mix of the two: capitals after a colon, full stops inside a list of short items, numbers with a full stop before items that start with a lowercase letter. In the trainer the generator plants such errors: it swaps lowercase and capital letters, semicolons and full stops, and numbers with a bracket and with a full stop.`,
  ],
  practice: [trainer('trainer', 'proof.page', bi('вычитка страницы', 'proofreading a page'), { text: 'own-lists-1', rules: ['orth.list', 'punct.list', 'punct.list-number'], count: 6, mix: { orth: 1, 'punct-remove': 1 } })],
});

const LAYOUT = topicLesson({
  id: 'proofreader.typo-layout',
  title: bi('Вычитка вёрстки', 'Proofreading a layout'),
  summary: bi('Висячие строки, переносы, разорванные сочетания, тире и короткие слова на краю строки, коридоры, колонтитулы, колонцифры, сноски и корректурные знаки', 'Widows and orphans, hyphenation, words that must stay together but are split, dashes and short words at the edge of a line, rivers, running heads, folios, footnotes and proofreading marks'),
  minutes: 45,
  body: [
    `Когда текст свёрстан, у корректора появляется вторая работа: он читает не только слова, но и строки и полосы. Ошибки вёрстки не нарушают правил языка, но мешают читать, и исправляет их верстальщик по пометкам корректора.

Висячей называют строку, которая оторвана от своего абзаца переходом на другую полосу. Висят последняя строка абзаца, которая открывает новую полосу, и первая строка абзаца, которая стоит последней на полосе. Верстальщик убирает висячую строку вгонкой или выгонкой: немного сжимает или растягивает пробелы в абзаце, чтобы тот стал на строку короче или длиннее.

Перенос делит слово по слогам. Нельзя оставлять на строке или переносить на следующую одну букву («о-поры»), отделять «й», «ь» и «ъ» от предыдущей буквы («бол-ьшой») и разбивать аббревиатуры. Сочетания согласных правила разрешают делить по-разному: «биб-лиотеку» и «би-блиотеку» одинаково верны. Подряд допускается не больше четырёх строк, которые кончаются переносом. Переносить слово с нечётной полосы на следующую, чётную, нельзя: читателю пришлось бы переворачивать страницу посреди слова, а внутри разворота такой перенос допустим.

Строку нельзя разрывать там, где в наборе должен стоять неразрывный пробел: между числом и единицей («240${NB}м»), между инициалами и фамилией, после однобуквенного предлога. Тире внутри предложения не должно начинать строку, а однобуквенный предлог не должен её заканчивать.

В тренажёре перед вами свёрстанная заметка на трёх полосах. Не каждое подозрительное место окажется ошибкой: некоторые переносы верны, и после проверки тренажёр объяснит каждую строку.`,
    `Once a text is laid out, the proofreader has a second job: reading not only words but lines and pages. Layout defects break no rule of the language, but they hinder reading; the typesetter fixes them from the proofreader’s marks.

Russian calls a line cut off from its paragraph by a page break *висячая строка*, a hanging line. English names the two cases separately: a widow is the last line of a paragraph at the top of a new page, and an orphan is the first line of a paragraph at the foot of a page. The typesetter removes them by tightening or loosening the spacing of the paragraph so that it loses or gains a line; Russian typesetters call this *вгонка* and *выгонка*.

Hyphenation splits a word by syllables. A single letter must not stay on a line or start the next one (*о-поры*), *й*, *ь* and *ъ* must not be parted from the letter before them (*бол-ьшой*), and abbreviations are not split. Clusters of consonants may be split in more than one way: *биб-лиотеку* and *би-блиотеку* are equally right. No more than four hyphenated lines may follow one another. A word must not break from an odd-numbered page to the next, even-numbered one, because the reader would turn the page in the middle of a word; within a spread such a break is allowed.

A line must not break where typesetting needs a non-breaking space: between a number and its unit (*240${NB}м*), between initials and a surname, after a one-letter preposition. A dash inside a sentence must not open a line, and a one-letter preposition must not end it.

The trainer shows a story laid out over three pages. Not every suspicious place is an error: some hyphenations are correct, and after the check the trainer explains every line.`,
  ],
  practice: [trainer('trainer', 'proof.layout', bi('вычитка вёрстки', 'proofreading a layout'), { page: 'bridge' })],
  more: {
    body: [
      `Газетная заметка занимает колонку, а книжная полоса устроена сложнее. Над текстом стоит колонтитул, под текстом бывают сноски, а внизу или вверху полосы печатается её номер. Всё это верстальщик расставляет по шаблону, и поэтому ошибки здесь бывают не в словах, а в заполнении шаблона: на полосе оказывается чужой колонтитул, неверный номер или сноска не на своём месте.

Колонтитулом называют строку над текстом полосы (реже под ним), которая напоминает читателю, где он находится. Чаще всего в нём стоит заголовок главы или раздела, и такой колонтитул называют переменным: он меняется вместе с главой. В справочниках и словарях колонтитул показывает первое или последнее слово полосы. На начальной полосе главы колонтитул не ставят, потому что заголовок главы стоит на ней самой. Корректор сверяет колонтитул с текстом полосы: самая частая ошибка — заголовок прошлой главы, который остался на первых полосах новой, потому что верстальщик скопировал полосу целиком.

Колонцифрой называют номер страницы, напечатанный на полосе. Разворотом называют две страницы, которые видны в раскрытой книге одновременно. Нечётные номера стоят на правых страницах разворота, а чётные — на левых. На титуле, на начальных полосах глав и на полосах, которые целиком заняты иллюстрацией, колонцифру часто не печатают, но страница всё равно входит в счёт, и следующая получит свой номер так, будто предыдущий был напечатан. Корректор проверяет, что номера идут подряд без пропусков и повторов: оглавление, указатели и ссылки «см. с. 38» опираются на эти номера, и одна ошибка сбивает их все.

Сноска — это примечание внизу полосы. В тексте её отмечает знак сноски: цифра или звёздочка над строкой. Знак ставят сразу после слова или предложения, к которому относится примечание, перед точкой или запятой («на деньги купца Сафонова¹.»). Если же предложение кончается вопросительным или восклицательным знаком или многоточием, знак сноски ставят после них. Сама сноска начинается с того же знака и стоит на той же полосе, что и знак в тексте, под короткой линейкой. На следующую полосу разрешено перенести только окончание длинной сноски, которая не поместилась. Нумеровать сноски можно на каждой полосе заново или подряд в пределах главы или всей книги, и корректор проверяет, что в книге выбран один способ, а номер знака совпадает с номером сноски.

Коридором называют светлую полосу из пробелов, которые в соседних строках выровненного текста оказались друг под другом. Коридор появляется, когда в нескольких строках подряд мало слов и они длинные: при выключке по формату, то есть когда все строки выровнены по обоим краям колонки, пробелы между такими словами растягиваются. Его видно, если посмотреть на полосу издалека или прищурившись. Корректор отмечает коридор, а верстальщик перебирает абзац: меняет переносы или немного сжимает соседние строки, чтобы пробелы разошлись.

Все эти дефекты корректор отмечает корректурными знаками. Их начертания установлены в ГОСТ 7.62–2008, и с ними работают и на бумажном оттиске, и в PDF. Каждый знак ставят в строке на месте ошибки и повторяют на ближайшем поле, а рядом со знаком на поле пишут, как нужно исправить. Соседние ошибки в одной строке отмечают разными знаками, чтобы верстальщик не перепутал исправления. Знаками отмечают замену и вставку букв и слов, их удаление, перестановку, лишний или недостающий пробел, новый абзац и отмену абзаца. Ставить сами знаки вы будете в модуле о процессе корректуры, а здесь тренажёр просит только назвать дефект.

Во втором тренажёре перед вами три полосы книги «Река и город» с колонтитулами, колонцифрами и сносками. Проверьте каждую строку, включая колонтитул, номер страницы и сноски.`,
      `A newspaper story fills a column, but a book page has more parts. Above the text stands the running head, below the text there may be footnotes, and the page number is printed at the foot or the top of the page. The typesetter places all of these from a template, so the errors here are not in the words but in how the template is filled: a running head from another chapter, a wrong number or a footnote on the wrong page.

A running head (*колонтитул*) is the line above the text of a page, less often below it, that tells the reader where they are. Most often it carries the title of the chapter or section; such a head is called a variable running head, because it changes with the chapter. In reference books and dictionaries it shows the first or last word on the page. The opening page of a chapter has no running head, because the chapter title stands on that page itself. The proofreader checks the running head against the text of the page; the most common error is the title of the previous chapter left on the first pages of a new one, because the typesetter copied a whole page.

A folio (*колонцифра*) is the page number printed on the page. A spread is the two pages you see at once in an open book. Odd numbers are on the right-hand pages of a spread and even numbers on the left-hand ones. The title page, the opening pages of chapters and pages filled by an illustration often carry no printed folio (a blind folio), but they still count, and the next page is numbered as if the number had been printed. The proofreader checks that the numbers run on without gaps or repeats: the table of contents, the indexes and references such as “see p. 38” rely on them, and one error throws them all off.

A footnote (*сноска*) is a note at the foot of the page. In the text it is marked by a reference mark: a superscript figure or an asterisk. The mark goes right after the word or sentence the note belongs to, before a full stop or comma (*на деньги купца Сафонова¹.*), but after a question mark, an exclamation mark or an ellipsis. The note itself opens with the same mark and stands on the same page as the mark in the text, under a short rule. Only the end of a long footnote that does not fit may run over to the next page. Footnotes may be numbered afresh on every page or straight through a chapter or the whole book; the proofreader checks that the book keeps to one way and that every mark matches its note.

A river (*коридор*) is a white streak of spaces that line up in neighbouring lines of justified text. It appears when several lines in a row hold only a few long words: with justification, that is, when every line is aligned to both edges of the column, the spaces between such words are stretched. You see it when you look at the page from a distance or with half-closed eyes. The proofreader marks the river, and the typesetter resets the paragraph, changing the breaks or tightening the neighbouring lines so that the spaces no longer line up.

The proofreader marks all these defects with proofreading marks. Their shapes are set by the interstate standard GOST 7.62–2008, and they are used both on a paper proof and in a PDF. Every mark is placed in the line at the error and repeated in the nearest margin, and the correction is written next to the mark in the margin. Neighbouring errors in one line take different marks, so that the typesetter does not mix the corrections up. The marks cover replacing and inserting letters and words, deleting them, transposing, a missing or extra space, a new paragraph and running two paragraphs together. You will place the marks yourself in the module on the proofreading process; here the trainer only asks you to name the defect.

The second trainer shows three pages of the book «Река и город» (“The River and the Town”) with running heads, folios and footnotes. Check every line, including the running head, the page number and the footnotes.`,
    ],
    practice: [trainer('trainer-2', 'proof.layout', bi('вычитка книжных полос', 'proofreading book pages'), { page: 'book' })],
  },
});

const practice: Lesson = {
  id: 'proofreader.typo-practice',
  block: 'proofreader',
  title: bi('Практикум по типографике', 'Typography practice'),
  summary: bi('Новостная заметка, в которой нужно набрать все символы, перечень и новая страница вёрстки', 'A news story where you set every character, a list, and a new page proof'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 35,
  sources: SOURCES,
  sections: [
    trainer('typeset', 'proof.typo', bi('набор символов', 'setting the characters'), { text: 'own-typo-practice-1' }),
    trainer('lists', 'proof.page', bi('вычитка перечня', 'proofreading a list'), { text: 'own-lists-2', rules: ['orth.list', 'punct.list', 'punct.list-number'], count: 8, mix: { orth: 1, 'punct-remove': 1 } }),
    trainer('layout', 'proof.layout', bi('вычитка вёрстки', 'proofreading a layout'), { page: 'library' }, 'exit'),
  ],
};

export const TYPO_LESSONS: Lesson[] = [QUOTES, DASHES, NBSP, LISTS, LAYOUT, practice];
