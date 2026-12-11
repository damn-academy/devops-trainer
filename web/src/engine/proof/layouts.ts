// Pages for the layout trainer (proof.layout): a news story set in a narrow
// column across several pages, with the line breaks fixed by hand. Some lines
// carry a layout defect that a proofreader marks on a page proof; some carry a
// correct break that looks suspicious (a trap). Every defect and every trap
// explains itself after the check.

import { bi, type Bi } from '../../core/i18n';

export type DefectKind = 'widow' | 'hyphen' | 'split' | 'dash' | 'short-word';

export const DEFECT_KINDS: { id: DefectKind; title: Bi }[] = [
  { id: 'widow', title: bi('Висячая строка', 'Widow or orphan line') },
  { id: 'hyphen', title: bi('Неправильный перенос', 'Wrong hyphenation') },
  { id: 'split', title: bi('Разорвано то, что должно стоять на одной строке', 'Split across lines what must stay together') },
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
        { t: 'лиотеку. Раньше жители ходили в', defect: 'short-word', why: bi('Предлог «в» остался в конце строки и оторвался от слова «центр», к которому относится. В хорошей вёрстке однобуквенные предлоги и союзы переносят на следующую строку вместе со словом, для этого после них ставят неразрывный пробел.', 'The preposition «в» ends the line, cut off from «центр», the word it belongs to. Good layout moves one-letter prepositions and conjunctions to the next line together with their word by putting a non-breaking space after them.') },
        { t: 'центр через автомобильный мост, а путь' },
      ],
      [
        { t: 'был почти три километра.', end: true, defect: 'widow', why: bi('Последняя строка абзаца открывает новую полосу. Такую строку называют висячей: читатель переворачивает страницу ради неполной строки, и верх полосы выглядит рваным. Верстальщик вгоняет или выгоняет строки, чтобы на полосе оказалось не меньше двух строк абзаца.', 'The last line of a paragraph opens a new page. Such a line is called hanging (a widow): the reader turns the page for half a line, and the top of the page looks ragged. The typesetter tightens or loosens the lines so that at least two lines of the paragraph share the page.') },
        { t: 'На открытии выступил главный ин-', indent: true, why: W.hyphenOk },
        { t: 'женер проекта А. С.', defect: 'split', also: [14], why: bi('Инициалы «А. С.» остались на одной строке, а фамилия «Белов» ушла на следующую. Инициалы не отрывают друг от друга и от фамилии: между ними ставят неразрывные пробелы.', 'The initials «А. С.» stay on one line and the surname «Белов» moves to the next. Initials are never parted from each other or from the surname: non-breaking spaces go between them.') },
        { t: 'Белов. Он рассказал, что о-', defect: 'hyphen', also: [15], why: bi('На строке осталась одна буква «о» от слова «опоры». По правилам переноса одну букву нельзя ни оставлять на строке, ни переносить на следующую, поэтому слово «опоры» переносят только как «опо-ры».', 'A single letter «о» of the word «опоры» is left on the line. The hyphenation rules forbid leaving one letter on a line or carrying one letter to the next, so «опоры» may only break as «опо-ры».') },
        { t: 'поры моста рассчитаны на сто лет.' },
        { t: 'Самым трудным он назвал последний этап' },
        { t: '— монтаж пролёта над фарватером.', end: true, defect: 'dash', why: bi('Тире внутри предложения открывает строку. Тире оставляют в конце предыдущей строки, для этого перед ним ставят неразрывный пробел. С тире начинается строка только тогда, когда это реплика диалога.', 'A dash inside a sentence opens the line. The dash stays at the end of the previous line, so a non-breaking space goes before it. A line may start with a dash only when the dash opens a line of dialogue.') },
        { t: 'Вечером мост подсветили, и на набе-', indent: true, defect: 'widow', why: bi('Первая строка абзаца стоит последней на полосе, а продолжение ушло на следующую. Это тоже висячая строка: абзац начинается внизу полосы одной строкой. Её переносят на следующую полосу или вгоняют на эту ещё одну строку абзаца.', 'The first line of a paragraph is the last line of the page, and the rest goes over. This is also a hanging line (an orphan): the paragraph starts at the foot of the page with a single line. It is moved to the next page, or a second line of the paragraph is fitted onto this one.') },
      ],
      [
        { t: 'режной прошёл концерт городского ор-', why: W.hyphenOk },
        { t: 'кестра.', end: true },
      ],
    ],
  },
];

export function layoutById(id: string): LayoutPage | undefined {
  return LAYOUTS.find((l) => l.id === id);
}
