// @vitest-environment jsdom
// Learner reports of 9–12 December 2026 (feedback/triage-2026-12-13.ru.md):
// one check per fixed place, numbered as in the triage.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { setLang } from '../src/core/i18n';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import type { DocsSection, Lesson, ProcessModel, QuizItem, Step, TerminalSection } from '../src/core/types';
import { corpus } from '../src/engine/docs/corpus';
import { ANATOMY, docFragment, renderPage } from '../src/engine/docs/viewer';
import { orderLabel, SIZES } from '../src/blocks/orientation/explainers/rent';
import { INSTALL_LAB, INSTALLER_CLOCAL, INSTALLER_GETTY } from '../src/blocks/linux/reallab/labs';
import { labSpecOf } from '../src/blocks/linux/reallab/spec';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { ENT } from '../src/blocks/deep/explainers/entities';

// A fake tab lab: records the root commands the browser provider runs.
const fake = vi.hoisted(() => ({ resumed: false, execs: [] as string[] }));
vi.mock('../src/engine/v86/lab', () => ({
  V86Lab: class {
    nodes = new Map([['new', {}]]);
    switch = {};
    async start(cb?: (name: string) => void) {
      cb?.('new');
    }
    machine(name: string) {
      return { id: name, resumed: fake.resumed, bootFrom: 'image', snapshot: async () => ({}) };
    }
    async exec(_name: string, cmd: string) {
      fake.execs.push(cmd);
      return { out: '', exit: 0 };
    }
    async persist() {}
    dispose() {}
  },
}));

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});

const quiz = (id: string) => registry.quiz.get(id) as QuizItem & { prompt: { ru: string; en: string }; explain?: { ru: string; en: string } };
const model = (id: string) => registry.explainers.get(id)!.model as ProcessModel<Record<string, unknown>>;
const last = (s: Step[]) => s[s.length - 1];

describe('4. linux.install: the serial line flag on a machine back from its saved state', () => {
  it('the installer machine sets CLOCAL at every start, setup stays once', () => {
    const m = labSpecOf(INSTALL_LAB, 'linux-install').machines[0];
    expect(m.setup).toEqual([INSTALLER_GETTY]);
    expect(m.everyStart).toEqual([INSTALLER_CLOCAL]);
  });

  it('the browser provider runs everyStart on a resumed machine and setup only on a new one', async () => {
    const { browserProvider } = await import('../src/engine/lab/browser');
    const spec = labSpecOf(INSTALL_LAB, 'linux-install');
    fake.resumed = true;
    fake.execs = [];
    (await browserProvider.start(spec, { key: 'k' })).destroy();
    expect(fake.execs).toEqual([INSTALLER_CLOCAL]);
    fake.resumed = false;
    fake.execs = [];
    (await browserProvider.start(spec, { key: 'k' })).destroy();
    expect(fake.execs).toEqual([INSTALLER_GETTY, INSTALLER_CLOCAL]);
  });
});

describe('orientation wording', () => {
  it('5. the diff task says the signs appear in the output and explains 2c2 and ---', () => {
    const l = registry.lessons.get('orient.together') as Lesson;
    const s = l.sections.find((x) => x.id === 'try') as TerminalSection | DocsSection;
    const tasks = 'tasks' in s ? s.tasks : [s.terminal!.task];
    const diff = tasks.find((x) => x.id === 'diff')!;
    expect(diff.prompt.ru).toContain('В ответе команды строчка, которая начинается со знака `<`');
    expect(diff.prompt.ru).toContain('Строчка `2c2` означает');
    expect(diff.prompt.en).toContain('`2c2`');
  });

  it('7. the forgotten machine stood 30 more days, not a month', () => {
    expect(quiz('orient.q.r.sale-bill').prompt.ru).toContain('простояла ещё 30 дней');
  });

  it('8. the semver note says where text sorting puts 2.10.0', () => {
    const q = quiz('orient.q.r.semver-ten');
    const text = q.explain?.ru ?? JSON.stringify(q);
    expect(text).toContain('сортируют как обычный текст');
    expect(text).not.toContain('знак за знаком');
  });

  it('11. Debian 12 is the previous version, not "older by a version"', () => {
    const os = model('orient.places').params.flatMap((p) => p.options ?? []).find((o) => o.id === 'far')!;
    expect(os.label.ru).toBe('Debian 12, то есть та же разновидность Linux, но предыдущая версия: в рабочем окружении стоит Debian 13');
  });

  it('14. the path question names Linux first', () => {
    expect(quiz('orient.q.path').prompt.ru.startsWith('На машине с Linux файл `todo.txt`')).toBe(true);
    expect(quiz('orient.q.path').prompt.en.startsWith('On a Linux machine')).toBe(true);
  });
});

