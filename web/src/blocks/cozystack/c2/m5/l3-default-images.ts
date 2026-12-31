// Module 5, lesson 3 «Образы дисков по умолчанию». The optional package
// cozystack.vm-default-images: every entry of images[] becomes a DataVolume
// vm-default-images-<name> in cozy-public (packages/system/vm-default-images/templates/dv.yaml:29–30),
// sixteen default images take about 320Gi (values.yaml:13), the package is
// Ready only once every image imported (values.yaml:1–9); the platform package
// has no value that passes an image list (packages/core/platform/templates/bundles/iaas.yaml:167),
// so the list is set by creating the Package beforehand with the platform
// release's ownership metadata and then enabling it (stand-c2-2026-12-24/08:
// adopted, one image imported in about two minutes). The metadata is optional:
// helm-controller v1.5.0 (Helm v4.1.1 library) adopts an object made by hand
// without it and writes its labels and annotations (stand-c2-2026-12-30/02), as
// the lab's vdi.yaml shows (labs/catalog.ts). A disk with
// source.image.name clones the collection's PVC (packages/apps/vm-disk/values.yaml:5–22;
// 08: source pvc in cozy-public, ready in about 40 s); a missing image fails
// the VMDisk HelmRelease with a message naming the package (08).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const IMAGES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-img-default',
    bi('Инженер внёс `cozystack.vm-default-images` в `bundles.enabledPackages`, ничего больше не задав. Что начнёт происходить на платформе?', 'An engineer added `cozystack.vm-default-images` to `bundles.enabledPackages` without setting anything else. What starts happening on the platform?'),
    options(
      [bi('Начнут загружаться все шестнадцать образов, около 320\u00a0ГиБ', 'All sixteen images start loading, about 320\u00a0GiB'), bi('В пакете платформы нет значения, которое передало бы свой список образов, поэтому пакет ставится со списком по умолчанию.', 'The platform package has no value for passing a custom image list, so the package is installed with the default list.')],
      [bi('Ничего не произойдёт, пока в пакете не выбраны нужные образы', 'Nothing happens until the needed images are chosen in the package'), bi('Пакет не ждёт выбора, а сразу создаёт DataVolume на каждый образ своего списка.', 'The package does not wait for a choice: it creates a DataVolume for every image of its list at once.')],
      [bi('Загрузится один образ Ubuntu', 'One Ubuntu image loads'), bi('Список по умолчанию содержит шестнадцать образов, и загружаются все.', 'The default list holds sixteen images, and all of them load.')],
    ),
    ['cozy.vm-image-collection', 'cozy.bundles'],
  ),
  {
    id: 'cozy.q.c2-img-adopt',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, после которых в `cozy-public` загрузится только образ Alpine.', 'Put in order the steps after which only the Alpine image loads into `cozy-public`.'),
    steps: [
      { id: 'pkg', text: bi('Создать Package `cozystack.vm-default-images` со списком из одного образа', 'Create the Package `cozystack.vm-default-images` with a list of one image') },
      { id: 'enable', text: bi('Внести пакет в `bundles.enabledPackages`', 'Add the package to `bundles.enabledPackages`') },
      { id: 'adopt', text: bi('Helm принимает Package в релиз и сохраняет список', 'Helm adopts the Package into the release and keeps the list') },
      { id: 'dv', text: bi('DataVolume `vm-default-images-alpine-3.21` доходит до фазы `Succeeded`', 'The DataVolume `vm-default-images-alpine-3.21` reaches the phase `Succeeded`') },
      { id: 'check', text: bi('Убедиться, что других DataVolume в `cozy-public` не появилось', 'Make sure that no other DataVolume has appeared in `cozy-public`') },
    ],
    explain: bi('Свой Package создают до того, как пакет попадёт в список: если внести пакет в список раньше, Helm успеет создать его со списком по умолчанию. Проверить, что лишних образов нет, можно только после того, как загрузка закончилась.', 'The custom Package is created before the package goes into the list: if the package goes into the list first, Helm creates it with the default list. You can confirm that no extra images arrived only after the import has finished.'),
    concepts: ['cozy.helm-adoption'],
  },
  mcq(
    'cozy.q.c2-img-missing',
    bi('Nordline заказал диск с `source.image.name: ubuntu-24.04`, а в коллекции платформы есть только `alpine-3.21`. Что произойдёт?', 'Nordline ordered a disk with `source.image.name: ubuntu-24.04`, while the platform’s collection holds only `alpine-3.21`. What happens?'),
    options(
      [bi('Чарт откажет, и HelmRelease диска назовёт недостающий образ и пакет, а DataVolume не создастся', 'The chart refuses, and the disk’s HelmRelease names the missing image and the package, and no DataVolume is created'), bi('Чарт `vm-disk` проверяет, что образ есть в `cozy-public`, и не создаёт клон, который никогда бы не начался.', 'The `vm-disk` chart checks that the image is in `cozy-public` and does not create a clone that would never start.')],
      [bi('DataVolume создастся и будет ждать, пока образ `ubuntu-24.04` появится в коллекции', 'The DataVolume is created and waits until `ubuntu-24.04` appears in the collection'), bi('Ждать нечего, потому что чарт отказывает сразу и объясняет, что делать.', 'There is nothing to wait for: the chart refuses at once and explains what to do.')],
      [bi('Платформа сама скачает образ Ubuntu 24.04 из интернета и создаст диск', 'The platform downloads the Ubuntu 24.04 image from the internet by itself and creates the disk'), bi('Источник `image` берёт только образы коллекции. Для загрузки по адресу есть источник `http`.', 'The `image` source takes only collection images. Loading from an address uses the `http` source.')],
    ),
    ['cozy.vm-image-collection', 'cozy.vmdisk'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-img-one-down',
    bi('Платформенная команда включила `cozystack.vm-default-images` со списком по умолчанию, и один из адресов образов недоступен. Что она увидит?', 'The platform team switched on `cozystack.vm-default-images` with the default list, and one of the image addresses is unreachable. What does the team see?'),
    options(
      [bi('Пакет останется неготовым, хотя остальные образы загружены и работают', 'The package stays not ready, although the other images are imported and work'), bi('Пакет считается готовым, только когда загрузились все образы его списка, а готовые образы клиенты уже могут клонировать.', 'The package counts as ready only when every image of its list has been imported, while customers can already clone the ready images.')],
      [bi('Пакет станет готовым, а недоступный образ уберётся из списка', 'The package becomes ready, and the unreachable image leaves the list'), bi('Список меняет только тот, кто ведёт пакет, а готовность ждёт всех образов.', 'Only whoever runs the package changes the list, and readiness waits for all images.')],
      [bi('Ни один образ не будет доступен, пока не загрузится последний', 'No image is available until the last one has been imported'), bi('Каждый образ становится своим DataVolume, и загруженные образы работают независимо от остальных.', 'Each image becomes a DataVolume of its own, and the imported images work regardless of the rest.')],
      [bi('Диски клиентов загрузят этот образ сами по его адресу', 'The customers’ disks import that image themselves from its address'), bi('Диск с `source.image.name` клонирует том DataVolume коллекции, а не загружает образ по адресу.', 'A disk with `source.image.name` clones the volume of the collection’s DataVolume rather than importing the image from an address.')],
    ),
    ['cozy.vm-image-collection', 'cozy.package'],
  ),
];

