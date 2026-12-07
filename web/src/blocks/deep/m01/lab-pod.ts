// Homework 2 «Под руками» (text-3.ru.md, deep.m01.lab-pod).
// A holder process (the pause container's role) keeps the network, UTS and
// IPC namespaces with the pod's address; two containers, `web` and
// `sidecar`, join them with their own PID and mount namespaces and roots
// from /lab/img.
//
// How the checks find the parts (the names are the learner's choice):
// - holder: a `sleep` process outside the host's network namespace whose
//   namespace holds 10.200.0.30 and whose UTS hostname is pod-a;
// - web: the PID namespace that contains an `httpd` process and shares the
//   holder's net/uts/ipc;
// - sidecar: any other PID namespace (not the host's, not web's) whose
//   processes share the holder's network namespace.
// Restart evidence: the probe remembers (in /run/.dt-pod-webs) the start time
// of every `httpd` it has seen outside the host's network namespace, so a
// restarted web shows up as an httpd that started before the current web's
// first process (namespace inode numbers are reused, start times are not).
// The current web's
// first process started (field 22 of /proc/<pid>/stat) after the sidecar's
// first process, and the sidecar's /log/out.txt (read as
// /proc/<pid>/root/log/out.txt) was written after web started and ends with
// `hello from web`.
//
// Platform contract (scripts/lab-deep/setup.sh): the base layer /lab/img/base
// has BusyBox applets (wget among them) and /usr/sbin/httpd, a link to
// busybox-extras; `lab-net` (BRIDGE_SETUP) brings up br-lab 10.200.0.1/24.
// The server is recognised by its comm, `httpd` (or `busybox-extras` when
// started by that name).

