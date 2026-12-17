// Widgets of the course 1 trainers: the drill (cards with one right answer
// and an explanation after each), the headline desk, the quote desk and the
// test assignment. The checks live in drills.ts; these functions draw,
// collect answers, keep drafts across reloads and mark the section done.

import { h } from '../../core/dom';
import { lang, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { parseGrader, verifyScores, type CriterionScore, type Rubric } from '../quiz/rubric';
import { randomSeed } from '../deptsim/model';
import { ai } from '../ai/service';
import { drillSet, news1Data } from '../../newsroom/news1-data';
import { exchange, type Exchange, type ExchangeAi } from './exchange';
import { css } from './widget';
import { STYLE_TEXT } from './explain';
import { T, nplural, tx } from './strings';
import { D, W, q } from './drill-strings';
import { prose } from './world';
import { words } from '../quiz/rubric';

const countWords = (s: string): number => words(s).length;
import {
  GRADER_TEXT, HEADLINE_RUBRIC, STORY_RUBRIC, checkCard, checkDrill, checkHeadline, checkQuote, checkStory, optionsOf, rubricPrompt,
  type DrillCard, type DrillSet, type HeadlineCheck, type HeadlineItem, type StoryAssignment, type StoryCheck, type TextFact,
} from './drills';

export const language = (): 'ru' | 'en' => (lang() === 'en' ? 'en' : 'ru');
export const mark = (ok: boolean) => (ok ? '✓ ' : '✗ ');
export const button = (label: string, onclick: () => void, cls = 'button.btn') => {
  const b = h(cls, { type: 'button' }, label) as HTMLButtonElement;
  b.onclick = onclick;
  return b;
};
export function frame(el: HTMLElement): { root: HTMLElement; done(): void } {
  const root = h('div.newsroom');
  const style = h('style', {}, css + DRILL_CSS);
  el.append(style, root);
  return { root, done: () => { root.remove(); style.remove(); } };
}

const DRILL_CSS = `
.newsroom .dr-card { border:1px solid var(--line,#d8dee9); border-radius:8px; padding:10px 12px; display:grid; gap:8px; }
.newsroom .dr-card[data-state=right] { border-color:var(--ok,#067647); }
.newsroom .dr-card[data-state=wrong] { border-color:var(--bad,#b42318); }
.newsroom .dr-opts { display:flex; flex-wrap:wrap; gap:6px; }
.newsroom .dr-opts button { text-align:left; white-space:normal; }
.newsroom .dr-opts button[aria-pressed=true] { outline:2px solid currentColor; }
.newsroom .dr-why { margin:0; }
.newsroom .dr-context { margin:0; color:var(--muted,#555); }
.newsroom .dr-num { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
.newsroom .dr-num input { width:8em; font:inherit; }
.newsroom .dr-material { border-left:3px solid var(--line,#d8dee9); padding:2px 10px; }
.newsroom .dr-material p { margin:4px 0; }
`;

// ── Storage ──────────────────────────────────────────────────────────────────

const key = (id: string) => `dt.news1.${language()}.${id}`;
export function load<T>(id: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key(id)) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
export function save(id: string, v: unknown): void {
  try {
    localStorage.setItem(key(id), JSON.stringify(v));
  } catch {
    /* Storage is optional. */
  }
}

// ── Drill ────────────────────────────────────────────────────────────────────

export interface DrillProps { set: string }

export function mountDrill(el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const { root, done } = frame(el);
  const set = drillSet((props as DrillProps | undefined)?.set ?? '', language());
  if (!set) {
    root.textContent = tx(D.missing);
    return { dispose: done };
  }
  const s: DrillSet = set;
  // First answers only: a card answered once stays answered until the learner starts over.
  let answers: Record<string, string> = load<Record<string, string>>(s.id) ?? {};
  let completed = false;
  // A second try shows the cards in another order, so it checks the rule, not the memory of the first try.
  // The order of a retry is kept with the answers, so a re-render in the middle of a try does not shuffle the cards back.
  const savedOrder = load<string[]>(`${s.id}.order`);
  let order: DrillCard[] = savedOrder?.length === s.cards.length ? savedOrder.map((id) => s.cards.find((c) => c.id === id)!).filter(Boolean) : s.cards;
  if (order.length !== s.cards.length) order = s.cards;
  const reshuffle = () => {
    const a = [...s.cards];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    order = a;
    save(`${s.id}.order`, a.map((c) => c.id));
  };
  const summary = h('div', { role: 'status', 'aria-live': 'polite' });

  const card = (c: DrillCard, i: number): HTMLElement => {
    const given = answers[c.id];
    const answered = given !== undefined;
    const right = answered && checkCard(c, given);
    const box = h('section.dr-card', { 'data-state': answered ? (right ? 'right' : 'wrong') : '' });
    box.append(h('p', {}, h('strong', {}, `${i + 1}. `), prose(c.text)));
    if (c.context) box.append(h('p.dr-context', {}, prose(c.context)));
    const answer = (v: string) => {
      if (answers[c.id] !== undefined || !v.trim()) return;
      answers = { ...answers, [c.id]: v };
      save(s.id, answers);
      const next = card(c, i);
      box.replaceWith(next);
      (next.querySelector('.dr-why') as HTMLElement | null)?.focus();
      update();
    };
    if (c.kind === 'choice') {
      const opts = optionsOf(s, c);
      box.append(h('div.dr-opts', { role: 'group' }, ...opts.map((o) => {
        const b = button(prose(o.text), () => answer(o.id));
        b.disabled = answered;
        b.setAttribute('aria-pressed', String(given === o.id));
        return b;
      })));
      if (answered) {
        const rightText = prose(opts.find((o) => o.id === c.answer)!.text);
        const whyNot = !right && c.whyNot?.[given] ? ` ${prose(c.whyNot[given])}` : '';
        box.append(h('p.dr-why', { tabindex: -1 }, h('strong', {}, right ? tx(D.right) : `${tx(D.wrong)} ${tx(D.rightIs)} ${q(rightText)}.`), ' ', whyNot ? `${whyNot.trim()} ` : '', prose(c.why)));
      }
    } else {
      const input = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': tx(D.yourAnswer), value: answered ? given : '' }) as HTMLInputElement;
      input.disabled = answered;
      input.onkeydown = (e) => { if (e.key === 'Enter') answer(input.value); };
      const go = button(tx(D.check), () => answer(input.value));
      go.disabled = answered;
      box.append(h('div.dr-num', {}, input, c.unit ? h('span', {}, prose(c.unit)) : null, go));
      if (answered) box.append(h('p.dr-why', { tabindex: -1 }, h('strong', {}, right ? tx(D.right) : `${tx(D.wrong)} ${tx(D.rightIs)} ${String(c.answer).replace('.', language() === 'ru' ? ',' : '.')}${c.unit ? ` ${prose(c.unit).replace(/\.$/, '')}` : ''}.`), ' ', prose(c.why)));
    }
    return box;
  };

  const update = () => {
    const r = checkDrill(s, answers);
    const need = Math.ceil(s.pass * s.cards.length);
    if (r.answered < s.cards.length) {
      summary.replaceChildren(h('p', {}, `${tx(D.progress)}: ${r.answered} / ${s.cards.length}. ${tx(D.rightSoFar)}: ${r.correct}.`));
      return;
    }
    summary.replaceChildren(
      h('p', {}, h('strong', {}, tx(r.passed ? T.passed : T.notPassed)), ` · ${tx(D.rightFirst)} ${r.correct} / ${s.cards.length}. ${r.passed ? '' : `${tx(D.need)} ${need}. ${tx(D.again)}`}`),
      button(tx(D.restart), () => { answers = {}; save(s.id, answers); reshuffle(); draw(); (root.querySelector('.dr-card button') as HTMLElement | null)?.focus(); root.scrollIntoView?.({ block: 'start' }); }),
    );
    if (r.passed && !completed) {
      completed = true;
      ctx.complete();
    }
  };

  const draw = () => {
    root.replaceChildren(h('h3', {}, prose(s.title)), h('p', {}, prose(s.task)), ...order.map(card), summary);
    update();
  };
  draw();
  return { dispose: done };
}

// ── Shared: a rubric grade from the learner's AI ─────────────────────────────

/** The AI's grade by the rubric; `onGraded` learns whether every criterion reached the rubric's pass mark. */
export function rubricBlock(rubric: Rubric, prompt: string, text: string, service: ExchangeAi, into: HTMLElement, onGraded?: (passed: boolean) => void): Exchange {
  let ex: Exchange | undefined;
  const graded = (answer: string) => {
    const g = parseGrader(answer);
    into.querySelector('.nr-grader-failed')?.remove();
    // A grade that names none of the rubric's criteria is not a grade: say so instead of showing zeros.
    if (!g?.answers[0]?.criteria?.length || !g.answers[0].criteria.some((c) => rubric.criteria.some((r) => r.id === c.id))) {
      into.append(h('p.nr-msg.nr-grader-failed', { role: 'status' }, tx(T.graderFailed)));
      return;
    }
    const scores: CriterionScore[] = verifyScores(g.answers[0].criteria, text);
    ex?.dispose();
    into.append(h('h4', {}, tx(T.rubric)), h('ul', {}, ...rubric.criteria.map((c) => {
      const sc = scores.find((x) => x.id === c.id);
      return h('li', {}, `${tx(c.title)}: ${sc ? sc.score : 0}/3`, sc?.lowered ? ` (${tx(D.quoteNotFound)})` : '', sc?.note ? ` — ${sc.note}` : '');
    })));
    const passed = rubric.criteria.every((c) => (scores.find((x) => x.id === c.id)?.score ?? 0) >= rubric.pass);
    into.append(h('p', {}, h('strong', {}, tx(passed ? W.gradePassed : W.gradeLow))));
    onGraded?.(passed);
  };
  ex = exchange(prompt, graded, service, 1200);
  return ex;
}

export const factText = (facts: TextFact[], ids: string[]) => ids.map((id) => prose(facts.find((f) => f.id === id)!.text)).join('; ');

export function headlineLines(item: Pick<HeadlineItem, 'facts' | 'minChars' | 'maxChars'>, r: HeadlineCheck): HTMLElement[] {
  return [
    h('li', {}, mark(r.lengthOk), `${tx(D.hlLength)} ${item.minChars}–${item.maxChars}: ${nplural(r.chars, D.chars)}`),
    h('li', {}, mark(!r.missing.length), tx(D.hlMain), r.missing.length ? `: ${tx(D.missingWhat)} ${factText(item.facts, r.missing)}` : ''),
    h('li', {}, mark(!r.wrong.length), tx(D.hlTrue), r.wrong.length ? `: ${r.wrong.map((id) => { const f = item.facts.find((x) => x.id === id); return f ? prose(f.explain ?? f.text) : tx(D.hlNegated); }).join(' ')}` : ''),
    h('li', {}, mark(!r.bait.length), tx(D.hlBait), r.bait.length ? `: ${r.bait.map(q).join(', ')}` : ''),
    h('li', {}, mark(!r.question), tx(D.hlQuestion)),
    h('li', {}, mark(!r.style.length), tx(D.hlStyle), r.style.length ? `: ${r.style.map((x) => `${tx(STYLE_TEXT[x.kind])} (${q(x.sample)})`).join('; ')}` : ''),
  ];
}

// ── Headline desk ─────────────────────────────────────────────────────────────

export function mountHeadline(el: HTMLElement, _props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai()): Mounted {
  const { root, done } = frame(el);
  const { HEADLINES } = news1Data(language());
  let index = randomSeed() % HEADLINES.length;
  let ex: Exchange | undefined;
  let completed = false;
  const draw = () => {
    ex?.dispose();
    const item = HEADLINES[index];
    const input = h('input', { type: 'text', 'aria-label': tx(D.headline), value: load<string>(`hl.${item.id}`) ?? '' }) as HTMLInputElement;
    const counter = h('span.small', { 'aria-live': 'polite' });
    const count = () => { counter.textContent = nplural([...input.value.trim()].length, D.chars); };
    input.oninput = () => { save(`hl.${item.id}`, input.value); count(); };
    count();
    const result = h('div', { role: 'status' });
    root.replaceChildren(
      h('h3', {}, tx(D.hlTitle)),
      h('p', {}, tx(D.hlTask)),
      h('blockquote.dr-material', {}, h('p', {}, prose(item.story))),
      h('label', {}, tx(D.headline), input), counter,
      h('div.nr-row', {},
        button(tx(D.hlCheck), () => {
          const r = checkHeadline(item, input.value);
          result.replaceChildren(h('p', {}, h('strong', {}, tx(r.passed ? T.passed : T.notPassed))), h('ul', {}, ...headlineLines(item, r)));
          if (r.passed) result.append(h('p.small', {}, tx(W.gradeNext)));
          ex?.dispose();
          ex = rubricBlock(HEADLINE_RUBRIC, rubricPrompt(HEADLINE_RUBRIC, GRADER_TEXT[language()].headline, [GRADER_TEXT[language()].story, item.story], input.value, language()), input.value, service, result, (ok) => { if (ok && r.passed && !completed) { completed = true; ctx.complete(); } });
          result.append(ex.el);
        }),
        button(tx(D.otherStory), () => { index = (index + 1) % HEADLINES.length; draw(); })),
      result,
    );
  };
  draw();
  return { dispose() { ex?.dispose(); done(); } };
}

// ── Quote desk ────────────────────────────────────────────────────────────────

export function mountQuote(el: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const { root, done } = frame(el);
  const { QUOTE } = news1Data(language());
  const ta = h('textarea', { rows: 6, 'aria-label': tx(D.paragraph) }) as HTMLTextAreaElement;
  ta.value = load<string>(`q.${QUOTE.id}`) ?? '';
  ta.oninput = () => save(`q.${QUOTE.id}`, ta.value);
  const result = h('div', { role: 'status' });
  let completed = false;
  root.append(
    h('h3', {}, tx(D.qTitle)),
    h('p', {}, prose(QUOTE.task)),
    h('p', {}, h('strong', {}, tx(D.speaker)), ' ', prose(QUOTE.speaker)),
    h('blockquote.dr-material', {}, h('p', {}, prose(QUOTE.transcript))),
    h('label', {}, tx(D.paragraph), ta),
    button(tx(D.qCheck), () => {
      const r = checkQuote(QUOTE, ta.value);
      result.replaceChildren(
        h('p', {}, h('strong', {}, tx(r.passed ? T.passed : T.notPassed))),
        h('ul', {},
          h('li', {}, mark(r.lengthOk), tx(T.lengthPlain).replace('{min}', String(QUOTE.minWords)).replace('{max}', String(QUOTE.maxWords)).replace('{n}', nplural(r.words, T.words))),
          h('li', {}, mark(r.quotes.length > 0), tx(D.qHas)),
          h('li', {}, mark(!r.invented.length), tx(D.qExact), r.invented.length ? `: ${r.invented.map(q).join(', ')} ${tx(D.qNotInTranscript)}` : ''),
          h('li', {}, mark(!r.distorted.length), tx(D.qMeaning), r.distorted.length ? `: ${r.distorted.map(prose).join(' ')}` : ''),
          h('li', {}, mark(r.speakerNamed), tx(D.qSpeaker)),
          h('li', {}, mark(!r.loaded.length), tx(D.qNeutral), r.loaded.length ? `: ${r.loaded.map(q).join(', ')} ${tx(D.qLoadedWhy)}` : ''),
          h('li', {}, mark(!r.missing.length), tx(D.qFacts), r.missing.length ? `: ${tx(D.missingWhat)} ${factText(QUOTE.facts, r.missing)}` : '')),
      );
      if (r.passed && !completed) { completed = true; ctx.complete(); }
    }),
    result,
  );
  return { dispose: done };
}

// ── The test assignment ───────────────────────────────────────────────────────

export function mountStory(el: HTMLElement, _props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai()): Mounted {
  const { root, done } = frame(el);
  const { STORY } = news1Data(language());
  const draft = load<{ headline: string; text: string }>(`story.${STORY.id}`) ?? { headline: '', text: '' };
  const hl = h('input', { type: 'text', 'aria-label': tx(D.headline), value: draft.headline }) as HTMLInputElement;
  const ta = h('textarea', { rows: 14, 'aria-label': tx(D.storyText) }) as HTMLTextAreaElement;
  ta.value = draft.text;
  const counter = h('span.small', { 'aria-live': 'polite' });
  const count = () => { counter.textContent = `${tx(D.storyLength)} ${STORY.minWords}–${STORY.maxWords}: ${nplural(countWords(ta.value), T.words)}`; };
  const keep = () => { save(`story.${STORY.id}`, { headline: hl.value, text: ta.value }); count(); };
  hl.oninput = keep;
  ta.oninput = keep;
  count();
  const result = h('div', { role: 'status' });
  let ex: Exchange | undefined;
  let completed = false;
  root.append(
    h('h3', {}, tx(D.storyTitle)),
    h('p', {}, prose(STORY.brief)),
    ...STORY.materials.map((m) => h('details', { open: true }, h('summary', {}, prose(m.title)), h('div.dr-material', {}, ...prose(m.text).split('\n').map((x) => h('p', {}, x))))),
    h('label', {}, tx(D.headline), hl),
    h('label', {}, tx(D.storyText), ta), counter,
    // On a phone the materials are screens above the field: a folded copy under it saves scrolling back to check a figure or a quote.
    h('details.dr-materials-again', {}, h('summary', {}, tx(D.materialsAgain)),
      ...STORY.materials.map((m) => h('div.dr-material', {}, h('strong', {}, prose(m.title)), ...prose(m.text).split('\n').map((x) => h('p', {}, x))))),
    button(tx(D.storyCheck), () => {
      const r = checkStory(STORY, hl.value, ta.value);
      const lines = storyLines(STORY, r);
      queueMicrotask(() => { result.scrollIntoView?.({ block: 'start' }); (result.firstElementChild as HTMLElement | null)?.focus?.(); });
      result.replaceChildren(
        h('p', { tabindex: -1 }, h('strong', {}, tx(r.passed ? T.passed : T.notPassed))),
        h('h4', {}, tx(D.storyChecks)), h('ul', {}, ...lines),
        h('h4', {}, tx(D.headline)), h('ul', {}, ...headlineLines(STORY.headline, r.headline)),
      );
      // The second stage of the assignment updates the version that passed, kept apart from the draft.
      if (r.passed) save(`story.${STORY.id}.published`, { headline: hl.value, text: ta.value });
      if (r.passed) result.append(h('p.small', {}, tx(W.gradeNext)));
      ex?.dispose();
      const text = `${hl.value}\n\n${ta.value}`;
      ex = rubricBlock(STORY_RUBRIC, rubricPrompt(STORY_RUBRIC, GRADER_TEXT[language()].storyWhat, [GRADER_TEXT[language()].materials, ...STORY.materials.map((m) => `${m.title}: ${m.text}`)], text, language()), text, service, result, (ok) => { if (ok && r.passed && !completed) { completed = true; ctx.complete(); } });
      result.append(ex.el);
    }),
    result,
  );
  return { dispose() { ex?.dispose(); done(); } };
}


/** The lines of the editor's check of a whole story (the test assignment and its update). */
export function storyLines(STORY: StoryAssignment, r: StoryCheck): HTMLElement[] {
  const byId = (id: string) => STORY.facts.find((f) => f.id === id)!;
  return [
    h('li', {}, mark(r.lengthOk), `${tx(D.storyLength)} ${STORY.minWords}–${STORY.maxWords}: ${nplural(r.words, T.words)}`),
    h('li', {}, mark(!r.ledeMissing.length), tx(D.storyLede), r.ledeMissing.length ? `: ${tx(D.missingWhat)} ${factText(STORY.facts, r.ledeMissing)}` : ''),
    h('li', {}, mark(r.ledeAttributed), tx(D.storyLedeSource)),
    h('li', {}, mark(!r.missing.length), tx(D.storyFacts), r.missing.length ? `: ${tx(D.missingWhat)} ${factText(STORY.facts, r.missing)}` : ''),
    h('li', {}, mark(!r.wrong.length), tx(D.storyTrue), ...r.wrong.map((w) => h('div.small', {}, `${q(w.sentence.replace(/«/g, '„').replace(/»/g, '“'))} — ${prose(byId(w.id).explain ?? '')}`))),
    h('li', {}, mark(!r.invented.length), tx(D.qExact), r.invented.length ? `: ${r.invented.map(q).join(', ')} ${tx(D.storyNotInMaterials)}` : ''),
    h('li', {}, mark(!r.noReply.length), tx(D.storyReply), r.noReply.length ? `: ${tx(D.storyReplyWhy)} ${r.noReply.map((id) => prose(byId(STORY.replies.find((x) => x.accusation === id)!.reply).text)).join('; ')}.` : ''),
    h('li', {}, mark(!r.loaded.length), tx(D.qNeutral), r.loaded.length ? `: ${r.loaded.map(q).join(', ')} ${tx(D.qLoadedWhy)}` : ''),
    h('li', {}, mark(!r.style.length), tx(D.hlStyle), r.style.length ? `: ${r.style.map((x) => `${tx(STYLE_TEXT[x.kind])} (${q(x.sample)})`).join('; ')}` : ''),
  ];
}

export const drillWidgets: WidgetReg[] = [
  { id: 'news.drill', mount: mountDrill },
  { id: 'news.headline', mount: (el, props, ctx) => mountHeadline(el, props, ctx) },
  { id: 'news.quote', mount: mountQuote },
  { id: 'news.story', mount: (el, props, ctx) => mountStory(el, props, ctx) },
];

export type { Bi };
