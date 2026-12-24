// @vitest-environment jsdom
// Module 3 of «Cozystack для команд приложений» (Postgres and credentials):
// the module shape, and the living model «Пароль в работе»: the walkthrough
// order changes the password with no refused login, the risky orders refuse
// logins where PostgreSQL would, every prediction resolves to its expected
// option, every drawn element has a card in both layouts, the model steps
// through every frame in both languages, and its Russian texts lint clean.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M3_CONCEPTS, M3_EXPLAINERS, M3_LESSONS, M3_MODULE, M3_QUIZ } from '../src/blocks/cozystack/c1/m3';
import { passwordScene, passwordRun, parseSeq, SAFE, STEPS } from '../src/blocks/cozystack/c1/m3/explainers/password';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c1/labs/index.ts. */
export const PENDING_C1_LABS = [] as const;

checkModule(
  'C1 module 3',
  M3_LESSONS,
  M3_CONCEPTS,
  M3_QUIZ,
  { 'cozystack-app-teams.lab-team-passwords': 'c1.team-passwords', 'cozystack-app-teams.lab-failover-service': 'c1.failover-service' },
  'cozystack-app-teams.m3-final',
  PENDING_C1_LABS,
);

it('lists the module 3 lessons in order with the minutes of the design', () => {
  expect(M3_MODULE.lessons).toEqual([
    'cozystack-app-teams.pg-users',
    'cozystack-app-teams.credentials-api',
    'cozystack-app-teams.lab-team-passwords',
    'cozystack-app-teams.password-handover',
    'cozystack-app-teams.primary-failure',
    'cozystack-app-teams.lab-failover-service',
    'cozystack-app-teams.m3-final',
  ]);
  expect(M3_MODULE.title.ru).toBe('Модуль 3. Postgres и учётные данные');
  expect(M3_LESSONS.map((l) => l.minutes)).toEqual([20, 25, 45, 20, 20, 30, 15]);
});

it('names the objects as the 1.8.0 platform does', () => {
  const all = JSON.stringify(M3_LESSONS) + JSON.stringify(M3_QUIZ);
  for (const name of ['credentials.core.cozystack.io', 'postgres-orders.web', '/mint', '/revoke', 'NotIssued', 'Minted', 'Revoked', 'orders_readonly', 'postgres-orders-rw', 'postgres-orders-ro', 'postgres-orders-r', 'minSyncReplicas', 'password authentication failed for user']) expect(all, name).toContain(name);
});

it('ends the module final with questions about the learner’s own work', () => {
  const final = M3_LESSONS.find((l) => l.id === 'cozystack-app-teams.m3-final')!;
  const ids = final.sections.map((s) => (s as { id?: string }).id);
  expect(ids).toContain('transfer');
  expect(ids.indexOf('transfer')).toBeGreaterThan(ids.indexOf('test'));
});

