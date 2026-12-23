// @vitest-environment jsdom
// The Sandbox section: its routes, the registry of emulators (every widget,
// setup and source path it names exists), the pages (nothing starts before
// the click, nothing reaches the progress store) and the static landing page
// built from the registry (learn-src/browser-emulators.json, `UPDATE=1` rewrites it).

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { registry } from '../src/core/registry';
import { href, localHref, parseRoute } from '../src/core/router';
import { store } from '../src/core/store';
import { EMULATORS, GROUPS, sourceUrl } from '../src/app/sandbox/registry';
import { clusterRamMB, KubeTabShell, nodeImages } from '../src/app/sandbox/kube-real';
import { needsText, sandboxCtx, sandboxEmulatorPage, sandboxPage } from '../src/app/sandbox/page';
import { createSimMachine } from '../src/engine/terminal/shell';
import { bi } from '../src/core/i18n';

const repo = join(__dirname, '..', '..');
// xterm reads the device pixel ratio through matchMedia, which jsdom lacks.
window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as unknown as typeof window.matchMedia;
const web = join(__dirname, '..');

describe('sandbox routes', () => {
  it('parses the section and an emulator page and round-trips', () => {
    expect(parseRoute(localHref('#/sandbox'))).toEqual({ name: 'sandbox' });
    expect(parseRoute(localHref('#/sandbox/docker'))).toEqual({ name: 'sandbox', id: 'docker' });
    expect(parseRoute(localHref('#/sandbox/a/b')).name).toBe('notfound');
    for (const c of [localHref('#/sandbox'), ...EMULATORS.map((e) => localHref(`#/sandbox/${e.id}`))]) expect(href(parseRoute(c))).toBe(c);
  });
});

