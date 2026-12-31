// The jq of the lab terminal (engine/cozystack-kw/jq.ts) after the persona round of 29.12.2026: Rafael (p35 №9)
// needed `.data["super-admin.conf"]`, and learners type `select(...)`, `keys`, `length`, `-r`, `@base64d`. The old jq
// understood only paths and refused the rest with «understands only paths». Expected outputs are those of jq 1.7.1.

import { describe, expect, it } from 'vitest';
import { jqRun, jqFilter } from '../src/engine/cozystack-kw/jq';

const secret = JSON.stringify({ apiVersion: 'v1', kind: 'Secret', metadata: { name: 'front-admin-kubeconfig', namespace: 'tenant-vellum-nordline', managedFields: [{ manager: 'kamaji' }] }, data: { 'super-admin.conf': btoa('apiVersion: v1\nkind: Config\n'), 'admin.conf': btoa('x') } }, null, 4) + '\n';
const pods = JSON.stringify({ apiVersion: 'v1', kind: 'List', items: [
  { metadata: { name: 'web-1', labels: { app: 'web' } }, spec: { nodeName: 'srv1' }, status: { phase: 'Running' } },
  { metadata: { name: 'web-2', labels: { app: 'web' } }, spec: { nodeName: 'srv2' }, status: { phase: 'Pending' } },
  { metadata: { name: 'db-0', labels: { app: 'db' } }, spec: { nodeName: 'srv2' }, status: { phase: 'Running' } },
] }, null, 4) + '\n';
const jq = (filter: string, input: string, ...flags: string[]) => jqRun(['jq', ...flags, filter], input);

