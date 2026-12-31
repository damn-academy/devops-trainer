// The text format of machines. It follows the format of turingmachine.io, so
// a learner can carry a machine between the two (the code of turingmachine.io
// is not used):
//
//   input: '1011'
//   blank: ' '
//   start state: scan
//   table:
//     scan:
//       [0, 1]: R              # several symbols, one rule
//       ' ': {L: carry}        # move and change state
//     carry:
//       1: {write: 0, L}       # write, move, keep the state
//       [0, ' ']: {write: 1, L: done}
//     done:                    # a final state: no rules
//
// Additions of this engine: `mode: dfa` for finite automata, where a rule's
// value is the next state (`1: odd`) and `accept states: [even]` lists the
// accepting states; `accept states` for Turing machines that accept or
// reject; the move N (stay); the explicit rule form {write: x, move: R,
// next: q}; and `tapes: 2`, where a rule's key and its write and move hold
// one value per tape joined by '|': `'1|_': {write: '1|1', move: 'R|R', next: copy}`.

import { bi, type Bi } from '../../core/i18n';
import type { Move, TMRule, TMSpec } from './core';

export interface FormatError {
  line: number;
  msg: Bi;
}

export type ParseResult = { ok: true; spec: TMSpec } | { ok: false; errors: FormatError[] };

function stripComment(s: string): string {
  let q: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
    } else if (c === "'" || c === '"') q = c;
    else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i);
  }
  return s;
}

/** Splits at top-level commas of a flow list or map body. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let q: string | null = null;
  let cur = '';
  for (const c of s) {
    if (q) {
      if (c === q) q = null;
      cur += c;
      continue;
    }
    if (c === "'" || c === '"') q = c;
    if (c === '[' || c === '{') depth++;
    if (c === ']' || c === '}') depth--;
    if (c === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  if (cur.trim() || out.length) out.push(cur);
  return out.map((x) => x.trim()).filter((x) => x.length);
}

function scalar(s: string): string {
  const t = s.trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) return t.slice(1, -1).replace(/''/g, "'");
  return t;
}

/** Splits `key: value` at the first colon outside quotes and brackets. */
function splitKey(s: string): [string, string] | null {
  let q: string | null = null;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
      continue;
    }
    if (c === "'" || c === '"') q = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') depth--;
    else if (c === ':' && depth === 0 && (i + 1 === s.length || /\s/.test(s[i + 1]))) return [s.slice(0, i).trim(), s.slice(i + 1).trim()];
  }
  return null;
}

function keySymbols(k: string): string[] {
  const t = k.trim();
  if (t.startsWith('[') && t.endsWith(']')) return splitTop(t.slice(1, -1)).map(scalar);
  return [scalar(t)];
}

const MOVES: Record<string, Move> = { L: -1, R: 1, N: 0, S: 0 };

