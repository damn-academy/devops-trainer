// The «мой алгоритм» button of the graph search model (plan, module 12, the
// model «Поиск на графе», and §10.1 «журналы для живых моделей»): a layer of
// the code runner that runs the learner's search on an instrumented graph
// and hands its visit log to the model on the page.
//
// The layer gives the program a module `csintro_graph`. The panel under the
// editor (models/graphsearch.ts) appends two lines to the learner's code:
//
//   import csintro_graph
//   csintro_graph.run(shortest_path, {...graph...}, "A", "P")
//
// The graph is a dictionary from a vertex to its neighbours (a list of
// names, or of [name, minutes] pairs for a weighted graph). `run` wraps it
// in a dictionary that logs every read of a vertex's neighbours — `g[v]` or
// `g.get(v)` — because a search reads the neighbours of exactly the vertices
// it expands. The log keeps the first 5000 reads; the result of the function
// (a path, a distance or a dictionary of distances) goes beside it. Both
// leave the worker in the file `__graph.json`, which `collect` takes out of
// the run's files.

import { registerLayer } from '../../../engine/code/extensions';
import type { RunResult } from '../../../engine/code/types';

export const GRAPH_CAP = 5000;

export const GRAPH_PY = String.raw`
import json as _json

CAP = ${GRAPH_CAP}
_S = {'log': [], 'n': 0}


class _G(dict):
    def __getitem__(self, k):
        r = dict.__getitem__(self, k)
        _S['n'] += 1
        if len(_S['log']) < CAP:
            _S['log'].append(str(k))
        return list(r)

    def get(self, k, d=None):
        if k in self:
            return self[k]
        return d


def _plain(x):
    if isinstance(x, dict):
        return {str(k): _plain(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_plain(v) for v in x]
    if isinstance(x, (int, float, str, bool)) or x is None:
        return x
    return repr(x)


def run(fn, graph, *args):
    _S.update(log=[], n=0)
    g = _G({k: [tuple(n) if isinstance(n, list) else n for n in v] for k, v in graph.items()})
    out = {'ok': True}
    try:
        out['result'] = _plain(fn(g, *args))
    except Exception as e:
        out['ok'] = False
        out['error'] = type(e).__name__ + ': ' + str(e)
    out['log'] = _S['log']
    out['reads'] = _S['n']
    with open('__graph.json', 'w') as f:
        f.write(_json.dumps(out))
`;

export interface GraphLog {
  ok: boolean;
  result?: unknown;
  error?: string;
  /** Vertices whose neighbours were read, in order (the first 5000 reads). */
  log: string[];
  reads: number;
}

/** Takes the graph log out of a run result, or null when the run wrote none. */
export function takeGraphLog(r: RunResult): GraphLog | null {
  const files = r.files ?? {};
  const text = files['__graph.json'];
  delete files['__graph.json'];
  return text ? (JSON.parse(text) as GraphLog) : null;
}

registerLayer({
  id: 'csintro.graph',
  langs: ['python'],
  python: { csintro_graph: GRAPH_PY },
  collect: (_a, r) => takeGraphLog(r),
});
