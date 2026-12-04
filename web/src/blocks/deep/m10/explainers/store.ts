// deep.registry-store — the registry as a warehouse. Blob boxes lie once per
// fingerprint and are shared by packing lists (manifests); the label 1.4 (the
// tag) hangs on one list and moves when CI pushes a new build; the signature
// stamp stays with the list it names. The pod on the node names the image by
// the tag or by the digest; restarting it shows which list the node pulls.
// "Break it" runs the registry's garbage collector with --delete-untagged,
// which removes lists that no label hangs on: a pod pinned to the old digest
// then cannot pull, with the error Distribution returns for a missing
// manifest.

import { bi, t, type Bi } from '../../../../core/i18n';
import { el, envelope, line, mover, rect, text, type Frame, type Pt, type Scene } from '../../explainers/kit';

interface List { id: string; build: number; app: string; signed: boolean; gone: boolean }
interface S {
  lists: List[];
  /** The list the label 1.4 hangs on. */
  label: string;
  /** The list the pod's containers run. */
  running: string;
  ref: 'tag' | 'digest';
  pull: 'none' | 'ok' | 'missing';
  hot: string[];
  fly: { what: string; to: string } | null;
}

const D = (b: number) => ['1a50c3', '3fb920', '8c0fd4', 'b2d440', 'e489ce'][b - 1] ?? 'f00ba4';

export function runStore(builds: number, restart: boolean, ref: 'tag' | 'digest', broken: Set<string>): Frame<S>[] {
  const frames: Frame<S>[] = [];
  let st: S = { lists: [{ id: D(1), build: 1, app: 'app·1', signed: true, gone: false }], label: D(1), running: D(1), ref, pull: 'none', hot: [], fly: null };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, stop });
  };
  push('start', ref === 'tag'
    ? bi('На складе одна опись shop/web, сборка 1. Она перечисляет коробку base и коробку app·1, на ней висит бирка 1.4 и стоит печать подписи CI. Под на узле называет образ биркой: shop/web:1.4.', 'The warehouse has one packing list for shop/web, build 1. It lists the box base and the box app·1, the label 1.4 hangs on it, and it carries the CI’s signature stamp. The pod on the node names the image by the label: shop/web:1.4.')
    : bi('На складе одна опись shop/web, сборка 1. Она перечисляет коробку base и коробку app·1, на ней висит бирка 1.4 и стоит печать подписи CI. Под на узле называет образ отпечатком описи: shop/web@sha256:' + D(1) + '….', 'The warehouse has one packing list for shop/web, build 1. It lists the box base and the box app·1, the label 1.4 hangs on it, and it carries the CI’s signature stamp. The pod on the node names the image by the list’s fingerprint: shop/web@sha256:' + D(1) + '….'),
  'pod', {});
  for (let b = 2; b <= builds + 1; b++) {
    const id = D(b);
    push(`push-${b}`, bi(`CI собрал 1.4 ещё раз. Коробка base уже есть на складе с тем же отпечатком, и её не везут второй раз: приезжает только новая коробка app·${b} и новая опись.`, `CI built 1.4 again. The box base is already in the warehouse under the same fingerprint, so it is not shipped twice: only the new box app·${b} and a new packing list arrive.`), id, {
      lists: [...st.lists, { id, build: b, app: `app·${b}`, signed: false, gone: false }], hot: [id], fly: { what: `app·${b}`, to: id },
    });
    push(`move-${b}`, bi(`Бирку 1.4 перевесили на новую опись. Старая опись осталась на складе, и печать подписи по-прежнему на ней, а новая опись без печати.`, `The label 1.4 was moved to the new packing list. The old list stays in the warehouse and still carries the signature stamp, while the new list has none.`), 'label', { label: id, hot: ['label'], fly: null });
  }
  if (broken.has('gc')) {
    const lists = st.lists.map((l) => (l.id === st.label ? l : { ...l, gone: true }));
    push('gc', bi('Сборщик мусора реестра с флагом --delete-untagged выбросил все описи, на которых нет бирки, вместе с их печатями. Осталась только опись, на которой висит 1.4.', 'The registry’s garbage collector with the --delete-untagged flag threw away every packing list without a label, together with their stamps. Only the list with the label 1.4 is left.'), 'store', { lists, hot: lists.filter((l) => l.gone).map((l) => l.id) });
  }
  if (restart) {
    const want = ref === 'tag' ? st.label : D(1);
    const gone = st.lists.find((l) => l.id === want)?.gone;
    if (gone) {
      push('restart', bi('Узел перезапускает под и просит опись по отпечатку ' + D(1) + '…, а её на складе больше нет. Под не стартует, пока ему не дадут другой дайджест.', 'The node restarts the pod and asks for the packing list ' + D(1) + '… by its fingerprint, and it is no longer in the warehouse. The pod does not start until it is given another digest.'), 'pod', {
        pull: 'missing', fly: { what: `@sha256:${D(1)}…`, to: 'pod' },
      }, {
        tool: `Failed to pull image "registry.lab/shop/web@sha256:${D(1)}…": rpc error: code = NotFound desc = failed to pull and unpack image "registry.lab/shop/web@sha256:${D(1)}…": failed to resolve reference "registry.lab/shop/web@sha256:${D(1)}…": registry.lab/shop/web@sha256:${D(1)}…: not found`,
        note: bi('Ссылка по дайджесту не переезжает, но и не спасёт, если образ удалили из реестра. Выпущенные образы защищают от сборщика мусора правилами хранения в реестре.', 'A reference by digest does not move, but it does not help either if the image was deleted from the registry. Released images are protected from the garbage collector by the registry’s retention rules.'),
      });
    } else {
      const l = st.lists.find((x) => x.id === want)!;
      push('restart', ref === 'tag'
        ? bi(`Узел перезапускает под и спрашивает склад, на какой описи висит бирка 1.4. Сейчас это сборка ${l.build}${l.signed ? '' : ', без печати подписи'}: её узел и скачивает.`, `The node restarts the pod and asks the warehouse which packing list the label 1.4 hangs on. Now it is build ${l.build}${l.signed ? '' : ', without the signature stamp'}: that is what the node pulls.`)
        : bi('Узел перезапускает под и просит опись по отпечатку. Куда бы ни переехала бирка, по отпечатку склад отдаёт ту же опись сборки 1 с печатью подписи.', 'The node restarts the pod and asks for the packing list by fingerprint. Wherever the label has moved, by fingerprint the warehouse returns the same list of build 1 with the signature stamp.'),
      'pod', { running: want, pull: 'ok', hot: [want], fly: { what: ref === 'tag' ? ':1.4' : `@sha256:${D(1)}…`, to: 'pod' } });
    }
  }
  return frames;
}

