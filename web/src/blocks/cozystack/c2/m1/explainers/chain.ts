// cozy.x.c2-package-chain — «Цепочка пакетов». The HelmReleases that the
// Cozystack operator creates on a fresh install stand as dominoes tied by the
// threads of their spec.dependsOn: a HelmRelease is installed only when every
// entry of its dependsOn is ready, and until then Flux keeps it Ready=False
// with «dependency '<namespace>/<name>' is not ready», naming the first entry
// of the list that is not ready. The learner drops one domino and sees which
// ones fall behind it, which one carries an error of its own, and in which
// order they stand up again after the fix.
//
// Facts (goldens stand-c2-2026-12-24/06, Cozystack 1.8.0, isp-full with OIDC):
// the dependsOn lists and every message of snapshots 1 and 2; Keycloak's
// database volume waiting for a storage class («no persistent volumes
// available for this claim and no storage class is set») and the Keycloak
// HelmRelease failing with «failed early due to stalled resources»; the order
// after the fix. The engine's variant default waits for networking and
// cert-manager only, oidc also for keycloak and keycloak-operator
// (packages/core/platform/sources/cozystack-engine.yaml), so with OIDC off no
// Keycloak HelmRelease exists (packages/core/platform/templates/bundles/system.yaml:310–317).
// A Package is Ready when the operator has created its HelmReleases
// (internal/operator/package_reconciler.go:434), not when they are installed.
// The gateway-api-crds break is snapshot 1: its chart source was not yet there.
// Keycloak's variant depends on cozystack.networking and cozystack.postgres-operator
// (packages/core/platform/sources/keycloak.yaml:14–16), and the postgres-operator
// variant on networking, prometheus-operator-crds and cert-manager
// (sources/postgres-operator.yaml:14–17); the Cozystack operator lists the
// components of those packages in the dependsOn of the keycloak HelmRelease
// (package_reconciler.go:599–652), so Keycloak installs after the CloudNativePG
// operator (v03-04 recheck, m1-2/3). cilium-networkpolicy and
// prometheus-operator-crds are not drawn.

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, line, path, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../../deep/explainers/kit';

export type St = 'none' | 'wait' | 'fail' | 'ready';
export interface Slot { st: St; msg: string }
export interface ChainState {
  nodes: Record<string, Slot>;
  /** The volume of Keycloak's database: waiting for a storage class, or bound. */
  pvc: 'none' | 'pending' | 'bound';
}

interface Spec { id: string; ns: string; name: string; deps: string[]; oidc?: boolean; label?: Bi }

/** In the order of their dependsOn lists in snapshot 2 (variant dependencies first for the engine components). */
export const NODES: Spec[] = [
  { id: 'gateway', ns: 'cozy-gateway-api', name: 'gateway-api-crds', deps: [] },
  { id: 'cilium', ns: 'cozy-cilium', name: 'cilium', deps: ['gateway'] },
  { id: 'kubeovn', ns: 'cozy-kubeovn', name: 'kubeovn', deps: ['cilium'] },
  { id: 'certmgr', ns: 'cozy-cert-manager', name: 'cert-manager-crds', deps: ['cilium'] },
  { id: 'pgop', ns: 'cozy-postgres-operator', name: 'postgres-operator', deps: ['cilium', 'kubeovn', 'certmgr'] },
  { id: 'keycloak', ns: 'cozy-keycloak', name: 'keycloak', deps: ['cilium', 'kubeovn', 'pgop'], oidc: true },
  { id: 'kcop', ns: 'cozy-keycloak', name: 'keycloak-operator', deps: ['keycloak'], oidc: true },
  { id: 'adcrd', ns: 'cozy-system', name: 'application-definition-crd', deps: ['cilium', 'kubeovn', 'certmgr', 'keycloak', 'kcop'] },
  { id: 'controller', ns: 'cozy-system', name: 'cozystack-controller', deps: ['adcrd', 'cilium', 'kubeovn', 'certmgr', 'keycloak', 'kcop'] },
  // A kind's package depends on cozystack.cozystack-engine (packages/core/platform/sources/postgres-application.yaml:14–18),
  // and the Cozystack operator lists every installed component of a dependency package in dependsOn
  // (internal/operator/package_reconciler.go:599–652): a `*-rd` waits for the whole engine, the console included
  // (review round 29.12.2026, m1-2/1). In snapshot 2 it names application-definition-crd, the first entry not ready.
  { id: 'rd', ns: 'cozy-system', name: 'postgres-rd', deps: ['cilium', 'adcrd', 'controller', 'api', 'dashboard'], label: bi('и ещё 28 HelmRelease *-rd', 'and 28 more *-rd HelmReleases') },
  { id: 'api', ns: 'cozy-system', name: 'cozystack-api', deps: ['controller', 'adcrd', 'cilium', 'kubeovn', 'certmgr', 'keycloak', 'kcop'] },
  { id: 'dashboard', ns: 'cozy-dashboard', name: 'dashboard', deps: ['api'] },
];
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
export const ref = (id: string) => `${byId[id].ns}/${byId[id].name}`;

const INSTALLING = "Running 'install' action with timeout of 10m0s";
const READY_MSG = (id: string) => `Helm install succeeded for release ${ref(id)}.v1`;
export const FAIL: Record<string, string> = {
  keycloak: "Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']",
  gateway: 'could not get Source object: ExternalArtifact.source.toolkit.fluxcd.io "cozystack-gateway-api-crds-default-gateway-api-crds" not found',
};
const ROOT: Record<string, string> = { 'no-sc': 'keycloak', artifact: 'gateway' };

