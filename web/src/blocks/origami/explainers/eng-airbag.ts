// origami.x.eng-airbag — an airbag in a crash simulator. To simulate how an
// airbag inflates, the engineers first need it folded into its packet, and
// a 3D bag has to be flattened before it can be folded: treated as a
// polyhedron, given creases that make it flat, then folded up. Robert Lang
// describes the problem as Rainer Hoffmann of EASi Engineering put it to him
// and how EASi built his "universal molecule" algorithm into its simulation
// code (langorigami.com, "Airbag folding"); in Cabinet magazine (issue 17)
// Lang adds that the simulation needs to know where the crease lines form
// when the bag is collapsed.
//
// The drawing shows the steps on a box-shaped bag: its side panels tuck in
// along their middle lines, like the gussets of a paper bag, the bag lies
// flat, folds into a packet, and the simulation inflates it. The tuck is a
// simplified picture of what the algorithm finds, not its output. A flat
// two-panel bag needs no flattening. Break: start the simulation from the
// inflated shape, which leaves the simulator without the folded state.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { faces2, geo, rad, sub, type Cam, type Face3, type V3, engRegister } from './eng-kit';

export interface AState { phase: 'inflated' | 'tuck' | 'flat' | 'pack' | 'packed' | 'sim' | 'done' | 'nostate'; s: number; fold: number }

const W = 2, H = 1.4;

/** Faces of a box bag of depth dp, flattened by s (0 = inflated, 1 = flat): the side and top/bottom panels tuck in along their middle lines. */
export function bagFaces(dp: number, s: number): Face3[] {
  const d = (dp * (1 - s)) / 2; // half the current depth
  const half = dp / 2; // half the panel width of a gusset
  const tuck = Math.sqrt(Math.max(0, half * half - d * d)); // how far the middle line moved inwards
  const x0 = -W / 2, x1 = W / 2, z0 = 0, z1 = H;
  const fs: Face3[] = [
    { id: 'front', pts: [[x0, -d, z0], [x1, -d, z0], [x1, -d, z1], [x0, -d, z1]] },
    { id: 'back', pts: [[x1, d, z0], [x0, d, z0], [x0, d, z1], [x1, d, z1]] },
  ];
  // side gussets: two panels hinged at a middle line that moves inwards
  for (const [sx, xs] of [[-1, x0], [1, x1]] as [number, number][]) {
    const xm = xs - sx * tuck;
    const zi0 = z0 + (dp > 0.2 ? tuck : 0), zi1 = z1 - (dp > 0.2 ? tuck : 0);
    fs.push({ id: `side${sx}a`, pts: [[xs, -d, z0], [xm, 0, zi0], [xm, 0, zi1], [xs, -d, z1]] });
    fs.push({ id: `side${sx}b`, pts: [[xm, 0, zi0], [xs, d, z0], [xs, d, z1], [xm, 0, zi1]] });
  }
  // top and bottom gussets
  for (const [sz, zs] of [[-1, z0], [1, z1]] as [number, number][]) {
    const zm = zs - sz * tuck;
    const xi0 = x0 + tuck, xi1 = x1 - tuck;
    fs.push({ id: `top${sz}a`, pts: [[x0, -d, zs], [x1, -d, zs], [xi1, 0, zm], [xi0, 0, zm]] });
    fs.push({ id: `top${sz}b`, pts: [[xi0, 0, zm], [xi1, 0, zm], [x1, d, zs], [x0, d, zs]] });
  }
  return fs;
}

/** The flat bag folded into a packet: an accordion of n panels across its width, at fold angle th (degrees). */
export function packetFaces(n: number, th: number): Face3[] {
  const fs: Face3[] = [];
  const w = W / n;
  const x = (k: number) => -W / 2 + k * w * Math.cos(rad(th));
  const y = (k: number) => (k % 2 ? w * Math.sin(rad(th)) : 0);
  for (let k = 0; k < n; k++) fs.push({ id: `pk${k}`, pts: [[x(k), y(k), 0], [x(k + 1), y(k + 1), 0], [x(k + 1), y(k + 1), H], [x(k), y(k), H]] });
  return fs;
}

