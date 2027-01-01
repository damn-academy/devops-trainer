// The process model behind «Фабрика в разрезе» (plan §6, module 5): a cross-
// section of a wafer cut into columns, each column a stack of films on top of
// silicon with its own doping. Every step of the palette changes the stacks
// by a simple physical rule (oxide grows only on bare silicon, light changes
// only resist under the windows of the mask, the developer washes away only
// exposed resist, etching removes the top film wherever resist does not cover
// it, ions dope only bare silicon, polishing cuts everything above the highest
// dielectric surface). A wrong order therefore gives a visible defect by
// itself, not by a table of wrong answers, and any order that ends in the same
// section as the reference is accepted. Pure functions: the lessons, the lab
// check and the tests run the same code.

import { bi, type Bi } from '../../../../core/i18n';

export type Mat = 'gox' | 'poly' | 'ox' | 'resist' | 'resistX' | 'metal';
export type Dope = 'p' | 'n';
export interface Layer { m: Mat; h: number }
export interface Section {
  dope: Dope[];
  /** Films above the silicon of each column, bottom first. */
  stack: Layer[][];
}

export type StepId = 'oxidize' | 'poly' | 'oxide' | 'resist' | 'expose-gate' | 'expose-contacts' | 'develop' | 'etch' | 'implant' | 'strip' | 'metal' | 'polish';
export const STEP_IDS: StepId[] = ['oxidize', 'poly', 'resist', 'expose-gate', 'expose-contacts', 'develop', 'etch', 'implant', 'strip', 'oxide', 'metal', 'polish'];

/** Columns of the section. */
export const W = 20;
/** The gate: the mask of the gate is opaque here, everywhere else it lets light through. */
export const GATE = [8, 9, 10, 11];
/** The windows of the contact mask: source, gate, drain. */
export const CONTACTS = [4, 5, 9, 10, 14, 15];

/** Film thickness in drawing units (the gate oxide is thin, the isolation oxide thick). */
export const THICK: Record<Mat, number> = { gox: 1.2, poly: 4, ox: 7, resist: 4, resistX: 4, metal: 0 };

export const STEP_LABEL: Record<StepId, Bi> = {
  oxidize: bi('Окисление', 'Oxidation'),
  poly: bi('Осаждение поликремния', 'Polysilicon deposition'),
  oxide: bi('Осаждение окисла', 'Oxide deposition'),
  resist: bi('Нанесение резиста', 'Resist coating'),
  'expose-gate': bi('Экспонирование: маска затвора', 'Exposure: gate mask'),
  'expose-contacts': bi('Экспонирование: маска контактов', 'Exposure: contact mask'),
  develop: bi('Проявление', 'Development'),
  etch: bi('Травление', 'Etching'),
  implant: bi('Ионная имплантация', 'Ion implantation'),
  strip: bi('Снятие резиста', 'Resist strip'),
  metal: bi('Осаждение металла', 'Metal deposition'),
  polish: bi('Полировка', 'Polishing'),
};

/** The gate of the transistor with its source and drain: the task of lesson 2. */
export const GATE_FLOW: StepId[] = ['oxidize', 'poly', 'resist', 'expose-gate', 'develop', 'etch', 'strip', 'implant'];
/** The whole transistor with contacts: the reference of the lab. */
export const FULL_FLOW: StepId[] = [...GATE_FLOW, 'oxide', 'resist', 'expose-contacts', 'develop', 'etch', 'strip', 'metal', 'polish'];

export interface Outcome {
  /** What the step did, in one or two sentences. */
  note: Bi;
  /** A defect the step made or a step that did nothing: the «что случилось» card. */
  issue?: Bi;
}

export const start = (): Section => ({ dope: Array.from({ length: W }, () => 'p' as Dope), stack: Array.from({ length: W }, () => [] as Layer[]) });

const clone = (s: Section): Section => ({ dope: [...s.dope], stack: s.stack.map((c) => c.map((l) => ({ ...l }))) });
const top = (c: Layer[]): Mat | 'si' => c.at(-1)?.m ?? 'si';
const isResist = (m: Mat | 'si') => m === 'resist' || m === 'resistX';
export const heightOf = (c: Layer[]) => c.reduce((a, l) => a + l.h, 0);

const maskPasses = (mask: 'gate' | 'contacts', x: number) => (mask === 'gate' ? !GATE.includes(x) : CONTACTS.includes(x));

