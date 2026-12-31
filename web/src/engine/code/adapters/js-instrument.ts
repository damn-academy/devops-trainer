// Rewriting of learner JavaScript before it runs, on the syntax tree that
// acorn (MIT) builds. Edits are text insertions at node positions, never
// new lines, so line numbers stay those of the learner's file.
//
//   ticks  — `__dt.t()` at the start of every loop body and function body:
//            counts loop iterations and calls, and polls the limits every
//            1024 ticks, which is how an endless loop stops inside a worker
//            that cannot be interrupted otherwise;
//   trace  — a step hook before every statement with a getter of the names
//            visible there, enter/exit hooks around function bodies and a
//            hook on returned values (the step tracer);
//   rules  — conditions on the tree (structure checks);
//   mutants — operator mutations of a reference.

import { parse as acornParse, type Node as AcornNode } from 'acorn';
import type { ErrInfo, StructCheck } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = AcornNode & Record<string, any>;

export interface Parsed {
  ast: N;
  /** Source with `export` keywords removed (the code runs as a script). */
  src: string;
}

export class JsSyntaxError extends Error {
  constructor(public info: ErrInfo) {
    super(info.message);
  }
}

/** Parses as a module (strict, modern syntax). `import` is refused; `export` keywords are dropped. */
export function parseJs(src: string): Parsed {
  let ast: N;
  try {
    ast = acornParse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowAwaitOutsideFunction: true }) as N;
  } catch (e) {
    const err = e as SyntaxError & { loc?: { line: number; column: number } };
    throw new JsSyntaxError({ type: 'SyntaxError', message: err.message.replace(/ \(\d+:\d+\)$/, ''), line: err.loc?.line, col: err.loc ? err.loc.column + 1 : undefined });
  }
  // import() reaches the network from a worker: refused like static imports.
  walk(ast, (n) => {
    if (n.type === 'ImportExpression') throw new JsSyntaxError({ type: 'ImportError', message: 'import() is not available here: the program runs on its own, without modules', line: n.loc!.start.line });
  });
  const edits: Edit[] = [];
  for (const st of ast.body as N[]) {
    if (st.type === 'ImportDeclaration') throw new JsSyntaxError({ type: 'ImportError', message: 'import is not available here: the program runs on its own, without modules', line: st.loc!.start.line });
    if (st.type === 'ExportNamedDeclaration' && st.declaration) edits.push({ at: st.start, del: st.declaration.start - st.start, text: '' });
    else if (st.type === 'ExportNamedDeclaration') edits.push({ at: st.start, del: st.end - st.start, text: '' });
    else if (st.type === 'ExportDefaultDeclaration') {
      const d = st.declaration as N;
      if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) edits.push({ at: st.start, del: d.start - st.start, text: '' });
      else edits.push({ at: st.start, del: d.start - st.start, text: 'const __default = ' });
    }
  }
  if (!edits.length) return { ast, src };
  const out = applyEdits(src, edits);
  return { ast: acornParse(out, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowAwaitOutsideFunction: true }) as N, src: out };
}

interface Edit {
  at: number;
  text: string;
  /** Characters removed at `at` before inserting. */
  del?: number;
  /** Order of insertions at the same position: lower first. */
  order?: number;
}

function applyEdits(src: string, edits: Edit[]): string {
  const sorted = edits.map((e, i) => ({ ...e, i })).sort((a, b) => b.at - a.at || (b.order ?? 0) - (a.order ?? 0) || b.i - a.i);
  let out = src;
  for (const e of sorted) out = out.slice(0, e.at) + e.text + out.slice(e.at + (e.del ?? 0));
  return out;
}

/** Every child node of a node. */
function children(n: N): N[] {
  const out: N[] = [];
  for (const k of Object.keys(n)) {
    if (k === 'loc' || k === 'start' || k === 'end' || k === 'type') continue;
    const v = n[k];
    if (v && typeof v === 'object') {
      if (Array.isArray(v)) {
        for (const x of v) if (x && typeof x.type === 'string') out.push(x);
      } else if (typeof v.type === 'string') out.push(v);
    }
  }
  return out;
}

