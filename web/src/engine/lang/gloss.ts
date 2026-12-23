// Tap a word: the school-wide word hint of language lessons. Any English
// text a lesson shows (a story transcript, a dialogue line, a gap text, the
// reference of a dictation) can be split into word spans with `glossWords`;
// `attachGloss` then opens a small card on a tap: the word, its dictionary
// form, its meaning in graded English, a translation in the interface
// language (Russian in the Russian interface; the English interface shows the
// meaning alone) and a button that says the word.
//
// The pronunciation is the course's own Kokoro voice, rendered at build time
// like every other clip (scripts/tts): a word tapped in a transcript is played
// from the very recording, using its word timings; any other word is played
// from the course's word sprites `gloss-<letter>`, one clip per first letter
// whose lines are single words. The glossary is a static file per course,
// media/<course>/gloss.json, fetched on the first tap only.

import { h } from '../../core/dom';
import { lang, t } from '../../core/i18n';
import { clipUrl, loadSidecar } from '../audio/clip';
import { S } from './strings';
import './lang.css';

export interface GlossEntry {
  /** The dictionary form shown as the headword: "book" for booked. */
  lemma: string;
  pos: string;
  /** A learner's-dictionary definition in graded English. */
  meaning: string;
  /** A short translation into Russian, shown in the Russian interface. */
  ru: string;
}

export interface Glossary {
  /** Entries by dictionary form. */
  entries: Record<string, Omit<GlossEntry, 'lemma'>>;
  /** Every form that occurs in the course texts, lower case, to its dictionary form. */
  forms: Record<string, string>;
}

/** A word as the glossary keys it: lower case, straight apostrophe, no punctuation around it. */
export function glossKey(word: string): string {
  return word.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z]+|[^a-z']+$/g, '').replace(/'$/, '');
}

/** The entry of a word, through its form when it is not the dictionary form itself. */
export function lookup(g: Glossary, word: string): GlossEntry | null {
  const key = glossKey(word);
  if (!key) return null;
  const lemma = g.forms[key] ?? (g.entries[key] ? key : null);
  // A possessive ("Emma's") falls back to the word without 's.
  if (!lemma && key.endsWith("'s")) return lookup(g, key.slice(0, -2));
  if (!lemma) return null;
  const e = g.entries[lemma];
  return e ? { lemma, ...e } : null;
}

