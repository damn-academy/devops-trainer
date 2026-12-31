// Module 7 of «Оператор платформы Cozystack» (platform health): the module
// shape, the lesson order, the facts quoted from stand-c2-2026-12-24/11 and
// v1.8.0, and the simulator lab c2.alert-storm: its registration, its
// background taken from golden 11 line for line, and its goals checked on
// the model's state, including the hints of the typical wrong paths.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { M7_CONCEPTS, M7_LESSONS, M7_MODULE, M7_QUIZ } from '../src/blocks/cozystack/c2/m7';
import { C2_SIM_LABS } from '../src/blocks/cozystack/c2/sim';
import { ALERT_STORM, STORM_PARTS, actionsRight, alertStatus, alertsRu, sentences, streamEvents, backgroundSet, emptyStorm, groupsRight, journalMissing, placesRight, type StormFacts, type StormState } from '../src/blocks/cozystack/c2/sim/alert-storm';
import { BACKGROUND, CAUSE_PLACE, MUST_BE_BACKGROUND, NODES, RULES, STORM, render } from '../src/blocks/cozystack/c2/sim/alert-storm-data';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

checkCourseModule(C2_SHAPE, 'C2 module 7', M7_LESSONS, M7_CONCEPTS, M7_QUIZ, {}, 'cozystack-platform-operator.m7-final', []);

const GOLDEN = new URL('../../../cozystack/goldens/1.8.0/stand-c2-2026-12-24/11-platform-alerts.txt', import.meta.url);
const golden = (() => { try { return readFileSync(GOLDEN, 'utf8'); } catch { return ''; } })();

