// Shadowing (`lang.shadowing`): the learner hears a phrase with its waveform
// and karaoke transcript, loops the hard part, records the phrase and gets
// the rule layer of feedback (engine/audio/feedback.ts): pace, pauses at or
// away from the phrase boundaries, words stretched or rushed. Feedback is in
// the classroom language of the level (core/instruction.ts): at B1 English
// with a Russian gloss for the learner with the Russian interface.

import { h } from '../../core/dom';
import { bi, fmt, lang, t, type Bi } from '../../core/i18n';
import { instructionPlan } from '../../core/instruction';
import type { Cefr, Mounted, WidgetCtx } from '../../core/types';
import { clipUrl } from '../audio/clip';
import { compareReadAloud, type Comment, type ShadowReport } from '../audio/feedback';
import { mountPlayer, type Player } from '../audio/player';
import { decodeTo16k } from '../audio/recorder';
import { mountRecorderUi, type RecorderUi } from '../audio/recorder-ui';
import { loadDraft, saveDraft } from '../trainers/storage';
import { S } from './strings';
import './lang.css';

export interface ShadowingProps {
  course: string;
  cefr: Cefr;
  items: { clip: string }[];
}

// RU-DRAFT: the Russian halves below are an agent's draft waiting for the owner's rewrite.
export function commentText(c: Comment): Bi {
  const pct = (x: number) => Math.round(Math.abs(x - 1) * 100);
  switch (c.kind) {
    case 'silent': return bi('Запись почти беззвучная: проверьте, тот ли микрофон выбран, и говорите ближе к нему.', 'The recording is almost silent: check that the right microphone is selected and speak closer to it.');
    case 'too-short': return bi('Запись намного короче фразы: похоже, прозвучала только её часть.', 'The recording is much shorter than the phrase: it looks like only part of it was said.');
    case 'tempo': return c.dir === 'slow'
      ? bi(`Вы говорите на ${pct(c.ratio)}% медленнее диктора. Сначала сократите паузы, потом ускоряйтесь.`, `You speak ${pct(c.ratio)}% slower than the speaker. Shorten the pauses first, then speed up.`)
      : bi(`Вы говорите на ${pct(c.ratio)}% быстрее диктора; замедлитесь, чтобы слова не сливались.`, `You speak ${pct(c.ratio)}% faster than the speaker; slow down so the words stay clear.`);
    case 'pause-inside': return bi(`Пауза ${c.ms} мс между «${c.word}» и «${c.next}» разрывает одну смысловую группу. Скажите их вместе.`, `A ${c.ms} ms pause between “${c.word}” and “${c.next}” breaks one chunk. Say them together.`);
    case 'pause-in-word': return bi(`Пауза ${c.ms} мс посреди слова «${c.word}»: повторите слово по слогам, потом целиком.`, `A ${c.ms} ms pause in the middle of “${c.word}”: practise the word in syllables, then as a whole.`);
    case 'pause-missed': return bi(`После «${c.word}» диктор делает паузу, а вы нет. Пауза на границе помогает слушателю.`, `The speaker pauses after “${c.word}” and you do not. A pause at the boundary helps the listener.`);
    case 'stretched': return bi(`Слово «${c.word}» звучит заметно дольше остальных: возможно, вы на нём споткнулись.`, `“${c.word}” is much longer than your other words: you may have hesitated on it.`);
    case 'rushed': return bi(`Слово «${c.word}» проглочено: оно короче, чем требует темп фразы.`, `“${c.word}” is swallowed: it is shorter than the pace of the phrase needs.`);
    case 'all-clear': return bi('Темп и паузы совпадают с дикторскими, ни одно слово не растянуто и не проглочено.', 'Your pace and pauses match the speaker’s, and no word is stretched or swallowed.');
    case 'chunking-ok': return bi('Паузы стоят там же, где у диктора: вы делите фразу на смысловые группы.', 'Your pauses are where the speaker’s are: you split the phrase into chunks.');
  }
}