import { bi, type Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { S, src } from '../sources';
import { BRIDGE_SETUP, HOST, deepLab, hostMachine, out, type DeepGoal } from '../lab';
import { lab, practiceLesson } from '../practice';

const POD_IP = '10.200.0.30';

/**
 * Every process in a network namespace other than the host's: pid, comm,
 * namespaces, NSpid, start time in clock ticks since boot; then the holder
 * guess (a sleep with 10.200.0.30 in its namespace) with its hostname, and
 * for every PID 1 of a nested PID namespace the mtime and last line of its
 * /log/out.txt.
 */
const PROBE = `hostnet=$(readlink /proc/1/ns/net)
echo "@btime $(awk '/^btime/ { print $2 }' /proc/stat)"
echo "@now $(date +%s)"
for d in /proc/[0-9]*; do
  p=\${d#/proc/}
  n=$(readlink $d/ns/net 2>/dev/null) || continue
  [ "$n" = "$hostnet" ] && continue
  c=$(cat $d/comm 2>/dev/null)
  ns=""; for t in pid mnt uts ipc net; do ns="$ns $t=$(readlink $d/ns/$t | tr -dc 0-9)"; done
  st=$(sed 's/.*) //' $d/stat 2>/dev/null | cut -d' ' -f20)
  nsp=$(grep '^NSpid:' $d/status | cut -d: -f2 | tr -s ' \\t' ' ')
  echo "@p $p $c start=$st$ns nspid=$(echo $nsp | tr ' ' ',')"
  case "$c" in httpd|busybox-extras) echo $st >> /run/.dt-pod-webs;; esac
  if [ "$c" = sleep ] && nsenter -t $p -n ip -o -4 addr show 2>/dev/null | grep -q ' ${POD_IP}/24 '; then
    echo "@holder $p $(nsenter -t $p -u hostname)"
  fi
  case "$(echo $nsp | awk '{ print $NF }')" in 1)
    if [ -f $d/root/log/out.txt ]; then echo "@log $p $(stat -c %Y $d/root/log/out.txt) $(tail -n 1 $d/root/log/out.txt)"; fi
    echo "@hn $p $(nsenter -t $p -u hostname 2>/dev/null)";;
  esac
done
sort -un /run/.dt-pod-webs 2>/dev/null | sed '/^$/d; s/^/@webstart /'`;

const PROBES: LabProbe[] = [
  { id: 'pod', on: HOST, cmd: PROBE },
  { id: 'curl', on: HOST, cmd: `wget -qO- -T 5 http://${POD_IP}:8080/` },
];

interface P {
  pid: number;
  comm: string;
  start: number;
  ns: Record<string, string>;
  nspid: number[];
}

function parse(f: Facts) {
  const text = out(f, 'pod');
  const ps: P[] = [];
  for (const m of text.matchAll(/^@p (\d+) (\S+) start=(\d+)((?: \w+=\d*)+) nspid=([\d,]*)$/gm)) {
    const ns: Record<string, string> = {};
    for (const kv of m[4].trim().split(' ')) {
      const [k, v] = kv.split('=');
      ns[k] = v;
    }
    ps.push({ pid: Number(m[1]), comm: m[2], start: Number(m[3]), ns, nspid: m[5].split(',').filter(Boolean).map(Number) });
  }
  const hm = /^@holder (\d+) (\S*)$/m.exec(text);
  const holder = hm ? ps.find((p) => p.pid === Number(hm[1])) : undefined;
  const holderName = hm?.[2] ?? '';
  const inPod = holder ? ps.filter((p) => p.ns.net === holder.ns.net && p.pid !== holder.pid) : [];
  const web = inPod.find((p) => p.comm === 'httpd' || p.comm === 'busybox-extras');
  const webNs = web?.ns.pid;
  const others = inPod.filter((p) => p.ns.pid !== webNs && p.ns.pid !== holder?.ns.pid);
  // The sidecar's first process: PID 1 of the other PID namespace.
  const side = others.find((p) => p.nspid[p.nspid.length - 1] === 1) ?? others[0];
  const webFirst = inPod.filter((p) => p.ns.pid === webNs).sort((a, b) => a.start - b.start)[0];
  const logs = new Map<number, { mtime: number; last: string }>();
  for (const m of text.matchAll(/^@log (\d+) (\d+) ?(.*)$/gm)) logs.set(Number(m[1]), { mtime: Number(m[2]), last: m[3] });
  const hn = new Map<number, string>();
  for (const m of text.matchAll(/^@hn (\d+) ?(.*)$/gm)) hn.set(Number(m[1]), m[2].trim());
  const btime = Number(/^@btime (\d+)/m.exec(text)?.[1]) || 0;
  const webs = [...text.matchAll(/^@webstart (\d+)$/gm)].map((m) => Number(m[1]));
  return { holder, holderName, web, webFirst, side, logs, hn, btime, webs };
}

const shares = (a: P | undefined, b: P | undefined) => !!a && !!b && ['net', 'uts', 'ipc'].every((t) => a.ns[t] === b.ns[t]);
const separate = (a: P | undefined, b: P | undefined) => !!a && !!b && ['pid', 'mnt'].every((t) => a.ns[t] !== b.ns[t]);

const containersOk = (f: Facts): boolean => {
  const x = parse(f);
  return shares(x.web, x.holder) && shares(x.side, x.holder) && separate(x.web, x.holder) && separate(x.side, x.holder) && separate(x.web, x.side) && x.hn.get(x.side?.pid ?? -1) !== undefined && [...x.hn.values()].every((h) => h === 'pod-a');
};

const say = (ru: string, en: string): Bi => bi(ru, en);

export const POD_TASKS: DeepGoal[] = [
  {
    id: 'holder',
    prompt: bi(
      'Процесс-держатель работает в собственном сетевом пространстве имён с адресом `10.200.0.30/24`, и его имя машины — `pod-a`.',
      'The holder process runs in its own network namespace with the address `10.200.0.30/24`, and its hostname is `pod-a`.',
    ),
    reads: ['pod'],
    check: {
      when: (f) => !!parse(f).holder && parse(f).holderName === 'pod-a',
      fail: [
        { if: (f) => !!parse(f).holder && parse(f).holderName !== 'pod-a', say: say('Держатель найден, но имя машины в его пространстве имён UTS не `pod-a`.', 'The holder is found, but the machine name in its UTS namespace is not `pod-a`.') },
        {
          if: (f) => !parse(f).holder,
          say: say(
            'Процесса `sleep` в своём сетевом пространстве имён с адресом 10.200.0.30/24 на машине нет.',
            'There is no `sleep` process on the machine in its own network namespace with the address 10.200.0.30/24.',
          ),
        },
      ],
    },
  },
  {
    id: 'containers',
    prompt: bi(
      'Контейнеры `web` и `sidecar` работают в пространствах имён сети, UTS и IPC держателя, а пространства PID и монтирования у каждого свои, поэтому в обоих контейнерах имя машины — `pod-a`.',
      'The containers `web` and `sidecar` run in the holder’s network, UTS and IPC namespaces, each with its own PID and mount namespaces, so the hostname in both containers is `pod-a`.',
    ),
    reads: ['pod'],
    check: {
      when: containersOk,
      fail: [
        { if: (f) => !parse(f).web, say: say('В сетевом пространстве имён держателя нет процесса `httpd`.', 'There is no `httpd` process in the holder’s network namespace.') },
        { if: (f) => !parse(f).side, say: say('В сетевом пространстве имён держателя нет второго контейнера, `sidecar`.', 'There is no second container, `sidecar`, in the holder’s network namespace.') },
        {
          if: (f) => { const x = parse(f); return !separate(x.web, x.holder) || !separate(x.side, x.holder) || !separate(x.web, x.side); },
          say: say('Пространства имён PID и монтирования у каждого контейнера должны быть свои.', 'Every container must have its own PID and mount namespaces.'),
        },
      ],
    },
  },
  {
    id: 'curl',
    prompt: bi('С хоста команда `curl 10.200.0.30:8080` возвращает строку `hello from web`.', 'From the host, the command `curl 10.200.0.30:8080` returns the line `hello from web`.'),
    reads: ['curl'],
    check: { when: (f) => /hello from web/.test(out(f, 'curl')) },
  },
  {
    id: 'restart',
    prompt: bi(
      'После перезапуска `web` контейнер `sidecar` снова получает от него ответы и дописывает в свой файл `out.txt` строки `hello from web` с меткой времени позже перезапуска.',
      'After `web` is restarted, the `sidecar` container gets replies from it again and appends `hello from web` lines to its file `out.txt`, with timestamps later than the restart.',
    ),
    reads: ['pod'],
    after: true,
    check: {
      when: (f) => {
        const x = parse(f);
        if (!containersOk(f) || !x.webFirst || !x.side) return false;
        const log = x.logs.get(x.side.pid);
        const webStart = x.btime + Math.floor(x.webFirst.start / 100);
        const restarted = x.webs.some((st) => st < x.webFirst.start);
        return restarted && x.webFirst.start > x.side.start && !!log && log.mtime > webStart && /hello from web/.test(log.last);
      },
      fail: [
        {
          if: (f) => { const x = parse(f); return !!x.webFirst && !x.webs.some((st) => st < x.webFirst!.start); },
          say: say('Проверка пока видела только один запуск контейнера `web`. Завершите `web` и запустите его заново, не трогая `sidecar`. Если `web` не завершается от обычного `kill`, вспомните урок о процессе номер 1: сигнал TERM ему без обработчика не доставляется.', 'So far the check has seen only one start of the container `web`. If `web` does not end on a plain `kill`, remember the lesson about process 1: TERM is not delivered to it without a handler. End `web` and start it again without touching `sidecar`.'),
        },
        {
          if: (f) => { const x = parse(f); return !!x.webFirst && !!x.side && x.webFirst.start <= x.side.start; },
          say: say('Контейнер `web` запущен раньше `sidecar` и с тех пор не перезапускался. Завершите `web` и запустите его заново.', 'The container `web` was started before `sidecar` and has not been restarted since. End `web` and start it again.'),
        },
        {
          if: (f) => { const x = parse(f); return !!x.side && !x.logs.get(x.side.pid); },
          say: say('В корне `sidecar` нет файла `/log/out.txt`.', 'There is no `/log/out.txt` in the root of `sidecar`.'),
        },
      ],
    },
    explain: bi(
      'Вы повторили, зачем в каждом поде есть контейнер pause: он держит сетевое пространство имён и адрес пода, пока контейнеры с приложениями перезапускаются.',
      'You have repeated why every pod has a pause container: it holds the pod’s network namespace and address while the application containers restart.',
    ),
  },
];

export const POD_LAB = deepLab({
  id: 'hw.pod',
  machines: [hostMachine(bi('хост', 'the host'), BRIDGE_SETUP)],
  probes: PROBES,
  tasks: POD_TASKS,
});

export const hwPod = practiceLesson({
  id: 'deep.m01.lab-pod',
  summary: bi(
    'Под из двух контейнеров с общими сетью, UTS и IPC, собранный так, как его собирает Kubernetes с помощью контейнера pause.',
    'A pod of two containers sharing the network, UTS and IPC, built the way Kubernetes builds one with the pause container.',
  ),
  title: bi('Лабораторная: собрать под вручную', 'Lab: build a pod by hand'),
  minutes: 60,
  theory: { slug: 'by-hand', title: bi('Контейнер руками', 'A container by hand') },
  intro: bi(
    'Соберите «под» из двух контейнеров так, как это делает Kubernetes. Сначала запустите процесс-держатель, аналог контейнера `pause`: процесс `sleep infinity` в новых сетевом, UTS и IPC пространствах имён, с адресом `10.200.0.30/24` через мост `br-lab` и именем машины `pod-a`. Затем запустите два контейнера, у каждого свои пространства имён PID и монтирования и свой корень из `/lab/img`, но сеть, UTS и IPC — держателя. Первый контейнер, `web`, запускает веб-сервер `httpd -f -p 8080 -h /www` с файлом `/www/index.html`, в котором написано `hello from web`. Второй, `sidecar`, раз в пять секунд забирает эту страницу с адреса `localhost:8080` и дописывает ответ в файл `/log/out.txt` своего корня. Затем завершите контейнер `web`, запустите его заново и убедитесь, что адрес пода не изменился и `sidecar` снова получает ответы.',
    'Build a “pod” of two containers the way Kubernetes does it. First start a holder process, the counterpart of the `pause` container: the process `sleep infinity` in new network, UTS and IPC namespaces, with the address `10.200.0.30/24` through the bridge `br-lab` and the machine name `pod-a`. Then start two containers, each with its own PID and mount namespaces and its own root from `/lab/img`, but with the holder’s network, UTS and IPC. The first container, `web`, runs the web server `httpd -f -p 8080 -h /www` with a file `/www/index.html` that says `hello from web`. The second, `sidecar`, fetches this page from `localhost:8080` every five seconds and appends the answer to the file `/log/out.txt` in its own root. Then end the container `web`, start it again and make sure the pod’s address has not changed and `sidecar` gets answers again.',
  ),
  sources: src([S.k8sPods, S.namespaces, S.nsenter, S.unshare, S.netNs], [S.ruK8sPods, S.namespaces, S.nsenter, S.unshare]),
  sections: [lab('lab', POD_LAB), { id: 'after', kind: 'text', step: 'review', body: POD_TASKS[3].explain! }],
});
