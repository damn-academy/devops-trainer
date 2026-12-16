#!/usr/bin/env node
// E5 real-browser acceptance: platform API -> v86 serial login -> Linux
// filesystem/disks -> guest HTTP over Ethernet -> migration -> stop/restart.
// Run in the work pod, with the existing site's /v86 assets proxied by Vite:
// node scripts/cozystack-vm-check.mjs --url http://127.0.0.1:5185/ --shots /w/e5/shots
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const { values } = parseArgs({ options: { url: { type: 'string', default: 'http://127.0.0.1:5185/' }, shots: { type: 'string', default: '' } } });
if (values.shots) fs.mkdirSync(values.shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096', '--remote-debugging-port=9185'] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
const logs = [];
page.on('pageerror', (e) => logs.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') { logs.push(m.text()); console.log('PAGE ERROR', m.text().slice(0, 300)); } });
const t0 = Date.now();
const statusTimer = setInterval(() => { void page.evaluate(async () => {
  if (!globalThis.e5?.line) return document.querySelector('.ckw-status')?.textContent;
  const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
  return JSON.stringify({ guest: guestFacts('tenant-academy', 'vm-instance-billing'), serial: e5.output.slice(-500) });
}).then((s) => console.log('STATUS', s)).catch(() => {}); }, 20000);
const step = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s ${s}`);
const shot = async (name) => { if (values.shots) await page.screenshot({ path: path.join(values.shots, `${name}.png`) }); };
const wait = async (fn, label, timeout = 300_000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.evaluate(fn)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Timed out: ${label}`);
};
const memorySnapshot = async () => {
  const cdp = await browser.newBrowserCDPSession();
  const processInfo = await cdp.send('SystemInfo.getProcessInfo');
  await cdp.detach();
  const renderers = [];
  for (const p of processInfo.processInfo.filter((p) => p.type === 'renderer')) {
    try {
      const status = fs.readFileSync(`/proc/${p.id}/status`, 'utf8');
      renderers.push({ pid: p.id, rssMiB: Math.round(Number(/VmRSS:\s+(\d+)/.exec(status)?.[1] ?? 0) / 1024) });
    } catch { /* Process may have exited. */ }
  }
  return { renderers, ...(await page.evaluate(() => ({ usedJSHeapMiB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), totalJSHeapMiB: Math.round((performance.memory?.totalJSHeapSize ?? 0) / 1048576) }))) };
};
try {
  // Use the pod's published platform binaries; only the existing Linux image
  // needs the remote asset proxy. This avoids downloading kube.wasm twice.
  await page.route('**/rv64/node/node.json', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto(new URL('#/sandbox/cozystack', values.url).href);
  step('sandbox page opened');
  await page.locator('.sb-controls button.btn.primary').click();
  step('sandbox Start clicked');
  await wait(() => !!globalThis.__cozystackTab, 'platform ready', 300_000);
  step('platform booted');
  await page.evaluate(async () => {
    const tab = globalThis.__cozystackTab;
    const { IDENTITIES } = await import('/src/engine/cozystack-kw/platform.ts');
    const { consoleHost } = await import('/src/engine/cozystack-kw/console.ts');
    const { newRecorder } = await import('/src/engine/cozystack-kw/record.ts');
    const record = newRecorder();
    const identity = () => IDENTITIES.find((i) => i.id === 'platform-admin');
    const { CozyShell } = await import('/src/engine/cozystack-kw/shell.ts');
    const { splitArgs } = await import('/src/engine/kube-wasm/loader.ts');
    const create = async (path, body) => {
      for (let i = 0; ; i++) {
        try { return await tab.client.create(path, body); }
        catch (e) {
          if (i >= 20 || e.status !== 404 || !/namespaces/.test(e.body)) throw e;
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    };
    globalThis.e5 = { tab, create, record, host: consoleHost(tab, identity, record), shell: new CozyShell(tab, identity, splitArgs, { record }), output: '' };
    await tab.client.create('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants', {
      apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'academy', namespace: 'tenant-root' }, spec: {},
    });
  });
  await wait(async () => {
    const tenant = await e5.tab.client.getOr('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants/academy');
    return tenant?.status?.conditions?.some((c) => c.type === 'Ready' && c.status === 'True');
  }, 'tenant Ready');
  await page.evaluate(async () => {
    const base = '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/';
    for (const [name, spec] of [['system', { storage: '20Gi', source: { image: { name: 'ubuntu-24.04' } } }], ['data', { storage: '3Gi' }]]) {
      await e5.create(`${base}vmdisks`, { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMDisk', metadata: { name, namespace: 'tenant-academy' }, spec: { storageClass: 'replicated', ...spec } });
    }
    await e5.create(`${base}vminstances`, { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMInstance', metadata: { name: 'billing', namespace: 'tenant-academy' }, spec: {
      runStrategy: 'Always', instanceType: 'u1.small', instanceProfile: 'ubuntu', disks: [{ name: 'system' }, { name: 'data', bus: 'sata' }],
      external: true, externalPorts: [8080], cloudInitSeed: 'e5-browser',
      cloudInit: '#cloud-config\nusers:\n  - name: learner\n    plain_text_passwd: lab-password\n    lock_passwd: false\nwrite_files:\n  - path: /srv/index.html\n    content: hello-from-billing\n  - path: /tmp/e5-configured\n    content: cloud-init-ok\nruncmd:\n  - [sh, -c, "echo ran > /tmp/e5-runcmd"]\n',
    } });
  });
  await wait(async () => (await e5.tab.client.getOr('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing'))?.status?.phase === 'Running', 'VMI Running');
  step('image and data disk ready, VMI Running');
  console.log('MEMORY_BEFORE_GUEST', JSON.stringify(await memorySnapshot()));
  // Exercise the published iframe's actual WebSocket shim as well as virtctl's
  // host adapter. Both sessions attach to the same running Linux guest.
  const consoleFrame = page.frames().find((f) => f.url().includes('/cozystack-kw/console/'));
  assert.ok(consoleFrame, 'Published console iframe exists');
  await consoleFrame.evaluate(async () => {
    globalThis.e5shim = { out: '' };
    const socket = e5shim.socket = new WebSocket(`wss://${location.host}/apis/subresources.kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing/console`, 'plain.kubevirt.io');
    socket.binaryType = 'arraybuffer';
    socket.onmessage = (e) => { e5shim.out += new TextDecoder().decode(e.data); };
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onclose = (e) => reject(new Error(e.reason)); });
  });
  await page.evaluate(async () => {
    const line = await e5.host.serial('tenant-academy', 'vm-instance-billing');
    if (typeof line === 'string') throw new Error(line);
    e5.line = line;
    e5.output += line.start?.() ?? '';
    line.onOutput((s) => { e5.output += s; });
    line.key('\r');
  });
  await wait(async () => {
    const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
    return guestFacts('tenant-academy', 'vm-instance-billing').backend === 'v86' && /login:/.test(e5.output);
  }, 'real Linux login prompt', 600_000);
  assert.doesNotMatch(await page.evaluate(() => e5.output), /fallback|assets.*unavailable/i);
  await page.evaluate(() => { e5.output = ''; e5.line.key('learner\r'); });
  await wait(() => /Password:/.test(e5.output), 'password prompt');
  await page.evaluate(() => { e5.output = ''; e5.line.key('lab-password\r'); });
  await wait(async () => {
    const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
    return guestFacts('tenant-academy', 'vm-instance-billing').loggedIn;
  }, 'successful Linux login');
  step('learner logged into real Linux');
  console.log('MEMORY_WITH_GUEST', JSON.stringify(await memorySnapshot()));
  await page.evaluate(() => { e5.output = ''; e5.line.key("cat /tmp/e5-configured /tmp/e5-runcmd; lsblk -b -o NAME,SIZE; echo E5_CHECK_DONE\r"); });
  await wait(() => /cloud-init-ok/.test(e5.output) && /ran/.test(e5.output) && /21474836480/.test(e5.output) && /3221225472/.test(e5.output), 'cloud-init and disk sizes');
  console.log('GUEST CHECK\n' + await page.evaluate(() => e5.output));
  step('cloud-init user/files/runcmd and two disk sizes verified');
  await consoleFrame.evaluate(() => e5shim.socket.send('echo E5_SHIM_OK\r'));
  await wait(() => /(?:^|[\r\n])E5_SHIM_OK[\r\n]/.test(document.querySelector('iframe').contentWindow.e5shim.out), 'published console WebSocket command and streamed response');
  await consoleFrame.evaluate(() => e5shim.socket.close());
  step('published console shim sends commands and streams guest output');
  await page.evaluate(() => { e5.output = ''; e5.line.key('echo keep-this > /home/learner/survives; cat /proc/sys/kernel/random/boot_id\r'); });
  await wait(() => /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(e5.output), 'first guest boot ID');
  const bootId = await page.evaluate(() => e5.output.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)[0]);
  await page.evaluate(() => {
    const config = 'error_log /tmp/e5-nginx-error.log; pid /tmp/e5-nginx.pid; events {} http { access_log off; client_body_temp_path /tmp/e5-body; proxy_temp_path /tmp/e5-proxy; fastcgi_temp_path /tmp/e5-fastcgi; uwsgi_temp_path /tmp/e5-uwsgi; scgi_temp_path /tmp/e5-scgi; server { listen 8080; root /srv; } }';
    e5.output = '';
    e5.line.key(`printf '%s\\n' '${config}' > /home/learner/nginx.conf; /usr/sbin/nginx -e stderr -p /tmp/ -c /home/learner/nginx.conf\r`);
  });
  await wait(async () => {
    const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
    return guestFacts('tenant-academy', 'vm-instance-billing').listeningPorts.includes(8080);
  }, 'guest HTTP listener');
  const fetchGuest = async () => page.evaluate(async () => {
    const vmi = await e5.tab.client.get('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing');
    const ip = vmi.status.interfaces[0].ipAddress;
    let out = '';
    const io = { out: (s) => { out += s; }, err: (s) => { out += s; }, clear() {}, signal: new AbortController().signal, cols: 120, rows: 30 };
    const code = await e5.shell.run(`curl -sS http://${ip}:8080/`, io);
    return { code, body: out };
  });
  const first = await fetchGuest();
  assert.equal(first.code, 0, first.body);
  assert.match(first.body, /hello-from-billing/);
  step('HTTP reached the guest through its network adapter');
  // E2's MetalLB model (net/controller.ts) assigns the address from the
  // cozystack pool; vm/runtime.ts routes it to the guest's port.
  await wait(async () => {
    const svc = await e5.tab.client.get('/api/v1/namespaces/tenant-academy/services/vm-instance-billing');
    const ip = svc.status?.loadBalancer?.ingress?.[0]?.ip;
    if (!ip) return false;
    const { findRoute } = await import('/src/engine/cozystack-kw/net/routes.ts');
    e5.lb = ip;
    return !!findRoute(ip, ip, 8080)?.http;
  }, 'external VM route');
  const external = await page.evaluate(async () => {
    const run = async (port) => {
      let out = '';
      const io = { out: (s) => { out += s; }, err: (s) => { out += s; }, clear() {}, signal: new AbortController().signal, cols: 120, rows: 30 };
      return { code: await e5.shell.run(`curl -sS http://${e5.lb}:${port}/`, io), out };
    };
    return { allowed: await run(8080), closed: await run(8081) };
  });
  assert.equal(external.allowed.code, 0, external.allowed.out);
  assert.match(external.allowed.out, /hello-from-billing/);
  assert.equal(external.closed.code, 7);
  step(`external port 8080 at ${await page.evaluate(() => e5.lb)} reaches the guest; unpublished port 8081 fails`);
  // Open the real Console tab and type through its xterm, not just its host API.
  await consoleFrame.evaluate(() => localStorage.setItem('cozystack-ui:selected-tenant', 'academy'));
  await consoleFrame.goto(new URL('/cozystack-kw/console/index.html', values.url).href);
  await consoleFrame.evaluate(() => { history.pushState(null, '', '/cozystack-kw/console/console/vminstances/billing/serial'); dispatchEvent(new PopStateEvent('popstate')); });
  await consoleFrame.locator('.xterm-helper-textarea').waitFor({ timeout: 60000 });
  await consoleFrame.locator('.xterm-helper-textarea').focus();
  await page.keyboard.type('echo E5_UI_OK');
  await page.keyboard.press('Enter');
  await wait(() => [...document.querySelector('iframe').contentDocument.querySelectorAll('.xterm-rows > div')].some((row) => row.textContent.trim() === 'E5_UI_OK'), 'real Console tab command response');
  step('real Console tab xterm command returned the Linux response');
  await shot('guest-service');
  await page.evaluate(async () => {
    const vmi = await e5.tab.client.get('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing');
    e5.uid = vmi.metadata.uid; e5.node = vmi.status.nodeName;
    const result = await e5.tab.kubectl(['cordon', e5.node]);
    if (result.code) throw new Error(result.stderr);
  });
  await wait(async () => {
    const v = await e5.tab.client.get('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing');
    return v.metadata.uid === e5.uid && v.status.nodeName !== e5.node && v.status.migrationState?.completed;
  }, 'live migration');
  assert.match((await fetchGuest()).body, /hello-from-billing/);
  step('HTTP service survived live migration with the same VMI');
  await page.evaluate(async () => {
    await e5.tab.kubectl(['uncordon', e5.node]);
    const app = '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/vminstances/billing';
    const vm = await e5.tab.client.get(app);
    await e5.tab.client.merge(app, { spec: { cloudInitSeed: 'e5-browser-next-seed', cloudInit: vm.spec.cloudInit.replace('cloud-init-ok', 'cloud-init-new-seed'), sshKeys: ['ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINdamAGCsQq31Uv+08lkBzoO4XLz2qYjJa8CGmj3B1Ea learner'] } });
  });
  await wait(async () => (await e5.tab.client.get('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachines/vm-instance-billing')).status?.conditions?.some((c) => c.type === 'RestartRequired' && c.status === 'True'), 'new cloud-init seed requires restart');
  await page.evaluate(async () => {
    await e5.tab.client.merge('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/vminstances/billing', { spec: { runStrategy: 'Halted' } });
  });
  await wait(async () => !(await e5.tab.client.getOr('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing')), 'VM stopped');
  await wait(async () => {
    const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
    return guestFacts('tenant-academy', 'vm-instance-billing').backend === 'stopped';
  }, 'guest worker stopped');
  await page.evaluate(async () => {
    await e5.tab.client.merge('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/vminstances/billing', { spec: { runStrategy: 'Always' } });
  });
  await wait(async () => {
    const v = await e5.tab.client.getOr('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing');
    return v?.status?.phase === 'Running' && v.metadata.uid !== e5.uid;
  }, 'VM restarted');
  await page.evaluate(async () => {
    e5.line.close?.(); e5.output = '';
    const line = await e5.host.serial('tenant-academy', 'vm-instance-billing');
    if (typeof line === 'string') throw new Error(line);
    e5.line = line;
    line.onOutput((s) => { e5.output += s; });
    e5.output += line.start?.() ?? '';
    line.key('\r');
  });
  await wait(() => /login:/.test(e5.output), 'rebooted guest login', 600_000);
  step('restart boots a new guest to the login prompt');
  await page.evaluate(() => { e5.output = ''; e5.line.key('learner\r'); });
  await wait(() => /Password:/.test(e5.output), 'restarted guest password prompt');
  await page.evaluate(() => { e5.output = ''; e5.line.key('lab-password\r'); });
  await wait(async () => {
    const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
    return guestFacts('tenant-academy', 'vm-instance-billing').loggedIn;
  }, 'restarted guest login');
  await page.evaluate(() => { e5.output = ''; e5.line.key('cat /home/learner/survives /tmp/e5-configured /home/learner/.ssh/authorized_keys /proc/sys/kernel/random/boot_id\r'); });
  await wait(() => /keep-this/.test(e5.output) && /cloud-init-new-seed/.test(e5.output) && e5.output.includes('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINdamAGCsQq31Uv+08lkBzoO4XLz2qYjJa8CGmj3B1Ea learner') && /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(e5.output), 'guest files survived restart');
  const rebootId = await page.evaluate(() => e5.output.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)[0]);
  assert.notEqual(rebootId, bootId, 'Restart must boot a new kernel, not resume its old execution');
  step('learner file persisted, new cloud-init seed applied, SSH key installed, kernel boot ID changed');
  await page.evaluate(() => { e5.output = ''; e5.line.key('/usr/sbin/nginx -e stderr -p /tmp/ -c /home/learner/nginx.conf\r'); });
  await wait(async () => {
    const { guestFacts } = await import('/src/engine/cozystack-kw/vm/runtime.ts');
    return guestFacts('tenant-academy', 'vm-instance-billing').listeningPorts.includes(8080);
  }, 'HTTP listener after restart');
  const afterRestart = await fetchGuest();
  if (afterRestart.code !== 0) {
    const diag = await page.evaluate(async () => {
      const vmi = await e5.tab.client.get('/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances/vm-instance-billing');
      const { allRoutes } = await import('/src/engine/cozystack-kw/net/routes.ts');
      let out = '';
      const io = { out: (s) => { out += s; }, err: (s) => { out += s; }, clear() {}, signal: new AbortController().signal, cols: 120, rows: 30 };
      const code = await e5.shell.run(`curl -v http://${vmi.status.interfaces[0].ipAddress}:8080/`, io);
      e5.output = '';
      e5.line.key('ip -4 addr show eth0; ip link show eth0; ip route\r');
      await new Promise((r) => setTimeout(r, 3000));
      return { vmiInterfaces: vmi.status.interfaces, routes: allRoutes().filter((r) => r.id.startsWith('vm:')).map((r) => r.id), curl: { code, out }, guest: e5.output };
    });
    console.error('RESTART DIAG ' + JSON.stringify(diag, null, 1));
  }
  assert.equal(afterRestart.code, 0, afterRestart.body);
  assert.match(afterRestart.body, /hello-from-billing/);
  step('HTTP reaches the restarted guest at its current VMI address');
  console.log('OK');
} catch (error) {
  await shot('failed').catch(() => {});
  console.error('FAILED', error);
  console.error('PAGE LOG\n' + logs.slice(-50).join('\n'));
  console.error('STATUS ' + await page.locator('.ckw-status').textContent().catch(() => ''));
  console.error('BODY ' + await page.locator('body').innerText().catch(() => ''));
  console.error('SERIAL\n' + await page.evaluate(() => globalThis.e5?.output ?? '').catch(() => ''));
  process.exitCode = 1;
} finally { clearInterval(statusTimer); await browser.close(); }
