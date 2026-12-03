import { describe, expect, it } from 'vitest';
import { href, parseRoute } from '../src/core/router';

describe('router', () => {
  it('parses every route and round-trips', () => {
    const cases = ['#/', '#/profession/devops', '#/block/linux', '#/block/linux/placement', '#/lesson/linux.process', '#/lesson/linux.process/lab', '#/explainer/demo.pipe', '#/exam/linux.exam', '#/settings', '#/review', '#/plan/deep/1', '#/plan/deep.ns'];
    for (const c of cases) expect(href(parseRoute(c))).toBe(c);
    expect(parseRoute('').name).toBe('home');
    expect(parseRoute('#/nope/x').name).toBe('notfound');
    expect(parseRoute('#/plan/deep/2')).toEqual({ name: 'plan', id: 'deep', n: 2 });
    expect(parseRoute('#/plan/deep/x').name).toBe('notfound');
    expect(parseRoute('#/plan/deep.ns')).toEqual({ name: 'plan', id: 'deep.ns' });
  });
});
