#!/usr/bin/env node
// Export the text of one course module from code, for reading and proofing:
// the lessons with their presenter notes, tasks, quizzes and exam
// (text-1.<lang>.md), and the intros and how-to panels of its diagrams
// (explainer-intros.<lang>.md). Edits go into the code; these files are
// regenerated.
//
//   node scripts/export-module-text.mjs <block> <module number> <out dir> [ru|en]
//   node scripts/export-module-text.mjs deep 3 ~/projects/damn-academy/deep/module-03
//
// The module is found by its title prefix («Модуль N.»), so the number works
// before the earlier modules are merged.
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [block, numArg, outArg, langArg = 'ru'] = process.argv.slice(2);
if (!block || !numArg || !outArg) {
  console.error('usage: export-module-text.mjs <block> <module number> <out dir> [ru|en]');
  process.exit(2);
}
const num = Number(numArg);
const lang = langArg === 'en' ? 'en' : 'ru';
const other = lang === 'ru' ? 'en' : 'ru';
const out = resolve(outArg.replace(/^~/, process.env.HOME));

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' });
try {
  const mod = await server.ssrLoadModule(`/src/blocks/${block}/index.ts`);
  const upper = block.toUpperCase();
  const modules = mod[`${upper}_MODULES`];
  const def = mod.default;
  const modDef = modules.find((m) => new RegExp(`^(Модуль|Module) ${num}\\.`).test(m.title.ru) || new RegExp(`^Module ${num}\\.`).test(m.title.en));
  if (!modDef) throw new Error(`no module ${num} in ${block}`);
  const lessons = modDef.lessons.map((id) => def.lessons.find((l) => l.id === id));
  const quiz = new Map(def.quiz.map((q) => [q.id, q]));
  const exam = modDef.exam ? def.exams.find((e) => e.id === modDef.exam) : undefined;
  const expl = new Map(def.explainers.map((e) => [e.id, e]));
  const W = writer(lang);
  writeFileSync(join(mkdir(out), `text-1.${lang}.md`), moduleText(modDef, lessons, quiz, exam, expl, W));
  writeFileSync(join(out, `explainer-intros.${lang}.md`), introsText(modDef, lessons, expl, W));
  console.log(`wrote ${join(out, `text-1.${lang}.md`)} and explainer-intros.${lang}.md`);
} finally {
  await server.close();
}

function mkdir(d) { mkdirSync(d, { recursive: true }); return d; }

function writer(l) {
  const ru = l === 'ru';
  return {
    t: (b) => (b == null ? '' : typeof b === 'string' ? b : b[l] ?? ''),
    o: (b) => (b == null ? '' : typeof b === 'string' ? b : b[other] ?? ''),
    w: ru
      ? { min: 'мин.', presenter: 'Ведущему', before: 'Ведущему перед уроком.', module: 'Ведущему по модулю.', answer: 'Ответ:', skip: 'Если не хватает времени:', how: 'Как выполнять.', howSchema: 'Как пользоваться схемой.', practice: 'Практика в терминале', questions: 'Вопросы', detail: 'Подробнее', schema: 'Схема', command: 'Команда:', both: 'симулятор и настоящий кластер', sim: 'только симулятор', real: 'только настоящий кластер', exam: 'Экзамен модуля', pass: 'порог', pct: 'процентов', weight: 'вес', critical: 'обязательное', beyond: 'за пределами курса', pool: 'вариант в группе', explain: 'Вопросы «объясните»', docs: 'Задание со справкой', lesson: 'Урок', portion: 'порция', inDetail: 'в разделе «Подробнее»', intro: 'Вступление', en: 'EN', head: (m) => `Текст модуля, собранный из кода уроков (web/src/blocks/${block}/). Правки вносятся в код; этот файл служит для чтения и вычитки. Заметки ведущему (слой presenter) отмечены цитатой «Ведущему»; на сайте их показывает режим ведущего и страница плана модуля.`, introsTitle: (m) => `${m}: вступления и инструкции к схемам`, introsHead: 'Для каждой живой модели и схемы модуля: вступление перед ней (порция урока, шрифт урока) и панель «Как пользоваться схемой» (шрифт интерфейса). Файл собран из кода уроков; правки вносятся в код.' }
      : { min: 'min', presenter: 'Presenter', before: 'Presenter, before the lesson.', module: 'Presenter, for the module.', answer: 'Answer:', skip: 'If short of time:', how: 'How to do it.', howSchema: 'How to use the diagram.', practice: 'Practice in the terminal', questions: 'Questions', detail: 'More detail', schema: 'Diagram', command: 'Command:', both: 'simulator and real cluster', sim: 'simulator only', real: 'real cluster only', exam: 'Module exam', pass: 'pass mark', pct: 'percent', weight: 'weight', critical: 'critical', beyond: 'beyond the course', pool: 'variant in pool', explain: '“Explain” questions', docs: 'Task with the docs', lesson: 'Lesson', portion: 'portion', inDetail: 'under “More detail”', intro: 'Intro', en: 'RU', head: () => `The module text exported from the lesson code (web/src/blocks/${block}/). Edits go into the code; this file is for reading and proofing. Presenter notes are quoted as “Presenter”.`, introsTitle: (m) => `${m}: diagram intros and how-to panels`, introsHead: 'For every living model and diagram of the module: the intro before it (a lesson portion) and the “How to use the diagram” panel. Exported from the lesson code; edits go into the code.' },
  };
}