/** stand-c2-2026-12-24/08: the Package created beforehand, then enabled. */
const ADOPT = `$ cat vdi.yaml
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: cozystack.vm-default-images
  labels: {app.kubernetes.io/managed-by: Helm}
  annotations:
    meta.helm.sh/release-name: cozystack-platform
    meta.helm.sh/release-namespace: cozy-system
    helm.sh/resource-policy: keep
spec:
  variant: default
  components:
    vm-default-images:
      values:
        images:
        - name: alpine-3.21
          url: https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/cloud/nocloud_alpine-3.21.7-x86_64-bios-cloudinit-r0.qcow2
          storage: 1Gi
          storageClass: replicated
          os: {family: Linux, name: Alpine, version: "3.21"}
          architecture: amd64

$ kubectl apply -f vdi.yaml
package.cozystack.io/cozystack.vm-default-images created

$ kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"enabledPackages":["cozystack.vm-default-images"]}}}}}}'
package.cozystack.io/cozystack.cozystack-platform patched

# +15s platform: True | pkg: True | images: alpine-3.21 | dv: 
# +30s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:Pending:N/A 
# +45s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:ImportScheduled:N/A 
# +60s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:ImportScheduled:N/A 
# +75s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:ImportScheduled:N/A 
# +90s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:ImportScheduled:N/A 
# +105s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:ImportScheduled:N/A 
# +120s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:ImportScheduled:N/A 
# +135s platform: True | pkg: True | images: alpine-3.21 | dv: vm-default-images-alpine-3.21:Succeeded:100.0% 

$ kubectl get dv,pvc -n cozy-public
NAME                                                       PHASE       PROGRESS   RESTARTS   AGE
datavolume.cdi.kubevirt.io/vm-default-images-alpine-3.21   Succeeded   100.0%                2m4s

NAME                                                  STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
persistentvolumeclaim/vm-default-images-alpine-3.21   Bound    pvc-35e42a23-b92d-4654-ac4f-5d6b7f68d551   1Gi        RWX            replicated     <unset>                 2m4s`;

