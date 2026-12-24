// Module 2, the lab lesson «Отключить клиента» (lab c2.offboard, built by the
// lab task on the C2 engine): the temporary customer pilot (child of vellum)
// has a Postgres labelled platform.cozystack.io/no-delete=true, a child tenant
// pilot-dev with a machine and a database backup; the learner takes the last
// backup, gets the guardrail's refusal and removes the label, saves the Backup
// object of the machine to a file, deletes pilot with pilot-dev and checks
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
    'Договор с временным клиентом `pilot` закончился. Вы снимаете последнюю копию его базы, снимаете защиту от удаления, сохраняете описание копии машины, удаляете тенант вместе с дочерним и проверяете, что от клиента не осталось пространств имён и томов.',
    'The contract with the temporary customer `pilot` has ended. You take the last backup of its database, remove the deletion protection, save the description of the machine’s backup, delete the tenant with its child and check that no namespaces and volumes of the customer are left.',
  ),
  introduces: [],
  uses: ['cozy.offboarding', 'cozy.no-delete-label', 'cozy.backup-job', 'cozy.velero', 'cozy.tenant', 'k8s.namespace', 'k8s.pvc'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.noDelete, S.keycloakGroups, S.velero]),
  sections: [
    text(
      'why',
      'Отключение клиента делают нечасто, и поэтому в нём легко пропустить шаг: забыть последнюю копию, удалить пространство имён руками или не заметить, что копии уйдут вместе с тенантом. Лабораторная проводит весь порядок на клиенте, которого не жалко.',
      'Offboarding a customer is done rarely, and so it is easy to miss a step in it: forget the last backup, delete the namespace by hand or overlook that the backups go with the tenant. The lab walks the whole order on a customer you can afford to lose.',
      'hook',
    ),
    text(
      'what',
      'У временного клиента `pilot`, дочернего тенанта `vellum`, есть база Postgres с меткой `platform.cozystack.io/no-delete=true`, дочерний тенант `pilot-dev` с машиной и копия базы. Договор закончился. Снимите последнюю копию базы и дождитесь, пока она пройдёт. Попробуйте удалить базу, прочтите отказ и снимите метку. Сохраните объект Backup машины в файл, потому что после удаления тенанта копии не останется, и впишите в поле шага, почему. Затем удалите тенант `pilot` и убедитесь, что в кластере нет пространств имён `tenant-vellum-pilot*` и их томов.',
      'The temporary customer `pilot`, a child tenant of `vellum`, has a Postgres database labelled `platform.cozystack.io/no-delete=true`, a child tenant `pilot-dev` with a machine and a database backup. The contract has ended. Take the last backup of the database and wait until it succeeds. Try to delete the database, read the refusal and remove the label. Save the machine’s Backup object to a file, because after the tenant is deleted no backup will be left, and type why into the step field. Then delete the `pilot` tenant and make sure the cluster has no namespaces `tenant-vellum-pilot*` and no volumes of theirs.',
    ),
    lab('c2.offboard'),
    ...after(
      text(
        'saw',
        'Если вы начали с удаления пространства имён, подсказка вернула вас к объекту Tenant, потому что тенант удаляют как приложение, а пространство имён уходит вместе с ним. Удаление объекта Tenant сначала убрало `pilot-dev`, затем приложения, тома, группы Keycloak и объекты Backup, а с ними копию машины в Velero. Поэтому описание копии нужно было сохранить до удаления, а если клиент хочет забрать саму копию, её выгружают тоже до удаления.',
        'If you started by deleting the namespace, the hint sent you back to the Tenant object, because a tenant is deleted as an application, and its namespace goes with it. Deleting the Tenant object removed `pilot-dev` first, then the applications, the volumes, the Keycloak groups and the Backup objects, and with them the machine’s backup in Velero. That is why the backup’s description had to be saved before the deletion, and if the customer wants the backup itself, it is exported before the deletion too.',
        'review',
      ),
    ),
  ],
};
