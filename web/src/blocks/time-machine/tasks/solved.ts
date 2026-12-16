// Which stops of which tasks the learner has solved in this browser. A
// sandbox starts from an empty cluster on every visit, so the goals alone
// cannot show that a stop was solved before.

const KEY = 'dt.tm.solved';

type Solved = Record<string, string[]>;

function read(): Solved {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Solved | null) ?? {}; } catch { return {}; }
}

export function solvedStops(task: string): string[] {
  return read()[task] ?? [];
}

export function markSolved(task: string, stop: string): void {
  const all = read();
  const list = all[task] ?? [];
  if (list.includes(stop)) return;
  all[task] = [...list, stop];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* Private mode or full storage. */ }
}
