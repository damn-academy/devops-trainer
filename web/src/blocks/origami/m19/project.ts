// The final project of module 19 as one record in the browser, shared by the
// lessons of the module: the idea (lesson 1), the tree and packing (fold.design
// modes tree, circles and grid), the crease pattern and its check (mode
// molecule), the steps (mode steps), the self-assessment (lesson 6). The
// design widget reads and writes the same record when its props carry
// `project` (request R-P14-6); this file owns the record's shape and the
// widget `origami.project`, which shows the idea form, the rubric and the
// export.

import type { Bi } from '../../../core/i18n';
import { bi } from '../../../core/i18n';

export const PROJECT_KEY = 'origami.project';
export const PROJECT = { project: PROJECT_KEY } as const;
export const PROJECT_WIDGET = 'origami.project';

export type Score = 0 | 1 | 2 | 3;

export interface ProjectRecord {
  idea?: { subject: string; text: string; parts: { name: string; length: number }[] };
  /** Written by fold.design (R-P14-6). */
  tree?: unknown;
  placement?: Record<string, [number, number]>;
  /** The crease pattern in the FOLD format, written by mode molecule. */
  fold?: unknown;
  /** The ModelDef draft of the step editor, as the text it exports. */
  model?: string;
  /** Results of the checks: globalFlat on the pattern, the fold test on the steps. */
  checks?: { flat?: boolean; steps?: boolean; failedStep?: number };
  rubric?: Partial<Record<CriterionId, { score: Score; note: string }>>;
}

export type CriterionId = 'foldable' | 'readable' | 'intent' | 'original';

export interface Criterion {
  id: CriterionId;
  title: Bi;
  anchors: [Bi, Bi, Bi, Bi];
  /** Scored by the engine from `checks`, not by the learner. */
  auto?: true;
}

/** The rubric of the final project (plan §7, module 19): four criteria scored 0–3. */
export const RUBRIC: Criterion[] = [
  {
    id: 'foldable',
    auto: true,
    title: bi('Складываемость', 'Foldability'),
    anchors: [
      bi('Узор не складывается плоско, и шаги до конца не проходят.', 'The pattern does not fold flat, and the steps do not go through.'),
      bi('Узор складывается плоско, но шаги до конца не проходят.', 'The pattern folds flat, but the steps do not go through.'),
      bi('Шаги проходят тест движка, но узор целиком плоско не складывается или не проверен.', 'The steps pass the engine’s test, but the whole pattern does not fold flat or is unchecked.'),
      bi('Узор складывается плоско, и все шаги проходят тест движка от квадрата до модели.', 'The pattern folds flat, and every step passes the engine’s test from the square to the model.'),
    ],
  },
  {
    id: 'readable',
    title: bi('Читаемость схемы', 'Readability of the diagram'),
    anchors: [
      bi('Читатель не смог сложить модель по схеме даже с трёхмерной сборкой.', 'The reader could not fold the model from the diagram even with the 3D fold.'),
      bi('Читатель сложил модель, но открывал трёхмерную сборку на многих шагах.', 'The reader folded the model but opened the 3D fold at many steps.'),
      bi('Читатель сложил модель, открыв трёхмерную сборку на одном или двух шагах.', 'The reader folded the model, opening the 3D fold at one or two steps.'),
      bi('Читатель сложил модель по одной схеме, ни разу не открыв трёхмерную сборку.', 'The reader folded the model from the diagram alone, never opening the 3D fold.'),
    ],
  },
  {
    id: 'intent',
    title: bi('Соответствие задуманному', 'Match with the idea'),
    anchors: [
      bi('Сложенная модель не похожа на то, что описано в замысле.', 'The folded model does not resemble what the idea describes.'),
      bi('Узнаётся предмет, но многих частей из замысла нет или их длины сильно отличаются.', 'The subject can be recognised, but many parts of the idea are missing or their lengths differ a lot.'),
      bi('Все части из замысла есть, одна или две отличаются по длине или положению.', 'Every part of the idea is there; one or two differ in length or position.'),
      bi('Модель совпадает с замыслом: все части на месте и нужной длины.', 'The model matches the idea: every part is in place and of the right length.'),
    ],
  },
  {
    id: 'original',
    title: bi('Оригинальность', 'Originality'),
    anchors: [
      bi('В базе нашлась модель с тем же узором и шагами, и автор её не назван.', 'The database holds a model with the same pattern and steps, and its designer is not named.'),
      bi('В базе нашлась модель с тем же узором, и её автор назван в описании.', 'The database holds a model with the same pattern, and its designer is named in the description.'),
      bi('В базе есть модели с тем же предметом, но из другой базы и с другим числом клапанов.', 'The database has models of the same subject, but from another base and with another number of flaps.'),
      bi('Похожих моделей в базе не нашлось.', 'No similar models were found in the database.'),
    ],
  },
];

/** The engine's score for foldability, from the project's checks. */
export function foldableScore(c: ProjectRecord['checks']): Score {
  if (!c) return 0;
  if (c.flat && c.steps) return 3;
  if (c.steps) return 2;
  if (c.flat) return 1;
  return 0;
}

/** Parses the parts list of the idea form: one «name — length» per line; the length may use a decimal comma. */
export function parseParts(text: string): { name: string; length: number }[] {
  const out: { name: string; length: number }[] = [];
  for (const raw of text.split('\n')) {
    const m = /^\s*(.+?)\s*[—–-]\s*([0-9]+(?:[.,][0-9]+)?)\s*$/.exec(raw);
    if (m) out.push({ name: m[1], length: Number(m[2].replace(',', '.')) });
  }
  return out;
}

/** The text a learner sends to a friend or pastes into their AI with a picture of the diagram. */
export function reviewRequest(lang: 'ru' | 'en', title: string): string {
  const c = RUBRIC.find((x) => x.id === 'readable')!;
  const lines = c.anchors.map((a, i) => `${i} — ${a[lang]}`);
  return lang === 'ru'
    ? `Я придумал модель оригами «${title}» и нарисовал к ней схему (во вложении). Попробуйте сложить модель по схеме и оцените, насколько схема понятна, по шкале от 0 до 3:\n${lines.join('\n')}\nНапишите оценку и шаги, на которых пришлось гадать, что делать.`
    : `I designed an origami model, “${title}”, and drew its diagram (attached). Please try to fold the model from the diagram and rate how clear the diagram is on a scale from 0 to 3:\n${lines.join('\n')}\nWrite the score and the steps where you had to guess what to do.`;
}

export function loadProject(store: Pick<Storage, 'getItem'> = localStorage): ProjectRecord {
  try {
    return (JSON.parse(store.getItem(PROJECT_KEY) ?? '{}') as ProjectRecord) ?? {};
  } catch {
    return {};
  }
}

export function saveProject(p: ProjectRecord, store: Pick<Storage, 'setItem'> = localStorage): void {
  store.setItem(PROJECT_KEY, JSON.stringify(p));
}