describe('sandbox registry', () => {
  it('has unique ids in known groups, with texts in both languages', () => {
    const ids = EMULATORS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = new Set(GROUPS.map((g) => g.id));
    for (const e of EMULATORS) {
      expect(groups.has(e.group), e.id).toBe(true);
      for (const b of [e.title, e.tagline, e.intro, e.limits]) {
        expect(b.ru.trim(), e.id).not.toBe('');
        expect(b.en.trim(), e.id).not.toBe('');
      }
      expect(e.needs.ramMB, e.id).toBeGreaterThan(0);
    }
  });

  it('has a page for every engine the READMEs link and every emulator the brief names', () => {
    for (const id of ['v86', 'editor-drill', 'terminal', 'dsim', 'kube-lite', 'sim-net', 'cloud', 'serverlab', 'ai', 'flowlab', 'deptsim', 'explainer', 'quiz', 'trainers', 'docs', 'kube-wasm', 'multinode', 'vlan', 'git-ci', 'vim', 'neovim', 'emacs']) expect(EMULATORS.some((e) => e.id === id), id).toBe(true);
  });

  it('names widgets that are registered', () => {
    for (const e of EMULATORS) if (e.run.kind === 'widget') expect(registry.widgets.has(e.run.widget), `${e.id}: ${e.run.widget}`).toBe(true);
  });

  it('links to source paths that exist in the repository', () => {
    for (const e of EMULATORS) {
      expect(e.source.length, e.id).toBeGreaterThan(0);
      for (const p of e.source) {
        expect(existsSync(join(repo, p)), `${e.id}: ${p}`).toBe(true);
        expect(sourceUrl(p)).toMatch(/^https:\/\/github\.com\/damn-academy\/devops-trainer\/(tree|blob)\/main\//);
      }
    }
    expect(sourceUrl('web/src/engine/dsim')).toContain('/tree/main/');
    expect(sourceUrl('web/src/engine/v86/switch.ts')).toContain('/blob/main/');
  });

  it('starts every simulator setup and its commands answer', async () => {
    const probe: Record<string, string> = { terminal: 'ls /', 'sim-net': 'ip addr', dsim: 'docker images', 'kube-lite': 'kubectl get nodes', 'git-ci': 'cd ~/site && git log --oneline', docs: 'kubectl explain pod' };
    for (const e of EMULATORS) {
      if (e.run.kind !== 'sim') continue;
      const setups = [e.run.setup, ...(e.run.variants ?? []).map((v) => v.value)];
      for (const s of setups) {
        const m = await createSimMachine(s);
        const r = await m.exec(probe[e.id] ?? 'true');
        expect(r.exit, `${e.id}: ${r.out}`).toBe(0);
        m.dispose();
      }
    }
  });
});

describe('sandbox pages', () => {
  it('lists a card for every emulator', () => {
    const p = sandboxPage();
    const cards = [...p.el.querySelectorAll<HTMLAnchorElement>('a.sb-card')];
    expect(cards.map((c) => c.dataset.emulator).sort()).toEqual(EMULATORS.map((e) => e.id).sort());
    for (const c of cards) expect(c.getAttribute('href')).toMatch(/^\/(?:ru|en)\/sandbox\//);
  });

  it('shows the needs and loads nothing before the start button', () => {
    for (const e of EMULATORS) {
      const p = sandboxEmulatorPage(e.id);
      expect(p.el.querySelector('.sb-stage')!.childElementCount, e.id).toBe(0);
      if (e.run.kind === 'info') expect(p.el.querySelector('.sb-controls'), e.id).toBeNull();
      else expect(p.el.textContent, e.id).toContain(needsText(e.needs));
      expect(p.el.querySelector('.sb-source a')?.getAttribute('href')).toMatch(/github\.com\/damn-academy\/devops-trainer/);
      expect(p.el.textContent).toContain('Apache 2.0');
      p.dispose?.();
    }
  });

  it('records nothing in the progress store while a simulator runs', async () => {
    const spy = vi.spyOn(store, 'record');
    const snap = vi.spyOn(store, 'saveSnapshot');
    const p = sandboxEmulatorPage('terminal');
    document.body.append(p.el);
    p.el.querySelector<HTMLButtonElement>('.sb-controls .btn.primary')!.click();
    for (let i = 0; i < 40 && !p.el.querySelector('.sb-stage .xterm, .sb-stage .term'); i++) await new Promise((r) => setTimeout(r, 25));
    expect(spy).not.toHaveBeenCalled();
    expect(snap).not.toHaveBeenCalled();
    p.dispose?.();
    p.el.remove();
    spy.mockRestore();
    snap.mockRestore();
  });

  it('gives widgets a context that neither records nor completes', () => {
    const ctx = sandboxCtx('sandbox.flow.s0');
    const spy = vi.spyOn(store, 'record');
    ctx.record({ kind: 'task.pass', task: 't', hintLevel: 0, docStep: 2, docOpened: false, concepts: [] });
    ctx.complete();
    expect(ctx.lessonId).toBeUndefined();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('opens an emulator by an alias', () => {
    expect(sandboxEmulatorPage('kubernetes').el.dataset.emulator).toBe('kube-wasm');
  });

  it('says nothing is found for an unknown emulator', () => {
    expect(sandboxEmulatorPage('nope').el.querySelector('.sb-stage')).toBeNull();
  });
});

describe('the real cluster of the sandbox', () => {
  it('shows the memory of every node count and lists the images on the node', () => {
    expect(clusterRamMB(1)).toBe(3000);
    expect(clusterRamMB(2)).toBeGreaterThan(clusterRamMB(1));
    expect(nodeImages(false).map((i) => i.ref)).toEqual(['docker.io/library/busybox:1.37.0']);
    expect(nodeImages(true).length).toBeGreaterThan(1);
  });

  it('runs kubectl with the manifests in the cluster file system and shows the kubeconfig', async () => {
    const calls: string[][] = [];
    const sh = new KubeTabShell({ kubectl: async (args) => (calls.push(args), { stdout: 'ok\n', stderr: '', code: 0 }) }, 'apiVersion: v1\nkind: Config\n', (l) => l.split(/\s+/).filter(Boolean));
    sh.files.set('web.yaml', 'kind: Pod\n');
    expect((await sh.exec('kubectl apply -f web.yaml')).out).toBe('ok\n');
    expect(calls[0]).toEqual(['apply', '-f', '/root/web.yaml']);
    await sh.exec('kubectl apply -f -');
    expect(calls[1]).toEqual(['apply', '-f', '-']);
    expect((await sh.exec('cat ~/.kube/config')).out).toContain('kind: Config');
    expect((await sh.exec('cat web.yaml')).out).toBe('kind: Pod\n');
    expect((await sh.exec('ls')).out).toBe('web.yaml\n');
    expect((await sh.exec('rm -rf /')).exit).toBe(127);
  });
});

/** The static landing page of the section, built from the registry so it never drifts. */
function landing() {
  const plain = (s: string) => s.replace(/`/g, '');
  const side = (l: 'ru' | 'en') => ({
    title: l === 'ru' ? 'Песочница damn.academy: Linux, Docker, Kubernetes и редакторы в браузере' : 'damn.academy Sandbox: Linux, Docker, Kubernetes and editors in the browser',
    description:
      l === 'ru'
        ? 'Все эмуляторы платформы damn.academy без уроков и заданий: настоящий Linux, симуляторы Docker, Kubernetes и сети, облако во вкладке, настоящий Kubernetes, Vim, Neovim и Emacs. Бесплатно, в браузере, с открытым кодом под Apache 2.0.'
        : 'Every emulator of damn.academy without lessons or tasks: real Linux, Docker, Kubernetes and network simulators, a cloud in the tab, real Kubernetes, Vim, Neovim and Emacs. Free, in the browser, open source under Apache 2.0.',
    h1: l === 'ru' ? 'Песочница: эмуляторы в браузере' : 'Sandbox: emulators in the browser',
    intro:
      l === 'ru'
        ? 'Здесь собраны все эмуляторы и симуляторы платформы damn.academy, и каждый можно запустить сам по себе, без урока и заданий. Всё работает прямо в браузере, ничего не нужно устанавливать, а код открыт под лицензией Apache 2.0.'
        : 'All the emulators and simulators of damn.academy are gathered here, and each runs on its own, without a lesson or tasks. Everything works right in the browser, nothing needs installing, and the code is open source under Apache 2.0.',
    sections: EMULATORS.map((e) => ({ h2: e[`title`][l], body: [plain(e.intro[l]), plain(e.limits[l])] })),
  });
  return {
    slug: 'browser-emulators',
    courseLinks: [{ href: '/#/sandbox', ru: 'Песочница: все эмуляторы', en: 'Sandbox: every emulator' }, ...EMULATORS.map((e) => ({ href: `/#/sandbox/${e.id}`, ru: e.title.ru, en: e.title.en }))],
    ru: side('ru'),
    en: side('en'),
  };
}

describe('sandbox on the site map', () => {
  it('has a static landing page generated from the registry', () => {
    const file = join(web, 'learn-src', 'browser-emulators.json');
    const want = `${JSON.stringify(landing(), null, 2)}\n`;
    if (process.env.UPDATE) writeFileSync(file, want);
    expect(readFileSync(file, 'utf8')).toBe(want);
  });

  it('is in the sitemap and in llms.txt', () => {
    const sitemap = readFileSync(join(web, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://damn.academy/learn/browser-emulators/');
    expect(sitemap).toContain('https://damn.academy/en/learn/browser-emulators/');
    const llms = readFileSync(join(web, 'public', 'llms.txt'), 'utf8');
    expect(llms).toContain('https://damn.academy/ru/sandbox');
  });

  it('formats the needs as one paragraph', () => {
    expect(needsText({ downloadMB: 0, ramMB: 50, device: 'any' })).toMatch(/50/);
    expect(bi('a', 'b').ru).toBe('a');
  });
});
