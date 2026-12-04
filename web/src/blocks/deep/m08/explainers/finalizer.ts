// deep.finalizer-gate — deleting a Website that has a record outside the
// cluster. A finalizer is a latch on the object: the delete request only
// stamps deletionTimestamp, the operator sees it, removes the DNS record
// and opens its latch, and only then the server deletes the object and the
// garbage collector takes the owned Deployment. Without the finalizer the
// record outlives the site. With the operator stopped the object, or its
// whole namespace, stays Terminating; the messages are those of
// kube-apiserver and kube-controller-manager 1.37.2 (module-08/real/).

import { bi, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, line, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

interface S {
  site: 'live' | 'deleting' | 'gone';
  deploy: 'live' | 'gone';
  record: 'live' | 'gone' | 'orphan';
  latch: boolean;
  ns: 'live' | 'terminating' | 'gone';
  opDown: boolean;
  fly: { what: string; from: 'you' | 'api' | 'op'; to: 'api' | 'op' | 'zone' | 'site' } | null;
}

export interface GateOutcome { recordLeft: boolean; stuck: boolean; siteGone: boolean }

export function gateOutcome(p: Params, broken: Set<string>): GateOutcome {
  const f = run(p, broken);
  const last = f[f.length - 1].state;
  return { recordLeft: last.record !== 'gone', stuck: last.site === 'deleting', siteGone: last.site === 'gone' };
}

const NS_STUCK = `$ kubectl get ns shop -o jsonpath='{range .status.conditions[*]}{.type}: {.message}{"\\n"}{end}'
NamespaceContentRemaining: Some resources are remaining: websites.web.example.com has 1 resource instances
NamespaceFinalizersRemaining: Some content in the namespace has finalizers remaining: web.example.com/dns-record in 1 resource instances`;

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const latch = !!p.finalizer;
  const whole = p.scope === 'namespace';
  const frames: Frame<S>[] = [];
  let st: S = { site: 'live', deploy: 'live', record: 'live', latch, ns: 'live', opDown: broken.has('down'), fly: null };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, stop });
  };
  push('start', latch
    ? bi('В пространстве имён shop записан Website blog. Оператор создал ему Deployment и запись blog.example.com в зоне DNS вне кластера, а на сам Website повесил свой finalizer.', 'Website blog is in the namespace shop. The operator created a Deployment for it and the record blog.example.com in the DNS zone outside the cluster, and put its finalizer on the Website itself.')
    : bi('В пространстве имён shop записан Website blog. Оператор создал ему Deployment и запись blog.example.com в зоне DNS вне кластера, но finalizer на Website не ставит.', 'Website blog is in the namespace shop. The operator created a Deployment for it and the record blog.example.com in the DNS zone outside the cluster, but sets no finalizer on the Website.'),
  'site', {});
  push('delete', whole
    ? bi('Вы удаляете всё пространство имён shop. Контроллер пространств имён помечает его Terminating и начинает удалять всё, что в нём лежит, в том числе Website blog.', 'You delete the whole namespace shop. The namespace controller marks it Terminating and starts deleting everything in it, including Website blog.')
    : bi('Вы удаляете Website blog командой kubectl delete. Запрос уходит на API-сервер.', 'You delete Website blog with kubectl delete. The request goes to the API server.'),
  whole ? 'ns' : 'api', { fly: { what: 'DELETE', from: 'you', to: 'api' }, ns: whole ? 'terminating' : 'live' });
  if (!latch) {
    push('gone-at-once', bi('На Website нет ни одного finalizer, и сервер удаляет объект сразу. Оператор получает событие DELETED, но объекта уже нет: ни прочитать домен, ни что-то сделать перед удалением он не успевает.', 'The Website has no finalizer, so the server deletes the object at once. The operator gets the DELETED event, but the object is already gone: it has no chance to read the domain or act before the delete.'), 'site', { site: 'gone', fly: { what: 'DELETED', from: 'api', to: 'op' } });
    push('gc', bi('Сборщик мусора видит, что у Deployment blog больше нет владельца, и удаляет его. Внутри кластера всё чисто.', 'The garbage collector sees that Deployment blog has no owner any more and deletes it. Inside the cluster everything is clean.'), 'deploy', { deploy: 'gone', fly: null, ns: whole ? 'gone' : 'live' });
    push('orphan', bi('А запись blog.example.com в зоне DNS осталась: сборщик мусора о ней не знает, а оператор не знает, что её надо убрать. Домен указывает на сайт, которого нет.', 'But the record blog.example.com in the DNS zone is still there: the garbage collector does not know about it, and the operator does not know it must be removed. The domain points to a site that does not exist.'), 'zone', { record: 'orphan' });
    return frames;
  }
  push('stamp', bi('На Website стоит finalizer, поэтому сервер объект не удаляет. Он только ставит deletionTimestamp и рассылает событие MODIFIED: объект виден, но помечен к удалению, и новых finalizer на него повесить уже нельзя.', 'The Website carries a finalizer, so the server does not delete the object. It only stamps deletionTimestamp and sends a MODIFIED event: the object is visible but marked for deletion, and no new finalizers can be added to it.'), 'site', { site: 'deleting', fly: { what: 'MODIFIED', from: 'api', to: 'op' } });
  if (broken.has('down')) {
    push('wait', whole
      ? bi('Оператор остановлен, и снять finalizer некому. Website остаётся с deletionTimestamp, а пространство имён shop застряло в Terminating: всё остальное из него удалено, а Website удалить нельзя.', 'The operator is stopped, and nobody can remove the finalizer. The Website stays with deletionTimestamp, and the namespace shop is stuck in Terminating: everything else in it has been deleted, but the Website cannot be.')
      : bi('Оператор остановлен, и снять finalizer некому. Website остаётся с deletionTimestamp сколько угодно долго, а kubectl delete без --wait=false ждёт вместе с ним.', 'The operator is stopped, and nobody can remove the finalizer. The Website stays with deletionTimestamp for as long as it takes, and kubectl delete without --wait=false waits with it.'),
    'site', { fly: null }, {
      tool: whole ? NS_STUCK : `$ kubectl get website blog -o jsonpath='{.metadata.deletionTimestamp} {.metadata.finalizers}'\n2026-12-03T10:00:00Z ["web.example.com/dns-record"]`,
      note: bi('Правильный выход — запустить оператор, и он доделает уборку сам. Снять finalizer руками командой kubectl patch можно, но тогда запись DNS останется, и убирать её придётся тоже руками.', 'The right way out is to start the operator, and it finishes the cleanup itself. You can remove the finalizer by hand with kubectl patch, but then the DNS record stays, and you have to remove it by hand too.'),
    });
    return frames;
  }
  push('clean', bi('Оператор получил ключ, прочитал Website и увидел deletionTimestamp. Домен ещё записан в spec, и оператор удаляет запись blog.example.com у провайдера DNS.', 'The operator got the key, read the Website and saw deletionTimestamp. The domain is still in spec, and the operator removes the record blog.example.com at the DNS provider.'), 'zone', { fly: { what: 'DELETE blog.example.com', from: 'op', to: 'zone' }, record: 'gone' });
  push('lift', bi('Запись убрана, и оператор снимает свой finalizer одной записью в Website. Список finalizers опустел.', 'The record is gone, and the operator removes its finalizer with one write to the Website. The finalizers list is empty.'), 'site', { fly: { what: 'finalizers: []', from: 'op', to: 'site' }, latch: false });
  push('gone', bi('Как только у объекта с deletionTimestamp не осталось finalizer, сервер удаляет его окончательно.', 'As soon as an object with deletionTimestamp has no finalizers left, the server deletes it for good.'), 'site', { fly: null, site: 'gone' });
  push('gc', whole
    ? bi('Сборщик мусора удаляет осиротевший Deployment, пространство имён опустело, и контроллер удаляет и его. Ни в кластере, ни снаружи ничего не осталось.', 'The garbage collector deletes the orphaned Deployment, the namespace is empty, and the controller deletes it too. Nothing is left either in the cluster or outside it.')
    : bi('Сборщик мусора удаляет осиротевший Deployment. Ни в кластере, ни снаружи от сайта ничего не осталось.', 'The garbage collector deletes the orphaned Deployment. Nothing of the site is left either in the cluster or outside it.'),
  'deploy', { deploy: 'gone', ns: whole ? 'gone' : 'live' });
  return frames;
}

