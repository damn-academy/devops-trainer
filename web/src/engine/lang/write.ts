// Free writing in a language lesson (`lang.write`), and the same writing as a
// free-answer task of a module check (ExamTask kind 'write'). The learner
// writes a short text of their own; the engine checks at once what it can
// check without a model (the length, the grammar the task needs as meaning
// units, the known slips of the module); the learner's own AI then grades
// the text on a rubric of four criteria and lists the mistakes worth fixing.
// The request and the notes are in the interface language: Russian notes in
// the Russian interface, plain English in the English one, which serves
// learners of any first language. As in the newsroom writing desks, the AI
// answer arrives by the learner's own key or is pasted back from any chat
// (relay mode), and a score above 1 counts only with a quote from the text.
// Without any AI the learner can grade the text on the same rubric honestly.

import { h } from '../../core/dom';
import { fmt, lang, t, type Bi } from '../../core/i18n';
import type { Cefr, Mounted, WidgetCtx } from '../../core/types';
import { ai } from '../ai/service';
import { exchange, type Exchange, type ExchangeAi } from '../newsroom/exchange';
import { matchQuote, meanScore, parseGrader, rubricLines, rubricPassed, verifyScores, words, type CriterionScore, type Rubric, type Score } from '../quiz/rubric';
import { loadDraft, saveDraft } from '../trainers/storage';
import { checkReply, type ReplyUnit, type ReplyVerdict, type TenseWatch } from './grade';
import { S } from './strings';
import './lang.css';

export interface WriteTask {
  id: string;
  cefr: Cefr;
  title: Bi;
  /** What to write, in the interface language. */
  brief: Bi;
  /** What the text is, in English, for the grader: "a short text by a B1 learner about…". */
  what: string;
  minWords: number;
  maxWords: number;
  /** The grammar the text must show, as meaning units (grade.ts). */
  needs: ReplyUnit[];
  /** The slips of the module to watch for (grade.ts). */
  watch?: TenseWatch;
  rubric: Rubric;
  /** The words and phrasal verbs of the module that count in the vocabulary criterion: shown to the learner and sent to the grader. */
  words?: string[];
  /** A text the field starts with when there is no draft: the text to correct in a correction task. */
  start?: string;
}

export interface WriteCheck {
  words: number;
  lengthOk: boolean;
  missing: ReplyUnit[];
  /** The known slip found in the text, as a sentence for the learner. */
  slip: string | null;
  /** Every known slip of the text, one per sentence at most, so the learner fixes them in one go and not one by one. */
  slips: string[];
  passed: boolean;
}

/** The message of a known slip, the same the dialogue drill gives. */
export function slipMessage(r: ReplyVerdict): string | null {
  if (r.ok) return null;
  if (r.bareVerb) return t(fmt(S.bareVerb, { verb: r.bareVerb }));
  if (r.presentFor) return t(fmt(S.presentFor, { phrase: r.presentFor }));
  if (r.sinceLength) return t(fmt(S.sinceLength, { phrase: r.sinceLength }));
  if (r.perfectDated) return t(fmt(S.perfectDated, { phrase: r.perfectDated }));
  if (r.missingBe) return t(fmt(S.missingBe, { phrase: r.missingBe }));
  if (r.conditional) return t(fmt(S[r.conditional.kind], { phrase: r.conditional.phrase }));
  if (r.reported) return t(fmt(S[r.reported.kind], { phrase: r.reported.phrase }));
  if (r.deduction) return t(fmt(S[r.deduction.kind], { phrase: r.deduction.phrase }));
  if (r.relative) return t(fmt(S[r.relative.kind], { phrase: r.relative.phrase }));
  if (r.pattern) return t(fmt(S[r.pattern.kind], { phrase: r.pattern.phrase }));
  if (r.articles) return t(fmt(S[r.articles.kind], { phrase: r.articles.phrase }));
  if (r.opinion) return t(fmt(S[r.opinion.kind], { phrase: r.opinion.phrase }));
  return null;
}

