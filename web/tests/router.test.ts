import { describe, expect, it } from 'vitest';
import { href, localHref, parseRoute } from '../src/core/router';

describe('router', () => {
  it('parses every route and round-trips', () => {
    const cases = [localHref('#/'), localHref('#/profession/devops'), localHref('#/block/linux'), localHref('#/block/linux/placement'), localHref('#/lesson/linux.process'), localHref('#/lesson/linux.process/lab'), localHref('#/explainer/demo.pipe'), localHref('#/exam/linux.exam'), localHref('#/settings'), localHref('#/review'), localHref('#/plan/deep/1'), localHref('#/plan/deep.ns')];
    for (const c of cases) expect(href(parseRoute(c))).toBe(c);
    expect(parseRoute('').name).toBe('home');
    expect(parseRoute(localHref('#/nope/x')).name).toBe('notfound');
    expect(parseRoute(localHref('#/plan/deep/2'))).toEqual({ name: 'plan', id: 'deep', n: 2 });
    expect(parseRoute(localHref('#/plan/deep/x')).name).toBe('notfound');
    expect(parseRoute(localHref('#/plan/deep.ns'))).toEqual({ name: 'plan', id: 'deep.ns' });
  });
});
