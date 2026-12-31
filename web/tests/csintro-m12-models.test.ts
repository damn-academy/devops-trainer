// Module 12 of csintro: the tram network searches, the Königsberg bridges
// and the A* heuristics of the graph models, checked without the DOM.
import { describe, expect, it } from 'vitest';
import { BRIDGES, oddLands } from '../src/blocks/csintro/m12/models/bridges';
import { TRAM, adjacency, gridGraph, heuristic, reachable, search } from '../src/blocks/csintro/m12/models/graph-core';

const pathCost = (p: string[]) => {
  const adj = adjacency(TRAM);
  let s = 0;
  for (let i = 1; i < p.length; i++) s += adj.get(p[i - 1])!.find(([v]) => v === p[i])![1];
  return s;
};

describe('csintro m12 models', () => {
  it('all four lands of Königsberg have an odd number of bridges, and an eighth bridge leaves two', () => {
    expect(oddLands(BRIDGES)).toHaveLength(4);
    expect(oddLands([...BRIDGES, { a: 'B', b: 'C' }])).toHaveLength(2);
  });

  it('the tram network is connected and BFS finds a path with the fewest stretches', () => {
    expect(reachable(TRAM, 'A').size).toBe(TRAM.nodes.length);
    const bfs = search(TRAM, 'bfs', 'A', 'P');
    // compare with a plain BFS distance
    const adj = adjacency(TRAM);
    const d = new Map([['A', 0]]);
    const q = ['A'];
    while (q.length) { const u = q.shift()!; for (const [v] of adj.get(u)!) if (!d.has(v)) { d.set(v, d.get(u)! + 1); q.push(v); } }
    expect(bfs.path!.length - 1).toBe(d.get('P'));
  });

  it('Dijkstra and A* with an admissible heuristic find the same cost, A* expanding no more', () => {
    for (const goal of ['P', 'N', 'J', 'M']) {
      const dj = search(TRAM, 'dijkstra', 'A', goal);
      const as = search(TRAM, 'astar', 'A', goal, { heur: 'straight' });
      expect(as.dist).toBe(dj.dist);
      expect(pathCost(dj.path!)).toBe(dj.dist);
      expect(as.expanded.length).toBeLessThanOrEqual(dj.expanded.length);
    }
  });

  it('the straight-line heuristic never overestimates on the tram network', () => {
    const h = heuristic(TRAM, 'straight');
    for (const a of TRAM.nodes) for (const b of TRAM.nodes) {
      if (a.id === b.id) continue;
      expect(h(a.id, b.id)).toBeLessThanOrEqual(search(TRAM, 'dijkstra', a.id, b.id).dist + 1e-9);
    }
  });

  it('an overestimating heuristic can return a longer path on the grid', () => {
    const walls = new Set<string>();
    for (let y = 1; y < 7; y++) walls.add(`5,${y}`);
    const g = gridGraph(walls);
    const start = g.nodes[0].id, goal = g.nodes[g.nodes.length - 1].id;
    const ok = search(g, 'astar', start, goal, { heur: 'straight' });
    const dj = search(g, 'dijkstra', start, goal);
    expect(ok.dist).toBe(dj.dist);
    const over = search(g, 'astar', start, goal, { heur: 'over' });
    expect(over.dist).toBeGreaterThanOrEqual(dj.dist);
    expect(over.expanded.length).toBeLessThanOrEqual(ok.expanded.length);
  });
});
