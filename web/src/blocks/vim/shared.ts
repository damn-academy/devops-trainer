// Shared pieces of the Vim and Neovim course: sources, the training files a
// lab writes into the guest, and predicate helpers that accept the same
// result from Vim or from Neovim (the course has one core for both editors).

import { bi, type Bi } from '../../core/i18n';
import type { SourceLink, Sources, Task } from '../../core/types';

// ── sources ─────────────────────────────────────────────────────────────────

/** A page of Vim's own help as published on vimhelp.org. */
export const vimhelp = (file: string, title: string, anchor?: string): SourceLink => ({
  title: `Vim help — ${title}`,
  url: `https://vimhelp.org/${file}.txt.html${anchor ? `#${encodeURIComponent(anchor)}` : ''}`,
});
/** The same page with a Russian title: the help exists only in English. */
export const vimhelpRu = (file: string, title: string, anchor?: string): SourceLink => ({
  title: `Справка Vim — ${title} (на английском)`,
  url: vimhelp(file, title, anchor).url,
});
export const nvimdoc = (page: string, title: string): SourceLink => ({ title: `Neovim docs — ${title}`, url: `https://neovim.io/doc/user/${page}.html` });
export const nvimdocRu = (page: string, title: string): SourceLink => ({ title: `Документация Neovim — ${title} (на английском)`, url: nvimdoc(page, title).url });
export const PRACTICAL_VIM: SourceLink = { title: 'Drew Neil — Practical Vim, 2nd edition (The Pragmatic Bookshelf)', url: 'https://pragprog.com/titles/dnvim2/practical-vim-second-edition/' };
export const PRACTICAL_VIM_RU: SourceLink = { title: 'Дрю Нейл — «Practical Vim», второе издание (на английском)', url: PRACTICAL_VIM.url };
export const WIKI_VIM_RU: SourceLink = { title: 'Vim — Википедия', url: 'https://ru.wikipedia.org/wiki/Vim' };
export const OPENNET_VIM: SourceLink = { title: 'vim(1) — русская страница руководства (OpenNet)', url: 'https://www.opennet.ru/man.shtml?topic=vim&category=1&russian=0' };
export const TUTOR_RU: SourceLink = { title: 'Учебник vimtutor на русском языке, первая часть', url: 'https://github.com/vim/vim/blob/master/runtime/tutor/tutor1.ru' };

export function sources(en: SourceLink[], ru: SourceLink[]): Sources {
  return { en, ru };
}

// ── training files in the guest ─────────────────────────────────────────────

export const DIR = '/srv/train/vim';

const b64 = (s: string): string => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};

/** A root command for `props.setup` that writes a file exactly (base64, so quotes and newlines survive). */
export const put = (path: string, text: string): string => `mkdir -p ${path.replace(/\/[^/]*$/, '')} && printf '%s' '${b64(text)}' | base64 -d > ${path}`;

// ── predicates ──────────────────────────────────────────────────────────────

export type Ed = 'vim' | 'nvim';

/** A string literal of the predicate language. */
export const lit = (s: string): string => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** The same condition for Vim or for Neovim, whichever the learner uses. */
export const either = (f: (e: Ed) => string): string => `((${f('vim')}) || (${f('nvim')}))`;

/** The text of the buffer of `file` in the open editor. A Vim buffer's text has no final newline. */
export const bufText = (e: Ed, file: string): string => `${e}.buffers[file=${lit(file)}].text`;

/** The buffer of `file` holds exactly `text` (one of `texts`) in Vim or in Neovim. */
export const bufIs = (file: string, ...texts: string[]): string =>
  either((e) => texts.map((x) => `${bufText(e, file)} = ${lit(x)}`).join(' || '));

/** The buffer of `file` contains `part`. */
export const bufHas = (file: string, part: string): string => either((e) => `${bufText(e, file)} ~ ${lit(part)}`);

/** An editor runs without the trainer's agent (`--clean`, `-u NONE`). */
export const NOT_INSTRUMENTED = '(vim.running && !vim.instrumented) || (nvim.running && !nvim.instrumented)';

export const notInstrumented = (file: string): { if: string; say: Bi } => ({
  if: NOT_INSTRUMENTED,
  say: bi(
    `Редактор запущен без системных модулей (например, с ключом \`--clean\`), поэтому тренажёр не видит, что у него в памяти. Закройте его и откройте файл обычной командой: \`vim ${file}\` или \`nvim ${file}\`.`,
    `The editor runs without system plugins (for example, with \`--clean\`), so the trainer cannot see what it holds in memory. Close it and open the file the usual way: \`vim ${file}\` or \`nvim ${file}\`.`,
  ),
});

export const notOpen = (file: string): { if: string; say: Bi } => ({
  if: `!vim.running && !nvim.running`,
  say: bi(
    `Эта цель проверяет буфер открытого редактора. Откройте файл командой \`vim ${file}\` или \`nvim ${file}\`.`,
    `This goal checks the buffer of an open editor. Open the file with \`vim ${file}\` or \`nvim ${file}\`.`,
  ),
});

/** The usual tail of `fail[]` for a goal on one file's buffer. */
export const fileFails = (file: string) => [notInstrumented(file), notOpen(file)];

/** An option is on in Vim (1) or in Neovim (true). */
export const optOn = (e: Ed, name: string): string => `${e}.opt.${name} in [1, true]`;
export const optOff = (e: Ed, name: string): string => `${e}.opt.${name} in [0, false]`;

/** Lab props of the course: Vim and Neovim, a taller terminal. */
export function lab(intro: Bi, tasks: Task[], setup: string[], extra: Record<string, unknown> = {}) {
  return { intro, editors: ['vim', 'nvim'], tasks, setup, rows: 24, ...extra };
}
