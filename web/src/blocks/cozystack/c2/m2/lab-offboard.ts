// Module 2, the lab lesson «Отключить клиента» (lab c2.offboard, built by the
// lab task on the C2 engine): the temporary customer pilot (child of vellum)
// has a Postgres labelled platform.cozystack.io/no-delete=true, a child tenant
// dev (namespace tenant-vellum-pilot-dev) with a machine and a database backup;
// the learner stops the machine, takes the last backup, gets the guardrail's
// refusal and removes the label, finds where the database archive stays and
// why the machine's backup does not (labs/offboard.ts), deletes pilot and checks
// that no tenant-vellum-pilot* namespaces and volumes are left (C2-DESIGN
// «Модуль 2»; stand-c2-2026-12-24/10, 12; transcripts/12,
// workshop-labs-2026-12-24/05).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labOffboard: Lesson = {
  id: `${BLOCK}.lab-offboard`,
  block: BLOCK,
  title: bi('Лабораторная работа «Отключить клиента»', 'Lab: offboard a customer'),
  summary: bi(
    'Договор с временным клиентом `pilot` закончился. Вы останавливаете его машину, делаете последнюю копию базы, снимаете защиту от удаления, выясняете, какие копии останутся после тенанта, удаляете тенант вместе с дочерним и проверяете, что от клиента не осталось пространств имён и томов.',
    'The contract with the temporary customer `pilot` has ended. You stop its machine, take the last backup of the database, remove the deletion protection, find out which backups outlive the tenant, delete the tenant with its child tenant and check that no namespaces and volumes of the customer are left.',
  ),
  introduces: [],
  uses: ['cozy.offboarding', 'cozy.no-delete-label', 'cozy.backup-job', 'cozy.velero', 'cozy.tenant', 'k8s.namespace', 'k8s.pvc'],
  tier: 'core',
  minutes: 27,
  verifiedVersion: VERIFIED,
  sources: src([S.noDelete, S.keycloakGroups, S.velero]),
  sections: [
    text(
      'why',
      'Отключение клиента делают нечасто, и поэтому в нём легко пропустить шаг: забыть последнюю копию, удалить пространство имён вручную или не знать, какие копии уйдут вместе с тенантом, а какие останутся. Лабораторная проводит весь порядок на клиенте, которого не жалко.',
      'Offboarding a customer is done rarely, and so it is easy to miss a step in it: forget the last backup, delete the namespace by hand or not know which backups go with the tenant and which stay. The lab walks the whole order on a customer you can afford to lose.',
      'hook',
    ),
    text(
      'what',
      'У временного клиента `pilot`, дочернего тенанта `vellum`, есть база Postgres с меткой `platform.cozystack.io/no-delete=true`, дочерний тенант `dev` (пространство имён `tenant-vellum-pilot-dev`) с машиной и копии базы и машины. Договор закончился, и по нему копию базы нужно хранить ещё год. Остановите машину клиента, сделайте последнюю копию базы и дождитесь, пока она пройдёт. Попробуйте удалить базу, прочтите отказ и снимите метку. Прочтите объекты Backup и ответьте в полях шага, где останется архив базы и почему не останется копии машины. Затем удалите тенант `pilot` и убедитесь, что от клиента не осталось тенантов и томов.',
      'The temporary customer `pilot`, a child tenant of `vellum`, has a Postgres database labeled `platform.cozystack.io/no-delete=true`, a child tenant `dev` (namespace `tenant-vellum-pilot-dev`) with a machine, and backups of the database and the machine. The contract has ended, and under it a copy of the database has to be kept for another year. Stop the customer’s machine, take the last backup of the database and wait until it succeeds. Try to delete the database, read the refusal and remove the label. Read the Backup objects and answer in the step’s fields where the database’s archive stays and why no backup of the machine is left. Then delete the `pilot` tenant and make sure no tenants and volumes of the customer are left.',
    ),
    lab('c2.offboard'),
    ...after(
      text(
        'saw',
        'Если вы начали с удаления пространства имён, подсказка вернула вас к объекту Tenant, потому что тенант удаляют как приложение, а пространство имён уходит вместе с ним. Удаление объекта Tenant сначала убрало дочерний тенант `dev`, затем приложения, тома, группы Keycloak и объекты Backup. Копию машины Velero удалил вместе с данными, а архив базы остался в системном бакете платформы под префиксом `tenant-vellum-pilot/db/`, хотя ни один объект на него больше не ссылается. Поэтому префикс нужно было записать до удаления, а машину, которую клиент захотел бы сохранить, тоже до удаления выгрузили бы с платформы образом диска, потому что за пределы поддерева клиента её копию не восстановить.',
        'If you started by deleting the namespace, the hint sent you back to the Tenant object, because a tenant is deleted as an application, and its namespace goes with it. Deleting the Tenant object removed the child tenant `dev` first, then the applications, the volumes, the Keycloak groups and the Backup objects. Velero deleted the machine’s backup with its data, while the database’s archive stayed in the platform’s system bucket under the prefix `tenant-vellum-pilot/db/`, although no object refers to it any more. That is why the prefix had to be recorded before the deletion, and a machine the customer wanted to keep would have been taken off the platform as a disk image before the deletion too, because its backup cannot be restored outside the customer’s subtree.',
        'review',
      ),
    ),
  ],
};
