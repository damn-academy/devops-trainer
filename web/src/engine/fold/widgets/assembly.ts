// fold.assembly (FOLD-ENGINE.md §5.4, requests R-P4-3, R-P14-2, P2 request 10):
// the assembly of a modular model.
//
// Props: { id?, mode?: 'watch' | 'task' | 'exam', model, units?: 2,
//          task?: 'colour' | 'assemble', colours?: number, rule?, colouring? }
//   watch          each press of «Дальше» flies one unit into its place, with the step's sentence
//   task colour    the learner colours the units (a click cycles the colour) and checks the rule
//   task assemble  the learner places the units one by one; a unit must join one already placed
//   colouring      watch mode paints the units by this rule (e.g. 'three-colour': no two
//                  units around a face share a colour) instead of cycling the palette
//   units: 2       the «Замок» model: two Sonobe units, the tab pushed into the pocket and pulled
// Graded tasks report `x.fold.result` with the widget's `id`; in exam mode the
// check names no unit, so it does not give the answer away.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import type { ModelDef } from '../types';
import { paperHex } from '../notation/symbols';
import { assemblyColours, assemblyMap, assemblySteps, checkColouring, type AssemblyMap, type AssemblySpec, type ColouringRule, type Vec3 } from '../polyhedra';
import { createStage, type Stage, type Tri } from '../solver/paint';

interface AssemblyProps {
  id?: string;
  mode?: 'watch' | 'task' | 'exam' | 'learn';
  model?: string;
  units?: number;
  task?: 'colour' | 'assemble';
  colours?: number;
  rule?: ColouringRule;
  colouring?: ColouringRule;
}

const PALETTE = ['paper.crimson', 'paper.gold', 'paper.teal', 'paper.navy', 'paper.white', 'paper.green'];
const CLIP = '#b9b5ab';

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

