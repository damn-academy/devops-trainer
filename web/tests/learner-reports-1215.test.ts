// @vitest-environment jsdom
// Learner reports of 13–14 December 2026 (feedback/triage-2026-12-15.ru.md):
// one check per fixed place, numbered as in the triage.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { setLang } from '../src/core/i18n';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import type { FillCommandItem, Lesson, McqItem, QuizItem, TextSection } from '../src/core/types';
import { corpus } from '../src/engine/docs/corpus';
import { collectContext } from '../src/engine/feedback/context';
import { cleanCommandLine, gradeFill, gradeMcq } from '../src/engine/quiz/grade';
import { draw, fillText, instantiate, isRound, pluralForm } from '../src/engine/quiz/params';
import { mountQuiz } from '../src/engine/quiz/render';
import { createSimMachine } from '../src/engine/terminal/shell';
import { localHref } from '../src/core/router';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

describe('9. the training manual has the pages the lessons point at', () => {
  it('man 5 crontab, man 7 hier, man 5 passwd and man 5 group open their pages; man crontab stays crontab(1)', async () => {
    const m = await createSimMachine({ hostname: 'trainer' });
    const title = async (line: string) => (await m.exec(line)).effects?.find((e) => e.kind === 'pager')?.title;
    expect(await title('man 5 crontab')).toBe('crontab(5)');
    expect(await title('man 7 hier')).toBe('hier(7)');
    expect(await title('man 5 passwd')).toBe('passwd(5)');
    expect(await title('man 5 group')).toBe('group(5)');
    expect(await title('man crontab')).toBe('crontab(1)');
    expect(await title('man passwd')).toBe('passwd(1)');
    m.dispose();
  });

  it('10. the pages the volumes sentence names exist: useradd(8) and mount(8)', () => {
    expect(corpus.findMan('useradd', '8')?.title).toBe('useradd(8)');
    expect(corpus.findMan('mount', '8')?.title).toBe('mount(8)');
  });

  // name(N) and `man N name` in texts. A name preceded by a dot or a letter is code (`x.slice(1)`), not a page.
  const REF = /(?<![\w.$])([a-z][a-z0-9_+-]*(?:\.[a-z][a-z0-9_+-]*)*)\(([1-8][a-z]?)\)/g;
  const MAN = /\bman ([1-8]) ([a-z][\w.+-]*[\w+-])/g;
  const refsIn = (s: string): string[] => [...[...s.matchAll(REF)].map((m) => `${m[1]}(${m[2]})`), ...[...s.matchAll(MAN)].map((m) => `${m[2]}(${m[1]})`)];
  const opens = (ref: string): boolean => {
    const m = /^(.+)\((\w+)\)$/.exec(ref)!;
    return !!corpus.findMan(m[1], m[2]);
  };
  /**
   * Every string of a lesson or quiz item, except links to outside pages (objects with a url),
   * lists of sources and widget sections: a widget lab runs a real system with its own manual.
   */
  const texts = (v: unknown, out: string[] = []): string[] => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) for (const x of v) texts(x, out);
    else if (v && typeof v === 'object' && !('url' in v) && (v as { kind?: unknown }).kind !== 'widget') for (const [k, x] of Object.entries(v)) if (k !== 'sources') texts(x, out);
    return out;
  };

  it('every page a Linux lesson or quiz item names opens with man N name', () => {
    const missing = new Set<string>();
    const lessons = registry.blocks.get('linux')!.lessons.map((id) => registry.lessons.get(id) as Lesson);
    const items = [...registry.quiz.values()].filter((q) => q.id.startsWith('linux.'));
    for (const s of texts([lessons, items])) for (const r of refsIn(s)) if (!opens(r)) missing.add(r);
    expect([...missing]).toEqual([]);
  });

  // Pages that SEE ALSO sections of the training manual name but the manual does not have yet.
  // The list may only shrink: a new SEE ALSO reference needs its page.
  const SEE_ALSO_MISSING = new Set([
    'base32(1)', 'basenc(1)', 'capabilities(7)', 'cgroups(7)', 'chattr(1)', 'chgrp(1)', 'chmod(2)', 'chown(1)', 'chown(2)', 'chroot(2)', 'clone(2)', 'cmp(1)', 'comm(1)',
    'cpio(1)', 'dhcpcd.conf(5)', 'dircolors(1)', 'dnssec-keygen(8)', 'dpkg-query(1)', 'environ(7)', 'fdisk(8)', 'fstab(5)', 'glob(7)', 'gpasswd(1)', 'groupdel(8)',
    'gzip(1)', 'hexdump(1)', 'hostname(5)', 'hosts(5)', 'ifconfig(8)', 'install(1)', 'ip-address(8)', 'ip-route(8)', 'iptables-extensions(8)', 'iptables-nft(8)',
    'iptables-restore(8)', 'journald.conf(5)', 'link(2)', 'locate(1)', 'login(1)', 'lsof(8)', 'magic(4)', 'md5sum(1)', 'mkdir(2)', 'more(1)', 'mount(2)', 'mount_namespaces(7)',
    'mtr(8)', 'named(8)', 'namespaces(7)', 'netstat(8)', 'nft(8)', 'nice(2)', 'nsswitch.conf(5)', 'paste(1)', 'patch(1)', 'pcap-filter(7)', 'pivot_root(2)',
    'pkill(1)', 'printf(3)', 'proc(5)', 'rarp(8)', 'readlink(2)', 'realpath(3)', 'regex(7)', 'rename(2)', 'renice(1)', 'resolv.conf(5)', 'resolvconf(8)', 'rmdir(2)',
    'route(8)', 'rsync(1)', 'setns(2)', 'setsid(1)', 'sh(1)', 'sha512sum(1)', 'shadow(5)', 'shuf(1)', 'shutdown(8)', 'signal(7)', 'sleep(3)', 'socat(1)', 'sources.list(5)',
    'sshd_config(5)', 'stat(2)', 'statfs(2)', 'strftime(3)', 'sudoers(5)', 'symlink(2)', 'sysctl.conf(5)', 'syslog(2)', 'systemd(1)', 'systemd-cgtop(1)',
    'systemd-journald.service(8)', 'systemd.time(7)', 'tac(1)', 'terminfo(5)', 'tput(1)', 'tracepath(8)', 'umask(2)', 'uname(2)', 'unlink(1)', 'unlink(2)', 'unshare(2)',
    'users(1)', 'uts_namespaces(7)', 'visudo(8)', 'w(1)', 'wget(1)', 'zcat(1)',
  ]);

  it('every page a SEE ALSO section of the training manual names opens, apart from the known gaps', () => {
    const fresh = new Set<string>();
    for (const p of corpus.all()) {
      if (p.source !== 'man') continue;
      for (const s of p.sections) {
        if (!s.id.startsWith('SEE ALSO')) continue;
        for (const r of refsIn(`${s.id}\n${s.body}`)) if (!opens(r) && !SEE_ALSO_MISSING.has(r)) fresh.add(`${p.title}: ${r}`);
      }
    }
    expect([...fresh]).toEqual([]);
  });
});