/** The learner's words a known slip was found in, without the rule that fixes it. */
export function slipPhrase(r: ReplyVerdict): string | null {
  if (r.ok) return null;
  return r.bareVerb ?? r.presentFor ?? r.sinceLength ?? r.perfectDated ?? r.missingBe ?? r.conditional?.phrase ?? r.reported?.phrase ?? r.deduction?.phrase ?? r.relative?.phrase ?? r.pattern?.phrase ?? r.articles?.phrase ?? r.opinion?.phrase ?? null;
}

/**
 * Every known slip of one sentence, not only the first: each detector names the
 * first slip it finds, so the words of a found slip are blanked out and the
 * sentence is read again, until nothing more is found. "I enjoy to cook and I
 * want going" then gives both slips, and so do slips of different kinds in one
 * sentence (review round of module 9, 25.12.2026).
 */
export function sentenceSlips(sentence: string, watch: TenseWatch): ReplyVerdict[] {
  const out: ReplyVerdict[] = [];
  let rest = sentence;
  for (let k = 0; k < 6; k++) {
    const r = checkReply(rest, [], watch);
    const phrase = slipPhrase(r);
    if (r.ok || !phrase) break;
    out.push(r);
    let next = rest;
    for (const part of phrase.split(' … ')) {
      const at = next.toLowerCase().indexOf(part.toLowerCase());
      if (at >= 0) next = `${next.slice(0, at)} ; ${next.slice(at + part.length)}`;
    }
    if (next === rest) break;
    rest = next;
  }
  return out;
}

/** The messages of every known slip of a text, sentence by sentence, without repeats: for replies of a role-play that no AI comments on. */
export function slipNotes(text: string, watch: TenseWatch): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?])\s+|\n+/).filter((x) => x.trim())) {
    for (const r of sentenceSlips(sentence, watch)) { const m = slipMessage(r); if (m && !out.includes(m)) out.push(m); }
  }
  return out;
}

/**
 * What the engine checks itself: length, the grammar the task needs, the known slips.
 * In a module check in "Exam" mode (`exam`) a slip is named by the learner's own words
 * only: the message of the practice mode gives the right form, which is a hint the
 * check promises not to give (persona Denis, round of module 6, 24.12.2026).
 */
const plain = (x: string) => ` ${x.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}'… ]+/gu, ' ').replace(/\s+/g, ' ').trim()} `;

export function checkWrite(task: WriteTask, text: string, exam = false): WriteCheck {
  const message = (r: ReplyVerdict) => {
    if (!exam) return slipMessage(r);
    const phrase = slipPhrase(r);
    // In a correction task a quote of a mistake still left from the given text would point at what to correct.
    if (phrase && task.start && plain(task.start).includes(plain(phrase))) return t(S.writeSlipExamLeft);
    return phrase ? t(fmt(S.writeSlipExam, { phrase })) : null;
  };
  const n = words(text).length;
  const lengthOk = n >= task.minWords && n <= task.maxWords;
  const r = checkReply(text, task.needs, task.watch ?? 'none');
  const slip = message(r);
  const missing = r.missing;
  const slips: string[] = [];
  if (slip) {
    for (const sentence of text.split(/(?<=[.!?])\s+|\n+/).filter((x) => x.trim())) {
      for (const r of sentenceSlips(sentence, task.watch ?? 'none')) {
        const m = message(r);
        if (m && !slips.includes(m)) slips.push(m);
      }
    }
    if (!slips.length) slips.push(slip);
  }
  return { words: n, lengthOk, missing, slip, slips, passed: lengthOk && !missing.length && !slip };
}