export function parseSpec(src: string): ParseResult {
  const errors: FormatError[] = [];
  const err = (line: number, ru: string, en: string) => errors.push({ line, msg: bi(ru, en) });
  const meta: Record<string, string> = {};
  const table: Record<string, Record<string, TMRule>> = {};
  const states: string[] = [];
  const pending: { line: number; state: string; key: string; value: string }[] = [];
  let inTable = false;
  let stateIndent = -1;
  let cur: string | null = null;
  const addState = (q: string) => {
    if (!states.includes(q)) states.push(q);
    table[q] ??= {};
  };

  src.split('\n').forEach((raw, li) => {
    const line = li + 1;
    const text = stripComment(raw).replace(/\s+$/, '');
    if (!text.trim()) return;
    const indent = text.length - text.trimStart().length;
    const body = text.trim();
    if (indent === 0) {
      inTable = false;
      cur = null;
      const kv = splitKey(body);
      if (!kv) return err(line, `Не понимаю строку «${body}»: ожидаю «ключ: значение».`, `I do not understand the line “${body}”: I expect “key: value”.`);
      if (kv[0] === 'table') {
        inTable = true;
        stateIndent = -1;
        if (kv[1]) err(line, 'После «table:» таблица пишется с новой строки с отступом.', 'After “table:” the table goes on the following lines, indented.');
        return;
      }
      meta[kv[0]] = kv[1];
      return;
    }
    if (!inTable) return err(line, 'Строка с отступом стоит вне таблицы.', 'An indented line stands outside the table.');
    if (stateIndent < 0) stateIndent = indent;
    if (indent === stateIndent) {
      const kv = splitKey(body);
      if (!kv) return err(line, `Ожидаю имя состояния с двоеточием, например «carry:».`, `I expect a state name with a colon, such as “carry:”.`);
      const q = scalar(kv[0]);
      addState(q);
      cur = q;
      if (kv[1]) {
        const v = kv[1].trim();
        if (!(v.startsWith('{') && v.endsWith('}'))) return err(line, `После «${q}:» ожидаю правила на следующих строках или {символ: правило, …}.`, `After “${q}:” I expect rules on the following lines or {symbol: rule, …}.`);
        for (const part of splitTop(v.slice(1, -1))) {
          const pk = splitKey(part);
          if (!pk) err(line, `Не понимаю правило «${part}».`, `I do not understand the rule “${part}”.`);
          else pending.push({ line, state: q, key: pk[0], value: pk[1] });
        }
      }
      return;
    }
    if (indent < stateIndent) return err(line, 'Отступ меньше, чем у имён состояний.', 'The indent is smaller than that of the state names.');
    if (!cur) return err(line, 'Правило стоит раньше имени состояния.', 'A rule stands before any state name.');
    const kv = splitKey(body);
    if (!kv) return err(line, `Не понимаю правило «${body}»: ожидаю «символ: действие».`, `I do not understand the rule “${body}”: I expect “symbol: action”.`);
    pending.push({ line, state: cur, key: kv[0], value: kv[1] });
  });

  const mode = (meta.mode ?? 'tm').trim() === 'dfa' ? 'dfa' : 'tm';
  const tapes = meta.tapes ? parseInt(meta.tapes, 10) : 1;
  if (!(tapes === 1 || tapes === 2)) err(1, 'Лент может быть одна или две.', 'A machine has one or two tapes.');
  const blank = meta.blank !== undefined ? scalar(meta.blank) : ' ';
  if ([...blank].length !== 1) err(1, 'Пустой символ (blank) должен быть ровно одним знаком.', 'The blank symbol must be exactly one character.');
  const start = meta['start state'] !== undefined ? scalar(meta['start state']) : '';
  const accept = meta['accept states'] ? keySymbols(meta['accept states']) : [];
  const input = meta.input !== undefined ? scalar(meta.input) : '';

  for (const pd of pending) {
    // A DFA's rules name the next state; another state they name is added as well.
    const syms = keySymbols(pd.key);
    const rule = parseRule(pd.value, pd.state, mode, tapes, blank, (ru, en) => err(pd.line, ru, en));
    if (!rule) continue;
    if (!states.includes(rule.next)) addState(rule.next);
    for (const sym of syms) {
      const parts = tapes === 2 ? sym.split('|') : [sym];
      if (parts.length !== tapes || parts.some((p) => [...p].length !== 1)) {
        err(pd.line, `Символ «${sym}» должен быть одним знаком${tapes === 2 ? ' на каждой ленте, через «|»' : ''}.`, `The symbol “${sym}” must be one character${tapes === 2 ? ' per tape, joined by “|”' : ''}.`);
        continue;
      }
      if (table[pd.state][sym]) err(pd.line, `Для состояния «${pd.state}» и символа «${sym}» правило уже есть.`, `The state “${pd.state}” already has a rule for the symbol “${sym}”.`);
      table[pd.state][sym] = rule;
    }
  }
  if (!start) err(1, 'Не задано начальное состояние: добавьте строку «start state: …».', 'No start state: add a line “start state: …”.');
  else if (!states.includes(start)) err(1, `Начального состояния «${start}» нет в таблице.`, `The start state “${start}” is not in the table.`);
  for (const a of accept) if (!states.includes(a)) err(1, `Принимающего состояния «${a}» нет в таблице.`, `The accepting state “${a}” is not in the table.`);
  if (errors.length) return { ok: false, errors: errors.sort((a, b) => a.line - b.line) };
  return { ok: true, spec: { name: meta.name ? scalar(meta.name) : undefined, mode, tapes, blank, start, input, accept, states, table } };
}

