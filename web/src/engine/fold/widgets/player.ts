// fold.player: the 2D diagram of a model and «Смотреть сборку», the 3D stage
// that folds the paper step by step (FOLD-ENGINE.md §7).
//
// Props: { model: id, start?: step, mode?: 'diagram' | 'build' | 'learn' | 'exam', alternative?: id }
// (and `def`, an inline ModelDef, for previews and tests). Instead of a model:
// - `ops` (with `unfoldAtEnd`): a bare op list folded as one step per op;
// - `ops` with `compare`: the reference and a copy with one fold off (compare.ts);
// - `project`: the key of the final project's record in localStorage (module 19);
//   the player folds the model text the step editor saved there and writes back
//   whether every step folds (`checks.steps`) and the first one that does not.

import { h, calm } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { frameAt, setSolverAnimator, stepDuration } from '../anim';
import { unfold } from '../ops/index';
import { timeline } from '../seq';
import type { Frame } from '../anim';
import { FoldError, type ModelDef, type Op, type PaperDef, type Shaping, type ShapingSim, type StepDef, type Timeline, type TimelineStep } from '../types';
import { Stage } from '../view3d/stage';
import { assemblyWidget, describeText, findModel, paintOf, selfcheckMount, stateSvg, stepDescriber, stepRenderer } from '../view3d/support';
import { mountCompare, type CompareSpec } from './compare';
import { PROJECT_TEXT, projectModel, writeProjectChecks } from './project';
import '../fold.css';

export interface PlayerProps {
  model?: string;
  def?: ModelDef;
  /** An inline model (design tools pass the model they generate). */
  modelDef?: ModelDef;
  start?: number;
  /** 'loop': the stage alone folds the whole model again and again (the first screen of a lesson). */
  mode?: 'diagram' | 'build' | 'learn' | 'exam' | 'loop';
  alternative?: string;
  /** A bare op list instead of a model. */
  ops?: Op[];
  /** With `ops`: add a last step that opens the sheet out. */
  unfoldAtEnd?: boolean;
  /** With `ops`: show the reference beside a copy with one fold off. */
  compare?: CompareSpec;
  paper?: Partial<PaperDef>;
  /** The localStorage key of the final project's record (module 19). */
  project?: string;
}

const OPS_PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white' };

const SAY: Record<string, Bi> = {
  valley: bi('Согните долиной по отмеченной линии.', 'Valley fold along the marked line.'),
  mountain: bi('Согните горой по отмеченной линии.', 'Mountain fold along the marked line.'),
  foldUnfold: bi('Сложите по отмеченной линии и разверните: на листе останется след.', 'Fold along the marked line and unfold: a crease stays on the sheet.'),
  cut: bi('Разрежьте все слои по отмеченной линии.', 'Cut through every layer along the marked line.'),
  turnOver: bi('Переверните модель.', 'Turn the model over.'),
  rotate: bi('Поверните модель.', 'Rotate the model.'),
  unfold: bi('Разверните лист и посмотрите, что получилось.', 'Unfold the sheet and look at the result.'),
};
const SAY_ANY = bi('Сделайте отмеченный сгиб.', 'Make the marked fold.');

/** A bare op list as a model: one step per op, and an opening step at the end when asked. */
export function opsModel(p: Pick<PlayerProps, 'ops' | 'unfoldAtEnd' | 'paper'>): ModelDef {
  const steps: StepDef[] = (p.ops ?? []).map((op) => ({ do: [op], say: SAY[op.op] ?? SAY_ANY }));
  if (p.unfoldAtEnd) steps.push({ do: [unfold({ all: true })], say: SAY.unfold });
  const key = JSON.stringify([p.ops, p.unfoldAtEnd ?? false]);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619) >>> 0;
  return {
    id: `origami.inline.ops-${hash.toString(36)}`,
    title: bi('Сгибы по порядку', 'The folds in order'),
    paper: { ...OPS_PAPER, ...(p.paper ?? {}) },
    steps,
  } as unknown as ModelDef;
}



