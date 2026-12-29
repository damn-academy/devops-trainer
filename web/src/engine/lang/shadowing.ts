// Shadowing (`lang.shadowing`): the learner hears a phrase with its waveform
// and karaoke transcript, loops the hard part, records the phrase and gets
// the rule layer of feedback (engine/audio/feedback.ts): pace, pauses at or
// away from the phrase boundaries, words stretched or rushed. Feedback is in
// the interface language only: Russian in the Russian interface, English in
// the English one (two languages at once read as a doubled text, review
// rounds of modules 4, 6 and 7). Without a recording a phrase counts only
// after its model was heard to the end: the button is for a learner without
// a microphone who repeats aloud, not a way to click through.

import { h } from '../../core/dom';
import { bi, fmt, lang, t, type Bi } from '../../core/i18n';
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

/** How much slower or faster the learner speaks, by speed (words a second), not by duration. */
export function tempoPercent(ratio: number, dir: 'slow' | 'fast'): number {
  return Math.round((dir === 'slow' ? 1 - 1 / ratio : 1 / ratio - 1) * 100);
}

export function commentText(c: Comment): Bi {
  switch (c.kind) {
    case 'silent': return bi('Запись почти беззвучная: проверьте, тот ли микрофон выбран, и говорите ближе к нему.', 'The recording is almost silent: check that the right microphone is selected and speak closer to it.');
    case 'too-short': return bi('Запись намного короче фразы: похоже, вы сказали только её часть. Попробуйте ещё раз целиком.', 'The recording is much shorter than the phrase: it looks like only part of it was said. Try the whole phrase again.');
    case 'mismatch': return bi('В записи не удалось узнать эту фразу: возможно, мешает шум или прозвучала другая фраза. Послушайте образец и запишите фразу ещё раз.', 'This phrase could not be recognised in the recording: there may be noise, or another sentence was said. Listen to the model and record the phrase again.');
    case 'tempo': return c.dir === 'slow'
      ? bi(`Вы говорите примерно на ${tempoPercent(c.ratio, 'slow')}% медленнее диктора. На первых попытках это нормально: сначала сократите паузы между словами, потом ускоряйтесь.`, `You speak about ${tempoPercent(c.ratio, 'slow')}% slower than the speaker. That is normal at first: shorten the gaps between words first, then speed up.`)
      : bi(`Вы говорите примерно на ${tempoPercent(c.ratio, 'fast')}% быстрее диктора. Чуть замедлитесь, чтобы слова не сливались.`, `You speak about ${tempoPercent(c.ratio, 'fast')}% faster than the speaker. Slow down a little so the words stay clear.`);
    case 'tempo-ok': return bi('Ваш темп близок к темпу диктора, и это хорошая основа.', 'Your pace is close to the speaker’s, which is a good base.');
    case 'whole': return bi('Вы произнесли фразу целиком, и запись получилась разборчивой.', 'You said the whole phrase, and the recording is clear.');
    case 'pause-inside': return bi(`Между ${c.word} и ${c.next} вышла пауза в ${c.ms} мс, а эти слова входят в одну смысловую группу: попробуйте сказать их слитно.`, `There is a ${c.ms} ms pause between “${c.word}” and “${c.next}”, which belong to one chunk: try saying them together.`);
    case 'pause-in-word': return bi(`Посреди слова ${c.word} вышла пауза в ${c.ms} мс: повторите его сначала по слогам, а потом целиком.`, `There is a ${c.ms} ms pause in the middle of “${c.word}”: practise it in syllables first, then as a whole.`);
    case 'pause-missed': return bi(`После ${c.word} диктор делает паузу, а у вас её нет. Такая пауза на границе смысловых групп помогает слушателю понять фразу.`, `The speaker pauses after “${c.word}” and you do not. A pause at the boundary between chunks helps the listener follow.`);
    case 'stretched': return bi(`Слово ${c.word} звучит заметно дольше остальных: похоже, на нём вы задержались. Повторите его отдельно два-три раза.`, `“${c.word}” is much longer than your other words: you may have lingered on it. Say it on its own two or three times.`);
    case 'rushed': return bi(`Слово ${c.word} прозвучало слишком коротко для темпа фразы: произнесите его чуть отчётливее.`, `“${c.word}” came out too short for the pace of the phrase: say it a little more clearly.`);
    case 'all-clear': return bi('Темп и паузы совпадают с дикторскими, ни одно слово не растянуто и не проглочено.', 'Your pace and pauses match the speaker’s, and no word is stretched or swallowed.');
    case 'chunking-ok': return bi('Паузы стоят там же, где у диктора: вы делите фразу на смысловые группы.', 'Your pauses are where the speaker’s are: you split the phrase into chunks.');
  }
}

