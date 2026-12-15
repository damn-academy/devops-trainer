// @vitest-environment jsdom
// The school-wide mechanisms built with module 5 of English B1 (listening
// questions in module checks, a role-play counted after enough replies, a
// rule counted once it is read, labelled loop buttons of the player) and the
// module itself: the reported-speech slips, its dialogue, its explainer and
// its check.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { ASKED_IF, ASKED_WH, ASK_TO, DIALOGUE_M5, MESSAGES_SCENARIO, SAID_BACK, WRITE_CHECK_M5, WRITE_MESSAGES } from '../src/blocks/en-b1/data-m5';
import { MODULE1_EXAM } from '../src/blocks/en-b1/lessons-m1';
import { MODULE2_EXAM } from '../src/blocks/en-b1/lessons';
import { MODULE3_EXAM } from '../src/blocks/en-b1/lessons-m3';
import { MODULE4_EXAM } from '../src/blocks/en-b1/lessons-m4';
import { LESSONS_M5, MODULE5_EXAM } from '../src/blocks/en-b1/lessons-m5';
import { RELAY, relayScene, relaySentence, runRelay, type RelayKind, type RelaySituation, type RelayWhen } from '../src/blocks/en-b1/relay';
import { checkReply, reportedSlip } from '../src/engine/lang/grade';
import { checkWrite } from '../src/engine/lang/write';
import { countPastedReplies, minReplies, MIN_REPLIES } from '../src/engine/trainers/scenario';
import type { WidgetCtx } from '../src/core/types';

afterEach(() => { setLang('ru'); document.body.replaceChildren(); localStorage.clear(); });

describe('reported speech slips', () => {
  it('catches said me, told that, the question order and a request without to', () => {
    expect(reportedSlip('He said me the shades were ready.')?.kind).toBe('saidMe');
    expect(reportedSlip('She told that she was busy.')?.kind).toBe('toldThat');
    expect(reportedSlip('Nina asked when will the lamps arrive.')?.kind).toBe('askedOrder');
    expect(reportedSlip('He asked where is the office.')?.kind).toBe('askedOrder');
    expect(reportedSlip('She asked what did I want.')?.kind).toBe('askedOrder');
    expect(reportedSlip('Paolo asked us call him back.')?.kind).toBe('askedNoTo');
  });

  it('lets the right reports and other uses of the same words pass', () => {
    for (const s of [
      'He said the shades were ready.', 'He said you were out.', 'She said her order was late.', 'He said to me that he was busy.',
      'She told me that she was busy.', 'Nina asked when the lamps would arrive.', 'He asked where the office was.',
      'Paolo asked us to call him back.', 'She told us not to worry.', 'I asked him and he said yes.', 'What did he say?',
      'Did he ask anything?', 'They said them to the manager.',
    ]) expect(reportedSlip(s), s).toBeNull();
  });

  it('accepts natural replies in the messages dialogue and refuses the slips', () => {
    const line = (clip: string) => DIALOGUE_M5.find((l) => l.clip === clip)!.units!;
    expect(checkReply('Yes, Paolo called. He said the new shades were ready.', line('dlg-m5-02'), 'reported').ok).toBe(true);
    expect(checkReply('He said me the shades were ready.', line('dlg-m5-02'), 'reported').ok).toBe(false);
    expect(checkReply('He said he couldn’t bring them until Thursday.', line('dlg-m5-04'), 'reported').ok).toBe(true);
    expect(checkReply('He asked if we wanted one box or two.', line('dlg-m5-06'), 'reported').ok).toBe(true);
    expect(checkReply('Nina asked when the lamps would arrive.', line('dlg-m5-08'), 'reported').ok).toBe(true);
    expect(checkReply('Nina asked when would the lamps arrive.', line('dlg-m5-08'), 'reported').ok).toBe(false);
    expect(checkReply('I told her you’d get back to her this afternoon.', line('dlg-m5-10'), 'reported').ok).toBe(true);
    expect(checkReply('Sure, I’ll ask him to call you before ten.', line('dlg-m5-12'), 'reported').ok).toBe(true);
  });

  it('matches the model line of every reply with its own units', () => {
    expect('He said the new shades were ready.').toMatch(SAID_BACK);
    expect('He asked if we wanted the shades in one box.').toMatch(ASKED_IF);
    expect('Nina asked when the new lamps would arrive.').toMatch(ASKED_WH);
    expect('I’ll ask him to call you.'.replace('’', "'")).toMatch(ASK_TO);
    for (const l of DIALOGUE_M5) if (l.units) expect(checkReply(l.text, l.units, 'reported').ok, l.text).toBe(true);
  });
});