const T = {
  loading: bi('Загружаю модель…', 'Loading the model…'),
  watch: bi('Смотреть сборку', 'Watch it fold'),
  watchFrom: bi('Смотреть сборку с этого шага', 'Watch it fold from this step'),
  toDiagram: bi('Вернуться к схеме', 'Back to the diagram'),
  next: bi('Дальше ›', 'Next ›'),
  prev: bi('‹ Назад', '‹ Back'),
  play: bi('▶ Показать всё подряд', '▶ Play all steps'),
  more: bi('Ещё: вид, скорость, развёртка', 'More: view, speed, crease pattern'),
  diagramNow: bi('Этот шаг на схеме', 'This step on the diagram'),
  pause: bi('❚❚ Остановить', '❚❚ Pause'),
  speed: bi('Скорость', 'Speed'),
  scrub: bi('Положение на шкале сборки', 'Position in the folding sequence'),
  behind: bi('Посмотреть сзади', 'View from behind'),
  front: bi('Посмотреть спереди', 'View from the front'),
  xray: bi('Просвет', 'X-ray'),
  creases: bi('Развернуть', 'Unfold'),
  refold: bi('Сложить обратно', 'Fold back'),
  reset: bi('Сбросить вид', 'Reset the view'),
  zoomIn: bi('Приблизить', 'Zoom in'),
  zoomOut: bi('Отдалить', 'Zoom out'),
  legend: bi('Клавиши и цвета', 'Keys and colours'),
  start: bi('Перед вами чистый лист. Нажмите «Дальше», и бумага сложится по первому шагу.', 'This is the blank sheet. Press “Next” and the paper folds the first step.'),
  done: bi('Модель сложена. Покрутите её мышью или пальцем и сравните со своей.', 'The model is folded. Turn it with the mouse or a finger and compare it with yours.'),
  check: bi('Проверьте', 'Check'),
  stage: bi('Объёмная модель бумаги, которая складывается по шагам схемы', 'A 3D model of the paper folding through the steps of the diagram'),
  creaseView: bi(
    'Лист развёрнут: синие линии показывают сгибы долиной, красные показывают сгибы горой, серые показывают намеченные сгибы, а сгибы текущего шага светятся оранжевым.',
    'The sheet is unfolded: blue lines are valley folds, red are mountain folds, grey are precreases; the creases of the current step glow orange.',
  ),
  stepOf: (i: number, n: number): Bi => bi(`Шаг ${i} из ${n}`, `Step ${i} of ${n}`),
};

const LEGEND: [string | Bi, Bi][] = [
  ['← →', bi('предыдущий и следующий шаг', 'previous and next step')],
  ['Shift + ← →', bi('прокрутить шкалу на десятую долю шага', 'scrub by a tenth of a step')],
  [bi('Пробел', 'Space'), bi('сложить до конца или остановить', 'play to the end or pause')],
  ['Alt + ← → ↑ ↓', bi('повернуть модель', 'turn the model')],
  ['+ −', bi('приблизить и отдалить', 'zoom in and out')],
  ['T', bi('посмотреть сзади и вернуться', 'view from behind and back')],
  ['X', bi('просвет: бумага становится полупрозрачной', 'x-ray: the paper turns translucent')],
  ['C', bi('развернуть лист и увидеть все сгибы', 'unfold the sheet and see every crease')],
  ['0', bi('вернуть вид по умолчанию', 'reset the view')],
];

let uid = 0;

function btn(label: Bi, cls: string, onClick: () => void, aria?: Bi): HTMLButtonElement {
  const b = h('button', { type: 'button', class: `btn small ${cls}`, onclick: onClick }, t(label)) as HTMLButtonElement;
  if (aria) b.setAttribute('aria-label', t(aria));
  return b;
}

let solverAsked = false;

/** Composite folds animate with the bar-and-hinge solver, loaded on first use; until it answers they cross-fade. */
function askSolver(): void {
  if (solverAsked) return;
  solverAsked = true;
  import('../solver/player').then((m) => setSolverAnimator(m.frameAnimator)).catch(() => undefined);
}