/** The HelmReleases of this run: the Keycloak ones exist only with OIDC on. */
export const present = (oidc: boolean) => NODES.filter((n) => oidc || !n.oidc);
const depsOf = (n: Spec, oidc: boolean) => n.deps.filter((d) => oidc || !byId[d].oidc);

/** Flux names the first entry of dependsOn that is not ready. */
export function waitMsg(n: Spec, nodes: Record<string, Slot>, oidc: boolean): string | null {
  const d = depsOf(n, oidc).find((x) => nodes[x]?.st !== 'ready');
  return d ? `dependency '${ref(d)}' is not ready` : null;
}

const cap = (ru: string, en: string): Bi => bi(ru, en);
/** «6 костяшек», «2 костяшки», «1 костяшка». */
export const dominoesRu = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'костяшка' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'костяшки' : 'костяшек'}`;
/** The frame where the chain stopped (or the last one): a prediction reads the stop, not the run after a fix. */
const stopOf = (frames: Frame<any>[]) => (frames.find((f) => f.id === 'stall') ?? frames[frames.length - 1]).state as ChainState;

/** Captions of the waves of a clean install, by the HelmReleases that became ready. */
function waveCaption(ids: string[], oidc: boolean): Bi {
  const k = ids.join(',');
  if (k === 'gateway') return cap('Первым ставится HelmRelease `gateway-api-crds`, потому что его список `dependsOn` пуст и ждать ему некого. Как только он стал Ready, Flux проверяет тех, кто его ждал.', 'The first to install is `gateway-api-crds`: its `dependsOn` list is empty, so it waits for nobody. As soon as it is Ready, Flux checks the HelmReleases that were waiting for it.');
  if (k === 'cilium') return cap('Cilium ждал только `gateway-api-crds` и теперь ставится. За ним стоит почти вся платформа, потому что без сети подов не запустится ни один компонент.', 'Cilium waited only for `gateway-api-crds` and now installs. Almost the whole platform waits behind it, because no component starts without the pod network.');
  if (ids.includes('kubeovn')) return oidc
    ? cap('Kube-OVN и cert-manager ждали только Cilium и ставятся одновременно. Keycloak ждёт ещё оператор CloudNativePG, а тот ждёт сеть и cert-manager.', 'Kube-OVN and cert-manager waited only for Cilium and install at the same time. Keycloak also waits for the CloudNativePG operator, which waits for the network and cert-manager.')
    : cap('Kube-OVN и cert-manager ждали только Cilium и ставятся одновременно. Keycloak в этом варианте нет, поэтому движку больше ждать некого.', 'Kube-OVN and cert-manager waited only for Cilium and install at the same time. This variant has no Keycloak, so the engine waits for nobody else.');
  if (k === 'pgop') return cap('Оператор CloudNativePG ждал сеть и cert-manager и теперь ставится. Его ждёт Keycloak, потому что база Keycloak — кластер CloudNativePG, и без оператора её некому создать.', 'The CloudNativePG operator waited for the network and cert-manager and now installs. Keycloak waits for it, because Keycloak’s database is a CloudNativePG cluster, and without the operator nobody creates it.');
  if (k === 'pgop,adcrd') return cap('Оператор CloudNativePG и HelmRelease `application-definition-crd` ждали сеть и cert-manager и ставятся одновременно. Движок в этом варианте оператора CloudNativePG не ждёт, а `application-definition-crd` ставит CRD видов приложений.', 'The CloudNativePG operator and `application-definition-crd` waited for the network and cert-manager and install at the same time. In this variant the engine does not wait for the CloudNativePG operator, and `application-definition-crd` installs the CRDs of the application kinds.');
  if (k === 'keycloak') return cap('Keycloak поставился, потому что база получила том, поды запустились и HelmRelease стал Ready. Теперь Flux проверяет всех, кто ждал Keycloak.', 'Keycloak installed: its database got a volume, the pods started, and the HelmRelease became Ready. Now Flux checks every HelmRelease that was waiting for Keycloak.');
  if (k === 'kcop') return cap('Оператор Keycloak ждал сам Keycloak и теперь ставится. Последняя запись в списке `dependsOn` компонентов движка стала готовой.', 'The Keycloak operator waited for Keycloak itself and now installs. The last entry of the engine components’ `dependsOn` lists is ready.');
  if (k === 'adcrd') return cap('HelmRelease `application-definition-crd` ставит CRD видов приложений. Он ждал сеть, cert-manager и, при включённом входе через Keycloak, оба HelmRelease Keycloak.', '`application-definition-crd` installs the CRDs of the application kinds. It waited for the network, cert-manager and, with sign-in through Keycloak on, both Keycloak HelmReleases.');
  if (k === 'controller') return cap('`cozystack-controller` ждал CRD видов приложений и теперь ставится. За ним по очереди поставятся `cozystack-api` и консоль, и только потом виды каталога.', '`cozystack-controller` waited for the CRDs of the application kinds and now installs. `cozystack-api` and the console install after it in turn, and only then the catalog kinds.');
  if (k === 'api') return cap('`cozystack-api` ждал контроллер и теперь ставится. Группа `apps.cozystack.io` начинает отвечать на запросы, но видов в каталоге ещё нет: их ставят HelmRelease `*-rd`, а те ждут весь движок.', '`cozystack-api` waited for the controller and now installs. The `apps.cozystack.io` group starts answering requests, but the catalog has no kinds yet: the `*-rd` HelmReleases install them, and those wait for the whole engine.');
  if (k === 'dashboard') return cap('Консоль `dashboard` ждала `cozystack-api` и теперь ставится. Движок готов целиком, и HelmRelease `*-rd` больше некого ждать.', 'The console `dashboard` waited for `cozystack-api` and now installs. The engine is ready as a whole, and the `*-rd` HelmReleases have nobody left to wait for.');
  return cap('Последними ставятся двадцать девять HelmRelease `*-rd`, по одному на вид приложения, и каждый создаёт свой ApplicationDefinition. На платформе Cozystack 1.8.0 после этого ещё некоторое время ждёт `vm-disk-rd`: ему нужен CDI, которого на схеме нет.', 'The twenty-nine `*-rd` HelmReleases, one per application kind, install last, and each creates its ApplicationDefinition. On Cozystack 1.8.0 `vm-disk-rd` still waits for a while after that: it needs CDI, which is not on the diagram.');
}

export function chainRun(p: Params, broken: Set<string>): Frame<ChainState>[] {
  const oidc = p.oidc !== false;
  const brk = [...broken].find((b) => b in ROOT && (b !== 'no-sc' || oidc));
  const root = brk ? ROOT[brk] : undefined;
  // Only the storage classes are fixed by hand; the chart source appears by itself.
  const fixed = p.fixed === true && root === 'keycloak';
  const list = present(oidc);
  const out: Frame<ChainState>[] = [];
  const nodes: Record<string, Slot> = Object.fromEntries(list.map((n) => [n.id, { st: 'none' as St, msg: '' }]));
  let pvc: ChainState['pvc'] = oidc ? 'none' : 'none';
  const snap = (): ChainState => ({ nodes: Object.fromEntries(Object.entries(nodes).map(([k, v]) => [k, { ...v }])), pvc });
  const refresh = () => {
    for (const n of list) {
      const s = nodes[n.id];
      if (s.st === 'ready' || s.st === 'fail') continue;
      const m = waitMsg(n, nodes, oidc);
      nodes[n.id] = m ? { st: 'wait', msg: m } : { st: 'wait', msg: INSTALLING };
    }
  };
  const push = (id: string, caption: Bi, focus?: string, stop?: Frame<ChainState>['stop']) => out.push({ id, caption, ...(focus ? { focus } : {}), state: snap(), ...(stop ? { stop } : {}) });

  refresh();
  if (oidc) pvc = 'none';
  push('created', oidc
    ? cap('Оператор платформы применил пакет платформы, и оператор Cozystack создал по каждому компоненту HelmRelease с полем `dependsOn`. Пока ни один не готов, и каждая костяшка ждёт первую неготовую запись своего списка.', 'The platform operator applied the platform package, and the Cozystack operator created a HelmRelease with a `dependsOn` field for each component. None is ready yet, and every domino waits for the first entry of its list that is not ready.')
    : cap('Вход через Keycloak выключен, и движок стоит в варианте `default`. Оператор Cozystack создал HelmRelease без Keycloak, и в списках `dependsOn` движка остались только сеть и cert-manager.', 'Sign-in through Keycloak is off, and the engine runs the `default` variant. The Cozystack operator created the HelmReleases without Keycloak, and the engine’s `dependsOn` lists hold only the network and cert-manager.'), 'gateway');

  const failAt = (id: string) => {
    nodes[id] = { st: 'fail', msg: FAIL[id] };
    if (id === 'keycloak') pvc = 'pending';
  };
  // Waves: every HelmRelease whose dependsOn is all ready installs, unless it is the dropped domino.
  let stalled = false;
  const wave = () => {
    const ready = list.filter((n) => nodes[n.id].st === 'wait' && depsOf(n, oidc).every((d) => nodes[d].st === 'ready'));
    if (!ready.length) return null;
    const got: string[] = [];
    for (const n of ready) {
      if (n.id === root && !(fixed && stalled)) failAt(n.id);
      else { nodes[n.id] = { st: 'ready', msg: READY_MSG(n.id) }; got.push(n.id); }
    }
    if (oidc && got.includes('keycloak')) pvc = 'bound';
    refresh();
    return { ready: ready.map((n) => n.id), got };
  };

  for (let guard = 0; guard < 12; guard++) {
    const w = wave();
    if (!w) break;
    if (root && w.ready.includes(root) && nodes[root].st === 'fail') {
      const others = w.got;
      push(`fall-${root}`, root === 'keycloak'
        ? cap(`${others.length ? 'Остальные костяшки этой волны поставились, а' : 'Оператор CloudNativePG готов, а'} Keycloak не поставился. Его база просит том без класса хранения, класса по умолчанию нет, том не создаётся, и HelmRelease \`keycloak\` завершается ошибкой о собственных ресурсах.`, `${others.length ? 'The other dominoes of this wave installed, but' : 'The CloudNativePG operator is ready, but'} Keycloak did not. Its database asks for a volume without a storage class, there is no default class, the volume is not created, and the \`keycloak\` HelmRelease fails with an error about its own resources.`)
        : cap('HelmRelease `gateway-api-crds` не может получить чарт, потому что его источник ExternalArtifact ещё не создан. Сообщение говорит о собственной ошибке этой костяшки, а не о зависимости.', 'The `gateway-api-crds` HelmRelease cannot get its chart: its ExternalArtifact source has not been created yet. The message speaks of this domino’s own trouble, not of a dependency.'), root);
      // Everything behind the dropped domino settles into waiting.
      for (let g2 = 0; g2 < 12 && wave(); g2++);
      stalled = true;
      const waiting = list.filter((n) => nodes[n.id].st === 'wait').length;
      push('stall', root === 'keycloak'
        ? cap(`Keycloak ждут ${dominoesRu(waiting)} схемы и около сорока HelmRelease платформы. У каждой костяшки сообщение о зависимости, и только у \`keycloak\` своя ошибка: это корень цепочки.`, `${waiting} dominoes of the diagram and some forty HelmReleases of the platform wait for Keycloak. Each has a message about a dependency, and only \`keycloak\` has an error of its own: it is the root of the chain.`)
        : cap(`HelmRelease \`gateway-api-crds\` ждут все ${dominoesRu(waiting)} схемы, потому что его ждёт Cilium, а остальные ждут Cilium. Корнем цепочки остаётся единственная костяшка с собственной ошибкой.`, `All ${waiting} dominoes of the diagram wait for \`gateway-api-crds\`, because Cilium waits for it and the rest wait for Cilium. The root is the only domino with an error of its own.`),
      root, { tool: tool(snap(), oidc, root), note: root === 'keycloak'
        ? cap('Класса хранения по умолчанию нет, поэтому том базы Keycloak не создаётся, Keycloak не готов, а за ним ждут движок и все виды каталога. Узнают это по HelmRelease, у которого сообщение о своей ошибке, и по событию FailedBinding его тома.', 'No default storage class: the Keycloak database volume is not created, Keycloak is not ready, and the engine and every catalog kind wait behind it. You recognize it by the HelmRelease whose message is about its own error, and by the FailedBinding event of its volume.')
        : cap('Источник чарта `gateway-api-crds` не создан, поэтому HelmRelease не может получить чарт, и за ним ждёт вся платформа. На свежей установке это состояние длится секунды, пока оператор Cozystack создаёт источники.', 'The chart source of `gateway-api-crds` has not been created: the HelmRelease cannot get its chart, and the whole platform waits behind it. On a fresh install this state lasts seconds while the Cozystack operator creates the sources.') });
      if (!fixed) return out;
      // The fix: the root installs, and the chain stands up wave by wave.
      {
        pvc = 'bound';
        nodes.keycloak = { st: 'wait', msg: INSTALLING };
        push('fix', cap('Оператор платформы создал классы хранения `local` (по умолчанию) и `replicated`, как велит шаг 3 инструкции по установке. Том `keycloak-db-1` получил класс и стал Bound, и Keycloak ставится заново.', 'The platform operator created the storage classes `local` (default) and `replicated`, as step 3 of the install guide says. The `keycloak-db-1` volume got a class and became Bound, and Keycloak installs again.'), 'keycloak');
      }
      continue;
    }
    push(`w-${w.got.join('-')}`, waveCaption(w.got, oidc), w.got[0]);
  }
  return out;
}

