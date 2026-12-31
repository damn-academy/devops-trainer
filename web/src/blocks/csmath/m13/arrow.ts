// csmath.m13.arrow — «Вектор на плоскости» (lesson 13.1). Two arrows u and v
// from the origin whose tips the learner drags; their coordinates are the
// list of two numbers. The toggle «Сложить u и v» builds the sum by the
// parallelogram rule, the knob «Число k» stretches u into k·u and turns it
// around when k is negative. The break «Умножать на k только первую
// координату» shows a wrong scaling: the arrow does not stretch, it turns.

import { bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { add, scale, vec, type Vec } from './logic';
import '../m00/plane-legend.css';

export interface ArrowState {
  u: Vec;
  v: Vec;
  k: number;
  ku: Vec;
  sum: Vec;
  showSum: boolean;
  broken: boolean;
}

export function arrowRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<ArrowState>[] {
  const u: Vec = [Number(p.ux), Number(p.uy)];
  const v: Vec = [Number(p.vx), Number(p.vy)];
  const k = Number(p.k);
  const bad = broken.has('first-only');
  const ku = bad ? [k * u[0], u[1]] : scale(k, u);
  return [{ id: 'now', caption: bi('Тяните концы стрелок u и v и меняйте число k: коричневая стрелка k·u растягивается и разворачивается вместе с k. Включите «Сложить k·u и v», и модель достроит параллелограмм, бирюзовая диагональ которого и есть сумма.', 'Drag the tips of the arrows u and v and change the number k: the brown arrow k·u stretches and turns round together with k. Turn on Add k·u and v, and the model completes a parallelogram whose teal diagonal is the sum.'), state: { u, v, k, ku, sum: add(ku, v), showSum: !!p.sum, broken: bad } }];
}

const range = (id: string, ru: string, en: string, d: number, group: [string, string]) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -4, max: 4, step: 1, group: bi(group[0], group[1]) });