/** stand-c2-2026-12-24/08: a disk from the collection and one from a missing image. */
const DISKS = `$ cat disk-img.yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata: {name: from-image, namespace: tenant-root}
spec:
  source: {image: {name: alpine-3.21}}
  storage: 2Gi
  storageClass: replicated

$ kubectl get vmdisk -n tenant-root from-image; kubectl get dv -n tenant-root vm-disk-from-image -o jsonpath='{.spec.source}{"\\n"}'
NAME         READY   WORKLOADS   AGE   VERSION
from-image   True    True        30s   aea640fb39be
{"pvc":{"name":"vm-default-images-alpine-3.21","namespace":"cozy-public"}}

$ kubectl apply -f - <<'Y'
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata: {name: from-missing, namespace: tenant-root}
spec: {source: {image: {name: ubuntu-24.04}}, storage: 2Gi, storageClass: replicated}
Y
vmdisk.apps.cozystack.io/from-missing created

$ sleep 30; kubectl get vmdisk -n tenant-root from-missing; kubectl get hr -n tenant-root vm-disk-from-missing -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}{"\\n"}'; kubectl get dv -n tenant-root vm-disk-from-missing --no-headers
NAME           READY   WORKLOADS   AGE   VERSION
from-missing   False   <none>      30s   aea640fb39be
Helm install failed for release tenant-root/vm-disk-from-missing with chart vm-disk@0.0.0+aea640fb39be: execution error at (vm-disk/templates/dv.yaml:43:12): source.image "ubuntu-24.04": golden image "vm-default-images-ubuntu-24.04" not found in cozy-public, so a clone of it would never start. Check the image name, or ask the platform administrator to add cozystack.vm-default-images to bundles.enabledPackages.
Error from server (NotFound): datavolumes.cdi.kubevirt.io "vm-disk-from-missing" not found
[exit code 1]`;