export function walk(n: N, fn: (n: N, parent: N | null) => void, parent: N | null = null): void {
  fn(n, parent);
  for (const c of children(n)) walk(c, fn, n);
}

const LOOP = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement']);
const FUNC = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

/** Names declared at the top level (the namespace a define() returns). */
export function topNames(ast: N): string[] {
  const out = new Set<string>();
  for (const st of ast.body as N[]) {
    if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) out.add(st.id.name);
    if (st.type === 'VariableDeclaration') for (const d of st.declarations as N[]) for (const name of patternNames(d.id)) out.add(name);
  }
  return [...out];
}

function patternNames(p: N | null): string[] {
  if (!p) return [];
  switch (p.type) {
    case 'Identifier':
      return [p.name];
    case 'ObjectPattern':
      return (p.properties as N[]).flatMap((x) => patternNames(x.type === 'RestElement' ? x.argument : x.value));
    case 'ArrayPattern':
      return (p.elements as (N | null)[]).flatMap((x) => patternNames(x));
    case 'RestElement':
      return patternNames(p.argument);
    case 'AssignmentPattern':
      return patternNames(p.left);
    default:
      return [];
  }
}

/** Whether the program awaits at its top level (it then runs as an async function). */
export function hasTopLevelAwait(ast: N): boolean {
  let hit = false;
  const visit = (n: N) => {
    if (hit || FUNC.has(n.type)) return;
    if (n.type === 'AwaitExpression' || (n.type === 'ForOfStatement' && n.await)) hit = true;
    for (const c of children(n)) visit(c);
  };
  visit(ast);
  return hit;
}

// ── ticks ──────────────────────────────────────────────────────────────────

/**
 * Inserts `__dt.t()` at the start of loop and function bodies. Edit order
 * follows nesting depth: an opener of a deeper node sits closer to the code
 * it opens, a closer of a deeper node closer to the code it closes.
 */
export function instrumentTicks(p: Parsed): string {
  const edits: Edit[] = [];
  const T = '__dt.t();';
  const visit = (n: N, depth: number) => {
    if (LOOP.has(n.type)) bodyStart(n.body, T, edits, depth);
    else if (FUNC.has(n.type)) {
      if (n.body.type === 'BlockStatement') edits.push({ at: n.body.start + 1, text: T, order: depth });
      else {
        edits.push({ at: n.body.start, text: '(__dt.t(),', order: depth });
        edits.push({ at: n.body.end, text: ')', order: -depth });
      }
    }
    for (const c of children(n)) visit(c, depth + 1);
  };
  visit(p.ast, 1);
  return applyEdits(p.src, edits);
}

function bodyStart(body: N, text: string, edits: Edit[], depth: number): void {
  if (body.type === 'BlockStatement') edits.push({ at: body.start + 1, text, order: depth });
  else {
    edits.push({ at: body.start, text: '{' + text, order: depth });
    edits.push({ at: body.end, text: '}', order: -depth });
  }
}

// ── trace ──────────────────────────────────────────────────────────────────

interface Scope {
  names: Set<string>;
  fn: boolean;
}

function declaredIn(block: N[], fnScope: boolean): Set<string> {
  const out = new Set<string>();
  for (const st of block) {
    if (st.type === 'VariableDeclaration' && (st.kind !== 'var' || fnScope)) for (const d of st.declarations as N[]) for (const x of patternNames(d.id)) out.add(x);
    if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) out.add(st.id.name);
  }
  return out;
}

