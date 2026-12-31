// Trees of the tree method (Lang, Origami Design Secrets, ch. 9–11): a stick
// figure whose leaves become flaps. Edge lengths are in tree units; a flap of
// leaf edge length L needs a circle of radius m·L on the square, where m is
// the scale of the base.

import { bi } from '../../../core/i18n';
import type { Bi } from '../../../core/i18n';
import type { PresetId, Tree, TreeEdge, TreeNode, Vec } from './types';

const N = (id: string, at: Vec, label?: Bi): TreeNode => ({ id, at, ...(label ? { label } : {}) });
const E = (a: string, b: string, len: number): TreeEdge => ({ a, b, len });

const L = {
  head: bi('голова', 'head'),
  tail: bi('хвост', 'tail'),
  lw: bi('левое крыло', 'left wing'),
  rw: bi('правое крыло', 'right wing'),
  ll: bi('левая нога', 'left leg'),
  rl: bi('правая нога', 'right leg'),
  la: bi('левая рука', 'left arm'),
  ra: bi('правая рука', 'right arm'),
  lf: bi('левая передняя нога', 'left foreleg'),
  rf: bi('правая передняя нога', 'right foreleg'),
  lh: bi('левая задняя нога', 'left hind leg'),
  rh: bi('правая задняя нога', 'right hind leg'),
  abdomen: bi('брюшко', 'abdomen'),
};

function star(n: number): Tree {
  const nodes: TreeNode[] = [N('c', [0.5, 0.5])];
  const edges: TreeEdge[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (2 * Math.PI * i) / n;
    nodes.push(N(`r${i + 1}`, [0.5 + 0.38 * Math.cos(a), 0.5 + 0.38 * Math.sin(a)], bi(`луч ${i + 1}`, `point ${i + 1}`)));
    edges.push(E('c', `r${i + 1}`, 1));
  }
  return { nodes, edges };
}

function legs(prefix: string, at: Vec, len: number, side: Bi[], dy = 0): { nodes: TreeNode[]; edges: TreeEdge[] } {
  return {
    nodes: [N(`${prefix}l`, [at[0] - 0.3, at[1] + dy], side[0]), N(`${prefix}r`, [at[0] + 0.3, at[1] + dy], side[1])],
    edges: [E(prefix, `${prefix}l`, len), E(prefix, `${prefix}r`, len)],
  };
}