function presenterNote(p, W, label) {
  if (!p) return '';
  const parts = [`> *${label ?? `${W.w.presenter}, ${p.minutes} ${W.w.min}`}*`];
  if (p.note) parts.push(W.t(p.note));
  if (p.answer) parts.push(`**${W.w.answer}** ${W.t(p.answer)}`);
  if (p.skip) parts.push(`**${W.w.skip}** ${W.t(p.skip)}`);
  return parts.join(' ') + '\n\n';
}

function where(real, W) {
  if (!real) return W.w.both;
  if (real.simOnly) return `${W.w.sim}: ${W.t(real.simOnly)}`;
  if (real.realOnly) return `${W.w.real}: ${W.t(real.realOnly)}`;
  return W.w.both;
}

function task(t, i, W) {
  const chips = t.chips ? ` ${W.w.command} \`${t.chips}\`.` : '';
  return `${i + 1}. ${W.t(t.prompt)}${chips} *(${where(t.real, W)})*\n`;
}

function quizItem(q, W) {
  if (!q) return '';
  return `- ${W.t(q.prompt ?? q.question ?? q.title)}\n`;
}

function sectionText(s, ctx, W) {
  const pre = s.detail ? `*(${W.w.detail})* ` : '';
  let body = '';
  switch (s.kind) {
    case 'text':
      if (s.role === 'howto') body = `> **${W.w.how}** ${W.t(s.body)}\n\n`;
      else {
        const txt = W.t(s.body);
        body = txt.startsWith('```') ? `${txt}\n\n` : `${pre}${txt.split('\n\n').join(`\n\n${pre}`)}\n\n`;
        return body + presenterNote(s.presenter, W);
      }
      break;
    case 'explainer': {
      const e = ctx.expl.get(s.explainer);
      body = `${pre}**[${W.w.schema} ${s.explainer}: ${W.t(e?.title)}]**\n\n` + (s.howto ? `> **${W.w.howSchema}** ${W.t(s.howto)}\n\n` : '');
      break;
    }
    case 'terminal':
      body = `**[${W.w.practice}]**\n\n` + (s.intro ? `${W.t(s.intro)}\n\n` : '') + s.tasks.map((t, i) => task(t, i, W)).join('') + '\n';
      break;
    case 'widget': {
      const p = s.props ?? {};
      const lab = p.lab ?? p;
      const ids = p.tasks ?? (lab.tasks ?? []).map((t) => t.id);
      const tasks = ids.map((id) => (lab.tasks ?? []).find((t) => t.id === id)).filter(Boolean);
      body = `**[${W.w.practice}]**\n\n` + tasks.map((t, i) => task(t, i, W)).join('') + '\n';
      break;
    }
    case 'quiz':
      body = `**[${W.t(s.title) || W.w.questions}]**\n\n` + s.items.map((it) => quizItem(typeof it === 'string' ? ctx.quiz.get(it) : it, W)).join('') + '\n';
      break;
    case 'docs':
      body = `**[${W.w.docs}]** ${W.t(s.prompt)}\n\n`;
      break;
    case 'callout':
      body = `**${W.t(s.title)}** ${W.t(s.body)}\n\n`;
      break;
    default:
      body = '';
  }
  return body + presenterNote(s.presenter, W);
}