/** `var` declarations anywhere in a function body, outside nested functions. */
function varsOf(body: N): Set<string> {
  const out = new Set<string>();
  const visit = (n: N) => {
    if (n !== body && FUNC.has(n.type)) return;
    if (n.type === 'VariableDeclaration' && n.kind === 'var') for (const d of n.declarations as N[]) for (const x of patternNames(d.id)) out.add(x);
    for (const c of children(n)) visit(c);
  };
  visit(body);
  return out;
}

function getter(scopes: Scope[]): string {
  // Names of the current function only (its scopes up to the nearest function scope), as Python shows locals.
  const names: string[] = [];
  for (let i = scopes.length - 1; i >= 0; i--) {
    for (const x of scopes[i].names) if (!names.includes(x)) names.push(x);
    if (scopes[i].fn) break;
  }
  return `()=>[${names.map((x) => `[${JSON.stringify(x)},()=>${x}]`).join(',')}]`;
}

function fnName(n: N, parent: N | null): string {
  if (n.id?.name) return n.id.name;
  if (parent?.type === 'VariableDeclarator' && parent.id.type === 'Identifier') return parent.id.name;
  if ((parent?.type === 'Property' || parent?.type === 'MethodDefinition') && parent.key) return parent.key.name ?? String(parent.key.value);
  if (parent?.type === 'AssignmentExpression' && parent.left.type === 'Identifier') return parent.left.name;
  return 'anonymous';
}

/** Inserts the tracer's hooks. The hooks also poll the limits. */
export function instrumentTrace(p: Parsed): string {
  const edits: Edit[] = [];
  const scopes: Scope[] = [{ names: declaredIn(p.ast.body, true), fn: true }];
  // Nesting level of the wrapper being written: openers of deeper wrappers sit closer to the code they
  // open, closers of deeper wrappers closer to the code they close (applyEdits orders by it).
  let lvl = 1;
  edits.push({ at: 0, text: `__dt.G(${getter(scopes)});`, order: -1000 });

  const hook = (st: N) => `__dt.s(${st.loc!.start.line},${getter(scopes)});`;
  const list = (stmts: N[]) => {
    for (const st of stmts) {
      edits.push({ at: st.start, text: hook(st), order: lvl });
      visit(st, null);
    }
  };
  const single = (st: N) => {
    // A statement in a position that takes one statement: wrapped in a block with its hook.
    if (st.type === 'BlockStatement') return visit(st, null);
    const my = ++lvl;
    edits.push({ at: st.start, text: '{' + hook(st), order: my });
    visit(st, null);
    edits.push({ at: st.end, text: '}', order: -my });
    lvl--;
  };
  const fn = (n: N, parent: N | null) => {
    const params = new Set((n.params as N[]).flatMap(patternNames));
    const name = fnName(n, parent);
    const my = ++lvl;
    if (n.body.type === 'BlockStatement') {
      const own = declaredIn(n.body.body, true);
      for (const v of varsOf(n.body)) own.add(v);
      scopes.push({ names: new Set([...params, ...own]), fn: true });
      edits.push({ at: n.body.start + 1, text: `__dt.e(${JSON.stringify(name)},${n.loc!.start.line},${getter(scopes)});try{`, order: my });
      lvl++;
      list(n.body.body);
      lvl--;
      edits.push({ at: n.body.end - 1, text: '}catch(__e){__dt.ex(__e);throw __e}finally{__dt.x()}', order: -my });
      scopes.pop();
    } else {
      scopes.push({ names: params, fn: true });
      edits.push({ at: n.body.start, text: `{__dt.e(${JSON.stringify(name)},${n.loc!.start.line},${getter(scopes)});try{return __dt.r((`, order: my });
      lvl++;
      visit(n.body, n);
      lvl--;
      edits.push({ at: n.body.end, text: `),${n.body.loc!.start.line})}catch(__e){__dt.ex(__e);throw __e}finally{__dt.x()}}`, order: -my });
      scopes.pop();
    }
    lvl--;
  };
  const visit = (n: N, parent: N | null): void => {
    if (FUNC.has(n.type)) return fn(n, parent);
    switch (n.type) {
      case 'BlockStatement':
      case 'StaticBlock':
        scopes.push({ names: declaredIn(n.body, false), fn: false });
        list(n.body);
        scopes.pop();
        return;
      case 'SwitchStatement':
        visit(n.discriminant, n);
        scopes.push({ names: declaredIn((n.cases as N[]).flatMap((c) => c.consequent), false), fn: false });
        for (const c of n.cases as N[]) {
          if (c.test) visit(c.test, c);
          list(c.consequent);
        }
        scopes.pop();
        return;
      case 'IfStatement':
        visit(n.test, n);
        single(n.consequent);
        if (n.alternate) single(n.alternate);
        return;
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement': {
        const head = n.type === 'ForStatement' ? n.init : n.left;
        const names = head?.type === 'VariableDeclaration' && head.kind !== 'var' ? new Set<string>((head.declarations as N[]).flatMap((d) => patternNames(d.id))) : new Set<string>();
        scopes.push({ names, fn: false });
        for (const k of ['init', 'test', 'update', 'left', 'right']) if (n[k]) visit(n[k], n);
        single(n.body);
        scopes.pop();
        return;
      }
      case 'WhileStatement':
      case 'DoWhileStatement':
        visit(n.test, n);
        single(n.body);
        return;
      case 'LabeledStatement':
        single(n.body);
        return;
      case 'TryStatement':
        visit(n.block, n);
        if (n.handler) {
          scopes.push({ names: new Set(patternNames(n.handler.param)), fn: false });
          visit(n.handler.body, n.handler);
          scopes.pop();
        }
        if (n.finalizer) visit(n.finalizer, n);
        return;
      case 'ReturnStatement':
        if (n.argument) {
          const my = ++lvl;
          edits.push({ at: n.argument.start, text: '__dt.r((', order: my });
          visit(n.argument, n);
          edits.push({ at: n.argument.end, text: `),${n.loc!.start.line})`, order: -my });
          lvl--;
        }
        return;
      case 'ClassDeclaration':
      case 'ClassExpression':
        for (const m of n.body.body as N[]) {
          if (m.value && FUNC.has(m.value.type)) fn(m.value, m);
          else if (m.type === 'StaticBlock') visit(m, n);
          else if (m.value) visit(m.value, m);
        }
        return;
      default:
        for (const c of children(n)) visit(c, n);
    }
  };
  list(p.ast.body);
  return applyEdits(p.src, edits);
}