/** What `kubectl get hr -A | grep -v True` and the volume events show at the stop. */
function tool(s: ChainState, oidc: boolean, root: string): string {
  const rows = present(oidc).filter((n) => s.nodes[n.id].st !== 'ready').map((n) => `${n.ns.padEnd(19)} ${n.name.padEnd(27)} False   ${s.nodes[n.id].msg}`);
  const head = `$ kubectl get hr -A | grep -v True\n${'NAMESPACE'.padEnd(19)} ${'NAME'.padEnd(27)} READY   STATUS\n${rows.join('\n')}`;
  return root === 'keycloak'
    ? `${head}\n\n$ kubectl get events -n cozy-keycloak | grep keycloak-db-1\nNormal    FailedBinding   keycloak-db-1   no persistent volumes available for this claim and no storage class is set`
    : head;
}

// ── drawing ──

const W = 190, H = 66;
const POS: Record<string, Pt> = {
  gateway: [20, 34], cilium: [235, 34], kubeovn: [450, 34], certmgr: [665, 34],
  pgop: [20, 158], keycloak: [235, 158], kcop: [450, 158],
  adcrd: [20, 282], controller: [235, 282], api: [450, 282], dashboard: [665, 282],
  rd: [665, 400],
};
/** The threads drawn: one per dependency the eye needs (the full lists are in the cards). */
const THREADS: [string, string][] = [['gateway', 'cilium'], ['cilium', 'kubeovn'], ['cilium', 'certmgr'], ['certmgr', 'pgop'], ['pgop', 'keycloak'], ['keycloak', 'kcop'], ['kcop', 'adcrd'], ['certmgr', 'adcrd'], ['adcrd', 'controller'], ['controller', 'api'], ['api', 'dashboard'], ['dashboard', 'rd']];
/** Threads that would cross other dominoes go round them (СХЕ-4/3: cert-manager-crds → application-definition-crd ran behind Keycloak). */
// cert-manager-crds → postgres-operator runs above the middle row, and cert-manager-crds → application-definition-crd
// goes round the operator on the left.
const ROUTES: Record<string, string> = { 'certmgr>pgop': 'M 760 100 V 128 H 115 V 158', 'certmgr>adcrd': 'M 760 100 V 140 H 8 V 315 H 20' };

