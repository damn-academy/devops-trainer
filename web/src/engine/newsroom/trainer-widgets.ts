// Widgets of the three journalism trainers. The checks live in trainers.ts;
// these functions only draw, collect the answer and mark the section done.

import { h } from '../../core/dom';
import type { Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { parseGrader, verifyScores, type CriterionScore } from '../quiz/rubric';
import { randomSeed } from '../deptsim/model';
import { ai } from '../ai/service';
import { trainerData } from '../../newsroom/trainer-data';
import { lang } from '../../core/i18n';
import { exchange, type Exchange, type ExchangeAi } from './exchange';
import { css } from './widget';
import { T, nplural, tx } from './strings';
import { prose } from './world';
import { q } from './drill-strings';
import { LEDE_RUBRIC, VERDICTS, checkFactcheck, checkLede, checkPyramid, ledeRubricPrompt, shuffled, type FactcheckAnswer, type Verdict } from './trainers';

const mark = (ok: boolean) => (ok ? '✓ ' : '✗ ');
function frame(el: HTMLElement): { root: HTMLElement; done(): void } {
  const root = h('div.newsroom');
  const style = h('style', {}, css);
  el.append(style, root);
  return { root, done: () => { root.remove(); style.remove(); } };
}
const button = (label: string, onclick: () => void) => {
  const b = h('button.btn', { type: 'button' }, label) as HTMLButtonElement;
  b.onclick = onclick;
  return b;
};

/** Props of the lede trainer: which fact sets this lesson uses (all by default). */
export interface LedeProps { items?: string[] }
/** Props of the pyramid trainer: which story this lesson uses (the library story by default). */
export interface PyramidProps { item?: string }

export function mountLede(el: HTMLElement, props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai(), now: () => number = () => Date.now()): Mounted {
  const { root, done } = frame(el);
  const language = lang() === 'en' ? 'en' : 'ru';
  const wanted = (props as LedeProps | undefined)?.items;
  const all = trainerData(language).LEDES;
  const LEDES = wanted?.length ? all.filter((l) => wanted.includes(l.id)) : all;
  let index = randomSeed() % LEDES.length;
  let started = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let ex: Exchange | undefined;
  const draw = () => {
    clearInterval(timer);
    ex?.dispose();
    const item = LEDES[index];
    root.replaceChildren(h('h3', {}, tx(T.lede)), h('p', {}, prose(item.situation)));
    const box = h('div');
    const startBtn = button(tx(T.ledeStart), () => {
      // One timer per fact set: a second press would restart the clock and erase the lede.
      startBtn.disabled = true;
      started = now();
      const left = h('p', { role: 'timer' });
      const ta = h('textarea', { rows: 4, 'aria-label': tx(T.lede) }) as HTMLTextAreaElement;
      const result = h('div', { role: 'status' });
      const tick = () => {
        const rest = item.seconds - Math.floor((now() - started) / 1000);
        left.textContent = rest > 0 ? `${tx(T.left)}: ${nplural(rest, T.seconds)}` : tx(T.timeUp);
      };
      tick();
      timer = setInterval(tick, 500);
      queueMicrotask(() => box.scrollIntoView?.({ block: 'start' }));
      box.replaceChildren(h('ul', {}, ...item.facts.map((f) => h('li', {}, prose(f.text)))), left, ta, button(tx(T.ledeCheck), () => {
        clearInterval(timer);
        // The clock stops with the check; the verdict is brought into view.
        left.textContent = `${tx(T.left)}: ${nplural(Math.max(0, item.seconds - Math.floor((now() - started) / 1000)), T.seconds)} · ${tx(T.stopped)}`;
        queueMicrotask(() => result.scrollIntoView?.({ block: 'start' }));
        const r = checkLede(item, ta.value, (now() - started) / 1000);
        result.replaceChildren(
          h('p', {}, h('strong', {}, tx(r.passed ? T.passed : T.notPassed))),
          h('ul', {},
            h('li', {}, mark(r.lengthOk), lengthLine(item.minWords, item.maxWords, r.words)),
            h('li', {}, mark(!r.missing.length), r.missing.length ? `${tx(T.essentialsMissing)}: ${r.missing.map((id) => prose(item.facts.find((f) => f.id === id)!.text)).join(' ')}` : tx(T.essentials)),
            h('li', {}, mark(!r.rumours.length), r.rumours.length ? tx(T.rumoursFound).replace('{x}', r.rumours.map((id) => q(prose(item.facts.find((f) => f.id === id)!.text).replace(/\.$/, ''))).join('; ')) : tx(T.rumours)),
            h('li', {}, mark(r.attribution), tx(T.attribution)),
            h('li', {}, mark(!r.opinion.length), tx(T.noOpinion), r.opinion.length ? `: ${tx(T.opinionFound)} ${r.opinion.map((w) => (w === '!' ? tx(T.bang) : q(w))).join(', ')}` : ''),
            h('li', {}, mark(r.inTime), tx(T.inTime)),
            h('li', {}, mark(r.oneSentence), tx(r.oneSentence ? T.oneSentence : T.manySentences)),
            h('li', {}, mark(!r.wrongNumbers.length && !r.negated.length), r.wrongNumbers.length || r.negated.length
              ? [r.wrongNumbers.length ? tx(T.wrongNumbers).replace('{x}', r.wrongNumbers.map(q).join(', ')) : '', r.negated.length ? tx(T.negated).replace('{x}', r.negated.map((id) => q(prose(item.facts.find((f) => f.id === id)!.text).replace(/\.$/, ''))).join('; ')) : ''].filter(Boolean).join(' ')
              : tx(T.factsRight)),
            h('li', {}, mark(r.joined), tx(r.joined ? T.joined : T.notJoined))),
          h('p.small', {}, tx(T.selfCheck)),
        );
        if (r.passed) ctx.complete();
        ex?.dispose();
        const text = ta.value;
        const graded = (answer: string) => {
          // Chat apps often turn straight quotes into typographic ones; the grader JSON needs straight quotes.
          const g = parseGrader(answer.replace(/[“”„]/g, '"'));
          if (!g?.answers[0]?.criteria?.length) {
            // A cut-off or malformed answer: say so and keep the request open for another try.
            result.querySelector('.nr-grader-failed')?.remove();
            result.append(h('p.nr-msg.nr-grader-failed', { role: 'status' }, tx(T.graderFailed)));
            return;
          }
          // A later successful grade replaces the message about a failed one.
          result.querySelector('.nr-grader-failed')?.remove();
          const scores: CriterionScore[] = verifyScores(g.answers[0].criteria, text);
          ex?.dispose();
          result.querySelector('p.small')?.remove();
          result.append(h('h4', {}, tx(T.ledeRubric)), h('ul', {}, ...LEDE_RUBRIC.criteria.map((c) => {
            const s = scores.find((x) => x.id === c.id);
            return h('li', {}, `${tx(c.title)}: ${s ? s.score : 0}/3`, s?.lowered ? ` (${tx(T.notConfirmed)})` : '', s?.note ? ` — ${s.note}` : '');
          })));
        };
        ex = exchange(ledeRubricPrompt(item, text, language), graded, service, 900);
        result.append(ex.el);
      }), result);
    });
    root.append(startBtn, box);
    // Other facts: a second press confirms when a lede is already started, so a slip does not erase it.
    let armed = false;
    const next = button(tx(T.ledeNext), () => {
      const typed = (box.querySelector('textarea') as HTMLTextAreaElement | null)?.value.trim();
      if (typed && !armed) {
        armed = true;
        next.textContent = tx(T.ledeNextConfirm);
        return;
      }
      index = (index + 1) % LEDES.length;
      draw();
    });
    root.append(next);
  };
  draw();
  return { dispose() { clearInterval(timer); ex?.dispose(); done(); } };
}

export function mountPyramid(el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const { PYRAMIDS } = trainerData(lang() === 'en' ? 'en' : 'ru');
  const wanted = (props as PyramidProps | undefined)?.item;
  const PYRAMID = PYRAMIDS.find((x) => x.id === wanted) ?? PYRAMIDS[0];
  const { root, done } = frame(el);
  let order = shuffled(PYRAMID, randomSeed());
  const result = h('div', { role: 'status' });
  // The start of a paragraph, cut at a word boundary.
  const start = (id: string) => {
    const text = prose(PYRAMID.paragraphs.find((p) => p.id === id)!.text);
    if (text.length <= 70) return text;
    const cut = text.slice(0, 70);
    return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
  };
  const lostText = (id: string) => q(start(id));
  const draw = () => {
    const list = h('ol', {}, ...order.map((pid, i) => h('li', {},
      h('p', {}, prose(PYRAMID.paragraphs.find((p) => p.id === pid)!.text)),
      h('div.nr-row', {},
        i > 0 ? button(tx(T.up), () => { [order[i - 1], order[i]] = [order[i], order[i - 1]]; order = [...order]; result.replaceChildren(); draw(); }) : null,
        i < order.length - 1 ? button(tx(T.down), () => { [order[i + 1], order[i]] = [order[i], order[i + 1]]; order = [...order]; result.replaceChildren(); draw(); }) : null))));
    root.replaceChildren(h('h3', {}, tx(T.pyramid)), h('p', {}, prose(PYRAMID.title)), list, button(tx(T.pyramidCheck), () => {
      const r = checkPyramid(PYRAMID, order);
      result.replaceChildren(
        h('p', {}, h('strong', {}, tx(r.passed ? T.passed : T.notPassed))),
        h('p', {}, tx(T.order).replace('{k}', String(r.correctPairs)).replace('{n}', String(r.pairs)).replace('{p}', String(r.score))),
        r.misplaced.length
          ? h('ul', {}, ...r.misplaced.map((m) => {
            const why = PYRAMID.paragraphs.find((p) => p.id === m.id)?.why;
            return h('li', {}, `${q(start(m.id))} ${tx(m.move === 'up' ? T.moveUp : T.moveDown)}.`, why ? h('div.small', {}, prose(why)) : null);
          }))
          : h('p', {}, tx(T.allInPlace)),
        h('h4', {}, tx(T.cut)),
        h('ul', {}, ...r.cuts.map((c) => h('li', {}, c.lost.length
          ? h('span.nr-false', {}, tx(T.cutLose).replace('{n}', nplural(c.keep, T.keep)).replace('{x}', c.lost.map(lostText).join('; ')))
          : tx(T.cutKeep).replace('{n}', nplural(c.keep, T.keep))))));
      if (r.passed) ctx.complete();
    }), result);
  };
  draw();
  return { dispose: done };
}

export function mountFactcheck(el: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const { DOSSIER } = trainerData(lang() === 'en' ? 'en' : 'ru');
  const { root, done } = frame(el);
  const answers: FactcheckAnswer[] = DOSSIER.claims.map((c) => ({ claim: c.id, verdict: '', doc: '', quote: '' }));
  const result = h('div', { role: 'status' });
  const vLabel = (v: Verdict) => tx(T[`v${v}` as 'vtrue']);
  root.append(h('h3', {}, tx(T.factcheck)), h('p', {}, prose(DOSSIER.title)),
    ...DOSSIER.docs.map((d) => h('details', {}, h('summary', {}, `${prose(d.title)} — ${prose(d.outlet)}`), h('p', {}, prose(d.text)))),
    ...DOSSIER.claims.map((c, i) => {
      const verdict = h('select', { 'aria-label': tx(T.verdict) }, h('option', { value: '' }, '—'), ...VERDICTS.map((v) => h('option', { value: v }, vLabel(v)))) as HTMLSelectElement;
      verdict.onchange = () => { answers[i].verdict = verdict.value as Verdict | ''; };
      const docSel = h('select', { 'aria-label': tx(T.evidence) }, h('option', { value: '' }, '—'), ...DOSSIER.docs.map((d) => h('option', { value: d.id }, prose(d.title)))) as HTMLSelectElement;
      docSel.onchange = () => { answers[i].doc = docSel.value; };
      const quote = h('textarea', { rows: 2, 'aria-label': tx(T.quote) }) as HTMLTextAreaElement;
      quote.oninput = () => { answers[i].quote = quote.value; };
      return h('section', {}, h('p', {}, h('strong', {}, prose(c.text))), h('label', {}, tx(T.verdict), ' ', verdict), h('label', {}, tx(T.evidence), ' ', docSel), h('label', {}, tx(T.quote), quote));
    }),
    button(tx(T.fcCheck), () => {
      const r = checkFactcheck(DOSSIER, answers);
      result.replaceChildren(h('p', {}, h('strong', {}, `${tx(r.passed ? T.passed : T.notPassed)} · ${r.score}%`)), h('ul', {}, ...r.results.map((x) => {
        const c = DOSSIER.claims.find((y) => y.id === x.claim)!;
        if (x.unanswered) return h('li', {}, mark(false), prose(c.text), ` — ${tx(T.unanswered)}`);
        const why = [!x.verdictOk && tx(T.wrongVerdict), x.satireTrap && tx(T.satire), !x.satireTrap && !x.docOk && tx(T.wrongDoc), !x.quoteOk && tx(x.quoteOffTopic ? T.quoteOffTopic : T.quoteMissing)].filter(Boolean).join('; ');
        return h('li', {}, mark(x.ok), prose(c.text), why ? ` — ${why}` : '', h('div.small', {}, prose(c.explain)));
      })));
      if (r.passed) ctx.complete();
    }), result);
  return { dispose: done };
}

/** «Длина от 20 до 40 слов: в вашем лиде 23 слова». */
export const lengthLine = (min: number, max: number, words: number): string =>
  tx(T.length).replace('{min}', String(min)).replace('{max}', String(max)).replace('{n}', nplural(words, T.words));

export const trainerWidgets: WidgetReg[] = [
  { id: 'news.lede', mount: (el, props, ctx) => mountLede(el, props, ctx) },
  { id: 'news.pyramid', mount: mountPyramid },
  { id: 'news.factcheck', mount: mountFactcheck },
];

