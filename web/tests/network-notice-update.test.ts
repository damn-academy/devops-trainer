// @vitest-environment jsdom
// A chunk that answers 404 means the site was deployed again while the page
// was open: the notice says so and offers a reload that saves the lab
// platform first; a chunk out of reach is still the network notice
// (personas C1 round 2, 18.12.2026).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { noticeForChunk } from '../src/app/network-notice';

const error = new Error('Failed to fetch dynamically imported module: https://damn.academy/assets/metrics-C7Juazkd.js?retry=2');

describe('a chunk that did not load', () => {
  afterEach(() => { document.body.innerHTML = ''; vi.unstubAllGlobals(); });

  it('says the site was updated when the chunk is gone from the server', async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetch);
    await noticeForChunk(error);
    expect(fetch.mock.calls[0][0]).toBe('https://damn.academy/assets/metrics-C7Juazkd.js');
    expect(document.querySelector('.net-notice')?.getAttribute('data-kind')).toBe('update');
  });

  it('keeps the network notice when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await noticeForChunk(error);
    const notice = document.querySelector('.net-notice');
    expect(notice).not.toBeNull();
    expect(notice?.getAttribute('data-kind')).toBeNull();
  });
});