export function mountPlayer(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  askSolver();
  const props = (rawProps ?? {}) as PlayerProps;
  const root = h('div', { class: 'fold-player' });
  el.append(root);
  root.append(h('p', { class: 'muted small' }, t(T.loading)));
  let inner: { dispose(): void; describe(): string } | null = null;
  let disposed = false;
  if (props.ops && props.compare) {
    root.replaceChildren();
    try {
      inner = mountCompare(root, props.ops, props.compare, { unfoldAtEnd: props.unfoldAtEnd, paper: props.paper }) as { dispose(): void; describe(): string };
    } catch (e) {
      root.replaceChildren(h('p', { class: 'err' }, (e as Error).message));
    }
    return {
      dispose() {
        disposed = true;
        inner?.dispose();
        root.remove();
      },
      describe: () => inner?.describe() ?? '',
    };
  }
  const source: Promise<ModelDef | null> = props.project
    ? projectModel(props.project)
    : props.ops
      ? Promise.resolve(opsModel(props))
      : findModel(props);
  source
    .then((model) => {
      if (disposed) return;
      if (!model) {
        root.replaceChildren(h('p', { class: 'fold-note' }, t(PROJECT_TEXT.empty)));
        return;
      }
      let tl: Timeline;
      try {
        tl = timeline(model, props.alternative);
      } catch (e) {
        if (props.project && e instanceof FoldError) {
          const n = (e.step ?? 0) + 1;
          writeProjectChecks(props.project, false, n);
          root.replaceChildren(h('p', { class: 'err' }, t(PROJECT_TEXT.failed(n, e.message))));
          return;
        }
        throw e;
      }
      if (props.project) writeProjectChecks(props.project, true);
      root.replaceChildren();
      inner = buildPlayer(root, model, tl, props, ctx);
    })
    .catch((e: Error) => {
      if (disposed) return;
      root.replaceChildren(h('p', { class: 'err' }, e.message));
    });
  return {
    dispose() {
      disposed = true;
      inner?.dispose();
      root.remove();
    },
    describe: () => inner?.describe() ?? '',
  };
}

/** The loop: the paper folds from the sheet to the model, rests on the model, and starts again. */
function buildLoop(root: HTMLElement, model: ModelDef, tl: Timeline, ctx: WidgetCtx): { dispose(): void; describe(): string } {
  const stage = new Stage({ paint: paintOf(model), label: t(bi(`${model.title.ru}: модель складывается из листа`, `${model.title.en}: the model folds from the sheet`)) });
  stage.orbitEnabled = false;
  stage.zoomEnabled = false;
  // Nearly from above, as the learner sees the sheet on the table.
  stage.setView(0, -0.3);
  stage.frameOn([tl.start, ...tl.steps.map((s) => s.after)]);
  stage.zoomBy(1.8);
  const caption = h('p', { class: 'fold-loop-caption' });
  const N = tl.steps.length;
  const durs = tl.steps.map((s) => stepDuration(s) * 700);
  const REST = 2600;
  // The loop plays by itself; the learner can pause it and step back or forward through the folding.
  let pos = 0;
  let restLeft = 0;
  let paused = calm() || !N;
  if (paused) pos = N;
  let raf = 0;
  let last = 0;
  const pauseBtn = h('button', { type: 'button', class: 'btn fold-loop-pause', onclick: () => setPaused(!paused) }) as HTMLButtonElement;
  const backBtn = h('button', { type: 'button', class: 'btn fold-loop-back', onclick: () => jump(-1) }, t(bi('‹ Шаг назад', '‹ Step back'))) as HTMLButtonElement;
  const fwdBtn = h('button', { type: 'button', class: 'btn fold-loop-fwd', onclick: () => jump(1) }, t(bi('Шаг вперёд ›', 'Step forward ›'))) as HTMLButtonElement;
  root.append(h('figure', { class: 'fold-loop' }, stage.el, h('figcaption', {}, caption), h('div', { class: 'fold-loop-tools' }, backBtn, pauseBtn, fwdBtn)));
  // A picture to look at: the section counts as seen once it is shown.
  if (!ctx.exam) ctx.complete();
  let lastCap = '';
  const setCap = (k: number) => {
    const txt =
      k >= N
        ? t(bi(`Готово: ${model.title.ru.toLowerCase()}. Его вы и сложите в этом уроке.`, `Done: the ${model.title.en.toLowerCase()}. This is what you fold in this lesson.`))
        : t(bi(`Шаг ${k + 1} из ${N}. ${tl.steps[k].def.say.ru}`, `Step ${k + 1} of ${N}. ${tl.steps[k].def.say.en}`));
    if (txt !== lastCap) caption.textContent = lastCap = txt;
  };
  const draw = () => {
    stage.show(frameAt(tl, Math.min(N, pos)));
    setCap(Math.min(N, Math.floor(pos)));
  };
  const tick = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(100, now - last) : 0;
    last = now;
    if (pos >= N) {
      restLeft -= dt;
      if (restLeft <= 0) pos = 0;
    } else {
      const i = Math.floor(pos);
      pos = Math.min(N, pos + dt / durs[i]);
      if (pos >= N) restLeft = REST;
    }
    draw();
    if (!paused) raf = requestAnimationFrame(tick);
  };
  function setPaused(on: boolean): void {
    paused = on;
    pauseBtn.textContent = t(paused ? bi('▶ Продолжить', '▶ Play') : bi('❚❚ Пауза', '❚❚ Pause'));
    pauseBtn.setAttribute('aria-pressed', String(paused));
    if (!paused && !raf) {
      last = 0;
      if (pos >= N) restLeft = Math.min(restLeft, 600);
      raf = requestAnimationFrame(tick);
    }
    if (paused && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }
  function jump(d: number): void {
    setPaused(true);
    const k = Math.floor(pos + 1e-6);
    pos = Math.max(0, Math.min(N, d < 0 ? (pos - k > 1e-6 ? k : k - 1) : k + 1));
    draw();
  }
  setPaused(paused);
  draw();
  return {
    dispose() {
      cancelAnimationFrame(raf);
      stage.dispose();
    },
    describe: () => t(model.title),
  };
}

