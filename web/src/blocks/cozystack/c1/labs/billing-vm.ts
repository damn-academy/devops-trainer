// Labs of module 8: c1.billing-vm «Машина с программой расчёта счетов»
// (lesson cozystack-app-teams.lab-billing-vm) and c1.billing-external
// «Машина отвечает снаружи» (lesson cozystack-app-teams.lab-billing-external),
// as the administrator of tenant academy. Facts: packages/apps/vm-disk and
// vm-instance of v1.8.0 (source.image.name from the default image collection,
// 20Gi images; disks in order with their bus; cloudInit; external,
// externalMethod PortList, externalPorts replacing the default [22]; Service
// vm-instance-<name> headless without external, LoadBalancer with it),
// kubevirt-instancetypes (u1.small 1 CPU 2Gi, u1.medium 1 CPU 4Gi), KubeVirt
// LiveUpdate (packages/system/kubevirt kubevirt-cr.yaml), golden 07-vm.txt,
// goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt (memory changes
// live by migration up to maxGuest, four times the boot size; a guest without
// virtio_mem keeps its MemTotal, and status.memory.guestCurrent shows it).
// The guest is the engine's Alpine Linux in v86 whatever image the disk names
// (engine/cozystack-kw/vm/README.md); it has nginx and no BusyBox httpd.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, VmFact } from '../../../../engine/cozystack-kw/lab-types';
import { NS, ACADEMY, app, isTrue, typedOk, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';

const DISKS = (system: string, systemSize: string, dataSize: string, cmt: (ru: string, en: string) => string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: system
  namespace: tenant-academy
spec:
  source:
    image:
      name: ${system}${cmt('впишите: ubuntu-24.04 из коллекции образов', 'fill in: ubuntu-24.04 from the image collection')}
  storage: ${systemSize}${cmt('впишите: 20Gi, не меньше образа', 'fill in: 20Gi, no less than the image')}
  storageClass: replicated
---
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: data
  namespace: tenant-academy
spec:
  storage: ${dataSize}${cmt('впишите: 3Gi, пустой диск для данных', 'fill in: 3Gi, an empty disk for the data')}
  storageClass: replicated
`;

/** cloud-config of the machine: the user, the page, the nginx config for port 8080 and the mark (vm/README.md). */
const CLOUD_INIT = `    #cloud-config
    users:
      - name: learner
        plain_text_passwd: lab-password
        lock_passwd: false
    write_files:
      - path: /srv/index.html
        content: hello-from-billing
      - path: /home/learner/nginx.conf
        content: |
          error_log /tmp/billing-error.log;
          pid /tmp/billing.pid;
          events {}
          http {
            access_log off;
            client_body_temp_path /tmp/billing-body;
            proxy_temp_path /tmp/billing-proxy;
            fastcgi_temp_path /tmp/billing-fastcgi;
            uwsgi_temp_path /tmp/billing-uwsgi;
            scgi_temp_path /tmp/billing-scgi;
            server { listen 8080; root /srv; }
          }
    runcmd:
      - [sh, -c, 'echo configured > /tmp/cloud-init-ran']
`;

const MACHINE = (type: string, first: string, second: string, extra: string, cmt: (ru: string, en: string) => string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: billing
  namespace: tenant-academy
spec:
  runStrategy: Always
  instanceType: ${type}${cmt('впишите: u1.small, один vCPU и 2 ГиБ памяти', 'fill in: u1.small, one vCPU and 2 GiB of memory')}
  instanceProfile: ubuntu
  disks:
  - name: ${first}${cmt('впишите: системный диск, с него машина загружается', 'fill in: the system disk, the machine boots from it')}
    bus: virtio
  - name: ${second}${cmt('впишите: диск данных', 'fill in: the data disk')}
    bus: sata
${extra}  cloudInit: |
${CLOUD_INIT}`;

const blankCmt = (lang: 'ru' | 'en') => (ru: string, en: string) => `        # ${lang === 'ru' ? ru : en}`;
const noCmt = () => '';

export const DISKS_YAML = DISKS('ubuntu-24.04', '20Gi', '3Gi', noCmt);
export const BILLING_YAML = MACHINE('u1.small', 'system', 'data', '', noCmt);

const vm = (c: CozyFacts): VmFact | undefined => c.vms.find((v) => v.ns === NS && v.name === 'billing');
const guest = (c: CozyFacts) => vm(c)?.guest;
/** A command typed in the guest matching `re`, also as one part of a compound line (`a; b`, `a && b`, `a | b`). */
const guestRan = (c: CozyFacts, re: RegExp) => (guest(c)?.commands ?? []).some((x) => x.split(/;|&&|\|\||\|/).some((part) => re.test(part)));
const gi = (q: unknown) => { const m = /^(\d+(?:\.\d+)?)(Gi|Mi|Ti)?$/.exec(String(q ?? '').trim()); return m ? Number(m[1]) * ({ Mi: 1 / 1024, Gi: 1, Ti: 1024 } as Record<string, number>)[m[2] ?? 'Gi'] : 0; };

export const billingVm: CozyLab = {
  id: 'c1.billing-vm',
  title: bi('Машина с программой расчёта счетов', 'A machine with the invoicing program'),
  intro: bi(
    'Старую программу расчёта счетов нельзя упаковать в контейнер, и ей нужна виртуальная машина. Вы закажете системный диск из коллекции образов и пустой диск данных, соберёте машину `billing` с cloud-init, войдёте в неё через последовательную консоль, найдёте оба диска и запустите в машине веб-сервер на порту 8080.',
    'The old invoicing program cannot be packed into a container and needs a virtual machine. You will order a system disk from the image collection and an empty data disk, build the `billing` machine with cloud-init, log in through the serial console, find both disks and start a web server on port 8080 in the machine.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [...ACADEMY],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  setup: (s) => ensureQuotaAtLeast(s, BROKERS_QUOTA),
  files: {
    'disks.yaml': bi(DISKS('""', '""', '""', blankCmt('ru')), DISKS('""', '""', '""', blankCmt('en'))),
    'billing.yaml': bi(MACHINE('""', '""', '""', '', blankCmt('ru')), MACHINE('""', '""', '""', '', blankCmt('en'))),
  },
  sample: {
    command: 'kubectl get vmdisks.apps.cozystack.io -n tenant-academy',
    output: 'NAME     READY   WORKLOADS   AGE   VERSION\ndata     True    True        2m    aea640fb39be\nsystem   True    True        2m    aea640fb39be',
  },
  parts: [
    {
      id: 'disks',
      title: bi('Два диска', 'Two disks'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. Машине нужны два диска: на системном стоит Linux из коллекции образов платформы, а на втором, пустом, будут лежать данные программы, чтобы систему можно было переустановить, не трогая их. Откройте заготовку командой `nano disks.yaml`, впишите системному диску образ `ubuntu-24.04` и размер `20Gi`, диску данных размер `3Gi` и примените файл командой `kubectl apply -f disks.yaml`. Образы коллекции занимают 20 ГиБ, поэтому диск-копия не может быть меньше.',
          'You work as `erin@example.org`, the administrator of the academy tenant. The machine needs two disks: the system disk carries Linux from the platform’s image collection, and the second, empty one will hold the program’s data, so that the system can be reinstalled without touching it. Open the draft with `nano disks.yaml`, give the system disk the `ubuntu-24.04` image and the size `20Gi`, the data disk the size `3Gi`, and apply the file with `kubectl apply -f disks.yaml`. The collection’s images take 20 GiB, so a copy cannot be smaller.',
        ),
      ],
      goals: [
        {
          id: 'disks-ordered',
          text: bi('Заказаны диск system из ubuntu-24.04 и пустой диск data на 3 ГиБ', 'The `system` disk from `ubuntu-24.04` and the empty 3 GiB disk `data` are ordered'),
          hint: bi('Впишите в `disks.yaml` образ `ubuntu-24.04`, размеры `20Gi` и `3Gi` и наберите `kubectl apply -f disks.yaml`.', 'Put the `ubuntu-24.04` image and the sizes `20Gi` and `3Gi` into `disks.yaml` and type `kubectl apply -f disks.yaml`.'),
          check: (f) => {
            const s = app(f.c, 'VMDisk', 'system'), d = app(f.c, 'VMDisk', 'data');
            // The application API may default an empty `source: {}`: a blank disk is one with no kind of source.
            const src = (d?.spec.source ?? {}) as Record<string, unknown>;
            const blank = !['image', 'http', 'disk', 'upload'].some((k) => src[k]);
            return (s?.spec.source as { image?: { name?: string } } | undefined)?.image?.name === 'ubuntu-24.04' && gi(s?.spec.storage) >= 20 && !!d && blank && gi(d.spec.storage) === 3;
          },
        },
      ],
    },
    {
      id: 'cdi',
      title: bi('Диски наполняются', 'The disks are populated'),
      minutes: '8–14',
      body: [
        bi(
          'Каждый диск платформа превращает в DataVolume, а CDI, импортёр дисков KubeVirt, наполняет его том. Системный диск получает копию образа из пространства имён `cozy-public`, а пустой диск готов почти сразу. Сами объекты DataVolume администратору тенанта не видны, зато их готовность платформа переносит в условия дисков. Следите за дисками командой `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`, пока у `system` и `data` в столбцах READY и WORKLOADS не будет True: WORKLOADS становится True, когда импорт тома закончен.',
          'The platform turns each disk into a DataVolume, and CDI, KubeVirt’s disk importer, fills its volume. The system disk gets a copy of the image from the `cozy-public` namespace, while the empty disk is ready almost at once. A tenant administrator does not see the DataVolume objects themselves, but the platform carries their readiness into the disks’ conditions. Watch the disks with `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w` until `system` and `data` show True under READY and WORKLOADS: WORKLOADS becomes True once the volume’s import is done.',
        ),
      ],
      goals: [
        {
          id: 'disks-ready',
          text: bi('Тома обоих дисков наполнены, диски готовы', 'The volumes of both disks are filled, and the disks are ready'),
          hint: bi('Наберите `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`.', 'Type `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`.'),
          check: (f) => ['system', 'data'].every((n) => {
            const a = app(f.c, 'VMDisk', n);
            return isTrue(a) && isTrue(a, 'workloadsReady') && f.c.dataVolumes.some((d) => d.ns === NS && d.name === `vm-disk-${n}` && d.phase === 'Succeeded');
          }),
        },
      ],
    },
    {
      id: 'machine',
      title: bi('Машина и cloud-init', 'The machine and cloud-init'),
      minutes: '14–22',
      body: [
        bi(
          'Откройте заготовку машины командой `nano billing.yaml`. Впишите тип `u1.small`, а в списке `disks` сначала `system`, потом `data`: машина загружается с первого диска. Описание cloud-init в заготовке уже есть. При первой загрузке оно создаст пользователя `learner` с паролем `lab-password`, положит страницу `/srv/index.html` и файл настроек веб-сервера `/home/learner/nginx.conf` и оставит отметку `/tmp/cloud-init-ran`. Примените файл командой `kubectl apply -f billing.yaml` и дождитесь, пока `kubectl get vminstances.apps.cozystack.io -n tenant-academy billing` покажет READY True.',
          'Open the machine’s draft with `nano billing.yaml`. Fill in the `u1.small` type, and in the `disks` list `system` first and `data` second: the machine boots from the first disk. The draft already has the cloud-init description. At the first boot it creates the `learner` user with the password `lab-password`, puts the `/srv/index.html` page and the web server’s config file `/home/learner/nginx.conf` in place, and leaves the mark `/tmp/cloud-init-ran`. Apply the file with `kubectl apply -f billing.yaml` and wait until `kubectl get vminstances.apps.cozystack.io -n tenant-academy billing` shows READY True.',
        ),
        bi(
          'Платформа создаст VirtualMachine и VirtualMachineInstance `vm-instance-billing` и под `virt-launcher-vm-instance-billing-…`, в котором работает машина. Администратору тенанта видна VirtualMachine: команда `kubectl get vm -n tenant-academy` покажет её состояние Running, а `kubectl get pods -n tenant-academy` — под `virt-launcher`.',
          'The platform creates the VirtualMachine and VirtualMachineInstance `vm-instance-billing` and the `virt-launcher-vm-instance-billing-…` pod, where the machine runs. A tenant administrator sees the VirtualMachine: `kubectl get vm -n tenant-academy` shows its status Running, and `kubectl get pods -n tenant-academy` shows the `virt-launcher` pod.',
        ),
      ],
      goals: [
        {
          id: 'vm-ready',
          text: bi('Машина billing типа u1.small работает с дисками system и data', 'The `billing` machine of type `u1.small` runs with the disks `system` and `data`'),
          hint: bi('Впишите в `billing.yaml` тип `u1.small` и диски `system` и `data` по порядку и наберите `kubectl apply -f billing.yaml`. Если порядок дисков вы исправили, когда машина уже работала, изменение ждёт перезапуска: у объекта VirtualMachine появится условие RestartRequired (его покажет `kubectl get vm -n tenant-academy vm-instance-billing -o yaml`). Перезапустите машину командой `virtctl restart vm-instance-billing -n tenant-academy` или сменой `runStrategy` на `Halted` и обратно на `Always`.', 'Put the `u1.small` type and the disks `system` and `data` in this order into `billing.yaml` and type `kubectl apply -f billing.yaml`. If you fixed the disk order while the machine was already running, the change waits for a restart: the VirtualMachine object gets the RestartRequired condition (`kubectl get vm -n tenant-academy vm-instance-billing -o yaml` shows it). Restart the machine with `virtctl restart vm-instance-billing -n tenant-academy` or by changing `runStrategy` to `Halted` and back to `Always`.'),
          check: (f) => {
            const a = app(f.c, 'VMInstance', 'billing'), v = vm(f.c);
            const init = String(a?.spec.cloudInit ?? '');
            return isTrue(a) && v?.phase === 'Running' && v.instanceType === 'u1.small' && (v.disks ?? []).map((d) => d.name).join(',') === 'system,data' && /name:\s*learner/.test(init) && init.includes('/srv/index.html');
          },
        },
      ],
    },
    {
      id: 'console',
      title: bi('Вход через последовательную консоль', 'Logging in through the serial console'),
      minutes: '22–28',
      body: [
        bi(
          'Откройте последовательную консоль машины командой `virtctl console -n tenant-academy vm-instance-billing`. Гостевая система учебной среды загружается и выполняет cloud-init ещё около трёх минут после того, как машина стала READY True, и всё это время консоль показывает служебные строки загрузки. Когда загрузка закончится, консоль предложит `login:`; если приглашения ещё нет, подождите и нажмите Enter. Войдите как `learner` с паролем `lab-password`. Приглашение повторяется само, если вход не завершить за минуту. Команда `cat /tmp/cloud-init-ran` напечатает `configured`, а `cat /srv/index.html` покажет страницу, и это значит, что cloud-init отработал. Строки `root login on \'ttyS0\'` и приглашение `lab:~#`, которые консоль может показать в конце загрузки, оставляет служебный вход учебной среды: через него платформа курса проверяет гостевую систему, и вам он не нужен. Выйти из консоли, оставив машину работать, можно сочетанием Ctrl+]. Ту же консоль показывает и веб-консоль Cozystack на вкладке «Console» страницы машины, а вкладка «VNC» в этой лабораторной не подключится: у машин учебной среды нет графического экрана, поэтому в веб-консоли в гостевую систему входят через вкладку «Console».',
          'Open the machine’s serial console: `virtctl console -n tenant-academy vm-instance-billing`. The guest of the lab environment boots and runs cloud-init for about three more minutes after the machine became READY True, and meanwhile the console shows the boot’s service lines. When the boot is over, the console offers `login:`; if the prompt is not there yet, wait and press Enter. Log in as `learner` with the password `lab-password`. The prompt comes back by itself if the login is not finished within a minute. Make sure cloud-init has run: `cat /tmp/cloud-init-ran` prints `configured`, and `cat /srv/index.html` prints the page. The lines `root login on \'ttyS0\'` and the `lab:~#` prompt that the console may show at the end of the boot come from the lab environment’s own login: the course platform checks the guest through it, and you do not need it. Ctrl+] leaves the console and keeps the machine running. The Cozystack console shows the same console on the Console tab of the machine’s page, while the VNC tab does not connect in this lab: the machines of the lab environment have no graphical screen, so in the web console you log in to the guest on the Console tab.',
        ),
      ],
      goals: [
        {
          id: 'guest-login',
          text: bi('Выполнен вход в гостевую систему как learner, отметка cloud-init прочитана', 'You logged in to the guest as `learner` and read the cloud-init mark'),
          hint: bi('Наберите `virtctl console -n tenant-academy vm-instance-billing`, войдите как `learner` и выполните `cat /tmp/cloud-init-ran`.', 'Type `virtctl console -n tenant-academy vm-instance-billing`, log in as `learner` and run `cat /tmp/cloud-init-ran`.'),
          check: (f) => guest(f.c)?.backend === 'v86' && !!guest(f.c)?.loggedIn && f.c.vmConsole.sessions.some((s) => s.ns === NS && /billing/.test(s.vm) && s.user === 'learner') && guestRan(f.c, /\bcat\s+\/tmp\/cloud-init-ran\b/),
        },
      ],
    },
    {
      id: 'lsblk',
      title: bi('Оба диска в гостевой системе', 'Both disks in the guest'),
      minutes: '28–32',
      body: [
        bi(
          'Выведите блочные устройства гостевой системы командой `lsblk`. Найдите среди них системный диск на 20 ГиБ и диск данных на 3 ГиБ: размеры совпадают с заказанными, а порядок — с порядком в списке `disks`. Имена устройств здесь отличаются от настоящей платформы. Учебная среда подключает оба диска одним и тем же контроллером, и Linux называет их `sda` и `sdb`, какую бы шину ни задавал `bus`, а `sr0` — привод компакт-дисков самой учебной среды. На настоящей платформе KubeVirt подключает диск с `bus: virtio` как `vda`, диск с `bus: sata` — как `sda`, а описание cloud-init приходит отдельным маленьким диском virtio.',
          'List the guest’s block devices with `lsblk`. Find among them the 20 GiB system disk and the 3 GiB data disk: the sizes are the ones you requested, and the disks come in the same order as in the `disks` list. The device names here differ from a real platform. The lab environment attaches both disks through the same controller, so Linux names them `sda` and `sdb` whatever bus `bus` sets, and `sr0` is the lab environment’s own CD drive. On a real platform KubeVirt attaches a disk with `bus: virtio` as `vda`, a disk with `bus: sata` as `sda`, and the cloud-init description arrives as a separate small virtio disk.',
        ),
      ],
      goals: [
        {
          id: 'disks-seen',
          text: bi('В гостевой системе выведены оба диска', 'You listed both disks in the guest'),
          hint: bi('В консоли машины наберите `lsblk`.', 'In the machine’s console type `lsblk`.'),
          check: (f) => guestRan(f.c, /^\s*(lsblk\b|cat\s+\/proc\/partitions\b)/) && (vm(f.c)?.disks ?? []).map((d) => gi(d.size)).join(',') === '20,3',
        },
      ],
    },
    {
      id: 'web',
      title: bi('Веб-сервис на порту 8080', 'The web service on port 8080'),
      minutes: '32–40',
      body: [
        bi(
          'Сами, без подсказки команды, запустите в гостевой системе веб-сервер, который отдаёт каталог `/srv` на порту 8080, и проверьте его ответ изнутри машины. Если nginx при запуске от имени `learner` напечатает `[alert] could not open error log file … Permission denied`, это не ошибка запуска: до чтения ваших настроек nginx пробует открыть системный журнал, куда обычный пользователь писать не может, а потом пишет туда, куда указывают настройки.',
          'On your own, with no command given, start a web server in the guest that serves the `/srv` directory on port 8080, and check its response from inside the machine. If nginx started as `learner` prints `[alert] could not open error log file … Permission denied`, the start has not failed: before reading your config nginx tries to open the system log, which an ordinary user cannot write to, and then logs where the config says.',
        ),
      ],
      goals: [
        {
          id: 'service-listens',
          text: bi('В гостевой системе слушает порт 8080, и ответ получен изнутри машины', 'Port 8080 listens in the guest, and its response is fetched from inside the machine'),
          hint: bi('В гостевой системе есть nginx, а файл его настроек с портом 8080 и каталогом `/srv` cloud-init положил в домашний каталог `learner`. Nginx нужно показать этот файл и каталог для временных файлов, куда пользователь может писать. Ответ проверьте клиентом HTTP, который есть в BusyBox, по адресу самой машины.', 'The guest has nginx, and cloud-init put its config file with port 8080 and the `/srv` directory into the home directory of `learner`. Nginx has to be given this file and a directory for temporary files that the user can write to. Check the response with the HTTP client BusyBox has, at the machine’s own address.'),
          check: (f) => (guest(f.c)?.listeningPorts ?? []).includes(8080) && guestRan(f.c, /\b(curl|wget)\b.*\b(127\.0\.0\.1|localhost)(:8080)\b/),
        },
      ],
    },
  ],
};

// ─── c1.billing-external ───────────────────────────────────────────────

const EXTERNAL = (on: string, port: string, cmt: (ru: string, en: string) => string) => `  external: ${on}${cmt('впишите: true, у машины будет внешний адрес', 'fill in: true, the machine gets an external address')}
  externalMethod: PortList
  externalPorts:
  - ${port}${cmt('впишите: порт веб-сервиса', 'fill in: the web service’s port')}
`;

/** The machine of c1.billing-vm with nginx started by cloud-init, for a direct link to c1.billing-external. */
const BILLING_RUNNING = BILLING_YAML.replace("      - [sh, -c, 'echo configured > /tmp/cloud-init-ran']\n", "      - [sh, -c, 'echo configured > /tmp/cloud-init-ran']\n      - [su, learner, -c, 'nginx -p /tmp/ -c /home/learner/nginx.conf']\n");

const svcRow = (c: CozyFacts, re: RegExp) => !!typedOk(c, /\bget\s+(svc|services?)\b/, [re]);

export const billingExternal: CozyLab = {
  id: 'c1.billing-external',
  title: bi('Машина отвечает снаружи', 'The machine responds from outside'),
  intro: bi(
    'Бухгалтерия будет открывать отчёты программы расчёта счетов из другого офиса. Вы откроете машине `billing` внешний адрес с портом веб-сервиса, обратитесь к нему из терминала, а затем добавите машине памяти и проверите, дошло ли изменение до работающей машины.',
    'Accounting will open the invoicing program’s reports from another office. You will open an external address with the web service’s port for the `billing` machine, call it from the terminal, and then give the machine more memory and check whether the change reached the running machine.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [...ACADEMY, ...DISKS_YAML.split('---\n'), BILLING_RUNNING],
  // The guest of the tab boots again after a page reload, and nginx the
  // learner started by hand in c1.billing-vm does not come back by itself:
  // start the guest in the background and nginx in it, as the text promises.
  async setup(s) {
    void (async () => {
      await s.until(bi('машина vm-instance-billing в состоянии Running', 'vm-instance-billing Running'), async () => (await s.kubectl(['get', 'vmi', '-n', NS, 'vm-instance-billing', '-o', 'jsonpath={.status.phase}'])).stdout === 'Running');
      await s.startGuest(NS, 'vm-instance-billing', { port: 8080, command: "su learner -c 'nginx -p /tmp/ -c /home/learner/nginx.conf'" });
    })().catch((e) => console.warn(`[c1.billing-external] guest: ${String(e)}`));
  },
  files: {
    'billing.yaml': bi(MACHINE('u1.small', 'system', 'data', EXTERNAL('""', '""', blankCmt('ru')), noCmt), MACHINE('u1.small', 'system', 'data', EXTERNAL('""', '""', blankCmt('en')), noCmt)),
  },
  sample: {
    command: 'curl http://<external address>:8080/',
    output: 'hello-from-billing',
  },
  parts: [
    {
      id: 'service',
      title: bi('Service машины', 'The machine’s Service'),
      minutes: '0–5',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. Машина `billing` работает, а nginx в ней отдаёт страницу на порту 8080. Выведите Service тенанта командой `kubectl get svc -n tenant-academy` и найдите `vm-instance-billing`. Внешнего адреса у него нет: в столбце CLUSTER-IP стоит None, это headless Service, то есть Service без собственного адреса, через который машину находят по имени внутри тенанта.',
          'You work as `erin@example.org`, the administrator of the academy tenant. The `billing` machine is running, and nginx in it serves a page on port 8080. List the tenant’s Services with `kubectl get svc -n tenant-academy` and find `vm-instance-billing`. It has no external address: the CLUSTER-IP column says None, a headless Service, one without an address of its own, through which the machine is found by name inside the tenant.',
        ),
      ],
      goals: [
        {
          id: 'svc-seen',
          text: bi('Найден Service vm-instance-billing без внешнего адреса', 'You found the `vm-instance-billing` Service without an external address'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => svcRow(f.c, /^vm-instance-billing\s+ClusterIP\s+None\s/m),
        },
      ],
    },
    {
      id: 'external',
      title: bi('Внешний адрес', 'An external address'),
      minutes: '5–12',
      body: [
        bi(
          'В домашней папке лежит `billing.yaml`, манифест машины из прошлой лабораторной с новыми полями `external`, `externalMethod` и `externalPorts` в разделе `spec`, сразу перед `cloudInit`. Откройте его командой `nano billing.yaml`, впишите `external: true` и в список `externalPorts` порт `8080`. Этот список заменяет список по умолчанию, в котором один порт 22, поэтому снаружи будет открыт только порт веб-сервиса. Примените файл командой `kubectl apply -f billing.yaml`.',
          'Your home directory has `billing.yaml`, the machine’s manifest from the previous lab with the new fields `external`, `externalMethod` and `externalPorts` in the `spec` section, right before `cloudInit`. Open it with `nano billing.yaml`, fill in `external: true` and the port `8080` in the `externalPorts` list. This list replaces the default list, which holds the single port 22, so only the web service’s port is open from outside. Apply the file with `kubectl apply -f billing.yaml`.',
        ),
        bi(
          'Платформа заменит Service `vm-instance-billing`: удалит прежний, без собственного адреса, и создаст новый типа LoadBalancer, который получит адрес из пула MetalLB. Следите за ним командой `kubectl get svc -n tenant-academy vm-instance-billing -w`, пока в столбце EXTERNAL-IP не появится адрес.',
          'The platform replaces the `vm-instance-billing` Service: it deletes the former one, which had no address of its own, and creates a new one of type LoadBalancer, which gets an address from the MetalLB pool. Watch it with `kubectl get svc -n tenant-academy vm-instance-billing -w` until an address appears under EXTERNAL-IP.',
        ),
      ],
      goals: [
        {
          id: 'external-on',
          text: bi('У машины внешний адрес с портом 8080', 'The machine has an external address with port 8080'),
          hint: bi('Впишите в `billing.yaml` значения `external: true` и порт `8080` и наберите `kubectl apply -f billing.yaml`.', 'Put `external: true` and the port `8080` into `billing.yaml` and type `kubectl apply -f billing.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'VMInstance', 'billing'), v = vm(f.c);
            return String(a?.spec.external) === 'true' && ((a?.spec.externalPorts ?? []) as unknown[]).map(Number).includes(8080) && !!v?.externalAddress && (v.externalPorts ?? []).some((p) => p.port === 8080);
          },
        },
      ],
    },
    {
      id: 'curl',
      title: bi('Запрос снаружи', 'A request from outside'),
      minutes: '12–18',
      body: [
        bi(
          'Отправьте запрос на внешний адрес машины и порт 8080: `curl http://<внешний адрес>:8080/`, подставив адрес из столбца EXTERNAL-IP. Ответит nginx из гостевой системы страницей, которую положил cloud-init. Запрос на порт 22 того же адреса не пройдёт: этого порта больше нет в списке, и cozy-proxy отбрасывает пакеты к нему ещё до машины. Машина не получает пакет и ничего не отвечает, даже отказом, поэтому curl сообщает не `Connection refused`, а `Connection timed out`.',
          'Send a request to the machine’s external address and port 8080: `curl http://<external address>:8080/`, with the address from the EXTERNAL-IP column. Nginx in the guest responds with the page cloud-init put in place. A request to port 22 of the same address fails: that port is no longer in the list, and cozy-proxy drops the packets to it before they reach the machine. The machine never gets the packet and sends no response, not even a rejection, so curl reports `Connection timed out` rather than `Connection refused`.',
        ),
        bi(
          'Гостевая система учебной платформы работает во вкладке браузера и после перезагрузки страницы загружается заново, от полутора до трёх минут; nginx в ней снова запускает подготовка этой лабораторной. Пока загрузка идёт, curl не может соединиться с машиной, и запрос нужно повторить через минуту.',
          'The training platform’s guest runs in the browser tab and boots again after the page reloads, which takes one and a half to three minutes; the preparation of this lab starts nginx in it again. While it boots, curl cannot connect to the machine, and the request should be repeated a minute later.',
        ),
      ],
      goals: [
        {
          id: 'curl-external',
          text: bi('curl на внешний адрес получил страницу из гостевой системы', 'curl to the external address got the page from the guest'),
          hint: bi('Наберите `curl http://<внешний адрес>:8080/` с адресом из `kubectl get svc -n tenant-academy vm-instance-billing`.', 'Type `curl http://<external address>:8080/` with the address from `kubectl get svc -n tenant-academy vm-instance-billing`.'),
          check: (f) => {
            const ip = vm(f.c)?.externalAddress;
            return !!ip && !!guest(f.c)?.curlReached && !!typedOk(f.c, new RegExp(`^curl\\b.*\\b${ip.replace(/\./g, '\\.')}:8080\\b`), ['hello-from-billing']);
          },
        },
      ],
    },
    {
      id: 'memory',
      title: bi('Больше памяти', 'More memory'),
      minutes: '18–30',
      body: [
        bi(
          'Сами, без подсказки команды, дайте машине `billing` больше памяти, сменив тип на `u1.medium`, и проверьте по объекту VirtualMachine, дошло ли изменение до работающей машины: в нём должен стоять новый тип, а условия RestartRequired быть не должно. Если платформа отметит, что изменению нужен перезапуск, перезапустите машину так, как это делали в уроке.',
          'On your own, with no command given, give the `billing` machine more memory by changing its type to `u1.medium`, and check on the VirtualMachine object whether the change reached the running machine: it must show the new type and no RestartRequired condition. If the platform marks that the change needs a restart, restart the machine the way the lesson did.',
        ),
      ],
      goals: [
        {
          id: 'type-live',
          text: bi('Машина работает с типом u1.medium, перезапуск не нужен', 'The machine runs with the `u1.medium` type, and no restart is needed'),
          hint: bi('Тип экземпляра — поле манифеста машины, который вы уже меняли в этой лабораторной. Тип, который применён к машине, и условие RestartRequired видны у объекта VirtualMachine, если вывести его целиком.', 'The instance type is a field of the machine’s manifest you have already changed in this lab. The type applied to the machine and the RestartRequired condition are shown on the VirtualMachine object when you print all of it.'),
          check: (f) => {
            const a = app(f.c, 'VMInstance', 'billing'), v = vm(f.c);
            // By the platform's state (review round 24.12.2026, ПРА-4/4: describe and jsonpath did not count).
            return a?.spec.instanceType === 'u1.medium' && v?.instanceType === 'u1.medium' && v.phase === 'Running' && !v.restartRequired;
          },
        },
      ],
    },
  ],
};