describe('free writing: passing on messages', () => {
  const good = 'Hi Alex, three people called for you this morning. Mr Haddad said his order had not arrived yet and he asked if we could send it by Friday. He sounded worried. Then Paolo from the supplier called. He told me the prices would go up in January and asked when you wanted to order. Finally, IT support asked you not to turn off your computer tonight because they are updating it. See you tomorrow, Sam';

  it('checks the length and the three kinds of report, and flags the slips', () => {
    const c = checkWrite(WRITE_MESSAGES, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
    const slip = checkWrite(WRITE_MESSAGES, good.replace('He told me the prices', 'He said me the prices'));
    expect(slip.passed).toBe(false);
    expect(slip.slip).toBeTruthy();
    expect(checkWrite(WRITE_MESSAGES, good.replace(/asked if we could send it by Friday|asked when you wanted to order/g, 'wanted it soon')).missing.length).toBeGreaterThan(0);
  });

  it('accepts a short voicemail report in the module check', () => {
    expect(checkWrite(WRITE_CHECK_M5, 'Dan called this morning. He said he would be late for the meeting because his train was cancelled, and he asked you to call him back after lunch.').passed).toBe(true);
  });
});

describe('the relay model', () => {
  const sits = Object.keys(RELAY) as RelaySituation[];
  const kinds: RelayKind[] = ['statement', 'question', 'request'];
  const whens: RelayWhen[] = ['later', 'now'];

  it('ends every run with a report free of the slips it teaches', () => {
    for (const sit of sits) for (const kind of kinds) for (const when of whens) {
      const s = relaySentence(sit, kind, when);
      expect(reportedSlip(s), s).toBeNull();
      const frames = runRelay({ situation: sit, kind, when }, new Set());
      expect(frames.at(-1)!.state.text).toBe(s);
      if (when === 'later' && kind !== 'request') expect(s, s).toMatch(/\b(said|told|asked)\b/);
      if (when === 'now') expect(s, s).not.toMatch(/\bsaid\b/);
    }
  });

  it('stops on the two broken modes with the wrong sentence and the right one', () => {
    const saidMe = runRelay({ situation: 'supplier', kind: 'statement', when: 'later' }, new Set(['said-me'])).at(-1)!;
    expect(reportedSlip(saidMe.stop!.tool)?.kind).toBe('saidMe');
    const order = runRelay({ situation: 'neighbour', kind: 'question', when: 'later' }, new Set(['q-order'])).at(-1)!;
    expect(reportedSlip(order.stop!.tool)?.kind).toBe('askedOrder');
  });

  it('keeps every object inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const sit of sits) for (const kind of kinds) for (const when of whens) for (const br of [[], ['said-me'], ['q-order']]) {
      const p = { situation: sit, kind, when };
      for (const f of runRelay(p, new Set(br))) for (const o of relayScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${sit} ${kind} ${when} narrow=${narrow}`).toBeLessThanOrEqual(narrow ? 390 : 800);
      }
    }
  });
});

describe('listening questions in module checks', () => {
  it('ends the checks of modules 1 to 4 with one listening question and gives module 5 two', () => {
    for (const [exam, n] of [[MODULE1_EXAM, 1], [MODULE2_EXAM, 1], [MODULE3_EXAM, 1], [MODULE4_EXAM, 1], [MODULE5_EXAM, 2]] as const) {
      const listen = exam.tasks.filter((x) => x.kind === 'quiz' && x.listen);
      expect(listen, exam.id).toHaveLength(n);
      for (const x of listen) {
        if (x.kind !== 'quiz' || !x.listen) continue;
        expect(AUDIO.clips.some((c) => c.id === x.listen!.clip), x.listen.clip).toBe(true);
        expect(x.listen.plays).toBe(2);
      }
      expect(new Set(exam.tasks.map((x) => x.id)).size, exam.id).toBe(exam.tasks.length);
      expect(isQuizCheck(exam)).toBe(true);
    }
  });

  it('puts the recording above its question on the check page', async () => {
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(MODULE5_EXAM.id);
    document.body.append(page.el);
    page.el.querySelector<HTMLButtonElement>('.row .btn.primary')!.click();
    expect(page.el.querySelectorAll('.ex2-listen-how')).toHaveLength(2);
    expect([...page.el.querySelectorAll<HTMLElement>('.ex2-listen-how')].every((g) => !g.hidden)).toBe(true);
    expect(page.el.querySelectorAll('.quiz-item')).toHaveLength(14);
    const card = page.el.querySelector('.ex2-listen-how')!.parentElement!;
    expect(card.querySelector('.ex2-listen')!.compareDocumentPosition(card.querySelector('.quiz-item')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    page.dispose?.();
    page.el.remove();
  });

  it('plays a recording no more than the allowed number of times, across a reload', async () => {
    const { mountPlayer } = await import('../src/engine/audio/player');
    const onCount = vi.fn();
    const host = document.createElement('div'); document.body.append(host);
    const p = mountPlayer(host, { course: 'en-b1', clip: 'lst-m5-1', transcript: 'none', compact: true, maxPlays: 2, usedPlays: 2, onCount });
    const play = host.querySelector<HTMLButtonElement>('button')!;
    expect(play.disabled).toBe(true);
    expect(onCount).not.toHaveBeenCalled();
    p.dispose();
  });
});

describe('role-plays count after enough replies', () => {
  it('needs three replies by default and counts pasted replies by their English lines', () => {
    expect(MIN_REPLIES).toBe(3);
    expect(minReplies(MESSAGES_SCENARIO)).toBe(3);
    expect(countPastedReplies('Sam: Did anyone call?\nMe: Yes, Paolo called.\nMe: He said the order would be late.\nok\nChatGPT: Anything else?\nMe: Nina asked if you could send her the list.', 'Sam')).toBe(3);
    expect(countPastedReplies('hi\nok\nyes')).toBe(0);
  });

  it('does not finish a scenario without the replies, and does with them pasted', async () => {
    setLang('en');
    const { registry } = await import('../src/core/registry');
    const complete = vi.fn();
    const ctx = { level: 'intermediate', complete, record: () => {}, openDoc: () => {}, lessonId: 'x', sectionId: 'y' } as WidgetCtx;
    const host = document.createElement('div'); document.body.append(host);
    const m = registry.widgets.get('roleplay')!.mount(host, { scenario: MESSAGES_SCENARIO }, ctx);
    const finish = [...host.querySelectorAll('button')].find((b) => /without/i.test(b.textContent ?? ''));
    expect(finish).toBeTruthy();
    finish!.click();
    expect(complete).not.toHaveBeenCalled();
    const area = host.querySelector<HTMLTextAreaElement>('.sc-self textarea')!;
    area.value = 'Me: Paolo said the order would be two days late.\nMe: Nina asked if you could send her the price list.\nMe: IT support asked you not to turn off your computer.';
    area.dispatchEvent(new Event('input'));
    [...host.querySelectorAll('button')].find((b) => /my replies/i.test(b.textContent ?? ''))!.click();
    expect(complete).toHaveBeenCalledOnce();
    m.dispose();
  });
});

describe('the rule box counts once it is read', () => {
  it('does not complete on open', async () => {
    const { mountRule } = await import('../src/engine/lang/rule');
    // A browser reports what is on screen; this observer never does, as for a rule scrolled past unseen.
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} });
    const complete = vi.fn();
    const host = document.createElement('div'); document.body.append(host);
    mountRule(host, { cefr: 'B1', title: 'T', rule: 'Use had + past participle.', ru: 'Русское пояснение.' }, { level: 'intermediate', complete, record: () => {}, openDoc: () => {} } as WidgetCtx);
    expect(complete).not.toHaveBeenCalled();
    expect(host.querySelector('.lang-rule-end')).not.toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('module 5', () => {
  it('has nine lessons, work and home situations and two role-plays, free writing and a check with two listening questions and a free answer', () => {
    expect(LESSONS_M5).toHaveLength(9);
    expect(LESSONS_M5.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(MODULE5_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    expect(MODULE5_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(12);
    const sits = Object.values(RELAY).map((s) => s.who);
    expect(sits).toContain('Paolo');
    expect(sits).toContain('Ana');
  });
});

describe('first review pass: findings kept as tests', () => {
  it('accepts a passive told and direct speech in quotes', () => {
    expect(reportedSlip('I was told that the van was broken.')).toBeNull();
    expect(reportedSlip('He asked: “Where is the office?”')).toBeNull();
    expect(reportedSlip('They told us help was on the way.')).toBeNull();
    expect(reportedSlip('He told that he was busy.')?.kind).toBe('toldThat');
  });

  it('counts a free answer passed on in the present as a report', () => {
    expect(checkWrite(WRITE_CHECK_M5, 'Dan called this morning. He says he is stuck in traffic and he will be about half an hour late. He asks if you can start the meeting without him.').passed).toBe(true);
  });

  it('accepts a true report without the step back in the dialogue', () => {
    const line = (clip: string) => DIALOGUE_M5.find((l) => l.clip === clip)!.units!;
    expect(checkReply('He said the new shades are ready.', line('dlg-m5-02'), 'reported').ok).toBe(true);
  });

  it('keeps the time words of the relay right for the day the words are passed on', () => {
    expect(relaySentence('neighbour', 'statement', 'later')).toBe('Ana said she’d be away this week.');
    expect(RELAY.doctor.now.en).toContain('next day');
  });

  it('gives the home role-play the same minimum of replies', async () => {
    const { HOME_SCENARIO } = await import('../src/blocks/en-b1/data-m5');
    expect(minReplies(HOME_SCENARIO)).toBe(3);
    expect(LESSONS_M5.find((l) => l.id === 'en-b1.talk-m5')!.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
  });
});
