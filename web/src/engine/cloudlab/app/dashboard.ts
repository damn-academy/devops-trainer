// The terminal dashboard: a full-screen view refreshed every second, made to
// be read from the back of a lecture hall. Top: requests per second, p95
// latency and error rate with their last minute as bar charts. Middle: the
// autoscaler (replicas now and wanted, CPU against its target), Pending pods
// and the database. Bottom: one CPU bar per DuckEats pod with its node.

export interface PodRow {
  name: string;
  node: string;
  phase: string;
  ready: boolean;
  cpu: number;
  request: number;
  limit: number;
}

export interface DashSnapshot {
  time: string;
  rps: number;
  p95: number;
  errorRate: number;
  rpsSeries: number[];
  p95Series: number[];
  errSeries: number[];
  orders?: number;
  hpa?: { name: string; current: number; desired: number; min: number; max: number; cpu?: number; target: number; limited?: string };
  replicas: { desired: number; ready: number };
  pending: number;
  pods: PodRow[];
  db?: { name: string; primary: string; node: string; phase: string; reachable: boolean };
  load?: string;
  nodes: { name: string; ready: boolean; cpu: number; capacity: number }[];
}

const ESC = '\x1b[';
const c = {
  reset: `${ESC}0m`, bold: `${ESC}1m`, dim: `${ESC}2m`,
  green: `${ESC}32m`, yellow: `${ESC}33m`, red: `${ESC}31m`, cyan: `${ESC}36m`, blue: `${ESC}34m`, magenta: `${ESC}35m`, gray: `${ESC}90m`,
  inv: `${ESC}7m`,
};
const BLOCKS = ' ▁▂▃▄▅▆▇█';

