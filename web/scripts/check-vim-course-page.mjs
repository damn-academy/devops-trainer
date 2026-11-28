// The labs and module exams of the Vim course in headless Chromium, as a
// learner uses them: keys typed into the terminal of the real lab-editors
// machine, a wrong solution first (the goal must stay open), then a right
// one (the goal must turn green). Run it on a build host with the lab
// images in public/v86:
//
//   node scripts/check-vim-course-page.mjs [lesson-or-exam-id ...]
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const D = '/srv/train/vim';
const n = (k, times) => k.repeat(times);
// Each step: [keys] types; ['done', id] or ['open', id] checks a goal; ['shell', cmd] runs after leaving the editor.
const LABS = {
  'vim.which': [
    [`vim ${D}/why.txt<CR>`, 6000], ['open', 'clean'], ['jjlrx'], ['open', 'clipboard'], ['u'], ['gg0jlrx'], ['done', 'clipboard'],
    [':q!<CR>', 5000], ['vim --clean<CR>', 6000], ['done', 'clean'], [':q!<CR>'],
    [`nvim<CR>`, 6000], [":call writefile([has('clipboard')], '/tmp/hc')<CR>:q!<CR>"], ['echo has-clipboard=$(cat /tmp/hc)<CR>'], ['screen', 'has-clipboard='],
  ],
  'vim.help': [
    ['vim<CR>', 6000], [':help CTRL-W<CR>'], ['open', 'tag'], [':help i_CTRL-W<CR>'], ['tutor'], ['done', 'tag'],
    [':helpgrep upper case<CR>', 4000], ['open', 'helpgrep'], [':copen<CR>'], ['done', 'helpgrep'],
    [':set smartcase<CR>'], ['open', 'docfind'], [':set ignorecase<CR>'], ['done', 'docfind'],
  ],
  // The same lesson in Neovim (its help comes from the neovim-doc package).
  'vim.help@nvim': [
    ['nvim<CR>', 8000], [':help CTRL-W<CR>'], ['open', 'tag'], [':help i_CTRL-W<CR>'], ['done', 'tag'],
    [':helpgrep upper case<CR>', 4000], ['open', 'helpgrep'], [':copen<CR>'], ['done', 'helpgrep'],
    [':set smartcase<CR>'], ['open', 'docfind'], [':set ignorecase<CR>'], ['done', 'docfind'],
  ],
  'vim.grammar': [
    [`vim ${D}/grammar.conf<CR>`, 6000], ['jwwcwnginx:1.29<Esc>'], ['open', 'image'], ['u'], ['cWnginx:1.29<Esc>'], ['done', 'image'],
    ['j0Wd2w'], ['open', 'restart'], ['u'], ['d2W'], ['done', 'restart'],
    ['j0gU$'], ['open', 'upper'], ['u'], ['0gUw'], ['done', 'upper'],
  ],
  'vim.line-motions': [
    [`vim ${D}/timeouts.json<CR>`, 6000], ['2j0f";:DtDone<CR>'], ['open', 'quote'], ['03f":DtDone<CR>'], ['done', 'quote'],
    ['j0f,df]'], ['open', 'backoff'], ['u'], ['0f,dt]'], ['done', 'backoff'],
    ['gg%:DtDone<CR>'], ['done', 'brace'],
  ],
  // In Neovim: the same goals, the other editor.
  'vim.text-objects': [
    [`nvim ${D}/report.html<CR>`, 8000], ['ca"report<Esc>'], ['open', 'class'], ['u'], ['0ci"report<Esc>'], ['done', 'class'],
    ['j0f>f>cat1<Esc>'], ['open', 'cells'], ['u'], ['0f>f>cit1<Esc>f>f>f>cit2<Esc>f>f>f>cit3<Esc>f>f>f>cit4<Esc>f>f>f>cit5<Esc>'], ['done', 'cells'],
    ['2j0f{lci{rows<Esc>'], ['open', 'args'], ['u'], ['0f{lci(rows<Esc>'], ['done', 'args'],
  ],
  'vim.dot': [
    [`vim ${D}/handlers.js<CR>`, 6000], ['A;<Esc>'], ['open', 'returns'], ['u'], [`/return<CR>A;<Esc>${n('n.', 19)}`, 4000], ['done', 'returns'],
    [`:w<CR>:e ${D}/rotate.sh<CR>`], [':%s/tmp/work/g<CR>'], ['open', 'cgn'], ['u'], ['gg0*cgnwork<Esc>.....'], ['done', 'cgn'],
  ],
  'vim.visual': [
    [`vim ${D}/ports.txt<CR>`, 6000], ['jf8<C-v>2j3lc9090<Esc>'], ['open', 'column'], ['u'], ['gg0jf8<C-v>3j3lc9090<Esc>'], ['done', 'column'],
    [`:w<CR>:e ${D}/hosts.txt<CR>`], ['<C-v>3jA.lab<Esc>'], ['open', 'append'], ['u'], ['gg0<C-v>3j$A.lab<Esc>'], ['done', 'append'],
    [`:w<CR>:e ${D}/old.conf<CR>`], ['j<C-v>3jI# <Esc>'], ['done', 'comment'],
  ],
  'vim.undo': [
    [`vim ${D}/draft.txt<CR>`, 6000], ['2jdap'], ['open', 'branch'], ['u/tpyo<CR>ciwtypo<Esc>'], ['open', 'branch'], ['g-'], ['done', 'branch'],
    [':q!<CR>', 5000], [`nvim ${D}/report.txt<CR>`, 8000], [':earlier 1f<CR>'], ['open', 'earlier'], [':earlier 1f<CR>'], ['done', 'earlier'],
  ],
};
const EXAMS = {
  'vim.exam.m0': [
    [`vim /srv/exam/m0/crypt.txt<CR>`, 6000], ['jlrx'], ['ok', 'feature'], ['nok', 'docfind'], [':set list<CR>'], ['ok', 'docfind'], [':help c_CTRL-R<CR>'], ['ok', 'helpkey'],
  ],
  'vim.exam.m0@nvim': [
    [`nvim /srv/exam/m0/crypt.txt<CR>`, 8000], ['jjlrx'], ['ok', 'feature'], ['nok', 'docfind'], [':set list<CR>'], ['ok', 'docfind'], [':help c_CTRL-R<CR>'], ['ok', 'helpkey'],
  ],
  'vim.exam.m1': [
    [`vim /srv/exam/m1/deploy.yaml<CR>`, 6000], ["3j0f'ci'orders-api<Esc>G0f\"ci\"registry.lab/shop/api:2.4.0<Esc>:w<CR>"], ['ok', 'yaml'],
    [`:e /srv/exam/m1/regions.sql<CR>`], [`jA,<Esc>${n('j.', 10)}:w<CR>`, 3000], ['ok', 'dot'],
    [`:e /srv/exam/m1/backup.sh<CR>`], ['gg0*cgnconf<Esc>.....:w<CR>'], ['ok', 'cgn'],
    [`:e /srv/exam/m1/inventory.yaml<CR>`], ['j<C-v>5jI  - <Esc>:w<CR>'], ['ok', 'block'],
    [`:e /srv/exam/m1/changelog.txt<CR>`], ['nok', 'undo'], [':earlier 2f<CR>'], ['ok', 'undo'],
  ],
};

