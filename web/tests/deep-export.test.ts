// Exports the Russian source text of a module of the course `deep` from code
// into ~/projects/damn-academy/deep/module-NN/ (text-*.ru.md, entities.ru.md,
// explainer-intros.ru.md, presenter.ru.md), so the text the editor reads is
// the text the site shows. Runs only when asked:
//   DEEP_EXPORT_MODULE=9 DEEP_EXPORT_DIR=~/projects/damn-academy/deep/module-09 vitest run tests/deep-export.test.ts

import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { registry } from '../src/core/registry';
import type { Lesson, Section } from '../src/core/types';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { DEEP_EXAMS, DEEP_LESSONS, DEEP_MODULES } from '../src/blocks/deep';

const N = Number(process.env.DEEP_EXPORT_MODULE ?? 0);
const DIR = process.env.DEEP_EXPORT_DIR ?? '';

type Bi = { ru: string; en: string };
const isBi = (v: unknown): v is Bi => !!v && typeof v === 'object' && typeof (v as Bi).ru === 'string' && typeof (v as Bi).en === 'string' && Object.keys(v as object).length === 2;

/** Every Russian string of a value, with the path of keys that leads to it. */
function texts(v: unknown, path: string[] = [], out: [string, string][] = [], seen = new Set<unknown>()): [string, string][] {
  if (!v || typeof v !== 'object' || seen.has(v)) return out;
  seen.add(v);
  if (isBi(v)) {
    out.push([path.join('.'), v.ru]);
    return out;
  }
  if (Array.isArray(v)) v.forEach((x, i) => texts(x, [...path, String(i)], out, seen));
  else for (const [k, x] of Object.entries(v)) if (k !== 'presenter' && k !== 'setup' && k !== 'check') texts(x, [...path, k], out, seen);
  return out;
}

const block = (pairs: [string, string][]) => pairs.map(([p, t]) => (p ? `*${p}*\n\n${t}` : t)).join('\n\n');

function quizItem(id: string): string {
  const q = registry.quiz.get(id);
  if (!q) return `#### ${id}\n\n(нет в банке)`;
  const marks = 'options' in q && q.options ? `\n\nВерный вариант: ${q.options.map((o, i) => (o.correct ? i + 1 : 0)).filter(Boolean).join(', ')}` : '';
  return `#### ${id} · ${q.kind}\n\n${block(texts(q))}${marks}`;
}

function section(s: Section): string {
  const head = `### ${s.id} · ${s.kind}${'step' in s && s.step ? ` (${s.step})` : ''}`;
  const parts = [head];
  if (s.kind === 'explainer') parts.push(`Схема: \`${(s as { explainer?: string }).explainer ?? ''}\``);
  if (s.kind === 'quiz') {
    parts.push(...s.items.map((x) => quizItem(typeof x === 'string' ? x : x.id)));
    return parts.join('\n\n');
  }
  if (s.kind === 'terminal') {
    const t = s as Section & { intro?: Bi; tasks?: { id: string }[] };
    if (t.intro) parts.push(t.intro.ru);
    for (const task of t.tasks ?? []) parts.push(`#### Задание ${task.id}\n\n${block(texts(task))}`);
    return parts.join('\n\n');
  }
  parts.push(block(texts(s)));
  return parts.join('\n\n');
}

