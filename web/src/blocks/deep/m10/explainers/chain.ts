// deep.digest-chain — the hash avalanche along the digest chain of an image.
// Boxes are the two layers and the config, each labelled with the fingerprint
// of its bytes; above them the manifest, which lists those fingerprints; on
// top the manifest digest, the image's name, with the CI's signature stamp
// that names it. Changing one byte re-labels the box, which changes a line of
// the manifest, which re-labels the image; a tag move changes no fingerprint
// at all. "Break it" swaps a layer's bytes in the registry without a new
// manifest: the node's check after download refuses it, with the message
// containerd prints in that case.

import { bi, t, type Bi } from '../../../../core/i18n';
import { el, envelope, line, mover, rect, text, type Frame, type Pt, type Scene } from '../../explainers/kit';

type Part = 'base' | 'app' | 'config';
interface S {
  /** The fingerprints of the parts, the manifest and the image name. */
  fp: Record<Part | 'manifest', string>;
  /** Parts whose fingerprint has just changed (drawn hot). */
  hot: string[];
  /** The signature still names the image's digest. */
  sealed: boolean;
  tag: string;
  pull: 'none' | 'ok' | 'refused';
  fly: { what: string; from: Pt; to: Pt } | null;
}

/** A short fake fingerprint: deterministic in its input, so that one changed byte gives a quite different string. */
export function fp(s: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 16777619) >>> 0;
    h2 = Math.imul(h2 + s.charCodeAt(i) * 31, 2246822519) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 12);
}

const BYTES: Record<Part, string> = { base: 'busybox 1.37.0 musl 1.2.6', app: 'server; index.html: shop 1.4', config: 'Entrypoint=/app/server PORT=8080' };
const manifestOf = (f: Record<Part, string>) => `config ${f.config} layers ${f.base} ${f.app}`;

const POS: Record<string, Pt> = { base: [110, 300], app: [300, 300], config: [490, 300], manifest: [300, 180], name: [300, 64], seal: [560, 64], tag: [70, 64], node: [690, 300] };

