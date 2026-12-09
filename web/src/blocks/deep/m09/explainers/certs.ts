// deep.x.m09-certs — the certificate calendar. A cluster installed by kubeadm
// on 01.03.2026; a time axis to June 2027 with one bar per kind of
// certificate: the CA (10 years), the leaf certificates and kubeconfig files
// kubeadm issued (1 year), the kubelet client certificate (1 year, rotated by
// the kubelet itself at 70–90 % of its lifetime), and the certificates that
// controller-manager and scheduler hold in memory (they read their kubeconfig
// once at start). The learner fast-forwards three months at a time and may
// run «kubeadm upgrade apply» or «kubeadm certs renew all» on the way.
// Break: «certs renew all» without restarting the static pods.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';
import type { Obj as Thing } from '../../../../engine/scene';

/** The moments the learner can stop at, in months after the install. */
export const STEPS = [0, 3, 6, 9, 12, 15];
/** A date for a month offset; the step at 12 months is the day after the anniversary. */
export function dateOf(m: number, day = m === 12 ? 2 : 1): string {
  const month = ((2 + m) % 12) + 1;
  const year = 2026 + Math.floor((2 + m) / 12);
  return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`;
}

/** A validity window in months after the install; `day` is the day of the month it was issued on (1 unless renewed on another day). */
export interface Bar { from: number; to: number; day?: number }
export interface CState {
  m: number;
  ca: Bar; leaf: Bar; kubelet: Bar; mem: Bar;
  rotate: boolean;
  broken?: 'kubectl' | 'mem' | 'kubelet';
  /** During the repair: the clients the API server still refuses. */
  refused?: ('kubectl' | 'kubelet' | 'mem')[];
  /** The day of the month when it is not the step's usual day (the repair happens the next day). */
  day?: number;
  /** When the administrator's copy of admin.conf in ~/.kube/config expires (months after the install). */
  copy: number;
}

/** Is a certificate valid at month m? It is issued on the 1st and expires on the 1st, a year later. */
export const valid = (b: Bar, m: number) => m < b.to;

export function run(p: Params, broken: Set<string>): Frame<CState>[] {
  const last = Number(p.months);
  const up = Number(p.upAt);
  const rn = Number(p.renewAt);
  const rotate = !!p.rotate;
  const norestart = broken.has('norestart');
  const frames: Frame<CState>[] = [];
  let st: CState = { m: 0, ca: { from: 0, to: 120 }, leaf: { from: 0, to: 12 }, kubelet: { from: 0, to: 12 }, mem: { from: 0, to: 12 }, rotate, copy: 12 };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<CState>, stop?: Frame<CState>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  for (const m of STEPS) {
    if (m > last) break;
    const d = dateOf(m);
    if (m === 0) {
      push('install', bi(
        'Кластер установлен командой kubeadm init 01.03.2026. Корневой сертификат кластера действует 10 лет, до 01.03.2036. Сертификаты API-сервера и etcd, а также файлы admin.conf, controller-manager.conf и scheduler.conf действуют один год.',
        'The cluster was installed with kubeadm init on 01.03.2026. The cluster CA is valid for 10 years, until 01.03.2036. The certificates of the API server and etcd, and the files admin.conf, controller-manager.conf and scheduler.conf, are valid for one year.'), 'leaf', {});
      push('kubelet', rotate ? bi(
        'Kubelet обращается к API-серверу со своим клиентским сертификатом /var/lib/kubelet/pki/kubelet-client-current.pem. Он тоже выдан на год, но kubelet сам попросит новый, когда пройдёт от 70 до 90 процентов срока.',
        'The kubelet talks to the API server with its own client certificate /var/lib/kubelet/pki/kubelet-client-current.pem. It is also issued for a year, but the kubelet asks for a new one itself once 70 to 90 percent of the term has passed.')
        : bi(
          'Kubelet обращается к API-серверу со своим клиентским сертификатом, выданным на год. В этом кластере rotateCertificates выключен, поэтому сам kubelet новый сертификат не попросит.',
          'The kubelet talks to the API server with its own one-year client certificate. In this cluster rotateCertificates is off, so the kubelet will not ask for a new certificate itself.'), 'kubelet', {});
    } else {
      st = { ...st, m, day: undefined };
      if (!valid(st.leaf, m)) {
        push('expired', fmt(bi(
          'Наступило {d}. Срок сертификата API-сервера и файла admin.conf истёк вчера. API-сервер предъявляет просроченный сертификат, поэтому к нему не может подключиться ни kubectl, ни kubelet на узлах, ни controller-manager.',
          'It is {d}. The API server certificate and the file admin.conf expired yesterday. The API server presents an expired certificate, so neither kubectl nor the kubelets on the nodes nor the controller-manager can connect to it.'), { d }), 'leaf', { m, broken: 'kubectl' },
        { tool: `$ kubectl get nodes\nUnable to connect to the server: tls: failed to verify certificate: x509: certificate has expired or is not yet valid: current time ${d.split('.').reverse().join('-')}T09:12:40Z is after ${dateOf(st.leaf.to, 1).split('.').reverse().join('-')}T08:04:11Z`,
          note: bi('Кластер не сломан, у него кончились сертификаты. Команда kubeadm certs renew all на каждом управляющем узле выпустит новые на год от того же корневого сертификата, затем нужно перезапустить статические поды и заново скопировать admin.conf.', 'The cluster is not broken; its certificates ran out. kubeadm certs renew all on every control-plane node issues new ones for a year from the same CA; then restart the static pods and copy admin.conf again.') });
        // The default story goes on: the administrator repairs the cluster the next day, in the three steps the lesson checks.
        // kube-apiserver reloads its serving certificate from disk (dynamiccertificates, fsnotify), so after the renewal
        // the kubelet connects again; controller-manager and scheduler keep their old client certificates until restarted,
        // and the administrator's copy of admin.conf stays old until copied again.
        push('renew-all', bi(
          'На следующий день администратор выполняет kubeadm certs renew all, и сертификаты выпущены ещё на год. API-сервер сам перечитывает свой серверный сертификат, и kubelet снова подключается, а controller-manager, scheduler и kubectl с копией admin.conf пока входят со старыми сертификатами.',
          'The next day the administrator runs kubeadm certs renew all, reissuing the certificate files for a year. The API server reloads its serving certificate itself, so the kubelet connects again. The controller-manager, the scheduler and the copy of admin.conf still hold old certificates.'), 'leaf',
        { leaf: { from: m, to: m + 12, day: 3 }, broken: undefined, refused: ['kubectl', 'mem'], day: 3 });
        push('restart-pods', bi(
          'Администратор выносит манифесты из /etc/kubernetes/manifests и через 20 секунд возвращает их. Kubelet перезапускает статические поды, controller-manager и scheduler при запуске читают свои новые kubeconfig, и API-сервер снова их пускает.',
          'The administrator moves the manifests out of /etc/kubernetes/manifests and back after 20 seconds. The kubelet restarts the static pods, the controller-manager and scheduler read their new kubeconfigs at start, and the API server lets them in again.'), 'mem',
        { mem: { from: m, to: m + 12, day: 3 }, refused: ['kubectl'] });
        push('copy-conf', bi(
          'Остался kubectl администратора. Администратор заново копирует /etc/kubernetes/admin.conf в ~/.kube/config, в копии теперь новый клиентский сертификат, и kubectl снова подключается. Кластер, который обновляют чаще раза в год, до такого утра не доходит, но копию admin.conf заменяют и там.',
          'Only kubectl is left. The administrator copies /etc/kubernetes/admin.conf to ~/.kube/config again, the copy holds the new client certificate, and kubectl connects. A cluster upgraded more than once a year never reaches such a morning, yet its admin.conf copy is replaced too.'), 'leaf',
        { refused: undefined, copy: m + 12 });
        continue;
      }
      // An upgraded cluster: the certificates on the node are fresh, but the copy in ~/.kube/config is from the install.
      if (m >= st.copy && !st.refused?.includes('kubectl')) {
        push('copy-old', fmt(bi(
          'Наступило {d}. Сертификаты на узле продлило обновление, а копия admin.conf в ~/.kube/config осталась со дня установки и вчера истекла: kubectl получает Unauthorized, пока её не заменят новым /etc/kubernetes/admin.conf.',
          'It is {d}. The upgrade renewed the certificates on the node, but the copy of admin.conf in ~/.kube/config is from the day of installation and expired yesterday: kubectl gets Unauthorized until it is replaced with the new /etc/kubernetes/admin.conf.'), { d }), 'copy',
        { m, refused: ['kubectl'] });
        continue;
      }
      if (!valid(st.mem, m)) {
        push('mem', fmt(bi(
          'Наступило {d}. Файлы обновлены, kubectl работает, но controller-manager и scheduler всё ещё держат в памяти старые сертификаты, которые прочитали при запуске, и API-сервер их отвергает. Новые поды не планируются, ReplicaSet не создаёт замены.',
          'It is {d}. The files are renewed and kubectl works, but the controller-manager and scheduler still hold the old certificates they read at start, and the API server rejects them. New pods are not scheduled, ReplicaSets create no replacements.'), { d }), 'mem', { m, broken: 'mem' },
        { tool: '$ kubectl -n kube-system logs kube-scheduler-cp-1 | tail -1\nE0302 09:12:40.118 reflector.go:158] "Unhandled Error" err="failed to list *v1.Pod: Unauthorized"',
          note: bi('kubeadm certs renew all меняет файлы, но не перезапускает статические поды. Перенесите манифесты из /etc/kubernetes/manifests на 20 секунд и верните их, и kubelet запустит компоненты с новыми сертификатами.', 'kubeadm certs renew all changes the files but does not restart the static pods. Move the manifests out of /etc/kubernetes/manifests for 20 seconds and back, and the kubelet starts the components with the new certificates.') });
        return frames;
      }
      if (!valid(st.kubelet, m)) {
        push('kexp', fmt(bi(
          'Наступило {d}. Сертификаты control plane в порядке, но клиентский сертификат kubelet истёк, и API-сервер его не принимает. Kubelet больше не продлевает аренду, и через 50 секунд узел становится NotReady.',
          'It is {d}. The control-plane certificates are fine, but the kubelet client certificate has expired, and the API server rejects it. The kubelet no longer renews its lease, and 50 seconds later the node is NotReady.'), { d }), 'kubelet', { m, broken: 'kubelet' },
        { tool: '$ journalctl -u kubelet | tail -1\nE0302 09:12:40 kubelet_node_status.go:549] "Error updating node status, will retry" err="error getting node \\"worker-1\\": Unauthorized"',
          note: bi('Без rotateCertificates сертификат kubelet нужно выпускать заново вручную. Включите в /var/lib/kubelet/config.yaml параметр rotateCertificates: true, и kubelet будет менять его сам.', 'Without rotateCertificates the kubelet certificate must be reissued by hand. Set rotateCertificates: true in /var/lib/kubelet/config.yaml, and the kubelet will replace it itself.') });
        return frames;
      }
      if (rotate && st.kubelet.to - m <= 3) {
        push(`rot${m}`, fmt(bi(
          'Наступило {d}, прошло 75 процентов срока сертификата kubelet. Kubelet отправил запрос на подпись сертификата, controller-manager его одобрил и подписал, и kubelet перешёл на новый сертификат до {u}.',
          'It is {d}, and 75 percent of the kubelet certificate’s term has passed. The kubelet sent a certificate signing request, the controller-manager approved and signed it, and the kubelet switched to the new certificate valid until {u}.'), { d, u: dateOf(m + 12, 1) }), 'kubelet',
        { m, kubelet: { from: m, to: m + 12 } });
        // The same day the API server's bar has three months left: a step of its own, so the yellow is explained.
        if (st.leaf.to - m <= 3) push('soon', bi(
          'Полоса сертификатов API-сервера пожелтела. До срока осталось три месяца, но кластер об этом не предупреждает: срок видно только в выводе kubeadm certs check-expiration.',
          'The bar of the API server certificates has turned yellow. Three months are left, but the cluster gives no warning: the term shows only in the output of kubeadm certs check-expiration.'), 'leaf', {});
      } else {
        const left = st.leaf.to - m;
        push(`d${m}`, fmt(left <= 3 ? bi(
          'Наступило {d}. До конца срока сертификатов API-сервера и admin.conf осталось {n} месяца, и kubeadm certs check-expiration показывает это в столбце RESIDUAL TIME.',
          'It is {d}. The API server certificates and admin.conf have {n} months left, and kubeadm certs check-expiration shows that in the RESIDUAL TIME column.')
          : bi('Наступило {d}. Все сертификаты действуют, кластер работает, и ничего не напоминает, что через {n} месяцев срок закончится.', 'It is {d}. Every certificate is valid, the cluster works, and nothing reminds anyone that the term ends in {n} months.'), { d, n: left }), 'clock', { m });
      }
    }
    if (m === up) {
      push('upgrade', fmt(bi(
        'В {d} администратор обновляет кластер командой kubeadm upgrade apply. Заодно kubeadm выпускает все свои сертификаты и файлы kubeconfig заново на год, до {u}, и перезапускает компоненты control plane, а копию admin.conf в ~/.kube/config не трогает.',
        'On {d} the administrator upgrades the cluster with kubeadm upgrade apply. Along the way kubeadm reissues all its certificates and kubeconfig files for a year, until {u}, and restarts the control-plane components, but leaves the copy of admin.conf in ~/.kube/config alone.'), { d: dateOf(m), u: dateOf(m + 12, 1) }), 'leaf',
      { leaf: { from: m, to: m + 12 }, mem: { from: m, to: m + 12 } });
    }
    if (m === rn) {
      push('renew', fmt(bi(
        'В {d} администратор выполняет kubeadm certs renew all и заново копирует admin.conf в ~/.kube/config. Файлы выпущены до {u}. API-сервер сразу перечитывает свой серверный сертификат, а controller-manager и scheduler продолжают входить с сертификатами, прочитанными при запуске.',
        'On {d} the administrator runs kubeadm certs renew all and copies admin.conf to ~/.kube/config again; the files are good until {u}. The API server reloads its serving certificate at once, while the controller-manager and scheduler keep the certificates they read at start.'), { d: dateOf(m), u: dateOf(m + 12, 1) }), 'leaf',
      { leaf: { from: m, to: m + 12 }, copy: m + 12 });
      if (!norestart) {
        push('restart', bi(
          'Администратор по очереди убирает манифесты из /etc/kubernetes/manifests и возвращает их. Kubelet перезапускает API-сервер, controller-manager, scheduler и etcd, и они читают новые сертификаты.',
          'The administrator moves the manifests out of /etc/kubernetes/manifests one at a time and back. The kubelet restarts the API server, controller-manager, scheduler and etcd, and they read the new certificates.'), 'mem',
        { mem: { from: m, to: m + 12 } });
      }
    }
  }
  return frames;
}

const knobs: Knob[] = [
  { id: 'rotate', label: bi('Kubelet сам меняет свой сертификат (rotateCertificates)', 'The kubelet replaces its own certificate (rotateCertificates)'), kind: 'toggle', default: true },
  // The whole story plays by default: fifteen months, the expiry and the repair.
  { id: 'months', label: bi('Месяцев с установки', 'Months since the install'), kind: 'range', default: 15, hidden: true },
  { id: 'upAt', label: bi('Когда выполнен kubeadm upgrade apply', 'When kubeadm upgrade apply ran'), kind: 'range', default: -1, hidden: true },
  { id: 'renewAt', label: bi('Когда выполнен kubeadm certs renew all', 'When kubeadm certs renew all ran'), kind: 'range', default: -1, hidden: true },
];
const actions: Act[] = [
  // A shortcut: jump to the next quarter of the run; Play and the step buttons walk through all of them.
  { id: 'fwd', label: bi('Перемотать на три месяца', 'Fast-forward three months'), apply: (p) => p, goto: (f, i) => f.findIndex((x, k) => k > i && x.state.m > f[i].state.m) },
  { id: 'upgrade', label: bi('kubeadm upgrade apply', 'kubeadm upgrade apply'), apply: (p) => ({ ...p, upAt: 6 }), when: (p) => Number(p.upAt) < 0 && Number(p.renewAt) < 0 },
  { id: 'renew', label: bi('kubeadm certs renew all', 'kubeadm certs renew all'), apply: (p) => ({ ...p, renewAt: 6 }), when: (p) => Number(p.upAt) < 0 && Number(p.renewAt) < 0 },
  { id: 'reset', label: bi('Начать заново', 'Start over'), apply: (p) => ({ ...p, upAt: -1, renewAt: -1 }), when: (p) => Number(p.upAt) >= 0 || Number(p.renewAt) >= 0 },
];

const EPOCH = Date.UTC(2026, 2, 1);
const DAY = 86_400_000;
const pad2 = (n: number) => String(n).padStart(2, '0');
/** Days from the install (01.03.2026) to the date of a step: the model clock counts days. */
export function daysOf(m: number, day?: number): number {
  const [d, mo, y] = (day ? dateOf(m, day) : dateOf(m)).split('.').map(Number);
  return Math.round((Date.UTC(y, mo - 1, d) - EPOCH) / DAY);
}
/** The date `days` after the install, as the clock shows it. */
export function dateFromDays(days: number): string {
  const dt = new Date(EPOCH + Math.round(days) * DAY);
  return `${pad2(dt.getUTCDate())}.${pad2(dt.getUTCMonth() + 1)}.${dt.getUTCFullYear()}`;
}

export const certsScene: Scene<CState> = {
  id: 'deep.x.m09-certs',
  title: bi('Календарь сертификатов', 'The certificate calendar'),
  summary: bi(
    'По горизонтали календарь с марта 2026 по июнь 2027, вертикальная линия отмечает сегодняшний день. Каждая полоса показывает срок действия одного вида сертификатов. Внизу конверты клиентов: kubectl, kubelet и controller-manager. API-сервер принимает конверт, пока действуют и его сертификат, и сертификат клиента. Если истёк сертификат клиента, API-сервер отбрасывает конверт, а если истёк его собственный, соединение обрывает сам клиент, потому что не доверяет серверу с просроченным сертификатом.',
    'A calendar runs from March 2026 to June 2027, and the vertical line marks today. Each bar shows how long one kind of certificate is valid. At the bottom are the clients’ envelopes: kubectl, the kubelet and the controller-manager. The API server accepts an envelope while both its own certificate and the client’s are valid. When the client’s certificate has expired, the API server throws the envelope back; when its own has expired, the client drops the connection itself, because it does not trust a server with an expired certificate.'),
  legend: [
    { cls: 'sw-ok', text: bi('сертификат действует', 'the certificate is valid') },
    { cls: 'sw-env', text: bi('осталось меньше трёх месяцев; сам кластер об этом не напоминает, это видно только в kubeadm certs check-expiration', 'less than three months left; the cluster itself gives no warning, only kubeadm certs check-expiration shows it') },
    { cls: 'sw-err', text: bi('срок истёк', 'it has expired') },
  ],
  knobs,
  actions,
  breaks: [{ id: 'norestart', label: bi('Выпустить сертификаты и не перезапустить статические поды', 'Reissue the certificates and leave the static pods running') }],
  asks: [{
    id: 'certs-year',
    prompt: bi('Кластер установлен 01.03.2026, и с тех пор его никто не трогал. Что будет 02.03.2027?', 'The cluster was installed on 01.03.2026 and nobody has touched it since. What happens on 02.03.2027?'),
    options: [
      { id: 'ok', text: bi('Всё работает, сертификаты продлеваются сами', 'Everything works, the certificates renew themselves') },
      { id: 'x509', text: bi('kubectl не подключается: сертификат истёк', 'kubectl cannot connect: a certificate has expired') },
      { id: 'ca', text: bi('Истёк корневой сертификат, кластер придётся ставить заново', 'The CA has expired, and the cluster must be reinstalled') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'expired' && Number(p.upAt) < 0 && Number(p.renewAt) < 0,
    resolve: (f) => (f.some((x) => x.state.broken === 'kubectl') ? 'x509' : 'ok'),
    why: bi('Kubelet меняет только свой клиентский сертификат. Сертификаты, которые выпустил kubeadm, действуют год, и продлевает их только kubeadm upgrade apply или kubeadm certs renew all. Корневой сертификат действует десять лет.', 'The kubelet replaces only its own client certificate. The certificates kubeadm issued are valid for a year, and only kubeadm upgrade apply or kubeadm certs renew all renews them. The CA is valid for ten years.'),
  }],
  cards: {
    clock: { title: bi('Сегодня', 'Today'), what: bi('Дата в модели. Перематывайте её действием «Перемотать на три месяца».', 'The date in the model. Move it with the “Fast-forward three months” action.'), who: bi('Модель.', 'The model.'), see: 'date' },
    ca: { title: 'ca.crt', what: bi('Корневой сертификат кластера подписывает все остальные сертификаты. kubeadm выпускает его на 10 лет и не продлевает сам.', 'The cluster CA: it signs every other certificate. kubeadm issues it for 10 years and does not renew it itself.'), who: bi('kubeadm init.', 'kubeadm init.'), see: 'openssl x509 -noout -enddate -in /etc/kubernetes/pki/ca.crt' },
    leaf: { title: bi('Сертификаты и kubeconfig от kubeadm', 'Certificates and kubeconfigs from kubeadm'), what: bi('apiserver.crt, сертификаты etcd, front-proxy, а также admin.conf, controller-manager.conf и scheduler.conf. Всё это действует один год.', 'apiserver.crt, the etcd and front-proxy certificates, and admin.conf, controller-manager.conf and scheduler.conf. All of them are valid for one year.'), who: bi('kubeadm init; продлевают kubeadm upgrade apply и kubeadm certs renew all.', 'kubeadm init; kubeadm upgrade apply and kubeadm certs renew all renew them.'), see: 'kubeadm certs check-expiration' },
    kubelet: { title: 'kubelet-client-current.pem', what: bi('Клиентский сертификат kubelet. Файл /etc/kubernetes/kubelet.conf ссылается на него, поэтому смена сертификата не требует правки kubeconfig.', 'The kubelet client certificate. The file /etc/kubernetes/kubelet.conf points at it, so replacing the certificate needs no kubeconfig edit.'), who: bi('Kubelet просит его через запрос на подпись сертификата, controller-manager подписывает.', 'The kubelet requests it with a certificate signing request; the controller-manager signs it.'), see: 'kubectl get csr' },
    copy: { title: '~/.kube/config', what: bi('Копия admin.conf, которую администратор сделал в день установки. kubeadm certs renew all пишет новый /etc/kubernetes/admin.conf, а эта копия остаётся старой, пока её не скопируют заново, и API-сервер отвечает на неё Unauthorized. Ни kubeadm certs renew all, ни kubeadm upgrade apply эту копию не обновляют: после них в неё заново копируют /etc/kubernetes/admin.conf.', 'The copy of admin.conf the administrator made on the day of installation. kubeadm certs renew all writes a new /etc/kubernetes/admin.conf, while this copy stays old until it is copied again, and the API server answers it with Unauthorized. Neither kubeadm certs renew all nor kubeadm upgrade apply updates this copy: after either of them /etc/kubernetes/admin.conf is copied into it again.'), who: bi('Администратор командой cp /etc/kubernetes/admin.conf ~/.kube/config.', 'The administrator, with cp /etc/kubernetes/admin.conf ~/.kube/config.'), see: 'kubectl config view --raw' },
    mem: { title: bi('В памяти controller-manager и scheduler', 'In the memory of the controller-manager and scheduler'), what: bi('Сертификаты, которые эти процессы прочитали из своих kubeconfig при запуске. Новые файлы на диске они не видят, пока их не перезапустят.', 'The certificates these processes read from their kubeconfigs at start. They do not see new files on disk until they are restarted.'), who: bi('Kubelet запускает их как статические поды из /etc/kubernetes/manifests.', 'The kubelet runs them as static pods from /etc/kubernetes/manifests.'), see: 'ls /etc/kubernetes/manifests' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 560 } : { w: 800, h: 440 }),
  run,
  time: (f) => daysOf(f.state.m, f.state.day),
  timeLabel: (d) => dateFromDays(d),
  clockCard: 'clock',
  clockAt: (size) => (size.w < 500 ? [24, 540] : [24, 426]),
  drop: (key, target) => (key === 'today' && target === 'next' ? 'act:fwd' : null),
  // The living model: one tape per kind of certificate, its window is the
  // validity period and a key sits at its end. The «today» line glides along
  // the tapes; a tape that ends before it breaks its key, and the envelope of
  // the client that uses it is shaken off by the API server. An upgrade or a
  // renewal grows the window by a year and moves the key along.
  objects(f, v) {
    const st = f.state;
    const N = v.narrow;
    const L = N ? 8 : 230, R = N ? 382 : 780, span = 16;
    const x = (m: number) => L + ((R - L) * Math.min(m, span)) / span;
    const top = N ? 26 : 34;
    const rh = N ? 66 : 50;
    const out: Thing[] = [];
    out.push({ key: 'axis', kind: 'line', state: 'axis', props: { pa: [L, top], pb: [R, top] } });
    for (const m of [0, 3, 6, 9, 12, 15]) {
      const named = !N || m % 6 === 0;
      out.push({ key: `tick-${m}`, kind: 'line', state: 'axis', props: { pa: [x(m), top - 4], pb: [x(m), top + 4] } });
      if (named) out.push({ key: `tick-t-${m}`, kind: 'text', x: m === 15 ? x(m) - 60 : m === 0 ? x(m) : x(m) - 30, y: top - 20, w: 60, label: dateOf(m, 1).slice(3), state: 'muted', props: { size: 'small', anchor: m === 15 ? 'end' : m === 0 ? 'start' : 'middle' } });
    }
    const rows: [string, Bar, Bi][] = [
      ['ca', st.ca, bi('ca.crt, 10 лет', 'ca.crt, 10 years')],
      ['leaf', st.leaf, bi('apiserver.crt, admin.conf, 1 год', 'apiserver.crt, admin.conf, 1 year')],
      ['kubelet', st.kubelet, bi('сертификат kubelet, 1 год', 'kubelet certificate, 1 year')],
      ['mem', st.mem, bi('сертификаты в памяти controller-manager и scheduler', 'certificates in controller-manager and scheduler memory')],
    ];
    rows.forEach(([id, b, label], i) => {
      // The kubelet's own certificate comes in on the second step, which tells about it.
      if (id === 'kubelet' && f.id === 'install') return;
      // The memory of controller-manager and scheduler is a bar of its own only while it differs from the files.
      if (id === 'mem' && st.mem.to === st.leaf.to && st.broken !== 'mem' && !st.refused && f.id !== 'copy-conf') return;
      const y = top + 18 + i * rh;
      const ty = N ? y + 16 : y;
      const ok = valid(b, st.m);
      // The yellow comes on the step that explains it, not with the kubelet's rotation on the same day.
      const state = !ok ? 'err' : b.to - st.m <= 3 && !f.id.startsWith('rot') ? 'warn' : 'ok';
      const end = dateOf(b.to, b.day ?? 1);
      const until = N ? '' : b.to > span ? `→ ${end}` : `${t(bi('до', 'until'))} ${end}`;
      // On a phone the date goes under the bar, where the seal does not cover it.
      if (N) out.push({ key: `until-${id}`, kind: 'text', x: L, y: ty + 28, w: R - L, label: b.to > span ? `→ ${end}` : end, state: ok ? 'muted' : 'err', props: { size: 'small', anchor: 'end' }, card: id });
      out.push({ key: `label-${id}`, kind: 'text', x: N ? L : 10, y: N ? y : y + 6, w: N ? 370 : 214, label: t(label), props: { size: 'small', wrap: N ? 0 : 34 }, card: id });
      out.push({ key: `tape-${id}`, kind: 'tape', x: L, y: ty, w: R - L, h: 26, state, label: until, props: { a: b.from / span, b: Math.min(b.to, span) / span, ticks: span, open: b.to > span }, card: id, seq: 1 });
      // At the end of the validity window a seal: ✓ while valid, ! close to the end, ⨯ stamped on the day it expires.
      const sealX = Math.max(x(b.from) + 4, Math.min(x(b.to), R) - 32);
      const stampNow = (!ok && (f.id === 'expired' || f.id === 'mem' || f.id === 'kexp')) || (f.id === 'soon' && id === 'leaf');
      out.push({ key: `seal-${id}`, kind: 'seal', x: sealX, y: ty - 1, state: ok ? (state === 'warn' ? 'warn' : 'ok') : 'err', card: id, seq: 1, motion: stampNow ? 'stamp' : undefined });
    });
    // Today: a line that glides along the tapes; drag it to the next quarter.
    const now = x(st.m === 12 ? 12.1 : st.m);
    const lineTop = top - 2, lineH = (N ? 34 : 18) + 4 * rh - 8;
    const canFwd = st.m < 15;
    out.push({
      key: 'today', kind: 'marker', x: now - 1, y: lineTop, w: 2, h: lineH, label: st.day ? dateOf(st.m, st.day) : dateOf(st.m), props: { anchor: st.m >= 12 ? 'end' : st.m === 0 ? 'start' : 'middle' }, card: 'clock',
      drag: canFwd ? { alt: 'act:fwd', axis: 'x', targets: [{ id: 'next', x: x(st.m + 3), y: lineTop + lineH / 2, r: 50, label: dateOf(st.m + 3, 1) }] } : undefined,
    });
    // The clients and the API server: an envelope reaches the server while its certificate holds.
    const stripY = N ? top + 26 + 4 * rh + 40 : top + 14 + 4 * rh + 26;
    const api = N ? { x: 246, y: stripY + 30, w: 138, h: 80 } : { x: 620, y: stripY + 24, w: 170, h: 90 };
    out.push({ key: 'api', kind: 'box', ...api, label: 'kube-apiserver', sub: 'apiserver.crt', state: st.broken === 'kubectl' ? 'err' : undefined, props: { fam: 'cp', shape: 'hex' }, card: 'leaf' });
    const refused = (who: 'kubectl' | 'kubelet' | 'mem') => (st.refused ? st.refused.includes(who) : st.broken === 'kubectl' || st.broken === who);
    const clients: ['kubectl' | 'kubelet' | 'mem', string, string, string][] = [
      ['kubectl', 'copy', 'kubectl', '~/.kube/config'],
      ['kubelet', 'kubelet', 'kubelet', 'kubelet-client-current.pem'],
      ['mem', 'mem', 'controller-manager', 'controller-manager.conf'],
    ];
    const serverExpired = st.broken === 'kubectl';
    if (serverExpired) out.push({ key: 'drop-note', kind: 'text', x: N ? 8 : 236, y: N ? stripY - 18 : stripY + 3 * 48 + 4, w: N ? 230 : 360, label: t(bi('клиенты сами обрывают соединение: сертификат сервера просрочен', 'the clients drop the connection themselves: the server’s certificate has expired')), state: 'err', props: { size: 'small' }, card: 'leaf' });
    clients.forEach(([who, card, name, file], k) => {
      const y = N ? stripY + k * 50 : stripY + k * 48;
      const bad = refused(who);
      const ew = N ? 150 : 200;
      const okX = N ? 92 : 416, badX = N ? 8 : 236;
      if (who === 'kubelet' && f.id === 'install') return;
      if (!N) out.push({ key: `client-${who}`, kind: 'text', x: 10, y: y + 14, w: 210, label: name, props: { mono: true }, card });
      const oldCopy = who === 'kubectl' && st.refused?.includes('kubectl');
      const sub = oldCopy ? (N ? t(bi('старая копия', 'old copy')) : `~/.kube/config · ${t(bi('старая копия', 'old copy'))}`) : N && who === 'kubelet' ? 'kubelet.conf' : N && who === 'mem' ? 'kubeconfig' : file;
      // The server's own certificate expired: the client checks it and drops the connection at its side, the envelope never leaves.
      if (serverExpired) out.push({ key: `env-${who}-drop`, kind: 'envelope', x: badX, y, w: ew, h: 40, label: N ? name : `→ kube-apiserver`, sub, state: 'broken', props: { seal: 'err' }, card, seq: 2, motion: 'shake' });
      else out.push({ key: `env-${who}`, kind: 'envelope', x: bad ? badX : okX, y, w: ew, h: 40, label: N ? name : `→ kube-apiserver`, sub, state: bad ? 'rejected' : undefined, props: { seal: bad ? 'err' : 'ok' }, card, seq: 2 });
    });
    return out;
  },
  below(f) {
    const st = f.state;
    // kubeadm prints dates as «Mar 01, 2027 08:04 UTC».
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const kd = (b: Bar) => { const [d, mo, y] = dateOf(b.to, b.day ?? 1).split('.'); return `${MON[Number(mo) - 1]} ${d}, ${y} 08:04 UTC`; };
    // kubeadm counts the time left from 08:04 of the issue day, so on the day of issue a one-year certificate shows 364d.
    const today = daysOf(st.m, st.day);
    const resid = (b: Bar) => (valid(b, st.m) ? `${daysOf(b.to, b.day ?? 1) - today - 1}d` : '<invalid>');
    const caYears = Math.floor((daysOf(120, 1) - today - 1) / 365);
    // What the administrator's kubectl answers: x509 while the server's certificate is expired, Unauthorized while its own copy is old.
    const old = st.refused?.includes('kubectl');
    const kubectl = st.broken === 'kubectl'
      ? `Unable to connect to the server: tls: failed to verify certificate: x509: certificate has expired or is not yet valid: current time ${dateOf(st.m).split('.').reverse().join('-')}T09:12:40Z is after ${dateOf(st.leaf.to, 1).split('.').reverse().join('-')}T08:04:11Z`
      : old ? 'error: You must be logged in to the server (Unauthorized)' : 'NAME       STATUS   ROLES           AGE    VERSION\ncp-1       Ready    control-plane   ' + `${Math.round(st.m * 30.4)}d`.padEnd(7) + 'v1.36.7';
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что ответит kubectl get nodes администратора', 'What the administrator’s kubectl get nodes answers'))), h('pre.dx-term', {}, `$ kubectl get nodes\n${kubectl}`),
      h('h5', {}, t(bi('Что покажет kubeadm certs check-expiration', 'What kubeadm certs check-expiration shows'))),
      h('pre.dx-term', {}, `$ kubeadm certs check-expiration\nCERTIFICATE                EXPIRES                  RESIDUAL TIME\nadmin.conf                 ${kd(st.leaf)}   ${resid(st.leaf)}\napiserver                  ${kd(st.leaf)}   ${resid(st.leaf)}\ncontroller-manager.conf    ${kd(st.leaf)}   ${resid(st.leaf)}\n\nCERTIFICATE AUTHORITY      EXPIRES                  RESIDUAL TIME\nca                         Mar 01, 2036 08:04 UTC   ${caYears}y`));
  },
};
