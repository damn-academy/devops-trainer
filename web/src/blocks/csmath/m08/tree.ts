// csmath.m08.tree — «Дерево выборов» (lesson 8.1). A choice in stages grows
// as a tree from the root: every stage adds as many branches to every leaf
// as the stage has options, and the leaves are counted at the end. With equal
// branches the count is the product; the switch «выбор зависит от прошлого»
// lets a later option be no smaller than the earlier one, the branches become
// unequal, and the product overcounts. The break keeps multiplying anyway.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { treeLeaves } from './logic';
import '../csmath.css';
import './m08.css';

interface Node { depth: number; choice: number; children: Node[] }

export interface TreeState {
  counts: number[];
  dependent: boolean;
  /** How many stages are drawn. */
  shown: number;
  leaves: number;
  product: number;
  done: boolean;
  forced: boolean;
}

export function treeCounts(p: Params): { counts: number[]; dependent: boolean } {
  const k = Number(p.k ?? 3) === 2 ? 2 : 3;
  const dependent = !!p.dep;
  const n1 = Math.round(Number(p.n1 ?? 3));
  const raw = [n1, Math.round(Number(p.n2 ?? 2)), Math.round(Number(p.n3 ?? 2))].slice(0, k);
  return { counts: dependent ? raw.map(() => n1) : raw, dependent };
}

function build(counts: number[], dependent: boolean, depth = 0, last = 0): Node[] {
  if (depth >= counts.length) return [];
  const out: Node[] = [];
  for (let j = dependent ? last : 0; j < counts[depth]; j++) out.push({ depth: depth + 1, choice: j, children: build(counts, dependent, depth + 1, j) });
  return out;
}

export function treeRun(p: Params, broken: Set<string>): Frame<TreeState>[] {
  const { counts, dependent } = treeCounts(p);
  const k = counts.length;
  const leaves = treeLeaves(counts, dependent);
  const product = counts.reduce((a, b) => a * b, 1);
  const forced = broken.has('product');
  const st = (shown: number, done = false): TreeState => ({ counts, dependent, shown, leaves, product, done, forced });
  const list = counts.join(', ');
  const frames: Frame<TreeState>[] = [{
    id: 'root',
    caption: dependent
      ? fmt(bi('Корень дерева — начало выбора. Этапов {k}, вариантов на каждом этапе {n}, но теперь вариант следующего этапа не может быть меньше прошлого.', 'The root of the tree is the start of the choice. There are {k} stages with {n} options each, but now the option of the next stage cannot be smaller than the last one.'), { k: String(k), n: String(counts[0]) })
      : fmt(bi('Корень дерева — начало выбора. Этапов {k}, а вариантов на этапах по порядку: {l}.', 'The root of the tree is the start of the choice. There are {k} stages, with {l} options.'), { k: String(k), l: list }),
    focus: 'tree',
    state: st(0),
  }];
  let tips = 1;
  for (let s = 1; s <= k; s++) {
    const level = countAt(build(counts, dependent), s);
    frames.push({
      id: `stage-${s}`,
      caption: dependent && s > 1
        ? fmt(bi('Этап {s}: ветвь с вариантом 1 разветвляется на {n}, ветвь с вариантом 2 разветвляется на одну меньше, и так далее. Ветви неравные, и концов теперь {c}.', 'Stage {s}: {n} branches leave the branch with option 1, one fewer leave the branch with option 2, and so on. The branches are unequal, and there are now {c} ends.'), { s: String(s), n: String(counts[0]), c: String(level) })
        : fmt(bi('Этап {s}: каждый из концов, которых было {t}, разветвляется на {n}, и концов становится {t}·{n} = {c}.', 'Stage {s}: {n} branches leave each of the {t} ends, and there are now {t}·{n} = {c} ends.'), { s: String(s), t: String(tips), n: String(counts[s - 1]), c: String(level) }),
      focus: 'tree',
      state: st(s),
    });
    tips = level;
  }
  frames.push({
    id: 'count',
    caption: dependent
      ? forced
        ? fmt(bi('Счётчик перемножил числа вариантов и написал {p}, но листьев на рисунке {l}. Правило произведения требует, чтобы число продолжений не зависело от прошлых выборов, а здесь оно зависит.', 'The counter multiplied the numbers of options and wrote {p}, but the drawing has {l} leaves. The product rule needs the number of continuations not to depend on earlier choices, and here it does.'), { p: String(product), l: String(leaves) })
        : fmt(bi('Листьев {l}, а произведение {f} дало бы {p}. Ветви неравные, поэтому правило произведения здесь не работает: листья приходится складывать по ветвям.', 'There are {l} leaves, while the product {f} would give {p}. The branches are unequal, so the product rule does not work here: the leaves have to be added branch by branch.'), { l: String(leaves), f: counts.join('·'), p: String(product) })
      : fmt(bi('Листьев {l} = {f}. У всех ветвей одного этапа одинаковое число продолжений, поэтому числа вариантов перемножаются.', 'There are {l} = {f} leaves. All branches of one stage have the same number of continuations, so the numbers of options multiply.'), { l: String(leaves), f: counts.join('·') }),
    focus: 'leaves',
    state: st(k, true),
  });
  return frames;
}

