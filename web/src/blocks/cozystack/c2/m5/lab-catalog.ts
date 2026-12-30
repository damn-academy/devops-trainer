// Module 5, the lab lesson «Каталог для клиентов» (lab c2.catalog, built by
// the lab task on the C2 engine). Start: the platform after module 4, the
// learner is the platform administrator. Goals: find which customers have
// NATS orders; NATS switched off (cozystack.nats-application in
// disabledPackages, then the Package deleted), the kind NATS gone from
// apps.cozystack.io, and the learner names what became of the NATS ordered;
// vm-default-images enabled with one image, its DataVolume in cozy-public
// loaded, and Nordline's disk with source.image; the instance type x1.large
// added and Nordline's machine of that type Ready. Wrong paths: waiting after
// disabledPackages (the hint shows helm.sh/resource-policy: keep); deleting
// the Package without the list (the platform release creates it again);
// enabling vm-default-images without a list (sixteen images, 320 GiB).
// C2-DESIGN «Модуль 5»; goldens stand-c2-2026-12-24/07 and 08.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labCatalog: Lesson = {
  id: `${BLOCK}.lab-catalog`,
  block: BLOCK,
  title: bi('Лабораторная работа «Каталог для клиентов»', 'Lab: the catalog for customers'),
  summary: bi(
    'Вы убираете NATS из каталога так, чтобы ничьи данные не пропали без предупреждения, включаете коллекцию образов с одним образом и добавляете клиентам свой тип экземпляра для машин.',
    'You take NATS out of the catalog so that nobody’s data is lost without warning, switch on the image collection with one image and add a custom instance type for customers.',
  ),
  introduces: [],
  uses: ['cozy.bundles', 'cozy.keep-policy', 'cozy.helm-adoption', 'cozy.cluster-instancetype', 'cozy.vm-image-collection', 'cozy.application-definition'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.platformHelpers, S.vmDefaultImages, S.instancetypes, S.helmKeep]),
  sections: [
    text(
      'why',
      'Каталог описывает то, что платформенная команда обещает клиентам. Каждое его изменение затрагивает чьи-то заказы или чьё-то место в хранилище, а ошибки здесь видны не сразу: выключенный пакет продолжает работать, а включённая коллекция медленно заполняет диски. Лабораторная собирает три типичных изменения каталога в одну смену.',
      'The catalog is what the platform team promises its customers. Every change to it touches someone’s orders or someone’s storage space, and mistakes here do not show at once: a switched-off package keeps running, and a switched-on collection slowly fills the disks. The lab puts three typical catalog changes into one shift.',
      'hook',
    ),
    text(
      'what',
      'Вы оператор платформы «Веллума». Сначала уберите NATS из каталога: найдите, у кого из клиентов есть заказы NATS, дайте Nordline удалить свой заказ, выключите пакет и добейтесь того, чтобы вид `NATS` пропал из `apps.cozystack.io`, а затем назовите, что стало бы с заказом, оставленным при выключении. Потом включите коллекцию образов с одним образом Alpine и закажите от имени Nordline диск из этого образа. В конце добавьте тип экземпляра `x1.large` на 4\u00a0процессора и 8\u00a0ГиБ и убедитесь, что машина Nordline с этим типом перешла в состояние `Ready`.',
      'You are Vellum’s platform operator. First take NATS out of the catalog: find which customers have NATS orders, let Nordline delete its order, switch the package off and get the kind `NATS` to disappear from `apps.cozystack.io`, then say what would become of an order still in place when the Package was deleted. Next switch on the image collection with one Alpine image and order a disk from this image on behalf of Nordline. Finally add the instance type `x1.large` of 4\u00a0CPUs and 8\u00a0GiB and make sure Nordline’s machine of this type has become Ready.',
    ),
    lab('c2.catalog'),
    ...after(
      text(
        'saw',
        'Если после записи в `disabledPackages` вы ждали, что вид пропадёт сам, вы увидели аннотацию `helm.sh/resource-policy: keep` на объекте Package: Helm перестал управлять пакетом, но не удалил его. Если удалили Package, не внеся пакет в список, следующее обновление релиза платформы создало его снова. Если включили коллекцию без своего списка, проверка ёмкости показала, что начали загружаться шестнадцать образов на 320\u00a0ГиБ.',
        'If after writing to `disabledPackages` you waited for the kind to disappear by itself, you saw the annotation `helm.sh/resource-policy: keep` on the Package object: Helm stopped managing the package but did not delete it. If you deleted the Package without adding it to the list, the next upgrade of the platform release created it again. If you switched on the collection without a custom list, the capacity check showed sixteen images, 320\u00a0GiB in total, starting to load.',
        'review',
      ),
      text(
        'saw-next',
        'Заказ, оставленный при выключении, продолжил бы работать: его HelmRelease и поды остались бы на месте, а клиент потерял бы к нему доступ через API, поэтому заказы находят и закрывают до выключения. Свой список образов прошёл в релиз потому, что Package создали заранее, до того как пакет внесли в список, и релиз платформы принял этот объект в свой состав. Свой тип экземпляра заработал сразу, потому что тип уровня кластера виден во всех тенантах.',
        'An order still in place when the Package was deleted would survive it: its HelmReleases and pods would keep running, while the customer would lose access to it through the API, so orders are found and closed before switching off. The custom image list made it into the release because the Package was created beforehand, before the package went into the list, and the platform release adopted that object. The custom instance type worked at once, because a cluster-wide type is visible in every tenant.',
        'review',
      ),
    ),
  ],
};
