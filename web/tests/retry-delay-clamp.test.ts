import { describe, it, expect } from 'vitest';
import { withRetry } from '../src/core/retry';

describe('withRetry', () => {
  it('waits zero milliseconds instead of a negative pause', async () => {
    const waited: number[] = [];
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        if (calls === 1) throw new Error('dropped');
        return 'ok';
      },
      { delays: [-100], sleep: async (ms) => { waited.push(ms); } },
    );
    expect(result).toBe('ok');
    expect(waited).toEqual([0]);
  });
});
