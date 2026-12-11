// Module 6 «Типографика и вёрстка»: quotation marks and apostrophes, dashes
// and the minus, non-breaking spaces, lists, defects of the page proof, and a
// practice lesson. The typography trainer works on the course's own texts,
// set by hand as the reference; the layout trainer on a page proof with fixed
// line breaks.

import { bi } from '../../core/i18n';
import type { Lesson } from '../../core/types';
import { topicLesson, trainer, SOURCES } from './common';

const typo = (text: string) => trainer('trainer', 'proof.typo', bi('набор символов', 'setting the characters'), { text });

const QUOTES = topicLesson({
  id: 'proofreader.typo-quotes',
  title: bi('Кавычки, апостроф и многоточие', 'Quotation marks, the apostrophe and the ellipsis'),
  summary: bi('«Ёлочки» и „лапки“, кавычки внутри кавычек, знаки рядом с кавычками, апостроф в иноязычных именах и многоточие одним знаком', 'Guillemets and low-high quotes, quotes within quotes, marks next to a closing quote, the apostrophe in foreign names and the ellipsis as one character'),
  minutes: 20,
  body: [
    `Орфография и пунктуация решают, какой знак нужен, а типографика — каким символом его набрать. На клавиатуре одна прямая кавычка, одна чёрточка и один пробел, а в книжном наборе у каждого из них несколько начертаний с разным назначением. Автор набирает текст как удобно, и корректор заменяет символы клавиатуры на типографские.

Основные кавычки русского набора — «ёлочки». Если внутри цитаты или названия встречаются ещё одни кавычки, внутренние набирают „лапками“: «Я перечитал „Войну и мир“ трижды». Когда внешние и внутренние кавычки закрываются рядом, в книжном наборе сохраняют обе, разного рисунка: «Проверить цитату из „Капитанской дочки“». Прямые кавычки " " — знак пишущей машинки, в набранном тексте их заменяют.

Точка, запятая и тире после цитаты ставятся за закрывающей кавычкой, а вопросительный и восклицательный знаки и многоточие — внутри, если относятся к цитате: «Кто написал „Ревизора“?» Точку внутри кавычек перед закрывающей не ставят, даже если цитата заканчивается предложением.

Апостроф в иноязычных именах и фамилиях набирают типографским знаком ’, похожим на запятую над строкой, а не прямой чёрточкой ' : «д’Артаньян», «О’Генри». Многоточие — один символ «…», а не три точки подряд: в наборе три отдельные точки могут разойтись или оказаться на разных строках.

В тренажёре каждое место, где у символа есть варианты, показано рамкой. Выберите для него верный символ из предложенных. Обычный пробел показан точкой, неразрывный — кружком.`,
    `Spelling and punctuation decide which mark a sentence needs; typography decides which character sets it. A keyboard has one straight quote, one short stroke and one space, while book typesetting has several shapes of each with different jobs. Authors type as is convenient, and the proofreader replaces the keyboard characters with the typographic ones.

The main quotation marks of Russian typesetting are guillemets, «…». Quotes inside a quotation or a title are set as low-high quotes, „…“: *«Я перечитал „Войну и мир“ трижды»*. When the inner and the outer quotes close together, book typesetting keeps both, of different shapes: *«Проверить цитату из „Капитанской дочки“»*. Straight quotes " " are a typewriter sign and are replaced in a typeset text. This differs from English practice, where the Chicago Manual of Style puts double quotes outside and single quotes inside.

A full stop, a comma or a dash after a quotation goes outside the closing guillemet, while a question mark, an exclamation mark or an ellipsis goes inside if it belongs to the quotation: *«Кто написал „Ревизора“?»* A full stop is never set inside before the closing guillemet, even when the quotation ends a sentence; American English, by contrast, puts full stops and commas inside the quotes.

The apostrophe in foreign names is the typographic ’, shaped like a raised comma, not the straight stroke ': *д’Артаньян*, *О’Генри*. The ellipsis is one character, …, not three full stops in a row: in typesetting three separate dots may drift apart or fall on different lines.

In the trainer every place where a character has variants is framed. Choose the right character from the options. An ordinary space shows as a dot, a non-breaking one as a circle.`,
  ],
  practice: [typo('own-typo-quotes-1')],
});

