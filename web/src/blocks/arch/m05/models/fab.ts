// arch.m05.fab — «Фабрика в разрезе» (plan §6, module 5). A cross-section of
// a wafer that grows step by step: the learner picks steps from the palette
// (the action buttons) and the section changes by the rules of fab-core.ts.
// During an exposure the mask hangs over the wafer and light goes through its
// windows; during implantation ions rain on the wafer and stop in the films;
// a step that did nothing or made a defect opens the card «Что случилось».
// With a goal (the gate with source and drain in lesson 2, the whole
// transistor with contacts in the lab) the reference section stands beside
// the learner's one, and the check compares them layer by layer.

import { bi, t, type Bi } from '../../../../core/i18n';
import { h } from '../../../../core/dom';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Act, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { CONTACTS, FULL_FLOW, GATE, GATE_FLOW, STEP_IDS, heightOf, STEP_LABEL, W, compare, finalOf, matches, parseSeq, runFlow, start, type Layer, type Mat, type Outcome, type Section, type StepId } from './fab-core';
import { type TaskModel } from './util';
import './m05.css';

export type FabGoal = 'none' | 'gate' | 'full';

export interface FabState {
  s: Section;
  step?: StepId;
  out?: Outcome;
  goal: FabGoal;
  /** Index of the step in the sequence (0 is the bare wafer). */
  i: number;
  n: number;
}

const refOf = (goal: FabGoal): Section | undefined => (goal === 'gate' ? finalOf(GATE_FLOW) : goal === 'full' ? finalOf(FULL_FLOW) : undefined);

const START_CAPTION = bi(
  'Перед вами разрез пластины кремния p-типа, пока чистой. Каждый шаг фабрики добавит на неё плёнку, изменит её или снимет.',
  'This is a cross-section of a p-type silicon wafer, still clean. Every step of the fab will add a film to it, change a film or remove one.');

export function fabRun(p: Params, broken: Set<string>): Frame<FabState>[] {
  const goal = (String(p.goal ?? 'none') as FabGoal);
  const seq = parseSeq(p.seq);
  const run = runFlow(seq, broken.has('skip-develop'));
  const n = seq.length;
  const frames: Frame<FabState>[] = [{ id: 'start', caption: START_CAPTION, focus: 'si', state: { s: start(), goal, i: 0, n } }];
  run.forEach((r, k) => {
    const caption = r.out.issue ? bi(`${r.out.note.ru} Что случилось, объясняет карточка под разрезом.`, `${r.out.note.en} The card under the section explains what happened.`) : r.out.note;
    frames.push({ id: `s${k + 1}-${r.step}`, caption, focus: focusOf(r.step), state: { s: r.s, step: r.step, out: r.out, goal, i: k + 1, n } });
  });
  return frames;
}

function focusOf(step: StepId): string {
  switch (step) {
    case 'oxidize': return 'gox';
    case 'poly': return 'poly';
    case 'oxide': return 'ox';
    case 'resist': case 'develop': case 'strip': return 'resist';
    case 'expose-gate': case 'expose-contacts': return 'mask';
    case 'etch': return 'etch';
    case 'implant': return 'ions';
    case 'metal': case 'polish': return 'metal';
  }
}

/** Steps of the contact level: lesson 2 builds only the gate, so it shows them only in the lab. */
const CONTACT_STEPS: StepId[] = ['oxide', 'expose-contacts', 'metal', 'polish'];
const add = (id: StepId): Act => ({ id, label: STEP_LABEL[id], apply: (p) => ({ ...p, seq: [...parseSeq(p.seq), id].join(',') }), ...(CONTACT_STEPS.includes(id) ? { when: (p: Params) => String(p.goal ?? 'gate') !== 'gate' } : {}) });

const MAT_CLASS: Record<Mat, string> = { gox: 'm5-gox', poly: 'm5-poly', ox: 'm5-ox', resist: 'm5-resist', resistX: 'm5-resistx', metal: 'm5-metal' };