export const storeScene: Scene<S> = {
  id: 'deep.registry-store',
  title: bi('Склад реестра: бирки переезжают, отпечатки нет', 'The registry warehouse: labels move, fingerprints do not'),
  summary: bi(
    'Слева склад: коробки-блобы с отпечатками и описи-манифесты, которые их перечисляют. На одной описи висит бирка 1.4 и стоит печать подписи CI. Справа узел с подом. Пересоберите образ, перезапустите под и сравните, что скачивает узел по бирке и по отпечатку.',
    'On the left is the warehouse: blob boxes with fingerprints and the manifest packing lists that list them. One list has the label 1.4 and the CI’s signature stamp. On the right is the node with the pod. Rebuild the image, restart the pod and compare what the node pulls by the label and by the fingerprint.'),
  legend: [
    { cls: 'sw-ok', text: bi('печать подписи CI', 'the CI’s signature stamp') },
    { cls: 'sw-warn', text: bi('только что изменилось', 'just changed') },
    { cls: 'sw-err', text: bi('выброшено или не скачалось', 'thrown away or not pulled') },
  ],
  knobs: [
    { id: 'ref', label: bi('Как под называет образ', 'How the pod names the image'), kind: 'choice', default: 'tag', group: bi('Под', 'The pod'), options: [{ id: 'tag', label: bi('тегом shop/web:1.4', 'by the tag shop/web:1.4') }, { id: 'digest', label: bi('дайджестом @sha256:…', 'by the digest @sha256:…') }] },
    { id: 'builds', label: bi('Пересборок', 'Rebuilds'), kind: 'range', default: 0, min: 0, max: 3, hidden: true },
    { id: 'restart', label: bi('Под перезапущен', 'The pod restarted'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    { id: 'rebuild', label: bi('CI пересобирает 1.4', 'CI rebuilds 1.4'), apply: (p) => ({ ...p, builds: Math.min(3, Number(p.builds) + 1), restart: false }), when: (p) => Number(p.builds) < 3 },
    { id: 'restart', label: bi('Узел перезапускает под', 'The node restarts the pod'), apply: (p) => ({ ...p, restart: true }), when: (p) => !p.restart },
    { id: 'reset', label: bi('Начать сначала', 'Start over'), apply: (p) => ({ ...p, builds: 0, restart: false }), when: (p) => Number(p.builds) > 0 || !!p.restart },
  ],
  breaks: [{ id: 'gc', label: bi('Запустить сборщик мусора реестра с --delete-untagged', 'Run the registry’s garbage collector with --delete-untagged') }],
  asks: [{
    id: 'digest-restart',
    prompt: bi('Под называет образ дайджестом, а бирку уже перевесили. Что скачает узел после перезапуска?', 'The pod names the image by digest, and the label has been moved. What does the node pull after the restart?'),
    options: [{ id: 'old', text: bi('Подписанную сборку 1', 'The signed build 1') }, { id: 'new', text: bi('Новую сборку, на которой бирка', 'The new build the label is on') }],
    trigger: (c, p) => c.kind === 'action' && c.id === 'restart' && p.ref === 'digest' && Number(p.builds) > 0,
    resolve: (f) => ((f[f.length - 1].state as S).running === D(1) ? 'old' : 'new'),
    why: bi('По отпечатку склад отдаёт ту опись, у которой этот отпечаток, и бирка в этом не участвует.', 'By fingerprint the warehouse returns the list with that fingerprint, and the label plays no part in it.'),
  }],
  cards: {
    store: { title: bi('Склад (реестр)', 'The warehouse (registry)'), what: bi('Хранит коробки по отпечатку один раз и описи, которые на них ссылаются. Бирка хранится одной строкой в файле tags/<тег>/current/link.', 'Keeps boxes once per fingerprint and the packing lists that refer to them. A label is one line in the file tags/<tag>/current/link.'), who: bi('Реестр Distribution, Harbor, GHCR.', 'A registry: Distribution, Harbor, GHCR.'), see: 'crane ls registry.lab/shop/web' },
    base: { title: bi('Коробка base', 'Box base'), what: bi('Общий слой всех сборок. Лежит один раз, каждая опись только ссылается на него.', 'The layer all builds share. It lies once, and every list only refers to it.'), who: bi('Сборка, при первой отправке.', 'The build, on the first push.'), see: 'crane manifest registry.lab/shop/web:1.4 | jq ".layers[0]"' },
    label: { title: bi('Бирка 1.4', 'Label 1.4'), what: bi('Тег. Каждая отправка под этим тегом перевешивает бирку на новую опись.', 'The tag. Every push under this tag moves the label to the new list.'), who: bi('Тот, кто отправил последним.', 'Whoever pushed last.'), see: 'crane digest registry.lab/shop/web:1.4' },
    pod: { title: bi('Под на узле', 'The pod on the node'), what: bi('containerd по тегу спрашивает, на какую опись указывает бирка, а по дайджесту просит опись сразу.', 'By tag containerd asks which list the label points at; by digest it asks for the list directly.'), who: bi('kubelet через CRI.', 'kubelet through the CRI.'), see: "kubectl get pod web -o jsonpath='{.status.containerStatuses[0].imageID}'" },
    ...Object.fromEntries([1, 2, 3, 4].map((b) => [D(b), { title: bi(`Опись сборки ${b}`, `Packing list of build ${b}`), what: bi(`Манифест с отпечатком sha256:${D(b)}…: перечисляет base и app·${b}.`, `The manifest with fingerprint sha256:${D(b)}…: lists base and app·${b}.`), who: bi('CI, при отправке.', 'CI, on push.'), see: `crane manifest registry.lab/shop/web@sha256:${D(b)}…` }])),
  },
  size: (n) => (n ? { w: 380, h: 560 } : { w: 800, h: 400 }),
  run: (p, b) => runStore(Number(p.builds), !!p.restart, p.ref === 'digest' ? 'digest' : 'tag', b),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const W = n ? 360 : 520;
    g.append(el('store', storeScene, '', rect(10, 10, W, n ? 380 : 380, 'box-ns', 10), text(24, 30, t(bi('склад registry.lab · shop/web', 'warehouse registry.lab · shop/web')), 'dx-small dx-muted')));
    const baseP: Pt = [n ? 60 : 80, n ? 340 : 340];
    g.append(el('base', storeScene, '', rect(baseP[0] - 40, baseP[1] - 22, 80, 44, 'box'), text(baseP[0], baseP[1] + 4, 'base', 'dx-mono', 0, 'middle')));
    const colW = n ? 85 : 120;
    st.lists.forEach((l, i) => {
      const x = (n ? 70 : 110) + i * colW;
      const y = n ? 170 : 170;
      const cls = l.gone ? 'box-err' : st.hot.includes(l.id) ? 'box-warn' : 'box-kernel';
      g.append(el(l.id, storeScene, '', rect(x - colW / 2 + 6, y - 46, colW - 12, 92, cls),
        text(x, y - 24, t(bi(`опись ${l.build}`, `list ${l.build}`)), 'dx-small', 0, 'middle'),
        text(x, y - 6, `${l.id}…`, 'dx-mono dx-small', 0, 'middle'),
        text(x, y + 14, l.app, 'dx-mono dx-small', 0, 'middle'),
        text(x, y + 32, l.gone ? t(bi('выброшена', 'thrown away')) : l.signed ? t(bi('печать ✓', 'stamp ✓')) : t(bi('без печати', 'no stamp')), l.gone ? 'dx-errt' : 'dx-small dx-muted', 0, 'middle')));
      if (!l.gone) g.append(line([x, y + 46], [baseP[0], baseP[1] - 22], 'wire-thin'));
      if (st.label === l.id) g.append(el('label', storeScene, '', rect(x - 30, y - 82, 60, 26, st.hot.includes('label') ? 'box-warn' : 'box-ok', 13), text(x, y - 64, '1.4', 'dx-mono', 0, 'middle')));
    });
    const pod: Pt = n ? [190, 470] : [670, 200];
    const run = st.lists.find((l) => l.id === st.running);
    g.append(el('pod', storeScene, '', rect(pod[0] - 100, pod[1] - 50, 200, 100, st.pull === 'missing' ? 'box-err' : 'box-proc'),
      text(pod[0], pod[1] - 28, t(bi('узел · под web', 'node · pod web')), 'dx-big', 0, 'middle'),
      text(pod[0], pod[1] - 6, st.ref === 'tag' ? 'shop/web:1.4' : `shop/web@sha256:${D(1)}…`, 'dx-mono dx-small', 0, 'middle'),
      text(pod[0], pod[1] + 16, st.pull === 'missing' ? t(bi('образ не найден', 'image not found')) : t(bi(`работает сборка ${run?.build ?? 1}`, `runs build ${run?.build ?? 1}`)), st.pull === 'missing' ? 'dx-errt' : 'dx-small', 0, 'middle'),
      text(pod[0], pod[1] + 34, run && !run.signed ? t(bi('без подписи', 'unsigned')) : '', 'dx-errt', 0, 'middle')));
    if (st.fly) {
      const target = st.fly.to === 'pod' ? pod : [(n ? 70 : 110) + (st.lists.length - 1) * colW, 170] as Pt;
      const from: Pt = st.fly.to === 'pod' ? [W - 20, 170] : [W / 2, 20];
      g.append(mover(from, target, v, envelope([st.fly.what], '', 120)));
    }
  },
  delta(_a, next, c) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'ref') return last.ref === 'digest' ? bi('Теперь под называет образ отпечатком описи.', 'Now the pod names the image by the list’s fingerprint.') : bi('Теперь под называет образ биркой.', 'Now the pod names the image by the label.');
    if (last.pull === 'missing') return bi('Теперь опись, на которую ссылается под, выброшена.', 'Now the list the pod refers to has been thrown away.');
    return null;
  },
};