describe('4, 5. orient.q.fill-echo: the line is cleaned, the reason is named, the answer goes into the report', () => {
  const card = () => registry.quiz.get('orient.q.fill-echo') as FillCommandItem;

  it('a copied prompt and non-breaking spaces do not fail a right command', async () => {
    expect(cleanCommandLine('$ echo\u00a0hello > hello.txt')).toBe('echo hello > hello.txt');
    expect(cleanCommandLine('# ls')).toBe('ls');
    expect((await gradeFill(card(), '$ echo hello > hello.txt')).correct).toBe(true);
    expect((await gradeFill(card(), 'echo\u00a0hello\u00a0>\u00a0hello.txt')).correct).toBe(true);
    expect(card().answers).toEqual(['echo hello > hello.txt']);
  });

  it('a failed check names the first reason that holds', async () => {
    const none = await gradeFill(card(), 'echo hello > other.txt');
    expect(none.correct).toBe(false);
    expect(none.reason?.en).toBe('The file `hello.txt` was not created.');
    const empty = await gradeFill(card(), 'echo bye > hello.txt');
    expect(empty.reason?.ru).toBe('В файле `hello.txt` нет строки `hello`.');
  });

  it('the card shows the reason in place of the bare “wrong”', async () => {
    const root = document.createElement('div');
    mountQuiz(root, card(), { context: 'review' });
    const input = root.querySelector<HTMLInputElement>('input.q-fill')!;
    input.value = 'echo hello > other.txt';
    input.dispatchEvent(new Event('input'));
    root.querySelector<HTMLButtonElement>('.q-actions button')!.click();
    await vi.waitFor(() => expect(root.querySelector('.q-result')).not.toBeNull(), { timeout: 10000 });
    expect(root.querySelector('.q-result')!.textContent!.replace(/\u00a0/g, ' ')).toContain('Файл hello.txt не создан.');
  });

  it('the last answer on the review page is recorded and goes into a report about the card', async () => {
    const root = document.createElement('div');
    mountQuiz(root, card(), { context: 'review' });
    const input = root.querySelector<HTMLInputElement>('input.q-fill')!;
    input.value = '$ echo hello > hello.txt';
    input.dispatchEvent(new Event('input'));
    root.querySelector<HTMLButtonElement>('.q-actions button')!.click();
    await vi.waitFor(() => expect(store.log.some((e) => e.kind === 'quiz.answer' && e.item === 'orient.q.fill-echo' && e.answer === '$ echo hello > hello.txt')).toBe(true), { timeout: 10000 });
    // The general button of the review page: no target, the card on the screen is the place.
    history.replaceState(null, '', localHref('#/review'));
    document.body.replaceChildren(root);
    const ctx = collectContext(undefined);
    expect(ctx.quiz).toBe('orient.q.fill-echo');
    expect(ctx.quizAnswer).toBe('$ echo hello > hello.txt');
    // The card's own button in a lesson gives the same pair.
    expect(collectContext(root.querySelector('.quiz-item')!)).toMatchObject({ quiz: 'orient.q.fill-echo', quizAnswer: '$ echo hello > hello.txt' });
    document.body.replaceChildren();
  });
});

