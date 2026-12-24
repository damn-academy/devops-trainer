// A small jq for the lab terminal: the path filters the course uses after a pipe,
// such as `kubectl create --raw …/mint -f request.json | jq -r .status.password`.
// Paths only (.a.b, .["a-b"], .[0], .[] and | between them); -r prints strings raw.
import { bi, t } from '../../core/i18n';

type Json = unknown;

function steps(path: string): (string | number | '[]')[] {
  const out: (string | number | '[]')[] = [];
  let i = 0;
  if (path === '.') return out;
  while (i < path.length) {
    if (path[i] === '.' && path[i + 1] !== '[') {
      const m = /^\.([A-Za-z_][A-Za-z0-9_]*)/.exec(path.slice(i));
      if (!m) throw new Error(`jq: error: syntax error in ${path}`);
      out.push(m[1]); i += m[0].length; continue;
    }
    if (path[i] === '.') { i++; continue; }
    const m = /^\[(?:"((?:[^"\\]|\\.)*)"|(-?\d+)|)\]/.exec(path.slice(i));
    if (!m) throw new Error(`jq: error: syntax error in ${path}`);
    out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? Number(m[2]) : '[]');
    i += m[0].length;
  }
  return out;
}

function walk(values: Json[], path: (string | number | '[]')[]): Json[] {
  let cur = values;
  for (const s of path) {
    const next: Json[] = [];
    for (const v of cur) {
      if (s === '[]') {
        if (Array.isArray(v)) next.push(...v);
        else if (v && typeof v === 'object') next.push(...Object.values(v));
        else throw new Error(`jq: error: Cannot iterate over ${v === null ? 'null' : typeof v}`);
      } else if (typeof s === 'number') {
        if (v !== null && !Array.isArray(v)) throw new Error(`jq: error: Cannot index ${typeof v} with number`);
        next.push(v === null ? null : (v as Json[]).at(s) ?? null);
      } else {
        if (v !== null && (typeof v !== 'object' || Array.isArray(v))) throw new Error(`jq: error: Cannot index ${Array.isArray(v) ? 'array' : typeof v} with "${s}"`);
        next.push(v === null ? null : (v as Record<string, Json>)[s] ?? null);
      }
    }
    cur = next;
  }
  return cur;
}

/** jq on piped text; null when argv is not jq. Throws with jq's message on what it does not understand. */
export function jqFilter(argv: string[], input: string): string | null {
  if (argv[0] !== 'jq') return null;
  const raw = argv.some((a) => a === '-r' || a === '--raw-output');
  const filters = argv.slice(1).filter((a) => !a.startsWith('-') || a === '-');
  const expr = (filters[0] ?? '.').trim();
  if (!/^[.\w\[\]"\- |]*$/.test(expr) || !expr.startsWith('.')) throw new Error(`jq: error: ${t(bi(`jq этого терминала понимает только пути вида .status.password, а не ${expr}`, `this terminal's jq understands only paths such as .status.password, not ${expr}`))}`);
  let values: Json[];
  try { values = [JSON.parse(input)]; } catch { throw new Error('jq: error (at <stdin>:0): Cannot parse the input as JSON'); }
  for (const part of expr.split('|')) values = walk(values, steps(part.trim()));
  return values.map((v) => (raw && typeof v === 'string' ? v : JSON.stringify(v, null, 2))).join('\n') + (values.length ? '\n' : '');
}
