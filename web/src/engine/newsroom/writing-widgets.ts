// Widgets of the writing tasks of course 1 (news.write) and of the second
// stage of the test assignment (news.update). The checks live in writing.ts;
// these functions draw the materials and the fields, keep drafts across
// reloads, show what the engine found, offer the AI grade and mark the
// section done when the text passes every check.

import { h } from '../../core/dom';
import type { Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { ai } from '../ai/service';
import { news1Data } from '../../newsroom/news1-data';
import { news1Writing, writingTask } from '../../newsroom/news1-writing';
import type { Exchange, ExchangeAi } from './exchange';
import { STYLE_TEXT } from './explain';
import { T, nplural, tx } from './strings';
import { D, W, q } from './drill-strings';
import { prose } from './world';
import { rubricPrompt, type StoryMaterial } from './drills';
import { button, frame, language, load, mark, rubricBlock, save, storyLines } from './drill-widgets';
import { checkUpdate, checkWriting, forLevel, writingText, type PartCheck, type RuleResult, type WritingPart } from './writing';
import type { StyleIssue } from './claims';
import { words } from '../quiz/rubric';

const lines = (text: string) => prose(text).split('\n').map((x) => h('p', {}, x));
const material = (m: StoryMaterial, open = true) => h('details', { open }, h('summary', {}, prose(m.title)), h('div.dr-material', {}, ...lines(m.text)));
const sizeText = (part: WritingPart, n: number) => `${tx(W.length)} ${part.min}–${part.max}: ${nplural(n, part.line ? W.chars : T.words)}`;
const noteText = (n: { sample?: string; text: string }, rule: RuleResult['rule']): string => {
  const text = rule === 'style' ? tx(STYLE_TEXT[n.text as StyleIssue['kind']]) : prose(n.text);
  if (!n.sample) return text;
  const sample = q(n.sample.replace(/«/g, '„').replace(/»/g, '“'));
  return text ? `${sample} — ${text}` : sample;
};

const LABEL: Record<RuleResult['rule'], typeof W.lede> = {
  length: W.length, lede: W.lede, ledeSource: W.ledeSource, facts: W.facts, wrong: W.wrong, attributed: W.attributed, opinions: W.opinions,
  quotes: W.quotes, exact: W.exact, meaning: W.meaning, reply: W.reply, loaded: W.loaded, banned: W.banned, needs: W.banned,
  bait: W.bait, question: W.question, style: W.style, paragraphs: W.paragraphs, top: W.top, last: W.last, repeat: W.repeat,
  ledeLength: W.ledeLength, paraLength: W.paraLength, qcount: W.qcount, qdouble: W.qdouble, qleading: W.qleading, qclosed: W.qclosed, privacy: W.privacy,
};

/** Names in the course world keep their capital letter when a note continues a sentence. */
const NAME = /^(?:Холм|Ример|Сунд|Энг|Заречь|Нордвик|Северн|Эрик|Густав|Ольг|Ларс|Беннетт|Грили|Holm|Rimer|Sund|Eng|Riverside|Nordwick|North|Erik|Gustav|Olga|Lars|Bennett|Greeley|I(?![\p{L}]))/u;
const lowerFirst = (s: string) => (NAME.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** The list of checks of one field. */

function partLines(part: WritingPart, c: PartCheck): HTMLElement[] {
  return c.results.map((r) => {
    let label = r.label ?? tx(LABEL[r.rule]);
    if (part.letter && r.rule === 'facts') label = tx(W.factsLetter);
    if (part.letter && r.rule === 'wrong') label = tx(W.wrongLetter);
    if (r.rule === 'length') label = sizeText(part, c.size);
    if (r.rule === 'paragraphs') label = `${tx(W.paragraphs)} ${part.paragraphs}`;
    if (r.rule === 'ledeLength') label = `${tx(W.ledeLength)} ${part.ledeMax}`;
    if (r.rule === 'paraLength') label = `${tx(W.paraLength)} ${part.firstParaMax}`;
    if (r.rule === 'qcount') label = part.questions?.max ? `${tx(W.qcountRange)} ${part.questions.min}–${part.questions.max}` : `${tx(W.qcount)} ${part.questions?.min}`;
    if (r.rule === 'qclosed') label = `${tx(W.qclosed)} ${part.questions?.closed}`;
    if (r.rule === 'top') label = `${tx(W.top)} ${r.label}`;
    let notes = r.notes;
    let tail = '';
    if ((r.rule === 'qdouble' || r.rule === 'qleading' || r.rule === 'qclosed' || r.rule === 'ledeLength') && notes.length) {
      const why = tx(r.rule === 'qdouble' ? W.qdoubleWhy : r.rule === 'qleading' ? W.qleadingWhy : r.rule === 'qclosed' ? W.qclosedWhy : W.ledeLong);
      notes = notes.map((n) => ({ sample: n.sample, text: why }));
    }
    if (r.rule === 'qcount' && notes.length) {
      const why = { short: W.qShort, copied: W.qCopied, noverb: W.qNoVerb, repeat: W.qRepeat } as Record<string, typeof W.qShort>;
      notes = notes.map((n) => ({ sample: n.sample, text: tx(why[n.text] ?? W.qShort) }));
    }
    if (r.rule === 'facts' || r.rule === 'lede' || r.rule === 'top' || r.rule === 'reply') {
      tail = notes.length ? ` — ${tx(D.missingWhat)} ${notes.map((n) => prose(lowerFirst(n.text))).join('; ')}` : '';
      notes = [];
    }
    if (r.rule === 'last' && notes.length) {
      tail = `: ${notes.map((n) => prose(n.text)).join('; ')}`;
      notes = [];
    }
    if (r.rule === 'exact' && notes.length) {
      tail = `: ${notes.map((n) => q(n.sample ?? '')).join(', ')} — ${tx(W.notInMaterials)}`;
      notes = [];
    }
    if (r.rule === 'loaded' && notes.length) {
      tail = `: ${notes.map((n) => q(n.sample ?? '')).join(', ')} ${tx(D.qLoadedWhy)}`;
      notes = [];
    }
    if (r.rule === 'bait' && notes.length) {
      tail = `: ${notes.map((n) => q(n.sample ?? '')).join(', ')}`;
      notes = [];
    }
    const hint = r.rule === 'ledeSource' && !r.ok ? [h('div.small', {}, tx(W.ledeSourceHint))] : [];
    return h('li', { style: 'list-style: none' }, mark(r.ok), label, tail, ...notes.map((n) => h('div.small', {}, noteText(n, r.rule))), ...hint);
  });
}

function cutLines(c: PartCheck): HTMLElement | null {
  if (!c.cuts?.length) return null;
  return h('div', {}, h('h4', {}, tx(W.cut)), h('p.small', {}, tx(W.cutHint)), h('ul', {}, ...c.cuts.map((x) => h('li', {}, `${tx(W.cutKeep)} ${nplural(x.keep, T.keep)}: `, x.lost.length ? `${tx(W.cutLost)} ${x.lost.map((s) => prose(lowerFirst(s))).join('; ')}` : tx(W.cutNothing)))));
}

function field(part: WritingPart, value: string, onInput: (v: string) => void): { el: HTMLElement; input: HTMLInputElement | HTMLTextAreaElement } {
  const input = part.line
    ? (h('input', { type: 'text', 'aria-label': part.label, value }) as HTMLInputElement)
    : (h('textarea', { rows: part.max > 100 ? 12 : part.max > 50 ? 7 : 4, 'aria-label': part.label }) as HTMLTextAreaElement);
  if (!part.line) input.value = value;
  const counter = h('span.small', { 'aria-live': 'polite' });
  const count = () => { counter.textContent = sizeText(part, part.line ? [...input.value.trim()].length : words(input.value).length); };
  input.oninput = () => { onInput(input.value); count(); };
  count();
  const el = h('div.dr-field', {}, h('label', {}, h('strong', {}, prose(part.label)), part.hint ? h('span.small', {}, ` ${prose(part.hint)}`) : null, input), counter);
  return { el, input };
}

// ── A writing task ────────────────────────────────────────────────────────────

export function mountWrite(el: HTMLElement, props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai()): Mounted {
  const { root, done } = frame(el);
  const found = writingTask((props as { task?: string } | undefined)?.task ?? '', language());
  if (!found) {
    root.textContent = tx(W.missing);
    return { dispose: done };
  }
  const task = forLevel(found, ctx.level);
  const texts: Record<string, string> = load<Record<string, string>>(`w.${task.id}`) ?? {};
  const result = h('div', { role: 'status', style: 'scroll-margin-top: 6rem' });
  let ex: Exchange | undefined;
  let completed = false;
  const fields = task.parts.map((p) => field(p, texts[p.id] ?? '', (v) => { texts[p.id] = v; save(`w.${task.id}`, texts); }));
  root.append(
    h('h3', {}, prose(task.title)),
    h('p', {}, prose(task.brief)),
    ...task.materials.map((m) => material(m)),
    ...fields.map((f) => f.el),
    // On a phone the materials are screens above the fields: a folded copy under them saves scrolling back.
    h('details.dr-materials-again', {}, h('summary', {}, tx(D.materialsAgain)), ...task.materials.map((m) => h('div.dr-material', {}, h('strong', {}, prose(m.title)), ...lines(m.text)))),
    button(tx(W.check), () => {
      const r = checkWriting(task, texts);
      const out: HTMLElement[] = [h('p', { tabindex: -1 }, h('strong', {}, tx(r.passed ? T.passed : T.notPassed)))];
      r.parts.forEach((c, i) => {
        const part = task.parts[i];
        out.push(h('h4', {}, task.parts.length > 1 ? prose(part.label) : tx(W.checks)), h('ul', {}, ...partLines(part, c)));
        const cuts = cutLines(c);
        if (cuts) out.push(cuts);
      });
      result.replaceChildren(...out);
      queueMicrotask(() => { result.scrollIntoView?.({ block: 'start' }); (result.firstElementChild as HTMLElement | null)?.focus?.(); });
      if (r.passed) result.append(h('p.small', {}, tx(W.gradeNext)));
      ex?.dispose();
      const text = writingText(task, texts);
      ex = rubricBlock(task.rubric, rubricPrompt(task.rubric, task.what, ['MATERIALS THE STUDENT HAD:', ...task.materials.map((m) => `${m.title}: ${m.text}`), ...(task.parts.length > 1 ? ['THE STUDENT FILLED IN SEVERAL FIELDS; GRADE THEM TOGETHER.'] : [])], text, language()), text, service, result, (ok) => { if (ok && r.passed && !completed) { completed = true; ctx.complete(); } });
      result.append(ex.el);
    }),
    result,
  );
  return { dispose() { ex?.dispose(); done(); } };
}

// ── The test assignment, part 2: the update ──────────────────────────────────

export function mountUpdate(el: HTMLElement, _props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai()): Mounted {
  const { root, done } = frame(el);
  const { STORY } = news1Data(language());
  const { SECOND } = news1Writing(language());
  const FIRST = STORY.materials;
  const published = load<{ headline: string; text: string }>(`story.${STORY.id}.published`);
  if (!published) {
    root.append(h('h3', {}, tx(D.storyTitle)), h('p.nr-msg', { role: 'status' }, tx(W.updateNeedsFirst), ' ', h('a', { href: '#/lesson/journalist-1.test' }, tx(W.updateFirstLink))));
    return { dispose: done };
  }
  const draft = load<{ line: string; headline: string; text: string; note: string }>(`update.${SECOND.id}`) ?? { line: '', headline: published.headline, text: published.text, note: '' };
  const keep = () => save(`update.${SECOND.id}`, draft);
  const line = field(SECOND.line, draft.line, (v) => { draft.line = v; keep(); });
  const hl = h('input', { type: 'text', 'aria-label': tx(D.headline), value: draft.headline }) as HTMLInputElement;
  hl.oninput = () => { draft.headline = hl.value; keep(); };
  const ta = h('textarea', { rows: 14, 'aria-label': tx(W.storyPart) }) as HTMLTextAreaElement;
  ta.value = draft.text;
  const counter = h('span.small', { 'aria-live': 'polite' });
  const count = () => { counter.textContent = `${tx(D.storyLength)} ${SECOND.story.minWords}–${SECOND.story.maxWords}: ${nplural(words(ta.value).length, T.words)}`; };
  ta.oninput = () => { draft.text = ta.value; keep(); count(); };
  count();
  const note = h('textarea', { rows: 4, 'aria-label': tx(W.note) }) as HTMLTextAreaElement;
  note.value = draft.note;
  note.oninput = () => { draft.note = note.value; keep(); };
  const result = h('div', { role: 'status', style: 'scroll-margin-top: 6rem' });
  let ex: Exchange | undefined;
  let completed = false;
  root.append(
    h('h3', {}, tx(W.updateTitle)),
    h('p', {}, prose(SECOND.brief)),
    h('details', {}, h('summary', {}, tx(W.published)), h('div.dr-material', {}, h('p', {}, h('strong', {}, published.headline)), ...published.text.split('\n').map((x) => h('p', {}, x)))),
    h('h4', {}, tx(W.newMaterials)),
    ...SECOND.materials.map((m) => material(m)),
    line.el,
    h('label', {}, tx(D.headline), hl),
    h('label', {}, tx(W.storyPart), ta), counter,
    h('label', {}, tx(W.note), note),
    h('details.dr-materials-again', {}, h('summary', {}, tx(D.materialsAgain)), ...SECOND.materials.map((m) => h('div.dr-material', {}, h('strong', {}, prose(m.title)), ...lines(m.text)))),
    h('details', {}, h('summary', {}, tx(W.firstMaterials)), ...FIRST.map((m) => h('div.dr-material', {}, h('strong', {}, prose(m.title)), ...lines(m.text)))),
    button(tx(W.updateCheck), () => {
      const r = checkUpdate(SECOND, published.text, draft.line, draft.headline, draft.text, draft.note);
      const c = r.correction;
      const correction: HTMLElement[] = c.needed
        ? [h('li', {}, mark(c.ok), tx(W.correctionNeeded), c.written ? '' : `: ${tx(W.correctionMissing)}`), ...(c.check ? [h('ul', {}, ...partLines(SECOND.note, c.check))] : [])]
        : [h('li', {}, mark(c.ok), tx(W.correctionNotNeeded), c.written ? `: ${tx(W.correctionExtra)}` : '')];
      result.replaceChildren(
        h('p', { tabindex: -1 }, h('strong', {}, tx(r.passed ? T.passed : T.notPassed))),
        h('h4', {}, tx(W.updateLine)), h('ul', {}, ...partLines(SECOND.line, r.line)),
        h('h4', {}, tx(D.storyChecks)), h('ul', {}, ...storyLines(SECOND.story, r.story),
          h('li', {}, mark(!r.stale.length), tx(W.stale), ...r.stale.map((n) => h('div.small', {}, noteText(n, 'wrong'))))),
        h('h4', {}, tx(W.note)), h('ul', {}, ...correction),
      );
      queueMicrotask(() => { result.scrollIntoView?.({ block: 'start' }); (result.firstElementChild as HTMLElement | null)?.focus?.(); });
      if (r.passed) result.append(h('p.small', {}, tx(W.gradeNext)));
      ex?.dispose();
      const text = `PUBLISHED VERSION:\n${published.headline}\n${published.text}\n\nUPDATED VERSION:\n${draft.line}\n${draft.headline}\n${draft.text}\n\nCORRECTION NOTE:\n${draft.note || '(none)'}`;
      ex = rubricBlock(SECOND.rubric, rubricPrompt(SECOND.rubric, 'an update of a published news story and its correction note', ['MATERIALS OF THE ORIGINAL STORY:', ...FIRST.map((m) => `${m.title}: ${m.text}`), 'NEW MATERIALS AFTER PUBLICATION:', ...SECOND.materials.map((m) => `${m.title}: ${m.text}`), 'A correction is right whenever the published text had a wrong figure, even if the error came from a source; saying where the error came from is not shifting the blame.'], text, language()), text, service, result, (ok) => { if (ok && r.passed && !completed) { completed = true; ctx.complete(); } });
      result.append(ex.el);
    }),
    result,
  );
  return { dispose() { ex?.dispose(); done(); } };
}

export const writingWidgets: WidgetReg[] = [
  { id: 'news.write', mount: (el, props, ctx) => mountWrite(el, props, ctx) },
  { id: 'news.update', mount: (el, props, ctx) => mountUpdate(el, props, ctx) },
];
