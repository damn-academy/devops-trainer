// Lab c2.catalog «Каталог для клиентов» (module 5, lesson lab-catalog).
// C2-DESIGN «Модуль 5»; goldens/1.8.0/stand-c2-2026-12-24/07 (NATS off and on)
// and 08 (instance types, the image collection with one image).
//
// Start: the Vellum tree, Nordline has an order of kind NATS (events), the
// catalog still offers NATS, the image collection is not enabled and there is
// no type x1.large. The learner, the platform administrator, finds who has
// NATS orders, has Nordline close its order events (as Nordline's
// administrator, after the customer moved its data), takes NATS out of the
// catalog (disabledPackages first, then the Package by hand, because the
// Package carries helm.sh/resource-policy: keep), names what would have become
// of an order left alive (golden 07: the HelmReleases and pods stay, the kind
// is gone from the API), enables vm-default-images with one
// image through a Package created beforehand (helm-controller v1.5.0 adopts it
// with or without the release's ownership metadata, stand-c2-2026-12-30/02), orders a disk from that image as Nordline, adds the
// instance type x1.large and sees Nordline's machine of that type Ready.
// Wrong paths, told in `why`: deleting the Package while the order is alive
// (the order loses its kind; the way back is the package out of the list
// again), waiting after disabledPackages (keep), deleting the Package without the list (the platform release creates it again) and the
// collection enabled without a list (sixteen images, 320Gi).

import { bi, pluralRu } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, LabSetup } from '../../../../engine/cozystack-kw/lab-types';
import { answered, choice, type ChoiceOption } from '../../c1/labs/common';
import { kubectlTyped, readsResource } from '../../labs/cmd';
import { NORDLINE, TREE, createIfMissing, isReady, json, patch } from './b-common';
import { clearLeftovers, cores, noticeCleared } from './vellum';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';

const ID = 'c2.catalog';
const WHO = 'platform-admin';
const NATS_PKG = 'cozystack.nats-application';
const VDI_PKG = 'cozystack.vm-default-images';
const PLATFORM_PKG = 'cozystack.cozystack-platform';
const TYPE = 'x1.large';
/** Nordline's room for the machine of the last part, as module 6 gives it (nordline-apps.ts ROOM_FOR_NORDLINE). */
const ROOM = { cpu: '12', memory: '24Gi', storage: '100Gi' };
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

