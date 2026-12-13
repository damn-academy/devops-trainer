// "Kubernetes in 90 minutes": the landing with what the session teaches and
// its plan, the old address, and (with E2E_CLOUDLAB=1 and RV64_PROXY set for
// the dev server) the lab itself: the intro, the command anatomy, the
// annotated manifest, the command popover, the drawer opened by cat, the help
// sections, a second terminal and the watch hint.
import { expect, test } from '@playwright/test';

const ID = 'kubernetes-in-90-minutes';

test('the landing lists what you learn and the plan of the 90 minutes', async ({ page }) => {
  await page.goto(`./?lang=en#/workshop/${ID}`);
  await expect(page.locator('h1')).toHaveText('Kubernetes in 90 minutes: namespaces, the reconcile loop, operators, autoscaling and GitOps');
  await expect(page.locator('.workshop-learn li')).toHaveCount(10);
  await expect(page.locator('.workshop-plan li')).toHaveCount(8);
  await expect(page.locator('.workshop-plan li').first()).toContainText('0–14');
});

test('the former workshop address opens the new one', async ({ page }) => {
  await page.goto('./?lang=en#/workshop/build-and-break-a-cloud');
  await expect(page).toHaveURL(new RegExp(`#/workshop/${ID}$`));
});

test.describe('the lab', () => {
  test.skip(!process.env.E2E_CLOUDLAB, 'set E2E_CLOUDLAB=1 and RV64_PROXY=https://damn.academy to boot kube.wasm');
  test.setTimeout(240_000);

  test('explains commands and files, opens terminals and shows the watch hint', async ({ page }) => {
    await page.goto(`./?lang=en#/workshop/${ID}/run`);
    await page.locator('.cl-start').click();
    await expect(page.locator('.cl-part-title')).toHaveText('Introduction: what you will learn and how the 90 minutes go', { timeout: 120_000 });
    await expect(page.locator('.cl-cmd-lab').first()).toBeVisible();

    await page.locator('.cl-part-tab', { hasText: '1' }).first().click();
    await expect(page.locator('.cl-part-title')).toHaveText(/^1\. /);
    // The command anatomy: a token explains itself.
    const anatomy = page.locator('.ws-anatomy');
    await anatomy.locator('.ws-an-tok').nth(1).click();
    await expect(anatomy.locator('.ws-an-note')).toContainText(/get|action/i);
    // The popover of a command in the text.
    await page.locator('.cl-prose .cl-cmd', { hasText: 'kubectl get nodes' }).first().focus();
    await expect(page.locator('.ws-pop')).toBeVisible();
    await expect(page.locator('.ws-pop dt')).toHaveText(['kubectl', 'get', 'nodes']);
    // The annotated manifest: a line opens its note.
    const mf = page.locator('.ws-manifest').first();
    await mf.locator('summary').click();
    await mf.locator('.ws-mf-line').nth(1).click();
    await expect(mf.locator('.ws-mf-note:not([hidden])')).toHaveCount(1);

    // The terminal: cat opens the drawer, help shows both sections.
    const term = page.locator('.cl-pane').first();
    await term.click();
    await page.keyboard.type('cat hello.yaml\n');
    await expect(page.locator('.cl-drawer')).toContainText('hello.yaml, line by line');
    // help is longer than the terminal, so check both section titles through grep.
    await page.keyboard.type('help | grep "^(Real tools|Lab commands)"\n');
    await expect(term.locator('.xterm-rows')).toContainText('Real tools');
    await expect(term.locator('.xterm-rows')).toContainText('Lab commands');
    await page.keyboard.type('help | grep "real life"\n');
    await expect(term.locator('.xterm-rows')).toContainText('real life: kubectl delete namespace duckeats');

    // A second terminal and the watch hint.
    await page.locator('.cl-new-term').click();
    await expect(page.locator('.cl-panes')).toHaveAttribute('data-count', '2');
    await page.keyboard.type('kubectl get pods -o wide -w\n');
    const second = page.locator('.cl-pane').nth(1);
    await expect(second.locator('.cl-pane-hint')).toBeVisible();
    await page.keyboard.press('Control+C');
    await expect(second.locator('.cl-pane-hint')).toBeHidden();
  });
});
