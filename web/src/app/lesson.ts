import { PRODUCTS } from '../core/products';
import { installSectionKeys } from './section-keys';
import { PRESENTER_UI, presenterAside, presenterOn, presenterToggle } from './presenter';
import { mountTaskDocument } from '../engine/trainers/document';

/** Widgets that already hold the practice result: a field of their own, or a terminal that checks the work itself. */
/** A department simulator holds game moves, not the written task, so it is not listed here. */
const FIELD_WIDGETS = new Set(['rubric', 'roleplay', 'signal-feed', 'marketing.dns-lab']);
/** Widgets that check the learner's work by facts: a practice text right before one states its task. */
const FACT_WIDGETS = new Set(['code', 'tm', 'lambda']);
/** XLSX templates are worked on in the file; CSV cards of the metrics course keep their own calculation field. */
const isSpreadsheet = (props: unknown) => { const file = props && typeof props === 'object' && 'file' in props ? props.file : undefined; return typeof file === 'string' && !file.startsWith('metrics-') && file !== 'ru-intensifiers-lint'; };
// The lesson page: sections in order (re-ordered for Experienced: the
// challenge comes first, 08 §5.2), progress auto-saved after every section.

import { renderInline } from '../core/markdown';
import { clear, h, icon } from '../core/dom';
import { bi, lang, t, UI, type Bi } from '../core/i18n';
import { registry } from '../core/registry';
import { href, rerender } from '../core/router';
import { store } from '../core/store';
import type { Level, Mounted, Section, TextSection } from '../core/types';
import { emptyState, levelBadge, levelFor, setDescription, setTitle, sourcesBlock, type Page } from './common';
import { renderSection } from './sections';
import { blockCrumbs } from './common';
import { selfReviewedWidgets } from './task-guidance';
import { creditedByModuleCheck, isQuizCheck, lessonComplete, lessonStatus } from './status';

/** Experienced learners start with the challenge: the first practice section moves up after the hook. */
export function orderSections(sections: Section[], level: Level): Section[] {
  const visible = sections.filter((s) => !s.levels || s.levels.includes(level));
  if (level !== 'experienced') return visible;
  const pi = visible.findIndex((s) => s.step === 'practice');
  if (pi <= 0) return visible;
  const hook = visible.findIndex((s) => s.step === 'hook');
  const out = [...visible];
  const [p] = out.splice(pi, 1);
  out.splice(hook >= 0 ? hook + 1 : 0, 0, p);
  return out;
}

/** What a section is called in the "what is left" note at the end of a lesson. */
/** Names of the trainers by what the learner does in them, so «still to do» lists can tell two trainers apart. */
export const WIDGET_NAMES: Record<string, ReturnType<typeof bi>> = {
  'lang.rule': bi('правило', 'the rule'),
  'lang.vocab': bi('карточки слов', 'the word cards'),
  'lang.gaps': bi('текст с пропусками', 'the gap fill'),
  'lang.dictation': bi('диктант', 'the dictation'),
  'lang.shadowing': bi('повтор за диктором', 'repeating after the speaker'),
  'lang.write': bi('письменное задание', 'the writing task'),
  'roleplay': bi('ролевая игра', 'the role-play'),
  'lang.phrasal': bi('фразовые глаголы', 'the phrasal verbs'),
  'lang.dialogue': bi('диалог', 'the dialogue'),
  'audio.player': bi('прослушивание записи', 'the recording'),
  'cozystack.lab': bi('лабораторная работа', 'the lab'),
  'linux.lab': bi('лабораторная работа', 'the lab'),
  'net.reallab': bi('лабораторная работа', 'the lab'),
  'iac.cloudlab': bi('лабораторная работа', 'the lab'),
  'deep.operator-lab': bi('лабораторная работа', 'the lab'),
};