const DASHES = topicLesson({
  id: 'proofreader.typo-dashes',
  title: bi('Тире, дефис и минус', 'The dash, the hyphen and the minus'),
  summary: bi('Длинное тире с пробелами, короткое тире между цифрами, дефис внутри слов, минус в числах и тире в диалоге', 'The em dash with spaces, the en dash between figures, the hyphen inside words, the minus in numbers and the dash in dialogue'),
  minutes: 25,
  body: [
    `На клавиатуре одна короткая чёрточка, а в наборе их четыре, и корректор различает их по назначению.

Дефис — самая короткая чёрточка, он соединяет части слова и пишется без пробелов: «по-английски», «кто-то», «северо-западный». Через дефис пишется и приблизительное количество словами: «пять-шесть страниц», «три-четыре дня».

Длинное тире (—) — знак препинания между словами. Его отбивают пробелами с обеих сторон, причём пробел перед тире делают неразрывным, чтобы тире не начинало строку: «Корректор — последний читатель текста». В диалоге тире открывает реплику, и после него тоже ставят неразрывный пробел: «— Вы уже вычитали полосу? — спросил редактор».

Между цифрами, которые обозначают диапазон, ставят тире без пробелов: «страницы 45–48», «в 1990–2000 гг.», «13:00–14:00». В русском наборе для этого берут короткое тире (–), хотя многие издания ставят и длинное, поэтому тренажёр принимает оба. Если диапазон записан с «от» и «до», тире не нужно: «с 8:00 до 20:00».

Минус (−) — математический знак, он шире дефиса и стоит на высоте середины цифр. Его набирают слитно с числом: «−25 °C». Дефис вместо минуса выглядит в числе слишком коротким и может уйти на предыдущую строку вместе с пробелом.`,
    `A keyboard has one short stroke; typesetting has four, and a proofreader tells them apart by their job.

The hyphen is the shortest; it joins the parts of a word and takes no spaces: *по-английски*, *кто-то*, *северо-западный*. An approximate number in words is hyphenated too: *пять-шесть страниц*, *три-четыре дня*.

The em dash (—) is a punctuation mark between words. In Russian it is set with a space on each side, and the space before it is non-breaking so that the dash never opens a line: *Корректор — последний читатель текста*. English practice differs: the Chicago Manual of Style sets the em dash closed up, without spaces. In dialogue the dash opens a line, and a non-breaking space follows it: *— Вы уже вычитали полосу? — спросил редактор*.

Figures that mark a range take a dash without spaces: *страницы 45–48*, *в 1990–2000 гг.*, *13:00–14:00*. Russian typesetting uses the en dash (–) here, as English does, though many Russian editions use the em dash, so the trainer accepts both. If the range is written with *от* and *до*, or *с* and *до*, no dash is needed: *с 8:00 до 20:00*.

The minus (−) is a mathematical sign, wider than the hyphen and set at the height of the middle of the figures. It is set closed up to the number: *−25 °C*. A hyphen in its place looks too short and may stay at the end of the previous line.`,
  ],
  practice: [typo('own-typo-dashes-1')],
});