export function mountShadowing(el: HTMLElement, p: ShadowingProps, ctx: WidgetCtx): Mounted {
  const key = `lang.shadowing.${ctx.lessonId}.${ctx.sectionId}`;
  let index = Math.min(loadDraft(key, 0), p.items.length - 1);
  const done = new Set<number>(loadDraft<number[]>(`${key}.done`, []));
  // A return opens the first phrase not done yet, not the last one that was counted (persona Artem, round of module 9).
  if (done.has(index)) { const open = p.items.findIndex((_, k) => k > index && !done.has(k)); const any = p.items.findIndex((_, k) => !done.has(k)); index = open >= 0 ? open : any >= 0 ? any : index; }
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

  const say = (b: Bi) => h('li', lang() === 'ru' ? {} : { lang: 'en' }, t(b));

  const report = (r: ShadowReport): HTMLElement => {
    const max = Math.max(1.6, ...r.words.map((w) => w.relative));
    return h('div.lang-report', {},
      r.words.length ? h('p', {}, t(fmt(S.tempoLine, { model: Math.round(r.wpmModel), learner: Math.round(r.wpmLearner) }))) : null,
      r.words.length ? h('p.small.muted', {}, t(S.wordsTitle)) : null,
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
      index > 0 ? h('button.btn.ghost', { type: 'button', onclick: () => go(index - 1) }, '←') : null,
      index < p.items.length - 1 ? h('button.btn', { type: 'button', onclick: () => go(index + 1) }, t(S.next)) : null);
    const counter = h('p.small.muted');
    // One dot per phrase, ticked when it counts: the learner sees which phrases are left and goes to any of them.
    const dots = h('div.lang-dots', { role: 'group', 'aria-label': t(S.phrasesNav) });
    const go = (k: number) => { index = k; saveDraft(key, index); draw(); body.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    const showCount = () => {
      counter.textContent = `${t(fmt(S.phrase, { n: index + 1, total: p.items.length }))} · ${t(fmt(S.phrasesDone, { n: done.size, total: p.items.length }))}`;
      dots.replaceChildren(...p.items.map((_, k) => h('button.btn.ghost.small.lang-dot', { type: 'button', 'aria-current': k === index ? 'step' : undefined, 'aria-label': t(fmt(S.phrase, { n: k + 1, total: p.items.length })), onclick: () => go(k) }, done.has(k) ? `✓${k + 1}` : `${k + 1}`)));
    };
    showCount();
    const status = h('p.small', { 'aria-live': 'polite' }, done.has(index) ? t(S.phraseDone) : t(S.noMicAfterListen));
    // Always available: a learner without a microphone, or in a noisy car, repeats aloud and moves on.
    // It opens once the model of this phrase was played to the end, so the phrase was heard before it is counted as repeated.
    const fallback = h('button.btn', { type: 'button', disabled: true, onclick: () => {
      finish(index); fallback.disabled = true; showCount();
      status.textContent = t(done.size === p.items.length ? S.shadowSaidAll : S.phraseDone);
      // The learner moves on with "Next" or a dot: the phrase does not switch by itself, so nothing is skipped by a second press.
    } }, t(S.noMic)) as HTMLButtonElement;
    body.replaceChildren(counter, dots, playerHost, recHost, h('div.tr-actions', {}, fallback), status, out, nav);
    player = mountPlayer(playerHost, { course: p.course, clip: item.clip, transcript: 'shown', onEnded: () => {
      if (done.has(index)) return;
      fallback.disabled = false;
      if (!status.textContent || status.textContent === t(S.noMicAfterListen)) status.textContent = t(S.noMicReady);
    } });
    if (!models.has(item.clip)) {
      const model = decodeTo16k(clipUrl(p.course, item.clip, 'opus'));
      // Awaited only when a take is analysed: a failed download must not surface before that as an unhandled rejection.
      model.catch(() => undefined);
      models.set(item.clip, model);
    }
    rec = mountRecorderUi(recHost, {
      key: `${ctx.lessonId}/${ctx.sectionId}/${item.clip}`,
      maxSeconds: 15,
      onTake: async (samples) => {
        out.replaceChildren(h('p.small.muted', {}, t(S.analysing)));
        try {
          const [model, side] = await Promise.all([models.get(item.clip)!, player!.ready]);
          const r = compareReadAloud(model, side.words, samples);
          out.replaceChildren(report(r));
          ctx.record({ kind: 'x.lang.shadow', clip: item.clip, tempo: Number(r.tempo.toFixed(2)), comments: r.comments.map((c) => c.kind) });
          if (r.words.length) { finish(index); showCount(); status.textContent = t(S.phraseDone); }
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