export function sectionName(s: Section, n: number): string {
  const ru = lang() === 'ru';
  // A title that already has quotes gets the inner kind: «Линия времени до „сейчас“».
  const q = (x: string) => ru ? `«${x.replace(/«/g, '„').replace(/»/g, '“')}»` : `“${x.replace(/“/g, '‘').replace(/”/g, '’')}”`;
  if ('title' in s && s.title) return q(t(s.title));
  switch (s.kind) {
    case 'terminal':
      return t(bi('задания в терминале', 'the terminal tasks'));
    case 'docs':
      return t(bi('задание со справкой', 'the documentation task'));
    case 'quiz':
      return t(bi('вопросы для самопроверки', 'the check questions'));
    case 'explainer': {
      const title = registry.explainers.get(s.explainer)?.title;
      return title ? q(t(title)) : t(bi('схема', 'the diagram'));
    }
    case 'widget': {
      // A widget with a title of its own (an editor «Проверьте свои предсказания», a machine) is named by it,
      // so the learner finds which of several editors is left (persona round of 31.12.2026).
      const own = s.props && typeof s.props === 'object' && 'title' in s.props ? (s.props as { title?: unknown }).title : undefined;
      if (own && typeof own === 'object' && 'ru' in own && 'en' in own) return q(t(own as Bi));
      // A widget without a name of its own is called by its kind of work, never «тренажёр», which is the name of the whole site.
      return t(WIDGET_NAMES[s.widget] ?? bi('задание', 'the exercise'));
    }
    case 'text':
      // Sections are not numbered on the page, so "section 5" cannot be found; a text is named by its first words, which the learner can find on the page.
      {
        // A glossary link [[id|text]] shows its text, and a markdown link [text](url) its text (personas C1 round 2: «[[cozy.kafka|Kafka]]» stood in the line).
        // Service comments (`<!-- table: cards -->`) never reach the page, so they never name a
        // section; an underscore inside a word is part of a name (`kubernetes_manifest`), only one
        // at a word's edge is emphasis (review round 23.12.2026, КОР-4/1, КОР-4/2).
        const body = t(s.body).replace(/<!--[\s\S]*?-->/g, '').trim();
        // A section that is only a code block is named by what it shows, not by its first characters:
        // «Осталось пройти: «host: "" etcd: false…»» told nothing (proofreading C2, 30.12.2026, КОР-4/5, КОР-4/7).
        const fence = /^```[^\n]*\n([\s\S]*?)\n?```$/.exec(body);
        if (fence) {
          const first = fence[1].split('\n').find((l) => l.trim())?.trim() ?? '';
          const cmd = /^\$\s+(\S+(?:\s+[^\s|>]+){0,2})/.exec(first);
          return cmd ? `${t(bi('вывод команды', 'the output of'))} ${q(nameWords(cmd[1].split(/\s+/)).join(' '))}` : t(bi('фрагмент кода', 'the code sample'));
        }
        const words = (x: string) => nameWords(x.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`#>]/g, '').replace(/(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, '').trim().split(/\s+/).slice(0, 4)).join(' ').replace(/[.,:;!?]+$/, '');
        // A table starts with its header row, which a table shown as cards does not print:
        // the table is named by the first cell of its first row, the title of its first card.
        if (body.startsWith('|')) {
          const row = body.split('\n').map((l) => l.trim()).filter((l) => l.startsWith('|') && !/^\|[\s|:-]+\|?$/.test(l))[1];
          const cell = row ? words(row.split('|')[1] ?? '') : '';
          if (cell) return `${t(bi('таблица', 'the table'))} ${q(`${cell}…`)}`;
        }
        const start = words(body);
        return start ? q(`${start}…`) : t(s.step === 'try' ? bi('текст задания', 'the task text') : bi('текст урока', 'the lesson text'));
      }
    default:
      return t(bi(`раздел ${n}`, `section ${n}`));
  }
}

/**
 * The first words that name a section: a section that opens with a command is named by the
 * command without its JSON argument, and a long unbroken word is shortened, because
 * «$ cat credential-request.json {"apiVersion":…}» stretched the list wider than a phone
 * screen (re-check round 24.12.2026, Н-2).
 */
export function nameWords(words: string[]): string[] {
  const json = words.findIndex((w, i) => i > 0 && /^['"]?[{[]/.test(w));
  return (json > 0 ? words.slice(0, json) : words).map((w) => (w.length > 28 ? `${w.slice(0, 27)}…` : w));
}

/**
 * The «still to do» list: sections that share a name (eight untitled text
 * sections are all «the lesson text») appear once, with their number, and
 * point at the first of them (persona report 14-alexey: «the lesson text,
 * the lesson text, …» ten times).
 */
export function leftItems(names: string[]): { name: string; first: number }[] {
  const out: { name: string; first: number; count: number }[] = [];
  names.forEach((name, i) => {
    const seen = out.find((x) => x.name === name);
    if (seen) seen.count++;
    else out.push({ name, first: i, count: 1 });
  });
  const ru = lang() === 'ru';
  const parts = (n: number) => ru
    ? `${n}\u00a0${n % 10 === 1 && n % 100 !== 11 ? 'раздел' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'раздела' : 'разделов'}`
    : `${n} sections`;
  return out.map(({ name, first, count }) => ({ name: count > 1 ? `${name} (${parts(count)})` : name, first }));
}

/**
 * On a lesson of a language course module, the way past what the learner
 * already knows: the module check, which credits the lessons when passed. A
 * learner who came by a link to the lesson never saw it on the course page.
 */
function moduleCheckHint(lessonId: string): HTMLElement | null {
  const lesson = registry.lessons.get(lessonId);
  const block = lesson ? registry.blocks.get(lesson.block) : undefined;
  const mod = block?.cefr ? block.modules?.find((m) => m.exam && m.lessons.includes(lessonId)) : undefined;
  const exam = mod?.exam ? registry.exams.get(mod.exam) : undefined;
  if (!exam || !isQuizCheck(exam) || lessonComplete({ id: lessonId })) return null;
  return h('p.small.lesson-check-hint', {}, t(bi('Если тема модуля вам знакома, можно не проходить уроки подряд, а сразу сдать ', 'If you already know the topic of this module, you can skip the lessons and take ')),
    h('a', { href: href({ name: 'exam', id: exam.id }) }, t(bi('проверку модуля', 'the module check'))),
    t(bi(': сданная проверка засчитает все его уроки.', ': passing it counts all its lessons as done.')));
}

export function lessonPage(id: string, focusSection?: string): Page {
  const lesson = registry.lessons.get(id);
  if (!lesson) return { el: emptyState(UI.notFound, undefined, { label: UI.backHome, href: href({ name: 'home' }) }) };
  const block = registry.blocks.get(lesson.block);
  const level = levelFor(lesson.block);
  const cefr = registry.blocks.get(lesson.block)?.cefr;
  const index = block ? block.lessons.indexOf(lesson.id) : 0;
  const total = block ? block.lessons.length : 1;
  setTitle(t(lesson.title), block ? t(block.title) : '');
  setDescription(t(lesson.summary));
  store.record({ kind: 'lesson.open', lesson: lesson.id });

  const shown = orderSections(lesson.sections, level);
  // Sections under «Подробнее» are optional: they do not count towards the lesson.
  const sections = shown.filter((s) => !s.detail);
  const presenter = presenterOn();
  const hook = lesson.sections.find(s => s.kind === 'text' && s.step === 'hook');
  const summary = t(lesson.summary);
  const showSummary = summary && !(hook?.kind === 'text' && t(hook.body).trim() === summary.trim());
  const doneSet = new Set(store.state.lessons[lesson.id]?.sections ?? []);
  const bar = h('div.lesson-progress', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': sections.length, 'aria-label': t(UI.progress) }, h('span'));
  const finished = () => store.state.lessons[lesson.id]?.status === 'done';
  // Progress belongs to the lesson, not to the level: a lesson finished at
  // another level, or credited by the level check, shows as complete here too.
  const updateBar = () => {
    const n = lessonComplete(lesson) ? sections.length : sections.filter((s) => doneSet.has(s.id)).length;
    bar.setAttribute('aria-valuenow', String(n));
    (bar.firstChild as HTMLElement).style.width = `${sections.length ? (n / sections.length) * 100 : 0}%`;
  };
  const doneText = h('span');
  const doneBanner = h('div.lesson-done', {}, h('span.st-icon.ok', { 'aria-hidden': 'true' }, '✓'), doneText);
  // A course taken for fun shows no progress at all (Block.casual).
  const casual = !!block?.casual;
  if (casual) bar.hidden = true;
  const updateBanner = () => {
    const st = lessonStatus(lesson);
    doneBanner.hidden = casual || (st !== 'done' && st !== 'credited');
    doneText.textContent = t(st === 'credited' && creditedByModuleCheck(lesson.id)
      ? bi('Урок засчитан проверкой модуля. Его можно пройти, чтобы повторить тему: когда все разделы будут пройдены, он будет отмечен как пройденный.', 'This lesson is credited by the module check. You can take it as a refresher: once every section is done, it is marked as done.')
      : st === 'credited'
      ? bi('Урок зачтён проверкой уровня. Его можно пройти, чтобы повторить тему: прогресс от этого не изменится.', 'This lesson is credited by the level check. You can take it as a refresher; your progress stays the same.')
      // A lesson without concepts of its own adds nothing to Review, so the banner does not promise it.
      : lesson.introduces.length
      ? bi('Урок пройден. Его понятия добавлены в раздел «Повторение»: тренажёр напомнит о них через несколько дней.', 'Lesson done. Its concepts are now in Review, and the trainer will bring them back in a few days.')
      : bi('Урок пройден.', 'Lesson done.'));
  };
  updateBanner();
  // A lesson counts once every section is done, and before, it says at the
  // end which sections are left: a learner who reached the summary saw no
  // sign of what kept the lesson open (learner report, 30.11.2026).
  const leftList = h('span.lesson-left-list');
  // A lesson with folds «Подробнее» says that they are not among the sections to do: next to the fold's
  // «можно пропустить» the bare «все его разделы» read as a contradiction (persona p31 Арвид, 31.12.2026).
  const hasFolds = shown.some((s) => s.detail);
  const leftNote = h('p.lesson-left', { role: 'status', hidden: true }, t(hasFolds
    ? bi('Урок засчитывается, когда пройдены все его разделы, кроме свёрнутых под «Подробнее». Осталось пройти: ', 'A lesson counts once all its sections are done, except those folded under “More detail”. Still to do: ')
    : bi('Урок засчитывается, когда пройдены все его разделы. Осталось пройти: ', 'A lesson counts once all its sections are done. Still to do: ')), leftList);
  const isHowto = (s: Section) => s.kind === 'text' && s.role === 'howto';
  const updateLeft = () => {
    // A lesson credited by a module check but taken again still lists what is left, so the learner can finish it.
    const left = finished() || (lessonComplete(lesson) && !creditedByModuleCheck(lesson.id)) ? [] : sections.filter((s) => !doneSet.has(s.id) && !isHowto(s));
    leftNote.hidden = casual || !left.length || doneSet.size === 0;
    clear(leftList);
    leftItems(left.map((s) => sectionName(s, sections.indexOf(s) + 1))).forEach(({ name, first }, i) => {
      const s = left[first];
      if (i) leftList.append(', ');
      leftList.append(h('a', { href: `#s-${s.id}`, onclick: (e: Event) => { e.preventDefault(); document.getElementById(`s-${s.id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, name));
    });
    if (left.length) leftList.append('.');
    // A model counts once every step of one of its runs was shown; trying the knobs alone does not count it (persona round 24.12.2026).
    // In a language course it also counts once every exercise of the lesson is done (review round of module 8, 25.12.2026).
    if (left.some((s) => s.kind === 'explainer')) leftList.append(' ', t(cefr
      ? bi('Схема засчитывается, когда вы прошли все её шаги, например кнопкой «Проиграть», или когда выполнены все остальные задания урока.', 'A model counts once you have gone through all its steps, for example with “Play”, or once every other exercise of the lesson is done.')
      : bi('Схема засчитывается, когда вы увидели все шаги одного её показа: пройдите их кнопкой «Шаг вперёд» или «Проиграть». Схема из одного шага засчитывается после первого действия на ней.', 'A model counts once you have seen every step of one of its runs: go through them with “Step forward” or “Play”. A model of one step counts after your first action on it.')));
  };
  // Text and callouts count when they are seen. A learner who goes straight to
  // a task (a click into its field scrolls the page past the text) has passed
  // the reading above it, so finishing the task counts that reading too;
  // otherwise the lesson stayed open with «Осталось пройти: текст урока»
  // until a reload happened to show the text (review round of 11.12.2026).
  const readByView = (s: Section) => s.kind === 'callout' || (s.kind === 'widget' && s.widget === 'lang.rule') || (s.kind === 'text' && !written.has(s.id));
  const record = (sid: string) => {
    if (doneSet.has(sid)) return;
    doneSet.add(sid);
    store.record({ kind: 'section.done', lesson: lesson.id, section: sid });
    body.querySelector(`#s-${CSS.escape(sid)}`)?.classList.add('seen');
  };
  const markDone = (sid: string) => {
    const at = sections.findIndex((s) => s.id === sid);
    if (at >= 0 && !readByView(sections[at])) sections.slice(0, at).filter(readByView).forEach((s) => record(s.id));
    record(sid);
    // A «Как пользоваться» panel is an instruction, not a part of the lesson to pass: the first thing the learner
    // completes counts it, and it never stands in «Осталось пройти» (designer persona, lab of module 1, 01.01.2027).
    sections.filter(isHowto).forEach((s) => record(s.id));
    // In a language course the model shows the rule the exercises train: a learner who has done every exercise of the
    // lesson has shown the rule, so the model counts too and does not keep the lesson open (persona Natalya, round of module 8).
    if (cefr && sections.every((s) => s.kind === 'explainer' || doneSet.has(s.id))) sections.filter((s) => s.kind === 'explainer').forEach((s) => record(s.id));
    updateBar();
    updateLeft();
    if (!finished() && sections.every((s) => doneSet.has(s.id))) {
      store.record({ kind: 'lesson.done', lesson: lesson.id, concepts: lesson.introduces });
      updateBanner();
      updateBar();
    }
  };

  const standaloneCourse = PRODUCTS.some(p => p.kind === 'course' && p.id === lesson.block);
  // A practice text of a standalone course is a written task, finished in the self-review document,
  // unless it only states the task of the element after it: a quiz it leads into (`lead`) or an element
  // that checks the work by facts (an editor, a machine, a model). Before, every practice paragraph of
  // csintro, such as «Ответьте на три таких вопроса» above a quiz, got an empty «Ваш текст» field, and
  // the lesson stayed open until the learner wrote something into it (persona round of 31.12.2026).
  const checksItself = (s: Section | undefined) => !!s && (s.kind === 'explainer' || (s.kind === 'widget' && (FACT_WIDGETS.has(s.widget) || /^(csintro|csmath)\./.test(s.widget))));
  const nextElement = (i: number) => sections.slice(i + 1).find((x) => x.kind !== 'callout' && !(x.kind === 'text' && x.role === 'howto'));
  const written = new Set(sections.filter((s, i) => standaloneCourse && s.kind === 'text' && s.step === 'practice' && !s.lead && !checksItself(nextElement(i))).map((s) => s.id));
  const mounts: Mounted[] = [];
  const body = h('div.lesson-body');
  // Practice of a business course is written down once per lesson: one
  // document after the last practice step, or nothing when a trainer widget
  // already gives the learner a field of its own. Finishing it (or that
  // widget) completes every practice step of the lesson.
  const practice = sections.filter((s): s is TextSection => s.kind === 'text' && written.has(s.id));
  const fieldWidget = sections.some((s) => s.kind === 'widget' && FIELD_WIDGETS.has(s.widget));
  const lastPractice = practice[practice.length - 1];
  const sharedDocument = !!lastPractice && !fieldWidget;
  // A spreadsheet template is worked on in its file; with a task document on
  // the page, finishing the document completes the template section too.
  // A self-reviewed calculator has no finish button of its own then either.
  const spreadsheets = sharedDocument ? sections.filter((s) => s.kind === 'widget' && ((s.widget === 'template' && isSpreadsheet(s.props)) || selfReviewedWidgets.has(s.widget))) : [];
  const donePractice = () => [...practice, ...spreadsheets].forEach((p) => markDone(p.id));
  const renderOne = (s: Section, into: HTMLElement) => {
    const widgetDone = s.kind === 'widget' && FIELD_WIDGETS.has(s.widget) ? (sid: string) => { markDone(sid); donePractice(); } : markDone;
    const r = renderSection(s, { lesson, block: lesson.block, level, index, count: total, manualTextCompletion: s.kind === 'text' && written.has(s.id), isDone: doneSet.has(s.id), casual, sharedDocument, done: widgetDone });
    if (doneSet.has(s.id)) r.el.classList.add('seen');
    const aside = presenter ? presenterAside(s.presenter, s.detail) : null;
    if (aside) r.el.prepend(aside);
    into.append(r.el);
    if (r.mounted) mounts.push(r.mounted);
    if (s === lastPractice && !fieldWidget) {
      const task = practice.map((p) => t(p.body)).join('\n\n');
      mounts.push(mountTaskDocument(r.el, `${lesson.id}.${s.id}`, t(s.title ?? lesson.title), task, donePractice, practice.every((p) => doneSet.has(p.id))));
    }
  };
  // Consecutive detail sections share one fold. Its sections are rendered on
  // the first opening, so explainers and machines inside measure a visible box.
  const folds = new Map<string, HTMLDetailsElement>();
  for (let i = 0; i < shown.length; i++) {
    const s = shown[i];
    if (!s.detail) {
      renderOne(s, body);
      continue;
    }
    const group: Section[] = [];
    while (i < shown.length && shown[i].detail) group.push(shown[i++]);
    i--;
    const inner = h('div.lsec-more-body');
    const fold = h('details.lsec-more', { id: `s-more-${group[0].id}` },
      h('summary', {}, h('span.lsec-more-title', {}, t(bi('Подробнее', 'More detail'))), h('span.lsec-more-hint.muted', {}, t(bi('этот раздел можно пропустить: урок засчитывается и без него', 'optional: the lesson counts without this part')))),
      inner) as HTMLDetailsElement;
    let rendered = false;
    const open = () => { if (!rendered) { rendered = true; group.forEach((g) => renderOne(g, inner)); } };
    fold.addEventListener('toggle', () => { if (fold.open) open(); });
    for (const g of group) folds.set(g.id, fold);
    body.append(fold);
  }

  const next = block ? registry.lessons.get(block.lessons[index + 1]) : undefined;
  const prev = block ? registry.lessons.get(block.lessons[index - 1]) : undefined;

  const el = h(
    'article.lesson',
    { 'data-level': level },
    h(
      'header.lesson-head',
      {},
      blockCrumbs(lesson.block),
      h('h1', {}, t(lesson.title)),
      showSummary ? h('p.lede', {}, ...renderInline(summary)) : null,
      moduleCheckHint(lesson.id),
      h(
        'div.lesson-meta',
        {},
        // A language course shows its CEFR level; the presentation levels (beginner…) belong to the IT courses.
        cefr ? h('span.badge', {}, cefr) : levelBadge(level),
        h('span.badge.tier', { class: `tier-${lesson.tier}` }, t(UI.tiers[lesson.tier])),
        lesson.minutes ? h('span.muted', {}, `${lesson.minutes} ${t(bi('мин', 'min'))}`) : null,
        h('span.muted', {}, `${t(bi('Урок', 'Lesson'))} ${index + 1} / ${total}`),
        presenter ? h('span.badge.presenter-badge', {}, t(PRESENTER_UI.mode)) : null,
        presenter && planOf(lesson.id) ? h('a.small', { href: href(planOf(lesson.id)!) }, t(PRESENTER_UI.plan)) : null,
        presenter ? presenterToggle(rerender) : null,
      ),
      presenter && lesson.presenter ? presenterAside({ note: lesson.presenter }) : null,
      bar,
    ),
    body,
    leftNote,
    doneBanner,
    // In the English interface a language lesson lists only its English sources: the Russian ones explain the rules in Russian.
    sourcesBlock(cefr && lang() === 'en' ? { en: lesson.sources.en, ru: lesson.sources.en } : lesson.sources),
    lesson.verifiedVersion ? h('footer.small.muted', {}, t(bi(`Сверено с версией ${lesson.verifiedVersion}.`, `Verified with version ${lesson.verifiedVersion}.`))) : null,
    h(
      'nav.lesson-nav',
      {},
      prev ? h('a.btn.ghost', { href: href({ name: 'lesson', id: prev.id }) }, icon('prev'), t(prev.title)) : h('span'),
      next ? h('a.btn.primary', { href: href({ name: 'lesson', id: next.id }) }, t(next.title), icon('next')) : block ? h('a.btn.primary', { href: href(standaloneCourse ? { name: 'courses' } : { name: 'block', id: block.id }) }, t(standaloneCourse ? bi('Каталог курсов', 'Course catalog') : block.title), icon('next')) : h('span'),
    ),
  );
  const tableCleanups = Array.from(el.querySelectorAll<HTMLElement>('.md-table-scroll')).map(scroll => {
    const frame = h('div.md-table-frame');
    scroll.replaceWith(frame); frame.append(scroll);
    const hint = h('span.md-table-hint', { 'aria-hidden': 'true', hidden: true }, '→');
    frame.append(hint);
    let touched = false;
    const update = () => {
      const overflow = scroll.scrollWidth > scroll.clientWidth + 1;
      frame.classList.toggle('overflowing', overflow && scroll.scrollLeft < scroll.scrollWidth - scroll.clientWidth - 1);
      hint.hidden = !overflow || touched;
    };
    const onScroll = () => { if (scroll.scrollLeft > 0) touched = true; update(); };
    scroll.addEventListener('scroll', onScroll);
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update); observer?.observe(scroll);
    const table = scroll.querySelector('table');
    if (table) observer?.observe(table);
    const frameId = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    let disposed = false;
    void document.fonts?.ready.then(() => { if (!disposed) update(); });
    return () => { disposed = true; cancelAnimationFrame(frameId); observer?.disconnect(); window.removeEventListener('resize', update); scroll.removeEventListener('scroll', onScroll); };
  });
  updateBar();
  updateLeft();
  if (focusSection) {
    const fold = folds.get(focusSection);
    if (fold && !fold.open) fold.open = true;
    requestAnimationFrame(() => el.querySelector(`#s-${CSS.escape(focusSection)}`)?.scrollIntoView({ block: 'start' }));
  } else if (cefr && doneSet.size && !lessonComplete(lesson)) {
    // A language lesson opened again in the middle returns to the first section not done yet,
    // instead of wherever the browser restores the scroll while the trainers load.
    const resume = sections.find((s) => !doneSet.has(s.id));
    if (resume) {
      window.setTimeout(() => el.querySelector(`#s-${CSS.escape(resume.id)}`)?.scrollIntoView({ block: 'start' }), 400);
    }
  }
  const removeKeys = installSectionKeys(el, lesson.id);
  return { el, dispose: () => { removeKeys(); tableCleanups.forEach(clean => clean()); mounts.forEach(m => m.dispose()); } };
}

export { lessonStatus } from './status';

/** The plan page of the course session (module) that holds this lesson. */
/** The plan of a lesson that carries presenter notes. */
function planOf(lessonId: string): { name: 'plan'; id: string } | undefined {
  const lesson = registry.lessons.get(lessonId);
  return lesson && (lesson.presenter || lesson.sections.some((s) => s.presenter)) ? { name: 'plan', id: lessonId } : undefined;
}
