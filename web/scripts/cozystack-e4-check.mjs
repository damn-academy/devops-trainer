// Real management and tenant API in one Chromium tab; no host-side builds.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { parseAllDocuments } from 'yaml';
const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096'] });
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.text().includes('tenant Kubernetes:')) console.log(m.text()); });
  page.on('pageerror', (e) => console.error(String(e)));
  await page.goto(`${process.env.E4_URL ?? 'http://127.0.0.1:5184/'}#/sandbox/cozystack`);
  await page.locator('.sb-controls button.btn.primary').click();
  await page.waitForFunction(() => !!globalThis.__cozystackTab, null, { timeout: 240000 });
  const rss = async () => {
    const cdp = await browser.newBrowserCDPSession();
    const processes = await cdp.send('SystemInfo.getProcessInfo');
    await cdp.detach();
    return processes.processInfo.filter((p) => p.type === 'renderer').map((p) => {
      try { return Number(/^VmRSS:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${p.id}/status`, 'utf8'))?.[1]); } catch { return 0; }
    });
  };
  // Booted platform without a tenant cluster: the baseline the E4 cost is measured on.
  const baselineRssKiB = await rss();
  const baselineWasm = await page.evaluate(() => ({ management: globalThis.__cozystackTab.loaded.kube.wasmMemoryBytes(), cozy: globalThis.__cozystackTab.loaded.cozy.wasmMemoryBytes?.() }));
  const fixtures = process.env.E4_FIXTURES ? Object.fromEntries(['tenant-crds', 'kubernetes', 'kubernetes-nodes'].map((f) => [f, parseAllDocuments(fs.readFileSync(`${process.env.E4_FIXTURES}/${f}.yaml`, 'utf8')).map((d) => d.toJS()).filter(Boolean)])) : undefined;
  const result = await page.evaluate(async (fixtures) => {
    const tab = globalThis.__cozystackTab;
    const { createTenantRuntime } = await import('/src/engine/cozystack-kw/tenantk8s/runtime.ts');
    const { reconcileWorkers } = await import('/src/engine/cozystack-kw/tenantk8s/kubelet.ts');
    const start = performance.now();
    let runtime;
    if (fixtures) {
      const crds = await tab.kubectl(['create', '-f', '-'], JSON.stringify({ apiVersion: 'v1', kind: 'List', items: fixtures['tenant-crds'] }));
      if (crds.code && !crds.stderr.includes('AlreadyExists')) throw new Error(crds.stderr);
      await tab.kubectl(['wait', '--for=condition=Established', 'crd', '--all', '--timeout=90s']);
      await tab.kubectl(['create', 'namespace', 'tenant-academy']);
      const objects = [...fixtures.kubernetes, ...fixtures['kubernetes-nodes']].filter((o) => ['KamajiControlPlane', 'Cluster', 'KubevirtMachineTemplate', 'MachineDeployment', 'EtcdCluster', 'DataStore'].includes(o.kind));
      for (const o of objects) if (o.kind !== 'DataStore') o.metadata.namespace = 'tenant-academy';
      const applied = await tab.kubectl(['apply', '--server-side', '-f', '-'], JSON.stringify({ apiVersion: 'v1', kind: 'List', items: objects }));
      if (applied.code) throw new Error(applied.stderr);
      const { tenantClusters } = await import('/src/engine/cozystack-kw/tenantk8s/controller.ts');
      for (let n = 0; n < 120 && !runtime; n++) { await new Promise((r) => setTimeout(r, 1000)); runtime = tenantClusters.get('tenant-academy/kubernetes-front')?.runtime; }
      if (!runtime) throw new Error('chart control plane did not start its tenant API');
    } else runtime = await createTenantRuntime();
    const startupMs = performance.now() - start;
    const vm = { metadata: { name: 'front-worker-00000' }, spec: { domain: { cpu: { cores: 2 }, memory: { guest: '4Gi' } } }, status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }] } };
    const timer = fixtures ? undefined : setInterval(() => reconcileWorkers(runtime.client, [vm]).catch(console.error), 1000);
    try {
      if (!fixtures) await reconcileWorkers(runtime.client, [vm]);
      const created = await runtime.kubectl(['create', 'deployment', 'web', '--image=nginx:1.27', '--replicas=2']);
      if (created.code) throw new Error(created.stderr);
      const rollout = await runtime.kubectl(['rollout', 'status', 'deployment/web', '--timeout=90s']);
      if (rollout.code) throw new Error(rollout.stderr);
      const management = await tab.kubectl(['get', 'deploy', 'web', '-o', 'json']);
      if (!management.code) throw new Error('tenant Deployment leaked into management API');
      const { CozyShell } = await import('/src/engine/cozystack-kw/shell.ts');
      const { splitArgs } = await import('/src/engine/kube-wasm/loader.ts');
      const { endpoints, clusterConfig } = await import('/src/engine/cozystack-kw/tenantk8s/contexts.ts');
      const { startFlux } = await import('/src/engine/cozystack-kw/gitops/flux.ts');
      let endpoint = [...endpoints.values()].find((e) => e.client === runtime.client || e.server.includes('kubernetes-front.'));
      if (!endpoint) { endpoint = { server: 'https://front.test.invalid', token: 'test-only', client: runtime.client, kubectl: runtime.kubectl }; endpoints.set(endpoint.server, endpoint); startFlux(endpoint, console.log); }
      const files = { 'front.kubeconfig': clusterConfig('front', endpoint.server, endpoint.token) };
      const shell = new CozyShell(tab, () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] }), splitArgs, { files: () => files });
      const command = async (line) => { const r = await shell.exec(line); if (r.exit) throw new Error(`${line}: ${r.out}`); return r.out; };
      await command('export KUBECONFIG=front.kubeconfig');
      await command('flux install --components=source-controller,kustomize-controller');
      await command('git clone http://git.lab/team.git');
      files['team/apps/web.yaml'] = JSON.stringify({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'web', namespace: 'default' }, spec: { replicas: 3, selector: { matchLabels: { app: 'web' } }, template: { metadata: { labels: { app: 'web' } }, spec: { containers: [{ name: 'nginx', image: 'nginx:1.27' }] } } } });
      files['team/apps/kustomization.yaml'] = 'resources: [web.yaml]\n';
      await command('git -C team add .'); await command('git -C team commit -m "Deploy frontend"'); await command('git -C team push');
      await command('flux create source git team --url=http://git.lab/team.git --branch=main --interval=1s');
      await command('flux create kustomization team --source=GitRepository/team --path=./apps --prune --interval=1s');
      await command('flux reconcile kustomization team --with-source');
      await command('kubectl scale deployment/web --replicas=1');
      await command('flux reconcile kustomization team --with-source');
      await command('kubectl rollout status deployment/web --timeout=90s');
      const drift = JSON.parse((await runtime.kubectl(['get', 'deployment', 'web', '-o', 'json'])).stdout);
      if (drift.spec.replicas !== 3) throw new Error('Flux failed to correct replica drift');
      const revision = await command('flux get kustomizations');
      await command('git -C team rm apps/web.yaml'); files['team/apps/kustomization.yaml'] = 'resources: []\n';
      await command('git -C team add .'); await command('git -C team commit -m "Remove frontend"'); await command('git -C team push');
      await command('flux reconcile kustomization team --with-source');
      const pruned = await runtime.kubectl(['get', 'deployment', 'web']);
      if (!pruned.code) throw new Error('Flux failed to prune frontend');
      const tenant = { stdout: JSON.stringify(drift) };

      // GitOps into the management API: a Kustomization whose kubeConfig.secretRef names the
      // tenant-admin kubeconfig of tenant academy creates a Cozystack app through cozystack-api.
      files['academy.kubeconfig'] = tab.managementKubeconfig;
      await command('kubectl create secret generic academy-kubeconfig -n flux-system --from-file=value=academy.kubeconfig');
      files['team/platform/pg.yaml'] = JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'flux-db', namespace: 'tenant-academy' }, spec: {} });
      files['team/platform/kustomization.yaml'] = 'resources: [pg.yaml]\n';
      await command('git -C team add .'); await command('git -C team commit -m "Add database"'); await command('git -C team push');
      await command('flux create kustomization academy --source=GitRepository/team --path=./platform --prune --interval=1s --kubeconfig-secret-ref=academy-kubeconfig');
      await command('flux reconcile kustomization academy --with-source');
      const remote = await tab.kubectl(['get', 'postgreses.apps.cozystack.io', 'flux-db', '-n', 'tenant-academy', '-o', 'json']);
      if (remote.code) throw new Error(`remote Kustomization did not create the Postgres app: ${remote.stderr}`);
      const remoteManager = JSON.parse(remote.stdout).metadata.managedFields?.map((m) => m.manager);
      const kustomizations = await command('flux get kustomizations');

      // What the operators wrote on the chart objects (fixtures only).
      let chart;
      if (fixtures) {
        const get = async (args) => { const r = await tab.kubectl([...args, '-n', 'tenant-academy', '-o', 'json']); return r.code ? { error: r.stderr } : JSON.parse(r.stdout); };
        const kcp = await get(['get', 'kamajicontrolplanes.controlplane.cluster.x-k8s.io', 'kubernetes-front']);
        const tcp = await get(['get', 'tenantcontrolplanes.kamaji.clastix.io', 'kubernetes-front']);
        const capi = await get(['get', 'clusters.cluster.x-k8s.io', 'kubernetes-front']);
        const machines = await get(['get', 'machines.cluster.x-k8s.io']);
        const etcd = await get(['get', 'etcdclusters.etcd-operator.cozystack.io']);
        const members = await get(['get', 'etcdmembers.etcd-operator.cozystack.io']);
        const secret = await get(['get', 'secret', 'kubernetes-front-admin-kubeconfig']);
        const cpPods = await tab.kubectl(['get', 'pods', '-n', 'tenant-academy', '-l', 'kamaji.clastix.io/name=kubernetes-front', '-o', 'jsonpath={.items[*].status.phase}']);
        // Learner path: tenantsecret -> base64 -d -> home file -> kubectl --kubeconfig.
        const admin = new CozyShell(tab, () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] }), splitArgs, { files: () => files });
        const saved = await admin.exec("kubectl get tenantsecret kubernetes-front-admin-kubeconfig -n tenant-academy -o jsonpath='{.data.super-admin\\.conf}' | base64 -d > front2.kubeconfig");
        const viaFile = saved.exit ? { error: saved.out } : (await admin.exec('kubectl --kubeconfig front2.kubeconfig get nodes')).out;
        chart = {
          kcp: kcp.status, tcp: tcp.status?.kubernetesResources?.version, cluster: capi.status,
          machines: machines.items?.map((m) => ({ name: m.metadata.name, phase: m.status?.phase, nodeRef: m.status?.nodeRef?.name })),
          etcd: etcd.items?.map((e) => ({ name: e.metadata.name, readyMembers: e.status?.readyMembers, conditions: e.status?.conditions?.map((c) => `${c.type}=${c.status} ${c.reason}`) })),
          etcdMembers: members.items?.map((m) => m.metadata.name),
          adminKubeconfigKeys: Object.keys(secret.data ?? {}), controlPlanePods: cpPods.stdout,
          tenantsecretToFile: viaFile,
        };
      }

      return { startupMs, chart, gitops: { driftCorrected: true, pruned: true, revision, remote: { created: true, managers: remoteManager, kustomizations } }, tenant: JSON.parse(tenant.stdout).status, managementIsolation: management.code !== 0, tenantMemory: await runtime.memory(), managementWasm: tab.loaded.kube.wasmMemoryBytes(), cozyWasm: tab.loaded.cozy.wasmMemoryBytes?.() };
    } finally { clearInterval(timer); globalThis.__e4runtime = runtime; }
  }, fixtures);
  result.baseline = { rendererRssKiB: baselineRssKiB, ...baselineWasm };
  result.rendererRssKiB = await rss();
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