const short = (s: Slot): Bi => {
  if (s.st === 'ready') return bi('Ready', 'Ready');
  if (s.st === 'fail') return bi('своя ошибка', 'own error');
  const m = /dependency '[^/]+\/([^']+)'/.exec(s.msg);
  return m ? bi(`ждёт ${m[1]}`, `waits for ${m[1]}`) : bi('ставится', 'installing');
};

/** A thread's style says what the dependency does to the domino behind it; the legend has the same four. */
export function threadCls(s: ChainState, a: string, b: string): string {
  if (s.nodes[b].st === 'ready') return 'wire';
  if (s.nodes[a].st === 'fail') return 'wire-err';
  return s.nodes[a].st === 'ready' ? 'wire-dash' : 'wire-thin';
}

function draw(g: SVGGElement, f: Frame<ChainState>, v: { p: Params }) {
  const s = f.state;
  const oidc = v.p.oidc !== false;
  const add = (x: SVGElement) => g.append(x);
  for (const [a, b] of THREADS) {
    if (!s.nodes[a] || !s.nodes[b]) {
      // With OIDC off the engine hangs on cert-manager directly.
      continue;
    }
    const [ax, ay] = POS[a], [bx, by] = POS[b];
    const from: Pt = ay === by ? [ax + W, ay + H / 2] : [ax + W / 2, ay + H];
    const to: Pt = ay === by ? [bx, by + H / 2] : [bx + W / 2, by];
    add(ROUTES[`${a}>${b}`] ? path(ROUTES[`${a}>${b}`], threadCls(s, a, b)) : line(from, to, threadCls(s, a, b)));
  }
  for (const n of NODES) {
    const slot = s.nodes[n.id];
    const [x, y] = POS[n.id];
    if (!slot) {
      g.append(el(n.id, scene, 'pale', rect(x, y, W, H, 'box', 4), text(x + W / 2, y + 26, n.name, 'dx-mono dx-small', 0, 'middle'), text(x + W / 2, y + 44, t(bi('нет в варианте default', 'not in the default variant')), 'dx-small dx-muted', 0, 'middle')));
      continue;
    }
    const cls = slot.st === 'ready' ? 'box box-ok' : slot.st === 'fail' ? 'box box-err' : 'box box-warn';
    const body = rect(x, y, W, H, cls, 4);
    // A waiting domino leans: it fell because something before it is not standing.
    if (slot.st === 'wait' && /dependency/.test(slot.msg)) body.setAttribute('transform', `rotate(-7 ${x} ${y + H})`);
    const st = short(slot);
    g.append(el(n.id, scene, f.focus === n.id ? 'dx-pop' : '', body,
      text(x + 10, y + 20, n.name, 'dx-mono dx-small'),
      text(x + 10, y + 36, n.ns, 'dx-small dx-muted'),
      text(x + 10, y + 54, t(st), slot.st === 'fail' ? 'dx-small dx-errt' : slot.st === 'ready' ? 'dx-small dx-okt' : 'dx-small'),
      n.label ? text(x + 10, y + H + 16, t(n.label), 'dx-small dx-muted') : null));
  }
  if (oidc) {
    const [x, y] = POS.kcop;
    const pv = s.pvc === 'pending' ? bi('том keycloak-db-1: Pending, нет класса хранения', 'volume keycloak-db-1: Pending, no storage class') : s.pvc === 'bound' ? bi('том keycloak-db-1: Bound, класс local', 'volume keycloak-db-1: Bound, class local') : bi('том keycloak-db-1 ещё не заказан', 'volume keycloak-db-1 not claimed yet');
    // The kit wraps by signs, not pixels: 24 signs of the small type fit the 170 pixels inside the frame,
    // and the frame is tall enough for three lines (v07 Н-3: «хранения» ran past the frame and the canvas).
    g.append(el('pvc', scene, '', rect(x + W + 25, y + 4, 190, 80, s.pvc === 'pending' ? 'box box-err' : 'box box-ns', 4), text(x + W + 35, y + 22, 'PVC keycloak-db-1', 'dx-mono dx-small'), text(x + W + 35, y + 40, t(pv), s.pvc === 'pending' ? 'dx-small dx-errt' : 'dx-small dx-muted', 24)));
  }
}

