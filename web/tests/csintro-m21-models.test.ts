// Module 21 of csintro: minimax on the endgame of the model «Дерево игры»,
// the perceptron of the model «Перцептрон» on the separable and the XOR
// apples, the overfitting numbers of the model «Маленькая сеть», and the
// hidden-point check of the layer csintro.learn, which the reference
// training must pass on any seed.
import { describe, expect, it } from 'vitest';
import { accuracy, fitSteps, perceptronSteps, samples, xorNet } from '../src/blocks/csintro/m21/core';
import { gametreeRun } from '../src/blocks/csintro/m21/models/gametree';
import { NEURONS, overfitRun } from '../src/blocks/csintro/m21/models/overfit';
import { APPLES, XOR_APPLES, perceptronRun } from '../src/blocks/csintro/m21/models/perceptron';
import { learnSets } from '../src/blocks/csintro/m21/learn-layer';

describe('csintro m21 models', () => {
  it('minimax picks the top right corner, and the helping assumption picks a losing move', () => {
    const ok = gametreeRun({}, new Set());
    const last = ok[ok.length - 1];
    expect(last.state.chosen).toBe(2);
    expect(last.stop).toBeUndefined();
    const bad = gametreeRun({}, new Set(['helping']));
    expect(bad[bad.length - 1].state.chosen).toBe(0);
    expect(bad[bad.length - 1].stop).toBeTruthy();
  });

  it('the perceptron separates the apples, the step does not change the boundary, and XOR is never solved', () => {
    for (const rate of ['0.1', '1']) {
      const f = perceptronRun({ rate }, new Set());
      expect(f[f.length - 1].state.correct).toBe(APPLES.length);
      expect(f[f.length - 1].stop).toBeUndefined();
    }
    const a = perceptronRun({ rate: '0.1' }, new Set()), b = perceptronRun({ rate: '1' }, new Set());
    expect(a.length).toBe(b.length);
    const wa = a[a.length - 1].state.w, wb = b[b.length - 1].state.w;
    wa.forEach((x, i) => expect(wb[i]).toBeCloseTo(x * 10, 9));
    const x = perceptronRun({ rate: '0.1' }, new Set(['xor']));
    expect(x[x.length - 1].state.correct).toBeLessThan(XOR_APPLES.length);
    const long = perceptronSteps(XOR_APPLES.map((p) => p.p), XOR_APPLES.map((p) => p.y), 500, 0.1);
    expect(accuracy(long[long.length - 1].after, XOR_APPLES.map((p) => p.p), XOR_APPLES.map((p) => p.y))).toBeLessThan(1);
  });

  it('the XOR network of the lesson', () => {
    expect([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => xorNet(a, b).out)).toEqual([0, 1, 1, 0]);
  });

  it('overfitting: training error falls, error on new pies is U-shaped, more pies help the biggest network', () => {
    const test = samples(400, 99);
    for (const n of [20, 200]) {
      const tr = samples(n, 7);
      const fits = NEURONS.map((k) => fitSteps(k, tr, test));
      const best = fits.reduce((a, b) => (b.test < a.test ? b : a));
      expect(fits[0].test).toBeGreaterThan(best.test + 2);
      expect(fits[fits.length - 1].test).toBeGreaterThan(best.test + 1);
      expect(fits[fits.length - 1].train).toBeLessThan(fits[0].train);
    }
    const small = overfitRun({ examples: '20' }, new Set());
    const big = overfitRun({ examples: '200' }, new Set());
    const last = (f: typeof small) => f[f.length - 1].state.history.at(-1)![2];
    expect(last(big)).toBeLessThan(last(small));
    const broken = overfitRun({ examples: '20' }, new Set(['same']));
    expect(broken[broken.length - 1].state.pick).toBe(63);
    expect(broken[broken.length - 1].stop).toBeTruthy();
    expect(small[small.length - 1].state.pick).not.toBe(63);
  });

  it('the reference training passes the hidden-point check on many seeds', () => {
    for (const [train, hidden] of [[300, 300]]) {
      let worst = 1;
      for (let s = 0; s < 300; s++) {
        for (const set of learnSets({ id: 'hidden', sets: 3, train, hidden }, `seed-${s}`)) {
          const st = perceptronSteps(set.train.points, set.train.labels, 50, 0.1);
          worst = Math.min(worst, accuracy(st[st.length - 1].after, set.hidden.points, set.hidden.labels));
        }
      }
      expect(worst, `train ${train}`).toBeGreaterThanOrEqual(0.95);
    }
  });
});