describe('3. method.q.little-calc draws its numbers', () => {
  const card = () => registry.quiz.get('method.q.little-calc') as McqItem;

  it('is parameterised and the draw is deterministic for a seed', () => {
    expect(card().params).toBeTruthy();
    expect(draw(card(), 42)).toEqual(draw(card(), 42));
    const seen = new Set(Array.from({ length: 50 }, (_, s) => JSON.stringify(draw(card(), s))));
    expect(seen.size).toBeGreaterThan(5);
  });

  it('every draw has a round right answer, distinct positive options, and grading accepts the right one', () => {
    for (let seed = 0; seed < 300; seed++) {
      const d = draw(card(), seed);
      expect(d.wip).toBeGreaterThanOrEqual(6);
      expect(d.wip).toBeLessThanOrEqual(30);
      expect(d.th).toBeGreaterThanOrEqual(1);
      expect(d.th).toBeLessThanOrEqual(6);
      expect(d.right).toBeCloseTo(d.wip / d.th, 9);
      expect(isRound(d.right)).toBe(true);
      const shown = instantiate(card(), seed);
      const texts = shown.options.map((o) => (typeof o.text === 'string' ? o.text : o.text.ru));
      expect(new Set(texts).size).toBe(texts.length);
      for (const v of [d.right, d.product, d.inverse]) expect(v).toBeGreaterThan(0);
      expect(JSON.stringify(shown)).not.toMatch(/\{(wip|th|right|product|inverse)\b/);
      expect(shown.prompt.en).toContain(`${d.wip} cards`);
      expect(gradeMcq(shown, 'right').correct).toBe(true);
      expect(gradeMcq(shown, 'product').correct).toBe(false);
    }
  });

  it('writes «день» in the form the number needs, in both languages', () => {
    const forms = ['день', 'дня', 'дней'];
    expect([1, 2, 4, 5, 11, 12, 21, 22, 25].map((n) => pluralForm(n, forms))).toEqual(['день', 'дня', 'дня', 'дней', 'дней', 'дней', 'день', 'дня', 'дней']);
    expect(pluralForm(2.5, forms)).toBe('дня');
    expect(fillText('{x|день|дня|дней}', { x: 0.25 }, 'ru')).toBe('0,25 дня');
    expect(fillText('{x|day|days}', { x: 1 }, 'en')).toBe('1 day');
    expect(fillText('{x|day|days}', { x: 3.5 }, 'en')).toBe('3.5 days');
  });

  it('a placement and its results page show the same numbers', () => {
    const item = { ...card(), id: 'method.q.little-calc.place' } as QuizItem;
    expect(instantiate(item).prompt).toEqual(instantiate(item).prompt);
  });
});

describe('10. the volumes sentence gives an example for every volume', () => {
  it('names ls and cp for volume 1 and useradd and mount for volume 8', () => {
    const l = registry.lessons.get('linux.manual') as Lesson;
    const s = l.sections.find((x) => x.id === 'anatomy-text') as TextSection;
    expect(s.body.ru).toContain('В томе 8 описаны команды, которыми администратор управляет системой');
    expect(s.body.en).toContain('Volume 1 describes commands that any user runs, such as `ls` and `cp`.');
  });
});