function buildPlayer(root: HTMLElement, model: ModelDef, tl: Timeline, props: PlayerProps, ctx: WidgetCtx): { dispose(): void; describe(): string } {
  const mode = props.mode ?? 'diagram';
  if (mode === 'loop') return buildLoop(root, model, tl, ctx);
  const exam = mode === 'exam' || !!ctx.exam;
  const paint = paintOf(model);
  const N = tl.steps.length;
  const id = `fold-player-${++uid}`;
  let build: BuildView | null = null;
  const diagram = h('div', { class: 'fold-diagram' });
  const buildHost = h('div', { class: 'fold-build-host' });
  root.append(diagram, buildHost);

  const openBuild = (from: number) => {
    diagram.hidden = true;
    buildHost.hidden = false;
    if (!build) build = new BuildView(buildHost, model, tl, { id, exam, learn: mode === 'learn', paint, ctx, onBack: mode === 'build' || mode === 'learn' ? null : closeBuild, title: t(model.title) });
    build.goTo(Math.max(0, Math.min(N, from)));
    build.focus();
  };
  const closeBuild = () => {
    buildHost.hidden = true;
    diagram.hidden = false;
  };

  // The diagram sheet: every step as a 2D drawing with its text.
  const head = h('div', { class: 'fold-diagram-head' }, h('h3', { class: 'fold-title' }, t(model.title)), btn(T.watch, 'primary', () => openBuild(props.start ?? 0)));
  const list = h('ol', { class: 'fold-steps' });
  diagram.append(head, list);
  const describer = stepDescriber();
  const renderer = stepRenderer();
  tl.steps.forEach((s, i) => {
    const pic = h('div', { class: 'fold-step-pic' });
    pic.append(stateSvg(s.before, paint, { marks: s.plans.flatMap((p) => p.marks) }));
    const li = h(
      'li',
      { class: 'fold-step' },
      h('span', { class: 'fold-step-no', 'aria-hidden': 'true' }, String(i + 1)),
      pic,
      h('p', { class: 'fold-say' }, exam ? '' : t(s.def.say)),
      s.def.check && !exam ? h('p', { class: 'fold-check muted small' }, `${t(T.check)}: ${t(s.def.check)}`) : null,
      btn(T.watchFrom, 'ghost', () => openBuild(i)),
    );
    li.setAttribute('aria-label', t(T.stepOf(i + 1, N)));
    list.append(li);
    renderer.then((r) => {
      if (!r) return;
      try {
        const out = r(tl, i, { lang: lang() });
        if (typeof out === 'string') pic.innerHTML = out;
        else pic.replaceChildren(out);
        li.classList.add('fold-step-drawn');
      } catch {
        /* keep the plain still */
      }
    });
    describer.then((d) => {
      const txt = describeText(d, s);
      if (txt) li.append(h('p', { class: 'fold-describe visually-hidden' }, txt));
    });
  });
  const fin = h('li', { class: 'fold-step fold-step-final' }, h('span', { class: 'fold-step-no', 'aria-hidden': 'true' }, '✓'), h('div', { class: 'fold-step-pic' }, stateSvg(tl.final, paint)), h('p', { class: 'fold-say' }, t(T.done)));
  list.append(fin);

  // A modular model: the steps above fold one unit; the assembly of all units follows in fold.assembly.
  let assembly: Mounted | null = null;
  if (model.units) {
    const host = h('div', { class: 'fold-assembly-host' });
    root.append(host);
    assemblyWidget().then((w) => {
      if (w) assembly = w.mount(host, { model: model.id, modelDef: model, mode: exam ? 'task' : 'watch' }, ctx);
    });
  }

  // In a lesson every model opens in watch mode («Смотреть сборку»); the
  // diagram sheet stays one button away. The catalogue keeps the sheet first.
  if (mode === 'build' || mode === 'learn' || (mode === 'diagram' && ctx.lessonId && !exam)) openBuild(props.start ?? 0);
  else buildHost.hidden = true;

  return {
    dispose() {
      build?.dispose();
      assembly?.dispose();
    },
    describe: () => (build && !buildHost.hidden ? build.describe() : `${t(model.title)}: ${t(T.stepOf(N, N))}`),
  };
}

