// Retries an async step a few times with growing pauses. Used for the
// dynamic imports of content chunks: on a phone a connection that drops for a
// moment should not end in an error screen.

export interface RetryOptions {
  /** Pauses before the second, third… attempt, in milliseconds; their count is the number of retries. */
  delays?: number[];
  /** How to wait; tests pass a fake. */
  sleep?: (ms: number) => Promise<void>;
  /** Whether an error is worth another attempt; by default every one is. */
  retryIf?: (e: unknown) => boolean;
}

export const RETRY_DELAYS = [600, 2000];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Runs `step`; when it rejects, waits and runs it again, up to `delays.length` more times. The last error is thrown. */
export async function withRetry<T>(step: (attempt: number) => Promise<T>, o: RetryOptions = {}): Promise<T> {
  const delays = o.delays ?? RETRY_DELAYS;
  const sleep = o.sleep ?? wait;
  for (let attempt = 0; ; attempt++) {
    try {
      return await step(attempt);
    } catch (e) {
      if (attempt >= delays.length || (o.retryIf && !o.retryIf(e))) throw e;
      await sleep(Math.max(0, delays[attempt]));
    }
  }
}