describe('the terminal jq runs the filters a platform operator types', () => {
  it('reads a key with a dot by its quoted name and decodes it with @base64d', () => {
    expect(jq('.data["super-admin.conf"] | @base64d', secret, '-r')).toEqual({ out: 'apiVersion: v1\nkind: Config\n\n', err: '', code: 0 });
    expect(jq('.data."super-admin.conf"', secret, '-r').out).toBe(`${btoa('apiVersion: v1\nkind: Config\n')}\n`);
  });

  it('iterates, selects and prints raw names', () => {
    expect(jq('.items[].metadata.name', pods, '-r').out).toBe('web-1\nweb-2\ndb-0\n');
    expect(jq('.items[] | select(.status.phase != "Running") | .metadata.name', pods, '-r').out).toBe('web-2\n');
    expect(jq('.items[] | select(.spec.nodeName == "srv2" and .metadata.labels.app == "web") | .metadata.name', pods, '-r').out).toBe('web-2\n');
    expect(jq('[.items[] | select(.metadata.name | startswith("web"))] | length', pods).out).toBe('2\n');
    expect(jq('.items[] | select(.metadata.name | test("^db-")) | .spec.nodeName', pods, '-r').out).toBe('srv2\n');
  });

  it('answers keys, length, map, to_entries and group_by like jq', () => {
    expect(jq('.data | keys', secret, '-c').out).toBe('["admin.conf","super-admin.conf"]\n');
    expect(jq('.data | keys[]', secret, '-r').out).toBe('admin.conf\nsuper-admin.conf\n');
    expect(jq('.items | length', pods).out).toBe('3\n');
    expect(jq('.items | map(.metadata.name)', pods, '-c').out).toBe('["web-1","web-2","db-0"]\n');
    expect(jq('.metadata.labels | to_entries[] | "\\(.key)=\\(.value)"', JSON.stringify({ metadata: { labels: { a: '1', b: '2' } } }), '-r').out).toBe('a=1\nb=2\n');
    expect(jq('.items | group_by(.spec.nodeName) | map({node: .[0].spec.nodeName, count: length})', pods, '-c').out).toBe('[{"node":"srv1","count":1},{"node":"srv2","count":2}]\n');
    expect(jq('[.items[].status.phase] | unique', pods, '-c').out).toBe('["Pending","Running"]\n');
  });

  it('deletes and updates through paths, and prints jq’s pretty JSON', () => {
    const r = jq('del(.metadata.managedFields) | .metadata', secret);
    expect(r.out).toBe('{\n  "name": "front-admin-kubeconfig",\n  "namespace": "tenant-vellum-nordline"\n}\n');
    expect(jq('.metadata.name = "x" | .metadata.name', secret, '-r').out).toBe('x\n');
    expect(jq('.items[0].status.phase |= ascii_downcase | .items[0].status.phase', pods, '-r').out).toBe('running\n');
    expect(jq('{a: 1, b: [1, 2]}', 'null').out).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}\n');
  });

  it('supports the usual flags: -c, -n, -s, -e, --arg, -j and a file argument', () => {
    expect(jq('.', '{"a":[1,2]}', '-c').out).toBe('{"a":[1,2]}\n');
    expect(jqRun(['jq', '-n', '1 + 2'], undefined).out).toBe('3\n');
    expect(jq('length', '1 2 3', '-s').out).toBe('3\n');
    expect(jq('.missing', '{}', '-e').code).toBe(1);
    expect(jqRun(['jq', '--arg', 'n', 'db-0', '-r', '.items[] | select(.metadata.name == $n) | .spec.nodeName'], pods).out).toBe('srv2\n');
    expect(jq('.items[].metadata.name', pods, '-j').out).toBe('web-1web-2db-0');
    expect(jqRun(['jq', '-r', '.kind', 's.json'], undefined, (f) => (f === 's.json' ? secret : undefined)).out).toBe('Secret\n');
    expect(jqRun(['jq', '.', 'none.json'], undefined, () => undefined)).toMatchObject({ code: 2, err: 'jq: error: Could not open none.json: No such file or directory\n' });
  });

  it('reports errors as jq does, with its exit codes', () => {
    // A runtime error: exit 5, with the input line.
    expect(jq('.metadata.name.first', secret)).toMatchObject({ out: '', code: 5 });
    expect(jq('.metadata.name.first', secret).err).toMatch(/^jq: error \(at <stdin>:\d+\): Cannot index string with "first"\n$/);
    expect(jq('.data[]', '{"data":"abc"}').err).toMatch(/Cannot iterate over string \("abc"\)/);
    // A compile error: exit 3.
    expect(jq('.items | foo', pods)).toEqual({ out: '', err: 'jq: error: foo/0 is not defined at <top-level>, line 1:\n.items | foo\njq: 1 compile error\n', code: 3 });
    expect(jq('.items[', pods).code).toBe(3);
    // A table piped into jq: exit 2.
    expect(jq('.', 'NAME    READY   STATUS\nweb-1   1/1     Running\n')).toEqual({ out: '', err: 'jq: parse error: Invalid numeric literal at line 1, column 5\n', code: 2 });
    // Outputs before a runtime error are printed.
    expect(jq('.[] | .a', '[{"a":1},"x"]')).toMatchObject({ out: '1\n', code: 5 });
    // try and ? swallow the error.
    expect(jq('.[] | .a?', '[{"a":1},"x"]').out).toBe('1\n');
    expect(jq('try error("boom") catch .', 'null', '-r').out).toBe('boom\n');
  });

  it('says honestly what this terminal’s jq does not support, in jq’s style', () => {
    const r = jq('[inputs]', '1');
    expect(r.code).toBe(3);
    expect(r.err).toBe("jq: error: inputs/0 is a jq builtin that this terminal's jq does not support at <top-level>, line 1:\n[inputs]\njq: 1 compile error\n");
    expect(jq('def f: .; f', '1').err).toMatch(/^jq: error: function definitions \(def\) are not supported by this terminal's jq at <top-level>, line 1:/);
    // The old message is gone.
    expect(jq('map(.x)', '[{"x":1}]', '-c').out).toBe('[1]\n');
  });

  it('keeps jqFilter for the pipe: output, or a throw with jq’s message when jq printed nothing', () => {
    expect(jqFilter(['jq', '-r', '.kind'], secret)).toBe('Secret\n');
    expect(jqFilter(['grep', 'x'], secret)).toBeNull();
    expect(() => jqFilter(['jq', 'nosuch'], secret)).toThrow(/nosuch\/0 is not defined/);
  });

  it('runs in the lab shell after a pipe and on a file', async () => {
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    const kubectl = async () => ({ code: 0, stdout: secret, stderr: '' });
    const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });
    const files: Record<string, string> = { 's.json': secret };
    const shell = new CozyShell({ kubectl } as never, admin as never, splitArgs, { files: () => files });
    const piped = await shell.exec(`kubectl get secret -n tenant-vellum-nordline front-admin-kubeconfig -o json | jq -r '.data["super-admin.conf"]' | base64 -d`);
    expect(piped.exit).toBe(0);
    expect(piped.out).toBe('apiVersion: v1\nkind: Config\n');
    const file = await shell.exec(`jq -r '.data | keys[]' s.json`);
    expect(file.exit).toBe(0);
    expect(file.out).toBe('admin.conf\nsuper-admin.conf\n');
    const bad = await shell.exec(`kubectl get secret x -o json | jq '.data | nosuch'`);
    expect(bad.exit).toBe(3);
    expect(bad.out).toMatch(/nosuch\/0 is not defined at <top-level>/);
  });
});
