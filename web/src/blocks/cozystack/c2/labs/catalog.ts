// Lab c2.catalog «Каталог для клиентов» (module 5, lesson lab-catalog).
// C2-DESIGN «Модуль 5»; goldens/1.8.0/stand-c2-2026-12-24/07 (NATS off and on)
// and 08 (instance types, the image collection with one image).
//
// Start: the Vellum tree, Nordline has an order of kind NATS (events), the
// catalog still offers NATS, the image collection is not enabled and there is
// no type u1.c2large. The learner, the platform administrator, finds who has
// NATS orders, takes NATS out of the catalog (disabledPackages first, then the
// Package by hand, because the Package carries helm.sh/resource-policy: keep),
// names what became of the ordered NATS, enables vm-default-images with one
// image through a Package created beforehand with the platform release's
// ownership metadata, orders a disk from that image as Nordline, adds the
// instance type u1.c2large and sees Nordline's machine of that type Ready.
// Wrong paths, told in `why`: waiting after disabledPackages (keep), deleting
// the Package without the list (the platform release creates it again), a
// Package without the ownership metadata (Helm refuses to adopt it) and the
// collection enabled without a list (sixteen images, 320Gi).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { answered, choice, type ChoiceOption } from '../../c1/labs/common';
import { NORDLINE, TREE, createIfMissing, isReady, json, patch, typedSince } from './b-common';

const ID = 'c2.catalog';
const WHO = 'platform-admin';
const NATS_PKG = 'cozystack.nats-application';
const VDI_PKG = 'cozystack.vm-default-images';
const PLATFORM_PKG = 'cozystack.cozystack-platform';
const TYPE = 'u1.c2large';
const IMAGE = 'alpine-3.21';

/** The order of golden 07, in Nordline's namespace. */
const NATS_EVENTS = `apiVersion: apps.cozystack.io/v1alpha1
kind: NATS
metadata:
  name: events
  namespace: ${NORDLINE}
spec:
  replicas: 1
  storageClass: local
`;

/** golden 08 vdi.yaml without the ownership metadata: the learner adds it (lesson cozy.helm-adoption). */
export const VDI_FILE = bi(`# The image collection with one image (goldens 1.8.0, transcript 08).
# Enabling cozystack.vm-default-images without a Package of your own imports
# all sixteen images of the chart, about 320Gi.
# Add what the platform release needs to adopt this Package.
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: ${VDI_PKG}
spec:
  variant: default
  components:
    vm-default-images:
      values:
        images:
        - name: ${IMAGE}
          url: https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/cloud/nocloud_alpine-3.21.7-x86_64-bios-cloudinit-r0.qcow2
          storage: 1Gi
          storageClass: replicated
          os: {family: Linux, name: Alpine, version: "3.21"}
          architecture: amd64
`, `# The image collection with one image (goldens 1.8.0, transcript 08).
# Enabling cozystack.vm-default-images without a Package of your own imports
# all sixteen images of the chart, about 320Gi.
# Add what the platform release needs to adopt this Package.
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: ${VDI_PKG}
spec:
  variant: default
  components:
    vm-default-images:
      values:
        images:
        - name: ${IMAGE}
          url: https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/cloud/nocloud_alpine-3.21.7-x86_64-bios-cloudinit-r0.qcow2
          storage: 1Gi
          storageClass: replicated
          os: {family: Linux, name: Alpine, version: "3.21"}
          architecture: amd64
`);

const PKG_ADOPT = `metadata:
  name: ${VDI_PKG}
  labels: {app.kubernetes.io/managed-by: Helm}
  annotations:
    meta.helm.sh/release-name: cozystack-platform
    meta.helm.sh/release-namespace: cozy-system
    helm.sh/resource-policy: keep`;

const DISABLE = `kubectl patch package ${PLATFORM_PKG} --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":["${NATS_PKG}"]}}}}}}'`;
const ENABLE = `kubectl patch package ${PLATFORM_PKG} --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"enabledPackages":["${VDI_PKG}"]}}}}}}'`;

