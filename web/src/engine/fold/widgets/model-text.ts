// Reads a ModelDef from the text the step editor of the final project exports
// (fold.design mode `steps`, module 19). The text is TypeScript source, but it
// is never run: it is parsed with acorn and evaluated as plain data, where the
// only calls allowed are the engine's own builders (bi, the ops, O1–O7, P.*,
// L.*, Math.*). Anything else is refused with a message that names it.

import type { Node as AcornNode } from 'acorn';
import { bi } from '../../../core/i18n';
import * as axioms from '../axioms';
import * as ops from '../ops/index';
import { L, P } from '../refs';
import type { ModelDef } from '../types';

type N = AcornNode & Record<string, unknown>;

const CALLS: Record<string, (...a: never[]) => unknown> = {
  bi: bi as never,
  O1: axioms.O1 as never,
  O2: axioms.O2 as never,
  O3: axioms.O3 as never,
  O4: axioms.O4 as never,
  O5: axioms.O5 as never,
  O6: axioms.O6 as never,
  O7: axioms.O7 as never,
};
for (const [k, v] of Object.entries(ops)) if (typeof v === 'function') CALLS[k] = v as never;
const OBJECTS: Record<string, Record<string, unknown>> = { P, L, Math: Math as unknown as Record<string, unknown> };

export class ModelTextError extends Error {}

function evaluate(n: N): unknown {
  switch (n.type) {
    case 'Literal':
      return n.value;
    case 'TemplateLiteral': {
      const q = n.quasis as N[];
      if ((n.expressions as N[]).length) throw new ModelTextError('template expressions are not allowed');
      return q.map((x) => (x.value as { cooked: string }).cooked).join('');
    }
    case 'ArrayExpression':
      return (n.elements as N[]).map((e) => evaluate(e));
    case 'ObjectExpression': {
      const out: Record<string, unknown> = {};
      for (const p of n.properties as N[]) {
        if (p.type === 'SpreadElement') {
          Object.assign(out, evaluate(p.argument as N));
          continue;
        }
        const key = p.key as N;
        const k = p.computed ? String(evaluate(key)) : key.type === 'Identifier' ? (key.name as string) : String(key.value);
        out[k] = evaluate(p.value as N);
      }
      return out;
    }
    case 'UnaryExpression': {
      const v = evaluate(n.argument as N) as number;
      if (n.operator === '-') return -v;
      if (n.operator === '+') return +v;
      throw new ModelTextError(`operator ${String(n.operator)} is not allowed`);
    }
    case 'BinaryExpression': {
      const a = evaluate(n.left as N) as number;
      const b = evaluate(n.right as N) as number;
      switch (n.operator) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return a / b;
        default:
          throw new ModelTextError(`operator ${String(n.operator)} is not allowed`);
      }
    }
    case 'MemberExpression': {
      const obj = n.object as N;
      const prop = n.property as N;
      if (obj.type === 'Identifier' && prop.type === 'Identifier' && !n.computed) {
        const o = OBJECTS[obj.name as string];
        if (o && Object.prototype.hasOwnProperty.call(o, prop.name as string)) return o[prop.name as string];
      }
      throw new ModelTextError('only P.*, L.* and Math.* may be read');
    }
    case 'Identifier':
      if (n.name === 'undefined') return undefined;
      throw new ModelTextError(`unknown name ${String(n.name)}`);
    case 'CallExpression': {
      const callee = n.callee as N;
      const args = (n.arguments as N[]).map((a) => evaluate(a));
      let fn: unknown;
      if (callee.type === 'Identifier') fn = CALLS[callee.name as string];
      else if (callee.type === 'MemberExpression') fn = evaluate(callee);
      if (typeof fn !== 'function') throw new ModelTextError(`the call ${callee.type === 'Identifier' ? String(callee.name) : '…'} is not allowed`);
      return (fn as (...a: unknown[]) => unknown)(...args);
    }
    default:
      throw new ModelTextError(`${n.type} is not allowed in a model`);
  }
}

/** The ModelDef written in the text: `export const name: ModelDef = { … };`, or the bare object. */
export async function parseModelText(text: string): Promise<ModelDef> {
  const { parse } = await import('acorn');
  const body = text
    .replace(/^\s*export\s+/, '')
    .replace(/^\s*const\s+[A-Za-z_$][\w$]*\s*(:\s*ModelDef)?\s*=\s*/, '')
    .replace(/;\s*$/, '');
  let ast: N;
  try {
    ast = parse(`(${body})`, { ecmaVersion: 'latest' }) as unknown as N;
  } catch (e) {
    throw new ModelTextError(`the model text cannot be read: ${(e as Error).message}`);
  }
  const stmt = (ast.body as N[])[0];
  if (!stmt || stmt.type !== 'ExpressionStatement') throw new ModelTextError('the model text must be one object');
  const m = evaluate(stmt.expression as N) as ModelDef;
  if (!m || typeof m !== 'object' || !Array.isArray(m.steps) || !m.paper) throw new ModelTextError('the model text has no steps or paper');
  return m;
}