/** golden 08 vdi.yaml without the ownership metadata: the platform release adopts it as it is (stand-c2-2026-12-30/02). */
export const VDI_FILE = bi(`# The image collection of Cozystack 1.8.0 with one image.
# Enabling cozystack.vm-default-images without a Package of your own imports
# all sixteen images of the chart, about 320Gi.
# Create this Package before the package goes into enabledPackages.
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
`, `# The image collection of Cozystack 1.8.0 with one image.
# Enabling cozystack.vm-default-images without a custom Package imports
# all sixteen images of the chart, about 320Gi.
# Create this Package before the package goes into enabledPackages.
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

const DISABLE = `kubectl patch package ${PLATFORM_PKG} --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":["${NATS_PKG}"]}}}}}}'`;
const ENABLE = `kubectl patch package ${PLATFORM_PKG} --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"enabledPackages":["${VDI_PKG}"]}}}}}}'`;

const pkg = (c: CozyFacts, name: string) => (c.packages ?? []).find((p) => p.name === name);
const disabled = (c: CozyFacts) => (c.bundles?.disabled ?? []).includes(NATS_PKG);
const enabled = (c: CozyFacts) => (c.bundles?.enabled ?? []).includes(VDI_PKG);
const natsKind = (c: CozyFacts) => (c.catalog?.kinds ?? []).includes('NATS');
const images = (c: CozyFacts) => c.catalog?.images ?? [];
const natsRelease = (c: CozyFacts) => c.releases.find((r) => r.ns === NORDLINE && r.name === 'nats-events');
const NATS_TYPES = ['nats', 'natses', 'natses.apps.cozystack.io'];
/** ПРА-4/3: every order of all tenants read in any word order (`get natses -A`, `get -A natses`), or the HelmReleases of all tenants. */
const foundOrders = (c: CozyFacts) => kubectlTyped(c, (k) => k.flags.has('all-namespaces') && (readsResource(k, NATS_TYPES, ['get']) || readsResource(k, ['hr', 'helmrelease', 'helmreleases', 'helmreleases.helm.toolkit.fluxcd.io'], ['get'])), [NORDLINE]).length > 0;
/** Nordline's order events is closed: neither the application nor its release is left. */
const ordersClosed = (c: CozyFacts) => !natsRelease(c) && !c.apps.some((a) => a.kind === 'NATS' && a.ns === NORDLINE);
const vdiImages = (c: CozyFacts) => ((pkg(c, VDI_PKG)?.values?.['vm-default-images'] as { images?: { name: string }[] } | undefined)?.images ?? []);
const imageDisk = (c: CozyFacts) => c.apps.find((a) => a.kind === 'VMDisk' && a.ns === NORDLINE && (a.spec.source as { image?: { name?: string } } | undefined)?.image?.name === IMAGE);
const typeVm = (c: CozyFacts) => c.apps.find((a) => a.kind === 'VMInstance' && a.ns === NORDLINE && a.spec.instanceType === TYPE);

const WHO_HAS: ChoiceOption[] = [
  { text: bi('Nordline, заказ events', 'Nordline, the order events'), right: true, why: bi('`kubectl get natses -A` показывает один заказ: `events` в `tenant-vellum-nordline`. Это клиент, которого нужно предупредить до выключения.', '`kubectl get natses -A` shows one order: `events` in `tenant-vellum-nordline`. That is the customer to warn before switching off.') },
  { text: bi('Команда «Заказы»', 'The Orders team'), right: false, why: bi('В `tenant-vellum-orders` нет заказов NATS. Посмотрите на столбец NAMESPACE в выводе `kubectl get natses -A`.', 'There are no NATS orders in `tenant-vellum-orders`. Look at the NAMESPACE column of `kubectl get natses -A`.') },
  { text: bi('Ни у кого, выключать можно сразу', 'Nobody; it can be switched off at once'), right: false, why: bi('Список не пуст: в `tenant-vellum-nordline` есть заказ `events`.', 'The list is not empty: `tenant-vellum-nordline` has the order `events`.') },
];

const FATE: ChoiceOption[] = [
  {
    text: bi('Работал бы дальше, но клиент больше не видел бы его', 'It would keep running, but the customer would no longer see it'),
    right: true,
    why: bi('Удаление Package убирает только определение вида и его релиз `nats-rd`. Релизы `nats-events` и `nats-events-system` и их поды остались бы, а вида `NATS` в API уже нет, поэтому Nordline не смог бы ни посмотреть, ни удалить свой заказ. Так было на платформе Cozystack 1.8.0, и поэтому заказы закрывают до выключения.', 'Deleting the Package removes only the kind’s definition and its release `nats-rd`. The releases `nats-events` and `nats-events-system` and their pods would remain, while the kind `NATS` is gone from the API, so Nordline could neither see nor delete its order. That is what happened on Cozystack 1.8.0, and that is why orders are closed before switching off.'),
  },
  { text: bi('Удалился бы вместе с пакетом', 'It would be deleted together with the package'), right: false, why: bi('Удаление пакета убирает только определение вида и его релиз `nats-rd`, а релизы заказов в тенантах клиентов остаются.', 'Deleting the package removes only the kind’s definition and its release `nats-rd`, while the releases of the orders in the customers’ tenants remain.') },
  { text: bi('Остановился бы, а данные сохранились', 'It would stop, and its data would be kept'), right: false, why: bi('Платформа ничего не останавливает: поды заказа продолжают работать, она только перестаёт показывать вид.', 'The platform stops nothing: the order’s pods keep running; it only stops showing the kind.') },
];

/** The image collection the facts show is the lab's one image, imported. */
const collectionDone = (c: CozyFacts) => {
  const p = pkg(c, VDI_PKG);
  const list = images(c);
  return enabled(c) && !!p?.ownedByPlatform && vdiImages(c).length === 1 && list.length === 1 && list[0].image === IMAGE && list[0].phase === 'Succeeded';
};

/**
 * A C2 lab that starts without the image collection: the boot seeds the C0 and C1
 * collection of sixteen images on every fresh platform (vm/images.ts), so while
 * the collection is not enabled its volumes are deleted. Once the learner has
 * enabled it, nothing is touched.
 */
export async function withoutBootCollection(p: LabSetup): Promise<void> {
  const platform = await json(p, 'package', PLATFORM_PKG);
  const on: string[] = platform?.spec?.components?.platform?.values?.bundles?.enabledPackages ?? [];
  if (on.includes(VDI_PKG)) return;
  await p.kubectl(['delete', 'datavolumes.cdi.kubevirt.io', '-n', 'cozy-public', '--all', '--wait=false']);
  await p.kubectl(['delete', 'pvc', '-n', 'cozy-public', '--all', '--wait=false']);
}

export const catalogLab: CozyLab = {
  id: ID,
  title: bi('Каталог для клиентов', 'The catalog for customers'),
  intro: bi(
    'Вы оператор платформы «Веллума». За одну смену вы уберёте из каталога NATS так, чтобы ничьи данные не пропали без предупреждения, включите коллекцию образов с одним образом вместо шестнадцати и добавите клиентам свой тип экземпляра для машин.',
    'You are Vellum’s platform operator. In one shift you will take NATS out of the catalog so that nobody’s data is lost without warning, switch on the image collection with one image instead of sixteen and add a custom instance type for customers.',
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
    if (!reached.has('vm')) {
      // The machine of the last part (4 CPU, 8Gi of guest memory) needs Nordline's room. On the course platform dev
      // holds 2 CPU and 4Gi of Nordline's 6 CPU and 12Gi, and the database shop of module 3 took 4 CPU more: the
      // walk of 30.12.2026 found the machine refused by tenant-quota. Other labs' applications go, as in the labs of
      // modules 3 and 10, and the platform team gives Nordline the room of module 6 (nordline-apps.ts ROOM_FOR_NORDLINE).
      noticeCleared(p, await clearLeftovers(p, NORDLINE, (kind, o) => kind === 'NATS'
        || (kind === 'VMDisk' && o.spec?.source?.image?.name === IMAGE) || (kind === 'VMInstance' && o.spec?.instanceType === TYPE)));
      const q = (await json(p, 'tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline'))?.spec?.resourceQuotas ?? {};
      if (cores(q.cpu) < cores(ROOM.cpu) || quotaNumber('memory', String(q.memory ?? '0')) < quotaNumber('memory', ROOM.memory) || quotaNumber('storage', String(q.storage ?? '0')) < quotaNumber('storage', ROOM.storage)) {
        await patch(p, ['tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline'], { spec: { resourceQuotas: ROOM } });
      }
    }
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
          'Вы работаете в терминале от имени администратора кластера. Прежде чем убирать вид из каталога, найдите всех, кто его уже заказал: заказы видны во всех тенантах командой `kubectl get natses -A`. С каждым таким клиентом договариваются заранее, чтобы он перенёс данные и сам удалил заказ. Nordline уже перенёс свои события в другую систему, поэтому переключитесь в списке «Работать как» на суперадминистратора Nordline (`ops@nordline.example.net`) и удалите заказ: `kubectl delete natses -n ' + NORDLINE + ' events`.',
          'You work in the terminal as the cluster administrator. Before taking a kind out of the catalog, find everyone who has already ordered it: `kubectl get natses -A` lists the orders in all tenants. Ask each such customer in advance to move their data and delete the order themselves. Nordline has already moved its events to another system, so switch to Nordline’s super-admin (`ops@nordline.example.net`) in the “Act as” list and delete the order: `kubectl delete natses -n ' + NORDLINE + ' events`.',
        ),
        choice(`${ID}/who`, bi('У кого есть заказы NATS?', 'Who has NATS orders?'), WHO_HAS),
      ],
      goals: [
        {
          id: 'found',
          text: bi('Найдены заказы NATS во всех тенантах', 'You found the NATS orders in all tenants'),
          hint: bi('Наберите `kubectl get natses -A` и ответьте на вопрос под текстом шага.', 'Type `kubectl get natses -A` and answer the question below the step’s text.'),
          check: (f) => foundOrders(f.c) && answered(`${ID}/who`),
        },
        {
          id: 'closed',
          text: bi('Nordline удалил свой заказ events', 'Nordline deleted its order events'),
          hint: bi('Переключитесь на суперадминистратора Nordline (`ops@nordline.example.net`) и наберите `kubectl delete natses -n ' + NORDLINE + ' events`.', 'Switch to Nordline’s super-admin (`ops@nordline.example.net`) and type `kubectl delete natses -n ' + NORDLINE + ' events`.'),
          check: (f) => f.done.has('found') && natsKind(f.c) && ordersClosed(f.c),
          why: (f) => (!natsKind(f.c) && natsRelease(f.c) ? bi('Package NATS удалён, пока заказ `events` ещё существует: вида `NATS` в API больше нет, и Nordline не может удалить свой заказ. Уберите `' + NATS_PKG + '` из `bundles.disabledPackages`, дождитесь, пока релиз платформы вернёт Package и вид, и тогда удалите заказ от имени Nordline.', 'The NATS Package has been deleted while the order `events` still exists: the kind `NATS` is gone from the API, and Nordline cannot delete its order. Take `' + NATS_PKG + '` out of `bundles.disabledPackages`, wait until the platform release brings the Package and the kind back, and then delete the order as Nordline.') : undefined),
        },
      ],
    },
    {
      id: 'off',
      title: bi('NATS уходит из каталога', 'NATS leaves the catalog'),
      minutes: '5–15',
      body: [
        bi(
          'Вернитесь к роли администратора кластера и выключите пакет для всей платформы: внесите `' + NATS_PKG + '` в `bundles.disabledPackages` пакета `' + PLATFORM_PKG + '` командой `' + DISABLE + '`. Патч типа merge заменяет список `disabledPackages` целиком, поэтому на платформе, где в списке уже есть пакеты, сначала посмотрите его командой `kubectl get package ' + PLATFORM_PKG + ' -o yaml` и впишите в патч прежние пакеты вместе с новым; здесь список пока пуст. Затем проверьте, пропал ли вид, командой `kubectl api-resources --api-group=apps.cozystack.io | grep -i nats`. Если вид на месте, посмотрите на сам объект Package командой `kubectl get package ' + NATS_PKG + ' -o yaml` и решите, что ещё нужно сделать.',
          'Go back to the cluster administrator role and switch the package off for the whole platform: add `' + NATS_PKG + '` to `bundles.disabledPackages` of the package `' + PLATFORM_PKG + '` with `' + DISABLE + '`. A merge patch replaces the `disabledPackages` list as a whole, so on a platform where the list already holds packages, look at it first with `kubectl get package ' + PLATFORM_PKG + ' -o yaml` and put the earlier packages into the patch together with the new one; here the list is still empty. Then check whether the kind is gone with `kubectl api-resources --api-group=apps.cozystack.io | grep -i nats`. If the kind is still there, look at the Package object itself with `kubectl get package ' + NATS_PKG + ' -o yaml` and decide what else needs doing.',
        ),
        choice(`${ID}/fate`, bi('Что стало бы с заказом `events`, если бы вы удалили Package, пока заказ ещё существует?', 'What would have become of the order `events` if you had deleted the Package while the order still existed?'), FATE),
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
          check: (f) => f.done.has('closed') && disabled(f.c) && !pkg(f.c, NATS_PKG) && !natsKind(f.c),
          why: (f) => {
            if (!natsKind(f.c) && natsRelease(f.c)) return bi('Вид ушёл, а заказ Nordline `events` остался без него: его релизы и поды работают, но ни клиент, ни вы не управляете им через API. Уберите пакет из `bundles.disabledPackages`, дождитесь, пока вид вернётся, удалите заказ от имени Nordline и выключите пакет снова.', 'The kind is gone, and Nordline’s order `events` is left without it: its releases and pods run, but neither the customer nor you manage it through the API. Take the package out of `bundles.disabledPackages`, wait until the kind comes back, delete the order as Nordline and switch the package off again.');
            if (!disabled(f.c) && !pkg(f.c, NATS_PKG)) return bi('Package удалён, но пакета нет в `disabledPackages`, и при следующем обновлении релиз платформы создаст его снова.', 'The Package is deleted, but the package is not in `disabledPackages`, so the next upgrade of the platform release will create it again.');
            if (disabled(f.c) && pkg(f.c, NATS_PKG)?.keep) return bi('Пакет в списке выключенных, но объект Package остался: у него `helm.sh/resource-policy: keep`, и релиз платформы его не удаляет. Сколько ни ждите, вид не пропадёт сам.', 'The package is in the disabled list, but the Package object remains: it carries `helm.sh/resource-policy: keep`, and the platform release does not delete it. However long you wait, the kind will not go by itself.');
            if (!pkg(f.c, NATS_PKG) && natsKind(f.c)) return bi('Package удалён, определение вида уходит вместе с релизом `nats-rd`; через несколько секунд API-сервер перестанет показывать вид.', 'The Package is deleted; the kind’s definition goes with the release `nats-rd`, and in a few seconds the API server stops showing the kind.');
            return undefined;
          },
        },
        {
          id: 'fate',
          text: bi('Названо, что стало бы с заказом, оставленным при выключении', 'You named what would become of an order still in place when the Package was deleted'),
          hint: bi('Удаление Package убирает определение вида и релиз `nats-rd`. Подумайте, кто удаляет релизы заказов в тенантах клиентов, и ответьте на вопрос под текстом шага.', 'Deleting the Package removes the kind’s definition and the release `nats-rd`. Think about who deletes the releases of the orders in the customers’ tenants, and answer the question below the step’s text.'),
          check: (f) => f.done.has('gone') && answered(`${ID}/fate`),
        },
      ],
    },
    {
      id: 'images',
      title: bi('Коллекция с одним образом', 'A collection of one image'),
      minutes: '15–30',
      body: [
        bi(
          'Включите коллекцию образов так, чтобы в неё попал один образ Alpine, а не все шестнадцать на 320\u00a0ГиБ. В домашней папке лежит `vdi.yaml`: это объект Package со списком из одного образа. Создайте этот объект до того, как внесёте пакет в `bundles.enabledPackages` командой `' + ENABLE + '`: тогда релиз платформы примет Package в свой состав и сохранит его список, а метаданные владения релиза helm-controller допишет на объект сам. Ход загрузки видно командой `kubectl get dv -n cozy-public`. Когда образ загрузится, переключитесь в списке «Работать как» на администратора Nordline и закажите диск `VMDisk` на 2\u00a0ГиБ с `source.image.name: ' + IMAGE + '` и классом `replicated`.',
          'Switch on the image collection so that it gets one Alpine image, not all sixteen, 320\u00a0GiB in total. Your home folder holds `vdi.yaml`: a Package object with a list of one image. Create this object before you add the package to `bundles.enabledPackages` with `' + ENABLE + '`: the platform release then adopts the Package and keeps its list, and helm-controller writes the release’s ownership metadata onto the object itself. You can follow the import with `kubectl get dv -n cozy-public`. Once the image is loaded, switch to Nordline’s administrator in the “Act as” list and order a 2\u00a0GiB `VMDisk` with `source.image.name: ' + IMAGE + '` and the class `replicated`.',
        ),
      ],
      goals: [
        {
          id: 'collection',
          text: bi('Коллекция включена, в cozy-public загружен один образ', 'The collection is on, and one image is loaded into cozy-public'),
          hint: bi('Создайте Package из `vdi.yaml` до того, как внесёте пакет в список: если внести пакет раньше, релиз платформы создаст Package сам, со списком по умолчанию.', 'Create the Package from `vdi.yaml` before adding the package to the list: if the package goes into the list first, the platform release creates the Package itself, with the default list.'),
          answer: bi('Наберите `kubectl apply -f vdi.yaml`, затем `' + ENABLE + '`.', 'Type `kubectl apply -f vdi.yaml`, then `' + ENABLE + '`.'),
          check: (f) => collectionDone(f.c),
          why: (f) => {
            if (images(f.c).length > 1) return bi(`В cozy-public загружается ${images(f.c).length} ${pluralRu(images(f.c).length, ['образ', 'образа', 'образов'])}: пакет включили без своего списка, и чарт взял все образы по умолчанию. Оставьте в Package один образ, лишние тома удалит обновление релиза.`, `${images(f.c).length} images are loading into cozy-public: the package was enabled without a custom list, and the chart took all its default images. Leave one image in the Package; the release upgrade deletes the extra volumes.`);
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
      title: bi('Свой тип экземпляра', 'A custom instance type'),
      minutes: '30–40',
      body: [
        bi(
          'Добавьте тип экземпляра уровня кластера `' + TYPE + '` на 4\u00a0процессора и 8\u00a0ГиБ: это объект `VirtualMachineClusterInstancetype` группы `instancetype.kubevirt.io/v1beta1` с `spec.cpu.guest` и `spec.memory.guest`. Затем от имени администратора Nordline закажите машину `VMInstance` с `instanceType: ' + TYPE + '`, `instanceProfile: alpine` и диском из предыдущего шага и дождитесь, когда она перейдёт в состояние `Ready`.',
          'Add the cluster-wide instance type `' + TYPE + '` of 4\u00a0CPUs and 8\u00a0GiB: it is a `VirtualMachineClusterInstancetype` object of `instancetype.kubevirt.io/v1beta1` with `spec.cpu.guest` and `spec.memory.guest`. Then, as Nordline’s administrator, order a `VMInstance` with `instanceType: ' + TYPE + '`, `instanceProfile: alpine` and the disk of the previous step, and wait until it is Ready.',
        ),
      ],
      goals: [
        {
          id: 'instancetype',
          text: bi('Добавлен тип x1.large: 4\u00a0процессора, 8\u00a0ГиБ', 'The type x1.large is added: 4\u00a0CPUs, 8\u00a0GiB'),
          hint: bi('Создайте `VirtualMachineClusterInstancetype` с именем `' + TYPE + '`, `spec.cpu.guest: 4` и `spec.memory.guest: 8Gi`.', 'Create a `VirtualMachineClusterInstancetype` named `' + TYPE + '` with `spec.cpu.guest: 4` and `spec.memory.guest: 8Gi`.'),
          answer: bi('Наберите `kubectl apply -f -` и введите\n```\napiVersion: instancetype.kubevirt.io/v1beta1\nkind: VirtualMachineClusterInstancetype\nmetadata: {name: ' + TYPE + '}\nspec: {cpu: {guest: 4}, memory: {guest: 8Gi}}\n```\nзатем Ctrl+D.', 'Type `kubectl apply -f -` and enter\n```\napiVersion: instancetype.kubevirt.io/v1beta1\nkind: VirtualMachineClusterInstancetype\nmetadata: {name: ' + TYPE + '}\nspec: {cpu: {guest: 4}, memory: {guest: 8Gi}}\n```\nthen Ctrl+D.'),
          check: (f) => (f.c.catalog?.instanceTypes ?? []).some((x) => x.name === TYPE && x.cpu === 4 && x.memory === '8Gi'),
          why: (f) => {
            const x = (f.c.catalog?.instanceTypes ?? []).find((i) => i.name === TYPE);
            return x ? bi(`Тип есть, но в нём ${x.cpu} ${pluralRu(Number(x.cpu), ['процессор', 'процессора', 'процессоров'])} и ${x.memory}, а нужно 4 и 8Gi.`, `The type exists, but it has ${x.cpu} ${Number(x.cpu) === 1 ? 'CPU' : 'CPUs'} and ${x.memory}; the task needs 4 CPUs and 8Gi.`) : undefined;
          },
        },
        {
          id: 'vm',
          text: bi('Машина Nordline с типом x1.large в состоянии `Ready`', 'Nordline’s machine of the type x1.large is Ready'),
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