/** English text split into tappable word spans; spaces and punctuation stay plain text. */
export function glossWords(text: string): (string | HTMLElement)[] {
  const out: (string | HTMLElement)[] = [];
  let last = 0;
  for (const m of text.matchAll(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(h('span.lg-w', {}, m[0]));
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const glossaries = new Map<string, Promise<Glossary | null>>();

/** The course glossary, fetched once per page; null when the course has none. */
export function loadGlossary(course: string): Promise<Glossary | null> {
  let p = glossaries.get(course);
  if (!p) {
    p = fetch(`${import.meta.env?.BASE_URL ?? '/'}media/${course}/gloss.json`).then((r) => (r.ok ? (r.json() as Promise<Glossary>) : null)).catch(() => null);
    glossaries.set(course, p);
  }
  return p;
}

/** Where a word sounds: a slice of a clip, in seconds. */
export interface WordSound { clip: string; s: number; e: number }

/** The line of the word sprites that says this word (the form first, then its dictionary form). */
export async function spriteSound(course: string, word: string, lemma?: string): Promise<WordSound | null> {
  const key = glossKey(word);
  const letter = key[0];
  if (!letter) return null;
  const clip = `gloss-${letter}`;
  try {
    const side = await loadSidecar(course, clip);
    const line = side.lines.find((l) => glossKey(l.text) === key) ?? (lemma ? side.lines.find((l) => glossKey(l.text) === glossKey(lemma)) : undefined);
    return line ? { clip, s: line.s, e: line.e } : null;
  } catch {
    return null;
  }
}

let voice: HTMLAudioElement | null = null;
let stopAt = 0;
let raf = 0;

/** Play a slice of a clip with one shared audio element, stopping at its end. */
export function playSound(course: string, sound: WordSound): void {
  cancelAnimationFrame(raf);
  voice?.pause();
  const url = clipUrl(course, sound.clip, 'opus');
  if (!voice || !voice.src.endsWith(url)) voice = new Audio(url);
  const a = voice;
  stopAt = sound.e + 0.04;
  const watch = () => {
    if (a.currentTime >= stopAt) { a.pause(); return; }
    if (!a.paused) raf = requestAnimationFrame(watch);
  };
  const start = () => {
    a.currentTime = Math.max(0, sound.s - 0.02);
    void a.play().then(() => { raf = requestAnimationFrame(watch); }).catch(() => undefined);
  };
  if (a.readyState >= 1) start();
  else a.addEventListener('loadedmetadata', start, { once: true });
}

export interface GlossOptions {
  course: string;
  /** The word's place in a recording, when it was tapped in a transcript. */
  soundOf?(span: HTMLElement): WordSound | null;
  /** An extra action under the card (the transcript offers "Play from here"). */
  extra?(span: HTMLElement, close: () => void): HTMLElement | null;
}

let open: { el: HTMLElement; off: () => void } | null = null;

export function closeGloss(): void {
  open?.off();
  open?.el.remove();
  open = null;
}

/** Open the card of a word next to it. */
export async function showGloss(span: HTMLElement, o: GlossOptions): Promise<void> {
  closeGloss();
  const word = (span.textContent ?? '').replace(/^[^A-Za-z]+|[^A-Za-z’']+$/g, '').replace(/[’']$/, '');
  const card = h('div.lg-card', { role: 'dialog', 'aria-label': t(S.glossTitle), lang: lang() });
  const close = () => { closeGloss(); span.focus?.(); };
  const x = h('button.btn.ghost.lg-close', { type: 'button', 'aria-label': t(S.close) }, '×');
  x.addEventListener('click', close);
  card.append(x, h('p.lg-head', {}, h('b', { lang: 'en' }, word)), h('p.small.muted', {}, t(S.glossLoading)));
  document.body.append(card);
  place(card, span);
  const onDoc = (e: Event) => { if (!card.contains(e.target as Node) && e.target !== span) closeGloss(); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  setTimeout(() => document.addEventListener('pointerdown', onDoc), 0);
  document.addEventListener('keydown', onKey);
  open = { el: card, off: () => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey); } };
  const g = await loadGlossary(o.course);
  if (open?.el !== card) return;
  const entry = g ? lookup(g, word) : null;
  const say = h('button.btn.lg-say', { type: 'button' }, '▶ ', t(S.glossSay)) as HTMLButtonElement;
  const fromClip = o.soundOf?.(span) ?? null;
  say.addEventListener('click', async () => {
    const sound = fromClip ?? (await spriteSound(o.course, word, entry?.lemma));
    if (sound) playSound(o.course, sound);
    else { say.disabled = true; say.textContent = t(S.glossNoSound); }
  });
  const shown = glossKey(word);
  const body: (HTMLElement | null)[] = entry
    ? [
        h('p.lg-head', {}, h('b', { lang: 'en' }, word), entry.lemma !== shown ? h('span', { lang: 'en' }, ` → ${entry.lemma}`) : null, entry.pos ? h('span.small.muted', { lang: 'en' }, ` ${entry.pos}`) : null),
        h('p.lg-meaning', { lang: 'en' }, entry.meaning),
        lang() === 'ru' && entry.ru ? h('p.lg-ru', {}, entry.ru) : null,
      ]
    : [h('p.lg-head', {}, h('b', { lang: 'en' }, word)), h('p.small', {}, t(S.glossMissing))];
  card.replaceChildren(x, ...body.filter((b): b is HTMLElement => !!b), h('div.lg-actions', {}, say, ...[o.extra?.(span, closeGloss)].filter((x): x is HTMLElement => !!x)));
  place(card, span);
  say.focus();
}

/** Below the word, inside the viewport; on a phone the card is a sheet at the bottom (CSS). */
function place(card: HTMLElement, span: HTMLElement): void {
  const r = span.getBoundingClientRect();
  const w = Math.min(340, window.innerWidth - 16);
  card.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + window.scrollX}px`;
  card.style.top = `${r.bottom + 6 + window.scrollY}px`;
}

/** Make every `.lg-w` inside `root` open its card on a tap. Returns a function that detaches it. */
export function attachGloss(root: HTMLElement, o: GlossOptions): () => void {
  const onClick = (e: Event) => {
    const span = (e.target as HTMLElement).closest?.('.lg-w') as HTMLElement | null;
    if (!span || !root.contains(span)) return;
    e.preventDefault();
    void showGloss(span, o);
  };
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('click', onClick); if (open && root.isConnected === false) closeGloss(); };
}
