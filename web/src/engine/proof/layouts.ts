// Pages for the layout trainer (proof.layout): a news story set in a narrow
// column across several pages, with the line breaks fixed by hand. Some lines
// carry a layout defect that a proofreader marks on a page proof; some carry a
// correct break that looks suspicious (a trap). Every defect and every trap
// explains itself after the check.

import { bi, type Bi } from '../../core/i18n';

export type DefectKind = 'widow' | 'hyphen' | 'split' | 'dash' | 'short-word' | 'river' | 'runhead' | 'folio' | 'footnote';

export const DEFECT_KINDS: { id: DefectKind; title: Bi }[] = [
  { id: 'widow', title: bi('Висячая строка', 'Widow or orphan') },
  { id: 'hyphen', title: bi('Неправильный перенос', 'Bad hyphenation') },
  { id: 'split', title: bi('Разорвано то, что должно стоять на одной строке', 'Words split that must stay together') },
  { id: 'dash', title: bi('Тире в начале строки', 'A dash at the start of a line') },
  { id: 'short-word', title: bi('Однобуквенное слово в конце строки', 'A one-letter word at the end of a line') },
  { id: 'river', title: bi('Коридор', 'A river') },
  { id: 'runhead', title: bi('Ошибка в колонтитуле', 'A wrong running head') },
  { id: 'folio', title: bi('Ошибка в колонцифре', 'A wrong page number (folio)') },
  { id: 'footnote', title: bi('Ошибка в сноске', 'A misplaced or wrong footnote') },
];

/** The proofreading marks for layout defects (GOST 7.62–2008), for the marks mode of the trainer. */
export type LayoutMark = 'mk-hyphen' | 'mk-next' | 'mk-prev' | 'mk-page' | 'mk-river' | 'mk-replace';

export const LAYOUT_MARKS: { id: LayoutMark; title: Bi; how: Bi }[] = [
  { id: 'mk-hyphen', title: bi('Исправить перенос', 'Correct the word break'), how: bi('букву или слог на месте переноса обводят, а стрелкой показывают, на какую строку их перенести', 'the letter or syllable at the break is circled, and an arrow shows which line it goes to') },
  { id: 'mk-next', title: bi('Перенести на следующую строку', 'Take over to the next line'), how: bi('слово в конце строки охватывают знаком, который показывает, что его нужно перенести вниз, и повторяют знак на поле', 'a mark takes in the word at the end of the line and shows that it moves down; the mark is repeated in the margin') },
  { id: 'mk-prev', title: bi('Перенести на предыдущую строку', 'Take back to the previous line'), how: bi('знак охватывает начало строки и показывает, что этот знак или слово нужно поднять в конец предыдущей строки', 'the mark takes in the start of the line and shows that the mark or word goes up to the end of the previous line') },
  { id: 'mk-page', title: bi('Перенести строку на другую полосу', 'Move the line to another page'), how: bi('строку охватывают знаком переноса и на поле пишут, на какую полосу её перенести; верстальщик решает задачу вгонкой или выгонкой', 'the line is taken in by the move mark, and the margin says which page it goes to; the typesetter solves it by tightening or loosening the lines') },
  { id: 'mk-river', title: bi('Устранить коридор', 'Remove the river'), how: bi('знак ставят в коридоре, линией вдоль светлой полосы, и повторяют на поле перечёркнутым косой чертой', 'the mark is drawn along the white streak and repeated in the margin, crossed with a slash') },
  { id: 'mk-replace', title: bi('Замена', 'Substitute'), how: bi('неверный колонтитул или номер перечёркивают знаком замены, а на поле пишут верный', 'a wrong running head or number is struck through with the replacement mark, and the right one is written in the margin') },
];

/** The marks that fix each kind of defect; a split may go either way, so both line marks fit it. */
export const MARK_FOR: Record<DefectKind, LayoutMark[]> = {
  hyphen: ['mk-hyphen'],
  split: ['mk-next', 'mk-prev'],
  'short-word': ['mk-next'],
  dash: ['mk-prev'],
  widow: ['mk-page'],
  river: ['mk-river'],
  runhead: ['mk-replace'],
  folio: ['mk-replace'],
  footnote: ['mk-page'],
};

/** The defects a page of the first kind can have: a story in a newspaper column, without running heads, folios and notes. */
export const STORY_KINDS: DefectKind[] = ['widow', 'hyphen', 'split', 'dash', 'short-word'];

