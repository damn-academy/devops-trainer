// Sources of module 19 «Итоговый проект» (plan §14). The design method is
// Lang's; the originality check uses Gilad Aharoni's database; the rights
// rules follow Lang's copyright page.

import type { SourceLink, Sources } from '../../../core/types';

export const S = {
  ods: { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
  treemaker: { title: 'TreeMaker — Robert J. Lang', url: 'https://langorigami.com/article/treemaker/' },
  bps: { title: 'Box Pleating Studio (MIT)', url: 'https://github.com/bp-studio/box-pleating-studio' },
  flatFolder: { title: 'Flat-Folder (MIT)', url: 'https://github.com/origamimagiro/flat-folder' },
  simulator: { title: 'Origami Simulator', url: 'https://origamisimulator.org' },
  gilad: { title: 'Gilad’s Origami Page — origami database', url: 'https://www.giladorigami.com' },
  langCopyright: { title: 'Robert J. Lang — Copyright', url: 'https://langorigami.com/copyright/' },
  yrSystem: { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
  issues: { title: 'damn-academy/devops-trainer — issues', url: 'https://github.com/damn-academy/devops-trainer/issues/new' },
} satisfies Record<string, SourceLink>;

export const src = (...links: SourceLink[]): Sources => ({ en: links, ru: links });
