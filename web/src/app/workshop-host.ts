// The presenter material of the workshops (#/workshop/<id>/host), apart from
// the page (which needs a DOM) so core/share.ts can read it in Node.

import { lang } from '../core/i18n';

const HOST_FILES = import.meta.glob<string>('../workshops/*/host.*.md', { query: '?raw', import: 'default', eager: true });

/** The presenter material of a workshop in the current language (English if there is none). */
export function hostMarkdown(id: string): string | undefined {
  return HOST_FILES[`../workshops/${id}/host.${lang()}.md`] ?? HOST_FILES[`../workshops/${id}/host.en.md`];
}
