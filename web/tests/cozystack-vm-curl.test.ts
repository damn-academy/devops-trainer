import { afterEach, expect, it } from 'vitest';
import { vmCurl } from '../src/engine/cozystack-kw/vm/curl';
import { allRoutes, removeRoute, setRoute } from '../src/engine/cozystack-kw/net/routes';
import type { CommandCtx } from '../src/engine/cozystack-kw/ext';
import type { ShellIO } from '../src/engine/cloudlab/shell';

const run = async (args: string[]) => {
  let out = ''; let err = '';
  const code = await vmCurl({} as CommandCtx, args, { out: (s: string) => { out += s; }, err: (s: string) => { err += s; } } as ShellIO, {});
  return { code, out, err };
};
afterEach(() => { for (const r of allRoutes()) removeRoute(r.id); });

it('reaches the registered guest route with request path, port and body', async () => {
  setRoute({ id: 'vm-billing', ip: '192.0.2.1', port: 8080, http: async (req) => {
    expect(req).toMatchObject({ method: 'POST', path: '/invoice?id=4', body: 'paid', port: 8080 });
    return { status: 201, body: 'created\n', from: 'vm billing' };
  } });
  expect(await run(['-s', '-d', 'paid', 'http://192.0.2.1:8080/invoice?id=4'])).toEqual({ code: 0, out: 'created\n', err: '' });
});

it('does not report success on a missing listener or failed HTTP request', async () => {
  expect((await run(['http://192.0.2.1:8080/'])).code).toBe(7);
  expect((await run(['http://unknown.invalid/'])).code).toBe(6);
  setRoute({ id: 'vm-billing', ip: '192.0.2.1', port: 8080, http: async () => ({ status: 404, body: 'missing', from: 'vm billing' }) });
  expect((await run(['-fsS', 'http://192.0.2.1:8080/'])).code).toBe(22);
  expect((await run(['http://192.0.2.1:8080/'])).out).toBe('missing');
});
