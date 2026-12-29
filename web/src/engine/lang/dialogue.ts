// A situational dialogue drill (`lang.dialogue`) in three steps, so that the
// phrases of a typical situation come without translating in the head:
// 1) listen to the whole dialogue and repeat the learner's character's lines
//    (each can be recorded and played back);
// 2) answer the partner's lines with prompts that fade over three rounds:
//    the key words, then the first letters, then only the partner's line;
//    a reply is checked by its meaning units (the structures the module
//    trains, as grammar patterns), not by the exact words; the round without
//    prompts opens the free conversation, so the phrases come without help
//    before the learner talks freely (the plan's "to automaticity"); after the
//    first round the learner may still skip to the conversation;
// 3) a free role-play of the same situation with the AI, which varies its
//    lines each time (engine/trainers scenario role-play).

import { h } from '../../core/dom';
import { fmt, t, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { clipUrl } from '../audio/clip';
import { mountPlayer, type Player } from '../audio/player';
import { mountRecorderUi, type RecorderUi } from '../audio/recorder-ui';
import type { Scenario } from '../trainers/scenario';
import { mountScenario } from '../trainers/scenario-widget';
import { loadDraft, saveDraft } from '../trainers/storage';
import { checkReply, fadePrompt, type ReplyUnit, type TenseWatch } from './grade';
import { S } from './strings';
import { attachGloss, closeGloss, glossWords } from './gloss';
import './lang.css';

export interface DialogueLine {
  clip: string;
  speaker: string;
  text: string;
  /** For the learner's lines: key words of round 1 and the meaning units every reply must contain. */
  keys?: string[];
  units?: ReplyUnit[];
}

export interface DialogueProps {
  course: string;
  /** Display names by speaker id. */
  speakers: Record<string, string | Bi>;
  /** The speaker the learner plays. */
  learner: string;
  /** The lines in order, each with its own clip. */
  lines: DialogueLine[];
  scenario: Scenario;
  /** The tense slip to watch for in the replies (grade.ts): `past` by default. */
  watch?: TenseWatch;
}

/** A list ending in a question (Can I just add something?) needs no full stop after it: "something?." reads as a typo. */
export function unitsLine(line: string): string {
  return line.replace(/([?!])\.(\s|$)/g, '$1$2');
}

/**
 * Whether a reply answers this line: at least one content word of the line's
 * keys (by its first letters, so miss and missed both count). Lines without
 * keys accept any reply.
 */
export function onTopic(reply: string, keys: readonly string[]): boolean {
  const stop = new Set(['the', 'and', 'that', 'this', 'with', 'from', 'have', 'would', 'could', 'were', 'what', 'your', 'about', 'there', 'their', 'course', 'really']);
  const words = keys.flatMap((k) => k.toLowerCase().replace(/[’']/g, "'").split(/[^a-z']+/)).filter((w) => w.length > 3 && !stop.has(w) && !w.includes("'"));
  if (!words.length) return true;
  const said = reply.toLowerCase().split(/[^a-z']+/).filter((w) => w.length > 2);
  return words.some((w) => said.some((x) => x.slice(0, 4) === w.slice(0, 4)));
}

export function mountDialogue(el: HTMLElement, p: DialogueProps, ctx: WidgetCtx): Mounted {
  const key = `lang.dialogue.${ctx.lessonId}.${ctx.sectionId}`;
  const state = loadDraft<{ step: number; round: number; solved: number[]; rounds?: number }>(key, { step: 1, round: 0, solved: [], rounds: 0 });
  const mounts: Mounted[] = [];
  const save = () => saveDraft(key, state);
  const step1 = h('section.lang-step'), step2 = h('section.lang-step'), step3 = h('section.lang-step');
  const root = h('section.lang-trainer.lang-dialogue', {}, step1, step2, step3);
  el.append(root);
  const detachGloss = attachGloss(root, { course: p.course });
  const learnerLines = p.lines.map((l, i) => ({ l, i })).filter((x) => x.l.speaker === p.learner);

  const drawStep1 = () => {
    const rows = p.lines.map((l) => {
      const host = h('div.lang-dl-player');
      const recHost = h('div.lang-dl-rec');
      const row = h(`div.lang-dl-line.lang-dl-${l.speaker === p.learner ? 'me' : 'them'}`, {},
        h('span.lang-dl-who', {}, t(p.speakers[l.speaker] ?? l.speaker)), host, h('p.lang-dl-text', { lang: 'en' }, ...glossWords(l.text)), recHost);
      mounts.push(mountPlayer(host, { course: p.course, clip: l.clip, transcript: 'none', compact: true }));
      if (l.speaker === p.learner) mounts.push(mountRecorderUi(recHost, { key: `${ctx.lessonId}/${ctx.sectionId}/${l.clip}`, maxSeconds: 12 }));
      return row;
    });
    // The whole dialogue in a row, with a pause after each of the learner's lines to repeat it.
    let chain: HTMLAudioElement | null = null;
    const allBtn = h('button.btn', { type: 'button' }, t(S.listenAll)) as HTMLButtonElement;
    const playFrom = (k: number) => {
      if (k >= p.lines.length) { chain = null; allBtn.textContent = t(S.listenAll); return; }
      chain = new Audio(clipUrl(p.course, p.lines[k].clip, 'opus'));
      chain.addEventListener('ended', () => {
        const wait = p.lines[k].speaker === p.learner ? Math.max(1500, (chain?.duration ?? 2) * 1000 + 800) : 400;
        setTimeout(() => { if (chain) playFrom(k + 1); }, wait);
      });
      void chain.play().catch(() => { chain = null; allBtn.textContent = t(S.listenAll); });
    };
    allBtn.addEventListener('click', () => {
      if (chain) { chain.pause(); chain = null; allBtn.textContent = t(S.listenAll); return; }
      allBtn.textContent = t(S.listenStop);
      playFrom(0);
    });
    mounts.push({ dispose: () => { chain?.pause(); chain = null; }, describe: () => 'listen all' });
    const doneBtn = h('button.btn.primary', { type: 'button', disabled: state.step > 1 }, t(S.listenDone)) as HTMLButtonElement;
    doneBtn.addEventListener('click', () => { state.step = Math.max(state.step, 2); save(); doneBtn.disabled = true; drawStep2(); step2.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    step1.replaceChildren(h('h4', {}, t(S.stepListen)), h('p.task-guide', {}, t(S.listenHow), ' ', t(S.glossHint)), h('div.tr-actions', {}, allBtn), ...rows, doneBtn);
  };

  let step2Players: (Player | RecorderUi)[] = [];
  const drawStep2 = () => {
    step2Players.forEach((m) => m.dispose());
    step2Players = [];
    if (state.step < 2) { step2.replaceChildren(h('h4.muted', {}, t(S.stepAnswer))); return; }
    const round = Math.min(state.round, 2);
    const solved = new Set(state.solved);
    const items = learnerLines.map(({ l, i }) => {
      const before = p.lines[i - 1];
      const host = h('div');
      if (before) step2Players.push(mountPlayer(host, { course: p.course, clip: before.clip, transcript: 'none', compact: true }));
      const prompt = fadePrompt(l.text, l.keys ?? [], round);
      const input = h('textarea.lang-input', { rows: 2, lang: 'en', spellcheck: 'false', 'aria-label': t(S.yourReply) }) as HTMLTextAreaElement;
      const out = h('div.lang-feedback', { 'aria-live': 'polite' });
      const check = h('button.btn', { type: 'button' }, t(S.check)) as HTMLButtonElement;
      // A reply typed but not checked survives a reload or a closed tab.
      const typedKey = `${key}.typed.${round}.${i}`;
      // An accepted reply comes back with its text: a return showed «Ответ подходит» over an empty field (persona Kamila, round of module 8).
      input.value = loadDraft<string>(typedKey, '');
      const syncCheck = () => { if (!solved.has(i)) check.disabled = !input.value.trim(); };
      input.addEventListener('input', () => { saveDraft(typedKey, input.value); syncCheck(); });
      syncCheck();
      if (solved.has(i)) { out.className = 'lang-feedback lang-good'; out.append(t(S.replyOk)); input.disabled = true; check.disabled = true; }
      const accept = (override: boolean) => {
        solved.add(i); state.solved = [...solved]; save(); input.disabled = true; check.disabled = true;
        if (override) ctx.record({ kind: 'x.lang.reply.override', clip: l.clip, round, text: input.value.slice(0, 300) });
        if (learnerLines.every((x) => solved.has(x.i))) {
          state.rounds = (state.rounds ?? 0) + 1;
          const opens = state.step < 3 && round >= 2;
          if (round >= 2) state.step = 3;
          save();
          // The message goes under the last reply, next to the round buttons, not into the card of this line.
          roundMsg.replaceChildren(h('p.lang-good', {}, t(opens ? S.lastRoundDone : round < 2 ? S.roundDoneNext : S.roundDone)));
          drawStep3();
          drawRoundNav();
        }
      };
      // How many times this line was checked: "my answer is right too" appears only from the second try, after the learner has tried to fix it.
      let tries = 0;
      check.addEventListener('click', () => {
        tries++;
        const r0 = checkReply(input.value, l.units ?? [], p.watch ?? 'past');
        // The grammar is right but the reply is about something else: none of the line's content words is there.
        const offTopic = r0.ok && !onTopic(input.value, l.keys ?? []);
        const r = offTopic ? { ...r0, ok: false as const, missing: [], near: false } : r0;
        const label = (u: ReplyUnit) => (typeof u.label === 'string' ? u.label : t(u.label));
        out.className = `lang-feedback ${r.ok ? 'lang-good' : r.near ? 'lang-near' : 'lang-bad'}`;
        const why = r.ok ? t(S.replyOk)
          : offTopic ? t(S.offTopic)
          : r.bareVerb ? t(fmt(S.bareVerb, { verb: r.bareVerb }))
          : r.presentFor ? t(fmt(S.presentFor, { phrase: r.presentFor }))
          : r.sinceLength ? t(fmt(S.sinceLength, { phrase: r.sinceLength }))
          : r.perfectDated ? t(fmt(S.perfectDated, { phrase: r.perfectDated }))
          : r.missingBe ? t(fmt(S.missingBe, { phrase: r.missingBe }))
          : r.conditional ? t(fmt(S[r.conditional.kind], { phrase: r.conditional.phrase }))
          : r.reported ? t(fmt(S[r.reported.kind], { phrase: r.reported.phrase }))
          : r.deduction ? t(fmt(S[r.deduction.kind], { phrase: r.deduction.phrase }))
          : r.relative ? t(fmt(S[r.relative.kind], { phrase: r.relative.phrase }))
          : r.pattern ? t(fmt(S[r.pattern.kind], { phrase: r.pattern.phrase }))
          : r.articles ? t(fmt(S[r.articles.kind], { phrase: r.articles.phrase }))
          : r.opinion ? t(fmt(S[r.opinion.kind], { phrase: r.opinion.phrase }))
          : unitsLine(t(fmt(r.near ? S.nearUnits : S.missingUnits, { list: r.missing.map(label).join('; ') })));
        const knownMistake = !r.ok && Boolean(r.bareVerb || r.presentFor || r.sinceLength || r.perfectDated || r.missingBe || r.conditional || r.reported || r.deduction || r.relative || r.pattern || r.articles || r.opinion);
        // A reply about something else is never accepted by the learner's own word: the grammar alone does not answer the line.
        const mine = r.ok || knownMistake || offTopic || tries < 2 ? null : h('button.btn.ghost.small', { type: 'button', onclick: () => { out.className = 'lang-feedback lang-good'; out.replaceChildren(t(S.replyMine)); accept(true); } }, t(S.mineToo));
        out.replaceChildren(why, ' ', h('span.small.muted', {}, `${t(S.model)}: `), h('span.small', { lang: 'en' }, l.text), mine ? h('div', {}, mine) : '');
        ctx.record({ kind: 'x.lang.reply', clip: l.clip, round, ok: r.ok });
        if (r.ok) accept(false);
      });
      return h('div.lang-dl-turn', {},
        before ? h('div.lang-dl-line.lang-dl-them', {}, h('span.lang-dl-who', {}, t(p.speakers[before.speaker] ?? before.speaker)), host, round < 2 ? h('p.lang-dl-text', { lang: 'en' }, before.text) : h('details.lang-dl-hidden', {}, h('summary.small.muted', {}, t(S.showLine)), h('p.lang-dl-text', { lang: 'en' }, before.text))) : null,
        h('div.lang-dl-line.lang-dl-me', {}, h('span.lang-dl-who', {}, t(p.speakers[p.learner])),
          prompt ? h('p.lang-dl-prompt', { lang: 'en' }, prompt) : null, input, check, out));
    });
    step2.replaceChildren(h('h4', {}, t(S.stepAnswer)), h('p.task-guide', {}, t(S.answerHow)), h('p.small.muted', {}, t(fmt(S.round, { n: round + 1 }))), h('p.small', {}, t(S.roundHints[round])), ...items, roundNav);
    drawRoundNav();
  };

  // Under the replies: the next round with fewer prompts, or straight to the conversation.
  const roundMsg = h('div', { 'aria-live': 'polite' });
  const roundNav = h('div');
  const drawRoundNav = () => {
    const finished = learnerLines.every((x) => state.solved.includes(x.i));
    if (!finished) roundMsg.replaceChildren();
    roundNav.replaceChildren(roundMsg, h('div.tr-actions', {},
      ...[
        finished && state.round < 2 ? h('button.btn.primary', { type: 'button', onclick: () => { state.round++; state.solved = []; save(); drawStep2(); } }, t(S.nextRound)) : null,
        state.step < 3 && (state.rounds ?? 0) >= 1 ? h('button.btn.ghost', { type: 'button', onclick: () => { state.step = 3; save(); drawStep3(); drawRoundNav(); step3.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, t(S.skipToTalk)) : null,
      ].filter((x): x is HTMLElement => x !== null),
    ));
  };

  let scenarioMount: Mounted | null = null;
  const drawStep3 = () => {
    scenarioMount?.dispose();
    if (state.step < 3) { step3.replaceChildren(h('h4.muted', {}, t(S.stepFree))); return; }
    const host = h('div');
    step3.replaceChildren(h('h4', {}, t(S.stepFree)), host);
    // The drill's slips are the ones the scripted partner's notes look for when no AI is connected.
    scenarioMount = mountScenario(host, p.scenario.watch ? p.scenario : { ...p.scenario, watch: p.watch ?? 'past' }, ctx);
  };

  drawStep1();
  drawStep2();
  drawStep3();
  // Opened again in the middle: once the lesson has scrolled to this drill, go on to the step the learner was on.
  const resume = state.step >= 2 ? window.setTimeout(() => {
    const r = root.getBoundingClientRect();
    if (!root.isConnected || r.bottom < 0 || r.top > window.innerHeight) return;
    (state.step >= 3 ? step3 : step2).scrollIntoView({ block: 'start' });
  }, 700) : 0;
  return {
    dispose: () => { detachGloss(); closeGloss(); window.clearTimeout(resume); mounts.forEach((m) => m.dispose()); step2Players.forEach((m) => m.dispose()); scenarioMount?.dispose(); root.remove(); },
    describe: () => `Dialogue drill: step ${state.step}, round ${state.round + 1}`,
  };
}
