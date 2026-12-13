import { describe, expect, it, vi } from 'vitest';
import { Kube } from '../src/engine/cozystack-kw/client';

describe('E3 informer stream ownership', () => {
  it('cancels a failed watch before relisting', async () => {
    const cancel = vi.fn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const kube = new Kube(async (path) => path.includes('watch=')
      ? new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('{"type":"ERROR","object":{"code":410}}\n')); }, cancel }))
      : Response.json({ metadata: { resourceVersion: '1' }, items: [] }));
    const stop = kube.informer('/api/v1/pods', () => {});
    try { await expect.poll(() => cancel.mock.calls.length).toBe(1); }
    finally { stop(); warn.mockRestore(); }
  });

  it('does not open a watch or dispatch events if stopped during the list request', async () => {
    let finish!: (response: Response) => void;
    const fetcher = vi.fn(() => new Promise<Response>((resolve) => { finish = resolve; }));
    const callback = vi.fn();
    const stop = new Kube(fetcher).informer('/api/v1/pods', callback);
    stop();
    finish(Response.json({ metadata: { resourceVersion: '1' }, items: [{ metadata: { name: 'pod' } }] }));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(callback).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