function calm(): boolean {
  return typeof document !== 'undefined' && (document.documentElement.hasAttribute('data-calm') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function btn(label: Bi, onClick: () => void, extra: Record<string, string> = {}): HTMLButtonElement {
  const b = h('button', { type: 'button', class: 'btn', ...extra }, t(label)) as HTMLButtonElement;
  b.addEventListener('click', onClick);
  return b;
}

function unitTris(map: AssemblyMap, i: number, fill: string, offset: Vec3 = [0, 0, 0], stroke?: string, alpha?: number): Tri[] {
  return map.slots[i].tris.map(([a, b, c]) => ({ a: add(a, offset), b: add(b, offset), c: add(c, offset), front: fill, back: fill, id: i, stroke, alpha }));
}

function mount(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as AssemblyProps;
  const exam = props.mode === 'exam' || !!ctx.exam;
  const root = h('section', { class: 'fold-assembly', tabindex: -1 });
  el.append(root);
  let disposed = false;
  let stage: Stage | null = null;
  let summary = '';
  let raf = 0;

  if (props.units === 2) {
    mountLock(root, props, ctx);
    return { dispose: () => root.remove(), describe: () => root.textContent ?? '' };
  }

  void (async () => {
    if (!props.model) throw new Error('fold.assembly: no model');
    const { loadAllModels } = await import('../models');
    const { getModel } = await import('../seq');
    if (!getModel(props.model)) await loadAllModels();
    const model = getModel(props.model) as (ModelDef & { units?: { assembly: AssemblySpec; colours?: string[]; count: number } }) | undefined;
    if (!model?.units) throw new Error(`fold.assembly: '${props.model}' is not a modular model`);
    if (disposed) return;
    const spec = model.units.assembly;
    const map = assemblyMap(spec);
    const palette = (model.units.colours?.length ? model.units.colours : PALETTE).map(paperHex);
    const given = assemblyColours(map, spec, palette.length, props.colouring);
    const colourOf = (i: number, c: (number | undefined)[]) => (map.slots[i].role === 'clip' || map.slots[i].role === 'joint' ? CLIP : c[i] === undefined ? '#e8e5de' : palette[c[i]! % palette.length]);

    const box = h('div', { class: 'fold-stage' });
    const text = h('p', { class: 'fold-say', 'aria-live': 'polite' });
    const tools = h('div', { class: 'fold-tools' });
    root.append(box, tools, text);
    stage = createStage(box, t(bi(`Сборка: ${map.slots.length} модулей. Перетащите, чтобы повернуть.`, `The assembly: ${map.slots.length} units. Drag to turn it.`)), () => redraw());
    stage.fit(map.slots.flatMap((s) => s.tris.flat()));
    stage.setView(-0.6, 0.5, 0.9);

    let redraw = () => {};
    const kind = props.task ?? (props.mode === 'task' || props.mode === 'exam' ? 'assemble' : 'watch');

    if (kind === 'watch') {
      const steps = assemblySteps(map);
      let at = 0;
      let fly = 1;
      const back = btn(bi('Назад', 'Back'), () => go(at - 1));
      const next = btn(bi('Дальше', 'Next'), () => go(at + 1));
      const counter = h('span', { class: 'fold-counter' });
      tools.append(back, next, counter);
      redraw = () => {
        const tris: Tri[] = [];
        for (let k = 0; k < at; k++) {
          const u = steps[k].unit;
          const isNew = k === at - 1 && fly < 1;
          const off = isNew ? mul(map.slots[u].normal, 1.6 * (1 - fly) * (1 - fly)) : ([0, 0, 0] as Vec3);
          tris.push(...unitTris(map, u, colourOf(u, given), off, isNew ? '#111' : undefined));
        }
        stage!.draw(tris);
      };
      const go = (k: number) => {
        at = Math.max(0, Math.min(steps.length, k));
        back.disabled = at === 0;
        next.disabled = at === steps.length;
        counter.textContent = `${at} / ${steps.length}`;
        text.textContent =
          at === 0
            ? t(bi('Нажмите «Дальше», и первый модуль встанет на место.', 'Press «Next» and the first unit goes into place.'))
            : at === steps.length
              ? t(bi('Все модули на месте: каждый клапан сидит в кармане соседа. Поверните сборку, чтобы рассмотреть её.', 'Every unit is in place: each tab sits in a neighbour’s pocket. Turn the assembly to look at it.'))
              : t(steps[at - 1].say);
        summary = text.textContent ?? '';
        if (at === steps.length) ctx.complete();
        cancelAnimationFrame(raf);
        if (calm() || at === 0) {
          fly = 1;
          redraw();
          return;
        }
        const t0 = performance.now();
        const tick = () => {
          fly = Math.min(1, (performance.now() - t0) / 600);
          redraw();
          if (fly < 1 && !disposed) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };
      root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') go(at + 1);
        else if (e.key === 'ArrowLeft') go(at - 1);
      });
      go(0);
      return;
    }

    if (kind === 'colour') {
      const n = Math.min(props.colours ?? 3, palette.length);
      const rule: ColouringRule = props.rule ?? (spec.colouring as ColouringRule) ?? 'faces-distinct';
      const colours: (number | undefined)[] = map.slots.map(() => undefined);
      let clashes: [number, number][] = [];
      text.textContent = t(
        bi(
          `Нажимайте на модули, чтобы менять их цвет; цветов ${n}. ${ruleText(rule).ru}`,
          `Click the units to change their colour; there are ${n} colours. ${ruleText(rule).en}`,
        ),
      );
      redraw = () => {
        const bad = new Set(clashes.flat());
        stage!.draw(map.slots.flatMap((_, i) => unitTris(map, i, colourOf(i, colours), [0, 0, 0], !exam && bad.has(i) ? '#111' : undefined)));
      };
      stage.canvas.addEventListener('click', (e) => {
        const u = stage!.pick(e.clientX, e.clientY);
        if (u < 0 || map.slots[u].role === 'clip' || map.slots[u].role === 'joint') return;
        colours[u] = colours[u] === undefined ? 0 : (colours[u]! + 1) % n;
        clashes = [];
        redraw();
      });
      const result = h('p', { class: 'fold-note', 'aria-live': 'polite' });
      tools.append(
        btn(bi('Проверить раскраску', 'Check the colouring'), () => {
          const r = checkColouring(map, colours, rule, n);
          clashes = r.clashes;
          const groups = map.groups.length || map.joints.length || 1;
          const score = r.ok ? 1 : Math.max(0, 1 - r.clashes.length / groups);
          if (props.id) ctx.record({ kind: 'x.fold.result', id: props.id, score, solved: r.ok });
          result.textContent = exam ? t(r.ok ? bi('Раскраска записана.', 'The colouring is recorded.') : bi('Раскраска записана; правило пока не выполняется.', 'The colouring is recorded; the rule does not hold yet.')) : t(r.message);
          summary = result.textContent ?? '';
          if (r.ok) ctx.complete();
          redraw();
        }),
      );
      root.append(result);
      redraw();
      return;
    }

    // assemble
    const placed = new Set<number>();
    const neighbours = map.slots.map(() => new Set<number>());
    for (const [a, b] of map.joints) {
      neighbours[a].add(b);
      neighbours[b].add(a);
    }
    text.textContent = t(bi('Нажимайте на места модулей по одному. Каждый следующий модуль должен соединиться с уже поставленным: клапан входит в карман соседа.', 'Click the places of the units one at a time. Each new unit has to join one already placed: its tab goes into a neighbour’s pocket.'));
    const counter = h('span', { class: 'fold-counter' });
    tools.append(counter);
    redraw = () => {
      counter.textContent = `${placed.size} / ${map.slots.length}`;
      stage!.draw(map.slots.flatMap((_, i) => (placed.has(i) ? unitTris(map, i, colourOf(i, given)) : unitTris(map, i, '#ffffff', [0, 0, 0], '#9a978f', 0.25))));
    };
    stage.canvas.addEventListener('click', (e) => {
      const u = stage!.pick(e.clientX, e.clientY);
      if (u < 0 || placed.has(u)) return;
      const joins = placed.size === 0 || [...neighbours[u]].some((v) => placed.has(v));
      if (!joins) {
        text.textContent = t(bi('Этому модулю пока не за что держаться: поставьте сначала соседний.', 'This unit has nothing to hold on to yet: place a neighbour first.'));
        return;
      }
      placed.add(u);
      text.textContent = t(bi(`Модуль ${placed.size} на месте.`, `Unit ${placed.size} is in place.`));
      if (placed.size === map.slots.length) {
        text.textContent = t(bi('Сборка закончена: все клапаны в карманах.', 'The assembly is finished: every tab is in a pocket.'));
        if (props.id) ctx.record({ kind: 'x.fold.result', id: props.id, score: 1, solved: true });
        ctx.complete();
      }
      summary = text.textContent ?? '';
      redraw();
    });
    redraw();
  })().catch((e: unknown) => {
    root.replaceChildren(h('p', { role: 'alert' }, t(bi('Сборку не удалось показать: ', 'The assembly could not be shown: ')) + (e instanceof Error ? e.message : String(e))));
  });

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      stage?.dispose();
      root.remove();
    },
    describe: () => summary || root.textContent || '',
  };
}