/** Draws a section: silicon with its doping, then the films of every column. */
function drawSection(g: SVGGElement, s: Section, x0: number, base: number, cw: number, unit: number, siH: number, labels: boolean, small = false) {
  const si = el('si', fabScene, '');
  const np = el('nplus', fabScene, '');
  for (let x = 0; x < W; x++) (s.dope[x] === 'n' ? np : si).append(rect(x0 + x * cw, base, cw + 0.5, siH, s.dope[x] === 'n' ? 'm5-si-n' : 'm5-si-p', 0));
  g.append(si, np);
  const groups = new Map<Mat, SVGGElement>();
  const group = (m: Mat) => groups.get(m) ?? groups.set(m, el(m === 'resistX' ? 'resistX' : m, fabScene, '')).get(m)!;
  for (let x = 0; x < W; x++) {
    let y = base;
    for (const l of s.stack[x] as Layer[]) {
      const hh = l.h * unit;
      y -= hh;
      group(l.m).append(rect(x0 + x * cw, y, cw + 0.5, hh + 0.3, MAT_CLASS[l.m], 0));
    }
  }
  for (const gEl of groups.values()) g.append(gEl);
  if (!labels) return;
  const cls = small ? 'dx-small m5-lab' : 'dx-small m5-lab';
  // Source and drain, once they exist: n-type regions on both sides of p-type silicon.
  const runs: [number, number, string][] = [];
  for (let x = 0; x < W;) { let e = x; while (e + 1 < W && s.dope[e + 1] === s.dope[x]) e++; runs.push([x, e, s.dope[x]]); x = e + 1; }
  const nRuns = runs.filter((r) => r[2] === 'n');
  if (nRuns.length === 2 && runs.length === 3) {
    const [a, b] = nRuns;
    g.append(text(x0 + ((a[0] + a[1] + 1) / 2) * cw, base + siH / 2 + 4, t(bi('исток', 'source')), cls, 0, 'middle'));
    g.append(text(x0 + ((b[0] + b[1] + 1) / 2) * cw, base + siH / 2 + 4, t(bi('сток', 'drain')), cls, 0, 'middle'));
    const ch = runs[1];
    if (!small) g.append(text(x0 + ((ch[0] + ch[1] + 1) / 2) * cw, base + siH - 8, t(bi('канал', 'channel')), 'dx-small m5-lab', 0, 'middle'));
  }
  const gateCols = GATE.filter((x) => s.stack[x].some((l) => l.m === 'poly'));
  if (gateCols.length === GATE.length && GATE.every((x) => s.stack[x].some((l) => l.m === 'poly')) && s.stack.filter((c) => c.some((l) => l.m === 'poly')).length === GATE.length) {
    const yTop = base - Math.max(...GATE.map((x) => (s.stack[x] as Layer[]).reduce((a, l) => a + l.h, 0))) * unit;
    if (!small) g.append(text(x0 + (GATE[0] + 2) * cw, yTop - 6, t(bi('затвор', 'gate')), 'dx-small m5-lab', 0, 'middle'));
  }
}

const SIZE = (narrow: boolean) => (narrow ? { w: 380, h: 470 } : { w: 900, h: 300 });