const POS = (n: boolean): Record<'you' | 'api' | 'op' | 'zone' | 'site' | 'deploy', Pt> => (n
  ? { you: [80, 40], api: [270, 40], site: [190, 190], deploy: [190, 290], op: [100, 420], zone: [280, 420] }
  : { you: [70, 60], api: [260, 60], site: [250, 200], deploy: [250, 300], op: [600, 110], zone: [600, 290] });

export const finalizerScene: Scene<S> = {
  id: 'deep.finalizer-gate',
  title: bi('Finalizer: защёлка на удалении', 'A finalizer: a latch on deletion'),
  summary: bi(
    'В рамке — пространство имён shop с Website blog и его Deployment. Справа оператор и зона DNS вне кластера, где лежит запись сайта. Finalizer нарисован защёлкой на Website: пока она закрыта, сервер объект не удаляет. Удалите Website и проследите, что делает оператор, прежде чем защёлка откроется.',
    'The frame is the namespace shop with Website blog and its Deployment. On the right are the operator and the DNS zone outside the cluster, which holds the site’s record. The finalizer is drawn as a latch on the Website: while it is closed, the server does not delete the object. Delete the Website and follow what the operator does before the latch opens.'),
  legend: [
    { cls: 'sw-env', text: bi('запрос или событие в пути', 'a request or an event on its way') },
    { cls: 'sw-warn', text: bi('объект помечен к удалению (deletionTimestamp)', 'an object marked for deletion (deletionTimestamp)') },
    { cls: 'sw-err', text: bi('осталось лишнее или застряло', 'left behind or stuck') },
  ],
  knobs: [
    { id: 'finalizer', label: bi('Оператор ставит finalizer на Website', 'The operator sets a finalizer on the Website'), kind: 'toggle', default: true, group: bi('Оператор', 'Operator') },
    { id: 'scope', label: bi('Что удаляем', 'What to delete'), kind: 'choice', default: 'object', options: [{ id: 'object', label: bi('Website blog', 'Website blog') }, { id: 'namespace', label: bi('всё пространство имён shop', 'the whole namespace shop') }], group: bi('Что делаете вы', 'What you do') },
  ],
  breaks: [{ id: 'down', label: bi('Оператор остановлен (под удалён или завершился с ошибкой)', 'The operator is stopped (its pod deleted or crashed)') }],
  asks: [{
    id: 'no-latch',
    prompt: bi('Оператор не ставит finalizer. Что станет с записью blog.example.com после удаления Website?', 'The operator sets no finalizer. What happens to the record blog.example.com after the Website is deleted?'),
    options: [{ id: 'gone', text: bi('Её удалит сборщик мусора вместе с Deployment', 'The garbage collector deletes it together with the Deployment') }, { id: 'left', text: bi('Она останется: убрать её некому', 'It stays: nobody removes it') }],
    trigger: (c) => c.kind === 'param' && c.id === 'finalizer' && c.value === false,
    resolve: (_f, p) => (gateOutcome(p, new Set()).recordLeft ? 'left' : 'gone'),
    why: bi('Сборщик мусора знает только объекты кластера и ссылки на владельца в одном пространстве имён. Запись у провайдера DNS убирает оператор, а без finalizer объект исчезает раньше, чем оператор успевает его прочитать.', 'The garbage collector knows only cluster objects and owner references within one namespace. The record at the DNS provider is removed by the operator, and without a finalizer the object disappears before the operator can read it.'),
  }],
  cards: {
    you: { title: bi('Вы', 'You'), what: bi('Отдаёте команду удаления. Флаг --wait=false не ждёт, пока объект исчезнет.', 'You give the delete command. The --wait=false flag does not wait for the object to disappear.'), who: bi('Вы.', 'You.'), see: 'kubectl delete website blog --wait=false' },
    api: { title: 'kube-apiserver', what: bi('Получив удаление объекта с finalizer, ставит deletionTimestamp и ждёт. Удаляет объект, когда список finalizers опустеет.', 'On a delete of an object with finalizers it stamps deletionTimestamp and waits. It deletes the object once the finalizers list is empty.'), who: bi('Статический под control plane.', 'A static pod of the control plane.'), see: 'kubectl get website blog -o jsonpath={.metadata.deletionTimestamp}' },
    site: { title: 'Website blog', what: bi('Объект с защёлкой: finalizer web.example.com/dns-record. С deletionTimestamp он ещё виден и даже правится, но добавлять новые finalizer нельзя.', 'The object with the latch: the finalizer web.example.com/dns-record. With deletionTimestamp it is still visible and even editable, but new finalizers cannot be added.'), who: bi('Вы создаёте, оператор ставит и снимает finalizer.', 'You create it; the operator sets and lifts the finalizer.'), see: 'kubectl get website blog -o jsonpath={.metadata.finalizers}' },
    latch: { title: bi('Finalizer', 'Finalizer'), what: bi('Строка в metadata.finalizers. Пока она есть, сервер объект не удалит. Снимает её тот, кто поставил, после своей уборки.', 'A string in metadata.finalizers. While it is there, the server will not delete the object. Whoever set it removes it after their cleanup.'), who: bi('Оператор.', 'The operator.'), see: `kubectl patch website blog --type=merge -p '{"metadata":{"finalizers":null}}'` },
    deploy: { title: 'Deployment blog', what: bi('Принадлежит Website через ownerReferences. Его убирает сборщик мусора, finalizer для этого не нужен.', 'Owned by the Website through ownerReferences. The garbage collector removes it; no finalizer is needed for that.'), who: bi('Оператор.', 'The operator.'), see: 'kubectl get deploy blog -o jsonpath={.metadata.ownerReferences}' },
    op: { title: bi('Оператор', 'Operator'), what: bi('Получает ключ Website, видит deletionTimestamp, убирает внешнюю запись и снимает свой finalizer.', 'Gets the Website’s key, sees deletionTimestamp, removes the external record and removes its finalizer.'), who: bi('Ваш код в Deployment оператора.', 'Your code in the operator’s Deployment.'), see: 'kubectl -n web-system logs deploy/website-operator' },
    zone: { title: bi('Зона DNS', 'DNS zone'), what: bi('Это внешний ресурс, и о нём знает только оператор. Ссылку на владельца в другое пространство имён или за пределы кластера поставить нельзя: сборщик мусора удалит такой объект сразу с событием OwnerRefInvalidNamespace.', 'An external resource: only the operator knows about it. An owner reference into another namespace or outside the cluster is impossible: the garbage collector deletes such an object at once with the OwnerRefInvalidNamespace event.'), who: bi('Оператор, через API провайдера.', 'The operator, through the provider’s API.'), see: 'dig +short blog.example.com' },
    ns: { title: bi('Пространство имён shop', 'Namespace shop'), what: bi('При удалении становится Terminating, удаляет своё содержимое и исчезает последним. Пока внутри остаётся объект с finalizer, в его status видны условия NamespaceContentRemaining и NamespaceFinalizersRemaining.', 'On delete it becomes Terminating, deletes its contents and disappears last. While an object with a finalizer stays inside, its status shows the conditions NamespaceContentRemaining and NamespaceFinalizersRemaining.'), who: bi('Контроллер пространств имён в kube-controller-manager.', 'The namespace controller in kube-controller-manager.'), see: 'kubectl get ns shop -o yaml' },
  },
  size: (n) => (n ? { w: 380, h: 500 } : { w: 800, h: 380 }),
  run: (p, b) => run(p, b),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const P = POS(n);
    if (st.ns !== 'gone') {
      const nsBox = n ? [20, 120, 340, 230] : [60, 130, 390, 230];
      g.append(el('ns', finalizerScene, '', rect(nsBox[0], nsBox[1] - 10, nsBox[2], nsBox[3] + 10, st.ns === 'terminating' ? 'box-warn' : 'box-ns', 8),
        text(nsBox[0] + 10, nsBox[1] + 6, st.ns === 'terminating' ? 'namespace shop · Terminating' : 'namespace shop', 'dx-small dx-muted')));
    }
    g.append(el('you', finalizerScene, '', rect(P.you[0] - 50, P.you[1] - 20, 100, 40, 'box'), text(P.you[0], P.you[1] + 5, t(bi('Вы', 'You')), 'dx-big', 0, 'middle')));
    g.append(el('api', finalizerScene, '', rect(P.api[0] - 80, P.api[1] - 20, 160, 40, 'box-kernel'), text(P.api[0], P.api[1] + 5, 'kube-apiserver', 'dx-big', 0, 'middle')));
    if (st.site !== 'gone') {
      const cls = st.site === 'deleting' ? 'box-warn' : 'box-proc';
      const s1 = el('site', finalizerScene, '', rect(P.site[0] - 110, P.site[1] - 30, 220, 60, cls), text(P.site[0], P.site[1] - 6, 'Website blog', 'dx-big', 0, 'middle'),
        text(P.site[0], P.site[1] + 14, st.site === 'deleting' ? 'deletionTimestamp: 10:00:00' : 'domain: blog.example.com', 'dx-mono dx-small', 0, 'middle'));
      g.append(s1);
      if (st.latch) g.append(el('latch', finalizerScene, '', rect(P.site[0] + 60, P.site[1] - 46, 100, 24, 'box-ok', 12), text(P.site[0] + 110, P.site[1] - 30, 'finalizer', 'dx-mono dx-small', 0, 'middle')));
    }
    if (st.deploy === 'live') g.append(el('deploy', finalizerScene, '', rect(P.deploy[0] - 110, P.deploy[1] - 22, 220, 44, 'box'), text(P.deploy[0], P.deploy[1] + 5, 'Deployment blog', 'dx-mono', 0, 'middle')),
      line([P.site[0], P.site[1] + 30], [P.deploy[0], P.deploy[1] - 22], st.site === 'gone' ? 'wire-err' : 'wire-thin'));
    g.append(el('op', finalizerScene, '', rect(P.op[0] - 80, P.op[1] - 26, 160, 52, st.opDown ? 'box-err' : 'box-proc'), text(P.op[0], P.op[1] - 2, t(bi('Оператор', 'Operator')), 'dx-big', 0, 'middle'),
      text(P.op[0], P.op[1] + 16, st.opDown ? t(bi('остановлен', 'stopped')) : 'website-operator', 'dx-small dx-muted', 0, 'middle')));
    g.append(el('zone', finalizerScene, '', rect(P.zone[0] - 90, P.zone[1] - 30, 180, 60, st.record === 'orphan' ? 'box-err' : 'box'),
      text(P.zone[0], P.zone[1] - 8, t(bi('Зона DNS', 'DNS zone')), 'dx-big', 0, 'middle'),
      text(P.zone[0], P.zone[1] + 12, st.record === 'gone' ? t(bi('записи нет', 'no record')) : 'blog.example.com', st.record === 'orphan' ? 'dx-mono dx-small dx-errt' : 'dx-mono dx-small', 0, 'middle')));
    if (st.fly) {
      const from = st.fly.from === 'you' ? P.you : st.fly.from === 'api' ? P.api : P.op;
      const to = P[st.fly.to];
      const mid: Pt = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      g.append(mover(from, mid, v, envelope([st.fly.what], st.fly.what.startsWith('DELETE') ? 'kill' : '', st.fly.what.length > 12 ? 170 : 100)));
    }
  },
  delta(_a, next, c) {
    if (c.kind !== 'param') return null;
    const last = next[next.length - 1].state;
    return last.record === 'orphan' ? bi('Теперь запись DNS остаётся после удаления сайта.', 'Now the DNS record outlives the site.') : bi('Теперь оператор успевает убрать запись DNS до удаления.', 'Now the operator gets to remove the DNS record before the delete.');
  },
};