function lesson(l: Lesson): string {
  return [
    `## ${l.title.ru}`,
    `id: \`${l.id}\` · ${l.minutes ?? '?'} мин · вводит: ${l.introduces.map((c) => `\`${c}\``).join(', ') || 'ничего'}`,
    l.summary?.ru ?? '',
    ...l.sections.map(section),
  ].join('\n\n');
}

it.skipIf(!N || !DIR)('exports the module', () => {
  const mod = DEEP_MODULES.find((m) => m.title.ru.startsWith(`Модуль ${N}.`))!;
  const lessons = mod.lessons.map((id) => DEEP_LESSONS.find((l) => l.id === id)!);
  mkdirSync(DIR, { recursive: true });
  const intro = `# Kubernetes Deep Dive · ${mod.title.ru}\n\nТекст модуля, выгруженный из кода сайта (tests/deep-export.test.ts). Формат: урок → разделы с видом раздела; у заданий терминала — формулировка, подсказки и пояснение «в другой среде»; у квизов — вопрос, варианты с пояснениями и номер верного варианта.`;
  const theory = lessons.filter((l) => !/^deep\.m\d\d\./.test(l.id));
  const rest = lessons.filter((l) => !theory.includes(l));
  writeFileSync(`${DIR}/text-1.ru.md`, [intro, '---', ...theory.map(lesson)].join('\n\n') + '\n');
  const exam = DEEP_EXAMS.find((e) => e.id === mod.exam);
  const examText = exam
    ? [`## Экзамен ${exam.id}`, block(texts({ title: exam.title, intro: (exam as { intro?: unknown }).intro })), ...exam.tasks.map((t) => `### ${t.pool} / ${t.id}${t.critical ? ' (обязательная)' : ''}${t.beyond ? ' (за пределами уроков)' : ''}\n\n${t.kind === 'task' ? block(texts(t.task)) : t.kind === 'quiz' ? quizItem(t.item.id) : ''}`), ...((exam as { explain?: unknown[] }).explain ?? []).map((q, i) => `### Вопрос на объяснение ${i + 1}\n\n${block(texts(q))}`)].join('\n\n')
    : '';
  writeFileSync(`${DIR}/text-2.ru.md`, [`# Kubernetes Deep Dive · ${mod.title.ru}: практика, итоги и экзамен`, '---', ...rest.map(lesson), examText].join('\n\n') + '\n');

  const ids = new Set(lessons.map((l) => l.id));
  const concepts = DEEP_CONCEPTS.filter((c) => ids.has(c.introducedIn));
  writeFileSync(
    `${DIR}/entities.ru.md`,
    [`# Справочник сущностей: ${mod.title.ru}`, 'Описания понятий модуля, из которых собираются карточки `[[deep.*]]`.', ...concepts.map((c) => `## ${c.term.ru}\n\nid: \`${c.id}\` · вводится в \`${c.introducedIn}\`\n\n${c.short.ru}`)].join('\n\n') + '\n',
  );

  const used = new Set(lessons.flatMap((l) => l.sections.filter((s) => s.kind === 'explainer').map((s) => (s as { explainer: string }).explainer)));
  const exps = [...used].map((id) => registry.explainers.get(id)).filter(Boolean);
  writeFileSync(
    `${DIR}/explainer-intros.ru.md`,
    [`# Схемы модуля: вступления, «Как пользоваться схемой», шаги и карточки`, ...exps.map((e) => `## ${e!.id}\n\n${block(texts(e))}`)].join('\n\n') + '\n',
  );

  const rows = lessons.map((l) => {
    const secs = l.sections.filter((s) => s.presenter);
    const table = ['| Порция | Минуты | Заметка ведущему | Ответ | Если не хватает времени |', '|---|---|---|---|---|', ...secs.map((s) => `| ${s.id} | ${s.presenter!.minutes ?? ''} | ${s.presenter!.note?.ru ?? ''} | ${s.presenter!.answer?.ru ?? ''} | ${s.presenter!.skip?.ru ?? ''} |`)];
    return [`## ${l.title.ru}, ${l.minutes} мин`, l.presenter?.ru ?? '', secs.length ? table.join('\n') : 'Урок проходят самостоятельно.'].filter(Boolean).join('\n\n');
  });
  writeFileSync(`${DIR}/presenter.ru.md`, [`# ${mod.title.ru}. План занятий для ведущего`, mod.presenter?.ru ?? '', ...rows].join('\n\n') + '\n');
});