// ── rules ──────────────────────────────────────────────────────────────────

function calleeName(c: N): string | null {
  if (c.type === 'Identifier') return c.name;
  if (c.type === 'MemberExpression' && !c.computed) {
    const obj = c.object.type === 'Identifier' ? c.object.name : c.object.type === 'MemberExpression' ? calleeName(c.object) : null;
    return obj ? `${obj}.${c.property.name}` : `.${c.property.name}`;
  }
  return null;
}

function scopeOf(ast: N, fn?: string): N | null {
  if (!fn) return ast;
  let found: N | null = null;
  walk(ast, (n, parent) => {
    if (!found && FUNC.has(n.type) && fnName(n, parent) === fn) found = n;
  });
  return found;
}

/** One structure rule on an ESTree tree: whether it holds and where. */
export function jsRule(ast: N, rule: StructCheck['rule'], fn?: string): { holds: boolean; line?: number } {
  const scope = scopeOf(ast, fn);
  if (!scope) return { holds: false };
  let line: number | undefined;
  const any = (pred: (n: N, parent: N | null) => boolean, root: N = scope): boolean => {
    let hit = false;
    walk(root, (n, parent) => {
      if (!hit && pred(n, parent)) {
        hit = true;
        line = n.loc!.start.line;
      }
    });
    return hit;
  };
  if (typeof rule === 'string') {
    switch (rule) {
      case 'loop':
        return { holds: any((n) => LOOP.has(n.type)), line };
      case 'nested-loop':
        return { holds: any((n) => LOOP.has(n.type) && children(n).some((c) => any((m) => LOOP.has(m.type), c))), line };
      case 'comprehension':
        return { holds: any((n) => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && ['map', 'filter', 'flatMap'].includes(n.callee.property.name)), line };
      case 'dict':
        return { holds: any((n) => (n.type === 'NewExpression' && n.callee.name === 'Map') || (n.type === 'ObjectExpression' && n.properties.length >= 0)), line };
      case 'recursion': {
        let holds = false;
        walk(ast, (n, parent) => {
          if (holds || !FUNC.has(n.type)) return;
          const name = fnName(n, parent);
          if (fn && name !== fn) return;
          walk(n.body, (m) => {
            if (!holds && m.type === 'CallExpression' && m.callee.type === 'Identifier' && m.callee.name === name) {
              holds = true;
              line = m.loc!.start.line;
            }
          });
        });
        return { holds, line };
      }
      default:
        throw new Error(`unknown rule ${rule}`);
    }
  }
  if ('call' in rule) {
    const want = rule.call;
    return {
      holds: any((n) => {
        if (n.type !== 'CallExpression' && n.type !== 'NewExpression') return false;
        const name = calleeName(n.callee);
        return name === want || (want.startsWith('.') && !!name && name.endsWith(want));
      }),
      line,
    };
  }
  if ('import' in rule) return { holds: any((n) => n.type === 'CallExpression' && n.callee.name === 'require' && n.arguments[0]?.value === rule.import), line };
  if ('defines' in rule) return { holds: any((n, parent) => (FUNC.has(n.type) || n.type === 'ClassDeclaration') && (n.id?.name === rule.defines || fnName(n, parent) === rule.defines), ast), line };
  if ('node' in rule) return { holds: any((n) => n.type === rule.node), line };
  throw new Error('unknown rule');
}

