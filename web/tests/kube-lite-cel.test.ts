import { describe, expect, it } from 'vitest';
import { celEval, compile, CelError, CelSyntaxError, evaluate, Message, plain, POLICY_VARIABLES } from '../src/engine/kube-lite/cel';

const deployment = {
  metadata: { name: 'big', namespace: 'shop', labels: { app: 'big' } },
  spec: { replicas: 7, template: { spec: { containers: [{ name: 'web', image: 'registry.lab/web:1.0' }, { name: 'side', image: 'nginx:1.29' }] } } },
};
const run = (expr: string, scope: Record<string, unknown> = { object: deployment }) => celEval(expr, scope, POLICY_VARIABLES);
const fails = (expr: string, scope?: Record<string, unknown>) => {
  try {
    run(expr, scope);
  } catch (e) {
    if (e instanceof CelError) return e.message;
    throw e;
  }
  throw new Error(`${expr} did not fail`);
};

describe('CEL subset of the admission policies', () => {
  it('evaluates literals, arithmetic and comparison', () => {
    expect(run('1 + 2 * 3')).toBe(7);
    expect(run('7 / 2')).toBe(3);
    expect(run('7.5 / 2.0')).toBe(3.75);
    expect(run('-3 % 2')).toBe(-1);
    expect(run("'a' + \"b\"")).toBe('ab');
    expect(run('[1, 2] + [3]')).toEqual([1, 2, 3]);
    expect(run('{"a": 1}')).toEqual({ a: 1 });
    expect(run('null == null')).toBe(true);
    expect(run('1u')).toBe(1);
    expect(run("'\\u0041\\n'")).toBe('A\n');
    expect(run('3 > 2 ? "yes" : "no"')).toBe('yes');
    expect(run('[1, [2]] == [1, [2]]')).toBe(true);
    expect(run('{"a": [1]} != {"a": [2]}')).toBe(true);
  });

  it('selects fields and reports a missing key like cel-go', () => {
    expect(run('object.spec.replicas <= 5')).toBe(false);
    expect(run('object.metadata.labels["app"]')).toBe('big');
    expect(fails("object.metadata.labels.team != ''")).toBe('no such key: team');
    expect(fails('object.spec.template.spec.containers[5]')).toBe('index out of bounds: 5');
    expect(run('has(object.metadata.labels.team)')).toBe(false);
    expect(run('has(object.metadata.labels) && "app" in object.metadata.labels')).toBe(true);
    expect(run('"web" in ["web", "api"]')).toBe(true);
  });

  it('absorbs errors in && and || the way CEL does', () => {
    expect(run("false && object.metadata.labels.team == 'x'")).toBe(false);
    expect(run("object.metadata.labels.team == 'x' && false")).toBe(false);
    expect(run("object.metadata.labels.team == 'x' || true")).toBe(true);
    expect(fails("object.metadata.labels.team == 'x' && true")).toBe('no such key: team');
  });

  it('runs the macros on lists and maps', () => {
    expect(run("object.spec.template.spec.containers.all(c, c.image.startsWith('registry.lab/'))")).toBe(false);
    expect(run("object.spec.template.spec.containers.exists(c, c.name == 'side')")).toBe(true);
    expect(run("object.spec.template.spec.containers.exists_one(c, c.image.contains(':'))")).toBe(false);
    expect(run('object.spec.template.spec.containers.map(c, c.name)')).toEqual(['web', 'side']);
    expect(run("object.spec.template.spec.containers.filter(c, c.image.endsWith('1.29')).map(c, c.name)")).toEqual(['side']);
    expect(run("object.metadata.labels.exists(k, k == 'app')")).toBe(true);
    expect(run('[1, 2, 3].map(x, x > 1, x * 10)')).toEqual([20, 30]);
    expect(run('[1, 2, 3].all(i, v, v > i)')).toBe(true);
    expect(run("'web-1'.matches('^[a-z]+-[0-9]$')")).toBe(true);
    expect(run('size(object.spec.template.spec.containers) == 2 && size("héllo") == 5')).toBe(true);
    expect(run("['a', 'b'].join('-')")).toBe('a-b');
  });

  it('follows optional chains', () => {
    expect(run("object.metadata.?annotations.?owner.orValue('nobody')")).toBe('nobody');
    expect(run("object.metadata.labels.?app.orValue('none')")).toBe('big');
    expect(run('object.metadata.?labels.hasValue()')).toBe(true);
    expect(run('optional.none().hasValue()')).toBe(false);
    expect(run('optional.of(3).value()')).toBe(3);
  });

  it('builds objects for mutations', () => {
    const v = run('Object{ metadata: Object.metadata{ labels: {"team": "shop"} } }');
    expect(v).toBeInstanceOf(Message);
    expect(plain(v)).toEqual({ metadata: { labels: { team: 'shop' } } });
    expect(plain(run('[JSONPatch{op: "add", path: "/metadata/labels/team", value: "shop"}]'))).toEqual([{ op: 'add', path: '/metadata/labels/team', value: 'shop' }]);
  });

  it('reports type errors as missing overloads', () => {
    expect(fails("'a' + 1")).toBe('no such overload: _+_(string, int)');
    expect(fails('1 / 0')).toBe('division by zero');
  });

  it('reports a syntax error with its column and a caret', () => {
    const expr = "object.spec.containers.all(c, c.image.startsWith('registry.lab/')";
    try {
      compile(expr);
      throw new Error('compiled');
    } catch (e) {
      expect(e).toBeInstanceOf(CelSyntaxError);
      expect((e as CelSyntaxError).report()).toBe(`ERROR: <input>:1:66: Syntax error: missing ')' at '<EOF>'\n | ${expr}\n | ${'.'.repeat(65)}^`);
    }
    expect(() => compile('objekt.spec')).toThrow("undeclared reference to 'objekt'");
    expect(() => compile('1 +')).toThrow(CelSyntaxError);
    // Field names are not checked at compile time: kube-apiserver accepts a typo and fails on evaluation.
    expect(evaluate(compile('has(object.spec.replicaz)'), { object: deployment })).toBe(false);
  });
});