describe('the model «Пароль в работе»', () => {
  const scene = passwordScene;
  const run = (seq: string) => passwordRun({ seq });
  const orders = [
    SAFE,
    '-',
    'mint-web',
    'revoke-web',
    'mint-web,secret,restart',
    'mint-web2,revoke-web,secret,restart',
    'mint-web2,secret,revoke-web,restart',
    'mint-web2,secret,restart,mint-web2',
    'secret,restart',
    'revoke-web,mint-web,secret,restart',
    'mint-web2,secret,restart,revoke-web,mint-web,secret,restart,revoke-web2',
    STEPS.join(','),
  ];

  it('is registered in the course block', () => {
    expect(M3_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.password-at-work', 'cozystack-app-teams']]);
  });

  it('changes the password with no refused login in the walkthrough order and both swaps', () => {
    for (const seq of [SAFE, 'mint-web2,secret,restart,revoke-web,mint-web,secret,restart,revoke-web2']) {
      const last = run(seq).at(-1)!.state;
      expect(last.fails, seq).toBe(0);
      expect(last.pods.every((p) => last.db[p.user] === p.pw), seq).toBe(true);
    }
    const last = run(SAFE).at(-1)!.state;
    expect(last.cred).toEqual({ web: 'Revoked', web2: 'Minted' });
    expect(last.pods.every((p) => p.user === 'web2')).toBe(true);
  });

  it('refuses logins where PostgreSQL would', () => {
    // a revoke or a re-mint of the user in use: new logins refused, open connections kept
    for (const seq of ['revoke-web', 'mint-web', 'mint-web2,secret,revoke-web']) {
      const last = run(seq).at(-1)!.state;
      expect(last.fails, seq).toBeGreaterThan(0);
      expect(last.attempt?.ok, seq).toBe(false);
      expect(last.pods.some((p) => p.conns > 0), seq).toBe(true);
    }
    // a restart onto a password the database no longer accepts: every pod refused, no connection left
    const down = run('mint-web2,secret,mint-web2,restart').at(-1)!.state;
    expect(down.pods.every((p) => p.conns === 0)).toBe(true);
    expect(down.fails).toBeGreaterThanOrEqual(3);
    // re-minting the user in use and restarting at once heals the service, at the price of refusals before
    const heal = run('mint-web,secret,restart').at(-1)!.state;
    expect(heal.fails).toBeGreaterThan(0);
    expect(heal.pods.every((p) => p.conns > 0)).toBe(true);
  });

  it('builds the completion line from the outcome and lands on the refusal after an action', () => {
    expect(scene.doneFor!(run(SAFE), { seq: SAFE })).toBeNull();
    const refused = scene.doneFor!(run('mint-web'), { seq: 'mint-web' })!;
    expect(refused.ok).toBe(false);
    expect(refused.text.ru).toContain('отказ при входе');
    expect(scene.doneFor!(run('-'), { seq: '-' })).toMatchObject({ ok: false });
    // the frame the kit shows after the action «revoke web» is the refused login, not the step before it
    const seq = 'mint-web2,secret,revoke-web';
    const frames = run(seq);
    const at = scene.jump!({ kind: 'action', id: 'revoke-web' }, frames, { seq })!;
    expect(frames[at].state.attempt?.ok).toBe(false);
    expect(frames[at].id).toBe('revoke-web-2-try');
  });

  it('gives the new pods of a rollout new names', () => {
    const last = run('mint-web2,secret,restart').at(-1)!.state;
    const first = run('-')[0].state;
    for (const p of last.pods) expect(first.pods.map((x) => x.name.split('-').at(-1))).not.toContain(p.name.split('-').at(-1));
  });

  it('keeps the step list bounded and ignores unknown steps', () => {
    // at the limit the step buttons give way to one that says why and starts over
    const full = Array(10).fill('restart').join(',');
    const shown = (scene.actions ?? []).filter((a) => !a.when || a.when({ seq: full })).map((a) => a.id);
    expect(shown).toEqual(['reset', 'limit']);
    expect(shown.includes('limit') && !(scene.actions ?? []).find((a) => a.id === 'limit')!.when!({ seq: SAFE })).toBe(true);
    expect(parseSeq('mint-web,bogus,restart')).toEqual(['mint-web', 'restart']);
    expect(parseSeq(Array(20).fill('restart').join(',')).length).toBeLessThanOrEqual(10);
    expect(parseSeq('-')).toEqual([]);
  });

  it('captions fit the reading time', () => {
    for (const seq of orders) for (const f of run(seq)) for (const lang of ['ru', 'en'] as const) {
      expect(f.caption[lang].length, `${seq} ${f.id} ${lang}`).toBeGreaterThan(20);
      expect(3000 + 45 * f.caption[lang].length, `${seq} ${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
    }
  });

  it('asks the predictions only before a risky step, and resolves them to the expected option', () => {
    const expected: Record<string, [string, string]> = { 'revoke-in-use': ['revoke-web', 'new-fail'], 'remint-in-use': ['mint-web', 'dead'] };
    for (const a of scene.asks ?? []) {
      const [step, answer] = expected[a.id];
      const p = { seq: `-,${step}`.replace(/^-,/, '') };
      expect(a.trigger({ kind: 'action', id: step } as never, p), a.id).toBe(true);
      const r = a.resolve(passwordRun(p), p);
      expect(a.options.map((o) => o.id), a.id).toContain(r);
      expect(r, a.id).toBe(answer);
      // not asked once the service has left web
      expect(a.trigger({ kind: 'action', id: step } as never, { seq: `mint-web2,secret,restart,${step}` }), `${a.id} after the switch`).toBe(false);
    }
  });

  it('gives every drawn element a card, in both layouts', () => {
    for (const seq of orders) for (const narrow of [false, true]) for (const f of run(seq)) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      scene.draw!(g, f, { narrow, p: { seq }, animate: false });
      const ids = Array.from(g.querySelectorAll('[data-card]')).map((n) => n.getAttribute('data-card')!);
      expect(ids.length).toBeGreaterThan(8);
      for (const id of ids) expect(scene.cards[id], `${seq} ${f.id} → ${id}`).toBeDefined();
    }
  });

  it('mounts and steps through every frame in both languages', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      let done = 0;
      const m = M3_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
      const total = run(SAFE).length;
      for (let i = 0; i < total + 1; i++) {
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(scene.cards[node.getAttribute('data-card')!]).toBeDefined();
        host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      }
      expect(done).toBe(1);
      m.dispose();
      host.remove();
    }
    setLang('ru');
  });

  it('Russian captions, cards, actions, predictions and notes have no style findings', () => {
    const texts: [string, string][] = [];
    for (const seq of orders) for (const f of run(seq)) texts.push([`${seq} ${f.id}`, f.caption.ru]);
    for (const [id, c] of Object.entries(scene.cards)) { texts.push([`card ${id}`, c.what.ru]); texts.push([`card ${id} who`, c.who.ru]); }
    for (const a of scene.asks ?? []) { texts.push([`ask ${a.id}`, a.prompt.ru]); texts.push([`ask ${a.id} why`, a.why.ru]); for (const o of a.options) texts.push([`ask ${a.id} ${o.id}`, o.text.ru]); }
    for (const a of scene.actions ?? []) texts.push([`action ${a.id}`, a.label.ru]);
    texts.push(['summary', scene.summary.ru], ['done', scene.done!.ru]);
    for (const seq of orders) {
      const frames = run(seq);
      const d = scene.delta!(run('-'), frames, { kind: 'action', id: 'x' } as never, { seq: '-' }, { seq });
      if (d) texts.push([`delta ${seq}`, d.ru]);
    }
    const findings: string[] = [];
    for (const [id, ru] of texts) for (const x of lintRuStyle(ru.replace(/`[^`]*`/g, 'код'))) findings.push(`${id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});
