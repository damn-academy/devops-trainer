// deep.field-owners — an object as a form whose every field carries the
// name tags of its owners. kubectl apply --server-side fills the form and
// tags the fields it set; kube-controller-manager tags the status it writes;
// an autoscaler scales to 5 and takes spec.replicas. Applying the old
// manifest again gives the real conflict message, and the learner picks one
// of its three ways out: force the field, drop it from the manifest, or set
// the same value and share the field. Client-side apply overwrites the field
// without a word.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, rect, text, type Frame, type Scene } from '../../explainers/kit';

export type Manager = 'kubectl' | 'kcm' | 'autoscaler' | 'csa';
export interface Owner { m: Manager; op: 'Apply' | 'Update'; sub?: 'status' | 'scale' }
export interface Field { path: string; value: string; owners: Owner[] }
export interface FieldState { fields: Field[]; sent?: string | Bi }
export type Next = 'plain' | 'force' | 'drop' | 'same';

export const MNAME: Record<Manager, string> = { kubectl: 'kubectl', kcm: 'kube-controller-manager', autoscaler: 'autoscaler', csa: 'kubectl-client-side-apply' };
const CLS: Record<Manager, string> = { kubectl: 'box-ns', kcm: 'box-proc', autoscaler: 'box-warn', csa: 'box-err' };
const SHORT: Record<Manager, string> = { kubectl: 'kubectl', kcm: 'kcm', autoscaler: 'autoscaler', csa: 'client-side' };

export const CONFLICT_MSG = `error: Apply failed with 1 conflict: conflict with "autoscaler" with subresource "scale" using apps/v1: .spec.replicas
Please review the fields above--they currently have other managers. Here
are the ways you can resolve this warning:
* If you intend to manage all of these fields, please re-run the apply
  command with the \`--force-conflicts\` flag.
* If you do not intend to manage all of the fields, please edit your
  manifest to remove references to the fields that should keep their
  current managers.
* You may co-own fields by updating your manifest to match the existing
  value; in this case, you'll become the manager if the other manager(s)
  stop managing the field (remove it from their applied configuration).`;

const clone = (s: FieldState): FieldState => ({ ...s, fields: s.fields.map((f) => ({ ...f, owners: f.owners.map((o) => ({ ...o })) })) });