export function runAirbag(p: Params, broken: Set<string>): Frame<AState>[] {
  const boxy = p.shape === 'box';
  const st = (phase: AState['phase'], s: number, fold: number): AState => ({ phase, s, fold });
  const fr: Frame<AState>[] = [
    { id: 'inflated', focus: 'bag', state: st('inflated', 0, 0), caption: boxy
      ? bi('Перед нами подушка безопасности в надутом виде, объёмная, как коробка. Чтобы рассчитать на компьютере, как она раскроется при аварии, симуляции нужно начальное состояние, то есть подушка, сложенная в пакет.', 'This is an airbag in its inflated shape, a 3D bag like a box. To compute how it opens in a crash, the simulation needs a starting state: the bag folded into its packet.')
      : bi('Перед нами подушка из двух круглых панелей, сшитых по краю. Чтобы рассчитать на компьютере, как она раскроется при аварии, симуляции нужно начальное состояние, то есть подушка, сложенная в пакет.', 'This is an airbag made of two round panels sewn at the rim. To compute how it opens in a crash, the simulation needs a starting state: the bag folded into its packet.'), },
  ];
  if (broken.has('nostate')) {
    fr.push({ id: 'nostate', focus: 'sim', state: st('nostate', 0, 0), caption: bi('Пробуем запустить симуляцию с надутой подушки. Расчёт не знает, где проходят складки сложенного пакета и как лежат его слои, поэтому начать с настоящего первого мгновения раскрытия ему не с чего.', 'We try to start the simulation from the inflated bag. The computation does not know where the creases of the folded packet run or how its layers lie, so it has nothing to start the first instant of the inflation from.'),
      stop: { tool: 'initial state: folded packet missing', note: bi('Лэнг объясняет задачу так: чтобы смоделировать подушку, нужно знать, где образуются линии сгиба, когда подушку складывают. Поэтому сначала её делают плоской и складывают в пакет на компьютере.', 'Lang puts the task this way: to simulate an airbag you need to know where the crease lines form when it is collapsed. So the bag is first flattened and folded into a packet in the computer.') } });
    return fr;
  }
  if (boxy) {
    fr.push({ id: 'tuck', focus: 'creases', state: st('tuck', 0.5, 0), caption: bi('Объёмную подушку нельзя положить плашмя, не наметив складок. Алгоритм ищет такие складки, чтобы все грани легли в плоскость, а их края остались совмещены, как у сшитых панелей. Здесь боковые панели заправляются внутрь по средним линиям, как у бумажного пакета.', 'A 3D bag cannot lie flat without creases. The algorithm looks for creases that bring every facet into a plane while their edges stay aligned, as the seams require. Here the side panels tuck in along their middle lines, like the gussets of a paper bag.') });
    fr.push({ id: 'flat', focus: 'bag', state: st('flat', 1, 0), caption: bi('Подушка лежит плоско, и стали видны её складки. Задачу сформулировал Райнер Хоффман из немецкой компании EASi Engineering, а решение дал алгоритм «универсальной молекулы» Роберта Лэнга, придуманный для проектирования оригами.', 'The bag lies flat, and its creases are visible. Rainer Hoffmann of the German company EASi Engineering set the problem, and Robert Lang’s “universal molecule” algorithm, devised for designing origami, solved it.') });
  } else {
    fr.push({ id: 'flat', focus: 'bag', state: st('flat', 1, 0), caption: bi('Подушка из двух плоских панелей уже лежит плоско, и складки для этого не нужны. Трудности начинаются с объёмными подушками, переключите форму и сравните.', 'A bag of two flat panels already lies flat and needs no creases for it. The difficulty starts with 3D bags; switch the shape and compare.') });
  }
  fr.push({ id: 'pack', focus: 'bag', state: st('pack', 1, 50), caption: bi('Плоскую подушку складывают гармошкой, чтобы она поместилась в модуль руля или приборной панели. Каждое положение слоёв симуляция знает точно, потому что складки рассчитаны.', 'The flat bag is folded as an accordion to fit the module in the steering wheel or the dashboard. The simulation knows every position of the layers exactly, because the creases are computed.') });
  fr.push({ id: 'packed', focus: 'bag', state: st('packed', 1, 85), caption: bi('Пакет готов, и это и есть начальное состояние, без которого расчёт не начать. Алгоритм получает его из геометрии самой подушки.', 'The packet is ready, and this is the starting state the computation cannot begin without. With the algorithm it comes from the geometry of the bag.') });
  fr.push({ id: 'sim', focus: 'sim', state: st('sim', boxy ? 0.3 : 1, 0), caption: bi('Симуляция запускает аварию, газ наполняет пакет, и складки раскрываются в обратном порядке. Настоящая подушка проходит этот путь за несколько миллисекунд, а расчёт показывает его кадр за кадром.', 'The simulation runs the crash: gas fills the packet, and the creases open in reverse order. A real airbag goes through this in a few milliseconds, and the computation shows it frame by frame.') });
  fr.push({ id: 'done', focus: 'bag', state: st('done', 0, 0), caption: bi('Подушка надута, симуляция закончена. Теперь инженеры могут менять форму подушки и способ укладки и проверять их на компьютере, не разбивая машины на испытаниях.', 'The bag is inflated, and the simulation is over. Now the engineers can change the shape of the bag and the way it is packed and check them on the computer, without crashing cars in tests.') });
  return fr;
}