const only = process.argv.slice(2);
const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
let browser;
let bad = 0;
const log = (o) => console.log(JSON.stringify(o));
try {
  await server.listen();
  browser = await chromium.launch({ headless: true });
  for (const [id, steps] of [...Object.entries(LABS), ...Object.entries(EXAMS)]) {
    if (only.length && !only.includes(id)) continue;
    const exam = id in EXAMS;
    const page = await (await browser.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
    page.on('pageerror', (e) => console.error(id, e.message));
    const t0 = Date.now();
    await page.goto(`${server.resolvedUrls.local[0]}#/${exam ? 'exam' : 'lesson'}/${id.split('@')[0]}`);
    if (exam) await page.locator('.ex2 button.btn.ghost').first().click();
    const lab = page.locator('.ed-lab').first();
    await lab.scrollIntoViewIfNeeded();
    const start = lab.locator('.v86-offer button.btn.primary');
    if (await start.waitFor({ timeout: 20000 }).then(() => true, () => false)) await start.click();
    await lab.locator('.rl-actions button:first-child:not([disabled])').waitFor({ timeout: 240000 });
    await lab.locator('.xterm').waitFor({ timeout: 60000 });
    await page.waitForTimeout(3000);
    log({ id, step: 'ready', ms: Date.now() - t0 });
    const term = lab.locator('.xterm-helper-textarea');
    const send = async (keys) => {
      for (const part of keys.split(/(<[^<>]+>)/).filter(Boolean)) {
        await term.focus();
        if (part === '<CR>') await page.keyboard.press('Enter');
        else if (part === '<Esc>') await page.keyboard.press('Escape');
        else if (part === '<C-v>') await lab.locator('.ed-key', { hasText: 'C-v' }).first().click();
        else await page.keyboard.type(part, { delay: 50 });
        await page.waitForTimeout(150);
      }
    };
    const goal = (g) => lab.locator(`li.goal.done[data-task="${g}"]`);
    for (const step of steps) {
      const [a, b] = step;
      if (a === 'done') {
        const ok = await goal(b).waitFor({ timeout: 45000 }).then(() => true, () => false);
        if (!ok) bad++;
        log({ id, goal: b, expect: 'done', ok, say: ok ? undefined : (await lab.locator('.lab-status').textContent())?.trim() });
      } else if (a === 'open?') {
        log({ id, goal: b, doneYet: !!(await lab.locator(`li.goal.done[data-task="${b}"]`).count()) });
      } else if (a === 'open') {
        await page.waitForTimeout(5000);
        const ok = !(await lab.locator(`li.goal.done[data-task="${b}"]`).count());
        if (!ok) bad++;
        log({ id, goal: b, expect: 'open', ok, say: (await lab.locator('.lab-status').textContent())?.trim() });
      } else if (a === 'ok' || a === 'nok') {
        const card = page.locator(`li.ex2-card[data-feedback-id="${b}"] ul.rl-goals`);
        let ok;
        if (a === 'ok') ok = await card.locator('li.ok').first().waitFor({ timeout: 45000 }).then(async () => (await page.waitForTimeout(3000), !(await card.locator('li:not(.ok)').count())), () => false);
        else {
          await page.waitForTimeout(5000);
          ok = !(await card.locator('li.ok').count());
        }
        if (!ok) bad++;
        log({ id, task: b, expect: a, ok, card: (await card.textContent().catch(() => ''))?.slice(0, 160) });
      } else if (a === 'check') {
        await lab.locator('.rl-actions button').first().click();
        await page.waitForTimeout(b ?? 8000);
      } else if (a === 'tutor') {
        // What the tutor sees: the compact editor state (mode, buffer, cursor).
        const tail = await page.evaluate(async () => (await import('/src/engine/ai/context.ts')).terminalTail());
        log({ id, tutor: tail.at(-1) });
      } else if (a === 'screen') {
        const text = await lab.locator('.xterm-rows').textContent();
        log({ id, screen: (text?.match(new RegExp(`${b}\\S*`, 'g')) ?? []).at(-1) });
      } else {
        await send(a);
        await page.waitForTimeout(b ?? 1500);
      }
    }
    log({ id, step: 'end', ms: Date.now() - t0, goalsDone: await lab.locator('li.goal.done').count() });
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${id}.png`, fullPage: true });
    await page.context().close();
  }
} finally {
  await browser?.close();
  await server.close();
}
log({ mismatches: bad });
process.exit(bad ? 1 : 0);