const GRADER: Record<'ru' | 'en', { intro: (what: string, cefr: string) => string; task: string; rubric: string; text: string; notes: (cefr: string) => string; json: string }> = {
  ru: {
    intro: (what, cefr) => `Ты преподаватель английского языка. Оцени письменную работу ученика, который учит английский на уровне ${cefr} по шкале CEFR. Описание работы (по-английски): ${what}.`,
    task: 'Задание, которое получил ученик:',
    rubric: 'Рубрика (каждый критерий от 0 до 3):',
    text: 'Текст ученика:',
    notes: (cefr) => `Пояснения (note, why, strong, work_on) пиши по-русски, коротко и доброжелательно: сначала что получилось, потом что исправить. Для каждого критерия в evidence приведи дословную цитату из текста ученика, на английском, как она написана. Затем выпиши до пяти ошибок, которые стоит исправить: quote — дословно слова ученика, better — исправленный вариант на английском, why — объяснение по-русски. Оценивай понятность и уровень ${cefr}, а не сходство с речью носителя.`,
    json: 'Ответь только JSON такого вида:',
  },
  en: {
    intro: (what, cefr) => `You are a teacher of English. Grade a piece of writing by a learner at CEFR level ${cefr}. It is ${what}.`,
    task: 'The task the learner was given:',
    rubric: 'Rubric (score each criterion from 0 to 3):',
    text: 'The learner’s text:',
    notes: (cefr) => `Write note, strong and work_on, and the why of each fix, in plain English that a ${cefr} learner understands, briefly and kindly: first what works, then what to fix. For each criterion, give as evidence an exact quote from the learner’s text. Then list up to five mistakes worth fixing: quote is the learner’s exact words, better is a corrected version, why is a short reason. Grade for clarity and for the ${cefr} level, not for how close the text is to a native speaker.`,
    json: 'Answer only with JSON of this form:',
  },
};

/** The grading request to the learner's AI, in the interface language. */
export function writePrompt(task: WriteTask, text: string, language: 'ru' | 'en'): string {
  const G = GRADER[language];
  const note = language === 'ru' ? 'пояснение' : 'note';
  return [
    G.intro(task.what, task.cefr),
    '',
    G.task,
    task.brief[language],
    '',
    G.rubric,
    ...rubricLines(task.rubric, language),
    ...(task.words?.length ? ['', `${language === 'ru' ? 'Слова модуля для критерия о словаре' : 'The words of the module for the vocabulary criterion'}: ${task.words.join(', ')}.`] : []),
    '',
    G.text,
    '"""',
    text,
    '"""',
    '',
    G.notes(task.cefr),
    G.json,
    `{"answers":[{"q":"text","criteria":[${task.rubric.criteria.map((c) => `{"id":"${c.id}","score":0,"evidence":"…","note":"${note}"}`).join(',')}]}],"fixes":[{"quote":"…","better":"…","why":"…"}],"summary":{"strong":["…"],"work_on":["…"]}}`,
  ].join('\n');
}

export interface Fix { quote: string; better: string; why: string }

/** The mistakes the AI lists, kept only when the quote is really in the text. */
export function parseFixes(answer: string, text: string): Fix[] {
  const start = answer.indexOf('{'), end = answer.lastIndexOf('}');
  if (start < 0 || end <= start) return [];
  try {
    const d = JSON.parse(answer.slice(start, end + 1)) as { fixes?: unknown };
    if (!Array.isArray(d.fixes)) return [];
    return (d.fixes as Record<string, unknown>[])
      .filter((f) => f && typeof f.quote === 'string' && typeof f.better === 'string' && f.quote.trim() && matchQuote(f.quote as string, text, 0.2).ok)
      .slice(0, 5)
      .map((f) => ({ quote: f.quote as string, better: f.better as string, why: typeof f.why === 'string' ? f.why : '' }));
  } catch {
    return [];
  }
}

export interface WritingOptions {
  /** Where the draft is kept across reloads. */
  draftKey: string;
  /** In a module check in exam mode the engine's own list of checks is still shown: it is the task, not a hint. */
  exam?: boolean;
  /**
   * The score of the task from 0 to 1, or null when it has no rubric grade (yet, or any more after the text changed).
   * `passed`: the text passed the platform checks and reaches the pass level of the rubric on every criterion.
   */
  onScore?(score: number | null, how: 'engine' | 'ai' | 'self', passed?: boolean): void;
  /** The text passed the engine's checks (the lesson section is done). */
  onPass?(): void;
  service?: ExchangeAi;
}

