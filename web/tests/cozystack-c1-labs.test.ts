// The C1 labs without the platform: every lab registered in C1_LABS is
// bilingual, its Russian text passes the style linter and the owner's
// dictionary as the lessons do, its English has no Cyrillic, goal ids are
// unique, every goal has a hint, and the last goal of every lab is a task
// without a ready command in its hint (C1-DESIGN.ru.md, «Модули и уроки»).
// The check walks C1_LABS itself, so a lab group or a capstone lab joins it
// as soon as it is registered. The runs on the platform are the *-e2e tests.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { Bi } from '../src/core/i18n';
import { FORBIDDEN } from './cozystack-c1-shape';

const isBi = (x: unknown): x is Bi => !!x && typeof x === 'object' && typeof (x as Bi).ru === 'string' && typeof (x as Bi).en === 'string';

/** Every { ru, en } text of a lab, with where it is. */
function texts(id: string): { where: string; t: Bi }[] {
  const lab = C1_LABS[id];
  const out: { where: string; t: Bi }[] = [{ where: `${id} title`, t: lab.title }, { where: `${id} intro`, t: lab.intro }];
  for (const p of lab.parts) {
    out.push({ where: `${id}/${p.id} title`, t: p.title });
    p.body.forEach((b, i) => { if (isBi(b)) out.push({ where: `${id}/${p.id} body ${i}`, t: b }); });
    for (const g of p.goals) {
      out.push({ where: `${id}/${g.id} text`, t: g.text });
      if (g.hint) out.push({ where: `${id}/${g.id} hint`, t: g.hint });
      if (g.answer) out.push({ where: `${id}/${g.id} answer`, t: g.answer });
    }
  }
  return out;
}

/** The labs that must be registered: group a (modules 1–4) and group c (modules 9–12). Group b (modules 5–8) and the capstone join the check through C1_LABS when they are merged. */
const REQUIRED = [
  'c1.own-tenant', 'c1.change-app', 'c1.upgrade-quota', 'c1.team-passwords', 'c1.failover-service', 'c1.mariadb-billing', 'c1.clickhouse-analytics',
  'c1.order-cluster', 'c1.front-cluster', 'c1.front-https', 'c1.db-external', 'c1.front-git', 'c1.db-git', 'c1.load-alert', 'c1.three-broken',
];

/** A ready command in backticks: a tool the labs of any group use, followed by its arguments (a bare tool name only names it). */
const COMMAND = /`(kubectl|psql|writer|mysql|clickhouse-client|node|redis-cli|kafka-[\w.-]+|amqp-[\w-]+|rabbitmqadmin|aws|virtctl|curl|wget|nano|date|lsblk|cat|git|flux|helm|openssl|load|watch)\s[^`]+`/;

/** ё the Russian text must not lose (the same list as the module check). */
const NO_YO = /(^|[^а-яё])(еще|ее|все равно|расчет|отчет|счет|учет|черт|пришел|нашел|ушел|прошел)(?=[^а-яё]|$)/i;

describe('C1 labs', () => {
  it('registers the labs of groups a and c', () => {
    for (const id of REQUIRED) expect(C1_LABS[id], id).toBeTruthy();
  });

  for (const id of Object.keys(C1_LABS)) {
    describe(id, () => {
      const lab = C1_LABS[id];
      it('is bilingual, with English free of Cyrillic', () => {
        for (const { where, t } of texts(id)) {
          expect(t.ru.trim(), where).toBeTruthy();
          expect(t.en.trim(), where).toBeTruthy();
          expect(/[а-яё]/i.test(t.en), `${where}: ${t.en}`).toBe(false);
        }
        for (const [name, f] of Object.entries(lab.files ?? {})) if (isBi(f)) expect(/[а-яё]/i.test(f.en), `${id} file ${name}`).toBe(false);
      });
      it('has Russian text with no style findings and no forbidden forms', () => {
        const findings: string[] = [];
        for (const { where, t } of texts(id)) {
          for (const x of lintRuStyle(t.ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
          for (const [re, rule] of FORBIDDEN) if (re.test(t.ru)) findings.push(`${where}: ${rule}: ${t.ru.match(re)![0]}`);
          const yo = t.ru.match(NO_YO);
          if (yo) findings.push(`${where}: ё is missing: ${yo[2]}`);
        }
        expect(findings).toEqual([]);
      });
      it('sends a tenant identity to no command the tenant roles refuse, unless the text says so', () => {
        // Refused to erin@example.org (admin of tenant academy) on the emulator with the 1.8.0 roles
        // (`kubectl auth can-i --list -n tenant-academy`, run 2026-12-18): the CNPG Cluster, KubeVirt VMIs and
        // migrations, HelmReleases, BucketClaims, nodes, namespaces, Deployments, the list of PVCs and pod logs.
        if (!String(lab.identity).startsWith('academy-')) return;
        const refused = /`kubectl (get (clusters\.postgresql\.cnpg\.io|vmim|virtualmachineinstancemigrations|vmi|virtualmachineinstances|hr|helmreleases|bucketclaims[\w.]*|nodes|namespaces?|deployments?)\b|get pvc -n [\w-]+`|logs\s)(?![^`]*--kubeconfig)[^`]*`/;
        const said = /Forbidden|недоступ|не виден|не дан|администратор\S* платформы|not readable|not visible|may not|platform administrator/;
        const bad = texts(id).flatMap(({ where, t }) => [t.ru, t.en].filter((x) => refused.test(x) && !said.test(x)).map((x) => `${where}: ${x.match(refused)![0]}`));
        expect(bad).toEqual([]);
      });
      it('has unique goal ids, a hint for every goal and a last goal whose hint gives no ready command', () => {
        const goals = lab.parts.flatMap((p) => p.goals);
        expect(new Set(goals.map((g) => g.id)).size, id).toBe(goals.length);
        for (const g of goals) expect(g.hint, `${id}/${g.id}`).toBeTruthy();
        // The exam's stage has no steps of its own: the exam tasks are its goals (tests/cozystack-c1-final.test.ts).
        if (!goals.length) return;
        const last = goals.at(-1)!;
        for (const s of [last.hint!.ru, last.hint!.en]) expect(COMMAND.test(s), `${id}/${last.id}: ${s}`).toBe(false);
      });
    });
  }
});

describe('c1.three-broken: the broken Redis cannot fit', () => {
  it('needs more CPU for one pod than the quota of module 9 has left next to cluster front', async () => {
    const { BROKEN_PRESET } = await import('../src/blocks/cozystack/c1/labs/three-broken');
    const { CLUSTER_QUOTA } = await import('../src/blocks/cozystack/c1/labs/clusters');
    // cozy-lib v1.8.0 _resourcepresets.tpl (CPU limits of the t1 presets) and _resources.tpl (requests = limits / 10);
    // cluster front with two u1.medium workers: 17 CPU of limits and 2.345 of requests (lesson node-groups, chart render).
    const t1: Record<string, number> = { 't1.large': 4, 't1.xlarge': 8, 't1.2xlarge': 16, 't1.4xlarge': 32 };
    const limit = t1[BROKEN_PRESET];
    expect(limit).toBeGreaterThan(Number(CLUSTER_QUOTA.cpu) - 17);
    expect(limit / 10).toBeGreaterThan(Number(CLUSTER_QUOTA.cpu) / 10 - 2.345);
  });
});