export function runChain(change: string, broken: Set<string>): Frame<S>[] {
  const bytes = { ...BYTES };
  const f0 = { base: fp(bytes.base), app: fp(bytes.app), config: fp(bytes.config) };
  let st: S = { fp: { ...f0, manifest: fp(manifestOf(f0)) }, hot: [], sealed: true, tag: '1.4', pull: 'none', fly: null };
  const frames: Frame<S>[] = [];
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, stop });
  };
  push('start', bi(
    'Образ shop/web:1.4 состоит из трёх частей, двух слоёв и конфига. На каждой коробке написан отпечаток её байтов. Манифест перечисляет эти отпечатки, а отпечаток самого манифеста — имя образа, которое подписал CI.',
    'The image shop/web:1.4 has three parts: two layers and a config. Every box carries the fingerprint of its bytes. The manifest lists these fingerprints, and the fingerprint of the manifest itself is the image’s name, which CI signed.'),
  'name', {});
  if (broken.has('swap')) {
    push('swap', bi('Кто-то с доступом к хранилищу реестра заменил байты слоя app, но манифест оставил прежним. Реестр по-прежнему отдаёт этот слой по старому отпечатку.', 'Someone with access to the registry’s storage replaced the bytes of the app layer but left the manifest as it was. The registry still serves this layer under the old fingerprint.'), 'app', { hot: ['app'] });
    push('pull', bi('Узел скачивает образ по дайджесту, получает слой и сам считает его отпечаток. Он не совпадает с тем, что записан в манифесте, и узел отказывается от слоя.', 'The node pulls the image by digest, receives the layer and computes its fingerprint itself. It does not match the one written in the manifest, and the node refuses the layer.'), 'node', {
      pull: 'refused', fly: { what: 'app layer', from: POS.app, to: POS.node },
    }, {
      tool: `failed to pull image "registry.lab/shop/web@sha256:${st.fp.manifest}…": failed commit on ref "layer-sha256:${st.fp.app}…": unexpected commit digest sha256:${fp('tampered')}…, expected sha256:${st.fp.app}…: failed precondition`,
      note: bi('Подменить содержимое, не изменив имени, нельзя: проверка отпечатка на узле поймает подмену любого байта. Поэтому злоумышленник подменяет не байты, а тег.', 'Content cannot be swapped without changing its name: the fingerprint check on the node catches a change of any byte. That is why an attacker swaps not bytes but the tag.'),
    });
    return frames;
  }
  if (change === 'tag') {
    push('tag', bi('CI отправил новую сборку под тем же тегом. Ни один отпечаток этого образа не изменился: изменилась только бирка 1.4, которая теперь висит на другой описи.', 'CI pushed a new build under the same tag. Not one fingerprint of this image has changed: only the label 1.4 changed, and it now hangs on another packing list.'), 'tag', { tag: '→ ' + fp('next build').slice(0, 6), hot: ['tag'] });
    push('still', bi('Образ по старому дайджесту никуда не делся, и подпись по-прежнему называет его. Под, который ссылается на дайджест, получит этот образ, а под со ссылкой на тег — новый, неподписанный.', 'The image under the old digest has not gone anywhere, and the signature still names it. A pod that refers to the digest gets this image, while a pod that refers to the tag gets the new, unsigned one.'), 'seal', { hot: [] });
    return frames;
  }
  const part: Part = change === 'config' ? 'config' : 'app';
  bytes[part] = part === 'config' ? BYTES.config.replace('8080', '8081') : BYTES.app.replace('1.4', '1.5');
  const f1 = { base: fp(bytes.base), app: fp(bytes.app), config: fp(bytes.config) };
  push('flip', part === 'config'
    ? bi('В конфиге поменяли один знак: порт 8080 стал 8081. Отпечаток конфига пересчитан, и в нём не совпадает почти ни один знак с прежним.', 'One character changed in the config: port 8080 became 8081. The config’s fingerprint is recomputed, and almost no character matches the old one.')
    : bi('В слое app поменяли один байт на странице. Отпечаток слоя пересчитан, и в нём не совпадает почти ни один знак с прежним.', 'One byte changed on a page in the app layer. The layer’s fingerprint is recomputed, and almost no character matches the old one.'),
  part, { fp: { ...st.fp, [part]: f1[part] }, hot: [part] });
  push('manifest', bi('Манифест хранит отпечатки частей, поэтому одна его строка изменилась, а с ней и байты манифеста. Отпечатки остальных частей прежние: узел возьмёт их из кэша.', 'The manifest stores the parts’ fingerprints, so one of its lines changed, and with it the manifest’s bytes. The other parts’ fingerprints are the same: the node takes them from its cache.'), 'manifest', { hot: [part, 'manifest'] });
  push('name', bi('Отпечаток манифеста служит именем образа, и это имя стало другим. Подпись CI называет старое имя, поэтому к новому образу она не относится: это уже другой образ, и его надо подписать заново.', 'The manifest’s fingerprint is the image’s name, and it is different now. The CI’s signature names the old name, so it does not apply to the new image: this is another image, and it must be signed again.'), 'name', {
    fp: { ...f1, manifest: fp(manifestOf(f1)) }, hot: ['manifest', 'name'], sealed: false,
  });
  return frames;
}

const CARDS = {
  base: { title: bi('Слой base', 'Layer base'), what: bi('Архив tar с BusyBox и musl, тот же каталог /lab/img/base из первого модуля. На коробке написан её отпечаток, дайджест SHA-256 сжатого архива.', 'A tar archive with BusyBox and musl, the same /lab/img/base directory as in module 1. Labelled with its fingerprint: the SHA-256 digest of the compressed archive.'), who: bi('Сборка образа.', 'The image build.'), see: 'crane manifest registry.lab/shop/web:1.4 | jq .layers' },
  app: { title: bi('Слой app', 'Layer app'), what: bi('Архив tar с программой и страницей. Изменение любого байта даёт другой отпечаток.', 'A tar archive with the program and the page. A change of any byte gives another fingerprint.'), who: bi('Сборка образа.', 'The image build.'), see: 'crane blob registry.lab/shop/web@sha256:… | tar -tz' },
  config: { title: bi('Конфиг', 'Config'), what: bi('Документ JSON: архитектура, команда запуска, переменные окружения, diff_ids слоёв.', 'A JSON document: architecture, start command, environment variables, the layers’ diff_ids.'), who: bi('Сборка образа.', 'The image build.'), see: 'crane config registry.lab/shop/web:1.4 | jq' },
  manifest: { title: bi('Манифест', 'Manifest'), what: bi('Опись образа, в которой перечислены дескрипторы конфига и слоёв с их отпечатками, размерами и типами.', 'The packing list: descriptors of the config and the layers with their fingerprints, sizes and types.'), who: bi('Сборка, при отправке в реестр.', 'The build, on push to the registry.'), see: 'crane manifest registry.lab/shop/web:1.4 | jq' },
  name: { title: bi('Дайджест манифеста', 'Manifest digest'), what: bi('Отпечаток манифеста. Называет образ целиком, до последнего байта последнего слоя.', 'The manifest’s fingerprint. Names the whole image, down to the last byte of the last layer.'), who: bi('Вычисляется из байтов манифеста.', 'Computed from the manifest’s bytes.'), see: 'crane digest registry.lab/shop/web:1.4' },
  seal: { title: bi('Подпись CI', 'The CI’s signature'), what: bi('Подписанный документ, где записан дайджест манифеста. К другому дайджесту не относится.', 'A signed document that records the manifest digest. It does not apply to any other digest.'), who: bi('CI, командой cosign sign.', 'CI, with cosign sign.'), see: 'cosign verify --key ci.pub --insecure-ignore-tlog=true registry.lab/shop/web@sha256:…' },
  tag: { title: bi('Тег 1.4', 'Tag 1.4'), what: bi('Бирка, то есть имя, которое реестр сопоставляет одному дайджесту. Не входит ни в один отпечаток.', 'A label: a name the registry maps to one digest. It is part of no fingerprint.'), who: bi('Тот, кто отправил образ последним.', 'Whoever pushed the image last.'), see: 'crane ls registry.lab/shop/web' },
  node: { title: bi('Узел', 'The node'), what: bi('containerd скачивает часть, сам считает её отпечаток и сверяет с манифестом. При расхождении слой отвергается.', 'containerd downloads a part, computes its fingerprint itself and compares it with the manifest. On a mismatch the layer is rejected.'), who: bi('kubelet через CRI.', 'kubelet through the CRI.'), see: 'crictl pull registry.lab/shop/web@sha256:…' },
};

