// Module 11 of «Оператор платформы Cozystack» (tickets): the module shape,
// the lesson order and the recorded messages the ten tickets rest on.

import { expect, it } from 'vitest';
import { M11_CONCEPTS, M11_LESSONS, M11_MODULE, M11_QUIZ } from '../src/blocks/cozystack/c2/m11';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M11_LABS = [] as const;

checkCourseModule(C2_SHAPE, 'C2 module 11', M11_LESSONS, M11_CONCEPTS, M11_QUIZ, {
  'cozystack-platform-operator.lab-tickets': 'c2.tickets',
}, 'cozystack-platform-operator.m11-final', PENDING_C2_M11_LABS.filter((l) => !(l in C2_SHAPE.labs)));

it('lists the module 11 lessons in order', () => {
  expect(M11_MODULE.lessons).toEqual(['ticket-method', 'ten-tickets', 'lab-tickets', 'shift-handover', 'm11-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M11_MODULE.title.ru).toBe('Модуль 11. Обращения и их разбор');
  expect(M11_LESSONS.map((l) => l.minutes)).toEqual([25, 30, 140, 20, 15]);
});

it('uses the story customer Nordline, not ACME, in its own prose', () => {
  for (const l of M11_LESSONS) for (const s of l.sections) if (s.kind === 'text' || s.kind === 'callout') {
    const prose = s.body.ru.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    expect(prose, `${l.id} § ${s.id}`).not.toMatch(/ACME/i);
  }
});

it('lists twelve tickets and escalates the last message, the OVN alert', () => {
  const l = M11_LESSONS.find((x) => x.id.endsWith('.ten-tickets'))!;
  const table = l.sections.find((s) => s.id === 'table');
  const rows = table && table.kind === 'text' ? table.body.ru.split('\n').filter((r) => /^\| \d+ \|/.test(r)) : [];
  expect(rows).toHaveLength(12);
  const ovn = l.sections.find((s) => s.id === 'ovn');
  expect(ovn && ovn.kind === 'text' ? ovn.body.ru : '').toMatch(/OVNMemberNotConnected[\s\S]*передать обращение администратору платформы/);
});

it('quotes the recorded messages verbatim', () => {
  const all = JSON.stringify(M11_LESSONS) + JSON.stringify(M11_QUIZ);
  // transcripts/10-change-and-events.txt
  expect(all).toContain('exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6');
  // stand-luks-2026-12-24/07-toobig-quota-refusal.txt
  expect(all).toContain('requested 20 exceeds the remaining \\"cpu\\" quota of 5 of the tenant owning namespace tenant-cozystand-academy (it allows 8, 2 already allocated to other sub-tenants, 1 currently in use by its pool)');
  // stand-c2-2026-12-24/07
  expect(all).toContain('packages.cozystack.io \\"cozystack.nats-application\\" not found');
});

it('gives the lab lesson no command hints', () => {
  const l = M11_LESSONS.find((x) => x.id.endsWith('.lab-tickets'))!;
  for (const s of l.sections) if (s.kind === 'text') expect(s.body.ru, s.id).not.toMatch(/kubectl/);
});

it('asks for an English answer to the customer and judges it by the rubric (p33 Аушра)', async () => {
  const { CUSTOMER_NOTE, NOTE_SAMPLE, noteMissing } = await import('../src/blocks/cozystack/c2/sim/customer-note');
  const { C2_SIM_LABS } = await import('../src/blocks/cozystack/c2/sim');
  expect(C2_SIM_LABS['c2.customer-note']).toBe(CUSTOMER_NOTE as unknown);
  const l = M11_LESSONS.find((x) => x.id.endsWith('.shift-handover'))!;
  expect(l.sections.some((s) => s.kind === 'widget' && (s.props as { lab?: string }).lab === 'c2.customer-note')).toBe(true);
  expect(noteMissing(NOTE_SAMPLE)).toEqual([]);
  // The shift record pasted as it is: internal names and no plain cause.
  const record = 'Nordline, the disk legacy in nordline-dev has not been loading since 10:40. DataVolume condition Running=False, reason ErrExceededQuota: the CDI importer lacked CPU in the tenant quota. The CPU quota of tenant-vellum-nordline-dev was raised from 2 to 3. Close when the DataVolume reaches Succeeded.';
  expect(noteMissing(record).map((m) => m.en).join(' ')).toMatch(/internal platform names .*datavolume/);
  // In Russian, or without what was done, it is not the answer the lesson asks for.
  expect(noteMissing('Ваш диск legacy не загружался, потому что в квоте не хватило процессора. Мы увеличили квоту, и диск загрузился. Можно запускать машину.').map((m) => m.en).join(' ')).toMatch(/in English/);
  expect(noteMissing('Your disk legacy did not finish loading in the morning. The CPU quota of your project had no room for it. It is fine now and the disk has loaded.').map((m) => m.en).join(' ')).toMatch(/what was done/);
});