export interface LayoutLine {
  t: string;
  /** A line outside the text: the running head above it, a footnote under it or the page number (folio). */
  role?: 'head' | 'note' | 'folio';
  /** The first line of a paragraph: set with an indent. */
  indent?: true;
  /** The last line of a paragraph: not stretched to the full width. */
  end?: true;
  /** The defect of this line and why it is one. */
  defect?: DefectKind;
  /** For a defect: other lines (indices across all pages, from 0) that also count as marking it, such as the line on the other side of a split. */
  also?: number[];
  /** For a defect, why it is one; for a trap, why the line is right. */
  why?: Bi;
}

export interface LayoutPage {
  id: string;
  title: Bi;
  /** The defect kinds the learner chooses from; by default those of a newspaper story. */
  kinds?: DefectKind[];
  /** Lines of every page of the proof, page by page. */
  pages: LayoutLine[][];
}

const W = {
  hyphenOk: bi('Перенос верный: слово разделено между слогами, и на каждой строке осталось больше одной буквы.', 'A correct break: the word is split between syllables, and each line keeps more than one letter.'),
};

export const LAYOUTS: LayoutPage[] = [
  {
    id: 'bridge',
    title: bi('Заметка «Новый мост через Ольховку», полосы 1–3', 'The story “A new bridge over the Olkhovka”, pages 1–3'),
    pages: [
      [
        { t: 'В субботу в Верхнереченске открыли', indent: true },
        { t: 'новый пешеходный мост через реку' },
        { t: 'Ольховку. Его длина составляет 240', defect: 'split', also: [3], why: bi('Число 240 осталось в конце строки, а единица измерения «м» ушла на следующую. Число и его единицу соединяют неразрывным пробелом, чтобы они не разрывались.', 'The figure 240 ends the line while its unit «м» starts the next one. A figure and its unit are joined by a non-breaking space so that they never part.') },
        { t: 'м, а ширина — шесть метров. Строи-' },
        { t: 'тели закончили работу на месяц рань-', why: W.hyphenOk },
        { t: 'ше срока.', end: true },
        { t: 'Мост соединил старый город с новым', indent: true },
        { t: 'микрорайоном, где за пять лет по-' },
        { t: 'строили школу, поликлинику и биб-', why: bi('Перенос «биб-лиотеку» допустим: правила разрешают делить сочетание согласных между строками по-разному, и «би-блиотеку» тоже верно.', 'The break «биб-лиотеку» is allowed: the rules let a cluster of consonants be split in more than one way, and «би-блиотеку» is right too.') },
        { t: 'лиотеку. Раньше жители ходили в', defect: 'short-word', why: bi('Предлог «в» остался в конце строки и оторвался от слова «центр», к которому относится. В хорошей вёрстке однобуквенные предлоги и союзы переносят на следующую строку вместе со словом, к которому они относятся, а для этого после них ставят неразрывный пробел.', 'The preposition «в» ends the line, cut off from «центр», the word it belongs to. Good layout moves one-letter prepositions and conjunctions to the next line together with their word by putting a non-breaking space after them.') },
        { t: 'центр через старый мост, и путь' },
      ],
      [
        { t: 'был почти три километра.', end: true, defect: 'widow', why: bi('Последняя строка абзаца открывает новую полосу. Такую строку называют висячей: читатель переворачивает страницу ради неполной строки, и верх полосы выглядит рваным. Верстальщик убирает её вгонкой или выгонкой, то есть немного сжимает или растягивает пробелы в абзаце, чтобы на полосе оказалось не меньше двух его строк.', 'The last line of a paragraph opens a new page. Such a line is a widow (висячая строка): the reader turns the page for half a line, and the top of the page looks ragged. The typesetter tightens or loosens the lines so that at least two lines of the paragraph share the page.') },
        { t: 'На открытии выступил главный ин-', indent: true, why: W.hyphenOk },
        { t: 'женер проекта А. С.', defect: 'split', also: [14], why: bi('Инициалы «А. С.» остались на одной строке, а фамилия «Белов» ушла на следующую. Инициалы не отрывают друг от друга и от фамилии: между ними ставят неразрывные пробелы.', 'The initials «А. С.» stay on one line and the surname «Белов» moves to the next. Initials are never parted from each other or from the surname: non-breaking spaces go between them.') },
        { t: 'Белов. Он рассказал, что о-', defect: 'hyphen', also: [15], why: bi('На строке осталась одна буква «о» от слова «опоры». По правилам переноса одну букву нельзя ни оставлять на строке, ни переносить на следующую, поэтому слово «опоры» переносят только как «опо-ры».', 'A single letter «о» of the word «опоры» is left on the line. The hyphenation rules forbid leaving one letter on a line or carrying one letter over to the next, so «опоры» may only break as «опо-ры».') },
        { t: 'поры моста рассчитаны на сто лет.' },
        { t: 'Сложнее всего был последний этап' },
        { t: '— монтаж пролёта над фарватером.', end: true, defect: 'dash', why: bi('Тире внутри предложения открывает строку. Тире оставляют в конце предыдущей строки, для этого перед ним ставят неразрывный пробел. Строка может начинаться с тире только тогда, когда тире открывает реплику диалога.', 'A dash inside a sentence opens the line. The dash stays at the end of the previous line, so a non-breaking space goes before it. A line may start with a dash only when the dash opens a turn in dialogue.') },
        { t: 'Вечером мост подсветили, и вдоль', indent: true, defect: 'widow', why: bi('Первая строка абзаца стоит последней на полосе, а продолжение ушло на следующую. Это тоже висячая строка: абзац начинается внизу полосы одной строкой. Верстальщик переносит эту строку на следующую полосу или освобождает место, чтобы на этой полосе уместилась ещё одна строка абзаца.', 'The first line of a paragraph is the last line of the page, and the rest runs over to the next page. This is also a hanging line (an orphan): the paragraph starts at the foot of the page with a single line. The typesetter moves this line to the next page or makes room for a second line of the paragraph on this one.') },
      ],
      [
        { t: 'набережной прошёл концерт ор-', why: W.hyphenOk },
        { t: 'кестра.', end: true },
      ],
    ],
  },
  {
    id: 'library',
    title: bi('Заметка «Итоги конкурса юных журналистов», полосы 1–3', 'The story “Results of the young journalists’ contest”, pages 1–3'),
    pages: [
      [
        { t: 'В Верхнереченске подвели итоги кон-', indent: true, why: W.hyphenOk },
        { t: 'курса юных журналистов. В нём уча-', why: bi('Перенос «уча-ствовали» верен: слово разделено по слогам, а сочетание согласных «ств» правила разрешают оставлять целиком на следующей строке.', 'The break «уча-ствовали» is right: the word is split between syllables, and the rules allow the cluster «ств» to go to the next line whole.') },
        { t: 'ствовали школьники из двенадцати' },
        { t: 'школ. Самый длинный текст занял 12', defect: 'split', also: [4], why: bi('Число 12 осталось в конце строки, а сокращение «стр.» ушло на следующую. Число и сокращённое слово при нём соединяют неразрывным пробелом.', 'The figure 12 ends the line while its abbreviation «стр.» starts the next one. A figure and the abbreviated word after it are joined by a non-breaking space.') },
        { t: 'стр., а самый короткий — полстра-' },
        { t: 'ницы. Победителем стала ученица' },
        { t: 'седьмого класса, которая написала' },
        { t: 'о старой мельнице на берегу Ольхов-' },
        { t: 'ки и о людях, которые до сих пор' },
        { t: 'мелют там муку к празднику.', end: true },
      ],
      [
        { t: 'Награды вручат в субботу, а бол-', indent: true, defect: 'hyphen', also: [11], why: bi('Мягкий знак «ь» оторван от буквы «л», за которой он стоит. Буквы «ь», «ъ» и «й» нельзя отделять переносом от предыдущей буквы, поэтому слово переносят как «боль-шой».', 'The soft sign «ь» is parted from «л», the letter it follows. The letters «ь», «ъ» and «й» must not be separated from the letter before them, so the word breaks as «боль-шой».') },
        { t: 'ьшой зал библиотеки уже готов.', end: true },
        { t: 'Председатель жюри сказал, что в', indent: true, defect: 'short-word', why: bi('Предлог «в» остался в конце строки и оторвался от слов «следующем году». После однобуквенного предлога ставят неразрывный пробел, и он уходит на следующую строку вместе со своим словом.', 'The preposition «в» ends the line, cut off from «следующем году». A one-letter preposition takes a non-breaking space after it and moves to the next line with its word.') },
        { t: 'следующем году конкурс станет об-', why: bi('Перенос «об-ластным» верен: приставку можно отделять от корня, если на строке остаётся больше одной буквы.', 'The break «об-ластным» is right: a prefix may be split from the root when more than one letter stays on the line.') },
        { t: 'ластным, а лучшие тексты войдут' },
        { t: '— как и в этот раз — в сборник.', end: true, defect: 'dash', why: bi('Тире внутри предложения открывает строку. Перед таким тире ставят неразрывный пробел, и оно остаётся в конце предыдущей строки.', 'A dash inside a sentence opens the line. Such a dash takes a non-breaking space before it and stays at the end of the previous line.') },
        { t: 'Сборник выйдет весной тиражом 2', indent: true, defect: 'split', also: [17], why: bi('Число 2 оторвалось от сокращения «тыс.» на следующей строке. Число и сокращение соединяют неразрывным пробелом.', 'The figure 2 is cut off from «тыс.» on the next line. A figure and its abbreviation are joined by a non-breaking space.') },
        { t: 'тыс. экз. и попадёт во все школьные' },
      ],
      [
        { t: 'библиотеки города.', end: true, defect: 'widow', why: bi('Последняя строка абзаца открывает новую полосу. Это висячая строка: верстальщик убирает её вгонкой или выгонкой (немного сжимает или растягивает пробелы), чтобы на полосе оказалось не меньше двух строк абзаца.', 'The last line of a paragraph opens a new page. This is a widow: the typesetter removes it by tightening or loosening the paragraph so that at least two of its lines share the page.') },
      ],
    ],
  },
  {
    id: 'book',
    title: bi('Книга «Река и город», глава 2 «Мосты», полосы 36–38', 'The book «Река и город» (“The River and the Town”), chapter 2 «Мосты» (“Bridges”), pages 36–38'),
    kinds: ['widow', 'hyphen', 'split', 'dash', 'short-word', 'river', 'runhead', 'folio', 'footnote'],
    pages: [
      [
        { t: 'Глава 2. Мосты', role: 'head', why: bi('Колонтитул верен: над полосой стоит заголовок главы, текст которой набран на этой полосе.', 'The running head is right: it names the chapter whose text is on this page.') },
        { t: 'Первый мост через Ольховку по-', indent: true, why: bi('Перенос «по-строили» верен: приставку можно отделить от корня, и на строке остаётся больше одной буквы.', 'The break «по-строили» is right: a prefix may be split from the root, and more than one letter stays on the line.') },
        { t: 'строили в 1886 году на деньги куп-' },
        { t: 'ца Сафонова¹. Мост был деревян-' },
        { t: 'ным, и каждую весну его ломал ле-', why: W.hyphenOk },
        { t: 'доход, так что чинить переправу' },
        { t: 'приходилось почти каждый год.', end: true },
        { t: 'Ледоход 1908 года унёс мост цели-', indent: true },
        { t: 'ком. Восстанавливать его городской' },
        { t: 'совет отказался: ежегодный', defect: 'river', also: [10, 11], why: bi('В этой и двух следующих строках всего по три длинных слова, и выключка по формату растянула пробелы между ними. Широкие пробелы встали друг под другом и сложились в светлую полосу сверху вниз — коридор. Корректор отмечает коридор на поле, а верстальщик перебирает абзац: меняет переносы или немного сжимает соседние строки, чтобы пробелы разошлись.', 'This line and the next two hold three long words each, and justification has stretched the spaces between them. The wide spaces stand one under another and form a white streak down the page: a river. The proofreader marks the river in the margin, and the typesetter resets the paragraph, changing the breaks or tightening the neighbouring lines so that the spaces no longer line up.') },
        { t: 'ремонт деревянной переправы' },
        { t: 'обходился дороже перевоза' },
        { t: 'на лодках.', end: true },
        { t: '¹ Иван Петрович Сафонов (1841–1912), купец и меценат.', role: 'note', why: bi('Сноска верна: она стоит на той же полосе, что и знак сноски «¹» после фамилии, и начинается с того же знака.', 'The footnote is right: it is on the same page as its reference mark «¹» after the surname, and it opens with the same mark.') },
        { t: '36', role: 'folio', why: bi('Колонцифра верна: чётный номер стоит на левой полосе разворота, а следующая полоса получит номер 37.', 'The folio is right: an even number is on the left-hand page of the spread, and the next page gets 37.') },
      ],
      [
        { t: 'Глава 1. Пристань', role: 'head', defect: 'runhead', why: bi('Колонтитул называет первую главу, хотя на полосе продолжается вторая глава «Мосты». Переменный колонтитул повторяет заголовок той главы, текст которой стоит на полосе, поэтому здесь должно быть «Глава 2. Мосты». Такую ошибку оставляет верстальщик, который скопировал полосу из предыдущей главы.', 'The running head names chapter 1, but the page continues chapter 2, “Bridges”. A running head repeats the title of the chapter whose text is on the page, so it must read «Глава 2. Мосты». The error comes from a typesetter who copied the page from the previous chapter.') },
        { t: 'Стальной мост поставили только', indent: true },
        { t: 'в 1931 году. Его фермы привезли' },
        { t: 'по реке на баржах² и за одно лето', why: bi('Знак сноски «²» стоит на этой полосе, а саму сноску ищите ниже на полосах.', 'The reference mark «²» is on this page; look further down the pages for its footnote.') },
        { t: 'собрали на берегу. Мост выдержал' },
        { t: 'и ледоходы, и войну, а в восьми-' },
        { t: 'десятые годы его закрыли для ма-' },
        { t: 'шин и оставили пешеходам.', end: true },
        { t: '37', role: 'folio', why: bi('Колонцифра верна: нечётный номер стоит на правой полосе и идёт сразу после 36.', 'The folio is right: an odd number on the right-hand page, straight after 36.') },
      ],
      [
        { t: 'Глава 2. Мосты', role: 'head', why: bi('Колонтитул верен: на полосе продолжается вторая глава.', 'The running head is right: the page continues chapter 2.') },
        { t: 'Этот мост простоял почти девяно-', indent: true },
        { t: 'сто лет. Когда его решили снести,' },
        { t: 'горожане собрали подписи и доби-' },
        { t: 'лись, чтобы одну из стальных ферм' },
        { t: '— ту, что собрали первой, — оста-', defect: 'dash', why: bi('Тире внутри предложения открывает строку. Перед таким тире ставят неразрывный пробел, и оно остаётся в конце предыдущей строки.', 'A dash inside a sentence opens the line. Such a dash takes a non-breaking space before it and stays at the end of the previous line.') },
        { t: 'вили на берегу как памятник.', end: true },
        { t: '² Фермы изготовил мостовой завод в Нижнереченске.', role: 'note', defect: 'footnote', also: [18], why: bi('Знак сноски «²» стоит на предыдущей полосе, после слова «баржах», а сама сноска уехала на эту. Сноску ставят на ту же полосу, что и её знак; на следующую полосу разрешено переносить только окончание длинной сноски, которая не поместилась целиком.', 'The reference mark «²» is on the previous page, after «баржах», but the footnote has moved to this one. A footnote goes on the same page as its mark; only the end of a long footnote that does not fit may run over to the next page.') },
        { t: '39', role: 'folio', defect: 'folio', why: bi('После полосы 37 идёт полоса 38, а здесь стоит 39. Колонцифры идут подряд, и корректор сверяет их на каждой полосе: пропущенный номер сбивает оглавление и ссылки на страницы.', 'Page 37 is followed by page 38, but this one says 39. Folios run without gaps, and the proofreader checks them on every page: a skipped number breaks the table of contents and every page reference.') },
      ],
    ],
  },
];