const mark = (ok: boolean) => h('span.lw-mark', { 'aria-hidden': 'true' }, ok ? '✓ ' : '⨯ ');

/** The writing field, the engine's checks, the AI grade and the self-grade. */
export function mountWriting(host: HTMLElement, task: WriteTask, o: WritingOptions): Mounted {
  const service = o.service ?? ai();
  const language = lang() === 'ru' ? 'ru' : 'en';
  const area = h('textarea.lang-input.lw-text', { rows: 9, lang: 'en', spellcheck: 'true', 'aria-label': t(S.writeField) }) as HTMLTextAreaElement;
  area.value = loadDraft<string>(o.draftKey, task.start ?? '');
  const counter = h('span.small.muted', { 'aria-live': 'polite' });
  const count = () => { counter.textContent = t(fmt(S.writeCount, { n: words(area.value).length, min: task.minWords, max: task.maxWords })); };
  count();
  const result = h('div.lw-result', { role: 'status' });
  let ex: Exchange | undefined;
  let lastCheck: WriteCheck | null = null;
  /** Whether the text was checked and the learner's own grade, so a reload shows them again. */
  const stateKey = `${o.draftKey}.state`;
  const saved = loadDraft<{ checked?: boolean; self?: number[]; last?: number[] }>(stateKey, {});
  /** The learner's own grade of the last checked text, kept to be picked again after a new check. */
  let lastSelf: number[] | null = saved.self ?? saved.last ?? null;
  area.addEventListener('input', () => {
    saveDraft(o.draftKey, area.value); count();
    // A grade of the text before the edit still stands on screen: say that it belongs to the old text, instead of keeping its advice about crosses that are gone.
    const grade = result.querySelector('.lw-grade, .lw-checks');
    if (grade && !result.querySelector('.lw-stale')) result.prepend(h('p.lw-stale.small', { role: 'status' }, t(S.writeStale)));
  });
  const checkBtn = h('button.btn.primary', { type: 'button' }, t(S.writeCheck)) as HTMLButtonElement;
  const label = (u: ReplyUnit) => (typeof u.label === 'string' ? u.label : t(u.label));

  const showGrade = (scores: CriterionScore[], how: 'ai' | 'self', fixes: Fix[] = [], summary?: { strong?: string[]; work_on?: string[] }) => {
    result.querySelector('.lw-grade')?.remove();
    // A text passes when every criterion reaches the pass level: a good average cannot hide one weak criterion.
    const passed = rubricPassed(task.rubric, scores) && scores.every((x) => x.score >= task.rubric.pass);
    const mean = meanScore(scores);
    // In a module check a self-grade earns at most half the task: the learner cannot see their own mistakes, and nothing checks the grade.
    const capped = o.exam && how === 'self';
    o.onScore?.(lastCheck?.passed ? (capped ? Math.min(mean / 3, 0.5) : mean / 3) : 0, how, !!lastCheck?.passed && passed);
    result.append(h('section.lw-grade', {},
      h('h4', {}, t(how === 'ai' ? S.writeAiGrade : S.writeSelfGrade)),
      h('ul.lw-crit', {}, ...task.rubric.criteria.map((c) => {
        const sc = scores.find((x) => x.id === c.id);
        const n = sc?.score ?? 0;
        return h('li', {}, h('b', {}, `${t(c.title)}: ${n}/3`), ` — ${t(c.anchors[n])}`, sc?.lowered ? h('span.small.muted', {}, ` (${t(S.writeQuoteMissing)})`) : null, sc?.note ? h('div.small', {}, sc.note) : null);
      })),
      h('p', {}, t(fmt(S.writeTotal, { n: scores.reduce((a, x) => a + x.score, 0), max: task.rubric.criteria.length * 3 }))),
      ...(() => {
        // Every criterion below the top score and what its next score asks for, the weakest first: naming only
        // one left the learner guessing about the others (personas Natalya and Denis, round of module 10).
        const weak = task.rubric.criteria.map((c) => ({ c, n: scores.find((x) => x.id === c.id)?.score ?? 0 })).filter((x) => x.n < 3).sort((a, b) => a.n - b.n);
        return weak.map((w) => h('p.small.lw-next', {}, t(fmt(S.writeNextStep, { title: t(w.c.title), next: t(w.c.anchors[(w.n + 1) as Score]) }))));
      })(),
      h('p', {}, h('strong', {}, t(!lastCheck?.passed ? S.writeRubricEngineFirst : passed ? S.writeRubricPass : !o.exam && mean === 0 ? S.writeRubricZero : how === 'self' ? S.writeRubricMoreSelf : S.writeRubricMore))),
      o.exam && how === 'self' ? h('p.small', {}, t(S.writeSelfCap)) : null,
      o.exam && !lastCheck?.passed ? h('p.small', {}, t(S.writeExamZero)) : null,
      fixes.length ? h('div', {}, h('h4', {}, t(S.writeFixes)), h('ul.lw-fixes', {}, ...fixes.map((f) => h('li', {}, h('s', { lang: 'en' }, f.quote), ' → ', h('b', { lang: 'en' }, f.better), f.why ? h('div.small', {}, f.why) : null)))) : null,
      summary?.strong?.length ? h('p.small', {}, `${t(S.writeStrong)}: ${summary.strong.join('; ')}`) : null,
      summary?.work_on?.length ? h('p.small', {}, `${t(S.writeWorkOn)}: ${summary.work_on.join('; ')}`) : null,
    ));
  };

  const graded = (text: string) => (answer: string) => {
    const g = parseGrader(answer);
    result.querySelector('.lw-failed')?.remove();
    if (!g?.answers[0]?.criteria.some((c) => task.rubric.criteria.some((r) => r.id === c.id))) {
      result.append(h('p.lw-failed', { role: 'status' }, t(S.writeGraderFailed)));
      return;
    }
    const scores = verifyScores(g.answers[0].criteria.filter((c) => task.rubric.criteria.some((r) => r.id === c.id)), text);
    ex?.dispose();
    showGrade(scores, 'ai', parseFixes(answer, text), g.summary);
  };

  /** The rubric as radio buttons: the learner grades the text honestly when no AI is at hand. */
  const selfGrade = () => {
    // The learner's last grade stays picked after the text is checked again: a fix of two words should not mean grading every criterion anew.
    const picks = new Map<string, Score>(lastSelf ? task.rubric.criteria.map((c, i) => [c.id, (lastSelf![i] ?? 0) as Score]) : []);
    const done = h('button.btn', { type: 'button', disabled: picks.size < task.rubric.criteria.length }, t(S.writeSelfDone)) as HTMLButtonElement;
    const groups = task.rubric.criteria.map((c) => h('fieldset.lw-self', {}, h('legend', {}, t(c.title)), ...c.anchors.map((a, i) => {
      const input = h('input', { type: 'radio', name: `${task.id}-${c.id}`, value: String(i), checked: picks.get(c.id) === i }) as HTMLInputElement;
      input.addEventListener('change', () => { picks.set(c.id, i as Score); done.disabled = picks.size < task.rubric.criteria.length; });
      return h('label', {}, input, ` ${i} — ${t(a)}`);
    })));
    done.addEventListener('click', () => {
      const scores = task.rubric.criteria.map((c) => ({ id: c.id, score: picks.get(c.id) ?? 0, evidence: null }));
      lastSelf = scores.map((x) => x.score);
      saveDraft(stateKey, { checked: true, self: lastSelf });
      showGrade(scores, 'self');
    });
    return h('details.lw-selfbox', { open: !!lastSelf }, h('summary', {}, t(S.writeSelf)), h('p.small', {}, t(S.writeSelfHow)), ...groups, done);
  };

  checkBtn.addEventListener('click', () => {
    const text = area.value.trim();
    const c = checkWrite(task, text, !!o.exam);
    const regraded = lastCheck !== null && result.querySelector('.lw-grade') !== null;
    saveDraft(stateKey, { checked: true, ...(lastSelf ? { last: lastSelf } : {}) });
    lastCheck = c;
    ex?.dispose();
    // A new check drops the old grade: it was given to another text.
    o.onScore?.(null, 'engine');
    result.replaceChildren(
      h('h4', {}, t(S.writeEngine)),
      h('ul.lw-checks', {},
        h('li', {}, mark(c.lengthOk), t(fmt(S.writeCount, { n: c.words, min: task.minWords, max: task.maxWords }))),
        ...task.needs.map((u) => h('li', {}, mark(!c.missing.includes(u)), label(u))),
        ...c.slips.map((x) => h('li', {}, mark(false), x)),
      ),
      h('p', {}, h('strong', {}, t(c.passed ? S.writeEnginePass : o.exam ? S.writeEngineMoreExam : S.writeEngineMore))),
      ...(regraded ? [h('p.small', {}, t(lastSelf ? S.writeRegradeKept : S.writeRegrade))] : []),
    );
    if (c.passed) o.onPass?.();
    if (!text) return;
    ex = exchange(writePrompt(task, text, language), graded(text), service, 1400);
    result.append(h('h4', {}, t(S.writeAiTitle)), h('p.small', {}, t(S.writeAiHow)), ex.el, selfGrade());
  });

  const root = h('section.lang-trainer.lang-write', {},
    h('h3', {}, t(task.title)),
    h('p', {}, t(task.brief)),
    task.words?.length ? h('p.small.muted', {}, t(fmt(S.writeWords, { list: task.words.join(', ') }))) : null,
    // The rubric is shown before the writing, so the grade does not punish for what nobody asked for.
    // Open, with every level of every criterion: the learner sees what each score asks for before writing a word.
    h('details.lw-rubric-preview', { open: true },
      h('summary', {}, t(S.writeRubricPreview)),
      h('ul.small', {}, ...task.rubric.criteria.map((c) => h('li', {}, h('strong', {}, t(c.title)),
        h('ul', {}, ...c.anchors.map((a, n) => h('li', {}, `${n} — ${t(a)}`)))))),
      h('p.small', {}, t(fmt(S.writeRubricPassLine, { n: task.rubric.pass }))),
    ),
    h('label.lang-label', {}, t(S.writeField), area),
    counter,
    h('div.tr-actions', {}, checkBtn),
    result,
  );
  host.append(root);
  // After a reload: run the check again on the saved text and bring back the learner's own grade.
  if (saved.checked && area.value.trim()) {
    checkBtn.click();
    if (saved.self?.length === task.rubric.criteria.length) {
      showGrade(task.rubric.criteria.map((c, i) => ({ id: c.id, score: (saved.self![i] ?? 0) as Score, evidence: null })), 'self');
      saveDraft(stateKey, saved);
      task.rubric.criteria.forEach((c, i) => { const r = root.querySelector<HTMLInputElement>(`input[name="${task.id}-${c.id}"][value="${saved.self![i]}"]`); if (r) r.checked = true; });
    }
  }
  return { dispose: () => { ex?.dispose(); root.remove(); }, describe: () => `Writing: ${task.id}, ${words(area.value).length} words` };
}

export interface WriteProps { task: WriteTask }

/** The lesson widget: the section is done once the text passes the engine's checks; the AI grade is advice. */
export function mountWrite(el: HTMLElement, p: WriteProps, ctx: WidgetCtx): Mounted {
  let done = false;
  return mountWriting(el, p.task, {
    draftKey: `lang.write.${ctx.lessonId}.${ctx.sectionId}`,
    // The lesson counts once the text passes the platform checks and reaches the pass level of the rubric on every
    // criterion, by the AI's grade or the learner's own: a self-grade of 1 of 3 is a text the rubric does not accept
    // (review round of module 8, 25.12.2026).
    onScore: (score, how, passed) => {
      if (how === 'engine' || score === null) return;
      ctx.record({ kind: 'x.lang.write', task: p.task.id, score, how, passed: !!passed });
      if (passed && !done) { done = true; ctx.complete(); }
    },
  });
}