const knobs: Knob[] = [
  { id: 'shape', label: bi('Форма подушки', 'Bag shape'), kind: 'choice', default: 'box', group: bi('Подушка', 'Airbag'), options: [
    { id: 'box', label: bi('объёмная, как коробка', '3D, like a box') },
    { id: 'flat', label: bi('из двух плоских панелей', 'two flat panels') },
  ] },
  { id: 'panels', label: bi('Панелей в гармошке пакета', 'Panels in the packet accordion'), kind: 'choice', default: '6', group: bi('Пакет', 'Packet'), options: [{ id: '4', label: bi('4', '4') }, { id: '6', label: bi('6', '6') }, { id: '8', label: bi('8', '8') }] },
];

const asks: Ask[] = [{
  id: 'why-flat',
  prompt: bi('Зачем симуляции подушки нужна сложенная подушка, если считать надо раскрытие?', 'Why does an airbag simulation need the folded bag when it is the opening that has to be computed?'),
  options: [
    { id: 'start', text: bi('раскрытие начинается из сложенного пакета, и без него расчёту не с чего начать', 'the opening starts from the folded packet, and without it the computation has nowhere to start') },
    { id: 'draw', text: bi('чтобы красиво показать подушку на экране', 'to show the bag nicely on screen') },
    { id: 'size', text: bi('чтобы узнать только размер модуля в руле', 'only to learn the size of the module in the wheel') },
  ],
  trigger: (c) => c.kind === 'frame' && c.id === 'pack',
  resolve: () => 'start',
  why: bi('Как подушка раскроется, зависит от того, как лежат слои в пакете. Поэтому расчёт начинается со сложенного пакета, а для этого нужно знать, где проходят складки.', 'How the bag opens depends on how the layers lie in the packet. So the computation starts from the folded packet, and that requires knowing where the creases run.'),
}];

const cards: Scene<AState>['cards'] = {
  bag: { title: bi('Подушка безопасности', 'The airbag'), what: bi('Мешок из ткани, который при аварии за несколько миллисекунд наполняется газом. В модели он показан как многогранник, как его и представляет симуляция.', 'A fabric bag that fills with gas in a few milliseconds in a crash. The model shows it as a polyhedron, the way the simulation represents it.'), whoLabel: bi('Что задаёт', 'What sets it'), who: bi('Ручка «Форма подушки».', 'The «Bag shape» knob.') },
  creases: { title: bi('Складки уплощения', 'Flattening creases'), what: bi('Линии, по которым грани поворачиваются, чтобы подушка легла плоско, а края сшитых панелей остались совмещены.', 'The lines about which the facets turn so that the bag lies flat while the edges of the sewn panels stay aligned.'), whoLabel: bi('Кто их находит', 'What finds them'), who: bi('Алгоритм «универсальной молекулы» Роберта Лэнга в программе EASi. Рисунок показывает упрощённый пример, а не результат алгоритма.', 'Robert Lang’s universal molecule algorithm in EASi’s software. The drawing is a simplified example, not the algorithm’s output.') },
  sim: { title: bi('Симуляция', 'The simulation'), what: bi('Расчёт раскрытия подушки при аварии. Он начинается со сложенного пакета и показывает, как слои расходятся под давлением газа.', 'The computation of the bag opening in a crash. It starts from the folded packet and shows how the layers separate under the gas pressure.'), whoLabel: bi('Зачем', 'Why'), who: bi('Чтобы проверять подушки без разбитых на испытаниях машин.', 'To check airbags without crashing cars in tests.') },
  packet: { title: bi('Пакет', 'The packet'), what: bi('Подушка, сложенная гармошкой для модуля в руле или приборной панели.', 'The bag folded as an accordion for the module in the steering wheel or the dashboard.'), whoLabel: bi('Что задаёт', 'What sets it'), who: bi('Ручка «Панелей в гармошке пакета».', 'The «Panels in the packet accordion» knob.') },
};

