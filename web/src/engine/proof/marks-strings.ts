// Interface strings of the proofreading-marks trainer (proof.marks).

import { bi, type Bi } from '../../core/i18n';
import type { Sign } from './marks';

const d = bi;

export const M = {
  howto: d(
    'Перед вами корректурный оттиск с ошибками набора. Нажмите на слово или на промежуток между словами, выберите корректурный знак и напишите на поле то, что нужно поставить вместо ошибки. Знак появится и в строке, и на поле справа от абзаца, как на бумажном оттиске. Если ошибка занимает несколько слов, расширьте выделение кнопками со стрелками. Проверка засчитывает ошибку целиком, когда верны и исправление, и знак.',
    'This is a proof with typesetting errors. Tap a word or the space between words, choose a proofreading mark and write in the margin what must stand there instead. The mark appears both in the line and in the margin to the right of the paragraph, as on a paper proof. If an error spans several words, widen the selection with the arrow buttons. The check gives full credit when both the correction and the mark are right.',
  ),
  legendTitle: d('Какие знаки есть в тренажёре', 'The marks in this trainer'),
  margin: d('Поле оттиска', 'The margin of the proof'),
  marginField: d('Что написать на поле', 'What to write in the margin'),
  choose: d('Выберите корректурный знак', 'Choose a proofreading mark'),
  put: d('Поставить знак', 'Place the mark'),
  otherMark: d('Выбрать другой знак', 'Choose another mark'),
  unmark: d('Снять знак', 'Remove the mark'),
  reset: d('Снять все знаки', 'Remove all marks'),
  same: d('На поле написано то же, что стоит в тексте: такой знак ничего не исправляет.', 'The margin says the same as the text, so the mark corrects nothing.'),
  spaceOnly: d('Знак «вставить пробел» добавляет только пробел: буквы должны остаться теми же.', 'The space mark adds only a space; the letters must stay the same.'),
  paraWhere: d('Абзацный знак ставят перед первым словом абзаца: выделите это слово.', 'The paragraph marks go before the first word of a paragraph: select that word.'),
  paraAlready: d('С этого слова абзац уже начинается. Если он лишний, выберите знак «в подбор».', 'A paragraph already starts at this word. If it should not, choose the run-on mark.'),
  runonWhere: d('Знак «в подбор» отменяет абзац, а с этого слова абзац не начинается.', 'The run-on mark cancels a paragraph, but no paragraph starts at this word.'),
  gapOnly: d('В промежутке между словами ставят знак вставки или абзацные знаки. Чтобы исправить слово, нажмите на само слово.', 'In the space between words you place the insertion mark or a paragraph mark. To correct a word, tap the word itself.'),
  insertWhere: d('Знак вставки ставят в промежутке, куда нужно вставить букву, слово или знак препинания: нажмите на промежуток между словами. Пропущенную букву внутри слова отмечают знаком замены соседней буквы.', 'The insertion mark goes in the space where something must be inserted: tap the space between words. A letter missing inside a word is marked by replacing the letter next to it.'),
  joinWhere: d('Знак сводки убирает пробел между частями слова: выделите обе части кнопками со стрелками.', 'The close-up mark removes the space between the parts of a word: select both parts with the arrow buttons.'),
  prompt: {
    replace: d('напишите верную букву, слово или знак', 'write the right letter, word or mark'),
    insert: d('напишите, что нужно вставить', 'write what must be inserted'),
    transpose: d('напишите буквы или слова в верном порядке', 'write the letters or words in the right order'),
    space: d('поставьте пробел там, где он нужен', 'put the space where it belongs'),
  } as Partial<Record<Sign, Bi>>,
  promptAny: d('напишите верный вариант', 'write the right version'),
  names: {
    replace: d('Замена', 'Replace'),
    insert: d('Вставка', 'Insert'),
    delete: d('Выкидка', 'Delete'),
    transpose: d('Перестановка', 'Transpose'),
    space: d('Вставить пробел', 'Insert a space'),
    join: d('Убрать пробел', 'Close up'),
    para: d('Абзац', 'New paragraph'),
    runon: d('В подбор', 'Run on'),
    case: d('Прописная или строчная', 'Capital or lower case'),
  } as Record<Sign, Bi>,
  explain: {
    replace: d('неверную букву, слово или знак перечёркивают, знак повторяют на поле и справа от него пишут верное.', 'the wrong letter, word or mark is struck through, the mark is repeated in the margin and the right version is written to its right.'),
    insert: d('знак ставят в промежутке между словами или знаками, повторяют на поле и пишут рядом то, что нужно вставить.', 'the mark goes in the space between words or marks, is repeated in the margin, and what must be inserted is written next to it.'),
    delete: d('лишнее перечёркивают, а на поле повторяют знак с петлёй, которая значит «удалить».', 'the superfluous text is struck through, and the mark is repeated in the margin with a loop that means “delete”.'),
    transpose: d('дугами показывают, какие соседние буквы или слова поменять местами.', 'arcs show which neighbouring letters or words change places.'),
    space: d('знак ставят между частями, которые набраны слитно, и повторяют на поле.', 'the mark goes between the parts that were set as one word and is repeated in the margin.'),
    join: d('знак, который называют сводкой, ставят в пробеле между частями слова, которые нужно набрать слитно, и повторяют на поле.', 'the mark goes in the space between the parts of a word that must be set as one and is repeated in the margin.'),
    para: d('знак ставят перед первым словом предложения, с которого должен начаться новый абзац, и повторяют на поле.', 'the mark goes before the first word of the sentence that must open a new paragraph and is repeated in the margin.'),
    runon: d('линию ведут от конца верхнего абзаца к началу следующего, и на поле этот знак не повторяют.', 'a line runs from the end of the upper paragraph to the start of the next one; this mark is not repeated in the margin.'),
    case: d('чтобы заменить строчную букву прописной, под буквой на поле проводят две короткие черты, а чтобы заменить прописную строчной — две черты над ней.', 'to change a lowercase letter into a capital, two short lines are drawn under the letter in the margin; to change a capital into lower case, two lines above it.'),
  } as Record<Sign, Bi>,
  paraBreak: d('конец абзаца', 'a paragraph break'),
  found: d('Ошибка исправлена верным знаком', 'Corrected with the right mark'),
  signWrong: d('Исправление верное, но знак другой: такая правка засчитывается за половину', 'The correction is right but the mark is not: half credit'),
  wantMark: d('Нужный знак', 'The mark needed'),
  alsoMark: d('годится и', 'also accepted'),
  yourMark: d('ваш знак', 'yours'),
  recall: d('Найдено ошибок', 'Errors found'),
  legendResult: d('Зелёным отмечены ошибки, исправленные верным знаком, жёлтым — исправленные другим знаком или не так, как в ключе (за половину), красным — пропущенные, лиловым — правки верного текста. Знак · в разборе обозначает пробел.', 'Green: corrected with the right mark. Yellow: corrected with another mark or differently from the key (half credit). Red: missed. Purple: correct text changed. In the review · stands for a space.'),
  notPassed: d('Задание засчитывается при оценке не ниже 70 из 100. Нажмите «Снять все знаки» и попробуйте ещё раз или возьмите другой вариант.', 'You need a score of 70 out of 100 to pass this exercise. Press “Remove all marks” and try again, or take another variant.'),
  examSaved: d('Знаки сохранены. Результат этой страницы вы увидите вместе с результатом всей проверки.', 'Your marks are saved. You will see the result of this page with the result of the whole check.'),
};