export function fieldsRun(next: Next, csa: boolean): Frame<FieldState>[] {
  const frames: Frame<FieldState>[] = [];
  const K: Owner = { m: 'kubectl', op: 'Apply' };
  const st: FieldState = {
    sent: 'kubectl apply --server-side -f shop.yaml',
    fields: [
      { path: 'metadata.labels.app', value: 'shop', owners: [K] },
      { path: 'spec.replicas', value: '2', owners: [K] },
      { path: 'spec.selector', value: 'app=shop', owners: [K] },
      { path: 'spec.template…image', value: 'trainer/web:1.0', owners: [K] },
      { path: 'status.replicas', value: '—', owners: [] },
    ],
  };
  const push = (id: string, caption: Bi, focus: string, stop?: Frame<FieldState>['stop']) => frames.push({ id, caption, focus, state: clone(st), stop });
  const fld = (p: string) => st.fields.find((f) => f.path === p)!;

  push('apply', bi(
    'Вы применили манифест командой kubectl apply --server-side. Слияние сделал API-сервер, и на каждое поле из манифеста он повесил бирку kubectl: эти поля задал этот клиент.',
    'You applied the manifest with kubectl apply --server-side. The API server did the merge and tagged every field from the manifest with kubectl: this client set these fields.'), 'field');
  st.sent = undefined;
  const sr = fld('status.replicas');
  sr.value = '2'; sr.owners = [{ m: 'kcm', op: 'Update', sub: 'status' }];
  push('status', bi(
    'Контроллер Deployment записал статус, и у поля status.replicas появилась бирка kube-controller-manager. Записи о владельцах API-сервер ведёт при любом изменении, а не только при server-side apply.',
    'The Deployment controller wrote the status, and the status.replicas field got the kube-controller-manager tag. The API server keeps owner records on every change, not only on server-side apply.'), 'owner');
  const rep = fld('spec.replicas');
  rep.value = '5'; rep.owners = [{ m: 'autoscaler', op: 'Update', sub: 'scale' }];
  st.sent = 'PUT …/deployments/shop/scale  replicas: 5';
  push('scale', bi(
    'Программа autoscaler увеличила число реплик до 5 через подресурс scale. Поле spec.replicas поменяло владельца, поэтому бирку kubectl с него сняли и повесили бирку autoscaler.',
    'A program called autoscaler raised the replica count to 5 through the scale subresource. The spec.replicas field changed hands: the kubectl tag was removed, and the autoscaler tag is there now.'), 'owner');

  if (csa) {
    rep.value = '2'; rep.owners = [{ m: 'csa', op: 'Update' }];
    st.sent = 'kubectl apply -f shop.yaml';
    push('csa', bi(
      'Вы применили тот же манифест без --server-side. Слияние сделал kubectl у себя и отправил обычное изменение: никакой проверки владельцев не было, и число реплик вернулось к 3 без единого предупреждения.',
      'You applied the same manifest without --server-side. kubectl did the merge itself and sent an ordinary update: there was no owner check, and the replica count silently went back to 3.'), 'field', {
      tool: '$ kubectl apply -f shop.yaml\nWarning: resource deployments/shop is missing the kubectl.kubernetes.io/last-applied-configuration annotation which is required by kubectl apply. kubectl apply should only be used on resources created declaratively by either kubectl create --save-config or kubectl apply. The missing annotation will be patched automatically.\ndeployment.apps/shop configured',
      note: bi('Ошибки нет, есть только предупреждение о служебной аннотации. Значение autoscaler потеряно, а владельцем поля записан kubectl-client-side-apply; autoscaler на следующем проходе цикла снова поставит 5, и поле будет переключаться туда и обратно.', 'There is no error, only a warning about a bookkeeping annotation. The autoscaler’s value is lost, and kubectl-client-side-apply is recorded as the owner; on its next turn the autoscaler sets 5 again, and the field keeps flipping back and forth.'),
    });
    return frames;
  }

  if (next === 'plain') {
    st.sent = 'kubectl apply --server-side -f shop.yaml';
    push('conflict', bi(
      'Вы снова применили прежний манифест, где replicas: 2. Поле принадлежит autoscaler, значение у вас другое, и API-сервер отказал во всём запросе, ничего не изменив.',
      'You applied the old manifest again, with replicas: 2. The field belongs to the autoscaler, your value differs, and the API server refused the whole request without changing anything.'), 'field', {
      tool: CONFLICT_MSG,
      note: bi('Сервер сам перечисляет три выхода: забрать поле флагом --force-conflicts, убрать поле из манифеста или записать в манифест то же значение. Выберите вариант в параметре «Что вы делаете дальше».', 'The server itself lists three ways out: take the field with --force-conflicts, remove the field from the manifest, or put the same value into the manifest. Pick one in the “What you do next” parameter.'),
    });
  } else if (next === 'force') {
    rep.value = '2'; rep.owners = [K];
    st.sent = 'kubectl apply --server-side --force-conflicts -f shop.yaml';
    push('force', bi(
      'С флагом --force-conflicts сервер отдал поле вам: replicas снова 2, бирка autoscaler снята. Autoscaler об этом не узнает и на следующем проходе цикла снова поставит 5.',
      'With --force-conflicts the server gave the field to you: replicas is 2 again, and the autoscaler tag is gone. The autoscaler is not told and on its next turn sets 5 again.'), 'field');
  } else if (next === 'drop') {
    st.sent = bi('kubectl apply --server-side -f shop.yaml  # без replicas', 'kubectl apply --server-side -f shop.yaml  # without replicas');
    push('drop', bi(
      'Вы убрали replicas из манифеста. Конфликта нет: вы больше не претендуете на это поле, оно остаётся у autoscaler со значением 5, а остальные поля по-прежнему ваши.',
      'You removed replicas from the manifest. There is no conflict: you no longer claim the field, it stays with the autoscaler at 5, and the other fields are still yours.'), 'field');
  } else {
    rep.owners = [{ m: 'autoscaler', op: 'Update', sub: 'scale' }, K];
    st.sent = 'kubectl apply --server-side -f shop.yaml  # replicas: 5';
    push('same', bi(
      'В манифесте теперь replicas: 5, то же значение, что уже стоит. Сервер не видит спора и вешает на поле вторую бирку: теперь им владеют оба клиента.',
      'The manifest now says replicas: 5, the value already set. The server sees no dispute and adds a second tag to the field: now both clients own it.'), 'owner');
  }
  return frames;
}

