// The interview desk (news.interview): the scripted conversations of
// interview.ts. The learner reads the brief, picks questions one by one, sees
// each answer and what the question did, and gets a debrief of what can go
// into the story. The choices are saved, so a reload continues the interview.

import { bi } from '../../core/i18n';
import { h } from '../../core/dom';
import type { Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { interviewById } from '../../newsroom/news2-data';
import { available, ask, debriefInterview, replayInterview, type Interview, type InterviewState } from './interview';
import { button, frame, language, load, save } from './drill-widgets';
import { prose } from './world';
import { T, nplural, tx } from './strings';

export const I = {
  missing: bi('Интервью не найдено.', 'Interview not found.'),
  person: bi('Собеседник', 'Interviewee'),
  you: bi('Вы', 'You'),
  turns: bi('Времени осталось на', 'Time left for'),
  question: bi('вопрос|вопроса|вопросов', 'question|questions'),
  mood: bi('Собеседник', 'The interviewee is'),
  hostile: bi('настроен враждебно', 'hostile'),
  wary: bi('насторожен', 'wary'),
  open: bi('готов говорить', 'willing to talk'),
  trusts: bi('доверяет вам', 'trusts you'),
  tense: bi('теряет терпение', 'losing patience'),
  edge: bi('на пределе: ещё один неудачный вопрос, и он прекратит разговор', 'at the end of his patience: one more bad question and he will end the call'),
  choose: bi('Выберите следующий вопрос', 'Choose your next question'),
  what: bi('Что сделал вопрос', 'What the question did'),
  over: bi('Разговор окончен', 'The interview is over'),
  walked: bi('Собеседник прекратил разговор.', 'The interviewee ended the conversation.'),
  debrief: bi('Что можно опубликовать', 'What you can publish'),
  onRecord: bi('Под запись, с именем', 'On the record, named'),
  background: bi('Без указания имени', 'On background (source not named)'),
  off: bi('Не для печати: опубликовать нельзя, можно только искать подтверждение в другом месте', 'Off the record: you cannot publish it, only look for confirmation elsewhere'),
  refused: bi('Отказ отвечать: в материале можно написать, что собеседник не ответил на этот вопрос', 'Refusals: the story can say the interviewee did not answer this'),
  missingNeed: bi('Для материала не хватает', 'The story still lacks'),
  mistakes: bi('Неудачных вопросов', 'Bad questions'),
  passed: bi('Интервью дало всё, что нужно для материала.', 'The interview gave you everything the story needs.'),
  failed: bi('Для материала не хватает сведений. Прочитайте, что сделал каждый вопрос, и попробуйте ещё раз.', 'The story lacks information. Read what each question did and try again.'),
  tooMany: bi('Нужные сведения вы получили, но неудачных вопросов было больше двух. В настоящем разговоре собеседник запомнил бы нажим, поэтому попробуйте получить то же спокойнее.', 'You got the facts you needed, but asked more than two bad questions. In a real conversation the person would remember the pressure, so try to get the same answers more calmly.'),
  restart: bi('Начать интервью заново', 'Start the interview again'),
  none: bi('нет', 'none'),
};

/**
 * The person's mood: trust (what he is willing to tell) and patience (how close he is to ending the call).
 * Patience is reported only once it has dropped below where the call started, and the
 * last-warning label only while a question still left could end the call.
 */
function mood(iv: Interview, s: InterviewState, startPatience: number): string {
  const trust = tx(s.trust < 20 ? I.hostile : s.trust < 35 ? I.wary : s.trust < 50 ? I.open : I.trusts);
  const canEnd = available(iv, s).some((q) => q.kind !== 'close' && q.outcomes.some((o) => o.end || (o.patience ?? 0) <= -s.patience));
  const patience = s.patience < startPatience ? tx(canEnd && s.patience <= 1 ? I.edge : I.tense) : '';
  return patience ? `${trust}, ${patience}` : trust;
}

export function mountInterview(el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const { root, done } = frame(el);
  const found = interviewById((props as { interview?: string } | undefined)?.interview ?? '', language());
  if (!found) {
    root.textContent = tx(I.missing);
    return { dispose: done };
  }
  const iv: Interview = found;
  const mode = ctx.level === 'experienced' || ctx.level === 'beginner' ? ctx.level : 'intermediate';
  const key = `iv.${iv.id}${mode === 'experienced' ? '.hard' : mode === 'beginner' ? '.easy' : ''}`;
  let ids: string[] = load<string[]>(key) ?? [];
  let state = replayInterview(iv, ids, mode);
  const startPatience = replayInterview(iv, [], mode).patience;
  let completed = false;

  const factText = (id: string) => prose(iv.facts.find((f) => f.id === id)?.text ?? id);
  const list = (title: string, xs: string[]) => h('div', {}, h('h5', {}, title), xs.length ? h('ul', {}, ...xs.map((x) => h('li', {}, factText(x)))) : h('p.small', {}, tx(I.none)));

  const draw = () => {
    const transcript = h('div.iv-log', {},
      h('p', {}, h('strong', {}, `${prose(iv.name)}: `), prose(iv.opening)),
      ...state.log.map((t) => h('div.iv-turn', {},
        h('p', { class: 'nr-turn-reporter' }, h('strong', {}, `${tx(I.you)}: `), prose(t.question)),
        h('p', {}, h('strong', {}, `${prose(iv.name)}: `), prose(t.say)),
        h('p.small', { class: t.mistake ? 'iv-bad' : 'iv-note' }, `${tx(I.what)}: ${prose(t.note)}`))));
    const parts: (HTMLElement | null)[] = [
      h('h3', {}, prose(iv.title)),
      h('p', {}, h('strong', {}, `${tx(I.person)}: `), prose(iv.person)),
      h('p', {}, prose(iv.brief)),
      transcript,
    ];
    if (!state.over) {
      parts.push(
        h('p.small', { 'aria-live': 'polite' }, `${tx(I.turns)} ${nplural(state.turnsLeft, I.question)}. ${tx(I.mood)} ${mood(iv, state, startPatience)}.`),
        h('h4', {}, tx(I.choose)),
        h('div.iv-options', {}, ...available(iv, state).map((q) => button(prose(q.text), () => {
          state = ask(iv, state, q.id);
          ids = [...ids, q.id];
          save(key, ids);
          draw();
        }))),
      );
    } else {
      const d = debriefInterview(iv, state);
      if (d.passed && !completed) { completed = true; ctx.complete(); }
      parts.push(
        h('h4', {}, tx(I.over)),
        state.walkedOut ? h('p', {}, tx(I.walked)) : null,
        h('p', { role: 'status' }, h('strong', {}, tx(d.passed ? T.passed : T.notPassed)), ' ', tx(d.passed ? I.passed : d.missing.length ? I.failed : I.tooMany)),
        h('h4', {}, tx(I.debrief)),
        list(tx(I.onRecord), d.onRecord),
        list(tx(I.background), d.background),
        list(tx(I.off), d.off),
        list(tx(I.refused), d.refused),
        d.missing.length ? h('p', {}, h('strong', {}, `${tx(I.missingNeed)}: `), d.missing.map(factText).join('; ')) : null,
        h('p.small', {}, `${tx(I.mistakes)}: ${d.mistakes}`),
        h('p', {}, prose(iv.moral)),
        button(tx(I.restart), () => { ids = []; save(key, ids); state = replayInterview(iv, ids, mode); draw(); }),
      );
    }
    root.replaceChildren(h('style', {}, CSS), ...parts.filter((x): x is HTMLElement => !!x));
  };
  draw();
  return { dispose: done };
}

const CSS = `.iv-log{border-left:3px solid var(--border,#ccc);padding-left:.75rem;margin:1rem 0}.iv-turn{margin:.5rem 0}.iv-note{color:var(--muted,#666)}.iv-bad{color:#b3412d}.iv-options{display:flex;flex-direction:column;gap:.4rem;align-items:flex-start}.iv-options button{text-align:left;white-space:normal}`;

export const interviewWidgets: WidgetReg[] = [{ id: 'news.interview', mount: mountInterview }];
