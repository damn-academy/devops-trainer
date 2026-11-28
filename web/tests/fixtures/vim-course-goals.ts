// Facts recorded from the real Vim and Neovim of lab-editors for the course's
// lab goals (see vim-course-solutions.ts and scripts/vim-course-traces.mjs).
import recorded from './vim-course-goals.json';

export interface GoalCase {
  lesson: string;
  section?: string;
  task: string;
  name: string;
  pass: boolean;
  editor: 'vim' | 'nvim';
  facts: Record<string, unknown>;
}

export const GOAL_CASES = recorded as GoalCase[];