export const fabScene: Scene<FabState> = {
  id: 'arch.m05.fab',
  title: bi('Фабрика в разрезе', 'The fab in cross-section'),
  summary: bi(
    'Разрез пластины, на которой шаг за шагом вырастает транзистор. Кнопки под разрезом — шаги фабрики: окисление, осаждение плёнок, нанесение резиста, экспонирование через маску, проявление, травление, ионная имплантация, снятие резиста, осаждение металла и полировка. Каждый шаг меняет разрез по своему физическому правилу, а шаг не по порядку оставляет видимый дефект.',
    'A cross-section of a wafer on which a transistor grows step by step. The buttons under the section are the steps of the fab: oxidation, film deposition, resist coating, exposure through a mask, development, etching, ion implantation, resist strip, metal deposition and polishing. Every step changes the section by its own physical rule, and a step out of order leaves a visible defect.'),
  legend: [
    { cls: 'sw-m5-sip', text: bi('кремний p-типа', 'p-type silicon') },
    { cls: 'sw-m5-sin', text: bi('кремний n-типа после имплантации', 'n-type silicon after implantation') },
    { cls: 'sw-m5-gox', text: bi('тонкий окисел под затвором', 'thin oxide under the gate') },
    { cls: 'sw-m5-poly', text: bi('поликремний', 'polysilicon') },
    { cls: 'sw-m5-ox', text: bi('толстый окисел', 'thick oxide') },
    { cls: 'sw-m5-resist', text: bi('резист; засвеченный — светлый со штриховкой', 'resist; the exposed one is light and hatched') },
    { cls: 'sw-m5-metal', text: bi('металл', 'metal') },
  ],
  knobs: [
    { id: 'seq', label: bi('Шаги', 'Steps'), kind: 'choice', default: 'oxidize,poly,resist,expose-gate,develop', hidden: true },
    { id: 'goal', label: bi('Цель', 'Goal'), kind: 'choice', default: 'gate', hidden: true },
  ],
  breaks: [{ id: 'skip-develop', label: bi('Пропустить проявление', 'Skip development') }],
  breakTitle: bi('Сломать', 'Break it'),
  actions: [
    ...STEP_IDS.map(add),
    { id: 'undo', label: bi('Отменить последний шаг', 'Undo the last step'), apply: (p) => ({ ...p, seq: parseSeq(p.seq).slice(0, -1).join(',') }), when: (p) => parseSeq(p.seq).length > 0 },
    { id: 'reset', label: bi('Начать с чистой пластины', 'Start from a clean wafer'), apply: (p) => ({ ...p, seq: '' }), when: (p) => parseSeq(p.seq).length > 0 },
  ],
  asks: [{
    id: 'skip-develop',
    prompt: bi('Проявитель не нальют: засвеченный резист останется на пластине рядом с незасвеченным. Что тогда сделает травление?', 'No developer will be poured: the exposed resist will stay on the wafer next to the unexposed one. What will etching do then?'),
    options: [
      { id: 'nothing', text: bi('Ничего не снимет: резист закрывает всю пластину', 'Remove nothing: resist covers the whole wafer') },
      { id: 'windows', text: bi('Снимет плёнку только в окнах маски, как обычно', 'Remove the film only in the mask windows, as usual') },
      { id: 'all', text: bi('Снимет плёнку со всей пластины', 'Remove the film from the whole wafer') },
    ],
    trigger: (c) => c.kind === 'break' && c.id === 'skip-develop' && c.on,
    resolve: (_f, p) => {
      const seq = parseSeq(p.seq);
      const upto = seq.includes('develop') ? seq.slice(0, seq.indexOf('develop') + 1) : ['oxidize', 'poly', 'resist', 'expose-gate', 'develop'] as StepId[];
      const before = finalOf(upto, true), after = runFlow([...upto, 'etch'], true).at(-1)!.s;
      const changed = after.stack.filter((c, x) => c.length !== before.stack[x].length).length;
      return changed === 0 ? 'nothing' : changed === W ? 'all' : 'windows';
    },
    why: bi('Травитель отличает только «закрыто резистом» от «открыто». Засвеченный резист отличается от незасвеченного лишь тем, что растворяется в проявителе; пока его не смыли, он закрывает плёнку так же надёжно.', 'The etchant tells only “covered by resist” from “open”. Exposed resist differs from unexposed resist only in that it dissolves in the developer; until it is washed away, it covers the film just as well.'),
  }],
  cards: {
    si: { title: bi('Кремний p-типа', 'p-type silicon'), what: bi('Пластина из монокристалла кремния с примесью бора. Из неё получится канал транзистора под затвором.', 'A wafer of single-crystal silicon with a boron impurity. The channel of the transistor under the gate will be made of it.'), who: bi('Слиток выращивают из расплава и режут на пластины, об этом был первый урок модуля.', 'The ingot is grown from a melt and sliced into wafers, as the first lesson of the module showed.'), whoLabel: bi('Откуда он', 'Where it comes from') },
    nplus: { title: bi('Кремний n-типа: исток и сток', 'n-type silicon: source and drain'), what: bi('Кремний, в который ионная имплантация вбила атомы фосфора. Это исток и сток транзистора; между ними под затвором остаётся канал p-типа.', 'Silicon into which ion implantation drove phosphorus atoms. These are the source and the drain of the transistor; between them, under the gate, a p-type channel remains.'), who: bi('Шаг «Ионная имплантация», когда кремний открыт.', 'The step Ion implantation, when the silicon is open.'), whoLabel: bi('Какой шаг его делает', 'Which step makes it') },
    gox: { title: bi('Тонкий окисел', 'Thin oxide'), what: bi('Слой диоксида кремния, который вырастает на открытом кремнии в горячей печи с кислородом. Под затвором он изолирует затвор от канала.', 'A layer of silicon dioxide that grows on bare silicon in a hot furnace with oxygen. Under the gate it insulates the gate from the channel.'), who: bi('Шаг «Окисление».', 'The step Oxidation.'), whoLabel: bi('Какой шаг его делает', 'Which step makes it') },
    poly: { title: bi('Поликремний', 'Polysilicon'), what: bi('Кремний из множества мелких кристаллов, осаждённый из газа. Его легируют, и он проводит ток, поэтому из него делают затвор.', 'Silicon made of many small crystals, deposited from a gas. It is doped and conducts, so the gate is made of it.'), who: bi('Шаг «Осаждение поликремния».', 'The step Polysilicon deposition.'), whoLabel: bi('Какой шаг его делает', 'Which step makes it') },
    ox: { title: bi('Толстый окисел', 'Thick oxide'), what: bi('Изолятор, который осаждают поверх готового транзистора. В нём вытравливают окна для контактов, а всё остальное он закрывает.', 'An insulator deposited over the finished transistor. Windows for the contacts are etched in it, and it covers everything else.'), who: bi('Шаг «Осаждение окисла».', 'The step Oxide deposition.'), whoLabel: bi('Какой шаг его делает', 'Which step makes it') },
    resist: { title: bi('Резист', 'Resist'), what: bi('Светочувствительный полимер. Свет меняет его состав, и проявитель растворяет только засвеченные места; оставшийся резист защищает плёнку под собой от травления и от ионов.', 'A light-sensitive polymer. Light changes its composition, and the developer dissolves only the exposed places; the remaining resist protects the film under it from etching and from ions.'), who: bi('Шаги «Нанесение резиста», «Проявление» и «Снятие резиста».', 'The steps Resist coating, Development and Resist strip.'), whoLabel: bi('Какие шаги с ним работают', 'Which steps work with it') },
    resistX: { title: bi('Засвеченный резист', 'Exposed resist'), what: bi('Резист, на который попал свет сквозь окно маски. Выглядит он так же и лежит на месте, но проявитель его растворит.', 'Resist that light reached through a window of the mask. It looks the same and stays in place, but the developer will dissolve it.'), who: bi('Шаг «Экспонирование»; смывает его шаг «Проявление».', 'The step Exposure; the step Development washes it away.'), whoLabel: bi('Какие шаги с ним работают', 'Which steps work with it') },
    metal: { title: bi('Металл', 'Metal'), what: bi('Проводник, который соединяет исток, сток и затвор с проводами кристалла. После полировки он остаётся только в окнах окисла, и каждый контакт отделён от соседних.', 'A conductor that connects the source, the drain and the gate to the wires of the chip. After polishing it stays only in the windows of the oxide, and each contact is separate from its neighbours.'), who: bi('Шаги «Осаждение металла» и «Полировка».', 'The steps Metal deposition and Polishing.'), whoLabel: bi('Какие шаги с ним работают', 'Which steps work with it') },
    mask: { title: bi('Маска', 'Mask'), what: bi('Стеклянная пластина с рисунком из непрозрачного слоя. Свет проходит только сквозь её окна. У маски затвора закрыта одна полоска над затвором, у маски контактов открыты три окна.', 'A glass plate with a pattern of an opaque layer. Light passes only through its windows. The gate mask is closed over one strip above the gate, the contact mask is open in three windows.'), who: bi('Шаги «Экспонирование».', 'The Exposure steps.'), whoLabel: bi('Какие шаги её используют', 'Which steps use it') },
    ions: { title: bi('Пучок ионов', 'Ion beam'), what: bi('Ионы фосфора, разогнанные электрическим полем. В открытом кремнии они застревают и делают его n-типа, а в плёнке или резисте застревают, не дойдя до кремния.', 'Phosphorus ions accelerated by an electric field. In bare silicon they get stuck and make it n-type, while in a film or in resist they get stuck before reaching the silicon.'), who: bi('Шаг «Ионная имплантация».', 'The step Ion implantation.'), whoLabel: bi('Какой шаг его даёт', 'Which step gives it') },
    etch: { title: bi('Травление', 'Etching'), what: bi('Травитель снимает верхнюю плёнку везде, где её не закрывает резист. Поликремний он снимает вместе с тонким окислом под ним, а на кремнии останавливается.', 'The etchant removes the top film wherever resist does not cover it. It removes polysilicon together with the thin oxide under it and stops on silicon.'), who: bi('Шаг «Травление».', 'The step Etching.'), whoLabel: bi('Какой шаг это', 'Which step it is') },
    ref: { title: bi('Эталон', 'Reference'), what: bi('Разрез, который должен получиться. Проверка сравнивает ваш разрез с ним слой за слоем: легирование, тонкий окисел, затвор, толстый окисел, металл и остатки резиста.', 'The section that should come out. The check compares your section with it layer by layer: doping, thin oxide, gate, thick oxide, metal and resist leftovers.'), who: bi('Засчитывается любой порядок шагов, который даёт тот же разрез.', 'Any order of steps that gives the same section counts.'), whoLabel: bi('Что засчитывается', 'What counts') },
  },
  autoplay: true,
  firstTouch: (p) => (String(p.goal) === 'full' ? 'act-resist' : 'act-etch'),
  size: SIZE,
  run: fabRun,
  draw(g, f, v) {
    const st = f.state;
    const nw = v.narrow;
    const { w } = SIZE(nw);
    const secW = nw ? 340 : 560;
    const x0 = nw ? 20 : 30;
    const cw = secW / W;
    const unit = nw ? 7 : 8;
    const base = 230;
    const siH = 50;
    const ref = refOf(st.goal);
    // The step that acts now, above the section.
    if (st.step) g.append(text(x0, 22, `${t(bi('Шаг', 'Step'))} ${st.i}: ${t(STEP_LABEL[st.step])}`, 'dx-big'));
    else g.append(text(x0, 22, t(bi('Чистая пластина', 'A clean wafer')), 'dx-big'));
    if (st.step === 'expose-gate' || st.step === 'expose-contacts') {
      const open = (x: number) => (st.step === 'expose-gate' ? !GATE.includes(x) : CONTACTS.includes(x));
      const my = 42;
      const mask = el('mask', fabScene, f.focus === 'mask' ? 'dx-focus' : '');
      mask.append(rect(x0 - 4, my, secW + 8, 12, 'm5-glass', 2));
      for (let x = 0; x < W; x++) if (!open(x)) mask.append(rect(x0 + x * cw, my, cw + 0.5, 12, 'm5-chrome', 0));
      mask.append(text(x0 + secW + (nw ? -2 : 10), my + 10, t(bi('маска', 'mask')), 'dx-small', 0, nw ? 'end' : 'start'));
      g.append(mask);
      const light = el('mask', fabScene, 'm5-light-g');
      for (let x = 0; x < W; x++) if (open(x)) { const yb = base - heightOf(st.s.stack[x]) * unit; light.append(path(`M${x0 + x * cw + 2} ${my + 12} L${x0 + x * cw + cw - 2} ${my + 12} L${x0 + x * cw + cw - 2} ${yb} L${x0 + x * cw + 2} ${yb} Z`, 'm5-light')); }
      g.append(light);
    }
    if (st.step === 'implant') {
      const ions = el('ions', fabScene, 'dx-focus');
      for (let x = 0; x < W; x += 1) ions.append(line([x0 + x * cw + cw / 2, 40], [x0 + x * cw + cw / 2, base - heightOf(st.s.stack[x]) * unit], 'm5-ion'));
      ions.append(text(x0 + secW / 2, 36, t(bi('ионы фосфора', 'phosphorus ions')), 'dx-small', 0, 'middle'));
      g.append(ions);
    }
    if (st.step === 'etch') g.append(el('etch', fabScene, '', text(x0 + secW / 2, 44, t(bi('травитель снимает открытую плёнку', 'the etchant removes the open film')), 'dx-small', 0, 'middle')));
    drawSection(g, st.s, x0, base, cw, unit, siH, true);
    g.append(text(x0, base + siH + 18, t(bi('ваш разрез', 'your section')), 'dx-small dx-muted'));
    if (ref) {
      const rx = nw ? 20 : 640, rb = nw ? 420 : 230, rcw = (nw ? 340 : 240) / W, ru = nw ? 4 : 5, rsi = nw ? 30 : 40;
      const ok = matches(st.s, ref);
      const box = el('ref', fabScene, ok ? 'm5-ref-ok' : '');
      g.append(box);
      drawSection(box, ref, rx, rb, rcw, ru, rsi, true, true);
      box.append(text(rx, rb + rsi + 16, ok ? t(bi('эталон: совпало', 'reference: matched')) : t(bi('эталон', 'reference')), ok ? 'dx-small m5-okt' : 'dx-small dx-muted'));
    }
    void w;
  },
  delta(prev, next, c) {
    if (c.kind === 'action' && c.id === 'undo') return bi('Последний шаг отменён, разрез вернулся к прежнему состоянию.', 'The last step was undone; the section went back to its previous state.');
    if (c.kind === 'action' && c.id === 'reset') return bi('Пластина снова чистая: все шаги отменены.', 'The wafer is clean again: every step was undone.');
    if (c.kind === 'break') return c.on
      ? bi('Проявитель теперь не наливают: шаг «Проявление» ничего не смывает.', 'No developer is poured now: the step Development washes nothing away.')
      : bi('Проявитель снова работает: засвеченный резист смывается.', 'The developer works again: exposed resist is washed away.');
    void prev; void next;
    return null;
  },
  done: bi('Разрез готов. Попробуйте переставить шаги: например, снять резист после имплантации, а не до неё, и сравните с эталоном.', 'The section is ready. Try reordering the steps: for example, strip the resist after the implantation rather than before it, and compare with the reference.'),
};

