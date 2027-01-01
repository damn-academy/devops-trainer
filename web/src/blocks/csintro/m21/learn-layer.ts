// The csintro layer `csintro.learn` of the code runner (engine/code/
// extensions.ts): the learner's perceptron of module 21 is judged on points
// it never saw.
//
//   layer:csintro.learn.accuracy  the learner defines `train(points, labels)`,
//     which returns three weights [w1, w2, b]. For each of `sets` problems
//     (from the seed of the attempt) the check draws a random line, labels
//     `train` points by it for training and `hidden` other points for the
//     check, calls the learner's `train` on the training points only and
//     counts how many hidden points `w1·x + w2·y + b > 0` classifies
//     correctly. Every problem must reach the share `need`. The hidden
//     points never reach the learner's code.

import { bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import { makeRng, testSeed } from '../../../engine/code/rng';
import type { CaseReport, LayerTest, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';
import { accuracy, separable, type Pt } from './core';

export interface LearnTest extends LayerTest {
  kind: 'layer:csintro.learn.accuracy';
  sets: number;
  train: number;
  hidden: number;
  /** The share of hidden points that must be right, e.g. 0.95. */
  need: number;
}

/** The problems of a check: training and hidden points labelled by the same random line. */
export function learnSets(t: Pick<LearnTest, 'id' | 'sets' | 'train' | 'hidden'>, seed: string): { train: { points: Pt[]; labels: (0 | 1)[] }; hidden: { points: Pt[]; labels: (0 | 1)[] } }[] {
  const r = makeRng(testSeed(seed, t.id));
  return Array.from({ length: t.sets }, () => {
    const all = separable(r, t.train + t.hidden);
    return {
      train: { points: all.points.slice(0, t.train), labels: all.labels.slice(0, t.train) },
      hidden: { points: all.points.slice(t.train), labels: all.labels.slice(t.train) },
    };
  });
}

const pct = (v: number) => `${Math.round(v * 1000) / 10}`;

async function accuracyCheck(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as LearnTest;
  const title = bi(`Перцептрон верно раскладывает не меньше ${pct(t.need)} % новых точек`, `The perceptron classifies at least ${pct(t.need)}% of new points correctly`);
  const report = (cases: CaseReport[]): TestReport => {
    const passed = cases.filter((c) => c.pass).length;
    return { id: t.id, kind: t.kind, title, pass: cases.length > 0 && passed === cases.length, total: cases.length, passed, cases, ms: 0 };
  };
  let h: number;
  try {
    h = await api.define({ lang: 'python', src: api.src });
  } catch (e) {
    return report([{ pass: false, say: bi(`Программа завершилась ошибкой: ${String((e as Error).message ?? e)}`, `The program ended with an error: ${String((e as Error).message ?? e)}`) }]);
  }
  const cases: CaseReport[] = [];
  for (const [k, set] of learnSets(t, api.seed).entries()) {
    const r = await api.call(h, 'train', [fromPlain(set.train.points), fromPlain(set.train.labels)]);
    const args = `set ${k + 1}: ${t.train} points`;
    if (!r.ok) {
      if (r.error?.type === 'NameError' && /train/.test(r.error.message ?? '')) return report([{ pass: false, say: bi('В программе нет функции `train`: проверка вызывает эту функцию.', 'The program has no function `train`: the check calls exactly that one.') }]);
      cases.push({ pass: false, args, ...(r.error ? { error: r.error } : {}) });
      break;
    }
    const w = toJS(r.value as Val);
    if (!Array.isArray(w) || w.length !== 3 || !w.every((x) => typeof x === 'number' && Number.isFinite(x))) {
      cases.push({ pass: false, args, got: JSON.stringify(w), say: bi('Функция `train` должна вернуть три числа: `[w1, w2, b]`.', 'The function `train` has to return three numbers: `[w1, w2, b]`.') });
      break;
    }
    const acc = accuracy(w as [number, number, number], set.hidden.points, set.hidden.labels);
    const ok = acc >= t.need;
    cases.push({
      pass: ok, args, got: `${pct(acc)} %`, expect: `≥ ${pct(t.need)} %`,
      say: ok
        ? bi(`На ${t.hidden} скрытых точках верно ${pct(acc)} %.`, `${pct(acc)}% of ${t.hidden} hidden points are right.`)
        : bi(`На ${t.hidden} скрытых точках верно только ${pct(acc)} %, а нужно не меньше ${pct(t.need)} %. Проверьте, что веса меняются только при ошибке и что обучение проходит по точкам несколько раз.`, `Only ${pct(acc)}% of ${t.hidden} hidden points are right, and at least ${pct(t.need)}% are needed. Check that the weights change only on a mistake and that training goes over the points several times.`),
    });
    if (!ok) break;
  }
  return report(cases);
}

registerLayer({
  id: 'csintro.learn',
  langs: ['python'],
  checks: { 'layer:csintro.learn.accuracy': accuracyCheck },
});