const NBSP = topicLesson({
  id: 'proofreader.typo-nbsp',
  title: bi('Неразрывный пробел', 'The non-breaking space'),
  summary: bi('Где строку нельзя разорвать: предлоги и союзы, число и единица, инициалы, сокращения, знаки § и №, группы разрядов', 'Where a line must not break: prepositions and conjunctions, a figure and its unit, initials, abbreviations, the § and № signs, digit groups'),
  minutes: 20,
  body: [
    `Неразрывный пробел выглядит как обычный, но программа вёрстки не разрывает на нём строку. Его ставят там, где разрыв мешает читать, и корректор проверяет такие места в рукописи до вёрстки, потому что после неё ошибка видна как разрыв строки и исправлять её дороже.

Неразрывный пробел ставят после однобуквенных предлогов и союзов («в библиотеке», «с гранками», «а заявку»): иначе короткое слово висит в конце строки, оторванное от своего. После двухбуквенных слов («по», «на», «от») многие издания тоже ставят неразрывный пробел, но правила этого не требуют, поэтому тренажёр принимает оба пробела.

Число соединяют неразрывным пробелом с единицей измерения и с сокращённым словом: «12 кг», «3 км», «12 500 экз.», «с 1926 г.». Числа из пяти и более цифр делят на группы по три разряда, и между группами тоже стоит неразрывный пробел: «245 000 рублей». Четырёхзначные числа на группы не делят: «1926», «2500».

Инициалы не отрывают друг от друга и от фамилии: «А. С. Белов», «И. Петров». Сокращения из нескольких слов не разрывают: «т. е.», «и т. д.». Знаки параграфа и номера отделяют от числа неразрывным пробелом: «§ 12», «№ 7». Наконец, неразрывный пробел ставят перед тире внутри предложения, о чём говорилось в прошлом уроке.`,
    `A non-breaking space looks like an ordinary one, but layout software never breaks a line at it. It goes where a break would hinder reading, and a proofreader checks such places in the manuscript before layout: afterwards the error shows as a bad line break and costs more to fix.

A non-breaking space follows one-letter prepositions and conjunctions (*в библиотеке*, *с гранками*, *а заявку*); otherwise the short word dangles at the end of a line, cut off from its own. Many editions also put one after two-letter words (*по*, *на*, *от*), but the rules do not require it, so the trainer accepts either space there.

A figure is joined by a non-breaking space to its unit and to an abbreviated word: *12 кг*, *3 км*, *12 500 экз.*, *с 1926 г.* Numbers of five or more digits are split into groups of three, with a non-breaking space between the groups: *245 000 рублей*. Russian uses a space here, where English uses a comma. Four-digit numbers are not split: *1926*, *2500*.

Initials are never parted from each other or from the surname: *А. С. Белов*, *И. Петров*. Abbreviations of several words are not parted either: *т. е.*, *и т. д.* The section and number signs are joined to their figure: *§ 12*, *№ 7*. Last, a non-breaking space goes before a dash inside a sentence, as the previous lesson explained.`,
  ],
  practice: [typo('own-typo-nbsp-1')],
});

const LISTS = topicLesson({
  id: 'proofreader.typo-lists',
  title: bi('Перечни', 'Lists'),
  summary: bi('Перечни после двоеточия и перечни из предложений: строчная или прописная буква, точка с запятой или точка, номера со скобкой и с точкой', 'Lists after a colon and lists of sentences: lowercase or capital letters, semicolons or full stops, numbers with a bracket or a full stop'),
  minutes: 20,
  body: [
    `Перечень в тексте оформляют по одному из двух образцов, и корректор следит, чтобы внутри перечня и во всём издании образец был один.

Если перечень продолжает фразу, которая кончается двоеточием, его пункты начинают со строчной буквы и заканчивают точкой с запятой, а последний пункт — точкой. Номера таких пунктов пишут цифрой со скобкой или буквой со скобкой: «1)», «а)». Вместо номеров можно поставить тире или маркеры.

Если пункты — самостоятельные предложения, а фраза перед перечнем закончена и кончается точкой, пункты начинают с прописной буквы и заканчивают точкой. Номера таких пунктов пишут цифрой с точкой: «1.», «2.».

Чаще всего корректор встречает смесь двух образцов: прописные буквы после двоеточия, точки внутри перечня из коротких пунктов, номера с точкой у пунктов со строчной буквы. В тренажёре генератор нарочно вносит такие ошибки, а заодно убирает или добавляет знаки в конце пунктов.`,
    `A list in a text follows one of two patterns, and the proofreader makes sure that each list, and the whole edition, sticks to one.

If the list continues a phrase that ends in a colon, its items start with a lowercase letter and end with a semicolon, and the last one with a full stop. Such items are numbered with a figure or a letter and a bracket, *1)*, *а)*, or marked with dashes or bullets.

If the items are sentences of their own and the phrase before the list is complete and ends in a full stop, the items start with a capital letter and end with a full stop. They are numbered with a figure and a full stop: *1.*, *2.*

What a proofreader meets most often is a mix of the two: capitals after a colon, full stops inside a list of short items, numbers with a full stop before lowercase items. In the trainer the generator plants such errors and also removes or adds marks at the end of the items.`,
  ],
  practice: [trainer('trainer', 'proof.page', bi('вычитка страницы', 'proofreading a page'), { text: 'own-lists-1', rules: ['orth.list', 'punct.list'], count: 5, mix: { orth: 1, 'punct-remove': 1 } })],
});

