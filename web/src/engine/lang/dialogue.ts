// A situational dialogue drill (`lang.dialogue`) in three steps, so that the
// phrases of a typical situation come without translating in the head:
// 1) listen to the whole dialogue and repeat the learner's character's lines
//    (each can be recorded and played back);
// 2) answer the partner's lines with prompts that fade over three rounds:
//    the key words, then the first letters, then only the partner's line;
//    a reply is checked by its meaning units (the structures the module
//    trains), not by the exact words;
// 3) a free role-play of the same situation with the AI, which varies its
//    lines each time (engine/trainers scenario role-play).

import { h } from '../../core/dom';
import { fmt, t, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { mountPlayer, type Player } from '../audio/player';
import { mountRecorderUi, type RecorderUi } from '../audio/recorder-ui';
import type { Scenario } from '../trainers/scenario';
import { mountScenario } from '../trainers/scenario-widget';
import { loadDraft, saveDraft } from '../trainers/storage';
import { checkReply, fadePrompt, type ReplyUnit } from './grade';
import { S } from './strings';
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
}

export function mountDialogue(el: HTMLElement, p: DialogueProps, ctx: WidgetCtx): Mounted {
  const key = `lang.dialogue.${ctx.lessonId}.${ctx.sectionId}`;
  const state = loadDraft<{ step: number; round: number; solved: number[] }>(key, { step: 1, round: 0, solved: [] });
  const mounts: Mounted[] = [];
  const save = () => saveDraft(key, state);
  const step1 = h('section.lang-step'), step2 = h('section.lang-step'), step3 = h('section.lang-step');
  const root = h('section.lang-trainer.lang-dialogue', {}, step1, step2, step3);
  el.append(root);
  const learnerLines = p.lines.map((l, i) => ({ l, i })).filter((x) => x.l.speaker === p.learner);

  const drawStep1 = () => {
    const rows = p.lines.map((l) => {
      const host = h('div.lang-dl-player');
      const recHost = h('div.lang-dl-rec');
      const row = h(`div.lang-dl-line.lang-dl-${l.speaker === p.learner ? 'me' : 'them'}`, {},
        h('span.lang-dl-who', {}, t(p.speakers[l.speaker] ?? l.speaker)), host, h('p.lang-dl-text', { lang: 'en' }, l.text), recHost);
      mounts.push(mountPlayer(host, { course: p.course, clip: l.clip, transcript: 'none', compact: true }));
      if (l.speaker === p.learner) mounts.push(mountRecorderUi(recHost, { key: `${ctx.lessonId}/${ctx.sectionId}/${l.clip}`, maxSeconds: 12 }));
      return row;
    });
    const doneBtn = h('button.btn.primary', { type: 'button', disabled: state.step > 1 }, t(S.listenDone)) as HTMLButtonElement;
    doneBtn.addEventListener('click', () => { state.step = Math.max(state.step, 2); save(); doneBtn.disabled = true; drawStep2(); step2.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    step1.replaceChildren(h('h4', {}, t(S.stepListen)), h('p.task-guide', {}, t(S.listenHow)), ...rows, doneBtn);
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
      if (solved.has(i)) { out.className = 'lang-feedback lang-good'; out.append(t(S.replyOk)); input.disabled = true; check.disabled = true; }
      check.addEventListener('click', () => {
        const r = checkReply(input.value, l.units ?? []);
        out.className = `lang-feedback ${r.ok ? 'lang-good' : 'lang-bad'}`;
        out.replaceChildren(
          r.ok ? t(S.replyOk) : t(fmt(S.missingUnits, { list: r.missing.map((u) => u.label).join('; ') })),
          ' ', h('span.small.muted', {}, `${t(S.model)}: `), h('span.small', { lang: 'en' }, l.text),
        );
        ctx.record({ kind: 'x.lang.reply', clip: l.clip, round, ok: r.ok });
        if (r.ok) {
          solved.add(i); state.solved = [...solved]; save(); input.disabled = true; check.disabled = true;
          if (learnerLines.every((x) => solved.has(x.i))) {
            if (state.round < 2) { state.round++; state.solved = []; save(); setTimeout(drawStep2, 900); out.append(h('p', {}, t(S.roundDone))); }
            else { state.step = 3; save(); out.append(h('p', {}, t(S.drillDone))); drawStep3(); }
          }
        }
      });
      return h('div.lang-dl-turn', {},
        before ? h('div.lang-dl-line.lang-dl-them', {}, h('span.lang-dl-who', {}, t(p.speakers[before.speaker] ?? before.speaker)), host, round < 2 ? h('p.lang-dl-text', { lang: 'en' }, before.text) : null) : null,
        h('div.lang-dl-line.lang-dl-me', {}, h('span.lang-dl-who', {}, t(p.speakers[p.learner])),
          prompt ? h('p.lang-dl-prompt', { lang: 'en' }, prompt) : null, input, check, out));
    });
    step2.replaceChildren(h('h4', {}, t(S.stepAnswer)), h('p.small.muted', {}, t(fmt(S.round, { n: round + 1 }))), h('p.small', {}, t(S.roundHints[round])), ...items);
  };

  let scenarioMount: Mounted | null = null;
  const drawStep3 = () => {
    scenarioMount?.dispose();
    if (state.step < 3) { step3.replaceChildren(h('h4.muted', {}, t(S.stepFree))); return; }
    const host = h('div');
    step3.replaceChildren(h('h4', {}, t(S.stepFree)), host);
    scenarioMount = mountScenario(host, p.scenario, ctx);
  };

  drawStep1();
  drawStep2();
  drawStep3();
  return {
    dispose: () => { mounts.forEach((m) => m.dispose()); step2Players.forEach((m) => m.dispose()); scenarioMount?.dispose(); root.remove(); },
    describe: () => `Dialogue drill: step ${state.step}, round ${state.round + 1}`,
  };
}