export const arrowModel: PlaneModel<ArrowState> = {
  id: 'csmath.m13.arrow',
  block: 'csmath',
  title: bi('Вектор на плоскости', 'A vector in the plane'),
  summary: bi(
    'Две стрелки u и v выходят из начала координат; конец каждой можно тянуть, и под ним видны его координаты, то есть тот же вектор в виде списка из двух чисел. Коричневая стрелка — k·u, растянутая числом k стрелка u. Включите «Сложить», и модель достроит параллелограмм: бирюзовая диагональ — сумма k·u + v, а её координаты — суммы координат.',
    'Two arrows u and v start at the origin; you can drag the tip of each, and its coordinates are shown next to it, which is the same vector as a list of two numbers. The brown arrow is k·u, the arrow u stretched by the number k. Turn on Add, and the model completes a parallelogram: the teal diagonal is the sum k·u + v, and its coordinates are the sums of the coordinates.',
  ),
  concepts: ['csmath.vector', 'csmath.vector-ops'],
  knobs: [
    range('ux', 'Конец u: x', 'Tip of u: x', 2, ['Стрелка u', 'Arrow u']),
    range('uy', 'Конец u: y', 'Tip of u: y', 1, ['Стрелка u', 'Arrow u']),
    range('vx', 'Конец v: x', 'Tip of v: x', 1, ['Стрелка v', 'Arrow v']),
    range('vy', 'Конец v: y', 'Tip of v: y', 3, ['Стрелка v', 'Arrow v']),
    { id: 'k', label: bi('Число k, на которое умножается u', 'The number k that multiplies u'), kind: 'range', default: 1, min: -2, max: 2, step: 0.5 },
    { id: 'sum', label: bi('Сложить k·u и v', 'Add k·u and v'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'first-only', label: bi('Умножать на k только первую координату u', 'Multiply only the first coordinate of u by k') }],
  breakTitle: bi('Сломать умножение', 'Break the scaling'),
  cards: {
    u: { title: bi('Стрелка u', 'Arrow u'), what: bi('Вектор u: стрелка из начала координат в точку с координатами, которые подписаны рядом. Стрелку и список чисел курс считает одним и тем же вектором.', 'The vector u: an arrow from the origin to the point whose coordinates are written next to it. The course treats the arrow and the list of numbers as one and the same vector.'), who: bi('Тяните конец стрелки или меняйте ручки «Конец u».', 'Drag the tip of the arrow or change the knobs Tip of u.'), whoLabel: bi('Как изменить', 'How to change it') },
    v: { title: bi('Стрелка v', 'Arrow v'), what: bi('Вектор v, второй слагаемый. При сложении модель переносит его начало в конец k·u.', 'The vector v, the second term. In the sum the model moves its start to the tip of k·u.'), who: bi('Тяните конец стрелки или меняйте ручки «Конец v».', 'Drag the tip of the arrow or change the knobs Tip of v.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('стрелки u и v, концы которых можно тянуть', 'the arrows u and v whose tips you can drag') },
    { cls: 'pl-fam-data', text: bi('k·u: стрелка u, растянутая числом k', 'k·u: the arrow u stretched by the number k') },
    { cls: 'pl-fam-model', text: bi('сумма k·u + v, диагональ параллелограмма', 'the sum k·u + v, the diagonal of the parallelogram') },
  ],
  asks: [
    {
      id: 'sum-tip',
      prompt: bi('Вы видели, как модель построила сумму k·u + v. Сейчас вы сдвигаете одну из стрелок, и модель снова приставит начало v к концу k·u. Где окажется конец новой суммы?', 'You saw the model build the sum k·u + v. Now you move one of the arrows, and the model again puts the start of v at the tip of k·u. Where will the tip of the new sum be?'),
      options: [
        { id: 's33', text: bi('В дальней вершине параллелограмма на k·u и v', 'At the far corner of the parallelogram on k·u and v') },
        { id: 's23', text: bi('На конце более длинной из двух стрелок', 'At the tip of the longer of the two arrows') },
        { id: 's12', text: bi('Посередине между концами k·u и v', 'Halfway between the tips of k·u and v') },
      ],
      // Asked once the sum is already on the drawing and the learner moves an arrow again (rule of 31.12.2026).
      trigger: (c, p) => c.kind === 'param' && ['ux', 'uy', 'vx', 'vy', 'k'].includes(c.id) && p.sum === true,
      resolve: (f) => {
        const st = f[f.length - 1].state;
        const far = st.ku[0] + st.v[0] === st.sum[0] && st.ku[1] + st.v[1] === st.sum[1];
        return far ? 's33' : 's12';
      },
      why: bi('Чтобы сложить стрелки, начало v ставят в конец k·u: сначала проходят путь k·u, потом путь v. Шаги вправо и вверх складываются, поэтому конец суммы — дальняя вершина параллелограмма, а его координаты — суммы координат. Для u = (2; 1), v = (1; 3) и k = 1 это (2 + 1; 1 + 3) = (3; 4).', 'To add arrows, the start of v is put at the tip of k·u: first the path k·u is walked, then the path v. The steps right and up add up, so the tip of the sum is the far corner of the parallelogram, and its coordinates are the sums of the coordinates. For u = (2, 1), v = (1, 3) and k = 1 this is (2 + 1, 1 + 3) = (3, 4).'),
    },
  ],
  tasks: [
    { id: 'zero', label: bi('Подберите v так, чтобы сумма k·u + v попала в начало координат.', 'Choose v so that the sum k·u + v lands at the origin.'), check: { when: 'plane.values.sumx = 0 && plane.values.sumy = 0 && plane.values.ulen > 0' }, hint: bi('v должна вести из конца k·u обратно в начало: возьмите координаты k·u с обратными знаками.', 'v must lead from the tip of k·u back to the origin: take the coordinates of k·u with opposite signs.') },
    { id: 'flip', label: bi('Сделайте k отрицательным и посмотрите, куда повернулась стрелка k·u.', 'Make k negative and see where the arrow k·u turned.'), check: { when: 'plane.values.k < 0' } },
  ],
  firstTouch: 'knob-sum',
  firstTouchLabel: bi('Включите сложение', 'Turn on the sum'),
  run: (p, broken) => arrowRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 440, h: 440 }),
  plane: (f) => {
    const s = f.state;
    const items: PlaneItem[] = [];
    if (s.showSum) {
      items.push({ t: 'polygon', pts: [[0, 0], s.ku as [number, number], s.sum as [number, number], s.v as [number, number]], fam: 'muted' });
      items.push({ t: 'vector', from: s.ku as [number, number], to: s.sum as [number, number], fam: 'muted' });
      items.push({ t: 'vector', to: s.sum as [number, number], fam: 'model', label: `k·u + v ${vec(s.sum, 'en')}` });
    }
    items.push({ t: 'vector', to: s.ku as [number, number], fam: s.broken ? 'error' : 'data', label: s.k === 1 && !s.broken ? undefined : `k·u ${vec(s.ku, 'en')}` });
    items.push({ t: 'vector', to: s.u as [number, number], fam: 'accent' });
    items.push({ t: 'vector', to: s.v as [number, number], fam: 'accent' });
    return { props: { x: [-6, 6], y: [-6, 6], grid: 1, items } };
  },
  points: (f) => [
    { key: 'u', label: 'u', at: f.state.u as [number, number], kx: 'ux', ky: 'uy', card: 'u', coords: true, within: { x: [-4, 4], y: [-4, 4] } },
    { key: 'v', label: 'v', at: f.state.v as [number, number], kx: 'vx', ky: 'vy', card: 'v', coords: true, within: { x: [-4, 4], y: [-4, 4] } },
  ],
  values: (f) => ({ sumx: f.state.sum[0], sumy: f.state.sum[1], k: f.state.k, ulen: Math.hypot(f.state.u[0], f.state.u[1]) }),
  describe: (f) => {
    const s = f.state;
    const sumRu = s.showSum ? ` Сумма k·u + v = ${vec(s.sum, 'ru')}.` : '';
    const sumEn = s.showSum ? ` The sum k·u + v = ${vec(s.sum, 'en')}.` : '';
    const brokeRu = s.broken ? ' Умножение сломано: первая координата растянута, вторая нет, поэтому стрелка повернулась, а не растянулась.' : '';
    const brokeEn = s.broken ? ' The scaling is broken: the first coordinate is stretched and the second is not, so the arrow has turned instead of stretching.' : '';
    return bi(
      `u = ${vec(s.u, 'ru')}, v = ${vec(s.v, 'ru')}, k = ${String(s.k).replace('.', ',').replace('-', '−')}, k·u = ${vec(s.ku, 'ru')}.${sumRu}${brokeRu}`,
      `u = ${vec(s.u, 'en')}, v = ${vec(s.v, 'en')}, k = ${String(s.k).replace('-', '−')}, k·u = ${vec(s.ku, 'en')}.${sumEn}${brokeEn}`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.broken ? bi('Теперь на k умножается только первая координата. Стрелка k·u уже не лежит на одной прямой с u: так умножение на число не работает, оно растягивает обе координаты одинаково.', 'Now only the first coordinate is multiplied by k. The arrow k·u no longer lies on one line with u: scaling does not work like this, it stretches both coordinates equally.') : bi('Умножение снова растягивает обе координаты, и k·u лежит на прямой u.', 'Scaling stretches both coordinates again, and k·u lies on the line of u.');
    if (c.kind !== 'param') return null;
    if (c.id === 'k') return bi(`Число k изменилось с ${String(a.k).replace('.', ',')} на ${String(b.k).replace('.', ',')}: стрелка k·u стала ${vec(b.ku, 'ru')}${b.k < 0 ? ' и смотрит в сторону, противоположную u' : ''}.`, `The number k changed from ${a.k} to ${b.k}: the arrow k·u is now ${vec(b.ku, 'en')}${b.k < 0 ? ' and points away from u' : ''}.`);
    if (c.id === 'sum') return b.showSum ? bi(`Модель приставила начало v к концу k·u и провела диагональ: k·u + v = ${vec(b.sum, 'ru')}.`, `The model put the start of v at the tip of k·u and drew the diagonal: k·u + v = ${vec(b.sum, 'en')}.`) : bi('Сумма убрана.', 'The sum is hidden.');
    return bi(`Теперь u = ${vec(b.u, 'ru')} и v = ${vec(b.v, 'ru')}${b.showSum ? `, а сумма k·u + v = ${vec(b.sum, 'ru')}` : ''}.`, `Now u = ${vec(b.u, 'en')} and v = ${vec(b.v, 'en')}${b.showSum ? `, and the sum k·u + v = ${vec(b.sum, 'en')}` : ''}.`);
  },
  done: bi('Включите сложение и потяните v: диагональ всегда ведёт в точку, координаты которой — суммы координат k·u и v.', 'Turn on the sum and drag v: the diagonal always leads to the point whose coordinates are the sums of the coordinates of k·u and v.'),
};