export const defaultImages: Lesson = {
  id: `${BLOCK}.default-images`,
  block: BLOCK,
  title: bi('Образы дисков по умолчанию и как выбрать, какие из них хранить на платформе', 'Default disk images and how to choose which to keep'),
  summary: bi(
    'Пакет `vm-default-images` загружает образы в `cozy-public`, и диск клиента клонирует их полем `source.image.name`. Шестнадцать образов по умолчанию занимают около 320\u00a0ГиБ, а своего списка пакет платформы не передаёт, поэтому оператор платформы заранее создаёт Package со своим списком и только потом включает пакет.',
    'The package `vm-default-images` loads images into `cozy-public`, and a customer’s disk clones them with the field `source.image.name`. The sixteen default images take about 320\u00a0GiB, and the platform package cannot pass a custom list, so the platform operator first creates the Package with a custom list and only then enables the package.',
  ),
  introduces: ['cozy.helm-adoption'],
  uses: ['cozy.vm-image-collection', 'cozy.bundles', 'cozy.keep-policy', 'cozy.vmdisk', 'cozy.cdi', 'cozy.package'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDefaultImages, S.vmDefaultImagesDv, S.vmDiskValues, S.iaasBundle, S.helmKeep]),
  sections: [
    text(
      'hook',
      'Nordline хочет создавать машины из готового образа Alpine за секунды, а не загружать его каждый раз по адресу. Для этого на платформе есть [[cozy.vm-image-collection|коллекция образов]], но включать её целиком дорого, и платформенной команде нужно решить, какие образы хранить.',
      'Nordline wants to create machines from a ready Alpine image within seconds instead of loading it from an address every time. The platform has an [[cozy.vm-image-collection|image collection]] for this, but switching on the whole collection is expensive, and the platform team has to decide which images to keep.',
      'hook',
    ),
    text(
      'package',
      'Коллекцию ставит необязательный пакет `cozystack.vm-default-images`. Каждый образ из его списка `images` становится DataVolume `vm-default-images-<имя>` в пространстве имён `cozy-public`, а диск клиента с полем `source.image.name` клонирует том этого DataVolume. Список по умолчанию содержит шестнадцать образов по 20\u00a0ГиБ, всего около 320\u00a0ГиБ. Пакет считается готовым, только когда загрузились все образы списка, и если один адрес недоступен, пакет остаётся неготовым, хотя остальные образы уже работают.',
      'The collection is installed by the optional package `cozystack.vm-default-images`. Every image in its `images` list becomes a DataVolume `vm-default-images-<name>` in the namespace `cozy-public`, and a customer’s disk with the field `source.image.name` clones that DataVolume’s volume. The default list holds sixteen images of 20\u00a0GiB each, about 320\u00a0GiB in all. The package counts as ready only once every image of the list has loaded, and one unreachable address keeps it not ready, although the other images already work.',
    ),
    quiz('check-one-down', 'cozy.q.c2-img-one-down'),
    text(
      'adopt',
      'Своего списка образов пакет платформы в Cozystack 1.8.0 не передаёт: шаблон включает пакет без значений, и пакет, включённый без своего списка, начнёт загружать все шестнадцать образов. В 1.8.0 это обходят тем, что [[cozy.helm-adoption|принимают в релиз]] объект, созданный заранее. Это обход, а не настройка платформы: список хранится в объекте, которого нет в шаблоне релиза, поэтому после каждого обновления Cozystack список проверяют командами `kubectl get package cozystack.vm-default-images -o yaml` и `kubectl get dv -n cozy-public`. Оператор платформы сам создаёт Package `cozystack.vm-default-images` с нужным списком, а потом вносит пакет в `enabledPackages`. Метаданные владения релиза писать на объект руками не нужно: helm-controller v1.5.0 платформы работает с библиотекой Helm v4.1.1, принимает в релиз и объект, созданный без них, и сам дописывает на него свои метки и аннотации. Так он принимает Package в релиз и сохраняет список. В записи ниже файл содержит эти метаданные, и с ними результат такой же: на платформе Cozystack 1.8.0 загрузился один образ Alpine, примерно за две минуты:',
      'In Cozystack 1.8.0 the platform package cannot pass a custom image list: the template includes the package without values, and a package enabled as is starts loading all sixteen images. In 1.8.0 this is worked around by [[cozy.helm-adoption|adopting into the release]] an object created beforehand. It is a workaround, not a platform setting: the list lives in an object that is not in the release’s template, so after every Cozystack upgrade the list is checked with `kubectl get package cozystack.vm-default-images -o yaml` and `kubectl get dv -n cozy-public`. The platform operator creates the Package `cozystack.vm-default-images` themselves with the list they want, and then adds the package to `enabledPackages`. The release’s ownership metadata need not be written onto the object by hand: the platform’s helm-controller v1.5.0 runs the Helm v4.1.1 library, adopts into the release an object created without that metadata too, and writes its labels and annotations onto it itself. This is how it adopts the Package into the release and keeps the list. In the recording below the file carries that metadata, and the result is the same with it: on Cozystack 1.8.0 one Alpine image loaded, in about two minutes:',
    ),
    figure('adopt-out', ADOPT),
    quiz('check-adopt', 'cozy.q.c2-img-default', 'cozy.q.c2-img-adopt'),
    text(
      'disks',
      'Диск из коллекции заказывают полем `source.image.name`, и его DataVolume клонирует том из `cozy-public`, поэтому на платформе Cozystack 1.8.0 диск был готов примерно за 40\u00a0секунд. Если образа в коллекции нет, чарт `vm-disk` не создаёт DataVolume, а HelmRelease диска получает сообщение, которое называет недостающий образ и пакет, который нужно включить:',
      'A disk from the collection is ordered with the field `source.image.name`, and its DataVolume clones the volume from `cozy-public`, so on Cozystack 1.8.0 the disk was ready in about 40\u00a0seconds. If the image is not in the collection, the `vm-disk` chart creates no DataVolume, and the disk’s HelmRelease gets a message that names the missing image and the package to enable:',
    ),
    figure('disks-out', DISKS),
    quiz('check-disks', 'cozy.q.c2-img-missing'),
    summary(
      'Пакет `vm-default-images` превращает каждый образ списка в DataVolume `vm-default-images-<имя>` в `cozy-public`, а диск клиента клонирует его полем `source.image.name`. Список по умолчанию занимает около 320\u00a0ГиБ, а своего списка пакет платформы не передаёт, поэтому оператор платформы сначала создаёт Package со своим списком и только потом вносит пакет в `enabledPackages`. Если образа нет в коллекции, чарт `vm-disk` отклоняет заказ диска, и HelmRelease диска называет недостающий образ и пакет.',
      'The package `vm-default-images` turns every image of its list into a DataVolume `vm-default-images-<name>` in `cozy-public`, and a customer’s disk clones it with the field `source.image.name`. The default list takes about 320\u00a0GiB, and the platform package cannot pass a custom list, so the platform operator first creates the Package with a custom list and only then adds the package to `enabledPackages`. If the image is not in the collection, the `vm-disk` chart rejects the disk order, and the disk’s HelmRelease names the missing image and the package.',
    ),
  ],
};