const LAYOUT = topicLesson({
  id: 'proofreader.typo-layout',
  title: bi('Вычитка вёрстки', 'Proofreading a layout'),
  summary: bi('Висячие строки, неправильные переносы, разорванные сочетания, тире и короткие слова на краю строки, коридоры', 'Hanging lines, wrong hyphenation, split units, dashes and short words at the edge of a line, rivers of space'),
  minutes: 25,
  body: [
    `Когда текст свёрстан, у корректора появляется вторая работа: он читает не только слова, но и строки и полосы. Ошибки вёрстки не нарушают правил языка, но мешают читать, и исправляет их верстальщик по пометкам корректора.

Висячей называют строку, которая оторвана от своего абзаца переходом на другую полосу. Висят последняя строка абзаца, которая открывает новую полосу, и первая строка абзаца, которая стоит последней на полосе. Верстальщик убирает их, вгоняя строки абзаца или выгоняя их, то есть немного сжимая или растягивая пробелы.

Перенос делит слово по слогам. Нельзя оставлять на строке или переносить на следующую одну букву («о-поры»), отрывать «й», «ь» и «ъ» от предыдущей буквы и разбивать аббревиатуры. Сочетания согласных правила разрешают делить по-разному: «биб-лиотеку» и «би-блиотеку» одинаково верны. Не больше четырёх переносов подряд, и последнюю строку полосы стараются не заканчивать переносом.

Строку нельзя разрывать там, где в наборе должен стоять неразрывный пробел: между числом и единицей («240 м»), между инициалами и фамилией, после однобуквенного предлога. Тире внутри предложения не должно начинать строку, а однобуквенный предлог не должен её заканчивать.

Коридором, или рекой, называют светлую полосу из пробелов, которые в соседних строках выровненного текста оказались друг под другом. Коридоры видны, если посмотреть на полосу издалека или вполглаза; корректор отмечает их, и верстальщик перебирает строки.

В тренажёре перед вами свёрстанная заметка на трёх полосах. Выберите вид дефекта и отметьте строки, где он есть. Не все подозрительные места — ошибки: некоторые переносы верны, и после проверки тренажёр объяснит каждую строку.`,
    `Once a text is laid out, the proofreader has a second job: reading not only words but lines and pages. Layout defects break no rule of the language, but they hinder reading; the typesetter fixes them from the proofreader’s marks.

A hanging line is one cut off from its paragraph by a page break: the last line of a paragraph at the top of a new page (English calls it a widow) or the first line of a paragraph at the foot of a page (an orphan). The typesetter removes them by tightening or loosening the spacing of the paragraph so that it gains or loses a line.

Hyphenation splits a word by syllables. A single letter must not stay on a line or start the next one (*о-поры*), *й*, *ь* and *ъ* must not be parted from the letter before them, and acronyms are not split. Clusters of consonants may be split in more than one way: *биб-лиотеку* and *би-блиотеку* are equally right. No more than four hyphenated lines in a row, and the last line of a page should not end in a hyphen.

A line must not break where typesetting needs a non-breaking space: between a figure and its unit (*240 м*), between initials and a surname, after a one-letter preposition. A dash inside a sentence must not open a line, and a one-letter preposition must not end it.

A river is a pale streak of spaces that line up in neighbouring lines of justified text. Rivers show when you look at the page from a distance or with half-closed eyes; the proofreader marks them, and the typesetter resets the lines.

The trainer shows a story laid out over three pages. Choose a kind of defect and mark the lines that have it. Not every suspicious place is an error: some breaks are right, and after the check the trainer explains every line.`,
  ],
  practice: [trainer('trainer', 'proof.layout', bi('вычитка вёрстки', 'proofreading a layout'), { page: 'bridge' })],
});

const practice: Lesson = {
  id: 'proofreader.typo-practice',
  block: 'proofreader',
  title: bi('Практикум по типографике', 'Typography practice'),
  summary: bi('Новостная заметка, в которой нужно расставить кавычки, тире, минусы и неразрывные пробелы', 'A news story where you set the quotation marks, dashes, minus signs and non-breaking spaces'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 20,
  sources: SOURCES,
  sections: [trainer('typeset', 'proof.typo', bi('набор символов', 'setting the characters'), { text: 'own-typo-practice-1' }, 'exit')],
};

export const TYPO_LESSONS: Lesson[] = [QUOTES, DASHES, NBSP, LISTS, LAYOUT, practice];