function camFor(narrow: boolean): Cam {
  return narrow ? { yaw: -25, pitch: 40, scale: 95, cx: 180, cy: 270 } : { yaw: -25, pitch: 40, scale: 135, cx: 280, cy: 250 };
}

export const airbagScene: Scene<AState> = {
  id: 'origami.x.eng-airbag',
  title: bi('Подушка безопасности в симуляторе', 'An airbag in the simulator'),
  summary: bi('Чтобы рассчитать раскрытие подушки, её сначала делают плоской по рассчитанным складкам и складывают в пакет, и только потом симуляция её надувает.', 'To compute how an airbag opens, it is first flattened along computed creases and folded into a packet, and only then does the simulation inflate it.'),
  knobs,
  breaks: [{ id: 'nostate', label: bi('Начать симуляцию с надутой подушки', 'Start the simulation from the inflated bag') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 470 } : { w: 760, h: 440 }),
  run: runAirbag,
  objects(f, v) {
    const cam = camFor(v.narrow);
    const st = f.state;
    const dp = v.p.shape === 'box' ? 1 : 0.06;
    const n = Number(v.p.panels);
    const out: Obj[] = [];
    let faces: Face3[];
    if (st.phase === 'pack' || st.phase === 'packed') faces = packetFaces(n, st.fold);
    else faces = bagFaces(dp, st.s);
    // The bag lies on a table: its height runs along the table, its depth is vertical, so it flattens downwards.
    const c0: V3 = [0, 0, H / 2];
    const fs = faces.map((q) => ({ ...q, pts: q.pts.map((p) => { const r = sub(p, c0); return [r[0], r[2], r[1]] as V3; }) }));
    out.push(geo('bag', faces2(fs, cam), [], { card: st.phase === 'pack' || st.phase === 'packed' ? 'packet' : st.phase === 'tuck' ? 'creases' : 'bag' }));
    const lx = v.narrow ? 16 : 520, ly = v.narrow ? 20 : 40;
    const label = st.phase === 'inflated' || st.phase === 'done' ? bi('надута', 'inflated') : st.phase === 'tuck' ? bi('уплощается по складкам', 'flattening along creases') : st.phase === 'flat' ? bi('плоская', 'flat') : st.phase === 'sim' ? bi('надувается в симуляции', 'inflating in the simulation') : st.phase === 'nostate' ? bi('пакета нет', 'no packet') : bi('складывается в пакет', 'folding into a packet');
    out.push({ key: 'phase', kind: 'chip', x: lx, y: ly, w: 220, h: 28, label: t(label), state: st.phase === 'nostate' ? 'err' : undefined, card: st.phase === 'sim' || st.phase === 'nostate' ? 'sim' : 'bag', props: { fam: st.phase === 'sim' ? 'flow' : 'neutral' } });
    const steps: [string, boolean][] = [
      [t(bi('1. уплощить', '1. flatten')), st.s >= 1 || ['pack', 'packed', 'sim', 'done'].includes(st.phase)],
      [t(bi('2. сложить пакет', '2. fold the packet')), ['packed', 'sim', 'done'].includes(st.phase)],
      [t(bi('3. надуть в симуляции', '3. inflate in the simulation')), st.phase === 'done'],
    ];
    steps.forEach(([txt, ok], i) => out.push({ key: `step${i}`, kind: 'text', x: lx, y: ly + 50 + i * 24, w: 230, h: 16, label: `${ok ? '✓' : '○'} ${txt}`, state: ok ? 'ok' : 'muted', card: i === 0 ? 'creases' : i === 1 ? 'packet' : 'sim' }));
    return out;
  },
  done: bi('Просмотр завершён. Переключите форму подушки на плоскую и посмотрите, какой шаг становится не нужен.', 'Walkthrough complete. Switch the bag to the flat shape and see which step is no longer needed.'),
};

export const airbagExplainer = engRegister(airbagScene, ['origami.deployable-structure']);
