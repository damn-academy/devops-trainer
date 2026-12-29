// The vocabulary review of a lesson (`lang.vocab`). Mounting it puts the
// lesson's words into the learner's dictionary (`x.lex.add`); then the
// widget shows the cards due today, one direction of each word per session:
// recognition first, production after the word was recognised once,
// listening after it was produced once. Answers are graded automatically and
// rated for FSRS (engine/lang/lexicon.ts).

import { h } from '../../core/dom';
import { fmt, lang, t } from '../../core/i18n';
import type { Lesson, Mounted, WidgetCtx } from '../../core/types';
import { store } from '../../core/store';
import { mountPlayer, type Player } from '../audio/player';
import { shuffle } from '../quiz/shuffle';
import { checkTyped } from './grade';
import { buildLexCards, cardKey, daysUntil, dueLexCardsOf, synonyms, gapExample, gapForm, gradedToday, LEX_ADD, LEX_GRADE, lexRating, type LexCard, type LexItem } from './lexicon';
import { S } from './strings';
import './lang.css';

export interface VocabProps {
  course: string;
  items: LexItem[];
  /** Cards per session. */
  max?: number;
  /** Put the items into the dictionary on mount (a lesson does; the Review page only shows words already added). */
  add?: boolean;
}

/** «через 1 день», «через 3 дня», «через 5 дней» and the English plural. */
export function inDays(n: number): string {
  if (lang() === 'en') return n === 1 ? 'in 1 day' : `in ${n} days`;
  const m10 = n % 10, m100 = n % 100;
  const w = m10 === 1 && m100 !== 11 ? 'день' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'дня' : 'дней';
  return `через ${n} ${w}`;
}