interface BuildOpts {
  id: string;
  exam: boolean;
  learn: boolean;
  paint: ReturnType<typeof paintOf>;
  ctx: WidgetCtx;
  onBack: (() => void) | null;
  title: string;
}

/** The build mode: the 3D stage with «Дальше» and «Назад», the scrubber, the view toggles and the step text. */
class BuildView {
  private tl: Timeline;
  private stage: Stage;
  private t = 0;
  private goal = 0;
  private playing = false;
  private speed = 1;
  private raf = 0;
  private last = 0;
  private creaseOn = false;
  private shownStep = -2;
  private el: HTMLElement;
  private slider: HTMLInputElement;
  private counter: HTMLElement;
  private say: HTMLElement;
  private check: HTMLElement;
  private desc: HTMLElement;
  private pic: HTMLElement;
  private self: HTMLElement;
  private selfMounted: { dispose(): void } | null = null;
  private playBtn: HTMLButtonElement;
  private behindBtn: HTMLButtonElement;
  private xrayBtn: HTMLButtonElement;
  private creaseBtn: HTMLButtonElement;
  private legend: HTMLElement;
  private o: BuildOpts;
  private onKey: (e: KeyboardEvent) => void;
  /** The model's 3D ending (final.shaping), solved in the worker when the paper first reaches the end. */
  private shaping: (Shaping | ShapingSim)[] | undefined;
  private shaped: ((p: number) => Frame) | null = null;
  private shapeAsked = false;
  private shapeShownAt = 0;
  private disposed = false;