function countAt(nodes: Node[], depth: number): number {
  return nodes.reduce((s, n) => s + (n.depth === depth ? 1 : countAt(n.children, depth)), 0);
}

export const treeScene: Scene<TreeState> = {
  id: 'csmath.m08.tree',
  title: bi('Дерево выборов', 'The choice tree'),
  summary: bi(
    'Выбор по этапам растёт деревом слева направо: корень — начало, каждая ветвь — один вариант этапа, каждый лист справа — один полный выбор. Счётчик под деревом считает листья.',
    'A choice in stages grows as a tree from left to right: the root is the start, every branch is one option of a stage, and every leaf on the right is one complete choice. The counter under the tree counts the leaves.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('лист: один полный выбор', 'a leaf: one complete choice') },
    { cls: 'sw-warn', text: bi('ветви последнего добавленного этапа', 'the branches of the stage added last') },
    { cls: 'sw-err', text: bi('счёт по правилу произведения расходится с рисунком (при поломке)', 'the product count disagrees with the drawing (with the break)') },
  ],
  knobs: [
    { id: 'k', label: bi('Этапов', 'Stages'), kind: 'choice', default: '3', options: [{ id: '2', label: bi('два', 'two') }, { id: '3', label: bi('три', 'three') }] },
    { id: 'n1', label: bi('Вариантов на этапе 1', 'Options at stage 1'), kind: 'range', default: 3, min: 1, max: 4, step: 1 },
    { id: 'n2', label: bi('Вариантов на этапе 2', 'Options at stage 2'), kind: 'range', default: 2, min: 1, max: 4, step: 1, when: (p) => !p.dep },
    { id: 'n3', label: bi('Вариантов на этапе 3', 'Options at stage 3'), kind: 'range', default: 2, min: 1, max: 4, step: 1, when: (p) => !p.dep && String(p.k ?? '3') === '3' },
    { id: 'dep', label: bi('Выбор зависит от прошлого: вариант следующего этапа не меньше прошлого', 'The choice depends on the past: the option of the next stage is not smaller than the last one'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'product', label: bi('Счётчик всегда перемножает числа вариантов', 'The counter always multiplies the numbers of options') }],
  breakTitle: bi('Сломайте счёт', 'Break the count'),
  asks: [
    {
      id: 'dep',
      prompt: bi('Включаем зависимость: на каждом из трёх этапов будет по 3 варианта, но вариант следующего этапа не может быть меньше прошлого. Сколько листьев станет у дерева?', 'We turn the dependence on: each of the three stages will have 3 options, but the option of the next stage cannot be smaller than the last one. How many leaves will the tree have?'),
      options: [{ id: '10', text: bi('10', '10') }, { id: '27', text: bi('27 = 3·3·3', '27 = 3·3·3') }, { id: '12', text: bi('12', '12') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'dep' && c.value === true && String(p.k ?? '3') === '3' && Number(p.n1 ?? 3) === 3,
      resolve: (f) => String(f[f.length - 1].state.leaves),
      why: bi('Из ветви 1 второго этапа выходят три продолжения, из ветви 2 — два, из ветви 3 — одно. Считая по ветвям: 6 + 3 + 1 = 10. Произведение 3·3·3 = 27 считает и выборы, где вариант уменьшается, а их в дереве больше нет.', 'Three continuations leave branch 1 of the second stage, two leave branch 2 and one leaves branch 3. Counting branch by branch: 6 + 3 + 1 = 10. The product 3·3·3 = 27 also counts the choices where the option goes down, and the tree no longer has them.'),
    },
  ],
  cards: {
    tree: { title: bi('Дерево', 'The tree'), what: bi('Каждый путь от корня к листу — один полный выбор: какой вариант взят на каждом этапе.', 'Every path from the root to a leaf is one complete choice: which option was taken at each stage.'), who: bi('Ручки «Этапов» и «Вариантов на этапе».', 'The Stages and Options at stage knobs.'), whoLabel: bi('Что управляет', 'What controls it') },
    leaves: { title: bi('Листья и счётчик', 'Leaves and the counter'), what: bi('Листьев столько, сколько полных выборов. Если у всех ветвей этапа одинаковое число продолжений, их число — произведение.', 'There are as many leaves as complete choices. If all branches of a stage have the same number of continuations, their number is the product.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'knob-dep',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 420 } : { w: 760, h: 400 }),
  run: treeRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 620, H = nw ? 360 : 360, top = 14;
    const k = s.counts.length;
    const nodes = build(s.counts, s.dependent);
    const leafCount = Math.max(1, countAt(nodes, s.shown || 1) || 1);
    const xs = (d: number) => 24 + (d * (W - 70)) / Math.max(k, 1);
    let next = 0;
    const gap = (H - 2 * top) / Math.max(s.shown === 0 ? 1 : leafCount, 1);
    const tree = el('tree', treeScene, f.focus === 'tree' ? 'dx-focus' : '');
    const leafG = el('leaves', treeScene, f.focus === 'leaves' ? 'dx-focus' : '');
    // Lay out the visible part: a node at the visible depth takes the next slot, an inner node sits in the middle of its children.
    const place = (n: Node): number => {
      if (n.depth >= s.shown || !n.children.length) return top + gap * (next++ + 0.5);
      const ys = n.children.map(place);
      const y = (ys[0] + ys[ys.length - 1]) / 2;
      n.children.forEach((c, i) => {
        tree.append(line([xs(n.depth), y], [xs(c.depth), ys[i]], c.depth === s.shown && !s.done ? 'wire m8-new' : 'wire-thin'));
        if (leafCount <= 16 || c.depth < s.shown) tree.append(text(xs(c.depth) + 7, ys[i] + 4, String(c.choice + 1), 'dx-small dx-mono', 0, 'start'));
      });
      return y;
    };
    const root: Node = { depth: 0, choice: 0, children: s.shown ? nodes : [] };
    const ry = s.shown ? place(root) : top + (H - 2 * top) / 2;
    tree.append(rect(xs(0) - 6, ry - 6, 12, 12, 'box box-proc', 6));
    for (let d = 1; d <= k; d++) tree.append(text(xs(d), H + 2, t(fmt(bi('этап {d}', 'stage {d}'), { d: String(d) })), d <= s.shown ? 'dx-small' : 'dx-small dx-muted', 0, 'middle'));
    g.append(tree);
    if (s.done) {
      const r = Math.max(2, Math.min(5, gap / 2 - 0.5));
      for (let i = 0; i < s.leaves; i++) leafG.append(rect(xs(k) - r, top + gap * (i + 0.5) - r, 2 * r, 2 * r, 'box box-ok', r));
    }
    const tx = nw ? 20 : 660, ty = nw ? H + 34 : 120;
    leafG.append(text(tx, ty, t(fmt(bi('листьев: {l}', 'leaves: {l}'), { l: s.done ? String(s.leaves) : '…' })), 'dx-big'));
    if (s.done) {
      const ok = !s.dependent || s.leaves === s.product;
      if (s.forced) leafG.append(text(tx + (nw ? 170 : 0), ty + (nw ? 0 : 30), t(fmt(bi('по формуле: {p}', 'by the formula: {p}'), { p: String(s.product) })), ok ? 'dx-small dx-mono' : 'dx-big dx-mono dx-errt'));
      else leafG.append(text(tx + (nw ? 170 : 0), ty + (nw ? 0 : 30), s.dependent ? `≠ ${s.counts.join('·')}` : `= ${s.counts.join('·')}`, s.dependent ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono'));
    }
    g.append(leafG);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return s.dependent
      ? fmt(bi('Ветви стали неравными: листьев {l}, а произведение дало бы {p}.', 'The branches became unequal: {l} leaves, while the product would give {p}.'), { l: String(s.leaves), p: String(s.product) })
      : fmt(bi('Теперь этапы дают {f}, и листьев {l}.', 'Now the stages give {f}, and there are {l} leaves.'), { f: s.counts.join('·'), l: String(s.leaves) });
  },
  done: bi('Поменяйте числа вариантов и убедитесь, что при равных ветвях листьев всегда столько, сколько даёт произведение. Затем снова включите зависимость при двух этапах и посчитайте листья по ветвям сами.', 'Change the numbers of options and see that with equal branches the leaves always number the product. Then turn the dependence on again with two stages and count the leaves branch by branch yourself.'),
};
