// Concepts of the Vim and Neovim course (prefix `vim`). Words like «буфер»,
// «регистр», «оператор», «движение» (buffer, register, operator, motion)
// already appear in the prose of the route in other meanings, so the terms
// here carry the editor's name («оператор Vim») or are not scanned.

import { bi } from '../../core/i18n';
import type { Concept } from '../../core/types';

export const VIM_CONCEPTS: Concept[] = [
  {
    id: 'vim.features',
    term: bi('возможности сборки', 'build features'),
    short: bi('Набор возможностей, с которыми собран конкретный исполняемый файл Vim; его показывает `:version`, знаками плюс и минус перед названиями.', 'The set of features a particular Vim binary was built with; `:version` lists them with a plus or a minus before each name.'),
    introducedIn: 'vim.which',
    forms: { ru: ['возможностей сборки', 'возможностями сборки', 'возможностях сборки'], en: ['build feature', 'compile-time features'] },
  },
  {
    id: 'vim.normal-mode',
    term: bi('нормальный режим', 'Normal mode'),
    short: bi('Режим, в котором Vim встречает вас при запуске: буквы здесь не печатаются в текст, а работают командами.', 'The mode Vim starts in: letters are not typed into the text but act as commands.'),
    introducedIn: 'vim.which',
    forms: { ru: ['нормального режима', 'нормальном режиме', 'нормальный режим', 'нормальным режимом', 'нормальному режиму'] },
  },
  {
    id: 'vim.help-tag',
    term: bi('тег справки', 'help tag'),
    short: bi('Имя статьи во встроенной справке Vim, по которому её открывает `:help`; приставка в имени говорит, о каком режиме речь: `i_CTRL-W`, `c_CTRL-R`, `\'tw\'`.', 'The name of an article in Vim’s built-in help that `:help` opens; a prefix in the name tells the mode: `i_CTRL-W`, `c_CTRL-R`, `\'tw\'`.'),
    introducedIn: 'vim.help',
    forms: { ru: ['тега справки', 'теги справки', 'тегов справки', 'тегу справки', 'тегом справки'], en: ['help tags'] },
  },
  {
    id: 'vim.langmap',
    term: bi('langmap', 'langmap'),
    short: bi('Опция, которая переводит символы нелатинской раскладки в латинские команды нормального режима, чтобы Vim понимал `о` как `j`.', 'An option that translates characters of a non-Latin layout into Latin Normal-mode commands, so that Vim takes `о` as `j`.'),
    introducedIn: 'vim.help',
  },
  {
    id: 'vim.operator',
    term: bi('оператор Vim', 'Vim operator'),
    short: bi('Команда-глагол, которая ждёт, к какому куску текста её применить: `d` удаляет, `c` заменяет, `y` копирует, `gU` переводит в заглавные.', 'A verb command that waits for the piece of text to act on: `d` deletes, `c` changes, `y` yanks, `gU` makes uppercase.'),
    introducedIn: 'vim.grammar',
    forms: { ru: ['оператора Vim', 'операторы Vim', 'операторов Vim', 'оператором Vim'], en: ['Vim operators'] },
  },
  {
    id: 'vim.motion',
    term: bi('движение Vim', 'Vim motion'),
    short: bi('Команда, которая переносит курсор (`w`, `e`, `$`, `f,`); после оператора она указывает, докуда он действует.', 'A command that moves the cursor (`w`, `e`, `$`, `f,`); after an operator it tells how far the operator acts.'),
    introducedIn: 'vim.grammar',
    forms: { ru: ['движения Vim', 'движением Vim', 'движений Vim'], en: ['Vim motions'] },
  },
  {
    id: 'vim.char-search',
    term: bi('поиск символа в строке', 'in-line character search'),
    short: bi('Движения `f`, `t`, `F` и `T`, которые прыгают к заданному символу текущей строки; `;` и `,` повторяют прыжок вперёд и назад.', 'The motions `f`, `t`, `F` and `T`, which jump to a given character of the current line; `;` and `,` repeat the jump forward and back.'),
    introducedIn: 'vim.line-motions',
    forms: { ru: ['поиска символа в строке', 'поиском символа в строке'] },
  },
  {
    id: 'vim.text-object',
    term: bi('текстовый объект', 'text object'),
    short: bi('Кусок текста, который Vim находит вокруг курсора сам: слово, предложение, абзац, содержимое кавычек или скобок, тег разметки (`iw`, `i"`, `a(`, `it`).', 'A piece of text Vim finds around the cursor by itself: a word, a sentence, a paragraph, the inside of quotes or brackets, a markup tag (`iw`, `i"`, `a(`, `it`).'),
    introducedIn: 'vim.text-objects',
    forms: { ru: ['текстового объекта', 'текстовые объекты', 'текстовых объектов', 'текстовым объектом', 'текстовыми объектами'], en: ['text objects'] },
  },
  {
    id: 'vim.dot',
    term: bi('команда точка', 'dot command'),
    short: bi('Клавиша `.`, которая повторяет последнее изменение текста целиком, вместе с введённым в режиме вставки.', 'The `.` key, which repeats the last change of the text in full, including what was typed in Insert mode.'),
    introducedIn: 'vim.dot',
    forms: { ru: ['команды точка', 'командой точка', 'команду точка'] },
  },
  {
    id: 'vim.count',
    term: bi('счётчик команды', 'command count'),
    short: bi('Число перед командой или перед движением, которое повторяет их: `3dw` и `d3w` удаляют по три слова.', 'A number before a command or a motion that repeats it: `3dw` and `d3w` both delete three words.'),
    introducedIn: 'vim.dot',
    forms: { ru: ['счётчика команды', 'счётчиком команды', 'счётчики команд'], en: ['command counts'] },
  },
  {
    id: 'vim.visual',
    term: bi('визуальный режим', 'Visual mode'),
    short: bi('Режим, в котором сначала выделяют текст, а потом применяют к нему оператор; бывает посимвольным (`v`), построчным (`V`) и блочным (`Ctrl-V`).', 'The mode where you first select text and then apply an operator to it; it comes characterwise (`v`), linewise (`V`) and blockwise (`Ctrl-V`).'),
    introducedIn: 'vim.visual',
    // Help tags (`v_o`) and key names mention Visual mode long before its lesson.
    scan: false,
    forms: { ru: ['визуального режима', 'визуальном режиме', 'визуальным режимом', 'визуальный блок', 'визуального блока', 'визуальным блоком'], en: ['Visual block'] },
  },
  {
    id: 'vim.undo-tree',
    term: bi('дерево отмены', 'undo tree'),
    short: bi('История правок буфера Vim, которая ветвится: правка после отмены начинает новую ветку, а старая остаётся доступной через `g-` и `:earlier`.', 'The history of a Vim buffer’s changes, which branches: an edit after an undo starts a new branch, and the old one stays reachable through `g-` and `:earlier`.'),
    introducedIn: 'vim.undo',
    forms: { ru: ['дерева отмены', 'дереве отмены', 'деревом отмены'] },
  },
];
