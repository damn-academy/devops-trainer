// Shared helpers of package P3 (modules 5–7 of the origami course and the
// catalogue categories `boxes` and `action`): lesson section builders, the
// fold widgets' section shapes, and the sources the lessons and models cite.
// The course-wide lists (index.ts, concepts.ts, sources.ts) belong to P0;
// these entries are wired into them one line each once P0 has merged.

import { bi, type Bi } from '../../../core/i18n';
import type { Level, QuizItem, QuizOption, Section, SourceLink, Sources, TextSection } from '../../../core/types';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: Bi): TextSection => ({ id, kind: 'text', step, body: bi(ru, en), ...(title ? { title } : {}) });
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });
export const callout = (id: string, tone: 'note' | 'why' | 'warn', ru: string, en: string, title?: Bi, step: TextSection['step'] = 'explain'): Section => ({ id, kind: 'callout', tone, step, body: bi(ru, en), ...(title ? { title } : {}) });
export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** The model player (contract §7): the 2D diagram with «Смотреть сборку». */
export const player = (id: string, model: string, o: { mode?: 'diagram' | 'build' | 'learn'; start?: number; levels?: Level[]; alternative?: string } = {}): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'fold.player', props: { model, mode: o.mode ?? 'learn', ...(o.start ? { start: o.start } : {}), ...(o.alternative ? { alternative: o.alternative } : {}) }, ...(o.levels ? { levels: o.levels } : {}),
});
/** The photo check of a real-paper model (contract §8.4). */
export const photo = (id: string, model: string): Section => ({ id, kind: 'widget', step: 'practice', widget: 'fold.photo', props: { model } });
/** The printable diagram of a model (contract §2, widgets/print.ts). */
export const print = (id: string, model: string): Section => ({ id, kind: 'widget', step: 'practice', widget: 'fold.print', props: { model } });

/**
 * A virtual folding task (contract §8.1). `start` is a model and the number of
 * steps already done on it (0 = the flat sheet), or a list of operations from
 * the flat sheet; `goal` is the reference solution from the start state. Any
 * sequence that reaches the goal state is accepted.
 */
export interface FoldTaskProps {
  id: string;
  prompt: Bi;
  paper?: { shape: string; ratio?: number; front?: string; back?: string };
  start?: { model?: string; step?: number; ops?: unknown[] };
  goal: { ops: unknown[] } | { model: string; step: number };
  hints?: Bi[];
  allow?: { mirror?: boolean; turnOver?: boolean; rotate?: boolean };
}
export const foldTask = (id: string, props: FoldTaskProps, levels?: Level[]): Section => ({ id, kind: 'widget', step: 'try', widget: 'fold.task', props, ...(levels ? { levels } : {}) });

/** «What comes next»: the state after `step` of `model`, the learner picks the next state among renders (contract §8.1). */
export const foldPredict = (id: string, props: { id: string; prompt: Bi; model: string; step: number; explain: Bi }): Section => ({ id, kind: 'widget', step: 'try', widget: 'fold.predict', props });

/** The whole crease pattern folded at once with a fold-percent slider (contract §2, widgets/sim.ts). */
export const foldSim = (id: string, props: { model?: string; cp?: unknown; caption: Bi }): Section => ({ id, kind: 'widget', step: 'look', widget: 'fold.sim', props });

/** A living model of this package (widgets registered by m05–m07). */
export const live = (id: string, widget: string, howtoText: Bi, props: Record<string, unknown> = {}): Section => ({ id, kind: 'widget', step: 'look', widget, props: { ...props, howto: howtoText } });

/** Options of a multiple-choice item: the first is correct, the rest carry «why not». */
export function options(right: Bi | [Bi, Bi], ...wrong: [Bi, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}
let mcqCount = 0;
/** A single-answer item; the correct option is spread over the on-screen slots like deep/shared.ts does. */
export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts?: string[], explain?: Bi): QuizItem {
  const n = mcqCount++;
  const slot = n % opts.length; const arr = [...opts]; const [right] = arr.splice(0, 1); arr.splice(slot, 0, right);
  return { id, kind: 'mcq', prompt, options: arr, ...(concepts ? { concepts } : {}), ...(explain ? { explain } : {}) };
}

