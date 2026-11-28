import { bi } from '../../core/i18n';
import type { CourseModule } from '../../core/types';

// The modules built so far: M0 of the plan. The rest of the common
// core (M2–M12), the Vim and Neovim branches and the shared finale follow.
export const VIM_MODULES: CourseModule[] = [
  {
    title: bi('Какой у вас редактор и как пользоваться справкой', 'Which editor you have and how to use the help'),
    lessons: ['vim.which', 'vim.help'],
  },
];