const PRESETS: Record<PresetId, () => Tree> = {
  star4: () => star(4),
  star5: () => star(5),
  star8: () => star(8),
  bird: () => ({
    nodes: [N('n1', [0.5, 0.62]), N('n2', [0.5, 0.42]), N('head', [0.5, 0.9], L.head), N('lw', [0.15, 0.7], L.lw), N('rw', [0.85, 0.7], L.rw), N('ll', [0.35, 0.12], L.ll), N('rl', [0.65, 0.12], L.rl), N('tail', [0.5, 0.1], L.tail)],
    edges: [E('n1', 'n2', 0.5), E('n1', 'head', 1), E('n1', 'lw', 1.2), E('n1', 'rw', 1.2), E('n2', 'll', 1), E('n2', 'rl', 1), E('n2', 'tail', 1)],
  }),
  lizard: () => {
    const f = legs('n1', [0.5, 0.65], 1, [L.lf, L.rf], 0.05);
    const h = legs('n2', [0.5, 0.38], 1, [L.lh, L.rh], -0.05);
    return {
      nodes: [N('n1', [0.5, 0.65]), N('n2', [0.5, 0.38]), N('head', [0.5, 0.88], L.head), N('tail', [0.5, 0.06], L.tail), ...f.nodes, ...h.nodes],
      edges: [E('n1', 'head', 0.6), E('n1', 'n2', 1), E('n2', 'tail', 1.4), ...f.edges, ...h.edges],
    };
  },
  beetle: () => {
    const a = legs('h', [0.5, 0.82], 1, [bi('левый усик', 'left antenna'), bi('правый усик', 'right antenna')], 0.1);
    const t1 = legs('t1', [0.5, 0.64], 1, [bi('левая передняя нога', 'left front leg'), bi('правая передняя нога', 'right front leg')], 0.04);
    const t2 = legs('t2', [0.5, 0.52], 1, [bi('левая средняя нога', 'left middle leg'), bi('правая средняя нога', 'right middle leg')]);
    const t3 = legs('t3', [0.5, 0.4], 1, [bi('левая задняя нога', 'left hind leg'), bi('правая задняя нога', 'right hind leg')], -0.04);
    return {
      nodes: [N('h', [0.5, 0.82]), N('t1', [0.5, 0.64]), N('t2', [0.5, 0.52]), N('t3', [0.5, 0.4]), N('abdomen', [0.5, 0.1], L.abdomen), ...a.nodes, ...t1.nodes, ...t2.nodes, ...t3.nodes],
      edges: [E('h', 't1', 0.3), E('t1', 't2', 0.3), E('t2', 't3', 0.3), E('t3', 'abdomen', 1), ...a.edges, ...t1.edges, ...t2.edges, ...t3.edges],
    };
  },
  human: () => ({
    nodes: [N('neck', [0.5, 0.7]), N('hip', [0.5, 0.4]), N('head', [0.5, 0.92], L.head), N('la', [0.15, 0.6], L.la), N('ra', [0.85, 0.6], L.ra), N('ll', [0.32, 0.06], L.ll), N('rl', [0.68, 0.06], L.rl)],
    edges: [E('neck', 'head', 0.5), E('neck', 'la', 1), E('neck', 'ra', 1), E('neck', 'hip', 1), E('hip', 'll', 1.2), E('hip', 'rl', 1.2)],
  }),
  deer: () => {
    const f = legs('sh', [0.5, 0.6], 1, [L.lf, L.rf], -0.2);
    const h = legs('hp', [0.5, 0.35], 1, [L.lh, L.rh], -0.2);
    return {
      nodes: [N('hd', [0.5, 0.85]), N('sh', [0.5, 0.6]), N('hp', [0.5, 0.35]), N('lant', [0.3, 0.97], bi('левый рог', 'left antler')), N('rant', [0.7, 0.97], bi('правый рог', 'right antler')), N('snout', [0.62, 0.8], bi('морда', 'muzzle')), N('tail', [0.5, 0.18], L.tail), ...f.nodes, ...h.nodes],
      edges: [E('hd', 'lant', 0.8), E('hd', 'rant', 0.8), E('hd', 'snout', 0.4), E('hd', 'sh', 0.6), E('sh', 'hp', 1), E('hp', 'tail', 0.3), ...f.edges, ...h.edges],
    };
  },
  spider: () => {
    const sets = ['a', 'b', 'c', 'd'].map((k, i) => legs(`s${k}`, [0.5, 0.75 - i * 0.12], 1, [bi(`левая нога ${i + 1}`, `left leg ${i + 1}`), bi(`правая нога ${i + 1}`, `right leg ${i + 1}`)]));
    return {
      nodes: [N('sa', [0.5, 0.75]), N('sb', [0.5, 0.63]), N('sc', [0.5, 0.51]), N('sd', [0.5, 0.39]), N('abdomen', [0.5, 0.1], L.abdomen), ...sets.flatMap((s) => s.nodes)],
      edges: [E('sa', 'sb', 0.15), E('sb', 'sc', 0.15), E('sc', 'sd', 0.15), E('sd', 'abdomen', 0.7), ...sets.flatMap((s) => s.edges)],
    };
  },
  scorpion: () => {
    const c = legs('p', [0.5, 0.8], 1, [bi('левая клешня', 'left claw'), bi('правая клешня', 'right claw')], 0.1);
    const l1 = legs('q1', [0.5, 0.64], 0.8, [bi('левая нога 1', 'left leg 1'), bi('правая нога 1', 'right leg 1')]);
    const l2 = legs('q2', [0.5, 0.52], 0.8, [bi('левая нога 2', 'left leg 2'), bi('правая нога 2', 'right leg 2')]);
    const l3 = legs('q3', [0.5, 0.4], 0.8, [bi('левая нога 3', 'left leg 3'), bi('правая нога 3', 'right leg 3')]);
    return {
      nodes: [N('p', [0.5, 0.8]), N('q1', [0.5, 0.64]), N('q2', [0.5, 0.52]), N('q3', [0.5, 0.4]), N('tail', [0.5, 0.05], L.tail), ...c.nodes, ...l1.nodes, ...l2.nodes, ...l3.nodes],
      edges: [E('p', 'q1', 0.3), E('q1', 'q2', 0.2), E('q2', 'q3', 0.2), E('q3', 'tail', 1.6), ...c.edges, ...l1.edges, ...l2.edges, ...l3.edges],
    };
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

export const PRESET_TITLES: Record<PresetId, Bi> = {
  star4: bi('звезда из четырёх лучей', 'four-point star'),
  star5: bi('звезда из пяти лучей', 'five-point star'),
  star8: bi('звезда из восьми лучей', 'eight-point star'),
  bird: bi('птица', 'bird'),
  lizard: bi('ящерица', 'lizard'),
  beetle: bi('жук', 'beetle'),
  human: bi('человечек', 'stick figure'),
  deer: bi('олень', 'deer'),
  spider: bi('паук', 'spider'),
  scorpion: bi('скорпион', 'scorpion'),
};

export function preset(id: PresetId): Tree {
  return PRESETS[id]();
}

export const resolveTree = (t: PresetId | Tree): Tree => (typeof t === 'string' ? preset(t) : t);

export function degree(t: Tree, id: string): number {
  return t.edges.filter((e) => e.a === id || e.b === id).length;
}

export function leaves(t: Tree): string[] {
  return t.nodes.filter((n) => degree(t, n.id) === 1).map((n) => n.id);
}

export function neighbours(t: Tree, id: string): { id: string; len: number }[] {
  return t.edges.flatMap((e) => (e.a === id ? [{ id: e.b, len: e.len }] : e.b === id ? [{ id: e.a, len: e.len }] : []));
}

/** Length of the edge that ends at leaf `id`. */
export function leafEdge(t: Tree, id: string): number {
  return neighbours(t, id)[0]?.len ?? 0;
}

/** Distances along the tree from `from` to every node, with the path (node ids). */
export function pathsFrom(t: Tree, from: string): Map<string, { d: number; path: string[] }> {
  const out = new Map<string, { d: number; path: string[] }>([[from, { d: 0, path: [from] }]]);
  const stack = [from];
  while (stack.length) {
    const u = stack.pop()!;
    const cur = out.get(u)!;
    for (const v of neighbours(t, u)) {
      if (out.has(v.id)) continue;
      out.set(v.id, { d: cur.d + v.len, path: [...cur.path, v.id] });
      stack.push(v.id);
    }
  }
  return out;
}

/** Tree distance between two nodes. */
export function treeDist(t: Tree, a: string, b: string): number {
  return pathsFrom(t, a).get(b)?.d ?? Infinity;
}

/** All leaf pairs with their tree distance and path. */
export function leafPairs(t: Tree): { a: string; b: string; d: number; path: string[] }[] {
  const ls = leaves(t);
  const out: { a: string; b: string; d: number; path: string[] }[] = [];
  for (let i = 0; i < ls.length; i++) {
    const ps = pathsFrom(t, ls[i]);
    for (let j = i + 1; j < ls.length; j++) {
      const p = ps.get(ls[j])!;
      out.push({ a: ls[i], b: ls[j], d: p.d, path: p.path });
    }
  }
  return out;
}

/** A tree is valid when it is connected, acyclic, has positive lengths and at least two leaves. */
export function validate(t: Tree): string | null {
  if (t.nodes.length < 2) return 'too-small';
  const ids = new Set(t.nodes.map((n) => n.id));
  if (ids.size !== t.nodes.length) return 'duplicate-node';
  for (const e of t.edges) {
    if (!ids.has(e.a) || !ids.has(e.b)) return 'dangling-edge';
    if (!(e.len > 0)) return 'non-positive-length';
  }
  if (t.edges.length !== t.nodes.length - 1) return 'not-a-tree';
  if (pathsFrom(t, t.nodes[0].id).size !== t.nodes.length) return 'not-connected';
  if (leaves(t).length < 2) return 'too-few-leaves';
  return null;
}

/** Add a leaf to node `to`; returns the new tree and the new id. */
export function addLeaf(t: Tree, to: string, at: Vec, len = 1): { tree: Tree; id: string } {
  let k = t.nodes.length;
  while (t.nodes.some((n) => n.id === `x${k}`)) k++;
  const id = `x${k}`;
  return { tree: { nodes: [...t.nodes, { id, at }], edges: [...t.edges, { a: to, b: id, len }] }, id };
}

/** Remove a leaf (and its edge). */
export function removeLeaf(t: Tree, id: string): Tree {
  if (degree(t, id) !== 1) return t;
  return { nodes: t.nodes.filter((n) => n.id !== id), edges: t.edges.filter((e) => e.a !== id && e.b !== id) };
}

/** Change the length of the edge between a and b. */
export function setLength(t: Tree, a: string, b: string, len: number): Tree {
  return { ...t, edges: t.edges.map((e) => ((e.a === a && e.b === b) || (e.a === b && e.b === a) ? { ...e, len } : e)) };
}