export const ownersOf = (f: Frame<FieldState>, path: string) => f.state.fields.find((x) => x.path === path)!.owners.map((o) => o.m);

export const fieldsScene: Scene<FieldState> = {
  id: 'deep.field-owners',
  title: bi('Бирки на полях', 'Owner tags on the fields'),
  summary: bi(
    'Объект Deployment нарисован как бланк: слева путь поля, в середине значение, справа бирки клиентов, которые это поле задали. Справа от бланка сами клиенты. Сначала вы заполняете бланк, потом autoscaler меняет одно поле, и вы применяете манифест снова.',
    'The Deployment object is drawn as a form: on the left the field path, in the middle the value, on the right the tags of the clients that set the field. To the right of the form are the clients themselves. First you fill in the form, then the autoscaler changes one field, and you apply the manifest again.'),
  legend: [
    { cls: 'sw-ns', text: bi('бирка kubectl (server-side apply)', 'the kubectl tag (server-side apply)') },
    { cls: 'sw-env', text: bi('бирка autoscaler', 'the autoscaler tag') },
    { cls: 'sw-err', text: bi('бирка kubectl-client-side-apply', 'the kubectl-client-side-apply tag') },
  ],
  knobs: [
    { id: 'next', label: bi('Что вы делаете дальше', 'What you do next'), kind: 'choice', default: 'plain', options: [
      { id: 'plain', label: bi('применяю прежний манифест', 'apply the old manifest') },
      { id: 'force', label: bi('--force-conflicts', '--force-conflicts') },
      { id: 'drop', label: bi('убираю replicas', 'remove replicas') },
      { id: 'same', label: bi('пишу replicas: 5', 'write replicas: 5') },
    ] },
  ],
  breaks: [{ id: 'csa', label: bi('Применить без --server-side', 'Apply without --server-side') }],
  asks: [{
    id: 'same',
    prompt: bi('Вы записали в манифест replicas: 5, то же значение, что поставил autoscaler. Что ответит API-сервер?', 'You put replicas: 5 into the manifest, the value the autoscaler set. What does the API server answer?'),
    options: [
      { id: 'conflict', text: bi('Снова конфликт, потому что поле чужое', 'A conflict again: the field is someone else’s') },
      { id: 'shared', text: bi('Конфликта нет, поле станет общим', 'No conflict, the field becomes shared') },
      { id: 'mine', text: bi('Конфликта нет, поле станет только вашим', 'No conflict, the field becomes yours alone') },
    ],
    trigger: (c) => c.kind === 'param' && c.id === 'next' && c.value === 'same',
    resolve: (f) => {
      const last = f[f.length - 1];
      if (last.stop) return 'conflict';
      return ownersOf(last, 'spec.replicas').length > 1 ? 'shared' : 'mine';
    },
    why: bi('Конфликт возникает, только когда вы задаёте чужому полю другое значение. С тем же значением сервер добавляет вас к владельцам, и если autoscaler когда-нибудь перестанет задавать поле, оно останется вашим.', 'A conflict arises only when you set someone else’s field to a different value. With the same value the server adds you to the owners, and if the autoscaler ever stops setting the field, it stays yours.'),
  }],
  cards: {
    form: {
      title: bi('Объект как бланк', 'The object as a form'),
      what: bi('Server-side apply — способ применять манифест, при котором слияние с текущим объектом делает API-сервер, а не kubectl. Клиент отправляет манифест целиком запросом `PATCH` особого типа вместе со своим именем, а сервер запоминает, какие поля этот клиент задал.', 'Server-side apply is a way to apply a manifest where the API server, not kubectl, merges it with the current object. The client sends the whole manifest in a special kind of `PATCH` request together with its name, and the server remembers which fields that client set.'),
      who: bi('Объект создали вы командой kubectl apply --server-side.', 'You created the object with kubectl apply --server-side.'),
      see: 'kubectl get deploy shop -o yaml --show-managed-fields',
    },
    field: {
      title: bi('Поле объекта', 'A field of the object'),
      what: bi('У каждого поля может быть один или несколько владельцев. Спорят только о значении: если вы задаёте полю другое значение, а владеет им другой клиент, server-side apply сообщает о конфликте.', 'Each field can have one or more owners. Only the value is disputed: if you set a field to a different value while another client owns it, server-side apply reports a conflict.'),
      who: bi('Значение задаёт тот, кто последним успешно записал поле.', 'The value is set by whoever last wrote the field successfully.'),
      see: "kubectl get deploy shop -o jsonpath='{.spec.replicas}'",
    },
    owner: {
      title: 'managedFields',
      what: bi('`metadata.managedFields` — записи о том, какой клиент владеет какими полями объекта: имя клиента (`manager`), вид операции (`Apply` или `Update`) и список полей в записи `fieldsV1`. API-сервер ведёт эти записи при каждом изменении объекта.', '`metadata.managedFields` records which client owns which fields of the object: the client name (`manager`), the kind of operation (`Apply` or `Update`) and the list of fields in `fieldsV1`. The API server keeps these records on every change of the object.'),
      who: bi('Записи ведёт API-сервер, а имя клиента приходит в параметре fieldManager запроса.', 'The API server keeps the records, and the client name comes in the fieldManager parameter of the request.'),
      see: 'kubectl get deploy shop -o yaml --show-managed-fields',
    },
    'mgr-kubectl': {
      title: 'kubectl',
      what: bi('При kubectl apply --server-side клиент называет себя kubectl, и его записи в managedFields имеют операцию Apply. Имя можно сменить флагом --field-manager.', 'With kubectl apply --server-side the client calls itself kubectl, and its managedFields entries have the Apply operation. The --field-manager flag changes the name.'),
      who: bi('Команды отправляете вы.', 'You send the commands.'),
      see: 'kubectl apply --server-side --field-manager=me -f shop.yaml',
    },
    'mgr-kcm': {
      title: 'kube-controller-manager',
      what: bi('Контроллер Deployment пишет статус через подресурс status, поэтому в managedFields у него операция Update и подресурс status. С вашими полями spec он не спорит.', 'The Deployment controller writes the status through the status subresource, so its managedFields entry has the Update operation and the status subresource. It does not dispute your spec fields.'),
      who: bi('Процесс control plane.', 'A control-plane process.'),
    },
    'mgr-autoscaler': {
      title: 'autoscaler',
      what: bi('Здесь так назван любой клиент, который меняет число реплик через подресурс scale, например HorizontalPodAutoscaler или команда kubectl scale. Во вкладке тренажёра kubectl scale записывается под именем kube-wasm.', 'Here this is any client that changes the replica count through the scale subresource, for example a HorizontalPodAutoscaler or kubectl scale. In the trainer tab kubectl scale is recorded under the name kube-wasm.'),
      who: bi('Программа, которая масштабирует приложение.', 'A program that scales the application.'),
      see: 'kubectl scale deploy shop --replicas=5',
    },
    'mgr-csa': {
      title: 'kubectl-client-side-apply',
      what: bi('Так записывается kubectl apply без --server-side. Слияние делает сам kubectl по аннотации last-applied-configuration, а на сервер уходит обычное изменение без проверки владельцев.', 'This is how kubectl apply without --server-side is recorded. kubectl does the merge itself from the last-applied-configuration annotation, and an ordinary update without an owner check goes to the server.'),
      who: bi('Команду kubectl apply без --server-side отправляете вы.', 'You send kubectl apply without --server-side.'),
      see: 'kubectl apply -f shop.yaml',
    },
  },
  size: (n) => (n ? { w: 380, h: 620 } : { w: 860, h: 380 }),
  run: (p, broken) => fieldsRun((p.next ?? 'plain') as Next, broken.has('csa')),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const fw = n ? 360 : 540;
    const form = el('form', fieldsScene, '', rect(10, 10, fw, 300, 'box', 8),
      text(24, 34, 'Deployment shop', 'dx-big'));
    g.append(form);
    st.fields.forEach((fl, i) => {
      const y = 54 + i * 50;
      const row = el('field', fieldsScene, '', rect(20, y, fw - 20, 42, f.focus === 'field' && fl.path === 'spec.replicas' ? 'chip-hit' : 'chip', 5),
        text(30, y + (n ? 17 : 26), fl.path, 'dx-mono dx-small'),
        text(n ? 30 : 210, n ? y + 34 : y + 26, fl.value, 'dx-mono'));
      g.append(row);
      fl.owners.forEach((o, j) => {
        const x = (n ? fw - 92 : fw - 90) - j * (n ? 90 : 96);
        g.append(el('owner', fieldsScene, 'dx-pop', rect(x, y + 9, n ? 84 : 88, 24, CLS[o.m], 12), text(x + (n ? 42 : 44), y + 25, SHORT[o.m], 'dx-small dx-mono', 0, 'middle')));
      });
    });
    // the clients
    const ms: Manager[] = ['kubectl', 'kcm', 'autoscaler', ...(st.fields.some((x) => x.owners.some((o) => o.m === 'csa')) ? ['csa' as Manager] : [])];
    ms.forEach((m, i) => {
      const x = n ? 10 + (i % 2) * 185 : 580, y = n ? 330 + Math.floor(i / 2) * 70 : 20 + i * 88;
      const w = n ? 175 : 270;
      const active = st.fields.some((fl) => fl.owners.some((o) => o.m === m));
      const op = st.fields.flatMap((fl) => fl.owners).find((o) => o.m === m);
      g.append(el(`mgr-${m}`, fieldsScene, active ? '' : 'pale', rect(x, y, w, 60, CLS[m], 10),
        text(x + 10, y + 22, MNAME[m], 'dx-mono dx-small'),
        text(x + 10, y + 42, op ? `${op.op}${op.sub ? ` · ${op.sub}` : ''}` : t(bi('ещё ничего не задал', 'has set nothing yet')), 'dx-small dx-muted')));
    });
    if (st.sent) g.append(text(n ? 10 : 20, n ? 480 : 350, `$ ${typeof st.sent === 'string' ? st.sent : t(st.sent)}`, 'dx-mono dx-small', n ? 50 : 0));
  },
  below(f) {
    const by = new Map<Manager, { o: Owner; paths: string[] }>();
    for (const fl of f.state.fields) for (const o of fl.owners) {
      const e = by.get(o.m) ?? { o, paths: [] };
      e.paths.push(fl.path);
      by.set(o.m, e);
    }
    const yaml = [...by.values()].map(({ o, paths }) => `- manager: ${MNAME[o.m]}\n  operation: ${o.op}${o.sub ? `\n  subresource: ${o.sub}` : ''}\n  fields: ${paths.join(', ')}`).join('\n');
    return h('div.dx-below', {}, h('pre.dx-term', {}, `$ kubectl get deploy shop -o yaml --show-managed-fields\n${t(bi('# сокращённо', '# abridged'))}\nmanagedFields:\n${yaml}`));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1];
    if (c.kind === 'break') return c.on ? bi('Теперь вы применяете манифест на стороне клиента, и сервер не проверяет владельцев полей.', 'Now you apply the manifest on the client side, and the server does not check field owners.') : null;
    if (c.kind !== 'param') return null;
    if (last.stop) return bi('Сервер отказал, потому что поле replicas принадлежит autoscaler.', 'The server refused: the replicas field belongs to the autoscaler.');
    return ({
      force: bi('Поле отобрано у autoscaler, и он вернёт своё значение на следующем проходе цикла.', 'The field was taken from the autoscaler, and it will set its value back on its next turn.'),
      drop: bi('Вы отказались от поля, и спор исчез.', 'You gave up the field, and the dispute is gone.'),
      same: bi('Поле стало общим, и у него теперь две бирки.', 'The field is shared now: it has two tags.'),
    } as Record<string, Bi>)[String(c.value)] ?? null;
  },
};