const card = (id: string, what: Bi, extra?: Bi) => ({
  title: byId[id].name,
  what,
  who: extra ?? bi(`HelmRelease создал оператор Cozystack из пакета платформы, а ставит его контроллер Helm из Flux. Полный список dependsOn виден в его поле \`spec.dependsOn\`.`, 'The Cozystack operator created the HelmRelease from a platform package, and Flux’s Helm controller installs it. The full dependsOn list is in its `spec.dependsOn` field.'),
  see: `kubectl get hr -n ${byId[id].ns} ${byId[id].name} -o jsonpath='{.spec.dependsOn}'`,
});

export const chainScene: Scene<ChainState> = {
  id: 'cozy.x.c2-package-chain',
  title: bi('Цепочка пакетов', 'The package chain'),
  summary: bi(
    'Костяшки домино изображают HelmRelease свежей установки, а нити между ними — записи dependsOn. Зелёная костяшка стоит, то есть HelmRelease готов; жёлтая наклонилась и ждёт ту, что перед ней; красная упала сама и пишет собственную ошибку. Под схемой видно, что в этот момент покажет `kubectl get hr -A | grep -v True`.',
    'The dominoes are the HelmReleases of a fresh install, the threads between them are dependsOn entries. A green domino stands, so the HelmRelease is ready; a yellow one leans and waits for the one before it; a red one fell by itself and reports its own error. Under the diagram is what `kubectl get hr -A | grep -v True` shows at that moment.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('Зелёная: HelmRelease готов', 'Green: the HelmRelease is ready') },
    { cls: 'sw-warn', text: bi('Жёлтая, наклонённая: ждёт зависимость, сообщение dependency … is not ready', 'Yellow, leaning: waits for a dependency, message dependency … is not ready') },
    { cls: 'sw-err', text: bi('Красная: собственная ошибка, корень цепочки', 'Red: its own error, the root of the chain') },
    { cls: 'sw-x2-wire', text: bi('Тёмная нить: запись dependsOn готова, и костяшка за ней стоит', 'Dark thread: the dependsOn entry is ready, and the domino behind it stands') },
    { cls: 'sw-x2-wire-dash', text: bi('Серый пунктир: запись готова, а костяшка за ней ставится или ждёт другие записи', 'Gray dashed thread: the entry is ready, and the domino behind it installs or waits for other entries') },
    { cls: 'sw-x2-wire-thin', text: bi('Светлая нить: запись ещё не готова, и костяшка за ней ждёт', 'Light thread: the entry is not ready yet, and the domino behind it waits') },
    { cls: 'sw-x2-wire-err', text: bi('Красный пунктир: запись не готова из-за собственной ошибки', 'Red dashed thread: the entry is not ready because of its own error') },
  ],
  knobs: [
    { id: 'oidc', label: bi('Вход через Keycloak включён (authentication.oidc.enabled)', 'Sign-in through Keycloak is on (authentication.oidc.enabled)'), kind: 'toggle', default: true, group: bi('Пакет платформы', 'The platform package') },
    { id: 'fixed', label: bi('Причина устранена', 'The cause is fixed'), kind: 'toggle', default: false, hidden: true },
  ],
  breaks: [
    { id: 'no-sc', label: bi('Нет класса хранения по умолчанию: том базы Keycloak не создаётся', 'No default storage class: the Keycloak database volume is not created'), when: (p) => p.oidc !== false },
    { id: 'artifact', label: bi('Источник чарта gateway-api-crds ещё не создан', 'The chart source of gateway-api-crds has not been created yet') },
  ],
  exclusiveBreaks: bi('ничего не сломано', 'nothing broken'),
  actions: [
    { id: 'fix-sc', label: bi('Создать классы хранения local и replicated', 'Create the storage classes local and replicated'), apply: (p) => ({ ...p, fixed: true }), when: (p) => p.fixed !== true && p.oidc !== false },
  ],
  asks: [
    {
      // The question asks for what shows only once the chain stops: at the question the drawing and the kubectl output
      // already showed the old answer, `cozystack-api` waiting for the controller (review round 29.12.2026, СХЕ-6/1).
      id: 'keycloak-msg',
      prompt: bi('Класса хранения по умолчанию нет, и том базы Keycloak не создаётся. Что напишет в STATUS сам HelmRelease `keycloak`, когда цепочка остановится?', 'There is no default storage class, and the Keycloak database volume is not created. What will the `keycloak` HelmRelease itself write in STATUS once the chain stops?'),
      options: [
        { id: 'own', text: bi('Helm upgrade failed … failed early due to stalled resources', 'Helm upgrade failed … failed early due to stalled resources') },
        { id: 'pvc', text: bi('no persistent volumes available for this claim and no storage class is set', 'no persistent volumes available for this claim and no storage class is set') },
        { id: 'dep', text: bi("dependency 'cozy-cilium/cilium' is not ready", "dependency 'cozy-cilium/cilium' is not ready") },
        { id: 'ready', text: bi('Helm install succeeded, потому что том нужен базе, а не HelmRelease', 'Helm install succeeded, because the volume is needed by the database, not by the HelmRelease') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'no-sc' && c.on && p.oidc !== false,
      resolve: (frames) => {
        const m = stopOf(frames).nodes.keycloak?.msg ?? '';
        return /stalled resources/.test(m) ? 'own' : /dependency/.test(m) ? 'dep' : /no storage class/.test(m) ? 'pvc' : 'ready';
      },
      why: bi('HelmRelease говорит о своих ресурсах: StatefulSet Keycloak не запускается без базы, и Helm пишет «failed early due to stalled resources». Причину, отсутствие класса хранения, называет только событие FailedBinding тома. Костяшки за Keycloak называют первую неготовую запись своего dependsOn, и у `cozystack-api` это `cozystack-controller`, поэтому корень ищут по собственной ошибке, а не по ожиданию.', 'The HelmRelease speaks of its own resources: Keycloak’s StatefulSet does not start without its database, and Helm writes “failed early due to stalled resources”. The cause, the missing storage class, is named only by the FailedBinding event of the volume. The dominoes behind Keycloak name the first entry of their dependsOn that is not ready, and for `cozystack-api` that is `cozystack-controller`, so you find the root by its own error, not by what it waits for.'),
    },
    {
      id: 'artifact-count',
      prompt: bi('Источник чарта `gateway-api-crds` ещё не создан. Сколько HelmRelease этой схемы установится, пока его нет?', 'The chart source of `gateway-api-crds` has not been created yet. How many HelmReleases of this diagram install while it is missing?'),
      options: [
        { id: 'none', text: bi('Ни одного', 'None') },
        { id: 'all-but', text: bi('Все, кроме самой `gateway-api-crds`', 'All except `gateway-api-crds` itself') },
        { id: 'net', text: bi('Только те, что не связаны с сетью: движок и виды каталога', 'Only those unrelated to the network: the engine and the catalog kinds') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'artifact' && c.on,
      resolve: (frames) => {
        const s = stopOf(frames);
        const n = Object.values(s.nodes).filter((x) => x.st === 'ready').length;
        return n === 0 ? 'none' : n === Object.keys(s.nodes).length - 1 ? 'all-but' : 'net';
      },
      why: bi('Cilium ждёт `gateway-api-crds`, а все остальные костяшки ждут Cilium прямо или через других. Поэтому одна костяшка в начале цепочки задерживает всю платформу.', 'Cilium waits for `gateway-api-crds`, and every other domino waits for Cilium, directly or through others. So one domino at the start of the chain holds up the whole platform.'),
    },
    {
      id: 'oidc-off',
      prompt: bi('Вход через Keycloak выключили, и движок перешёл на вариант `default`. Будет ли HelmRelease `application-definition-crd` ждать Keycloak?', 'Sign-in through Keycloak was switched off, and the engine moved to the `default` variant. Will the `application-definition-crd` HelmRelease wait for Keycloak?'),
      options: [
        { id: 'no', text: bi('Нет: в варианте default движок ждёт только сеть и cert-manager', 'No: in the default variant the engine waits only for the network and cert-manager') },
        { id: 'yes', text: bi('Да: CRD видов приложений всегда ждут Keycloak', 'Yes: the CRDs of the application kinds always wait for Keycloak') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'oidc' && c.value === false,
      resolve: (frames) => ((frames[frames.length - 1].state as ChainState).nodes.keycloak ? 'yes' : 'no'),
      why: bi('Зависимости пакета задаёт его вариант. В варианте `default` движок зависит от `cozystack.networking` и `cozystack.cert-manager`, и Keycloak на такой платформе не ставится вовсе.', 'A package’s dependencies come from its variant. In the `default` variant the engine depends on `cozystack.networking` and `cozystack.cert-manager`, and Keycloak is not installed on such a platform at all.'),
    },
  ],
  cards: {
    gateway: card('gateway', bi('HelmRelease `gateway-api-crds` ставит CRD Gateway API. Его список `dependsOn` пуст, поэтому с него начинается установка. На свежей установке он несколько секунд ждёт свой источник чарта ExternalArtifact.', '`gateway-api-crds` installs the Gateway API CRDs. Its `dependsOn` list is empty, and the install starts with it. On a fresh install it waits a few seconds for its ExternalArtifact chart source.')),
    cilium: card('cilium', bi('HelmRelease `cilium` ставит сеть подов Cilium из пакета `cozystack.networking`. Его ждёт почти каждый HelmRelease платформы, поэтому, пока он не готов, сообщение `dependency \'cozy-cilium/cilium\' is not ready` стоит у десятков релизов.', 'The Cilium pod network from the `cozystack.networking` package. Almost every HelmRelease of the platform waits for it, so while it is not ready the message `dependency \'cozy-cilium/cilium\' is not ready` sits on dozens of releases.')),
    kubeovn: card('kubeovn', bi('HelmRelease `kubeovn` ставит Kube-OVN, вторую половину сети `kubeovn-cilium`, и ждёт Cilium.', '`kubeovn` installs Kube-OVN, the second half of the `kubeovn-cilium` network, and waits for Cilium.')),
    certmgr: card('certmgr', bi('Пакет `cozystack.cert-manager` ставится тремя HelmRelease: первый ставит CRD, второй — сам cert-manager, третий — его издателей сертификатов (Issuer). Движок ждёт все три.', 'The first of the three HelmReleases of the `cozystack.cert-manager` package: the CRDs, then cert-manager itself and its issuers. The engine waits for all three.')),
    pgop: card('pgop', bi('HelmRelease `postgres-operator` ставит оператор CloudNativePG из пакета `cozystack.postgres-operator`. Пакет зависит от сети, CRD Prometheus и cert-manager, а его ждёт Keycloak, потому что база Keycloak — кластер CloudNativePG.', '`postgres-operator` installs the CloudNativePG operator from the `cozystack.postgres-operator` package. The package depends on the network, the Prometheus CRDs and cert-manager, and Keycloak waits for it, because Keycloak’s database is a CloudNativePG cluster.')),
    keycloak: card('keycloak', bi('HelmRelease `keycloak` ставит Keycloak из пакета `cozystack.keycloak`, который зависит от сети и от оператора CloudNativePG. База данных Keycloak — кластер CloudNativePG `keycloak-db`, которому нужен том. Пока базы нет, поды Keycloak перезапускаются, и HelmRelease завершается ошибкой о собственных ресурсах.', '`keycloak` installs Keycloak from the `cozystack.keycloak` package, which depends on the network and the CloudNativePG operator. Its database is the CloudNativePG cluster `keycloak-db`, which needs a volume. While there is no database the Keycloak pods restart, and the HelmRelease fails with an error about its own resources.')),
    kcop: card('kcop', bi('HelmRelease `keycloak-operator` ставит оператор EDP Keycloak, который заводит группы и пользователей Keycloak по объектам Kubernetes. Этот HelmRelease ждёт сам Keycloak.', 'The EDP Keycloak operator, which creates Keycloak groups and users from Kubernetes objects. It waits for Keycloak itself.')),
    adcrd: card('adcrd', bi('HelmRelease `application-definition-crd` ставит CRD видов приложений каталога. При включённом входе через Keycloak в его `dependsOn` восемь записей: Cilium и его сетевые политики, Kube-OVN, три HelmRelease cert-manager и два HelmRelease Keycloak.', 'The CRDs of the catalog’s application kinds. With sign-in through Keycloak on, its `dependsOn` has eight entries: Cilium and its network policies, Kube-OVN, the three cert-manager HelmReleases and the two Keycloak ones.')),
    controller: card('controller', bi('`cozystack-controller`, контроллер платформы: он считает пулы квот тенантов, следит за состоянием приложений и ведёт другие служебные объекты платформы. Он ждёт CRD видов приложений.', '`cozystack-controller`, the platform’s controller: it computes tenants’ quota pools, watches the state of applications and manages other service objects of the platform. It waits for the CRDs of the application kinds.')),
    rd: card('rd', bi('Двадцать девять HelmRelease `*-rd`, по одному на вид приложения, например `postgres-rd` и `tenant-rd`. Пакет каждого вида зависит от пакета движка, поэтому в `dependsOn` каждого `*-rd` стоят все компоненты движка, включая консоль. Каждый ставит свой ApplicationDefinition, и пока они не готовы, в каталоге нет ни одного вида.', 'Twenty-nine `*-rd` HelmReleases, one per application kind: `postgres-rd`, `tenant-rd` and the others. Each kind’s package depends on the engine package, so the `dependsOn` of every `*-rd` lists all the engine components, the console included. Each installs its ApplicationDefinition, and until they are ready the catalog has no kind at all.')),
    api: card('api', bi('`cozystack-api` обслуживает группу `apps.cozystack.io`. Когда он ставится, видов в каталоге ещё нет: их приносят HelmRelease `*-rd`, которые ждут его и консоль. В его `dependsOn` первым стоит контроллер, поэтому при любой ошибке ниже по цепочке он пишет о контроллере.', '`cozystack-api` serves the `apps.cozystack.io` group. When it installs, the catalog has no kinds yet: the `*-rd` HelmReleases bring them, and they wait for it and for the console. The controller is first in its `dependsOn`, so whatever breaks further down the chain, it reports the controller.')),
    dashboard: card('dashboard', bi('Консоль Cozystack ждёт `cozystack-api` и ставится последней из компонентов движка, а за ней ставятся виды каталога.', 'The Cozystack console. It waits for `cozystack-api` and installs last of the engine components, and the catalog kinds install after it.')),
    pvc: { title: 'PVC keycloak-db-1', what: bi('Заявка на том для первого экземпляра базы Keycloak. В ней не указан класс хранения, поэтому без класса по умолчанию Kubernetes не может её выполнить и пишет событие FailedBinding.', 'The volume claim of the first instance of Keycloak’s database. It names no storage class, so without a default class Kubernetes cannot fulfill it and writes a FailedBinding event.'), who: bi('Заявку создаёт оператор CloudNativePG по кластеру `keycloak-db`, а классы хранения оператор платформы создаёт на шаге 3 установки.', 'The CloudNativePG operator creates the claim from the `keycloak-db` cluster, and the platform operator creates the storage classes in step 3 of the install.'), see: 'kubectl get pvc,events -n cozy-keycloak' },
  },
  size: () => ({ w: 880, h: 500 }),
  jump(c, frames) {
    if (c.kind === 'action') { const i = frames.findIndex((f) => f.id === 'fix'); return i >= 0 ? i : undefined; }
    const stop = frames.findIndex((f) => f.id === 'stall');
    return stop >= 0 ? stop : frames.length - 1;
  },
  done: bi('Все HelmRelease цепочки готовы. Уроните костяшку в разделе «Сломать» или выключите вход через Keycloak и сравните списки зависимостей.', 'The whole chain stands. Drop a domino under “Break it” or switch sign-in through Keycloak off and compare the dependency lists.'),
  doneFor(frames) {
    const last = frames[frames.length - 1].state;
    const bad = Object.entries(last.nodes).find(([, x]) => x.st === 'fail');
    if (bad) return { ok: false, text: bad[0] === 'keycloak'
      ? bi('Цепочку задерживает Keycloak: он не готов, и все, кто за ним, ждут. Нажмите «Создать классы хранения local и replicated» и посмотрите, в каком порядке встанут костяшки.', 'Keycloak holds up the chain. Press “Create the storage classes local and replicated” and watch the order in which the dominoes stand up.')
      : bi('Цепочку задерживает `gateway-api-crds`: его источник чарта ещё не создан. Снимите эту поломку в разделе «Сломать»: на свежей установке источник чарта появляется за несколько секунд.', '`gateway-api-crds` holds up the chain. Turn this break off under “Break it”: on a fresh install the chart source appears within seconds.') };
    return null;
  },
  cardUnderStage: true,
  scrollOnPhone: true,
  run: chainRun,
  draw: (g, f, v) => draw(g, f, v),
  below(f, p) {
    const oidc = p.oidc !== false;
    const rows = present(oidc).filter((n) => f.state.nodes[n.id] && f.state.nodes[n.id].st !== 'ready');
    const lines = [`$ kubectl get hr -A | grep -v True`, `${'NAMESPACE'.padEnd(19)} ${'NAME'.padEnd(27)} READY   STATUS`, ...rows.map((n) => `${n.ns.padEnd(19)} ${n.name.padEnd(27)} ${f.state.nodes[n.id].st === 'wait' && f.state.nodes[n.id].msg === INSTALLING ? 'Unknown' : 'False  '} ${f.state.nodes[n.id].msg}`)];
    return h('div.dx-below', {}, h('h3', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))), h('pre.dx-term.dx-wrap.x2-cols', {}, lines.join('\n')));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    const fail = Object.entries(last.nodes).find(([, x]) => x.st === 'fail');
    if (c.kind === 'action') return bi('Причина устранена, и костяшки встают в том же порядке, в каком их связывают нити `dependsOn`.', 'The cause is fixed, and the dominoes stand up in the order the `dependsOn` threads link them.');
    if (fail) return bi(`Теперь корень цепочки — \`${byId[fail[0]].name}\`, а все костяшки за ним ждут.`, `Now the root of the chain is \`${byId[fail[0]].name}\`, and every domino behind it waits.`);
    if (c.kind === 'param' && c.id === 'oidc') return last.nodes.keycloak ? bi('Теперь движок в варианте `oidc` и ждёт оба HelmRelease Keycloak.', 'Now the engine runs the `oidc` variant and waits for both Keycloak HelmReleases.') : bi('Теперь движок в варианте `default`, и Keycloak в цепочке нет.', 'Now the engine runs the `default` variant, and Keycloak is not in the chain.');
    return bi('Теперь все HelmRelease цепочки становятся готовыми.', 'Now every HelmRelease of the chain becomes ready.');
  },
};

const scene = chainScene;
