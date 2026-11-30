// Hidden course «Vim и Neovim: от грамматики до своего плагина» (plan:
// scratchpad/new-courses/vim.ru.md). One course for both editors: the common
// core first, the Vim and Neovim branches later. Practice runs in real Vim
// and Neovim (profile lab-editors, widget v86.editor), drills of the grammar
// lessons also in the shortcut trainer (widget editor.drill), which is labelled
// as a shortcut trainer, not Vim. Not on the route map and not in the catalog yet
// (hidden: true); reachable by the direct link #/course/vim.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block } from '../../core/types';
import { VIM_CONCEPTS } from './concepts';
import { VIM_EXAMS } from './exams';
import { M0_LESSONS, M0_QUIZ } from './m0';
import { M1A_LESSONS, M1A_QUIZ } from './m1a';
import { M1B_LESSONS, M1B_QUIZ } from './m1b';
import { VIM_MODULES } from './structure';

const LESSONS = [...M0_LESSONS, ...M1A_LESSONS, ...M1B_LESSONS];

const block: Block = {
  id: 'vim',
  order: 1000,
  hidden: true,
  title: bi('Vim и Neovim: от грамматики до своего плагина', 'Vim and Neovim: from the grammar to your own plugin'),
  summary: bi(
    'Курс о Vim и Neovim для тех, кто уже работает в Linux: правка как язык из операторов, движений и объектов, справка редактора, а дальше поиск и замена, макросы, работа с проектом, редактор на сервере, настройка и свой плагин. Практика идёт в настоящих Vim и Neovim прямо во вкладке.',
    'A course on Vim and Neovim for people who already work in Linux: editing as a language of operators, motions and objects, the editor’s help, and then search and substitution, macros, working with a project, the editor on a server, configuration and your own plugin. Practice runs in real Vim and Neovim right in the tab.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Знаете Vim до `:wq` и `:q!`', 'You know Vim up to `:wq` and `:q!`'),
    intermediate: bi('Пользуетесь Vim каждый день, но без системы', 'You use Vim daily, but without a system'),
    experienced: bi('Настраиваете Vim или Neovim под себя', 'You configure Vim or Neovim for yourself'),
  },
  modules: VIM_MODULES,
  lessons: VIM_MODULES.flatMap((m) => m.lessons),
  sources: { en: [], ru: [] },
  placement: [],
};

export default defineModule({
  blocks: [block],
  lessons: LESSONS,
  concepts: VIM_CONCEPTS,
  quiz: [...M0_QUIZ, ...M1A_QUIZ, ...M1B_QUIZ],
  exams: VIM_EXAMS,
});