/** The text version of a section, for the screen reader sentence. */
export function describeSection(s: Section): Bi {
  const n = s.dope.filter((d) => d === 'n').length;
  const mats = new Set(s.stack.flat().map((l) => l.m));
  const names: [Mat, Bi][] = [['gox', bi('тонкий окисел', 'thin oxide')], ['poly', bi('поликремний', 'polysilicon')], ['ox', bi('толстый окисел', 'thick oxide')], ['resist', bi('резист', 'resist')], ['resistX', bi('засвеченный резист', 'exposed resist')], ['metal', bi('металл', 'metal')]];
  const have = names.filter(([m]) => mats.has(m)).map(([, b]) => b);
  const films = have.length ? bi(`на кремнии лежат: ${have.map((b) => b.ru).join(', ')}`, `on the silicon: ${have.map((b) => b.en).join(', ')}`) : bi('на кремнии нет ни одной плёнки', 'there is no film on the silicon');
  const dope = n ? bi(`кремний n-типа в ${n} столбцах из ${W}`, `n-type silicon in ${n} of ${W} columns`) : bi('весь кремний p-типа', 'all the silicon is p-type');
  return bi(`Разрез: ${dope.ru}; ${films.ru}.`, `Section: ${dope.en}; ${films.en}.`);
}