  constructor(host: HTMLElement, model: ModelDef, tl: Timeline, o: BuildOpts) {
    this.tl = tl;
    this.o = o;
    this.shaping = model.final?.shaping;

    const N = tl.steps.length;
    this.stage = new Stage({ paint: o.paint, label: t(T.stage) });
    this.stage.canvas.setAttribute('aria-describedby', `${o.id}-say ${o.id}-text`);
    this.slider = h('input', { type: 'range', min: 0, max: N, step: 0.01, value: 0, class: 'fold-scrub', 'aria-label': t(T.scrub) }) as HTMLInputElement;
    this.slider.addEventListener('input', () => {
      this.stop();
      this.setT(Number(this.slider.value));
    });
    this.counter = h('span', { class: 'fold-counter', 'aria-live': 'polite' });
    this.playBtn = btn(T.play, 'ghost fold-play', () => (this.playing ? this.stop() : this.play()));
    const speed = h('select', { class: 'fold-speed', 'aria-label': t(T.speed) }) as HTMLSelectElement;
    for (const v of [0.5, 1, 2]) speed.append(h('option', { value: v, selected: v === 1 }, `×${String(v).replace('.', lang() === 'ru' ? ',' : '.')}`));
    speed.addEventListener('change', () => (this.speed = Number(speed.value)));
    // The bar: the step counter and its one-sentence caption, then the step buttons.
    this.say = h('p', { class: 'fold-say fold-say-big', id: `${o.id}-say` });
    const bar = h(
      'div',
      { class: 'fold-bar' },
      h('div', { class: 'fold-bar-row fold-bar-steps' }, btn(T.prev, '', () => this.back()), btn(T.next, 'primary fold-next', () => this.next()), this.playBtn, this.counter),
      this.say,
    );
    this.behindBtn = btn(T.behind, 'ghost', () => this.toggleBehind());
    this.xrayBtn = btn(T.xray, 'ghost', () => this.toggleXray());
    this.creaseBtn = btn(T.creases, 'ghost', () => this.toggleCreases());
    for (const b of [this.behindBtn, this.xrayBtn, this.creaseBtn]) b.setAttribute('aria-pressed', 'false');
    this.legend = h(
      'div',
      { class: 'fold-legend', hidden: true },
      h('dl', {}, ...LEGEND.flatMap(([k, v]) => [h('dt', {}, typeof k === 'string' ? k : t(k)), h('dd', {}, t(v))])),
      h('p', { class: 'small' }, t(T.creaseView)),
    );
    const legendBtn = btn(T.legend, 'ghost', () => {
      this.legend.hidden = !this.legend.hidden;
      legendBtn.setAttribute('aria-expanded', String(!this.legend.hidden));
    });
    legendBtn.setAttribute('aria-expanded', 'false');
    // Beginners see only the step buttons and «Посмотреть сзади»; the rest waits under «Ещё».
    const more = h(
      'details',
      { class: 'fold-more' },
      h('summary', {}, t(T.more)),
      h(
        'div',
        { class: 'fold-tools' },
        speed,
        this.slider,
        this.xrayBtn,
        this.creaseBtn,
        btn({ ru: '+', en: '+' }, 'ghost fold-zoom', () => this.stage.zoomBy(1.25), T.zoomIn),
        btn({ ru: '−', en: '−' }, 'ghost fold-zoom', () => this.stage.zoomBy(0.8), T.zoomOut),
        btn(T.reset, 'ghost', () => this.resetView()),
        legendBtn,
      ),
      this.legend,
    );
    const tools = h('div', { class: 'fold-tools' }, this.behindBtn, o.onBack ? btn(T.toDiagram, 'ghost', o.onBack) : null);
    this.check = h('p', { class: 'fold-check small' });
    this.desc = h('p', { class: 'fold-describe visually-hidden' });
    this.pic = h('div', { class: 'fold-step-pic fold-step-pic-watch' });
    this.self = h('div', { class: 'fold-selfcheck-host' });
    const text = h('div', { class: 'fold-text', id: `${o.id}-text` }, this.check, this.desc);
    const aside = h('div', { class: 'fold-watch-side' }, h('p', { class: 'small muted fold-watch-label' }, t(T.diagramNow)), this.pic, text);
    this.el = h('div', { class: 'fold-build', tabindex: '-1' }, bar, h('div', { class: 'fold-watch' }, this.stage.el, aside), tools, more, this.self);
    host.append(this.el);
    this.stage.frameOn([tl.start]);
    this.onKey = (e) => this.key(e);
    this.el.addEventListener('keydown', this.onKey);
    this.render();
  }

  focus(): void {
    this.el.focus({ preventScroll: true });
  }

  describe(): string {
    return [this.counter.textContent, this.say.textContent, this.check.textContent, this.desc.textContent].filter(Boolean).join(' ');
  }

  /** Jump to the state after `k` steps. */
  goTo(k: number): void {
    this.stop();
    this.setT(k);
  }

  next(): void {
    const N = this.tl.steps.length;
    const base = this.goal > this.t ? Math.ceil(this.goal) : Math.floor(this.t + 1e-9);
    const target = Math.min(N, base + 1);
    if (calm()) return this.setT(target);
    this.playing = false;
    this.animateTo(target);
  }

  back(): void {
    const base = this.goal < this.t ? Math.floor(this.goal) : Math.ceil(this.t - 1e-9);
    const target = Math.max(0, base - 1);
    // Going back is a quick rewind, never a slow animation.
    this.stop();
    this.setT(target);
  }