/** Applies one step. `skipDevelop` is the «Сломать» switch of the lesson: the developer is not poured. */
export function apply(s0: Section, step: StepId, skipDevelop = false): { s: Section; out: Outcome } {
  const s = clone(s0);
  const cols = s.stack;
  const count = (f: (c: Layer[], x: number) => boolean) => cols.filter((c, x) => f(c, x)).length;
  switch (step) {
    case 'oxidize': {
      const n = count((c) => top(c) === 'si');
      cols.forEach((c) => { if (top(c) === 'si') c.push({ m: 'gox', h: THICK.gox }); });
      if (!n) return { s, out: { note: bi('Кремний нигде не открыт, и окисел не вырос.', 'Silicon is not open anywhere, so no oxide grew.'), issue: bi('Окисление идёт только на открытом кремнии: кислород соединяется с кремнием поверхности. Сейчас кремний закрыт другими плёнками, и шаг ничего не изменил.', 'Oxidation works only on bare silicon: oxygen combines with the silicon of the surface. Right now the silicon is covered by other films, and the step changed nothing.') } };
      return { s, out: { note: bi('Печь с кислородом вырастила на открытом кремнии тонкий слой окисла. Под затвором он станет изолятором между затвором и каналом.', 'A furnace with oxygen grew a thin oxide layer on the bare silicon. Under the gate it will be the insulator between the gate and the channel.') } };
    }
    case 'poly':
      cols.forEach((c) => c.push({ m: 'poly', h: THICK.poly }));
      return { s, out: { note: bi('На всю пластину осел слой поликремния. Из него травление вырежет затвор.', 'A layer of polysilicon settled over the whole wafer. Etching will cut the gate out of it.') } };
    case 'oxide':
      cols.forEach((c) => c.push({ m: 'ox', h: THICK.ox }));
      return { s, out: { note: bi('На всю пластину осел толстый слой окисла. Он отделит будущие металлические контакты друг от друга и от транзистора.', 'A thick oxide layer settled over the whole wafer. It will separate the future metal contacts from each other and from the transistor.') } };
    case 'resist': {
      if (cols.every((c) => isResist(top(c)))) return { s, out: { note: bi('Резист уже лежит на всей пластине, второй слой не нужен.', 'Resist already covers the whole wafer; a second layer is not needed.') } };
      cols.forEach((c) => { if (!isResist(top(c))) c.push({ m: 'resist', h: THICK.resist }); });
      return { s, out: { note: bi('Пластину покрыли светочувствительным резистом. Пока он везде одинаковый и ничего не знает о рисунке.', 'The wafer was coated with light-sensitive resist. So far it is the same everywhere and knows nothing of the pattern.') } };
    }
    case 'expose-gate':
    case 'expose-contacts': {
      const mask = step === 'expose-gate' ? 'gate' : 'contacts';
      const n = count((c, x) => maskPasses(mask, x) && top(c) === 'resist');
      cols.forEach((c, x) => { if (maskPasses(mask, x) && top(c) === 'resist') c[c.length - 1] = { m: 'resistX', h: THICK.resist }; });
      if (!n) return { s, out: { note: bi('Свет прошёл сквозь окна маски, но под ними нет свежего резиста.', 'Light passed through the windows of the mask, but there is no fresh resist under them.'), issue: bi('Свет меняет только резист. Без резиста экспонирование не оставляет на пластине никакого следа, и рисунок маски потерян.', 'Light changes only the resist. Without resist the exposure leaves no trace on the wafer, and the pattern of the mask is lost.') } };
      return { s, out: { note: mask === 'gate'
        ? bi('Свет прошёл сквозь маску везде, кроме полоски затвора, и изменил резист под окнами. Глазом этого не видно: засвеченный резист лежит на месте.', 'Light passed through the mask everywhere except the strip of the gate and changed the resist under the windows. You cannot see it: the exposed resist is still in place.')
        : bi('Свет прошёл только сквозь три окна маски контактов и изменил резист над истоком, затвором и стоком.', 'Light passed only through the three windows of the contact mask and changed the resist over the source, the gate and the drain.') } };
    }
    case 'develop': {
      if (skipDevelop) return { s, out: { note: bi('Проявление пропущено: засвеченный резист остался на пластине.', 'Development was skipped: the exposed resist stayed on the wafer.'), issue: bi('Проявитель не наливали, поэтому засвеченный резист лежит на месте рядом с незасвеченным. Следующее травление не найдёт ни одного открытого места.', 'No developer was poured, so the exposed resist lies next to the unexposed one. The next etch will not find a single open place.') } };
      const n = count((c) => top(c) === 'resistX');
      cols.forEach((c) => { if (top(c) === 'resistX') c.pop(); });
      if (!n) return { s, out: { note: bi('Проявителю нечего смыть.', 'The developer has nothing to wash away.'), issue: bi('Проявитель растворяет только засвеченный резист. Засвеченного резиста на пластине нет, поэтому рисунок не появился.', 'The developer dissolves only exposed resist. There is no exposed resist on the wafer, so no pattern appeared.') } };
      return { s, out: { note: bi('Проявитель смыл засвеченный резист. Теперь рисунок маски виден: там, где был свет, плёнка под резистом открыта.', 'The developer washed away the exposed resist. Now the pattern of the mask is visible: where the light was, the film under the resist is open.') } };
    }
    case 'etch': {
      let n = 0;
      const anyResist = cols.some((c) => isResist(top(c)));
      cols.forEach((c) => {
        const m = top(c);
        if (m === 'si' || isResist(m)) return;
        n++;
        c.pop();
        if (m === 'poly' && top(c) === 'gox') c.pop();
      });
      if (!n) return { s, out: { note: bi('Травление ничего не сняло.', 'Etching removed nothing.'), issue: anyResist
        ? bi('Резист закрывает всю пластину, и травителю некуда добраться. Так бывает, если пропустить проявление: засвеченный резист защищает плёнку так же, как незасвеченный.', 'Resist covers the whole wafer, and the etchant has nowhere to reach. This happens when development is skipped: exposed resist protects the film just like unexposed resist.')
        : bi('Открыт только кремний, а травление модели останавливается на нём.', 'Only silicon is open, and the model’s etch stops on it.') } };
      if (!anyResist) return { s, out: { note: bi('Травление сняло верхнюю плёнку со всей пластины.', 'Etching removed the top film from the whole wafer.'), issue: bi('Резиста не было, и травителю нечем было помешать: плёнка исчезла везде, а не только в окнах рисунка.', 'There was no resist, and nothing stopped the etchant: the film disappeared everywhere, not only in the windows of the pattern.') } };
      return { s, out: { note: bi('Травитель снял плёнку там, где резиста нет, а под резистом она осталась: рисунок перешёл из резиста в плёнку.', 'The etchant removed the film where there is no resist, while under the resist it stayed: the pattern moved from the resist into the film.') } };
    }
    case 'implant': {
      const n = count((c) => top(c) === 'si');
      cols.forEach((c, x) => { if (top(c) === 'si') s.dope[x] = 'n'; });
      if (!n) return { s, out: { note: bi('Ионы застряли в верхней плёнке и до кремния не дошли.', 'The ions got stuck in the top film and did not reach the silicon.'), issue: bi('Имплантация ничего не легировала: кремний закрыт плёнкой или резистом. Сначала нужно вскрыть окна травлением.', 'The implantation doped nothing: the silicon is covered by a film or resist. The windows must be opened by etching first.') } };
      return { s, out: { note: bi('Ионы фосфора вошли в открытый кремний по обе стороны от затвора и сделали его n-типа: получились исток и сток. Под затвором кремний остался p-типа, потому что затвор закрыл его от ионов.', 'Phosphorus ions entered the bare silicon on both sides of the gate and made it n-type: this gave the source and the drain. Under the gate the silicon stayed p-type, because the gate shielded it from the ions.') } };
    }
    case 'strip': {
      const n = count((c) => isResist(top(c)));
      cols.forEach((c) => { while (isResist(top(c))) c.pop(); });
      if (!n) return { s, out: { note: bi('Резиста на пластине нет, снимать нечего.', 'There is no resist on the wafer; there is nothing to strip.') } };
      return { s, out: { note: bi('Остатки резиста сняли. Он сделал своё дело: рисунок уже перенесён в плёнку.', 'The remaining resist was stripped. It has done its job: the pattern is already transferred to the film.') } };
    }
    case 'metal': {
      const target = Math.max(...cols.map(heightOf)) + 3;
      cols.forEach((c) => c.push({ m: 'metal', h: target - heightOf(c) }));
      return { s, out: { note: bi('Металл залил всю пластину: он заполнил окна до дна и лёг сверху сплошным слоем.', 'Metal flooded the whole wafer: it filled the windows to the bottom and lay on top as a continuous layer.') } };
    }
    case 'polish': {
      let level = 0;
      cols.forEach((c) => {
        let h = 0;
        for (const l of c) { h += l.h; if (l.m !== 'metal' && !isResist(l.m)) level = Math.max(level, h); }
      });
      let cut = 0;
      cols.forEach((c, x) => {
        let h = 0;
        const out: Layer[] = [];
        for (const l of c) {
          if (h >= level - 1e-9) { cut++; break; }
          const keep = Math.min(l.h, level - h);
          if (keep < l.h - 1e-9) cut++;
          out.push({ ...l, h: keep });
          h += keep;
        }
        cols[x] = out.filter((l) => l.h > 1e-9);
      });
      if (!cut) return { s, out: { note: bi('Поверхность и так ровная, полировка ничего не сняла.', 'The surface is already flat; polishing removed nothing.') } };
      return { s, out: { note: bi('Полировка сняла всё, что выше окисла: металл остался только в окнах и стал отдельными контактами.', 'Polishing removed everything above the oxide: metal stayed only in the windows and became separate contacts.') } };
    }
  }
}

