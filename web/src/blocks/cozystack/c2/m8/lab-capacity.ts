// Module 8, the lab lesson «Обзор ёмкости» (simulator lab c2.capacity,
// c2/sim/capacity.ts). A model of Vellum's six nodes with the tenants of
// Vellum and its customers and the request of a new customer for 40 CPUs and
// 200 GiB; the rules of the model are those of Cozystack v1.8.0 (allocation
// ratios of packages/core/platform/values.yaml:942–945, the migration pod of
// stand-luks-2026-12-24/05). C2-DESIGN «Модуль 8», lab «Обзор ёмкости».
// KubeMemoryOvercommit sums pod requests, for: 10m
// (packages/system/monitoring-agents/alerts/kubernetes-resources.yaml:26–43);
// the model rounds a machine pod down to its guest memory (sim/capacity.ts:25–27).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, src, text } from '../shared';
import { simLab } from '../sim/section';
import { HEALTH } from '../sources-health';

export const labCapacity: Lesson = {
  id: `${BLOCK}.lab-capacity`,
  block: BLOCK,
  title: bi('Лабораторная работа «Обзор ёмкости»', 'Lab: a capacity review'),
  summary: bi(
    'Вы считаете на модели кластера из шести узлов, хватит ли места новому клиенту, который просит 40\u00a0процессоров и 200\u00a0ГиБ: по запросам процессора, по памяти с запасом на один узел и с местом под миграцию его машин, и выбираете решение.',
    'On a model of a six-node cluster you work out whether there is room for a new customer asking for 40 CPUs and 200 GiB: by CPU requests, by memory with N-1 headroom and with room for its machines’ migration, and you pick a decision.',
  ),
  introduces: [],
  uses: ['cozy.node-allocation', 'cozy.n-minus-one', 'cozy.migration-headroom', 'cozy.allocation-ratio', 'cozy.tenant-quota', 'cozy.instance-type'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.platformValues, HEALTH.resourcesTpl, HEALTH.instancetypes, HEALTH.k8sResources]),
  sections: [
    text(
      'why',
      'Обещание клиенту дешевле проверить до того, как его дать. Если платформенная команда выдаст квоту, которая помещается только при всех работающих узлах, первое же обслуживание узла оставит часть машин без места, и клиент узнает об этом по своим машинам.',
      'A promise to a customer is cheaper to check before it is given. If the platform team grants a quota that fits only while every node runs, the very first node maintenance leaves some machines without room, and the customer learns about it through its machines.',
      'hook',
    ),
    text(
      'what',
      'Новый клиент «Альтаир» просит тенант с квотой 40\u00a0процессоров и 200\u00a0ГиБ под десять машин `u1.xlarge`. Посчитайте на модели, сколько процессора скедулер зарезервирует под эту квоту, сколько памяти свободно сейчас и при освобождённом узле, и решите, хватит ли места. Затем предложите квоту с местом под миграцию и выберите решение, при котором клиент поместится с запасом на один узел: уменьшите его квоту, добавьте узлы или переведите тенант на другую площадку.',
      'A new customer, Altair, asks for a tenant with a quota of 40 CPUs and 200 GiB for ten `u1.xlarge` machines. Work out on the model how much CPU the scheduler will reserve for this quota, how much memory is free now and with one node freed, and decide whether there is room. Then propose a quota with room for a migration and pick a decision with which the customer fits with N-1 headroom: reduce its quota, add nodes or move a tenant to another site.',
    ),
    simLab('c2.capacity'),
    ...after(
      text(
        'saw',
        'По процессору места с избытком: квота в 40\u00a0процессоров резервирует 4 по запросам, а занято меньше шестой части. Не хватает памяти: свободно 190\u00a0ГиБ, но при освобождённом узле остаётся 70, а клиенту с местом под миграцию нужно 176. Решений несколько, и все они проверяются одним сравнением: занятое вместе с квотой клиента не должно превышать память узлов без одного. С квотой 176\u00a0ГиБ одного нового узла хватает, переезд тенанта `tenant-vellum-analytics` или тенанта Nordline на другую площадку освобождает достаточно, а меньшая квота подходит, только если клиент на неё согласен: квота 16\u00a0процессоров и 64\u00a0ГиБ помещается при освобождённом узле, но вмещает только три машины из десяти вместе с местом под миграцию одной из них.',
        'There is CPU to spare: a quota of 40 CPUs reserves 4 by requests, and less than a sixth is taken. Memory is short: 190 GiB are free, but with one node freed 70 remain, while the customer with room for a migration needs 176. There are several decisions, and all of them are checked by one comparison: what is taken plus the customer’s quota must not exceed the memory of all nodes but one. With a quota of 176 GiB one new node is enough, moving the tenant `tenant-vellum-analytics` or Nordline’s tenant to another site frees enough, and a smaller quota works only if the customer agrees to it: a quota of 16 CPUs and 64 GiB fits with one node freed, but holds three machines of the ten together with room for the migration of one of them.',
        'review',
      ),
      text(
        'saw-next',
        'Переключатель «Освободить узел» показывает, куда переедут поды узла. При нынешней занятости они ещё помещаются, но если поставить машины «Альтаира» на узлы без нового места, модель показывает часть подов в строке «не помещаются». Правило `KubeMemoryOvercommit` считает запросы подов, а не квоты, поэтому выдача квоты сама по себе не вызовет срабатывания: правило сработает через десять минут после того, как клиент запустит машины и их запросы превысят память узлов без самого большого. Учтите и упрощение модели: она считает под virt-launcher машины равным её гостевой памяти, а на настоящей платформе он больше на накладные расходы virt-launcher.',
        'The “Free a node” switch shows where a node’s pods go. At the current load they still fit, but once Altair’s machines are put on the nodes without new room, the model shows some pods under “do not fit”. The `KubeMemoryOvercommit` rule counts pod requests, not quotas, so granting the quota does not set it off by itself: it fires ten minutes after the customer starts the machines and their requests exceed the memory of the nodes without the largest one. Keep the model’s simplification in mind too: it counts a machine’s pod as equal to its guest memory, while on a real platform the pod is larger by the virt-launcher overhead.',
        'review',
      ),
    ),
  ],
};