/** Visible length of a string with ANSI colors. */
export function vlen(s: string): number {
  return [...s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')].length;
}
function pad(s: string, w: number): string {
  const l = vlen(s);
  return l >= w ? s : s + ' '.repeat(w - l);
}
function clip(s: string, w: number): string {
  // Cuts visible characters, keeping escape sequences.
  let out = '';
  let n = 0;
  for (let i = 0; i < s.length; ) {
    const m = /^\x1b\[[0-9;?]*[A-Za-z]/.exec(s.slice(i));
    if (m) { out += m[0]; i += m[0].length; continue; }
    const ch = String.fromCodePoint(s.codePointAt(i)!);
    if (n >= w) break;
    out += ch;
    n++;
    i += ch.length;
  }
  return out + c.reset;
}

/** A bar chart `height` rows tall of the last `width` values, block characters with eighths. */
export function chart(values: number[], width: number, height: number, max?: number): string[] {
  const v = values.slice(-width);
  while (v.length < width) v.unshift(0);
  const top = Math.max(max ?? 0, ...v, 1e-9);
  const rows: string[] = [];
  for (let r = height - 1; r >= 0; r--) {
    let line = '';
    for (const x of v) {
      const eighths = Math.round((x / top) * height * 8) - r * 8;
      line += eighths <= 0 ? (r === 0 && x > 0 ? '▁' : ' ') : BLOCKS[Math.min(8, eighths)];
    }
    rows.push(line);
  }
  return rows;
}

export function bar(frac: number, width: number): string {
  const f = Math.max(0, Math.min(1, frac));
  const cells = f * width;
  const full = Math.floor(cells);
  const part = Math.round((cells - full) * 8);
  const partial = part > 0 && full < width ? '▏▎▍▌▋▊▉█'[part - 1] : '';
  return '█'.repeat(full) + partial + ' '.repeat(Math.max(0, width - full - (partial ? 1 : 0)));
}

const color = (frac: number) => (frac >= 0.9 ? c.red : frac >= 0.6 ? c.yellow : c.green);
const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`);
const fmtPct = (x: number) => `${(x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0)}%`;
const thousands = (n: number) => n.toLocaleString('en-US');

export function renderDashboard(s: DashSnapshot, cols: number, rows: number): string {
  const W = Math.max(40, cols);
  const out: string[] = [];
  const line = (x = '') => out.push(clip(pad(x, W), W));
  const rule = () => line(c.gray + '─'.repeat(W) + c.reset);

  const title = `${c.bold}${c.inv} DuckEats ${c.reset} ${c.bold}namespace duckeats${c.reset}`;
  const right = `${s.load ? `${c.magenta}${s.load}${c.reset}   ` : ''}${c.gray}${s.time}${c.reset}`;
  line(pad(title, W - vlen(right)) + right);
  rule();

  // Three charts side by side when there is room, else stacked.
  const errColor = s.errorRate >= 0.05 ? c.red : s.errorRate > 0 ? c.yellow : c.green;
  const latColor = s.p95 >= 500 ? c.red : s.p95 >= 100 ? c.yellow : c.green;
  const panels = [
    { head: `${c.bold}Requests/s${c.reset}  ${c.bold}${c.cyan}${s.rps.toFixed(1)}${c.reset}`, values: s.rpsSeries, col: c.cyan, max: undefined as number | undefined },
    { head: `${c.bold}p95 latency${c.reset}  ${c.bold}${latColor}${fmtMs(s.p95)}${c.reset}`, values: s.p95Series, col: latColor, max: 100 },
    { head: `${c.bold}Errors${c.reset}  ${c.bold}${errColor}${fmtPct(s.errorRate)}${c.reset}`, values: s.errSeries, col: errColor, max: 0.05 },
  ];
  const chartH = rows >= 34 ? 5 : rows >= 26 ? 4 : 3;
  if (W >= 96) {
    const pw = Math.floor((W - 4) / 3);
    line(panels.map((p) => pad(p.head, pw)).join('  '));
    const charts = panels.map((p) => chart(p.values, pw, chartH, p.max).map((r) => p.col + r + c.reset));
    for (let r = 0; r < chartH; r++) line(charts.map((ch) => pad(ch[r], pw)).join('  '));
  } else {
    for (const p of panels) {
      line(p.head);
      for (const r of chart(p.values, W, Math.max(2, chartH - 1), p.max)) line(p.col + r + c.reset);
    }
  }
  line(`${c.gray}last ${Math.min(s.rpsSeries.length, W >= 96 ? Math.floor((W - 4) / 3) : W)} seconds${c.reset}${s.orders !== undefined ? `   ${c.bold}orders in the database: ${thousands(s.orders)}${c.reset}` : `   ${c.red}orders: database unreachable${c.reset}`}`);
  rule();

  // Autoscaler.
  if (s.hpa) {
    const h = s.hpa;
    const arrow = h.desired > h.current ? `${c.yellow}▲ scaling up${c.reset}` : h.desired < h.current ? `${c.cyan}▼ scaling down${c.reset}` : `${c.green}● steady${c.reset}`;
    const cpu = h.cpu === undefined ? `${c.gray}<unknown>${c.reset}` : `${color(h.cpu / Math.max(1, h.target * 2))}${h.cpu}%${c.reset}`;
    line(`${c.bold}Autoscaler${c.reset} ${h.name}   replicas ${c.bold}${h.current}${c.reset} → wanted ${c.bold}${h.desired}${c.reset}  (min ${h.min}, max ${h.max})   ${arrow}`);
    line(`           CPU ${cpu} of requests, target ${h.target}%${h.limited ? `   ${c.yellow}${h.limited}${c.reset}` : ''}`);
  } else {
    line(`${c.bold}Autoscaler${c.reset} ${c.gray}no HorizontalPodAutoscaler in namespace duckeats${c.reset}`);
    line('');
  }
  const pend = s.pending > 0 ? `${c.bold}${c.red}${s.pending} Pending${c.reset} ${c.red}(no node has room for their CPU requests)${c.reset}` : `${c.green}0 Pending${c.reset}`;
  line(`${c.bold}Pods${c.reset}       ${s.replicas.ready}/${s.replicas.desired} ready   ${pend}`);
  if (s.db) {
    const st = s.db.reachable ? `${c.green}${s.db.phase}${c.reset}` : `${c.red}${s.db.phase || 'unreachable'}${c.reset}`;
    line(`${c.bold}Database${c.reset}   ${s.db.name}   primary ${c.bold}${s.db.primary || '-'}${c.reset} on ${c.bold}${s.db.node || '-'}${c.reset}   ${st}`);
  } else line(`${c.bold}Database${c.reset}   ${c.gray}no CloudNativePG cluster in namespace duckeats${c.reset}`);
  const nodeCells = s.nodes.map((n) => {
    const f = n.capacity ? n.cpu / n.capacity : 0;
    return n.ready ? `${n.name} ${color(f)}${bar(f, 10)}${c.reset} ${String(Math.round(f * 100)).padStart(3)}%` : `${n.name} ${c.red}${'powered off'.padEnd(10)}${c.reset}     `;
  });
  line(`${c.bold}Nodes${c.reset}      ${nodeCells.join('   ')}`);
  rule();

  // Pods with CPU bars, as many as fit.
  const footer = 1;
  const room = Math.max(1, rows - out.length - footer - 1);
  const nameW = Math.min(30, Math.max(10, ...s.pods.map((p) => p.name.length)));
  const barW = Math.max(10, W - nameW - 40);
  line(`${c.gray}${pad('POD', nameW)}  ${pad('NODE', 6)} ${pad('STATUS', 9)} ${pad('CPU (bar = limit)', barW)}   USAGE${c.reset}`);
  // Pending pods first (they are the news), then by node and name.
  const rank = (p: PodRow) => (p.phase === 'Pending' ? 0 : p.ready ? 2 : 1);
  const sorted = [...s.pods].sort((a, b) => rank(a) - rank(b) || a.node.localeCompare(b.node) || a.name.localeCompare(b.name));
  const shown = sorted.length > room ? sorted.slice(0, room - 1) : sorted;
  for (const p of shown) {
    const f = p.limit ? p.cpu / p.limit : 0;
    const status = p.phase === 'Pending' ? `${c.red}Pending${c.reset}` : p.ready ? `${c.green}Ready${c.reset}` : `${c.yellow}${p.phase === 'Running' ? 'NotReady' : p.phase}${c.reset}`;
    const b = p.phase === 'Pending' ? `${c.gray}${'·'.repeat(barW)}${c.reset}` : `${color(f)}${bar(f, barW)}${c.reset}`;
    const req = p.request ? Math.round((p.cpu / p.request) * 100) : 0;
    line(`${pad(p.name, nameW)}  ${pad(p.node || '-', 6)} ${pad(status, 9)} ${b}   ${String(Math.round(p.cpu)).padStart(4)}m ${c.gray}${String(req).padStart(4)}% of req${c.reset}`);
  }
  if (shown.length < sorted.length) line(`${c.gray}… and ${sorted.length - shown.length} more pods${c.reset}`);
  while (out.length < rows - footer) line('');
  line(`${c.gray}q quit   refreshes every second${c.reset}`);
  return out.slice(0, rows).join('\r\n');
}

export const ENTER = '\x1b[?1049h\x1b[?25l\x1b[H\x1b[2J';
export const LEAVE = '\x1b[?25h\x1b[?1049l';
export const HOME = '\x1b[H';