function ruleText(rule: ColouringRule): Bi {
  switch (rule) {
    case 'faces-distinct':
    case 'three-colour':
      return bi('Правило: у модулей вокруг каждой грани цвета разные.', 'The rule: the units around each face have different colours.');
    case 'neighbours-distinct':
      return bi('Правило: соединённые модули не одного цвета.', 'The rule: joined units do not share a colour.');
    case 'no-same-colour-at-vertex':
      return bi('Правило: у модулей, сходящихся в вершине, цвета разные.', 'The rule: the units meeting at a vertex have different colours.');
    default:
      return bi('Раскрашивайте как хотите.', 'Colour them as you like.');
  }
}

/** «Замок»: two Sonobe units; the tab goes into the pocket, and a pull shows whether the joint holds. */
function mountLock(root: HTMLElement, props: AssemblyProps, ctx: WidgetCtx): void {
  const SV = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SV, 'svg');
  svg.setAttribute('viewBox', '0 0 320 160');
  svg.setAttribute('role', 'img');
  svg.style.width = '100%';
  svg.style.maxWidth = '480px';
  const say = h('p', { class: 'fold-say', 'aria-live': 'polite' });
  const id = `fold-lock-${Math.random().toString(36).slice(2, 8)}`;
  const input = h('input', { type: 'range', id, min: 0, max: 100, value: 0, class: 'fold-scrub' }) as HTMLInputElement;
  let pull = 0;
  const draw = () => {
    const ins = Number(input.value) / 100;
    const holds = ins >= 0.85;
    const gap = pull && !holds ? 40 : 0;
    const dx = 70 * ins;
    const unit = (x: number, fill: string, flip: boolean) => {
      const p = flip ? `M${x} 40 l60 0 l40 40 l-60 0 z M${x + 100} 80 l-40 40 l-60 0 l40 -40 z` : `M${x} 80 l40 -40 l60 0 l-40 40 z M${x} 80 l60 0 l40 40 l-60 0 z`;
      const path = document.createElementNS(SV, 'path');
      path.setAttribute('d', p);
      path.setAttribute('fill', fill);
      path.setAttribute('stroke', '#333');
      path.setAttribute('stroke-width', '1.5');
      return path;
    };
    svg.replaceChildren(unit(20 - gap, paperHex('paper.crimson'), false), unit(170 - dx + gap, paperHex('paper.teal'), true));
    svg.setAttribute('aria-label', t(bi(`Два модуля Сонобе; клапан вставлен на ${Math.round(ins * 100)} процентов.`, `Two Sonobe units; the tab is ${Math.round(ins * 100)} percent in.`)));
    say.textContent = pull
      ? holds
        ? t(bi('Модули не расходятся: клапан дошёл до дна кармана, и трение держит его со всех сторон.', 'The units stay together: the tab reached the bottom of the pocket, and friction holds it on every side.'))
        : t(bi('Модули разошлись: клапан вошёл в карман неглубоко, и держать его нечему.', 'The units came apart: the tab went only a little way into the pocket, and nothing holds it.'))
      : t(bi('Двигайте ползунок, чтобы вставить клапан красного модуля в карман бирюзового, а потом потяните.', 'Move the slider to push the tab of the red unit into the pocket of the teal one, then pull.'));
  };
  input.addEventListener('input', () => {
    pull = 0;
    draw();
  });
  const pullBtn = btn(bi('Потянуть', 'Pull'), () => {
    pull = 1;
    draw();
    const ok = Number(input.value) >= 85;
    if (props.id) ctx.record({ kind: 'x.fold.result', id: props.id, score: ok ? 1 : 0, solved: ok });
    if (ok) ctx.complete();
  });
  root.append(svg, h('div', { class: 'fold-tools' }, h('label', { for: id }, t(bi('Насколько вставлен клапан', 'How far the tab is in'))), input, pullBtn), say);
  draw();
}

export const widget: WidgetReg = { id: 'fold.assembly', mount };
