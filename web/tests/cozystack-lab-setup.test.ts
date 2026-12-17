// The procedural part of a lab's starting state (CozyLab.setup, prepare.ts):
// it runs after the manifests and the home files, sees which goals the
// learner already reached, and commits to the tab's Git server the way a
// teammate's push would.

import { describe, expect, it } from 'vitest';
import { GitServer } from '../src/engine/cloudlab/gitops/git';
import type { CozyLab, LabSetup } from '../src/engine/cozystack-kw/lab-types';
import { prepareLab, type LabHome } from '../src/engine/cozystack-kw/prepare';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';

describe('GitServer.commitFiles', () => {
  it('commits on top of main, removes files given as null and creates a missing repository', async () => {
    const git = new GitServer(() => 1000);
    await git.seed('team', { 'README.md': '# Team\n', 'old.yaml': 'x' }, 'init');
    const c = await git.commitFiles('team', { 'front/web.yaml': 'kind: Deployment\n', 'old.yaml': null }, 'Add the frontend');
    const repo = git.repos.get('team')!;
    expect(repo.branches.get('main')).toBe(c.sha);
    expect(c.parent).toBeTruthy();
    expect([...c.tree.keys()].sort()).toEqual(['README.md', 'front/web.yaml']);
    const fresh = await git.commitFiles('other', { 'a.txt': 'a' }, 'first');
    expect(git.repos.get('other')!.commits.size).toBe(2);
    expect(fresh.tree.get('a.txt')).toBe('a');
    // The same files again make no new commit, so a lab's setup can run on every start.
    expect((await git.commitFiles('team', { 'front/web.yaml': 'kind: Deployment\n' }, 'again')).sha).toBe(c.sha);
  });
});

describe('kubeconfigs of several identities on one server', () => {
  it('selects the endpoint of a service account token and refuses an unknown token', async () => {
    const { Contexts, clusterConfig, endpoints } = await import('../src/engine/cozystack-kw/tenantk8s/contexts');
    const { Kube } = await import('../src/engine/cozystack-kw/client');
    const mk = (token: string) => ({ server: 'https://management.tab.invalid', token, client: new Kube(async () => new Response('{}')), kubectl: async () => ({ code: 0, stdout: token, stderr: '' }) });
    endpoints.set('https://management.tab.invalid', mk('admin'));
    endpoints.set('https://management.tab.invalid#sa', mk('sa'));
    try {
      const files = { admin: clusterConfig('academy', 'https://management.tab.invalid', 'admin'), sa: clusterConfig('academy', 'https://management.tab.invalid', 'sa'), bad: clusterConfig('academy', 'https://management.tab.invalid', 'nope') };
      const c = new Contexts();
      expect(c.select(['--kubeconfig', 'admin', 'get', 'ns'], {}, files).endpoint?.token).toBe('admin');
      expect(c.select(['--kubeconfig', 'sa', 'get', 'ns'], {}, files).endpoint?.token).toBe('sa');
      expect(() => c.select(['--kubeconfig', 'bad', 'get', 'ns'], {}, files)).toThrow('Unauthorized');
    } finally { endpoints.clear(); }
  });

  it('keeps the platform and a tenant cluster side by side in ~/.kube/config', async () => {
    const { Contexts, clusterConfig, endpoints, mergedConfig } = await import('../src/engine/cozystack-kw/tenantk8s/contexts');
    const { Kube } = await import('../src/engine/cozystack-kw/client');
    endpoints.set('https://front.tab.invalid', { server: 'https://front.tab.invalid', token: 't', client: new Kube(async () => new Response('{}')), kubectl: async () => ({ code: 0, stdout: '', stderr: '' }) });
    try {
      const files = { '.kube/config': mergedConfig([clusterConfig('front', 'https://front.tab.invalid', 't')]) };
      const c = new Contexts();
      const platform = c.select(['get', 'pods'], {}, files);
      expect(platform.endpoint).toBeUndefined();
      expect(c.current).toBe('management');
      expect(c.select(['--context', 'front', 'get', 'pods'], {}, files).endpoint?.server).toBe('https://front.tab.invalid');
      expect(c.current).toBe('front');
      expect(c.config(['config', 'get-contexts', '-o', 'name'], c.select(['config', 'get-contexts'], {}, files).config, '.kube/config', files).stdout).toBe('management\nfront\n');
      expect(c.config(['config', 'rename-context', 'front', 'shop'], c.select(['config'], {}, files).config, '.kube/config', files).stdout).toBe('Context "front" renamed to "shop".\n');
      expect(c.select(['--context', 'shop', 'get', 'pods'], {}, files).endpoint?.server).toBe('https://front.tab.invalid');
    } finally { endpoints.clear(); }
  });
});

describe('prepareLab runs a lab setup', () => {
  it('after the files, with the reached goals and the platform kubectl', async () => {
    const calls: string[][] = [];
    const tab = {
      kubectl: async (args: string[]) => { calls.push(args); return { code: 0, stdout: 'ok', stderr: '' }; },
      managementKubeconfig: 'apiVersion: v1\nkind: Config\n',
    } as unknown as CozystackTab;
    let seen: LabSetup | undefined;
    let filesAtSetup: string[] = [];
    const lab: CozyLab = {
      id: 'c1.test', title: { ru: 'т', en: 't' }, intro: { ru: 'т', en: 't' }, identity: 'academy-admin', parts: [],
      files: { 'draft.yaml': 'a: ""\n' },
      setup: async (s) => {
        seen = s;
        filesAtSetup = Object.keys(s.files);
        await s.kubectl(['get', 'ns']);
        s.files['front.kubeconfig'] = s.managementKubeconfig();
        let n = 0;
        await s.until('three polls', async () => ++n === 3, 10_000);
      },
    };
    const home: LabHome = { tab, files: {}, identity: 'platform-admin', goals: { 'c1.test': [['ordered', 5]] } };
    await prepareLab(home, lab);
    expect(filesAtSetup).toEqual(['draft.yaml']);
    expect(seen!.reached).toEqual(['ordered']);
    expect(calls).toEqual([['get', 'ns']]);
    expect(home.files['front.kubeconfig']).toContain('kind: Config');
    expect(home.identity).toBe('academy-admin');
    const r = await seen!.clusterKubectl('front', ['get', 'nodes']);
    expect(r.code).toBe(1);
  }, 20_000);

  it('until gives up with the name of what it waited for', async () => {
    const lab = { id: 'c1.slow', title: { ru: '', en: '' }, intro: { ru: '', en: '' }, identity: 'academy-admin', parts: [], setup: (s: LabSetup) => s.until('the cluster', async () => false, 1500) } as CozyLab;
    await expect(prepareLab({ tab: {} as CozystackTab, files: {}, identity: 'platform-admin' }, lab)).rejects.toThrow(/the cluster/);
  }, 10_000);
});