/** A page for the marks mode (module 7): a magazine story with the defects that layout marks fix. */
LAYOUTS.push({
  id: 'tram',
  title: bi('Заметка «Трамвай возвращается», полосы 12–14', 'The story “The tram comes back”, pages 12–14'),
  kinds: ['widow', 'hyphen', 'split', 'dash', 'short-word', 'river', 'folio'],
  pages: [
    [
      { t: 'Летом по Заречной улице снова', indent: true },
      { t: 'пойдёт трамвай. Линию закрыли' },
      { t: 'двадцать лет назад, и всё это вре-', why: W.hyphenOk },
      { t: 'мя рельсы лежали под асфальтом.', end: true },
      { t: 'Ремонт обошёлся городу в 310', indent: true, defect: 'split', also: [5], why: bi('Число 310 осталось в конце строки, а сокращение «млн руб.» ушло на следующую. Число и сокращение соединяют неразрывным пробелом. Корректор отмечает, что число нужно перенести на следующую строку (или сокращение поднять на эту), и верстальщик ставит неразрывный пробел.', 'The figure 310 ends the line while «млн руб.» (“million roubles”) starts the next one. A figure and its abbreviation are joined by a non-breaking space. The proofreader marks the figure to be taken over to the next line (or the abbreviation to be taken back), and the typesetter puts a non-breaking space between them.') },
      { t: 'млн руб., а новые вагоны купили' },
      { t: 'на заводе в соседней области. Ва-', why: W.hyphenOk },
      { t: 'гоны низкопольные, и в них легко' },
      { t: 'въехать с коляской или велосипедом.', end: true },
      { t: 'Первый рейс назначен на 1 июня, и', indent: true, defect: 'short-word', why: bi('Союз «и» остался в конце строки. Однобуквенный союз переносят на следующую строку вместе со словом, которое за ним идёт, поэтому корректор ставит знак «перенести на следующую строку».', 'The conjunction «и» (“and”) ends the line. A one-letter conjunction goes to the next line with the word after it, so the proofreader marks it to be taken over to the next line.') },
      { t: 'в этот день проезд будет бес-', why: bi('Перенос «бес-платным» верен: приставку можно отделить от корня.', 'The break «бес-платным» is right: a prefix may be split from the root.') },
      { t: '12', role: 'folio', why: bi('Колонцифра верна: заметка начинается на полосе 12.', 'The folio is right: the story starts on page 12.') },
    ],
    [
      { t: 'платным.', end: true, defect: 'widow', why: bi('Последняя строка абзаца открывает новую полосу, и это висячая строка. Корректор отмечает, что строку нужно перенести на предыдущую полосу, а верстальщик делает это вгонкой, немного сжимая пробелы в абзаце.', 'The last line of a paragraph opens a new page: a widow. The proofreader marks the line to be moved to the previous page, and the typesetter does it by tightening the paragraph a little.') },
      { t: 'Строительство заняло два года: стро-', indent: true, defect: 'hyphen', also: [14], why: bi('Буква «й» оторвана от гласной, за которой она стоит. Букву «й» нельзя отделять переносом от предыдущей буквы, поэтому слово переносят как «строй-ку». Корректор обводит «й» и стрелкой показывает, что она переходит на верхнюю строку.', 'The letter «й» is parted from the vowel it follows. «й» must not be separated from the letter before it, so the word breaks as «строй-ку». The proofreader circles «й» and shows with an arrow that it goes up to the line above.') },
      { t: 'йку вели по ночам, чтобы днём по' },
      { t: 'улице ходили машины. Жители' },
      { t: 'терпеливо переносили', defect: 'river', also: [17], why: bi('В этой и следующей строке всего по два длинных слова, и выключка по формату растянула пробелы так, что они встали друг под другом и сложились в светлую полосу — коридор. Корректор ставит знак «устранить коридор», а верстальщик перебирает абзац.', 'This line and the next hold two long words each, and justification has stretched the spaces until they stand one under another and form a white streak: a river. The proofreader marks the river, and the typesetter resets the paragraph.') },
      { t: 'круглосуточный строительный' },
      { t: 'шум, а мэрия обещала, что после' },
      { t: 'открытия линии на Заречной улице' },
      { t: 'посадят новые деревья.', end: true },
      { t: '13', role: 'folio', why: bi('Колонцифра верна: полоса 13 идёт сразу после 12.', 'The folio is right: page 13 comes straight after 12.') },
    ],
    [
      { t: 'Первую неделю трамваи будут хо-', indent: true, why: W.hyphenOk },
      { t: 'дить по сокращённому расписанию' },
      { t: '— с семи утра до девяти вечера.', end: true, defect: 'dash', why: bi('Тире внутри предложения открывает строку. Корректор отмечает, что тире нужно поднять в конец предыдущей строки, а верстальщик ставит перед ним неразрывный пробел.', 'A dash inside a sentence opens the line. The proofreader marks the dash to be taken back to the end of the previous line, and the typesetter puts a non-breaking space before it.') },
      { t: 'Потом вагоны будут выходить на', indent: true },
      { t: 'линию с пяти утра до полуночи.', end: true },
      { t: '15', role: 'folio', defect: 'folio', why: bi('После полосы 13 идёт полоса 14, а здесь стоит 15. Неверный номер перечёркивают знаком замены и на поле пишут верный.', 'Page 13 is followed by page 14, but this one says 15. The wrong number is struck through with the replacement mark, and the right one is written in the margin.') },
    ],
  ],
});

export function layoutById(id: string): LayoutPage | undefined {
  return LAYOUTS.find((l) => l.id === id);
}