export interface RunStep { step: StepId; s: Section; out: Outcome }

/** The states after each step of a sequence, starting from a bare p-type wafer. */
export function runFlow(seq: StepId[], skipDevelop = false): RunStep[] {
  let s = start();
  return seq.map((step) => {
    const r = apply(s, step, skipDevelop);
    s = r.s;
    return { step, s, out: r.out };
  });
}

export const finalOf = (seq: StepId[], skipDevelop = false): Section => runFlow(seq, skipDevelop).at(-1)?.s ?? start();

/** A column as the learner compares it with the reference: the films from bottom to top, equal neighbours merged. */
const films = (c: Layer[], only?: Mat[]) => c.map((l) => (l.m === 'resistX' ? 'resist' : l.m)).filter((m) => !only || only.includes(m as Mat)).filter((m, i, a) => i === 0 || a[i - 1] !== m);

/** The layers the check compares, one at a time, as the lab shows them. */
export const CHECK_LAYERS: { id: string; mats?: Mat[]; label: Bi; miss: Bi }[] = [
  { id: 'dope', label: bi('Исток и сток: кремний n-типа по обе стороны, p-типа под затвором', 'Source and drain: n-type silicon on both sides, p-type under the gate'), miss: bi('Легирование кремния не совпадает с эталоном.', 'The doping of the silicon does not match the reference.') },
  { id: 'gox', mats: ['gox'], label: bi('Тонкий окисел только под затвором', 'Thin oxide only under the gate'), miss: bi('Тонкий окисел лежит не там, где в эталоне.', 'The thin oxide is not where it is in the reference.') },
  { id: 'poly', mats: ['poly'], label: bi('Затвор из поликремния над каналом', 'A polysilicon gate over the channel'), miss: bi('Поликремний лежит не там, где затвор эталона.', 'The polysilicon is not where the reference gate is.') },
  { id: 'ox', mats: ['ox'], label: bi('Толстый окисел вокруг контактов', 'Thick oxide around the contacts'), miss: bi('Толстый окисел лежит не так, как в эталоне.', 'The thick oxide does not lie as in the reference.') },
  { id: 'metal', mats: ['metal'], label: bi('Металл только в окнах контактов', 'Metal only in the contact windows'), miss: bi('Металл лежит не так, как в эталоне.', 'The metal does not lie as in the reference.') },
  { id: 'resist', mats: ['resist', 'resistX'], label: bi('Резист снят полностью', 'All resist stripped'), miss: bi('На пластине остался резист.', 'Resist is left on the wafer.') },
];

export interface LayerCheck { id: string; pass: boolean; label: Bi; miss: Bi; cols: number[] }

/** Compares a section with the reference layer by layer: which layers match and in which columns they differ. */
export function compare(s: Section, ref: Section): LayerCheck[] {
  return CHECK_LAYERS.map((L) => {
    const cols: number[] = [];
    for (let x = 0; x < W; x++) {
      const same = L.id === 'dope' ? s.dope[x] === ref.dope[x] : films(s.stack[x], L.mats).join() === films(ref.stack[x], L.mats).join();
      if (!same) cols.push(x);
    }
    return { id: L.id, pass: cols.length === 0, label: L.label, miss: L.miss, cols };
  });
}

/** The section matches the reference: every layer and the order of films in every column. */
export function matches(s: Section, ref: Section): boolean {
  return compare(s, ref).every((c) => c.pass) && s.stack.every((c, x) => films(c).join() === films(ref.stack[x]).join());
}

export const parseSeq = (v: unknown): StepId[] => String(v ?? '').split(',').filter((x): x is StepId => (STEP_IDS as string[]).includes(x));