// ── Sources ───────────────────────────────────────────────────────────────
// Keys are what `ModelDef.origin.sources` names; SourceLink titles are in the
// source's own language.

export const S3: Record<string, SourceLink> = {
  'kasahara-omnibus-1988': { title: 'Kunihiko Kasahara, Origami Omnibus: Paper Folding for Everybody, Japan Publications, 1988', url: 'https://openlibrary.org/works/OL187807W/Origami_Omnibus' },
  'randlett-1961': { title: 'Samuel Randlett, The Art of Origami, 1961', url: 'https://openlibrary.org/books/OL5820033M/The_Art_of_Origami' },
  'harbin-1956': { title: 'Robert Harbin, Paper Magic, 1956', url: 'https://openlibrary.org/works/OL1842283W' },
  'harbin-1963': { title: 'Robert Harbin, Secrets of Origami, 1963', url: 'https://openlibrary.org/works/OL1842284W/Secrets_of_Origami' },
  'gilad-db': { title: 'Gilad Aharoni, Origami Database', url: 'https://www.giladorigami.com/origami-database' },
  'pphp-lily': { title: 'David Mitchell, Public Paperfolding History Project: The Lily / Iris', url: 'https://www.origamiheaven.com/historyofthelily.htm' },
  'senbazuru-1797': { title: 'Hiden Senbazuru Orikata (1797), The Metropolitan Museum of Art', url: 'https://www.metmuseum.org/art/collection/search/78714' },
  'yoshizawa-randlett': { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
  'math-paper-folding': { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  'haga-theorem': { title: 'Haga’s theorems — Wikipedia (Mathematics of paper folding)', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding#Haga%27s_theorems' },
  'lang-ods-2011': { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
  'demaine-orourke-2007': { title: 'Erik D. Demaine, Joseph O’Rourke, Geometric Folding Algorithms, Cambridge University Press, 2007', url: 'https://erikdemaine.org/papers/GFALOP/' },
  'hull-origametry-2020': { title: 'Thomas C. Hull, Origametry, Cambridge University Press, 2020', url: 'https://doi.org/10.1017/9781108778633' },
  'gardner-1956-flexagons': { title: 'Martin Gardner, “Flexagons”, Scientific American, December 1956', url: 'https://www.scientificamerican.com/article/flexagons/' },
  'flexagon-wiki': { title: 'Flexagon — Wikipedia', url: 'https://en.wikipedia.org/wiki/Flexagon' },
  'paper-plane-wiki': { title: 'Paper plane — Wikipedia', url: 'https://en.wikipedia.org/wiki/Paper_plane' },
  'nasa-cg': { title: 'NASA Glenn Research Center, Center of Gravity', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/center-of-gravity/' },
  'nasa-cp': { title: 'NASA Glenn Research Center, Center of Pressure', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/center-of-pressure/' },
  'origami-wiki': { title: 'Origami — Wikipedia', url: 'https://en.wikipedia.org/wiki/Origami' },
  'paper-fortune-teller-wiki': { title: 'Paper fortune teller — Wikipedia', url: 'https://en.wikipedia.org/wiki/Paper_fortune_teller' },
  'action-origami-wiki': { title: 'Action origami — Wikipedia', url: 'https://en.wikipedia.org/wiki/Action_origami' },
  'tato-wiki': { title: '畳紙 — Wikipedia', url: 'https://ja.wikipedia.org/wiki/%E7%95%B3%E7%B4%99' },
  'ru-origami-wiki': { title: 'Оригами — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9E%D1%80%D0%B8%D0%B3%D0%B0%D0%BC%D0%B8' },
  'ru-flexagon-wiki': { title: 'Флексагон — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%A4%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%B3%D0%BE%D0%BD' },
  'ru-paper-plane-wiki': { title: 'Бумажный самолёт — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%91%D1%83%D0%BC%D0%B0%D0%B6%D0%BD%D1%8B%D0%B9_%D1%81%D0%B0%D0%BC%D0%BE%D0%BB%D1%91%D1%82' },
};

export const src = (en: string[], ru: string[] = en): Sources => ({ en: en.map((k) => S3[k]), ru: ru.map((k) => S3[k]) });