// ── mutants ────────────────────────────────────────────────────────────────

const SWAP: Record<string, string> = { '<': '<=', '<=': '<', '>': '>=', '>=': '>', '===': '!==', '!==': '===', '==': '!=', '!=': '==', '+': '-', '-': '+', '*': '+', '%': '/', '&&': '||', '||': '&&' };

/** Operator mutants of a reference, deterministic for a seed. */
export function jsMutants(src: string, count: number, seed: number): string[] {
  const { ast, src: s } = parseJs(src);
  const points: Edit[] = [];
  walk(ast, (n) => {
    if ((n.type === 'BinaryExpression' || n.type === 'LogicalExpression') && SWAP[n.operator]) {
      const gap = s.slice(n.left.end, n.right.start);
      const at = gap.indexOf(n.operator);
      if (at >= 0) points.push({ at: n.left.end + at, del: n.operator.length, text: SWAP[n.operator] });
    } else if (n.type === 'Literal' && typeof n.value === 'number' && Number.isInteger(n.value)) points.push({ at: n.start, del: n.end - n.start, text: String(n.value + 1) });
    else if (n.type === 'UnaryExpression' && (n.operator === '!' || n.operator === '-')) points.push({ at: n.start, del: 1, text: '' });
    else if (n.type === 'UpdateExpression') points.push({ at: n.start, del: n.end - n.start, text: s.slice(n.start, n.end).replace(n.operator, n.operator === '++' ? '--' : '++') });
  });
  // A seeded shuffle of the points (mulberry32), so the same reference gives the same mutants.
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = points.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const out: string[] = [];
  for (const k of order) {
    if (out.length >= count) break;
    const m = applyEdits(s, [points[k]]);
    try {
      acornParse(m, { ecmaVersion: 'latest', sourceType: 'module' });
    } catch {
      continue;
    }
    if (!out.includes(m) && m !== s) out.push(m);
  }
  return out;
}
