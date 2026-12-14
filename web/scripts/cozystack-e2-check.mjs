#!/usr/bin/env node
// E2 browser acceptance against the real bundled Cozystack 1.8.0 console.
// Run only in the workshop pod; start Vite with cozystack-lab.vite.config.ts.
// node scripts/cozystack-e2-check.mjs --url http://127.0.0.1:5182/ --shots /w/e2/browser-e2
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { chromium, expect as baseExpect } from '@playwright/test';
const expect = baseExpect.configure({ timeout: 60_000 });
const { values } = parseArgs({ options: { url: { type: 'string', default: 'http://127.0.0.1:5182/' }, shots: { type: 'string', default: '/w/e2/browser-e2' } } });
fs.mkdirSync(values.shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096'] });
const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const page = await context.newPage();
page.setDefaultTimeout(90_000);
const logs = [];
const t0 = Date.now();
const step = (text) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${text}`);
page.on('console', (m) => { if (m.type() === 'error' || /cozystack-kw/.test(m.text())) logs.push(`${m.type()}: ${m.text().slice(0, 500)}`); });
page.on('pageerror', (e) => logs.push(`pageerror: ${String(e)}`));
const shot = (name) => page.screenshot({ path: path.join(values.shots, `${name}.png`) });
const request = (url, body) => page.evaluate(async ({ url, body }) => {
  const response = await window.__cozystackKw.fetch(url, body === undefined ? {} : { method: 'POST', headers: [['Content-Type', 'application/json']], body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}, { url, body });
try {
  await page.goto(new URL('#/lesson/cozystack-fundamentals.lab-first-look', values.url).href);
  await page.locator('.ckl-card button.btn.primary').click();
  await page.locator('.ckl-overlay .ckl-stage').waitFor({ timeout: 300_000 });
  await page.waitForFunction(() => !!window.__cozystackKw, null, { timeout: 120_000 });
  step('lab booted at 1366x768');
  const tenant = await request('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants', {
    apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'academy', namespace: 'tenant-root' },
    spec: { resourceQuotas: { cpu: '8', memory: '16Gi', storage: '60Gi' } },
  });
  assert.equal(tenant.status, 201, JSON.stringify(tenant.body));
  await expect.poll(async () => (await request('/apis/core.cozystack.io/v1alpha1/tenantnamespaces/tenant-academy')).status, { timeout: 120_000 }).toBe(200);
  const postgres = await request('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses', {
    apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'orders', namespace: 'tenant-academy' },
    spec: { replicas: 1, size: '1Gi', users: { web: {} } },
  });
  assert.equal(postgres.status, 201, JSON.stringify(postgres.body));
  await expect.poll(async () => (await request('/apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web')).body.status?.password?.origin, { timeout: 180_000 }).toBe('NotIssued');
  await expect.poll(async () => (await request('/api/v1/namespaces/tenant-academy/pods')).body.items?.some((p) => p.metadata.name === 'postgres-orders-1' && p.status?.phase === 'Running'), { timeout: 180_000 }).toBe(true);
  step('Postgres orders ready; web account NotIssued');
  await page.locator('.ckl-who select').selectOption('academy-admin');
  await page.locator('.ckl-tab[data-panel="console"]').click();
  const frame = page.frameLocator('.ckl-console iframe');
  await frame.getByRole('link', { name: 'Console', exact: true }).click();
  await frame.locator('a[href$="/postgreses/orders"]').click();
  await frame.getByRole('link', { name: 'Credentials', exact: true }).click();
  await expect(frame.getByRole('button', { name: 'Generate password for web', exact: true })).toBeVisible();
  await shot('01-credentials-not-issued');
  const mint = async () => {
    await frame.getByRole('button', { name: 'Generate password for web', exact: true }).click();
    await frame.getByRole('dialog').getByRole('button', { name: 'Generate password', exact: true }).click();
    const value = frame.getByTestId('minted-password');
    await expect(value).toBeVisible();
    const password = await value.textContent();
    assert.match(password, /^[A-Za-z0-9]{32}$/);
    await frame.getByRole('button', { name: 'I have saved it, close', exact: true }).click();
    return password;
  };
  const first = await mint();
  await expect(frame.getByRole('button', { name: 'Revoke password for web', exact: true })).toBeVisible();
  step('real Credentials UI minted password');
  await frame.getByRole('button', { name: 'Revoke password for web', exact: true }).click();
  await frame.getByRole('dialog').getByRole('button', { name: 'Revoke', exact: true }).click();
  await expect.poll(async () => (await request('/apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web')).body.status?.password?.origin).toBe('Revoked');
  await expect(frame.getByRole('button', { name: 'Revoke password for web', exact: true })).toHaveCount(0);
  await shot('02-credentials-revoked');
  const second = await mint();
  assert.notEqual(second, first);
  step('real Credentials UI revoked and reminted a different password');
  await frame.getByRole('link', { name: 'Logs', exact: true }).last().click();
  await expect(frame.getByLabel('LogsQL filter')).toBeVisible();
  await expect(frame.getByText('database system is ready to accept connections', { exact: false })).toBeVisible();
  await shot('03-console-postgres-logs');
  step('real console Logs tab contains PostgreSQL startup logs');
  await page.locator('.ckl-tab[data-panel="monitoring"]').click();
  const monitoring = page.locator('.ckl-monitoring');
  await expect(monitoring.locator('.ckl-metric-card').filter({ hasText: 'postgres-orders-1' })).toBeVisible();
  await expect(monitoring.locator('svg').first()).toBeVisible();
  await expect(monitoring).not.toContainText('cozy-system');
  assert.equal(await monitoring.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, 'monitoring panel overflows horizontally');
  await shot('04-monitoring-1366');
  await page.setViewportSize({ width: 900, height: 768 });
  await monitoring.scrollIntoViewIfNeeded();
  await expect(monitoring.locator('svg').first()).toBeInViewport();
  assert.equal(await monitoring.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, 'narrow monitoring panel overflows horizontally');
  await shot('05-monitoring-900');
  step('tenant monitoring charts visible at 1366x768 and 900x768 without horizontal overflow');
  fs.writeFileSync(path.join(values.shots, 'browser.log'), logs.join('\n'));
  console.log('OK E2 browser acceptance');
} catch (e) {
  await shot('failed').catch(() => {});
  fs.writeFileSync(path.join(values.shots, 'browser.log'), logs.join('\n'));
  console.error('FAILED', e);
  console.error('FRAME TEXT', await page.locator('.ckl-console iframe').evaluate((el) => el.contentDocument?.body?.innerText).catch(() => 'unavailable'));
  console.error('PAGE LOG', logs.slice(-25).join('\n'));
  process.exitCode = 1;
} finally { await browser.close(); }