const pkg = (c: CozyFacts, name: string) => (c.packages ?? []).find((p) => p.name === name);
const disabled = (c: CozyFacts) => (c.bundles?.disabled ?? []).includes(NATS_PKG);
const enabled = (c: CozyFacts) => (c.bundles?.enabled ?? []).includes(VDI_PKG);
const natsKind = (c: CozyFacts) => (c.catalog?.kinds ?? []).includes('NATS');
const images = (c: CozyFacts) => c.catalog?.images ?? [];
const platformRelease = (c: CozyFacts) => c.releases.find((r) => r.ns === 'cozy-system' && r.name === 'cozystack-platform');
const natsRelease = (c: CozyFacts) => c.releases.find((r) => r.ns === NORDLINE && r.name === 'nats-events');
const vdiImages = (c: CozyFacts) => ((pkg(c, VDI_PKG)?.values?.['vm-default-images'] as { images?: { name: string }[] } | undefined)?.images ?? []);
const imageDisk = (c: CozyFacts) => c.apps.find((a) => a.kind === 'VMDisk' && a.ns === NORDLINE && (a.spec.source as { image?: { name?: string } } | undefined)?.image?.name === IMAGE);
const typeVm = (c: CozyFacts) => c.apps.find((a) => a.kind === 'VMInstance' && a.ns === NORDLINE && a.spec.instanceType === TYPE);

const WHO_HAS: ChoiceOption[] = [
  { text: bi('Nordline, заказ events', 'Nordline, the order events'), right: true, why: bi('`kubectl get natses -A` показывает один заказ: `events` в `tenant-vellum-nordline`. Это клиент, которого нужно предупредить до выключения.', '`kubectl get natses -A` shows one order: `events` in `tenant-vellum-nordline`. That is the customer to warn before switching off.') },
  { text: bi('Команда «Заказы»', 'The Orders team'), right: false, why: bi('В `tenant-vellum-orders` нет заказов NATS. Посмотрите на столбец NAMESPACE в выводе `kubectl get natses -A`.', 'There are no NATS orders in `tenant-vellum-orders`. Look at the NAMESPACE column of `kubectl get natses -A`.') },
  { text: bi('Ни у кого, выключать можно сразу', 'Nobody, it can be switched off at once'), right: false, why: bi('Список не пуст: в `tenant-vellum-nordline` есть заказ `events`.', 'The list is not empty: `tenant-vellum-nordline` has the order `events`.') },
];

const FATE: ChoiceOption[] = [
  {
    text: bi('Работает дальше, но клиент его больше не видит', 'It keeps running, but the customer no longer sees it'),
    right: true,
    why: bi('Релизы `nats-events` и `nats-events-system` и их поды остались, а вида `NATS` в API больше нет, поэтому Nordline не может ни посмотреть, ни удалить свой заказ. Заказы закрывают до выключения.', 'The releases `nats-events` and `nats-events-system` and their pods remain, while the kind `NATS` is gone from the API, so Nordline can neither see nor delete its order. Orders are closed before switching off.'),
  },
  { text: bi('Удалён вместе с пакетом', 'Deleted together with the package'), right: false, why: bi('Посмотрите `kubectl get hr -n tenant-vellum-nordline`: релиз `nats-events` на месте. Удаление пакета убирает только определение вида и его релиз `nats-rd`.', 'Look at `kubectl get hr -n tenant-vellum-nordline`: the release `nats-events` is in place. Deleting the package removes only the kind’s definition and its release `nats-rd`.') },
  { text: bi('Остановлен, данные сохранены', 'Stopped, its data kept'), right: false, why: bi('Поды `nats-events` продолжают работать: `kubectl get pods -n tenant-vellum-nordline` показывает их. Платформа ничего не останавливает, она только перестаёт показывать вид.', 'The `nats-events` pods keep running: `kubectl get pods -n tenant-vellum-nordline` shows them. The platform stops nothing; it only stops showing the kind.') },
];

/** The image collection the facts show is the lab's one image, imported. */
const collectionDone = (c: CozyFacts) => {
  const p = pkg(c, VDI_PKG);
  const list = images(c);
  return enabled(c) && !!p?.ownedByPlatform && vdiImages(c).length === 1 && list.length === 1 && list[0].image === IMAGE && list[0].phase === 'Succeeded';
};

