// Concepts of module 5 «Каталог платформы» of course C2: the bundle lists,
// the keep policy of a Package, a cluster instance type, Helm adopting an
// object created beforehand and the deletion guardrail. Checked on Cozystack
// 1.8.0 (stand-c2-2026-12-24/07, 08, 10; adoption without metadata: stand-c2-2026-12-30/02; packages/core/platform/templates/_helpers.tpl:9–10,
// :99–101, deletion-protection.yaml:28–62; kubevirt-instancetypes).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M5_CONCEPTS: Concept[] = [
  c('cozy.bundles', 'catalog', ['списки пакетов платформы', 'platform package lists'], [
    'Списки пакетов платформы — значения `bundles.enabledPackages` и `bundles.disabledPackages` пакета платформы. Пакет из набора по умолчанию создаётся, если его нет в `disabledPackages`, а необязательный пакет вроде `cozystack.vm-default-images` создаётся, только если он есть в `enabledPackages` и нет в `disabledPackages`, поэтому выключение побеждает включение.',
    'The platform package lists are the values `bundles.enabledPackages` and `bundles.disabledPackages` of the platform package. A package of the default set is created unless it is in `disabledPackages`, and an optional package such as `cozystack.vm-default-images` is created only if it is in `enabledPackages` and not in `disabledPackages`, so switching off beats switching on.',
  ], { ru: ['списков пакетов', 'списки пакетов', 'disabledPackages', 'enabledPackages'], en: ['disabledPackages', 'enabledPackages'] }),
  c('cozy.keep-policy', 'catalog', ['аннотация keep', 'keep annotation'], [
    'Аннотация `helm.sh/resource-policy: keep` стоит на каждом объекте Package, который создаёт пакет платформы. Когда пакет пропадает из релиза платформы, Helm перестаёт управлять этим объектом Package, но не удаляет его, поэтому выключенный пакет со всеми своими HelmRelease и видами приложений остаётся на месте, пока объект Package не удалят вручную.',
    'The annotation `helm.sh/resource-policy: keep` sits on every Package object the platform package creates. When a package drops out of the platform release, Helm stops managing it but does not delete it, so a switched-off package stays in place with all its HelmReleases and application kinds until the Package object is deleted by hand.',
  ], { ru: ['аннотацию keep', 'аннотации keep'], en: ['resource-policy keep'] }),
  c('cozy.cluster-instancetype', 'instance-types', ['тип экземпляра кластера', 'cluster instance type'], [
    'Тип экземпляра кластера — объект VirtualMachineClusterInstancetype KubeVirt, который задаёт число процессоров и память машины. Платформа ставит 69 таких типов в сериях `cx1`, `d1`, `gn1`, `m1`, `n1`, `o1`, `rt1` и `u1`, а свой тип оператор платформы добавляет таким же объектом, и машина с этим типом сразу получает ссылку на него в `status.instancetypeRef`.',
    'A cluster instance type is a KubeVirt VirtualMachineClusterInstancetype object that sets a machine’s CPU count and memory. The platform installs 69 such types in the series `cx1`, `d1`, `gn1`, `m1`, `n1`, `o1`, `rt1` and `u1`, and the platform operator adds a custom type as the same kind of object, and a machine of this type gets a reference to it in `status.instancetypeRef` at once.',
  ], { ru: ['типа экземпляра кластера', 'VirtualMachineClusterInstancetype'], en: ['VirtualMachineClusterInstancetype'] }),
  c('cozy.helm-adoption', 'default-images', ['принятие объекта в релиз', 'adopting an object into a release'], [
    'Принятие объекта в релиз — приём, при котором оператор платформы заранее создаёт объект с метаданными владения релиза (`meta.helm.sh/release-name`, `meta.helm.sh/release-namespace` и меткой `app.kubernetes.io/managed-by: Helm`), и Helm при следующем обновлении считает его своим. В Cozystack 1.8.0 helm-controller принимает в релиз и объект, созданный без этих метаданных: он не отказывает, а дописывает на объект аннотации релиза и метки чарта, оставляя метки, поставленные руками. Этим приёмом задают свой список образов пакета `vm-default-images`, для которого в пакете платформы нет значения.',
    'Adopting an object into a release is the technique in which the platform operator creates an object beforehand with the release’s ownership metadata (`meta.helm.sh/release-name`, `meta.helm.sh/release-namespace` and the label `app.kubernetes.io/managed-by: Helm`), and at the next upgrade Helm treats it as its own. In Cozystack 1.8.0 helm-controller also adopts an object created without this metadata: it does not refuse but writes the release’s annotations and the chart’s labels onto the object, keeping the labels set by hand. This is how you set a custom image list for the package `vm-default-images`, for which the platform package has no value.',
  ]),
  c('cozy.deletion-guardrail', 'deletion-protection', ['политика защиты от удаления', 'deletion guardrail'], [
    'Политика защиты от удаления — ValidatingAdmissionPolicy `cozystack-no-delete-guardrail`, которая отклоняет любое удаление объекта с меткой `platform.cozystack.io/no-delete=true` и подсказывает команду, снимающую метку. Она действует на любые объекты, включая приложения клиентов, и отклоняет и пробный запрос `--dry-run=server`, и настоящий.',
    'The deletion guardrail is the ValidatingAdmissionPolicy `cozystack-no-delete-guardrail`, which rejects any deletion of an object with the label `platform.cozystack.io/no-delete=true` and suggests the command that removes the label. It applies to any object, customers’ applications included, and rejects both a `--dry-run=server` request and a real one.',
  ], { ru: ['политики защиты от удаления', 'политику защиты от удаления'], en: ['no-delete guardrail'] }),
];