const goalTask = (goal: 'gate' | 'full'): TaskModel<FabState>['tasks'] => [{
  id: goal,
  label: goal === 'gate'
    ? bi('Получите разрез транзистора с затвором, истоком и стоком, как у эталона', 'Get the section of a transistor with a gate, a source and a drain, like the reference')
    : bi('Получите разрез транзистора с контактами к истоку, затвору и стоку, как у эталона', 'Get the section of a transistor with contacts to the source, the gate and the drain, like the reference'),
  pass: (f) => matches(f.state.s, refOf(goal)!),
  hint: bi('Сравните свой разрез с эталоном справа или внизу: список под разрезом показывает, какой слой ещё не совпал.', 'Compare your section with the reference on the right or below: the list under the section shows which layer does not match yet.'),
}];

function fabExtra(f: Frame<FabState>): HTMLElement | null {
  const st = f.state;
  const out = h('div.m5-extra');
  if (st.out?.issue) out.append(h('div.m5-issue', { role: 'note' }, h('strong', {}, t(bi('Что случилось. ', 'What happened. '))), t(st.out.issue)));
  const ref = refOf(st.goal);
  if (ref && st.i === st.n) {
    const rows = compare(st.s, ref).filter((c) => st.goal === 'full' || (c.id !== 'ox' && c.id !== 'metal'));
    out.append(h('div.m5-compare', {},
      h('h4', {}, t(bi('Сверка с эталоном по слоям', 'Layer-by-layer check against the reference'))),
      h('ul', {}, ...rows.map((r) => h('li', { class: r.pass ? 'ok' : 'bad' }, h('span.pl-mark', { 'aria-hidden': 'true' }, r.pass ? '✓' : '✗'), ' ', t(r.label), r.pass ? null : h('span.pl-hint', {}, ` ${t(r.miss)}`))))));
  }
  return out.childNodes.length ? out : null;
}

