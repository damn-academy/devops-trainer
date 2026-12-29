// Phrasal verbs by particle (`lang.phrasal`). The particle is shown as a
// direction: each meaning of a particle is a small living model (a dot that
// leaves a platform for "off", enters a box for "in", a vessel that empties
// for "run out"). First the learner sorts the verbs of the topic into these
// meanings and sees the verb land in its model; then the learner uses each
// verb in a sentence, in the right form.

import { h, s } from '../../core/dom';
import { fmt, t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { loadDraft, saveDraft } from '../trainers/storage';
import { shuffle } from '../quiz/shuffle';
import { checkTyped } from './grade';
import { S } from './strings';
import './lang.css';

/** Base and past forms of common verbs whose past is not base + -ed: one of them for another is a form mistake, not a typo. */
const VERB_FORMS = new Set(['come', 'came', 'give', 'gave', 'given', 'go', 'went', 'gone', 'take', 'took', 'taken', 'run', 'ran', 'get', 'got', 'make', 'made', 'find', 'found', 'think', 'thought', 'bring', 'brought', 'sit', 'sat']);
const PREPOSITIONS = new Set(['to', 'with', 'of', 'on', 'at', 'for', 'from', 'about', 'in', 'into']);

export type Motion = 'away' | 'in' | 'out' | 'up' | 'back' | 'down' | 'empty' | 'hold';

export interface ParticleMeaning {
  id: string;
  particle: string;
  /** The direction in graded English: "away from a place: a journey starts". */
  meaning: string;
  motion: Motion;
}

export interface PhrasalVerb {
  verb: string;
  /** The id of its particle meaning. */
  meaning: string;
  /** What the whole verb means, in graded English. */
  gloss: string;
  example: string;
}

export interface PhrasalProps {
  meanings: ParticleMeaning[];
  verbs: PhrasalVerb[];
  /** Sentences with a gap (___) and the accepted forms. */
  sentences: { text: string; answers: string[] }[];
}

/** The model of one direction: a 120×64 drawing whose dot moves in a loop (still when motion is reduced). */
export function motionSvg(m: Motion): SVGElement {
  const parts: SVGElement[] = [];
  const dot = (cls: string) => s('circle', { class: `ph-dot ph-${cls}`, cx: 0, cy: 0, r: 6 });
  switch (m) {
    case 'away': parts.push(s('path', { class: 'ph-ground', d: 'M8 46H56' }), dot('away')); break;
    case 'in': parts.push(s('rect', { class: 'ph-box', x: 70, y: 14, width: 42, height: 36, rx: 4 }), s('path', { class: 'ph-ground', d: 'M70 14V24M70 40V50' }), dot('in')); break;
    case 'out': parts.push(s('rect', { class: 'ph-box', x: 8, y: 14, width: 42, height: 36, rx: 4 }), dot('out')); break;
    case 'up': parts.push(s('path', { class: 'ph-ground', d: 'M8 56H112' }), s('path', { class: 'ph-goal', d: 'M40 10H80' }), dot('up')); break;
    case 'back': parts.push(s('path', { class: 'ph-ground', d: 'M8 46H112' }), s('circle', { class: 'ph-home', cx: 20, cy: 34, r: 8 }), dot('back')); break;
    case 'down': parts.push(s('path', { class: 'ph-ground', d: 'M8 56H112' }), dot('down')); break;
    // Up as support: a prop grows from the ground under a bar and holds it up (back up an idea), unlike up into view, where the dot rises on its own.
    case 'hold': parts.push(s('path', { class: 'ph-ground', d: 'M8 56H112' }), s('rect', { class: 'ph-box', x: 34, y: 12, width: 52, height: 8, rx: 2 }), s('rect', { class: 'ph-prop', x: 56, y: 20, width: 8, height: 36, rx: 1 })); break;
    case 'empty': parts.push(s('rect', { class: 'ph-box', x: 44, y: 6, width: 32, height: 52, rx: 4 }), s('rect', { class: 'ph-level', x: 46, y: 8, width: 28, height: 48, rx: 2 })); break;
  }
  return s('svg', { class: 'ph-model', viewBox: '0 0 120 64', width: 120, height: 64, 'aria-hidden': 'true' }, ...parts);
}

export function mountPhrasal(el: HTMLElement, p: PhrasalProps, ctx: WidgetCtx): Mounted {
  const key = `lang.phrasal.${ctx.lessonId}.${ctx.sectionId}`;
  const placed = new Map<string, string>(Object.entries(loadDraft<Record<string, string>>(`${key}.placed`, {})));
  const solved = new Set<number>(loadDraft<number[]>(`${key}.used`, []));
  let selected: string | null = null;

  const boxes = new Map<string, HTMLElement>();
  const cards = p.meanings.map((m) => {
    const slot = h('div.ph-slot');
    boxes.set(m.id, slot);
    return h('button.ph-meaning', { type: 'button', 'data-id': m.id, 'aria-label': `${m.particle}: ${m.meaning}` },
      h('span.ph-particle', { lang: 'en' }, m.particle), motionSvg(m.motion), h('span.ph-gloss', { lang: 'en' }, m.meaning), slot);
  });
  const tray = h('div.ph-tray', { role: 'group' });
  const note = h('p.lang-feedback', { 'aria-live': 'polite' });
  const sortDone = h('p.lang-good', { hidden: true }, t(S.phrasalSorted));
  const useBox = h('div.ph-use');
  const root = h('section.lang-trainer.ph', {},
    h('p', {}, t(S.phrasalSort)), tray, h('div.ph-board', {}, ...cards), note, sortDone,
    h('h4', {}, t(S.phrasalUse)), useBox);
  el.append(root);

  const chip = (v: PhrasalVerb) => h('button.ph-chip', { type: 'button', lang: 'en', 'aria-pressed': String(selected === v.verb), title: v.gloss }, v.verb);

  const drawSort = () => {
    tray.replaceChildren(...p.verbs.filter((v) => !placed.has(v.verb)).map((v) => {
      const c = chip(v);
      c.addEventListener('click', () => { selected = v.verb; note.textContent = ''; drawSort(); });
      return c;
    }));
    for (const [id, slot] of boxes) slot.replaceChildren(...p.verbs.filter((v) => placed.get(v.verb) === id).map((v) => h('span.ph-placed', { lang: 'en', title: v.gloss }, v.verb)));
    const all = placed.size === p.verbs.length;
    sortDone.hidden = !all;
  };

  for (const c of cards) c.addEventListener('click', () => {
    if (!selected) { note.className = 'lang-feedback'; note.textContent = t(S.pickVerbFirst); return; }
    const v = p.verbs.find((x) => x.verb === selected)!;
    const id = c.dataset.id!;
    if (v.meaning === id) {
      placed.set(v.verb, id);
      saveDraft(`${key}.placed`, Object.fromEntries(placed));
      note.className = 'lang-feedback lang-good';
      note.replaceChildren(h('b', { lang: 'en' }, v.verb), ': ', h('span', { lang: 'en' }, `${v.gloss} — ${v.example}`));
      selected = null;
      c.classList.add('ph-hit');
      setTimeout(() => c.classList.remove('ph-hit'), 700);
    } else {
      const right = p.meanings.find((m) => m.id === v.meaning)!;
      note.className = 'lang-feedback lang-bad';
      note.replaceChildren(t(S.phrasalNotHere), ' ', h('span', { lang: 'en' }, `${v.verb}: ${v.gloss}.`), ' ', t(S.phrasalParticleHere), ' ', h('span', { lang: 'en' }, `${right.meaning}.`));
    }
    drawSort();
    maybeComplete();
  });

  // The sentences come in a fixed shuffle, so their order does not follow the verbs on the buttons.
  const order = shuffle(p.sentences.map((_, i) => i), `${key}.order`);
  const drawUse = () => {
    useBox.replaceChildren(...order.map((i, k) => {
      const x = p.sentences[i];
      const [before, after] = x.text.split('___');
      // A learner who writes the whole verb from the button ("ran out of") is right when the rest is already in the sentence.
      const tail = (after ?? '').trim().split(/\s+/)[0]?.replace(/[^\p{L}']/gu, '') ?? '';
      let misses = 0;
      const input = h('input.lang-gap', { type: 'text', lang: 'en', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', size: 12, 'aria-label': t(fmt(S.gapLabel, { n: k + 1 })) }) as HTMLInputElement;
      const mark = h('span.small');
      if (solved.has(i)) { input.value = x.answers[0]; input.readOnly = true; input.classList.add('lang-gap-ok'); }
      const go = () => {
        const typed = tail && new RegExp(`\\s+${tail}\\s*$`, 'i').test(input.value.trim()) ? input.value.trim().replace(new RegExp(`\\s+${tail}\\s*$`, 'i'), '') : input.value;
        let r = checkTyped(typed, x.answers);
        // "take up" for "taken up" is one letter off, but it is the wrong form, not a slip of the pen.
        const ending = (a: string, b: string) => a !== b && (a.startsWith(b) || b.startsWith(a)) && /^(e?n|e?d|s|es|ing)$/.test(a.length > b.length ? a.slice(b.length) : b.slice(a.length));
        // "come up with" for "came up with" is another form of the verb, not a typo, so it does not give the answer away.
        const verbForm = (a: string, b: string) => ending(a, b) || (VERB_FORMS.has(a) && VERB_FORMS.has(b) && a !== b);
        if (r === 'typo' && x.answers.some((a) => { const aw = a.toLowerCase().split(' '), tw0 = typed.trim().toLowerCase().split(/\s+/); return aw.length === tw0.length && aw.slice(1).join(' ') === tw0.slice(1).join(' ') && verbForm(aw[0], tw0[0]); })) r = 'wrong';
        input.classList.toggle('lang-gap-ok', r !== 'wrong');
        input.classList.toggle('lang-gap-err', r === 'wrong');
        if (r === 'wrong') misses++;
        // The particle is right and only the verb's form differs (take up for taken up): say so, and keep the answer back once more.
        const tw = typed.trim().toLowerCase().split(/\s+/);
        // Same particle, another verb: a form of the lesson's verb (take for taken, come for came) is a form slip; another verb altogether (figure out for work out) is a different word.
        const sameParticle = r === 'wrong' && tw.length >= 2 && x.answers.some((a) => { const aw = a.toLowerCase().split(' '); return aw.length >= tw.length && aw.slice(aw.length - tw.length + 1).join(' ') === tw.slice(1).join(' ') && aw[aw.length - tw.length] !== tw[0]; });
        const formOnly = sameParticle && x.answers.some((a) => { const v = a.toLowerCase().split(' ')[0]; return verbForm(v, tw[0]) || v.slice(0, 3) === tw[0].slice(0, 3); });
        const otherVerb = sameParticle && !formOnly;
        // The verb is right but the particle is missing (settled for settled in): say that, not "wrong verb".
        const noParticle = r === 'wrong' && tw.length >= 1 && x.answers.some((a) => { const aw = a.toLowerCase().split(' '); return aw.length > tw.length && aw.slice(0, tw.length).join(' ') === tw.join(' '); });
        // Only the preposition at the end is missing ("came round" for "came round to"): name it, the particle is there.
        const lostPrep = noParticle ? x.answers.find((a) => { const aw = a.toLowerCase().split(' '); return aw.length === tw.length + 1 && tw.length >= 2 && aw.slice(0, tw.length).join(' ') === tw.join(' ') && PREPOSITIONS.has(aw[aw.length - 1]); }) : undefined;
        // The verb and particle are right, but a pronoun follows although the sentence already has its object (turned down it the offer).
        const extraPronoun = r === 'wrong' && x.answers.some((a) => new RegExp(`^${a}\\s+(it|them|her|him)$`, 'i').test(typed.trim()));
        // The answer has a pronoun between verb and particle (sort it out), and the learner left it out or put it after the particle, in any form of the verb.
        const pronounOf = (a: string) => a.toLowerCase().match(/^(\S+) (it|them|her|him|me|us) (\S+)$/);
        const lostPronoun = r === 'wrong' && x.answers.some((a) => { const m = pronounOf(a); if (!m) return false; const tv = tw.filter((w) => w !== m[2]); return tv.length === 2 && tv[1] === m[3] && (tv[0] === m[1] || verbForm(m[1], tv[0]) || m[1].slice(0, 3) === tv[0].slice(0, 3)); });
        // A near miss earns one more try before the answer is shown, not endless ones.
        const limit = formOnly || noParticle || extraPronoun || otherVerb || lostPronoun ? 3 : 2;
        // After can, does or to the verb takes its base form: "sums up" there is not a tense question.
        const afterModal = /\b(?:can|could|does|do|did|will|would|to|should|must|might|may)\s*$/i.test(before ?? '');
        mark.textContent = r === 'typo' ? ` ${t(S.typo)}: ${x.answers[0]}` : r === 'wrong' ? (misses >= limit ? ` ${t(fmt(S.phrasalAnswer, { answer: x.answers[0] }))}` : ` ${(lostPrep ? t(fmt(S.phrasalPreposition, { word: lostPrep.split(' ').at(-1)!, answer: lostPrep })) : lostPronoun ? t(fmt(S.phrasalPronounInside, { example: x.answers.find((a) => pronounOf(a)) ?? x.answers[0] })) : t(extraPronoun ? S.phrasalPronoun : noParticle ? S.phrasalParticle : formOnly ? (afterModal ? S.phrasalBase : S.phrasalForm) : otherVerb ? S.phrasalOtherVerb : S.phrasalTryAgain))}`) : ' ✓';
        if (r !== 'wrong') { solved.add(i); saveDraft(`${key}.used`, [...solved]); input.readOnly = true; maybeComplete(); }
      };
      input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
      return h('p.ph-sentence', { lang: 'en' }, `${k + 1}. ${before}`, input, after ?? '', ' ', h('button.btn.ghost', { type: 'button', onclick: go }, t(S.check)), mark);
    }));
  };

  const maybeComplete = () => {
    if (placed.size === p.verbs.length && solved.size === p.sentences.length) {
      if (!root.querySelector('.ph-all')) root.append(h('p.lang-good.ph-all', {}, t(S.phrasalUsed)));
      ctx.complete();
    }
  };
  drawSort();
  drawUse();
  maybeComplete();
  return { dispose: () => root.remove(), describe: () => `Phrasal verbs: ${placed.size}/${p.verbs.length} sorted, ${solved.size}/${p.sentences.length} used` };
}
