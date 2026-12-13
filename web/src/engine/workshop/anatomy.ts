// Command anatomy: a real command from the workshop, split into its parts.
// Each part is coloured by its role (the program, the verb, the kind of
// object, a name, a flag, a flag's value, an address or file) and explains
// itself when the learner points at it or taps it. Several commands can sit
// in one widget behind tabs, and a pattern line above them shows the grammar
// the commands share, in the same colours.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Text, WidgetContext, WorkshopWidget } from './types';

export type Role = 'program' | 'verb' | 'kind' | 'name' | 'flag' | 'value' | 'target' | 'arg';

export interface Token {
  text: string;
  role: Role;
  note: Text;
  /** Written right after the previous token, without a space (e.g. the value of --replicas=). */
  attach?: boolean;
}

export interface AnatomyExample {
  tokens: Token[];
  /** What the whole command does, shown before any part is chosen. */
  summary: Text;
}

export interface AnatomySpec {
  id: string;
  title: Text;
  /** How to use the widget: shown in the instruction panel. */
  howto?: Text;
  /** The grammar the examples share, e.g. kubectl <verb> <kind> [name] [-n namespace] [flags]. */
  pattern?: { text: string; role: Role; note: Text }[];
  examples: AnatomyExample[];
}

export const ROLE_LABEL: Record<Role, Text> = {
  program: bi("программа", 'program'),
  verb: bi("действие", 'action'),
  kind: bi("вид объекта", 'kind of object'),
  name: bi("имя", 'name'),
  flag: bi("флаг", 'flag'),
  value: bi("значение флага", 'flag value'),
  target: bi("адрес или файл", 'address or file'),
  arg: bi("аргумент", 'argument'),
};

const UI = {
  howto: bi("Как пользоваться", 'How to use it'),
  defaultHowto: bi("Наведите указатель на часть команды или нажмите на неё, и под командой появится объяснение. Кнопки над командой переключают примеры, а кнопка «Набрать в терминале» вводит пример в терминал 1.", 'Hover over a part of the command or tap it, and its explanation appears below the command. The buttons above switch between examples, and “Type it into the terminal” types the example into terminal 1.'),
  typeIt: bi("Набрать в терминале", 'Type it into the terminal'),
  pattern: bi("Общая форма", 'The general form'),
  examples: bi("Примеры", 'Examples'),
};

/** The command line an example stands for. */
export function commandOf(ex: AnatomyExample): string {
  return ex.tokens.map((tk, i) => (i === 0 || tk.attach ? tk.text : ` ${tk.text}`)).join('');
}

export function anatomy(spec: AnatomySpec): WorkshopWidget {
  return { widget: (ctx) => renderAnatomy(spec, ctx) };
}

function renderAnatomy(spec: AnatomySpec, ctx: WidgetContext): HTMLElement {
  let ex = 0;
  const box = h('figure.ws-anatomy', { 'data-anatomy': spec.id },
    h('figcaption.ws-an-title', {}, t(spec.title)),
    h('div.howto.ws-howto', {}, h('p.howto-tag', {}, t(UI.howto)), h('p', {}, t(spec.howto ?? UI.defaultHowto))));
  const note = h('p.ws-an-note', { 'aria-live': 'polite' });
  const line = h('div.ws-an-line', { role: 'group' });
  const tabs = h('div.ws-an-tabs', { role: 'tablist', 'aria-label': t(UI.examples) });
  const typeBtn = h('button.btn.small.ws-an-type', { type: 'button' }, t(UI.typeIt)) as HTMLButtonElement;
  typeBtn.addEventListener('click', () => ctx.type(commandOf(spec.examples[ex])));

  // A click pins a part's note; hovering shows another for as long as the pointer rests on it.
  let pinned: { role: Role | null; text: Text; el?: HTMLElement } | null = null;
  const show = (role: Role | null, text: Text, el?: HTMLElement) => {
    for (const b of box.querySelectorAll('.ws-an-tok[aria-pressed]')) b.setAttribute('aria-pressed', String(b === el));
    clear(note);
    if (role) note.append(h('b.ws-an-role', { 'data-role': role }, t(ROLE_LABEL[role])), ' ');
    note.append(t(text));
  };
  const part = (tk: { text: string; role: Role; note: Text }) => {
    const b = h('button.ws-an-tok', { type: 'button', 'data-role': tk.role, 'aria-pressed': 'false', title: t(ROLE_LABEL[tk.role]) }, tk.text) as HTMLButtonElement;
    const pick = () => { pinned = { role: tk.role, text: tk.note, el: b }; show(tk.role, tk.note, b); };
    b.addEventListener('mouseenter', () => show(tk.role, tk.note, b));
    b.addEventListener('mouseleave', () => { if (pinned) show(pinned.role, pinned.text, pinned.el); });
    b.addEventListener('focus', pick);
    b.addEventListener('click', pick);
    return b;
  };
  const draw = () => {
    clear(line);
    const e = spec.examples[ex];
    e.tokens.forEach((tk, i) => {
      if (i > 0 && !tk.attach) line.append(' ');
      line.append(part(tk));
    });
    for (const [i, b] of [...tabs.children].entries()) b.setAttribute('aria-selected', String(i === ex));
    pinned = { role: null, text: e.summary };
    show(null, e.summary);
  };
  spec.examples.forEach((e, i) => {
    const b = h('button.ws-an-tab', { type: 'button', role: 'tab', 'aria-selected': 'false' }, commandOf(e)) as HTMLButtonElement;
    b.addEventListener('click', () => { ex = i; draw(); });
    tabs.append(b);
  });

  if (spec.pattern) {
    const pat = h('div.ws-an-line.ws-an-pattern', { 'aria-label': t(UI.pattern) });
    spec.pattern.forEach((p, i) => {
      if (i > 0) pat.append(' ');
      pat.append(part(p));
    });
    box.append(h('p.small.muted.ws-an-label', {}, t(UI.pattern)), pat);
  }
  if (spec.examples.length > 1) box.append(h('p.small.muted.ws-an-label', {}, t(UI.examples)), tabs);
  box.append(line, note, typeBtn);
  draw();
  return box;
}
