// The escalation form of a ticket (C2-DESIGN «Лабораторная «Десять
// обращений»»: the eleventh message is escalated to the administrator with a
// record of what was checked). The learner writes the record and sends it;
// the form sends it to the stage as an event (engine/cozystack-kw/tickets.ts
// ESCALATE_EVENT), which keeps it with the platform's saved session and puts
// it into the `tickets` fact, where the ticket's goal reads it. Content
// imports no engine code, so the event name is repeated here.

import { clear, h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import type { WorkshopWidget } from '../../../../../engine/workshop/types';

const EVENT = 'cozystack-escalate';

const UI = {
  // The OVN databases belong to the platform's network, run by the platform administrator of course C3 (r03 ЭКС/35).
  title: bi('Передача администратору платформы', 'Handing over to the platform administrator'),
  label: bi('Запись для администратора платформы', 'The record for the platform administrator'),
  send: bi('Передать администратору платформы', 'Hand over to the platform administrator'),
  empty: bi('Напишите запись, прежде чем передавать обращение.', 'Write the record before you hand the ticket over.'),
  sent: bi('Обращение передано администратору платформы вместе с вашей записью.', 'The ticket is handed over to the platform administrator with your record.'),
  short: bi('Запись слишком короткая: администратор платформы должен понять из неё, что случилось и что вы уже проверили.', 'The record is too short: the platform administrator should learn from it what happened and what you have already checked.'),
};

const drafts = new Map<string, string>();
const sent = new Set<string>();

export type EscalateWidget = WorkshopWidget & { escalate: { lab: string; part: string } };

/** Sends an escalation as the form does (the tests use it through the harness). */
export function sendEscalation(lab: string, part: string, note: string): void {
  sent.add(`${lab}/${part}`);
  globalThis.dispatchEvent?.(new CustomEvent(EVENT, { detail: { lab, part, note } }));
}

/** The form under a ticket's message; `placeholder` suggests the parts of a record without giving them. */
export function escalateForm(lab: string, part: string, placeholder: Bi): EscalateWidget {
  return {
    escalate: { lab, part },
    widget() {
      const key = `${lab}/${part}`;
      const area = h('textarea.ws-an-input.ckt-escalate-note', { rows: 6, 'aria-label': t(UI.label), placeholder: t(placeholder), spellcheck: 'true' }) as HTMLTextAreaElement;
      area.value = drafts.get(key) ?? '';
      area.addEventListener('input', () => drafts.set(key, area.value));
      const note = h('p.ws-an-note', { 'aria-live': 'polite' }, sent.has(key) ? t(UI.sent) : '');
      const button = h('button.btn.small.primary', { type: 'button' }, t(UI.send)) as HTMLButtonElement;
      button.addEventListener('click', () => {
        const text = area.value.trim();
        clear(note);
        if (!text) { note.append(t(UI.empty)); return; }
        if (text.length < 40) { note.append(t(UI.short)); return; }
        sendEscalation(lab, part, text);
        note.append(t(UI.sent));
      });
      return h('figure.ws-anatomy', { 'data-widget': 'escalate' }, h('figcaption.ws-an-title', {}, t(UI.title)), area, h('div.ws-an-tabs', {}, button), note);
    },
  };
}
