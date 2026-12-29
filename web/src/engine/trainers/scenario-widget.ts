// The scenario role-play widget (`roleplay` with `{ scenario }` in props).
// A typed conversation with the connected model playing the scenario's
// character, then a debrief scored with evidence quotes. Without a model the
// learner copies the whole exercise into any chat and finishes with an
// explicit self-review, as the other trainers do.

import { copyText, h } from '../../core/dom';
import { bi, count, fmt, t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import type { ChatMessage } from '../ai/client';
import { ai, type AiService } from '../ai/service';
import { copyScenarioPrompt, onScenarioTopic, pastedReplies, debriefPrompt, minReplies, parseDebrief, parsePastedDebrief, scenarioSystemPrompt, scriptedAnswer, turnData, type Debrief, type Scenario, type Turn } from './scenario';
import { slipNotes } from '../lang/write';
import { clearDraft, loadDraft, saveDraft } from './storage';
import './scenario.css';

const S = {
  you: bi('Вы', 'You'),
  send: bi('Отправить', 'Send'),
  debrief: bi('Разбор разговора', 'Debrief'),
  restart: bi('Начать заново', 'Start again'),
  copy: bi('Скопировать упражнение для другого чата', 'Copy the exercise for another chat'),
  copied: bi('Упражнение скопировано. Вставьте его в чат с нейросетью и разговаривайте там. Когда закончите, напишите Debrief: нейросеть даст разбор, а в конце разбора будет блок JSON. Вставьте весь разбор в поле ниже, и страница сохранит его.', 'The exercise is copied. Paste it into a chat with an AI and talk there. When you finish, write Debrief: the AI gives feedback ending with a JSON block. Paste the whole feedback into the field below, and the page keeps it.'),
  selfReview: bi('Засчитать игру без разбора нейросети', 'Count the role-play without AI feedback'),
  pasteLabel: bi('Разбор из другого чата: вставьте его сюда целиком', 'Feedback from another chat: paste all of it here'),
  pasteSave: bi('Показать разбор на странице', 'Show the feedback on this page'),
  pasteBad: bi('В тексте не нашлось блока JSON с вашими репликами. Попросите нейросеть повторить его в конце разбора.', 'The text has no JSON block with your replies. Ask the AI to repeat it at the end of the feedback.'),
  input: bi('Ваша реплика по-английски', 'Your turn, in English'),
  busy: bi('Собеседник отвечает…', 'Your partner is answering…'),
  sendNeedsAi: bi('Кнопка «Отправить» заработает, когда вы подключите нейросеть в настройках. Без неё скопируйте упражнение кнопкой выше.', '“Send” works once you connect an AI in the settings. Without one, copy the exercise with the button above.'),
  copyFailed: bi('Браузер не дал скопировать текст. Выделите упражнение ниже и скопируйте его сами (Ctrl+C или ⌘C).', 'The browser did not allow copying. Select the exercise below and copy it yourself (Ctrl+C or ⌘C).'),
  noAi: bi('Чтобы разговаривать на странице, подключите нейросеть в настройках. Можно и без неё: скопируйте упражнение в любой чат с нейросетью.', 'To talk on this page, connect an AI in the settings. You can also copy the exercise into any AI chat.'),
  settings: bi('настройках', 'settings'),
  error: bi('Нейросеть не ответила. Попробуйте ещё раз.', 'The AI did not answer. Try again.'),
  badDebrief: bi('Нейросеть прислала разбор не в том виде, которого ждала страница, поэтому ниже он показан как есть.', 'The feedback came in an unexpected form; it is shown as it is below.'),
  well: bi('Что получилось', 'What went well'),
  next: bi('Следующий шаг', 'Next steps'),
  scores: bi('Оценка по критериям', 'Scores'),
  lowered: bi('этой цитаты нет в ваших репликах, поэтому оценка снижена до 1', 'the quote is not in your replies, so the score was lowered to 1'),
  said: bi('Вы сказали', 'You said'),
  better: bi('Лучше', 'Better'),
  needReplies: bi('Разбор откроется, когда вы напишете собеседнику {need}; осталось написать ещё {left}.', 'The Debrief button works once you have sent {need}; {left} to go.'),
  repliesHow: bi('Ролевая игра засчитывается, когда вы сами напишете собеседнику хотя бы {need}, на этой странице или в другом чате.', 'The role-play counts once you have sent your partner at least {need}, on this page or in another chat.'),
  selfPasteLabel: bi('Вы разговаривали в другом чате? Вставьте сюда свои реплики из него, каждую с новой строки, и страница засчитает игру.', 'Did you talk in another chat? Paste your own replies from it here, one per line, and the page will count the role-play.'),
  selfPasteSave: bi('Засчитать по моим репликам', 'Count my replies'),
  selfShort: bi('Вы вставили {have}, а нужно хотя бы {need}. Поговорите ещё и вставьте все свои реплики.', 'You have pasted {have}; you need at least {need}. Talk a little more and paste all your replies.'),
  pasteShort: bi('Разбор показан ниже, но, судя по нему, вы написали собеседнику только {have}, а игра засчитывается после {need}. Поговорите ещё и попросите разбор заново.', 'The feedback is shown below, but the conversation in it has only {have} from you; the role-play counts after {need}. Talk a little more and ask for the feedback again.'),
  selfOffTopic: bi('Ваши реплики, похоже, не о том, о чём этот разговор: в большинстве из них нет ничего из ситуации задания ({words}…). Поговорите о самой ситуации и вставьте реплики снова.', 'Your replies do not seem to be about this conversation: most of them have nothing from the situation in the task ({words}…). Talk about the situation itself and paste your replies again.'),
  selfLacking: bi('В ваших репликах пока нет того, что тренирует этот разговор: {list}. Добавьте это в разговор и вставьте реплики снова.', 'Your replies do not have what this conversation trains yet: {list}. Add it to the conversation and paste the replies again.'),
  selfCheck: bi('Перечитайте свои реплики и отметьте, что в них есть. Так вы увидите, чего не хватило, и сможете попробовать ещё раз:', 'Read your replies again and tick what is in them. This shows you what was missing, so you can try again:'),
  selfDone: bi('Ролевая игра засчитана. Разбор можно получить позже: подключите нейросеть или вставьте разбор из другого чата.', 'The role-play counts. You can still get feedback later: connect an AI or paste the feedback from another chat.'),
  scripted: bi('Нейросеть не подключена, поэтому {name} отвечает по сценарию: следующие реплики заранее написаны для этой ситуации. Отвечайте на них по-английски и нажимайте «Отправить». С нейросетью в настройках разговор станет свободным, а разбор подробным.', 'No AI is connected, so {name} answers from a script: the next lines are written for this situation in advance. Answer them in English and press Send. With an AI in the settings the conversation becomes free and the feedback detailed.'),
  scriptEnded: bi('Разговор закончен. Нажмите «Разбор разговора», чтобы засчитать игру и проверить свои реплики по критериям.', 'The conversation is over. Press Debrief to count the role-play and check your replies against the criteria.'),
  scriptDebrief: bi('Разбор без нейросети: платформа проверила, о ситуации ли ваши реплики и есть ли в них то, что тренирует разговор.', 'Feedback without an AI: the platform checked that your replies are about the situation and have what the conversation trains.'),
  noted: bi('Платформа заметила', 'The platform noticed'),
  notesTitle: bi('Что заметила платформа в ваших репликах', 'What the platform noticed in your replies'),
  howto: bi('Пишите реплики по-английски и нажимайте «Отправить». Когда разговор закончится, нажмите «Разбор разговора»: разбор начнётся с того, что у вас получилось, а потом покажет, что улучшить.', 'Write your replies in English and press Send. When the conversation ends, press Debrief: the feedback starts with what went well and then shows what to improve.'),
};

export function mountScenario(el: HTMLElement, s: Scenario, ctx: WidgetCtx, service?: Pick<AiService, 'status' | 'ready' | 'onChange' | 'stream'>): Mounted {
  const svc = service ?? ai();
  const key = `scenario.${s.id}`;
  const saved = loadDraft<{ seed: number; turns: Turn[]; pos?: number; again?: boolean }>(key, { seed: Math.floor(Math.random() * 1e6), turns: [] });
  let turns: Turn[] = saved.turns.length ? saved.turns : [{ who: 'character', text: s.opening }];
  let seed = saved.seed;
  /** Without an AI: the script line the learner is answering (-1 for the opening) and whether it was already asked again. */
  let pos = saved.pos ?? -1;
  let again = saved.again ?? false;
  const partner = s.character.split(/[,.]/)[0];
  const hasScript = !!s.script?.length;
  const scriptOver = () => hasScript && pos >= s.script!.length - 1;
  let busy = false;
  let disposed = false;
  let request: { abort(): void } | undefined;

  const log = h('div.sc-log', { 'aria-live': 'polite' });
  const input = h('textarea.sc-input', { rows: 3, 'aria-label': t(S.input), lang: 'en', spellcheck: 'false' }) as HTMLTextAreaElement;
  input.value = loadDraft(`${key}.input`, '');
  const status = h('p.small', { role: 'status' });
  const debriefBox = h('div.sc-debrief');
  const send = h('button.btn.primary', { type: 'button' }, t(S.send)) as HTMLButtonElement;
  const debrief = h('button.btn', { type: 'button' }, t(S.debrief)) as HTMLButtonElement;
  const restart = h('button.btn.ghost', { type: 'button' }, t(S.restart)) as HTMLButtonElement;
  const copy = h('button.btn.ghost', { type: 'button' }, t(S.copy)) as HTMLButtonElement;
  const self = h('button.btn.ghost', { type: 'button' }, t(S.selfReview)) as HTMLButtonElement;
  const noAi = h('p.sc-noai', {}, t(S.noAi));
  const paste = h('textarea.sc-input', { rows: 4, 'aria-label': t(S.pasteLabel), lang: 'en', spellcheck: 'false' }) as HTMLTextAreaElement;
  const pasteBtn = h('button.btn', { type: 'button' }, t(S.pasteSave)) as HTMLButtonElement;
  const pasteBox = h('details.sc-paste', {}, h('summary', {}, t(S.pasteLabel)), paste, h('div.tr-actions', {}, pasteBtn));
  // Finishing without feedback still needs the learner's own replies: from this page, or pasted from another chat.
  const need = minReplies(s);
  const replies = (n: number) => count(n, ['реплику', 'реплики', 'реплик'], ['reply', 'replies']);
  const repliesAfter = (n: number) => count(n, ['реплики', 'реплик', 'реплик'], ['reply', 'replies']);
  const selfPaste = h('textarea.sc-input', { rows: 4, 'aria-label': t(S.selfPasteLabel), lang: 'en', spellcheck: 'false' }) as HTMLTextAreaElement;
  selfPaste.value = loadDraft(`${key}.replies`, '');
  const selfPasteBtn = h('button.btn', { type: 'button' }, t(S.selfPasteSave)) as HTMLButtonElement;
  /** The answer to pasted replies, inside their box: under the chat it was off screen (persona Kamila, round of module 8). */
  const selfStatus = h('div.sc-self-status', { role: 'status' });
  // Replies pasted on an earlier visit open with their box, so a return does not look as if they were lost.
  const selfBox = h('div.sc-self', { hidden: !selfPaste.value.trim() }, h('label', {}, t(S.selfPasteLabel), selfPaste), h('div.tr-actions', {}, selfPasteBtn), selfStatus);
  const root = h('section.course-trainer.sc-roleplay', {},
    h('h3', {}, t(s.title)),
    h('p', {}, t(s.task)),
    h('p.task-guide', {}, t(S.howto), ' ', t(fmt(S.repliesHow, { need: replies(need) }))),
    // Without a connected AI the way to talk is the copy button: say so before the chat, not under it.
    noAi,
    h('div.tr-actions', {}, copy, self),
    selfBox,
    log,
    h('label', {}, t(S.input), input),
    h('div.tr-actions', {}, send, debrief, restart),
    status,
    pasteBox,
    debriefBox,
  );
  el.append(root);

  const persist = () => saveDraft(key, { seed, turns, pos, again });
  const learnerTurns = () => turns.filter((x) => x.who === 'learner').length;
  const aiReady = () => svc.status.configured && !svc.status.locked;
  /** Without an AI a scenario with a script still has a partner. */
  const scripted = () => !aiReady() && hasScript;
  const draw = () => {
    // Without an AI nobody comments on the replies, so the platform notes the known slips of the module under each one.
    const notes = (x: Turn) => (x.who === 'learner' && scripted() && s.watch ? slipNotes(x.text, s.watch) : []);
    log.replaceChildren(...turns.map((x) => h(`div.sc-turn.sc-${x.who}`, {},
      h('p', { lang: 'en' }, h('b', {}, x.who === 'learner' ? `${t(S.you)}: ` : `${partner}: `), x.text),
      ...notes(x).map((n) => h('p.sc-note.small', {}, `${t(S.noted)}: ${n}`)))));
  };
  const sync = () => {
    if (disposed) return;
    const ready = aiReady();
    const script = scripted();
    send.disabled = busy || (!ready && !script) || !input.value.trim() || (script && scriptOver());
    const said = learnerTurns();
    debrief.disabled = busy || (!ready && !script) || said < need;
    noAi.textContent = script ? t(fmt(S.scripted, { name: partner })) : t(S.noAi);
    noAi.hidden = ready;
    // Next to the greyed Send, say why it is grey: the explanation above may be off screen on a phone.
    status.textContent = busy ? t(S.busy) : script && scriptOver() ? t(S.scriptEnded) : !ready && !script ? t(S.sendNeedsAi) : said > 0 && said < need ? t(fmt(S.needReplies, { need: replies(need), left: replies(need - said) })) : '';
  };
  draw();
  sync();
  const offChange = svc.onChange?.(() => sync());
  void svc.ready.then(() => sync());

  const messages = (): ChatMessage[] => [
    { role: 'system', content: scenarioSystemPrompt(s, seed) },
    ...turns.map((x): ChatMessage => (x.who === 'learner' ? { role: 'user', content: turnData(x.text) } : { role: 'assistant', content: x.text })),
  ];

  async function ask(msgs: ChatMessage[], temperature: number): Promise<string | null> {
    busy = true; sync();
    try {
      const r = svc.stream({ messages: msgs, maxTokens: 1200, temperature }, () => {});
      request = r;
      return await r.done;
    } catch {
      if (!disposed) status.textContent = t(S.error);
      return null;
    } finally {
      busy = false; request = undefined; sync();
    }
  }

  send.addEventListener('click', async () => {
    const text = input.value.trim();
    if (!text || busy) return;
    turns = [...turns, { who: 'learner', text }];
    input.value = '';
    saveDraft(`${key}.input`, '');
    if (scripted()) {
      // The next line of the script, or the same question again when the reply is about something else.
      const next = scriptedAnswer(s, pos, text, again);
      if (next) { turns = [...turns, { who: 'character', text: next.text }]; pos = next.pos; again = next.again; }
      persist(); draw(); sync();
      return;
    }
    persist(); draw();
    const answer = await ask(messages(), 0.7);
    if (disposed || answer === null) return;
    turns = [...turns, { who: 'character', text: answer.trim() }];
    persist(); draw();
  });

  debrief.addEventListener('click', async () => {
    if (scripted()) { finishOwn(turns.filter((x) => x.who === 'learner').map((x) => x.text), debriefBox, 'x.scenario.scripted'); return; }
    const answer = await ask([{ role: 'user', content: debriefPrompt(s, turns) }], 0.2);
    if (disposed || answer === null) return;
    showDebrief(parseDebrief(answer, s, turns), answer);
    ctx.complete();
  });

  restart.addEventListener('click', () => {
    request?.abort();
    // A new variation of the partner's questions each time.
    seed = Math.floor(Math.random() * 1e6);
    turns = [{ who: 'character', text: s.opening }];
    pos = -1; again = false;
    clearDraft(key);
    persist(); draw(); debriefBox.replaceChildren(); sync();
  });

  copy.addEventListener('click', async () => {
    const ok = await copyText(copyScenarioPrompt(s, seed));
    if (disposed) return;
    status.textContent = ok ? t(S.copied) : t(S.copyFailed);
    // When the browser refuses the clipboard, the text is given to copy by hand.
    root.querySelector('.sc-copy-manual')?.remove();
    if (!ok) {
      const area = h('textarea.sc-input.sc-copy-manual', { rows: 8, readonly: true, 'aria-label': t(S.copyFailed) }, copyScenarioPrompt(s, seed)) as HTMLTextAreaElement;
      status.after(area);
      area.focus();
      area.select();
    }
    // The confirmation on the button itself, where the learner is looking.
    if (ok) { copy.textContent = `✓ ${t(bi("Скопировано", "Copied"))}`; window.setTimeout(() => { if (!disposed) copy.textContent = t(S.copy); }, 2500); }
  });
  /**
   * The learner's own replies judged without an AI, from this page or pasted from another chat:
   * enough of them, at least half about the situation, the forms the exercise trains in those,
   * then the criteria as a checklist and the slips the platform noticed. The role-play counts
   * only on this path or with an AI's feedback: «count without AI feedback» used to count any
   * page conversation long enough, whatever was said in it.
   */
  function finishOwn(all: string[], into: HTMLElement, kind: `x.${string}`): void {
    const say = (msg: string, ok = false) => { into.replaceChildren(h(`p${ok ? '.lang-good' : ''}`, { role: 'status' }, msg)); into.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); };
    if (all.length < need) return say(t(fmt(S.selfShort, { have: replies(all.length), need: replies(need) })));
    // Replies about something else (a cat that sleeps all day, the weather in Tashkent) are not this conversation, whatever their grammar:
    // at least half of them must be about the situation (persona Kamila, rounds of modules 6 and 7, 24.12.2026).
    const topical = s.topic?.length ? all.filter((r) => onScenarioTopic(r, s.topic!)) : all;
    if (topical.length < Math.max(1, Math.ceil(all.length / 2))) return say(t(fmt(S.selfOffTopic, { words: s.topic!.slice(0, 6).join(', ') })));
    // Replies without the form the exercise trains (three times "maybe") are not the practice it asks for; the form counts only in replies about the situation.
    const plain = topical.join('\n').toLowerCase().replace(/[’‘]/g, "'");
    const lacking = (s.selfNeeds ?? []).filter((n) => !n.re.test(plain));
    if (lacking.length) return say(t(fmt(S.selfLacking, { list: lacking.map((n) => t(n.label)).join('; ') })));
    ctx.record({ kind, scenario: s.id, replies: all.length });
    say(t(S.selfDone), true);
    // The slips of the module the platform knows, in every reply: pasted replies are checked as the page's own are.
    const notes = s.watch ? [...new Set(all.flatMap((r) => slipNotes(r, s.watch!)))] : [];
    if (kind === 'x.scenario.scripted') into.prepend(h('p.small', {}, t(S.scriptDebrief)));
    if (notes.length) into.append(h('div.sc-notes', {}, h('h4', {}, t(S.notesTitle)), h('ul.small', {}, ...notes.map((n) => h('li', {}, n)))));
    // Without an AI there is no debrief, so the criteria of the scenario become a checklist the learner reads the replies against.
    into.append(h('div.sc-selfcheck', {}, h('p.small', {}, t(S.selfCheck)), h('ul.sc-selfcheck-list', {}, ...s.criteria.map((c) => h('li', {}, h('label', {}, h('input', { type: 'checkbox' }), ' ', t(c.title)))))));
    ctx.complete();
  }

  self.addEventListener('click', () => {
    if (learnerTurns() >= need) { finishOwn(turns.filter((x) => x.who === 'learner').map((x) => x.text), debriefBox, 'x.scenario.self'); return; }
    selfBox.hidden = false;
    selfPaste.focus();
  });
  selfPaste.addEventListener('input', () => saveDraft(`${key}.replies`, selfPaste.value));
  selfPasteBtn.addEventListener('click', () => {
    const all = pastedReplies(selfPaste.value, partner);
    finishOwn(all, selfStatus, 'x.scenario.self');
  });
  pasteBtn.addEventListener('click', () => {
    const d = parsePastedDebrief(paste.value, s);
    if (!d) { status.textContent = t(S.pasteBad); return; }
    status.textContent = '';
    saveDraft(`${key}.pasted`, paste.value);
    showDebrief(d, paste.value);
    ctx.record({ kind: 'x.scenario.pasted', scenario: s.id, scores: d.scores.map((x) => x.score) });
    const have = pastedTurns(paste.value);
    if (have < need) { status.textContent = t(fmt(S.pasteShort, { have: replies(have), need: repliesAfter(need) })); return; }
    ctx.complete();
  });

  input.addEventListener('input', () => { saveDraft(`${key}.input`, input.value); sync(); });
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) send.click(); });

  /** The learner's turns inside a pasted debrief (its JSON block). */
  function pastedTurns(text: string): number {
    try {
      const learner = (JSON.parse(/\{[\s\S]*\}/.exec(text)?.[0] ?? '{}') as { learner?: unknown }).learner;
      return Array.isArray(learner) ? learner.filter((x) => typeof x === 'string' && x.trim()).length : 0;
    } catch { return 0; }
  }

  function showDebrief(d: Debrief | null, raw: string): void {
    if (!d) {
      debriefBox.replaceChildren(h('p.small', {}, t(S.badDebrief)), h('pre', { lang: 'en' }, raw));
      return;
    }
    const crit = (id: string) => s.criteria.find((c) => c.id === id);
    debriefBox.replaceChildren(
      d.well.length ? h('div', {}, h('h4', {}, t(S.well)), h('ul', { lang: 'en' }, ...d.well.map((w) => h('li', {}, w)))) : '',
      h('h4', {}, t(S.scores)),
      h('ul.sc-scores', {}, ...d.scores.map((x) => h('li', {},
        h('b', {}, `${t(crit(x.id)?.title ?? bi(x.id, x.id))}: ${x.score}/3`),
        x.evidence ? h('q', { lang: 'en' }, ` ${x.evidence}`) : '',
        x.note ? h('span', { lang: 'en' }, ` — ${x.note}`) : '',
        x.lowered ? h('span.small.muted', {}, ` (${t(S.lowered)})`) : '',
      ))),
      d.next.length ? h('div', {}, h('h4', {}, t(S.next)), h('ul', {}, ...d.next.map((n) => h('li', { lang: 'en' }, `${t(S.said)}: “${n.said}” → ${t(S.better)}: “${n.better}”`, n.why ? ` ${n.why}` : '')))) : '',
    );
  }

  return {
    dispose() {
      disposed = true;
      request?.abort();
      offChange?.();
      root.remove();
    },
    describe: () => `Role-play "${t(s.title)}": ${turns.length} turns`,
  };
}