it('lists the module 7 lessons in order', () => {
  expect(M7_MODULE.lessons).toEqual(['platform-dashboards', 'platform-alerts', 'platform-logs', 'lab-alert-storm', 'm7-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M7_MODULE.title.ru).toBe('Модуль 7. Здоровье платформы');
  expect(M7_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 20, 45, 15]);
});

it('runs the lab lesson on the registered simulator lab', () => {
  const lab = M7_LESSONS.find((l) => l.id.endsWith('.lab-alert-storm'))!;
  const w = lab.sections.find((s) => s.kind === 'widget');
  expect(w && w.kind === 'widget' && w.widget).toBe('cozystack.sim');
  expect(w && w.kind === 'widget' && (w.props as { lab: string }).lab).toBe('c2.alert-storm');
  expect(C2_SIM_LABS['c2.alert-storm']).toBe(ALERT_STORM as unknown);
  for (const p of STORM_PARTS) for (const g of p.goals) {
    expect(g.hint.ru.length, g.id).toBeGreaterThan(40);
    expect(g.hint.en.length, g.id).toBeGreaterThan(40);
  }
});

it('uses the story customers, not ACME or real tenants of the workshop cluster', () => {
  const all = JSON.stringify(M7_LESSONS) + JSON.stringify(M7_QUIZ) + JSON.stringify(STORM) + JSON.stringify(STORM_PARTS);
  expect(all).not.toMatch(/ACME/i);
  const tenants = new Set([...all.matchAll(/(?<![\w.])tenant-[a-z0-9-]+/g)].map((m) => m[0]));
  for (const t of tenants) expect(['tenant-root', 'tenant-vellum', 'tenant-vellum-nordline', 'tenant-vellum-pilot', 'tenant-vellum-pilot-dev', 'tenant-vellum-orders', 'tenant-vellum-analytics', 'tenant-vellum-front', 'tenant-vellum-altair']).toContain(t);
});

it('quotes the dashboards list, the rules and the recorded alert list verbatim', () => {
  const all = JSON.stringify(M7_LESSONS) + JSON.stringify(M7_QUIZ);
  // packages/system/monitoring/dashboards-infra.list
  for (const d of ['main/capacity-planning', 'control-plane/kube-etcd', 'flux/flux-stats', 'goldpinger/goldpinger', 'storage/linstor', 'tenants/overview']) expect(all).toContain(d);
  // packages/system/monitoring-agents/alerts/flux.yaml:9–18
  expect(all).toContain('is in an unready state for more than 15 minutes.');
  // stand-c2-2026-12-24/11
  expect(all).toContain('    209 HelmReleaseSuspended\\twarning\\tfiring');
  expect(all).toContain('cozy-monitoring/alerts-flux-resources');
  // packages/system/monitoring-agents/values.yaml:427
  expect(all).toContain('_stream_fields=log_source,stream,kubernetes_pod_name,kubernetes_container_name,kubernetes_namespace_name');
});

describe('the alert storm model', () => {
  it('takes the background from golden 11 line for line', () => {
    expect(BACKGROUND.reduce((n, b) => n + b.count, 0)).toBe(278);
    if (golden) for (const b of BACKGROUND) expect(golden).toMatch(new RegExp(`^ +${b.count} ${b.rule}\\t${b.severity}\\t${b.state}$`, 'm'));
  });

  it('renders every rule text and has a source line for it', () => {
    for (const a of STORM) {
      const r = RULES[a.rule];
      expect(r, a.rule).toBeTruthy();
      expect(r.source).toMatch(/\.yaml:\d+$/);
      expect(render(r.summary, a.labels, a.value)).not.toMatch(/\{\{|\$labels|\$value/);
      expect(render(r.description, a.labels, a.value)).not.toMatch(/\{\{|\$labels|\$value/);
    }
    expect(render(RULES.TargetDown.description, { job: 'kubelet', namespace: 'kube-system', service: 'kubelet' }, 100 / 6)).toContain('16.67% of the kubelet/kubelet targets');
  });

  it('has thirteen node alerts and ties srv3 to the address the OVN alerts name', () => {
    expect(STORM.filter((a) => a.cause === 'node')).toHaveLength(13);
    // The member still reports through exec, so the node's kubelet answers and no TargetDown fires (v03-04 ФАК-1/m7-1).
    expect(STORM.some((a) => a.rule === 'TargetDown')).toBe(false);
    expect(STORM.filter((a) => a.cause === 'package')).toHaveLength(7);
    expect(STORM.filter((a) => a.cause === 'namespace')).toHaveLength(2);
    expect(NODES.find((n) => n.name === 'srv3')!.ip).toBe('10.0.0.13');
    expect(STORM.filter((a) => a.rule === 'OVNMemberNotConnected').every((a) => a.labels.ip === '10.0.0.13')).toBe(true);
  });

  const solved = (): StormState => {
    const s = emptyStorm();
    s.bg = [...MUST_BE_BACKGROUND];
    const g = { node: 1, package: 2, namespace: 3 } as const;
    for (const a of STORM) { s.group[a.id] = g[a.cause]; s.action[a.id] = a.accept[0]; }
    for (const c of ['node', 'package', 'namespace'] as const) s.place[String(g[c])] = CAUSE_PLACE[c];
    s.journal = 'В 03:09 UTC узел srv3 (10.0.0.13) пропал из сети, это передано администратору серверов эскалацией. HelmRelease keycloak не готов по своей ошибке, чиню сам. Удаление пространства имён tenant-vellum-pilot ждёт дочернее pilot-dev.';
    return s;
  };
  const facts = (s: StormState): StormFacts => ({ done: new Map(), now: 0, s });
  const goal = (id: string) => STORM_PARTS.flatMap((p) => p.goals).find((g) => g.id === id)!;

  it('passes every goal on the solved state', () => {
    const s = solved();
    expect(backgroundSet(s) && groupsRight(s) && placesRight(s) && actionsRight(s)).toBe(true);
    expect(journalMissing(s.journal)).toEqual([]);
    for (const p of STORM_PARTS) for (const g of p.goals) expect(g.check(facts(s)), g.id).toBe(true);
  });

  it('does not take group numbers for causes', () => {
    const s = solved();
    for (const a of STORM) s.group[a.id] = { node: 3, package: 1, namespace: 2 }[a.cause];
    s.place = { '3': CAUSE_PLACE.node, '1': CAUSE_PLACE.package, '2': CAUSE_PLACE.namespace };
    expect(groupsRight(s) && placesRight(s)).toBe(true);
  });

  it('explains the wrong path of working alerts one by one from the top', () => {
    const s = emptyStorm();
    s.actedUngrouped = 4;
    expect(goal('groups').why!(facts(s))!.ru).toMatch(/по одному, сверху вниз/);
  });

  it('explains fixing a node network yourself and escalating a platform package', () => {
    const s = solved();
    s.action.a01 = 'fix';
    expect(actionsRight(s)).toBe(false);
    expect(goal('actions').why!(facts(s))!.ru).toMatch(/администратор платформы/);
    const t = solved();
    t.action.a10 = 'escalate';
    expect(actionsRight(t)).toBe(false);
    expect(goal('actions').why!(facts(t))!.ru).toMatch(/оператор платформы чинит сам/);
  });

  it('needs at least one escalation for the node', () => {
    const s = solved();
    for (const a of STORM) if (a.cause === 'node') s.action[a.id] = 'consequence';
    expect(actionsRight(s)).toBe(false);
  });

  it('refuses mixed groups and a wrong place', () => {
    const s = solved();
    s.group.a10 = 1;
    expect(groupsRight(s)).toBe(false);
    const t = solved();
    t.place['2'] = 'hr:cozy-system/cozystack-api';
    expect(placesRight(t)).toBe(false);
    expect(goal('where').why!(facts(t))).toBeTruthy();
  });

  it('judges the journal by its content, not by keywords (СХЕ-6/2)', () => {
    expect(journalMissing('srv3 keycloak pilot admin ' + 'x'.repeat(120)).length).toBeGreaterThan(0);
    expect(journalMissing('srv3 03:09 keycloak pilot-dev admin. srv3 03:09 keycloak pilot-dev admin. srv3 03:09 keycloak pilot-dev admin.').length).toBeGreaterThan(0);
    expect(sentences('Один два три четыре пять. Шесть.')).toHaveLength(1);
    // Without the time the node’s trouble began, the entry is not complete.
    expect(journalMissing(solved().journal.replace('03:09', 'ночью')).map((m) => m.ru).join(' ')).toMatch(/времени/);
  });

  it('accepts an entry that says the node’s facts across sentences and rejects «fix it myself» (p33 Аушра)', () => {
    const tail = ' HelmRelease keycloak в cozy-keycloak не готов по собственной ошибке, его я чиню сам. Удаление клиента pilot держит tenant-vellum-pilot-dev, где остался объект с финализатором.';
    // The numbered entry of the walk: the node, its address, the time and the alerts in one sentence, the hand-over in the next.
    const list = '1. Сеть: узел srv3 (10.0.0.13), с 03:09 горят OVNMemberNotConnected и NodeNetworkInterfaceFlapping, участник кластера OVN на нём не на связи с остальными. Передала администратору платформы.\n2. HelmRelease keycloak в cozy-keycloak не готов по собственной ошибке, чиню сама.\n3. Удаление клиента pilot держит tenant-vellum-pilot-dev, где остался объект с финализатором.';
    expect(journalMissing(list)).toEqual([]);
    expect(journalMissing('В 03:09 узел srv3 (10.0.0.13) потерял связь с кластером OVN, от него пришло тринадцать оповещений. Эту причину я передала администратору платформы.' + tail)).toEqual([]);
    expect(journalMissing('Since 03:09 the node srv3 (10.0.0.13) has lost its connection to the OVN cluster. I handed it over to the platform administrator. The HelmRelease keycloak is not ready by its own error and I fix it myself. The offboarding of pilot is held by tenant-vellum-pilot-dev with a finalizer left in it.')).toEqual([]);
    // «Fix it myself»: the node repaired by the operator, the administrator named only for another cause.
    const self = journalMissing('В 03:09 узел srv3 (10.0.0.13) потерял связь с кластером OVN, и я перезапустил его сам. HelmRelease keycloak в cozy-keycloak не готов, это передано администратору платформы. Удаление клиента pilot держит tenant-vellum-pilot-dev, где остался объект с финализатором.');
    expect(self.map((m) => m.ru).join(' ')).toMatch(/узел и его сеть чинит он/);
    // The node and the administrator in different causes: not a hand-over of the node.
    expect(journalMissing('В 03:09 узел srv3 (10.0.0.13) потерял связь с кластером OVN. HelmRelease keycloak в cozy-keycloak не готов, передала администратору платформы. Удаление клиента pilot держит tenant-vellum-pilot-dev, где остался объект с финализатором.').map((m) => m.ru).join(' ')).toMatch(/передачи причины на узле/);
    // No two colons in a row in the goal's message.
    expect(journalMissing('srv3 03:09 keycloak pilot-dev').map((m) => m.ru).join('; ')).not.toMatch(/:\s/);
  });

  it('declines Russian numbers of alerts (КОР-1/1)', () => {
    expect([1, 2, 5, 21, 11, 22].map(alertsRu)).toEqual(['1 оповещение', '2 оповещения', '5 оповещений', '21 оповещение', '11 оповещений', '22 оповещения']);
  });

  describe('the alert stream answers the actions (СХЕ-2/3)', () => {
    const at = (s: StormState, minute: number) => ({ ...s, minute });
    it('puts out the node’s alerts once the node is handed over and the administrator has had time', () => {
      const s = solved();
      s.handled = { node: 0, package: 0, namespace: 0 };
      s.closedAt = Object.fromEntries(STORM.filter((a) => s.action[a.id] === 'consequence').map((a) => [a.id, 0]));
      expect(STORM.filter((a) => a.cause === 'node').every((a) => alertStatus(at(s, 0), a).st !== 'resolved')).toBe(true);
      expect(STORM.every((a) => alertStatus(at(s, 15), a).st === 'resolved')).toBe(true);
      expect(streamEvents(at(s, 15)).map((e) => e.text.ru).join(' ')).toMatch(/восстановил связь `srv3` с кластером OVN/);
    });
    it('brings closed consequences back while their cause is not removed', () => {
      const s = solved();
      for (const a of STORM) if (a.cause === 'node') s.action[a.id] = 'consequence';
      s.handled = { package: 0, namespace: 0 };
      s.closedAt = Object.fromEntries(STORM.filter((a) => s.action[a.id] === 'consequence').map((a) => [a.id, 0]));
      const node = STORM.filter((a) => a.cause === 'node');
      expect(node.every((a) => alertStatus(at(s, 2), a).st === 'closed')).toBe(true);
      expect(node.every((a) => alertStatus(at(s, 10), a).st === 'reopened')).toBe(true);
      expect(streamEvents(at(s, 10)).some((e) => e.bad && /Снова пришли/.test(e.text.ru))).toBe(true);
    });
    it('keeps the consequences closed once the root of their cause got the right action (v07 Н-1)', () => {
      // A fresh right sorting at 03:20: the node handed over, keycloak and pilot-dev fixed, the rest closed as consequences.
      const s = solved();
      s.handled = { node: 0, package: 0, namespace: 0 };
      s.closedAt = Object.fromEntries(STORM.filter((a) => s.action[a.id] === 'consequence').map((a) => [a.id, 0]));
      for (const m of [0, 5, 10]) {
        expect(STORM.filter((a) => alertStatus(at(s, m), a).st === 'reopened').map((a) => a.id)).toEqual([]);
        expect(streamEvents(at(s, m)).some((e) => e.bad)).toBe(false);
      }
      // Consequences closed first and the root handed over later, before they would fire again: still closed.
      const late = { ...s, handled: { node: 4, package: 0, namespace: 0 } };
      expect(STORM.filter((a) => a.cause === 'node' && s.action[a.id] === 'consequence').every((a) => alertStatus(at(late, 8), a).st === 'closed')).toBe(true);
      // Handed over after they had already fired again: they stay fired again until they clear.
      const later = { ...s, handled: { node: 7, package: 0, namespace: 0 } };
      expect(STORM.filter((a) => a.cause === 'node' && s.action[a.id] === 'consequence').every((a) => alertStatus(at(later, 8), a).st === 'reopened')).toBe(true);
      expect(STORM.every((a) => alertStatus(at(later, 25), a).st === 'resolved')).toBe(true);
    });
    it('teaches to find why the controller keeps the finalizer, not to remove it as routine (ЭКС/5)', () => {
      const s = solved();
      s.handled = { namespace: 0 };
      const text = streamEvents(at(s, 5)).map((e) => e.text.ru).join(' ');
      expect(text).toMatch(/контроллер, который должен его снять/);
      expect(text).not.toMatch(/сняли финализатор|снимаете финализатор/);
      const t = solved();
      t.action.a17 = 'consequence';
      expect(STORM_PARTS.flatMap((p) => p.goals).find((g) => g.id === 'actions')!.why!(facts(t))!.ru).toMatch(/только убедившись, что внешний ресурс уже удалён/);
    });
  });

  it('asks the journal for the causes and the escalation', () => {
    expect(journalMissing('srv3 keycloak').length).toBeGreaterThan(0);
    expect(journalMissing('').map((m) => m.en).join(' ')).toMatch(/srv3.*keycloak.*pilot.*administrator/s);
  });
});

it('writes the simulator lab texts in plain Russian', () => {
  const texts = [ALERT_STORM.title.ru, ALERT_STORM.intro.ru, ...(ALERT_STORM.note ? [ALERT_STORM.note.ru] : []), ...STORM_PARTS.flatMap((p) => [p.title.ru, ...p.body.flatMap((b) => ('ru' in b ? [b.ru] : [])), ...p.goals.flatMap((g) => [g.text.ru, g.hint.ru])])];
  const findings = texts.flatMap((ru) => lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`));
  expect(findings).toEqual([]);
  for (const ru of texts) expect(ru).not.toMatch(/(^|[^а-яё])(молча|против|плоскост[а-яё]*|сервер API|планировщик|выпуск|еще|все равно)(?=[^а-яё]|$)/i);
});
