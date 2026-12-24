// @vitest-environment jsdom
// Routes of «Основы Cozystack» for readers who do not need the whole course
// (persona round 24.12.2026): a VMware or Proxmox administrator without
// Kubernetes (32-sergey) gets the Kubernetes lessons to take first and the
// modules to take after them; a manager choosing a platform (35-olga) gets a
// lesson of their own and links, not plain lesson names, on the course page.
import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

const K8S_ROUTE = ['k8s-1.why', 'k8s-1.first-pod', 'k8s-1.reconcile', 'k8s-1.deployments', 'k8s-1.services', 'k8s-1.operators', 'k8s-1.helm', 'k8s-1.storage'];
const links = (text: string, lang: 'ru' | 'en') => [...text.matchAll(new RegExp(`\\]\\(/${lang}/lesson/([^)\\s]+)\\)`, 'g'))].map((m) => m[1]);

describe('the route for a VMware administrator without Kubernetes', () => {
  it('names the Kubernetes lessons and the course modules as links in lesson 1, in both languages', async () => {
    const { C0_LESSONS } = await import('../src/blocks/cozystack');
    const { registry } = await import('../src/core/registry');
    const routes = C0_LESSONS[0]!.sections.find((s) => s.id === 'routes');
    expect(routes?.kind).toBe('text');
    if (routes?.kind !== 'text') return;
    expect(routes.detail).toBeFalsy();
    for (const lang of ['ru', 'en'] as const) {
      const ids = links(routes.body[lang], lang);
      for (const id of K8S_ROUTE) expect(ids, `${lang}: ${id}`).toContain(id);
      expect(ids).toContain('cozystack-fundamentals.layers');
      for (const id of ids) expect(registry.lessons.has(id), `${lang}: ${id}`).toBe(true);
    }
    expect(routes.body.ru).toMatch(/модуль 5[^.]*модуль 6/);
    expect(routes.body.en).toMatch(/module 5[^.]*module 6/);
  });

  it('does not assume the Kubernetes block in lessons 1, 2 and 6 and links the lesson it relies on', async () => {
    const { C0_LESSONS } = await import('../src/blocks/cozystack');
    const byId = (id: string) => JSON.stringify(C0_LESSONS.find((l) => l.id === `cozystack-fundamentals.${id}`)!.sections);
    const text = ['cloud-services', 'why-kubernetes', 'lab-first-look', 'packages'].map(byId).join('\n');
    expect(text).not.toMatch(/вы уже знаете|только что прошли блок Kubernetes|Вы помните \[\[k8s\.helm-release|Вспомните, как работает Kubernetes/);
    expect(text).not.toMatch(/you already know|just finished the Kubernetes block|You remember the \[\[k8s\.helm-release|Recall how Kubernetes works/);
    expect(byId('packages')).toContain('(/ru/lesson/k8s-1.helm)');
    expect(byId('packages')).toContain('(/en/lesson/k8s-1.helm)');
    expect(byId('why-kubernetes')).toContain('(/ru/lesson/k8s-1.why)');
  });
});

describe('the lesson for a decision-maker', () => {
  it('stands before the closing lesson, has no lab and takes 10–15 minutes', async () => {
    const { COZYSTACK_MODULES } = await import('../src/blocks/cozystack');
    const { choosingPlatform } = await import('../src/blocks/cozystack/c0/decision');
    expect(COZYSTACK_MODULES.at(-1)!.lessons).toEqual(['cozystack-fundamentals.choosing-platform', 'cozystack-fundamentals.course-final']);
    expect(choosingPlatform.sections.some((s) => s.kind === 'widget')).toBe(false);
    expect(choosingPlatform.minutes).toBeGreaterThanOrEqual(10);
    expect(choosingPlatform.minutes).toBeLessThanOrEqual(15);
  });

  it('answers the security questions and ends with questions for the team', async () => {
    const { choosingPlatform } = await import('../src/blocks/cozystack/c0/decision');
    const ru = choosingPlatform.sections.map((s) => ('body' in s ? s.body.ru : '')).join('\n');
    const en = choosingPlatform.sections.map((s) => ('body' in s ? s.body.en : '')).join('\n');
    for (const word of ['telemetry.cozystack.io', 'LUKS', 'TLS', '`BackupJob`', '`Plan`', '`RestoreJob`', 'Keycloak', '`cozy-installer`', 'Support', 'Compliance']) {
      expect(ru, word).toContain(word);
      expect(en, word).toContain(word);
    }
    for (const setting of ['cozystackOperator.disableTelemetry', 'telemetry.disabled', 'networking.encryption.enabled', 'authentication.oidc.enabled']) expect(ru + en).toContain(setting);
    const checklist = choosingPlatform.sections.find((s) => s.id === 'checklist');
    expect(checklist && 'body' in checklist && checklist.body.ru.match(/^\d+\. /gm)?.length).toBeGreaterThanOrEqual(8);
    expect(ru).not.toMatch(/Росси|ФЗ-152|152-ФЗ/);
  });

  it('asks each new concept with at least two quiz items', async () => {
    const { DECISION_CONCEPTS, DECISION_QUIZ } = await import('../src/blocks/cozystack/c0/decision');
    for (const c of DECISION_CONCEPTS) expect(DECISION_QUIZ.filter((q) => q.concepts?.includes(c.id)).length, c.id).toBeGreaterThanOrEqual(2);
  });
});

describe('the course page', () => {
  for (const lang of ['ru', 'en'] as const)
    it(`gives the manager route as links (${lang})`, async () => {
      setLang(lang);
      const { coursePage } = await import('../src/app/course-page');
      const lede = coursePage('cozystack-fundamentals').el.querySelector('.lede')!;
      const hrefs = [...lede.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
      for (const id of ['why-kubernetes', 'choosing-platform', 'storage', 'network-observability', 'cloud-services']) {
        expect(hrefs.some((h) => h.includes(`cozystack-fundamentals.${id}`)), id).toBe(true);
      }
      expect(lede.textContent).not.toContain('](');
    });
});