export function mountShadowing(el: HTMLElement, p: ShadowingProps, ctx: WidgetCtx): Mounted {
  const key = `lang.shadowing.${ctx.lessonId}.${ctx.sectionId}`;
  const plan = instructionPlan(p.cefr, lang());
  let index = Math.min(loadDraft(key, 0), p.items.length - 1);
  const done = new Set<number>(loadDraft<number[]>(`${key}.done`, []));
  let player: Player | null = null;
  let rec: RecorderUi | null = null;
  const models = new Map<string, Promise<Float32Array>>();
  const body = h('div.lang-card');
  const root = h('section.lang-trainer', {}, h('p.task-guide', {}, t(S.shadowHow)), body);
  el.append(root);

  const finish = (i: number) => {
    done.add(i);
    saveDraft(`${key}.done`, [...done]);
    if (done.size === p.items.length) ctx.complete();
  };

  const say = (b: Bi) => plan.feedback === 'en-gloss'
    ? h('li', {}, h('span', { lang: 'en' }, b.en), h('span.lang-gloss', {}, b.ru))
    : h('li', plan.feedback === 'ru' ? {} : { lang: 'en' }, plan.feedback === 'ru' ? b.ru : b.en);

  const report = (r: ShadowReport): HTMLElement => {
    const max = Math.max(1.6, ...r.words.map((w) => w.relative));
    return h('div.lang-report', {},
      r.words.length ? h('p', {}, t(fmt(S.tempoLine, { model: Math.round(r.wpmModel), learner: Math.round(r.wpmLearner) }))) : null,
      r.words.length ? h('div.lang-bars', { role: 'img', 'aria-label': t(S.wordsTitle) },
        ...r.words.map((w, i) => h('span.lang-bar', { class: w.relative > 1.9 ? 'long' : w.relative < 0.45 && w.model >= 0.12 ? 'short' : '', title: `${w.w}: ×${w.relative.toFixed(2)}` },
          h('span.lang-bar-fill', { style: `height:${Math.round((Math.min(w.relative, max) / max) * 100)}%` }),
          h('span.lang-bar-w', { lang: 'en' }, w.w.replace(/[^\p{L}'’-]/gu, '')),
          r.pauses.some((x) => x.after === i) ? h('span.lang-pause', { class: r.pauses.find((x) => x.after === i)!.kind, title: `${r.pauses.find((x) => x.after === i)!.ms} ms` }, '‖') : null))) : null,
      h('ul.lang-comments', {}, ...r.comments.map((c) => say(commentText(c)))),
    );
  };

  const draw = () => {
    player?.dispose();
    rec?.dispose();
    const item = p.items[index];
    const playerHost = h('div'), recHost = h('div'), out = h('div', { 'aria-live': 'polite' });
    const nav = h('div.tr-actions', {},
      index > 0 ? h('button.btn.ghost', { type: 'button', onclick: () => { index--; saveDraft(key, index); draw(); } }, '←') : null,
      index < p.items.length - 1 ? h('button.btn', { type: 'button', onclick: () => { index++; saveDraft(key, index); draw(); } }, t(S.next)) : null);
    const fallback = h('button.btn.ghost', { type: 'button', hidden: true, onclick: () => { finish(index); fallback.disabled = true; } }, t(S.noMic)) as HTMLButtonElement;
    body.replaceChildren(h('p.small.muted', {}, t(fmt(S.phrase, { n: index + 1, total: p.items.length }))), playerHost, recHost, fallback, out, nav);
    player = mountPlayer(playerHost, { course: p.course, clip: item.clip, transcript: 'shown' });
    if (!models.has(item.clip)) models.set(item.clip, decodeTo16k(clipUrl(p.course, item.clip, 'opus')));
    rec = mountRecorderUi(recHost, {
      key: `${ctx.lessonId}/${ctx.sectionId}/${item.clip}`,
      maxSeconds: 15,
      onUnavailable: () => { fallback.hidden = false; },
      onTake: async (samples) => {
        out.replaceChildren(h('p.small.muted', {}, t(S.analysing)));
        try {
          const [model, side] = await Promise.all([models.get(item.clip)!, player!.ready]);
          const r = compareReadAloud(model, side.words, samples);
          out.replaceChildren(report(r));
          ctx.record({ kind: 'x.lang.shadow', clip: item.clip, tempo: Number(r.tempo.toFixed(2)), comments: r.comments.map((c) => c.kind) });
          if (r.words.length) finish(index);
          if (done.size === p.items.length) out.append(h('p.lang-good', {}, t(S.shadowAll)));
        } catch (e) {
          out.replaceChildren(h('p.err', {}, (e as Error).message));
        }
      },
    });
  };
  draw();
  return { dispose: () => { player?.dispose(); rec?.dispose(); root.remove(); }, describe: () => `Shadowing ${index + 1}/${p.items.length}` };
}