  play(): void {
    const N = this.tl.steps.length;
    if (this.t >= N) this.setT(0);
    if (calm()) return this.setT(N);
    this.playing = true;
    this.playBtn.textContent = t(T.pause);
    this.animateTo(N);
  }

  stop(): void {
    this.playing = false;
    this.goal = this.t;
    this.playBtn.textContent = t(T.play);
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private animateTo(goal: number): void {
    this.goal = goal;
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      const i = Math.min(this.tl.steps.length - 1, Math.max(0, Math.floor(this.t)));
      const rate = (this.speed / stepDuration(this.tl.steps[i])) * dt;
      const d = this.goal - this.t;
      const nt = Math.abs(d) <= rate ? this.goal : this.t + Math.sign(d) * rate;
      this.setT(nt);
      if (nt !== this.goal) this.raf = requestAnimationFrame(tick);
      else {
        this.raf = 0;
        if (this.playing) this.stop();
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  private setT(v: number): void {
    const N = this.tl.steps.length;
    this.t = Math.max(0, Math.min(N, v));
    if (this.t < N) this.shapeShownAt = 0;
    if (!this.raf) this.goal = this.t;
    this.slider.value = String(this.t);
    this.render();
  }

  private render(): void {
    const N = this.tl.steps.length;
    const i = Math.floor(this.t + 1e-9);
    const atRest = Math.abs(this.t - Math.round(this.t)) < 1e-9;
    // The step being folded, or the next one to fold when the paper is at rest.
    const cur = atRest ? Math.round(this.t) : i;
    const step: TimelineStep | undefined = this.tl.steps[Math.min(cur, N - 1)];
    if (this.creaseOn) {
      const s = cur >= N ? this.tl.final : atRest && cur > 0 ? this.tl.steps[cur - 1].after : step.after;
      this.stage.showCreases(s, atRest && cur > 0 ? cur - 1 : cur);
    } else if (cur >= N && atRest && this.shapedNow()) this.showShaped();
    else this.stage.show(frameAt(this.tl, this.t));
    if (step) this.stage.frameOn([step.before, step.after]);
    if (cur !== this.shownStep) {
      this.shownStep = cur;
      this.showText(cur, atRest);
    }
  }

  /** Whether the shaped ending is ready to show; starts its solve the first time it is asked for. */
  private shapedNow(): boolean {
    if (!this.shaping?.length) return false;
    if (this.shaped) return true;
    if (!this.shapeAsked) {
      this.shapeAsked = true;
      const shaping = this.shaping;
      Promise.all([import('../solver/client'), import('../solver/player')])
        .then(([c, m]) => c.shapeAsync(this.tl.final, shaping).then((pose) => {
          if (this.disposed) return;
          this.shaped = (p) => m.shapedFrame(pose, p, this.tl.steps.length - 1);
          this.shapeShownAt = 0;
          this.render();
        }))
        .catch(() => undefined);
    }
    return false;
  }

  /** The shaped ending: the flat last state rises into its 3D pose over a second, then stays. */
  private showShaped(): void {
    const now = performance.now();
    if (!this.shapeShownAt) this.shapeShownAt = now;
    const p = Math.min(1, (now - this.shapeShownAt) / 1000);
    this.stage.show(this.shaped!(p));
    if (p < 1) requestAnimationFrame(() => !this.disposed && this.render());
  }

  private showText(cur: number, atRest: boolean): void {
    const N = this.tl.steps.length;
    const exam = this.o.exam;
    if (cur >= N) {
      this.counter.textContent = t(T.stepOf(N, N));
      this.say.textContent = t(T.done);
      const lastCheck = this.tl.steps[N - 1]?.def.check;
      this.check.textContent = lastCheck && !exam ? `${t(T.check)}: ${t(lastCheck)}` : '';
      this.desc.textContent = '';
      this.pic.replaceChildren(stateSvg(this.tl.final, this.o.paint));
      this.mountSelfcheck(N - 1);
      return;
    }
    const step = this.tl.steps[cur];
    this.counter.textContent = t(T.stepOf(cur + 1, N));
    this.say.textContent = exam ? '' : cur === 0 && atRest && this.t === 0 ? `${t(T.start)} ${t(step.def.say)}` : t(step.def.say);
    const prevCheck = atRest && cur > 0 ? this.tl.steps[cur - 1].def.check : step.def.check;
    this.check.textContent = prevCheck && !exam ? `${t(T.check)}: ${t(prevCheck)}` : '';
    this.desc.textContent = '';
    stepDescriber().then((d) => {
      if (this.shownStep === cur) this.desc.textContent = describeText(d, step);
    });
    this.pic.replaceChildren(stateSvg(step.before, this.o.paint, { marks: step.plans.flatMap((p) => p.marks) }));
    stepRenderer().then((r) => {
      if (!r || this.shownStep !== cur) return;
      try {
        const out = r(this.tl, cur, { lang: lang(), hideResult: true });
        if (typeof out === 'string') this.pic.innerHTML = out;
        else this.pic.replaceChildren(out);
      } catch {
        /* keep the plain still */
      }
    });
    if (atRest && cur > 0) this.mountSelfcheck(cur - 1);
    else this.unmountSelfcheck();
  }

  private mountSelfcheck(stepIndex: number): void {
    this.unmountSelfcheck();
    if (!this.o.learn || this.o.exam) return;
    selfcheckMount().then((mount) => {
      if (!mount || this.shownStep - 1 !== stepIndex) return;
      this.selfMounted = mount(this.self, this.tl, stepIndex, this.o.ctx);
    });
  }

  private unmountSelfcheck(): void {
    this.selfMounted?.dispose();
    this.selfMounted = null;
    this.self.replaceChildren();
  }

  private toggleBehind(): void {
    this.stage.turnOver();
    const b = this.stage.behind;
    this.behindBtn.textContent = t(b ? T.front : T.behind);
    this.behindBtn.setAttribute('aria-pressed', String(b));
  }

  private toggleXray(): void {
    this.stage.setXray(!this.stage.xray);
    this.xrayBtn.setAttribute('aria-pressed', String(this.stage.xray));
  }

  private toggleCreases(): void {
    this.creaseOn = !this.creaseOn;
    this.creaseBtn.textContent = t(this.creaseOn ? T.refold : T.creases);
    this.creaseBtn.setAttribute('aria-pressed', String(this.creaseOn));
    this.stage.canvas.setAttribute('aria-label', t(this.creaseOn ? T.creaseView : T.stage));
    this.render();
  }

  private resetView(): void {
    this.stage.resetView();
    this.behindBtn.textContent = t(T.behind);
    this.behindBtn.setAttribute('aria-pressed', 'false');
  }

  private key(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.ctrlKey || e.metaKey) return;
    const k = e.key;
    let used = true;
    if (e.altKey && k.startsWith('Arrow')) {
      const s = 0.2;
      if (k === 'ArrowLeft') this.stage.orbit(-s, 0);
      else if (k === 'ArrowRight') this.stage.orbit(s, 0);
      else if (k === 'ArrowUp') this.stage.orbit(0, -s);
      else this.stage.orbit(0, s);
    } else if (k === 'ArrowRight' && e.shiftKey) {
      this.stop();
      this.setT(this.t + 0.1);
    } else if (k === 'ArrowLeft' && e.shiftKey) {
      this.stop();
      this.setT(this.t - 0.1);
    } else if (k === 'ArrowRight') this.next();
    else if (k === 'ArrowLeft') this.back();
    else if (k === ' ') this.playing ? this.stop() : this.play();
    else if (k === '+' || k === '=') this.stage.zoomBy(1.25);
    else if (k === '-' || k === '_') this.stage.zoomBy(0.8);
    else if (k === 't' || k === 'T' || k === 'е' || k === 'Е') this.toggleBehind();
    else if (k === 'x' || k === 'X' || k === 'ч' || k === 'Ч') this.toggleXray();
    else if (k === 'c' || k === 'C' || k === 'с' || k === 'С') this.toggleCreases();
    else if (k === '0') this.resetView();
    else if (k === '?') {
      this.legend.hidden = !this.legend.hidden;
    } else used = false;
    if (used) e.preventDefault();
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
    this.unmountSelfcheck();
    this.el.removeEventListener('keydown', this.onKey);
    this.stage.dispose();
    this.el.remove();
  }
}

export const widget: WidgetReg = { id: 'fold.player', mount: mountPlayer };