export const catalogLab: CozyLab = {
  id: ID,
  title: bi('Каталог для клиентов', 'The catalog for customers'),
  intro: bi(
    'Вы администратор платформы «Веллума». За одну смену вы уберёте из каталога NATS так, чтобы ничьи данные не пропали без предупреждения, включите коллекцию образов с одним образом вместо шестнадцати и добавите клиентам свой тип машины.',
    'You are Vellum’s platform administrator. In one shift you will take NATS out of the catalog so that nobody’s data is lost without warning, switch on the image collection with one image instead of sixteen and add a machine type of your own for customers.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: TREE,
  files: { 'vdi.yaml': VDI_FILE },
  async setup(p) {
    const reached = new Set(p.reached);
    const platform = await json(p, 'package', PLATFORM_PKG);
    const bundles = platform?.spec?.components?.platform?.values?.bundles ?? {};
    const off: string[] = bundles.disabledPackages ?? [];
    const on: string[] = bundles.enabledPackages ?? [];
    // NATS is in the catalog at the start: out of the list, and its Package back (the platform release recreates it).
    if (!reached.has('disabled') && off.includes(NATS_PKG)) await patch(p, ['package', PLATFORM_PKG], { spec: { components: { platform: { values: { bundles: { disabledPackages: off.filter((x) => x !== NATS_PKG) } } } } } });
    // The collection is not enabled at the start: out of the list, its Package and images gone. The C0 and C1
    // platform has the sixteen images in place from boot (vm/images.ts); this lab starts without them.
    if (!reached.has('collection')) {
      if (on.includes(VDI_PKG)) await patch(p, ['package', PLATFORM_PKG], { spec: { components: { platform: { values: { bundles: { enabledPackages: on.filter((x) => x !== VDI_PKG) } } } } } });
      await p.kubectl(['delete', 'package', VDI_PKG, '--ignore-not-found', '--wait=false']);
      await p.kubectl(['delete', 'datavolumes.cdi.kubevirt.io', '-n', 'cozy-public', '--all', '--wait=false']);
      await p.kubectl(['delete', 'pvc', '-n', 'cozy-public', '--all', '--wait=false']);
    }
    if (!reached.has('instancetype')) await p.kubectl(['delete', 'virtualmachineclusterinstancetype', TYPE, '--ignore-not-found']);
    if (!reached.has('gone')) {
      await p.until(bi('вид NATS возвращается в каталог', 'the kind NATS comes back to the catalog'), async () => /\bnatses\b/.test((await p.kubectl(['api-resources', '--api-group=apps.cozystack.io'])).stdout), 300_000);
      await createIfMissing(p, NATS_EVENTS);
      await p.until(bi('у Nordline появляется релиз nats-events', 'Nordline gets the release nats-events'), async () => !!(await json(p, 'hr', '-n', NORDLINE, 'nats-events')), 300_000);
    }
  },
  sample: {
    command: `kubectl get package ${NATS_PKG} -o yaml | head -8`,
    output: 'apiVersion: cozystack.io/v1alpha1\nkind: Package\nmetadata:\n  annotations:\n    helm.sh/resource-policy: keep\n    meta.helm.sh/release-name: cozystack-platform\n    meta.helm.sh/release-namespace: cozy-system\n  creationTimestamp: "2026-12-24T18:30:39Z"',
  },
  parts: [
    {
      id: 'orders',
      title: bi('Кто заказывал NATS', 'Who ordered NATS'),
      minutes: '0–5',
      body: [
        bi(
          'Вы работаете в терминале от имени администратора платформы. Прежде чем убирать вид из каталога, найдите всех, кто его уже заказал: заказы видны во всех тенантах командой `kubectl get natses -A`.',
          'You work in the terminal as the platform administrator. Before taking a kind out of the catalog, find everyone who has already ordered it: the orders of all tenants show with `kubectl get natses -A`.',
        ),
        choice(`${ID}/who`, bi('У кого есть заказы NATS?', 'Who has NATS orders?'), WHO_HAS),
      ],
      goals: [
        {
          id: 'found',
          text: bi('Найдены заказы NATS во всех тенантах', 'You found the NATS orders in all tenants'),
          hint: bi('Наберите `kubectl get natses -A` и ответьте на вопрос под текстом шага.', 'Type `kubectl get natses -A` and answer the question below the step’s text.'),
          check: (f) => typedSince(f.c, f.since ?? 0, /\bget\s+(nats|natses|natses\.apps\.cozystack\.io)\b.*(-A\b|--all-namespaces)/, (o) => o.includes(NORDLINE)).length > 0 && answered(`${ID}/who`),
        },
      ],
    },
    {
      id: 'off',
      title: bi('NATS уходит из каталога', 'NATS leaves the catalog'),
      minutes: '5–15',
      body: [
        bi(
          'Выключите пакет для всей платформы: внесите `' + NATS_PKG + '` в `bundles.disabledPackages` пакета `' + PLATFORM_PKG + '` командой `' + DISABLE + '`. Затем проверьте, пропал ли вид, командой `kubectl api-resources --api-group=apps.cozystack.io | grep -i nats`. Если вид на месте, посмотрите на сам объект Package командой `kubectl get package ' + NATS_PKG + ' -o yaml` и решите, что ещё нужно сделать.',
          'Switch the package off for the whole platform: add `' + NATS_PKG + '` to `bundles.disabledPackages` of the package `' + PLATFORM_PKG + '` with `' + DISABLE + '`. Then check whether the kind is gone with `kubectl api-resources --api-group=apps.cozystack.io | grep -i nats`. If the kind is still there, look at the Package object itself with `kubectl get package ' + NATS_PKG + ' -o yaml` and decide what else needs doing.',
        ),
        choice(`${ID}/fate`, bi('Что стало с NATS, который Nordline уже заказал?', 'What became of the NATS Nordline had already ordered?'), FATE),
      ],
      goals: [
        {
          id: 'disabled',
          text: bi('Пакет NATS внесён в disabledPackages', 'The NATS package is in disabledPackages'),
          hint: bi('Наберите `' + DISABLE + '`.', 'Type `' + DISABLE + '`.'),
          check: (f) => disabled(f.c),
        },
        {
          id: 'gone',
          text: bi('Вида NATS больше нет в apps.cozystack.io', 'The kind NATS is gone from apps.cozystack.io'),
          hint: bi('У объекта Package есть аннотация `helm.sh/resource-policy: keep`: релиз платформы перестаёт им управлять, но не удаляет его. Удалите Package сами, когда пакет уже в списке выключенных.', 'The Package object carries the annotation `helm.sh/resource-policy: keep`: the platform release stops managing it but does not delete it. Delete the Package yourself once the package is in the disabled list.'),
          answer: bi('Наберите `kubectl delete package ' + NATS_PKG + '`.', 'Type `kubectl delete package ' + NATS_PKG + '`.'),
          check: (f) => disabled(f.c) && !pkg(f.c, NATS_PKG) && !natsKind(f.c),
          why: (f) => {
            if (!disabled(f.c) && !pkg(f.c, NATS_PKG)) return bi('Package удалён, но пакета нет в `disabledPackages`, и при следующем обновлении релиз платформы создаст его снова.', 'The Package is deleted, but the package is not in `disabledPackages`, so the next upgrade of the platform release will create it again.');
            if (disabled(f.c) && pkg(f.c, NATS_PKG)?.keep) return bi('Пакет в списке выключенных, но объект Package остался: у него `helm.sh/resource-policy: keep`, и релиз платформы его не удаляет. Сколько ни ждите, вид не пропадёт сам.', 'The package is in the disabled list, but the Package object remains: it carries `helm.sh/resource-policy: keep`, and the platform release does not delete it. However long you wait, the kind will not go by itself.');
            if (!pkg(f.c, NATS_PKG) && natsKind(f.c)) return bi('Package удалён, определение вида уходит вместе с релизом `nats-rd`; через несколько секунд API-сервер перестанет показывать вид.', 'The Package is deleted; the kind’s definition goes with the release `nats-rd`, and in a few seconds the API server stops showing the kind.');
            return undefined;
          },
        },
        {
          id: 'fate',
          text: bi('Найдено, что стало с заказанным NATS', 'You found what became of the ordered NATS'),
          hint: bi('Посмотрите `kubectl get hr -n ' + NORDLINE + '` и `kubectl get pods -n ' + NORDLINE + '`, затем ответьте на вопрос под текстом шага.', 'Look at `kubectl get hr -n ' + NORDLINE + '` and `kubectl get pods -n ' + NORDLINE + '`, then answer the question below the step’s text.'),
          check: (f) => f.done.has('gone') && !!natsRelease(f.c) && answered(`${ID}/fate`),
        },
      ],
    },
    {
      id: 'images',
      title: bi('Коллекция с одним образом', 'A collection of one image'),
      minutes: '15–30',
      body: [
        bi(
          'Включите коллекцию образов так, чтобы в неё попал один образ Alpine, а не все шестнадцать на 320\u00a0ГиБ. В домашней папке лежит `vdi.yaml`: это объект Package со списком из одного образа. Релиз платформы примет такой Package, только если на нём есть метаданные владения этого релиза, поэтому сначала допишите их, затем создайте объект и только потом внесите пакет в `bundles.enabledPackages` командой `' + ENABLE + '`. Ход загрузки видно командой `kubectl get dv -n cozy-public`. Когда образ загрузится, переключитесь в списке «Работать как» на администратора Nordline и закажите диск `VMDisk` на 2\u00a0ГиБ с `source.image.name: ' + IMAGE + '` и классом `replicated`.',
          'Switch on the image collection so that it gets one Alpine image, not all sixteen of 320\u00a0GiB. Your home folder holds `vdi.yaml`: a Package object with a list of one image. The platform release accepts such a Package only if it carries that release’s ownership metadata, so first add it, then create the object, and only then add the package to `bundles.enabledPackages` with `' + ENABLE + '`. The import progress shows with `kubectl get dv -n cozy-public`. Once the image is loaded, switch to Nordline’s administrator in the “Act as” list and order a 2\u00a0GiB `VMDisk` with `source.image.name: ' + IMAGE + '` and the class `replicated`.',
        ),
      ],
      goals: [
        {
          id: 'collection',
          text: bi('Коллекция включена, в cozy-public загружен один образ', 'The collection is on, and one image is loaded into cozy-public'),
          hint: bi('В `vdi.yaml` не хватает метки `app.kubernetes.io/managed-by: Helm` и аннотаций `meta.helm.sh/release-name`, `meta.helm.sh/release-namespace` и `helm.sh/resource-policy: keep`. Создайте Package до того, как внесёте пакет в список.', '`vdi.yaml` lacks the label `app.kubernetes.io/managed-by: Helm` and the annotations `meta.helm.sh/release-name`, `meta.helm.sh/release-namespace` and `helm.sh/resource-policy: keep`. Create the Package before adding the package to the list.'),
          answer: bi('Замените блок metadata в `vdi.yaml` на\n```\n' + PKG_ADOPT + '\n```\nнаберите `kubectl apply -f vdi.yaml`, затем `' + ENABLE + '`.', 'Replace the metadata block of `vdi.yaml` with\n```\n' + PKG_ADOPT + '\n```\ntype `kubectl apply -f vdi.yaml`, then `' + ENABLE + '`.'),
          check: (f) => collectionDone(f.c),
          why: (f) => {
            const hr = platformRelease(f.c);
            if (hr?.ready?.status === 'False' && /invalid ownership metadata/.test(hr.ready.message ?? '')) return bi('Релиз платформы не смог принять ваш Package: «' + hr.ready.message + '». Допишите метку и аннотации владения и примените файл снова.', 'The platform release could not adopt your Package: “' + hr.ready.message + '”. Add the ownership label and annotations and apply the file again.');
            if (images(f.c).length > 1) return bi(`В cozy-public загружается ${images(f.c).length} образов: пакет включили без своего списка, и чарт взял все образы по умолчанию. Оставьте в Package один образ, лишние тома удалит обновление релиза.`, `${images(f.c).length} images are loading into cozy-public: the package was enabled without a list of its own, and the chart took all its default images. Leave one image in the Package; the release upgrade deletes the extra volumes.`);
            if (enabled(f.c) && images(f.c).length === 1 && images(f.c)[0].phase !== 'Succeeded') return bi(`Образ загружается: ${images(f.c)[0].phase || 'Pending'} ${images(f.c)[0].progress}.`, `The image is loading: ${images(f.c)[0].phase || 'Pending'} ${images(f.c)[0].progress}.`);
            return undefined;
          },
        },
        {
          id: 'disk',
          text: bi('У Nordline готов диск из образа alpine-3.21', 'Nordline has a disk from the image alpine-3.21 ready'),
          hint: bi('Закажите от имени администратора Nordline `VMDisk` в `' + NORDLINE + '` с `source: {image: {name: ' + IMAGE + '}}`, `storage: 2Gi` и `storageClass: replicated`.', 'As Nordline’s administrator, order a `VMDisk` in `' + NORDLINE + '` with `source: {image: {name: ' + IMAGE + '}}`, `storage: 2Gi` and `storageClass: replicated`.'),
          check: (f) => f.done.has('collection') && isReady(imageDisk(f.c)),
          why: (f) => {
            const d = imageDisk(f.c);
            return d && d.ready?.status === 'False' && d.ready.message ? bi(`Диск не готов: ${d.ready.message}`, `The disk is not ready: ${d.ready.message}`) : undefined;
          },
        },
      ],
    },
    {
      id: 'type',
      title: bi('Свой тип машины', 'A machine type of your own'),
      minutes: '30–40',
      body: [
        bi(
          'Добавьте тип экземпляра уровня кластера `' + TYPE + '` на 4\u00a0процессора и 8\u00a0ГиБ: это объект `VirtualMachineClusterInstancetype` группы `instancetype.kubevirt.io/v1beta1` с `spec.cpu.guest` и `spec.memory.guest`. Затем от имени администратора Nordline закажите машину `VMInstance` с `instanceType: ' + TYPE + '`, `instanceProfile: alpine` и диском из предыдущего шага и дождитесь, когда она станет Ready.',
          'Add the cluster-wide instance type `' + TYPE + '` of 4\u00a0CPUs and 8\u00a0GiB: it is a `VirtualMachineClusterInstancetype` object of `instancetype.kubevirt.io/v1beta1` with `spec.cpu.guest` and `spec.memory.guest`. Then, as Nordline’s administrator, order a `VMInstance` with `instanceType: ' + TYPE + '`, `instanceProfile: alpine` and the disk of the previous step, and wait until it is Ready.',
        ),
      ],
      goals: [
        {
          id: 'instancetype',
          text: bi('Добавлен тип u1.c2large: 4\u00a0процессора, 8\u00a0ГиБ', 'The type u1.c2large is added: 4\u00a0CPUs, 8\u00a0GiB'),
          hint: bi('Создайте `VirtualMachineClusterInstancetype` с именем `' + TYPE + '`, `spec.cpu.guest: 4` и `spec.memory.guest: 8Gi`.', 'Create a `VirtualMachineClusterInstancetype` named `' + TYPE + '` with `spec.cpu.guest: 4` and `spec.memory.guest: 8Gi`.'),
          answer: bi('Наберите `kubectl apply -f -` и введите\n```\napiVersion: instancetype.kubevirt.io/v1beta1\nkind: VirtualMachineClusterInstancetype\nmetadata: {name: ' + TYPE + '}\nspec: {cpu: {guest: 4}, memory: {guest: 8Gi}}\n```\nзатем Ctrl+D.', 'Type `kubectl apply -f -` and enter\n```\napiVersion: instancetype.kubevirt.io/v1beta1\nkind: VirtualMachineClusterInstancetype\nmetadata: {name: ' + TYPE + '}\nspec: {cpu: {guest: 4}, memory: {guest: 8Gi}}\n```\nthen Ctrl+D.'),
          check: (f) => (f.c.catalog?.instanceTypes ?? []).some((x) => x.name === TYPE && x.cpu === 4 && x.memory === '8Gi'),
          why: (f) => {
            const x = (f.c.catalog?.instanceTypes ?? []).find((i) => i.name === TYPE);
            return x ? bi(`Тип есть, но в нём ${x.cpu} процессора и ${x.memory}, а нужно 4 и 8Gi.`, `The type exists, but it has ${x.cpu} CPUs and ${x.memory}, while 4 and 8Gi are wanted.`) : undefined;
          },
        },
        {
          id: 'vm',
          text: bi('Машина Nordline с типом u1.c2large в состоянии Ready', 'Nordline’s machine of the type u1.c2large is Ready'),
          hint: bi('Закажите от имени администратора Nordline `VMInstance` с `instanceType: ' + TYPE + '`, `instanceProfile: alpine`, `runStrategy: Always` и диском из образа в `disks`.', 'As Nordline’s administrator, order a `VMInstance` with `instanceType: ' + TYPE + '`, `instanceProfile: alpine`, `runStrategy: Always` and the disk from the image in `disks`.'),
          check: (f) => f.done.has('instancetype') && isReady(typeVm(f.c)) && (f.c.vms ?? []).some((v) => v.ns === NORDLINE && v.name === typeVm(f.c)?.name && v.ready),
          why: (f) => {
            const v = typeVm(f.c);
            return v && v.ready?.status === 'False' && v.ready.message ? bi(`Машина не готова: ${v.ready.message}`, `The machine is not ready: ${v.ready.message}`) : undefined;
          },
        },
      ],
    },
  ],
};

