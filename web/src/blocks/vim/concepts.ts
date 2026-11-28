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
];