function parseRule(v: string, state: string, mode: 'tm' | 'dfa', tapes: number, blank: string, err: (ru: string, en: string) => void): TMRule | null {
  const t = v.trim();
  if (mode === 'dfa') {
    const next = scalar(t);
    if (!next || t.startsWith('{')) {
      err('В автомате правило — это имя следующего состояния: «1: odd».', 'In an automaton a rule is the name of the next state: “1: odd”.');
      return null;
    }
    return { write: [null], move: [1], next };
  }
  if (!t.startsWith('{')) {
    const m = MOVES[scalar(t)];
    if (m === undefined || tapes !== 1) {
      err(`Не понимаю действие «${t}»: ожидаю L, R, N или {write: …, L: …}.`, `I do not understand the action “${t}”: I expect L, R, N or {write: …, L: …}.`);
      return null;
    }
    return { write: [null], move: [m], next: state };
  }
  if (!t.endsWith('}')) {
    err('Не хватает закрывающей фигурной скобки.', 'A closing brace is missing.');
    return null;
  }
  let write: (string | null)[] = new Array(tapes).fill(null);
  let move: Move[] | null = null;
  let next = state;
  for (const part of splitTop(t.slice(1, -1))) {
    const kv = splitKey(part) ?? [part.trim(), ''];
    const k = kv[0];
    const val = scalar(kv[1]);
    if (k === 'write') {
      const parts = tapes === 2 ? val.split('|') : [val];
      if (parts.length !== tapes || parts.some((p) => [...p].length !== 1)) {
        err(`Записать можно ровно один знак${tapes === 2 ? ' на каждую ленту' : ''}: «${val}».`, `Write takes exactly one character${tapes === 2 ? ' per tape' : ''}: “${val}”.`);
        return null;
      }
      write = parts.map((p) => p);
    } else if (k === 'move') {
      const parts = tapes === 2 ? val.split('|') : [val];
      const ms = parts.map((p) => MOVES[p.trim()]);
      if (ms.length !== tapes || ms.some((m) => m === undefined)) {
        err(`Сдвиг пишется буквами L, R или N: «${val}».`, `A move is written L, R or N: “${val}”.`);
        return null;
      }
      move = ms;
    } else if (k === 'next') next = val;
    else if (k in MOVES && tapes === 1) {
      if (move) {
        err('В правиле два сдвига, а нужен один.', 'The rule has two moves, but needs one.');
        return null;
      }
      move = [MOVES[k]];
      if (val) next = val;
    } else {
      err(`Неизвестный ключ «${k}» в правиле.`, `Unknown key “${k}” in the rule.`);
      return null;
    }
  }
  if (!move) {
    err('В правиле нет сдвига: добавьте L, R или N.', 'The rule has no move: add L, R or N.');
    return null;
  }
  void blank;
  return { write, move, next };
}

const q = (s: string) => (/^[A-Za-z0-9_]+$/.test(s) && !/^(L|R|N|S)$/.test(s) ? s : `'${s.replace(/'/g, "''")}'`);
const mv = (m: Move) => (m < 0 ? 'L' : m > 0 ? 'R' : 'N');

/** Writes a machine back in the text format, grouping symbols that share a rule. */
export function formatSpec(spec: TMSpec): string {
  const lines: string[] = [];
  if (spec.name) lines.push(`name: ${q(spec.name)}`);
  if (spec.mode === 'dfa') lines.push('mode: dfa');
  if (spec.tapes === 2) lines.push('tapes: 2');
  lines.push(`input: '${spec.input.replace(/'/g, "''")}'`);
  lines.push(`blank: '${spec.blank.replace(/'/g, "''")}'`);
  lines.push(`start state: ${q(spec.start)}`);
  if (spec.accept.length) lines.push(`accept states: [${spec.accept.map(q).join(', ')}]`);
  lines.push('table:');
  for (const st of spec.states) {
    const rules = spec.table[st] ?? {};
    const keys = Object.keys(rules);
    lines.push(`  ${q(st)}:`);
    const groups = new Map<string, string[]>();
    for (const k of keys) {
      const txt = ruleText(spec, st, rules[k]);
      groups.set(txt, [...(groups.get(txt) ?? []), k]);
    }
    for (const [txt, ks] of groups) lines.push(`    ${ks.length > 1 ? `[${ks.map(q).join(', ')}]` : q(ks[0])}: ${txt}`);
  }
  return lines.join('\n') + '\n';
}

export function ruleText(spec: TMSpec, state: string, r: TMRule): string {
  if (spec.mode === 'dfa') return q(r.next);
  if (spec.tapes === 2) {
    const w = r.write.map((x, k) => x ?? '').every((x) => x === '') ? '' : `write: '${r.write.map((x) => x ?? '').join('|')}', `;
    return `{${w}move: '${r.move.map(mv).join('|')}', next: ${q(r.next)}}`;
  }
  const w = r.write[0];
  if (w === null && r.next === state) return mv(r.move[0]);
  const parts: string[] = [];
  if (w !== null) parts.push(`write: ${q(w)}`);
  parts.push(r.next === state ? mv(r.move[0]) : `${mv(r.move[0])}: ${q(r.next)}`);
  return `{${parts.join(', ')}}`;
}

/** Parses or throws: for machines written in the code of lessons and tests. */
export function spec(src: string): TMSpec {
  const r = parseSpec(src);
  if (!r.ok) throw new Error(`tm: ${r.errors.map((e) => `line ${e.line}: ${e.msg.en}`).join('; ')}`);
  return r.spec;
}