function moduleText(m, lessons, quiz, exam, expl, W) {
  let s = `# ${W.t(m.title)}\n\n${W.w.head()}\n\n`;
  if (m.presenter) s += `> *${W.w.module}* ${W.t(m.presenter)}\n\n`;
  lessons.forEach((l, i) => {
    s += `## ${i + 1}. ${W.t(l.title)}\n\n\`${l.id}\`, ${l.minutes} ${W.w.min}\n\n`;
    if (l.presenter) s += `> *${W.w.before}* ${W.t(l.presenter)}\n\n`;
    if (l.summary) s += `*${W.t(l.summary)}*\n\n`;
    for (const sec of l.sections) s += sectionText(sec, { quiz, expl }, W);
    s += '---\n\n';
  });
  if (exam) {
    const pct = Math.round(exam.pass * 100);
    s += `## ${W.w.exam}: ${W.t(exam.title)}\n\n\`${exam.id}\`${exam.minutes ? `, ${exam.minutes} ${W.w.min}` : ''}, ${W.w.pass} ${pct} ${W.w.pct}.\n\n${W.t(exam.intro)}\n\n`;
    for (const t of exam.tasks) {
      const tags = [`${W.w.weight} ${t.weight}`, t.critical && W.w.critical, t.beyond && W.w.beyond, t.pool && `${W.w.pool} ${t.pool}`].filter(Boolean).join(', ');
      const text = t.kind === 'task' ? W.t(t.task.prompt) + ` *(${where(t.task.real, W)})*` : t.kind === 'quiz' ? W.t(t.item.prompt) : W.t(t.real?.prompt ?? t.real?.title);
      s += `- **${t.id}** (${tags}): ${text}\n`;
    }
    if (exam.explain?.length) s += `\n**${W.w.explain}**\n\n` + exam.explain.map((e) => `- ${W.t(e.prompt ?? e.question)}\n`).join('');
    s += '\n';
  }
  return s.replace(/\n{3,}/g, '\n\n');
}

function introsText(m, lessons, expl, W) {
  let s = `# ${W.w.introsTitle(W.t(m.title).replace(/\..*$/, ''))}\n\n${W.w.introsHead}\n\n`;
  for (const l of lessons) {
    l.sections.forEach((sec, i) => {
      if (sec.kind !== 'explainer') return;
      const e = expl.get(sec.explainer);
      const prev = l.sections[i - 1];
      const intro = prev && prev.kind === 'text' && prev.role !== 'howto' ? prev : undefined;
      s += `## ${sec.explainer}: «${W.t(e?.title)}»\n\n${W.w.lesson} \`${l.id}\` («${W.t(l.title)}»), ${W.w.portion} \`${sec.id}\`${sec.detail ? `, ${W.w.inDetail}` : ''}.\n\n`;
      if (intro) s += `### ${W.w.intro}\n\n${W.t(intro.body)}\n\n${W.w.en}: ${W.o(intro.body)}\n\n`;
      if (sec.howto) s += `### ${W.w.howSchema.replace(/\.$/, '')}\n\n${W.t(sec.howto)}\n\n${W.w.en}: ${W.o(sec.howto)}\n\n`;
      s += '---\n\n';
    });
  }
  return s.replace(/\n{3,}/g, '\n\n');
}
