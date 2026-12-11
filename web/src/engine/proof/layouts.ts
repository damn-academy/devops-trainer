// Pages for the layout trainer (proof.layout): a news story set in a narrow
// column across several pages, with the line breaks fixed by hand. Some lines
// carry a layout defect that a proofreader marks on a page proof; some carry a
// correct break that looks suspicious (a trap). Every defect and every trap
// explains itself after the check.

import { bi, type Bi } from '../../core/i18n';

export type DefectKind = 'widow' | 'hyphen' | 'split' | 'dash' | 'short-word';

export const DEFECT_KINDS: { id: DefectKind; title: Bi }[] = [
  { id: 'widow', title: bi('Висячая строка', 'Widow or orphan') },
  { id: 'hyphen', title: bi('Неправильный перенос', 'Bad hyphenation') },
  { id: 'split', title: bi('Разорвано то, что должно стоять на одной строке', 'Words split that must stay together') },
  { id: 'dash', title: bi('Тире в начале строки', 'A dash at the start of a line') },
  { id: 'short-word', title: bi('Однобуквенное слово в конце строки', 'A one-letter word at the end of a line') },
];

export interface LayoutLine {
  t: string;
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
        { t: 'центр через автомобильный мост, а путь' },
      ],
      [
        { t: 'был почти три километра.', end: true, defect: 'widow', why: bi('Последняя строка абзаца открывает новую полосу. Такую строку называют висячей: читатель переворачивает страницу ради неполной строки, и верх полосы выглядит рваным. Верстальщик убирает её вгонкой или выгонкой, то есть немного сжимает или растягивает пробелы в абзаце, чтобы на полосе оказалось не меньше двух его строк.', 'The last line of a paragraph opens a new page. Such a line is a widow (висячая строка): the reader turns the page for half a line, and the top of the page looks ragged. The typesetter tightens or loosens the lines so that at least two lines of the paragraph share the page.') },
        { t: 'На открытии выступил главный ин-', indent: true, why: W.hyphenOk },
        { t: 'женер проекта А. С.', defect: 'split', also: [14], why: bi('Инициалы «А. С.» остались на одной строке, а фамилия «Белов» ушла на следующую. Инициалы не отрывают друг от друга и от фамилии: между ними ставят неразрывные пробелы.', 'The initials «А. С.» stay on one line and the surname «Белов» moves to the next. Initials are never parted from each other or from the surname: non-breaking spaces go between them.') },
        { t: 'Белов. Он рассказал, что о-', defect: 'hyphen', also: [15], why: bi('На строке осталась одна буква «о» от слова «опоры». По правилам переноса одну букву нельзя ни оставлять на строке, ни переносить на следующую, поэтому слово «опоры» переносят только как «опо-ры».', 'A single letter «о» of the word «опоры» is left on the line. The hyphenation rules forbid leaving one letter on a line or carrying one letter over to the next, so «опоры» may only break as «опо-ры».') },
        { t: 'поры моста рассчитаны на сто лет.' },
        { t: 'Самым трудным он назвал последний этап' },
        { t: '— монтаж пролёта над фарватером.', end: true, defect: 'dash', why: bi('Тире внутри предложения открывает строку. Тире оставляют в конце предыдущей строки, для этого перед ним ставят неразрывный пробел. Строка может начинаться с тире только тогда, когда тире открывает реплику диалога.', 'A dash inside a sentence opens the line. The dash stays at the end of the previous line, so a non-breaking space goes before it. A line may start with a dash only when the dash opens a turn in dialogue.') },
        { t: 'Вечером мост подсветили, и на набе-', indent: true, defect: 'widow', why: bi('Первая строка абзаца стоит последней на полосе, а продолжение ушло на следующую. Это тоже висячая строка: абзац начинается внизу полосы одной строкой. Верстальщик переносит эту строку на следующую полосу или освобождает место, чтобы на этой полосе уместилась ещё одна строка абзаца. Кроме того, строка кончается переносом, а последнюю строку полосы стараются переносом не заканчивать: читатель переворачивает страницу посреди слова.', 'The first line of a paragraph is the last line of the page, and the rest runs over to the next page. This is also a hanging line (an orphan): the paragraph starts at the foot of the page with a single line. The typesetter moves this line to the next page or makes room for a second line of the paragraph on this one. The line also ends in a hyphen, and the last line of a page should not: the reader would turn the page in the middle of a word.') },
      ],
      [
        { t: 'режной прошёл концерт городского ор-', why: W.hyphenOk },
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
        { t: 'Председатель жюри сказала, что в', indent: true, defect: 'short-word', why: bi('Предлог «в» остался в конце строки и оторвался от слов «следующем году». После однобуквенного предлога ставят неразрывный пробел, и он уходит на следующую строку вместе со своим словом.', 'The preposition «в» ends the line, cut off from «следующем году». A one-letter preposition takes a non-breaking space after it and moves to the next line with its word.') },
        { t: 'следующем году конкурс станет об-', why: bi('Перенос «об-ластным» верен: приставку можно отделять от корня, если на строке остаётся больше одной буквы.', 'The break «об-ластным» is right: a prefix may be split from the root when more than one letter stays on the line.') },
        { t: 'ластным, а лучшие тексты войдут' },
        { t: '— как и в этот раз — в сборник.', end: true, defect: 'dash', why: bi('Тире внутри предложения открывает строку. Перед таким тире ставят неразрывный пробел, и оно остаётся в конце предыдущей строки.', 'A dash inside a sentence opens the line. Such a dash takes a non-breaking space before it and stays at the end of the previous line.') },
        { t: 'Сборник выйдет весной тиражом 2', indent: true, defect: 'split', also: [17], why: bi('Число 2 оторвалось от сокращения «тыс.» на следующей строке. Число и сокращение соединяют неразрывным пробелом.', 'The figure 2 is cut off from «тыс.» on the next line. A figure and its abbreviation are joined by a non-breaking space.') },
        { t: 'тыс. экз. и попадёт во все школьные' },
      ],
      [
        { t: 'библиотеки города.', end: true, defect: 'widow', why: bi('Последняя строка абзаца открывает новую полосу. Это висячая строка: верстальщик убирает её вгонкой или выгонкой, чтобы на полосе оказалось не меньше двух строк абзаца.', 'The last line of a paragraph opens a new page. This is a widow: the typesetter removes it by tightening or loosening the paragraph so that at least two of its lines share the page.') },
      ],
    ],
  },
];

export function layoutById(id: string): LayoutPage | undefined {
  return LAYOUTS.find((l) => l.id === id);
}