describe('orient.rent', () => {
  it('9. the order arrow brackets the machine for several and drops the brackets for one', () => {
    expect(orderLabel(3, SIZES.small)).toEqual({ ru: '3 × (2 CPU, 2 ГБ)', en: '3 × (2 CPU, 2 GB)' });
    expect(orderLabel(1, SIZES.small).ru).toBe('2 CPU, 2 ГБ');
    const rent = model('orient.rent');
    const order = rent.run({ size: 'small', count: 3, hours: 60 }, new Set()).find((s) => s.id === 'order')!;
    expect(order.tokens?.[0].label).toEqual(orderLabel(3, SIZES.small));
  });

  it('10. with the server burnt, the story goes on to work and bill, and no explanation shows $0,00 → $0,00', () => {
    const rent = model('orient.rent');
    const fire = new Set(['fire']);
    const a = { size: 'small', count: 3, hours: 60 };
    const steps = rent.run(a, fire);
    expect(steps.map((s) => s.id)).toEqual(['choose', 'order', 'place', 'fire', 'move', 'work', 'meter', 'delete']);
    expect(last(steps).metrics?.cost).toBeCloseTo(3.6);
    // the fire does not change the bill: the provider pays for the hardware
    expect(last(steps).metrics?.cost).toBe(last(rent.run(a, new Set())).metrics?.cost);
    const changes: [string, unknown][] = [['count', 5], ['count', 1], ['size', 'large'], ['hours', 720]];
    for (const [id, v] of changes) {
      const b = { ...a, [id]: v };
      const said = rent.explainDelta(steps, rent.run(b, fire), { kind: 'param', id, from: a[id as keyof typeof a], to: v }, a, b);
      expect(said.ru, `${id}=${v}`).not.toMatch(/\$0,00/);
      expect(said.en, `${id}=${v}`).not.toMatch(/\$0[.,]00/);
    }
    // a forgotten machine after the fire still grows the bill, and the prediction says so
    const forget = rent.breaks.find((x) => x.id === 'forget')!;
    expect(forget.predict.resolve(steps, rent.run(a, new Set(['fire', 'forget'])))).toBe('grows');
  });
});

it('12. the namespace definition is the kernel mechanism one, in all four places', () => {
  const start = 'Пространство имён — это механизм ядра, который даёт группе процессов собственный экземпляр общего ресурса системы';
  const l = registry.lessons.get('deep.ns') as Lesson;
  expect(l.summary?.ru.startsWith(start)).toBe(true);
  expect(JSON.stringify(l.sections)).toContain(start);
  const concept = DEEP_CONCEPTS.find((c) => c.id === 'deep.namespace')!;
  const startN = 'Пространство имён (namespace) — это механизм ядра, который даёт группе процессов собственный экземпляр общего ресурса системы';
  expect(JSON.stringify(concept)).toContain(startN);
  expect(ENT.namespace.ru.startsWith(startN)).toBe(true);
  expect(ENT.namespace.en.startsWith('A namespace is a kernel mechanism')).toBe(true);
});

describe('the documentation window', () => {
  it('16. USAGE says what it holds, and the ping task opens ping(8) at OPTIONS, line -c', () => {
    expect(ANATOMY.USAGE.ru).toBe('как вызывать: имя команды и порядок аргументов');
    const l = registry.lessons.get('orient.net') as Lesson;
    const s = l.sections.find((x) => x.id === 'try') as TerminalSection;
    const ping = s.tasks.find((x) => x.id === 'ping')!;
    expect(ping.docRef).toMatchObject({ page: 'man/ping.8', anchor: 'OPTIONS' });
    const page = corpus.get(ping.docRef!.page!)!;
    expect(page.sections.find((x) => x.id === 'NAME')?.body).toContain('send ICMP ECHO_REQUEST');
    const options = page.sections.find((x) => x.id === 'OPTIONS')!.body.split('\n');
    expect(options.filter((ln) => ln.includes(ping.docRef!.line!))).toEqual(['-c count']);
  });

  it('17. sections keep their own names, with the description as a line under them', () => {
    const page = corpus.findMan('ping')!;
    const el = renderPage(page);
    const names = [...el.querySelectorAll('.doc-map-name')].map((x) => x.textContent);
    expect(names.slice(0, 4)).toEqual(['NAME', 'SYNOPSIS', 'DESCRIPTION', 'OPTIONS']);
    const opt = el.querySelector('.doc-map-item[data-section="OPTIONS"] .doc-map-why')!;
    expect(opt.textContent).toBe(ANATOMY.OPTIONS.ru);
    const sec = el.querySelector('section.doc-sec[data-section="OPTIONS"]')!;
    expect(sec.querySelector('h4')!.textContent).toBe('OPTIONS');
    expect(sec.querySelector('.doc-sec-why')!.textContent).toBe(ANATOMY.OPTIONS.ru);
    const frag = docFragment({ page: page.id, anchor: 'OPTIONS' })!;
    expect([...frag.querySelectorAll('.frag-map span')].map((x) => x.textContent)).toContain('SYNOPSIS');
  });
});