export const chainScene: Scene<S> = {
  id: 'deep.digest-chain',
  title: bi('Лавина хеша: цепочка дайджестов образа', 'The hash avalanche: an image’s digest chain'),
  summary: bi(
    'Внизу коробки образа shop/web:1.4 — два слоя и конфиг, каждая с отпечатком своих байтов. Над ними манифест со списком отпечатков, сверху имя образа — отпечаток манифеста — и печать подписи CI. Измените байт и проследите, как изменение поднимается до имени образа.',
    'At the bottom are the boxes of the image shop/web:1.4, two layers and a config, each with the fingerprint of its bytes. Above them is the manifest with the list of fingerprints, and on top the image’s name, the manifest’s fingerprint, with the CI’s signature stamp. Change a byte and follow how the change climbs to the image’s name.'),
  legend: [
    { cls: 'sw-warn', text: bi('отпечаток только что пересчитан', 'a fingerprint just recomputed') },
    { cls: 'sw-ok', text: bi('подпись называет это имя', 'the signature names this name') },
    { cls: 'sw-err', text: bi('подпись больше не относится к образу, или узел отверг слой', 'the signature no longer applies, or the node rejected a layer') },
  ],
  knobs: [
    {
      id: 'change', label: bi('Изменить байт', 'Change a byte'), kind: 'choice', default: 'app', group: bi('Что меняет сборка', 'What the build changes'),
      options: [{ id: 'app', label: bi('в слое app', 'in the app layer') }, { id: 'config', label: bi('в конфиге', 'in the config') }, { id: 'tag', label: bi('только тег', 'only the tag') }],
    },
  ],
  breaks: [{ id: 'swap', label: bi('Подменить байты слоя в реестре, не меняя манифест', 'Swap a layer’s bytes in the registry without changing the manifest') }],
  asks: [{
    id: 'config',
    prompt: bi('В конфиге меняется один знак. Изменится ли отпечаток слоя app?', 'One character changes in the config. Does the fingerprint of the app layer change?'),
    options: [{ id: 'yes', text: bi('Да, меняется всё', 'Yes, everything changes') }, { id: 'no', text: bi('Нет, только конфиг, манифест и имя', 'No, only the config, the manifest and the name') }],
    trigger: (c) => c.kind === 'param' && c.id === 'change' && c.value === 'config',
    resolve: (f) => ((f[f.length - 1].state as S).fp.app === fp(BYTES.app) ? 'no' : 'yes'),
    why: bi('Слои не ссылаются на конфиг, поэтому их байты и отпечатки прежние. Меняется то, что ссылается на изменённую часть: манифест, а с ним имя образа.', 'Layers do not refer to the config, so their bytes and fingerprints stay the same. What changes is whatever refers to the changed part: the manifest, and with it the image’s name.'),
  }],
  cards: CARDS,
  size: (n) => (n ? { w: 380, h: 520 } : { w: 800, h: 380 }),
  run: (p, b) => runChain(String(p.change), b),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const P: Record<string, Pt> = n
      ? { base: [70, 420], app: [190, 420], config: [310, 420], manifest: [190, 290], name: [190, 150], seal: [190, 60], tag: [70, 220], node: [310, 220] }
      : POS;
    const hot = (id: string) => st.hot.includes(id);
    const box = (id: Part) => {
      const [x, y] = P[id];
      const w = n ? 110 : 170;
      g.append(el(id, chainScene, '', rect(x - w / 2, y - 30, w, 60, hot(id) ? 'box-warn' : 'box'),
        text(x, y - 8, id === 'config' ? 'config' : `layer ${id}`, 'dx-big', 0, 'middle'),
        text(x, y + 14, `sha256:${st.fp[id].slice(0, n ? 8 : 12)}…`, 'dx-mono dx-small', 0, 'middle')));
      g.append(line([x, y - 30], [P.manifest[0], P.manifest[1] + 34], hot(id) ? 'wire-err' : 'wire-thin'));
    };
    (['base', 'app', 'config'] as Part[]).forEach(box);
    const [mx, my] = P.manifest;
    const mw = n ? 330 : 380;
    g.append(el('manifest', chainScene, '', rect(mx - mw / 2, my - 34, mw, 68, hot('manifest') ? 'box-warn' : 'box-kernel'),
      text(mx, my - 14, t(bi('манифест (опись)', 'manifest (packing list)')), 'dx-big', 0, 'middle'),
      text(mx, my + 6, `config ${st.fp.config.slice(0, 6)}… · base ${st.fp.base.slice(0, 6)}…`, 'dx-mono dx-small', 0, 'middle'),
      text(mx, my + 22, `app ${st.fp.app.slice(0, 6)}…`, 'dx-mono dx-small', 0, 'middle')));
    g.append(line([mx, my - 34], [P.name[0], P.name[1] + 24], hot('manifest') ? 'wire-err' : 'wire-thin'));
    const [nx, ny] = P.name;
    g.append(el('name', chainScene, '', rect(nx - (n ? 150 : 170), ny - 24, n ? 300 : 340, 48, hot('name') ? 'box-warn' : 'box-proc'),
      text(nx, ny - 4, t(bi('имя образа = дайджест манифеста', 'image name = manifest digest')), 'dx-small dx-muted', 0, 'middle'),
      text(nx, ny + 14, `sha256:${st.fp.manifest}…`, 'dx-mono', 0, 'middle')));
    const [sx, sy] = P.seal;
    g.append(el('seal', chainScene, '', rect(sx - 70, sy - 20, 140, 40, st.sealed ? 'box-ok' : 'box-err', 20),
      text(sx, sy + 4, st.sealed ? t(bi('подпись CI ✓', 'CI signature ✓')) : t(bi('подпись не та', 'wrong signature')), st.sealed ? '' : 'dx-errt', 0, 'middle')));
    const [tx, ty] = P.tag;
    g.append(el('tag', chainScene, '', rect(tx - 50, ty - 16, 100, 32, hot('tag') ? 'box-warn' : 'box', 16), text(tx, ty + 4, `1.4 ${st.tag === '1.4' ? '' : st.tag}`, 'dx-mono dx-small', 0, 'middle')));
    if (st.pull !== 'none') {
      const [qx, qy] = P.node;
      g.append(el('node', chainScene, '', rect(qx - 60, qy - 26, 120, 52, st.pull === 'refused' ? 'box-err' : 'box-ok'), text(qx, qy - 2, t(bi('узел', 'node')), 'dx-big', 0, 'middle'),
        text(qx, qy + 16, st.pull === 'refused' ? t(bi('слой отвергнут', 'layer rejected')) : 'ok', 'dx-small', 0, 'middle')));
    }
    if (st.fly) g.append(mover(st.fly.from, st.fly.to, v, envelope([st.fly.what], 'kill', 110)));
  },
  delta(_a, next) {
    const last = next[next.length - 1].state;
    if (last.pull === 'refused') return bi('Теперь узел отвергает подменённый слой: отпечаток не сходится.', 'Now the node rejects the swapped layer: the fingerprint does not match.');
    return last.sealed ? bi('Теперь ни один отпечаток не меняется: двигается только бирка.', 'Now no fingerprint changes: only the label moves.') : bi('Теперь изменение поднялось до имени образа, и подпись к нему не относится.', 'Now the change climbed to the image’s name, and the signature does not apply to it.');
  },
};
