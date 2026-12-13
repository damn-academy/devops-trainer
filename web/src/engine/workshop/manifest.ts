// Annotated manifest: a YAML file from the workshop, line by line, where every
// line explains itself. The learner taps a line (or moves to it with Tab and
// presses Enter) and its explanation opens right under it. Several files can
// share one widget behind tabs. In a part's text the widget starts folded, so
// the text stays short; opened from the terminal (cat <file>) it starts open.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Text, WorkshopWidget } from './types';

export interface ManifestFile {
  name: string;
  text: string;
  /** One explanation per line of `text`; null for a blank line. */
  notes: (Text | null)[];
}

export interface ManifestSpec {
  id: string;
  title: Text;
  files: ManifestFile[];
  /** Start unfolded (the terminal's cat opens it this way). */
  open?: boolean;
}

const UI = {
  howto: bi("Как пользоваться", 'How to use it'),
  howtoText: bi("Нажмите на строку файла, и под ней откроется объяснение. Повторное нажатие закрывает его. Отступ в начале строки показывает, внутри какого раздела она стоит.", 'Tap a line of the file and its explanation opens under it. Tap again to close it. The indent at the start of a line shows which section it belongs to.'),
  files: bi("Файлы", 'Files'),
};

export function manifest(spec: ManifestSpec): WorkshopWidget {
  return { widget: () => renderManifest(spec) };
}

function renderManifest(spec: ManifestSpec): HTMLElement {
  let file = 0;
  const list = h('ol.ws-mf-lines');
  const tabs = h('div.ws-an-tabs', { role: 'tablist', 'aria-label': t(UI.files) });
  const draw = () => {
    clear(list);
    const f = spec.files[file];
    f.text.replace(/\n$/, '').split('\n').forEach((line, i) => {
      const note = f.notes[i];
      if (!note) {
        list.append(h('li.ws-mf-blank', { 'aria-hidden': 'true' }, ' '));
        return;
      }
      const b = h('button.ws-mf-line', { type: 'button', 'aria-expanded': 'false', 'data-comment': line.trim().startsWith('#') ? '1' : undefined }, line) as HTMLButtonElement;
      const ex = h('p.ws-mf-note', { hidden: true }, t(note));
      b.addEventListener('click', () => {
        const opening = ex.hidden;
        for (const o of list.querySelectorAll<HTMLElement>('.ws-mf-note')) o.hidden = true;
        for (const o of list.querySelectorAll('.ws-mf-line')) o.setAttribute('aria-expanded', 'false');
        ex.hidden = !opening;
        b.setAttribute('aria-expanded', String(opening));
      });
      list.append(h('li', {}, b, ex));
    });
    for (const [i, b] of [...tabs.children].entries()) b.setAttribute('aria-selected', String(i === file));
  };
  spec.files.forEach((f, i) => {
    const b = h('button.ws-an-tab', { type: 'button', role: 'tab', 'aria-selected': 'false' }, f.name) as HTMLButtonElement;
    b.addEventListener('click', () => { file = i; draw(); });
    tabs.append(b);
  });
  const box = h('details.ws-manifest', { 'data-manifest': spec.id, open: spec.open ? true : undefined },
    h('summary.ws-mf-title', {}, t(spec.title)),
    h('div.howto.ws-howto', {}, h('p.howto-tag', {}, t(UI.howto)), h('p', {}, t(UI.howtoText))),
    spec.files.length > 1 ? tabs : null,
    list);
  draw();
  return box;
}