const fabModel = (id: string, goal: 'gate' | 'full', seq: string, title: Bi, summary: Bi = fabScene.summary): TaskModel<FabState> => ({
  scene: { ...fabScene, id, title, summary, knobs: [{ ...fabScene.knobs[0], default: seq }, { ...fabScene.knobs[1], default: goal }], firstTouch: goal === 'full' ? 'act-resist' : 'act-etch' },
  tasks: goalTask(goal),
  describe: (f) => describeSection(f.state.s),
  extra: fabExtra,
  concepts: ['arch.photolithography', 'arch.photoresist', 'arch.photomask', 'arch.etching', 'arch.ion-implantation', 'arch.deposition', 'arch.cmp', 'arch.interconnect'],
});

/** Lesson 2: the lithography steps already play; the learner finishes the gate with its source and drain. */
export const FAB_LESSON = fabModel('arch.m05.fab', 'gate', 'oxidize,poly,resist,expose-gate,develop', bi('Фабрика в разрезе', 'The fab in cross-section'));
/** The lab: from the first two films to the whole transistor with contacts. */
export const FAB_LAB = fabModel('arch.m05.fab-lab', 'full', 'oxidize,poly', bi('Фабрика в разрезе: транзистор с контактами', 'The fab in cross-section: a transistor with contacts'),
  bi('Разрез пластины, на которой уже лежат тонкий окисел и поликремний. Кнопки под разрезом — шаги фабрики, и с их помощью нужно довести пластину до эталона: затвор, исток и сток, толстый окисел с тремя окнами и металлические контакты в них. Сверка под разрезом сравнивает результат с эталоном по слоям и засчитывает любой порядок шагов, который даёт тот же разрез.',
    'A cross-section of a wafer that already carries thin oxide and polysilicon. The buttons under the section are the steps of the fab, and with them you bring the wafer to the reference: a gate, a source and a drain, thick oxide with three windows and metal contacts in them. The check under the section compares the result with the reference layer by layer and accepts any order of steps that gives the same section.'));
