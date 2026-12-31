// The simulator lab c2.customer-note «Ответ клиенту на английском» (module 11,
// lesson shift-handover): the learner gets the shift record of the disk ticket
// from that lesson and writes the answer to the customer, who writes in
// English. The answer is judged by a rubric on its content (the parts the
// lesson names: what happened in plain words, the cause, what was done, the
// result), and it must carry none of the platform's internal names the
// customer does not see. The persona review of 31.12.2026 (p33 Аушра) found
// that module 11 promised an English note for the customer and never asked
// the learner to write one.

import { clear, h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { GoalFacts, Stage, WorkshopPart } from '../../../../engine/workshop/types';
import { sentences } from './alert-storm';
import { load, save } from './store';
import type { SimLab } from './types';

export const CUSTOMER_NOTE_ID = 'c2.customer-note';

export interface NoteState { note: string }
export type NoteFacts = GoalFacts & { s: NoteState };

/** The platform's names a customer does not see: objects, controllers, conditions and the namespaces of the tenants. */
const INTERNAL = /tenant-[a-z]|datavolume|\bcdi\b|errexceededquota|importer|helmrelease|kubectl|namespace|resourcequota|running=false|succeeded|\bpvc\b|cozystack-api/gi;

/**
 * What the answer to the customer lacks, by the rubric of the lesson: written
 * in English, the symptom the customer saw, the cause in plain words, what was
 * done, the result, no internal names, at least three sentences.
 */
export function noteMissing(text: string): Bi[] {
  const miss: Bi[] = [];
  if (/[\u0400-\u04ff]/.test(text)) miss.push(bi('ответа на английском: клиент пишет по-английски', 'an answer in English: the customer writes in English'));
  if (!(/legacy/i.test(text) && /\bdisk\b/i.test(text) && /\b(load|loading|loaded|import|importing|imported)\b/i.test(text))) miss.push(bi('того, что видел клиент: диск `legacy` не загружался', 'what the customer saw: the disk `legacy` did not finish loading'));
  if (!(/\bquota\b/i.test(text) && /\b(cpu|cpus|processor|processors)\b/i.test(text))) miss.push(bi('причины простыми словами: в квоте процессора не осталось места для загрузки диска', 'the cause in plain words: the CPU quota had no room left to load the disk'));
  if (!/\b(raised|increased|added|extended|gave|from 2 to 3)\b/i.test(text)) miss.push(bi('того, что сделано: квоту процессора увеличили с 2 до 3 с согласия администратора клиента', 'what was done: the CPU quota was raised from 2 to 3 with the consent of the customer’s administrator'));
  if (!/\b(loaded|finished|completed?|ready|available|can (now )?start|works?)\b/i.test(text)) miss.push(bi('результата: диск загрузился, и из него можно запускать машину', 'the result: the disk has loaded, and a machine can be started from it'));
  const internal = [...new Set((text.match(INTERNAL) ?? []).map((x) => x.toLowerCase()))];
  if (internal.length) miss.push(bi(`ответа без внутренних имён платформы, которых клиент не видит (в ответе есть ${internal.join(', ')})`, `an answer without internal platform names the customer does not see (the answer has ${internal.join(', ')})`));
  if (sentences(text).length < 3) miss.push(bi('связного текста хотя бы из трёх предложений по пять слов и больше', 'connected text of at least three sentences of five words or more'));
  return miss;
}

/** An answer to compare with, shown once the goal is reached. */
export const NOTE_SAMPLE = 'Your disk legacy in nordline-dev stopped loading at 10:40, because the CPU quota of nordline-dev had no room left for the job that loads the disk. With the consent of your administrator, who manages the nordline pool, we raised the CPU quota of nordline-dev from 2 to 3 within the nordline quota. The disk finished loading at 11:05, and you can start a machine from it now. If that machine needs more CPU, tell us, and we will agree the size with you.';

const RECORD = bi(
  '«Nordline, диск `legacy` в `nordline-dev` не загружался с 10:40. Условие DataVolume `Running=False`, причина `ErrExceededQuota`, загрузчику CDI не хватало процессора в квоте тенанта. По решению администратора клиента, владельца пула `nordline`, квота процессора `nordline-dev` увеличена с 2 до 3 в пределах квоты `nordline`. Увеличение оставлено и для машины, которую клиент запустит из этого диска; если машине понадобится больше, размер согласуем с клиентом. Закрыть, когда DataVolume дойдёт до Succeeded». В 11:05 DataVolume дошёл до Succeeded.',
  '“Nordline, the disk `legacy` in `nordline-dev` has not been loading since 10:40. DataVolume condition `Running=False`, reason `ErrExceededQuota`: the CDI importer lacked CPU in the tenant’s quota. By the decision of the customer’s administrator, the owner of the pool `nordline`, the CPU quota of `nordline-dev` was raised from 2 to 3 within the quota of `nordline`. The increase is kept for the machine the customer will start from this disk as well; if the machine needs more, the size is agreed with the customer. Close when the DataVolume reaches Succeeded.” At 11:05 the DataVolume reached Succeeded.',
);

export const NOTE_PARTS: WorkshopPart<NoteFacts>[] = [{
  id: 'note',
  title: bi('Ответ клиенту', 'The answer to the customer'),
  minutes: '10',
  body: [
    bi(
      'Администратор Nordline написал по-английски: «Our disk legacy has been loading since the morning and never finishes. What is going on?» Следующая смена оставила по этому обращению запись из урока, и теперь обращение можно закрывать. Вот эта запись:',
      'Nordline’s administrator wrote: “Our disk legacy has been loading since the morning and never finishes. What is going on?” The next shift left the record from the lesson on this ticket, and the ticket can now be closed. Here is that record:',
    ),
    RECORD,
    bi(
      'Напишите ответ клиенту на английском. Скажите простыми словами, что случилось, почему, что сделано и что клиент может делать теперь. В ответе не должно быть внутренних имён платформы, которых клиент не видит: объектов, контроллеров, условий и имён пространств имён.',
      'Write the answer to the customer in English. Say in plain words what happened, why, what was done and what the customer can do now. The answer must carry no internal platform names the customer does not see: objects, controllers, conditions and namespace names.',
    ),
  ],
  goals: [{
    id: 'note',
    text: bi('Ответ клиенту на английском называет симптом, причину, сделанное и результат без внутренних имён платформы', 'The English answer to the customer names the symptom, the cause, what was done and the result, without internal platform names'),
    hint: bi('Перечитайте запись смены и уберите из неё всё, что видно только команде платформы: DataVolume, CDI, условие и его причину. Останутся диск, квота процессора, увеличение с 2 до 3 и загрузка, которая завершилась.', 'Reread the shift record and take out everything only the platform team sees: the DataVolume, CDI, the condition and its reason. What stays is the disk, the CPU quota, the increase from 2 to 3 and the load that finished.'),
    check: (f) => noteMissing(f.s.note).length === 0,
    why: (f) => {
      const m = noteMissing(f.s.note);
      return f.s.note.trim() && m.length ? bi('В ответе не хватает: ' + m.map((x) => x.ru).join('; ') + '.', 'The answer is missing: ' + m.map((x) => x.en).join('; ') + '.') : undefined;
    },
  }],
}];

const U = {
  label: bi('Ответ клиенту на английском', 'The answer to the customer in English'),
  ph: 'Your disk legacy…',
  sample: bi('Образец ответа для сравнения', 'A sample answer to compare with'),
};

function noteStage(onComplete: () => void): Stage<NoteFacts> {
  const saved = load<NoteState>(CUSTOMER_NOTE_ID);
  const s: NoteState = { note: '', ...(saved?.state ?? {}) };
  const restored = new Map<string, number>(saved?.done ?? []);
  const t0 = Date.now();
  let lastDone = new Map<string, number>();
  let completed = false;
  const status = h('p.small.csim-status', { role: 'status', 'aria-live': 'polite' });
  const slot = h('div.csim-sample-slot');
  const persist = () => save(CUSTOMER_NOTE_ID, s, lastDone);
  const showSample = () => {
    if (slot.childElementCount || !lastDone.has('note')) return;
    slot.append(h('details.csim-sample', {}, h('summary', {}, t(U.sample)), h('p.small', { lang: 'en' }, NOTE_SAMPLE)));
  };
  return {
    async boot() {},
    mount() {
      const root = h('div.csim-stage', { 'aria-label': t(U.label) });
      const ta = h('textarea.csim-journal', { rows: 8, placeholder: U.ph, 'aria-label': t(U.label), lang: 'en', spellcheck: 'true' }) as HTMLTextAreaElement;
      ta.value = s.note;
      ta.addEventListener('input', () => { s.note = ta.value; persist(); });
      clear(root);
      root.append(status, h('section.csim-box', {}, h('h3', {}, t(U.label)), ta, slot));
      return root;
    },
    async attached() {},
    async facts(done) {
      for (const [k, v] of restored) if (!done.has(k)) done.set(k, v);
      restored.clear();
      lastDone = done;
      persist();
      showSample();
      if (!completed && done.has('note')) { completed = true; onComplete(); }
      return { done, now: Date.now() - t0, s: { ...s } };
    },
    clock: () => Date.now() - t0,
    isCommand: () => false,
    type() {},
    announce(goal) { status.textContent = `✓ ${goal}`; },
    dispose() { persist(); },
  };
}

export const CUSTOMER_NOTE: SimLab<NoteFacts> = {
  id: CUSTOMER_NOTE_ID,
  title: bi('Ответ клиенту на английском', 'An answer to the customer in English'),
  intro: bi(
    'Половина клиентов провайдера пишет по-английски. По записи смены об обращении про диск вы пишете ответ клиенту на английском: что случилось, почему, что сделано и что клиент может делать теперь, без внутренних имён платформы.',
    'Half of the provider’s customers write in English. From the shift record of the disk ticket you write the answer to the customer in English: what happened, why, what was done and what the customer can do now, without internal platform names.',
  ),
  parts: NOTE_PARTS,
  stage: (onComplete) => noteStage(onComplete),
};