export function mountVocab(el: HTMLElement, p: VocabProps, ctx: WidgetCtx): Mounted {
  const byId = new Map(p.items.map((x) => [x.id, x]));
  // Add the lesson's words that are not in the dictionary yet.
  const added = new Set(store.log.filter((e) => e.kind === LEX_ADD).map((e) => (e as unknown as { item: string }).item));
  if (p.add !== false) for (const it of p.items) if (!added.has(it.id)) ctx.record({ kind: LEX_ADD, item: it.id, source: ctx.lessonId ?? '' });

  let queue: LexCard[] = [];
  let pos = 0;
  const retried = new Set<string>();
  let player: Player | null = null;
  const head = h('p.small.muted');
  const card = h('div.lang-card.lang-vocab-card', { 'aria-live': 'polite' });
  const list = h('details.lang-dict', {}, h('summary', {}, t(S.dictionary)));
  const root = h('section.lang-trainer', {}, head, card, list);
  el.append(root);

  const cards = () => buildLexCards(store.log);
  const words = () => p.items.map((x) => x.word);

  const drawList = () => {
    const all = cards();
    const now = new Date();
    const when = (it: LexItem) => {
      const dues = (['recognition', 'production', 'listening'] as const).map((d) => all.get(cardKey(it.id, d))).filter((c): c is LexCard => !!c && c.card.due.getTime() < 8e15);
      const next = Math.min(...dues.map((c) => c.card.due.getTime()));
      return Number.isFinite(next) ? dayLabel(new Date(next), now) : t(S.never);
    };
    list.replaceChildren(h('summary', {}, t(S.dictionary)), h('table.lang-dict-table', {},
      h('thead', {}, h('tr', {}, h('th', {}, t(S.dictWord)), h('th', {}, t(S.dictMeaning)), h('th', {}, t(S.dictNext)))),
      h('tbody', {}, ...p.items.map((it) => h('tr', {}, h('td', { lang: 'en' }, h('b', {}, it.word), ' ', h('span.small.muted', {}, it.pos)), h('td', {}, h('span', { lang: 'en' }, it.meaning), lang() === 'ru' && it.ru ? h('span.lang-gloss', {}, it.ru) : null), h('td.small.lang-dict-when', {}, when(it)))))));
  };

  const start = () => {
    queue = dueLexCardsOf(cards(), new Set(byId.keys()), new Date(), p.max ?? 10, gradedToday(store.log, new Date()));
    pos = 0;
    drawCard();
  };

  const drawCard = () => {
    player?.dispose();
    player = null;
    drawList();
    if (pos >= queue.length) {
      const all = [...cards().values()].filter((c) => byId.has(c.item) && c.card.due.getTime() < 8e15);
      // Another direction of a word answered today waits for tomorrow, so the next date it gives is tomorrow, not now.
      const today = gradedToday(store.log, new Date());
      const d = new Date();
      const tomorrow = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      const next = Math.min(...all.map((c) => (today.has(c.item) && !today.get(c.item)!.has(c.dir) ? Math.max(tomorrow, c.card.due.getTime()) : c.card.due.getTime())));
      head.textContent = '';
      card.replaceChildren(h('p', {}, queue.length ? t(S.vocabDoneSession) : t(fmt(S.vocabNone, { when: Number.isFinite(next) ? dayLabel(new Date(next), new Date()) : '—' }))));
      // Nothing due today also completes the section: the words were reviewed elsewhere (the Review page).
      if (queue.length || all.length) ctx.complete();
      return;
    }
    head.textContent = t(fmt(S.vocabDue, { n: queue.length - pos }));
    const c = queue[pos];
    const it = byId.get(c.item)!;
    const started = performance.now();
    const feedback = h('p.lang-feedback', { 'aria-live': 'polite' });
    const next = h('button.btn', { type: 'button', hidden: true, onclick: () => { pos++; drawCard(); } }, t(S.next)) as HTMLButtonElement;
    // The word the feedback names: the form the gap needs on a production card, the dictionary form elsewhere.
    let answerWord = it.word;
    const grade = (result: 'ok' | 'typo' | 'wrong') => {
      const ms = performance.now() - started;
      const rating = lexRating(c.dir, result, ms);
      ctx.record({ kind: LEX_GRADE, item: c.item, dir: c.dir, rating, correct: result !== 'wrong', ms: Math.round(ms) });
      const after = cards().get(cardKey(c.item, c.dir));
      const days = after ? daysUntil(after.card, new Date()) : 0;
      feedback.className = `lang-feedback ${result === 'wrong' ? 'lang-bad' : 'lang-good'}`;
      feedback.replaceChildren(
        result === 'ok' ? t(S.right) : result === 'typo' ? t(fmt(S.rightTypo, { word: answerWord })) : c.dir === 'recognition' ? t(fmt(S.wrongMeaning, { word: it.word, meaning: it.meaning })) : t(fmt(S.wrong, { word: answerWord })),
        ' ',
        h('span.small.muted', {}, days > 0 ? t(fmt(S.nextIn, { when: inDays(days) })) : t(result === 'wrong' ? S.againToday : S.nextToday)),
        // After the answer, the Russian interface adds the translation, so a learner without a dictionary is not left with a definition alone.
        ...(lang() === 'ru' && it.ru ? [h('p.lang-gloss', {}, h('span', { lang: 'en' }, it.word), ` — ${it.ru}. `, h('span', { lang: 'en' }, it.meaning))] : []),
      );
      // A word missed now comes back once at the end of this session, as the feedback promises.
      if (result === 'wrong' && !retried.has(cardKey(c.item, c.dir))) { retried.add(cardKey(c.item, c.dir)); queue.push(after ?? c); }
      next.hidden = false;
      next.focus();
    };
    const dirLine = h('p.small.muted', {}, t(S.dirNames[c.dir]));
    if (c.dir === 'recognition') {
      const others = shuffle(p.items.filter((x) => x.id !== it.id && !synonyms(x.id, it.id)), `${it.id}:${c.reviews}`).slice(0, 3);
      const options = shuffle([it, ...others], `${it.id}:o${c.reviews}`);
      const buttons = options.map((o) => h('button.q-option', { type: 'button', lang: 'en' }, o.meaning) as HTMLButtonElement);
      buttons.forEach((b, i) => b.addEventListener('click', () => {
        buttons.forEach((x) => { x.disabled = true; });
        b.classList.add(options[i].id === it.id ? 'is-right' : 'is-wrong');
        buttons[options.indexOf(it)].classList.add('is-right');
        grade(options[i].id === it.id ? 'ok' : 'wrong');
      }));
      card.replaceChildren(dirLine, h('h3.lang-word', { lang: 'en' }, it.word, ' ', h('span.small.muted', {}, it.pos)), h('p', {}, t(S.recognition)), h('div.q-options', { role: 'group' }, ...buttons), feedback, next);
    } else {
      const input = h('input.lang-input', { type: 'text', lang: 'en', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', 'aria-label': t(S.typeWord) }) as HTMLInputElement;
      const check = h('button.btn.primary', { type: 'button' }, t(S.check)) as HTMLButtonElement;
      const submit = () => {
        if (check.disabled || !input.value.trim()) return;
        check.disabled = true; input.readOnly = true;
        // With the example as a gap, the answer is the form the sentence needs (She came up with…), not any form of the word.
        const need = c.dir === 'production' ? gapForm(it) : null;
        answerWord = need ?? it.word;
        grade(checkTyped(input.value, need ? [need] : [it.word, ...(it.forms ?? [])]));
      };
      check.addEventListener('click', submit);
      input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submit(); });
      const playerHost = h('div');
      if (c.dir === 'production') {
        card.replaceChildren(dirLine, h('p', {}, t(S.production)), h('p.lang-meaning', { lang: 'en' }, it.meaning), h('p.lang-example', { lang: 'en' }, gapExample(it)), h('div.lang-answer', {}, input, check), feedback, next);
      } else {
        card.replaceChildren(dirLine, h('p', {}, t(S.listening)), playerHost, h('div.lang-answer', {}, input, check), feedback, next);
        if (it.audio) player = mountPlayer(playerHost, { course: p.course, clip: it.audio, transcript: 'none', compact: true });
      }
      queueMicrotask(() => input.focus({ preventScroll: true }));
    }
  };
  start();
  return { dispose: () => { player?.dispose(); root.remove(); }, describe: () => `Vocabulary review: ${words().join(', ')}` };
}

/** When a card is due, in words a learner reads at a glance: today, tomorrow or a short date. */
function dayLabel(due: Date, now: Date): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(due) - day(now)) / 86_400_000);
  if (diff <= 0) return t(S.today);
  if (diff === 1) return t(S.tomorrow);
  return due.toLocaleDateString(lang(), { day: 'numeric', month: 'short' });
}

/** The word items of the given lessons' word-card sections, by course: what a lesson adds to the dictionary when it is opened. */
export function vocabOfLessons(lessons: Iterable<Lesson>): Map<string, LexItem[]> {
  const out = new Map<string, LexItem[]>();
  const seen = new Set<string>();
  for (const l of lessons)
    for (const s of l.sections)
      if (s.kind === 'widget' && s.widget === 'lang.vocab') {
        const p = s.props as VocabProps;
        for (const it of p.items) {
          if (seen.has(it.id)) continue;
          seen.add(it.id);
          (out.get(p.course) ?? out.set(p.course, []).get(p.course)!).push(it);
        }
      }
  return out;
}

/** Ids of the words already in the learner's dictionary. */
export function addedLexItems(): Set<string> {
  return new Set(store.log.filter((e) => e.kind === LEX_ADD).map((e) => (e as unknown as { item: string }).item));
}
