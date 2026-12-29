// @vitest-environment jsdom
// Module 6 of English B1, "Defining things": the relative-clause slips of
// Russian speakers, the dialogue and its meaning units, the writing tasks,
// the "which one" model and the module check.

import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import type { QuizItem } from '../src/core/types';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { DIALOGUE_M6, NONDEF, REL_CONTACT, REL_PERSON, REL_THING, REL_WHERE, REL_WHOSE, SHOWROUND_SCENARIO, WORDGAME_SCENARIO, WRITE_CHECK_M6, WRITE_NOTE } from '../src/blocks/en-b1/data-m6';
import { LESSONS_M6, MODULE6_EXAM } from '../src/blocks/en-b1/lessons-m6';
import { WHICH, runWhich, whichScene, whichSentence, type WhichKind, type WhichSituation } from '../src/blocks/en-b1/which';
import { checkGap, checkReply, gradeDictation, normalise, relativeSlip } from '../src/engine/lang/grade';
import { quotesToNextWord } from '../src/engine/audio/player';
import { PHRASAL_SENTENCES_M6 } from '../src/blocks/en-b1/data-m6';
import { checkWrite } from '../src/engine/lang/write';
import { minReplies } from '../src/engine/trainers/scenario';

afterEach(() => { setLang('ru'); document.body.replaceChildren(); localStorage.clear(); });

describe('relative clause slips', () => {
  it('catches the repeated pronoun, which for a person, who for a thing, what after a noun, that after a comma and who’s for whose', () => {
    expect(relativeSlip('The book which I bought it was boring.')?.kind).toBe('relExtra');
    expect(relativeSlip('The email that you sent me it is in my spam folder.')?.kind).toBe('relExtra');
    expect(relativeSlip('The woman who I met her yesterday is a doctor.')?.kind).toBe('relExtra');
    expect(relativeSlip('The café where we have lunch there is round the corner.')?.kind).toBe('relExtra');
    expect(relativeSlip('The neighbour whose her dog barks is Ana.')?.kind).toBe('relExtra');
    expect(relativeSlip('The colleague who he runs the warehouse is Marco.')?.kind).toBe('relExtra');
    expect(relativeSlip('The man which lives upstairs is a doctor.')?.kind).toBe('relWhichPerson');
    expect(relativeSlip('I need someone which speaks Portuguese.')?.kind).toBe('relWhichPerson');
    expect(relativeSlip('This is the printer who never works.')?.kind).toBe('relWhoThing');
    expect(relativeSlip('The thing what I need is a pen.')?.kind).toBe('relWhat');
    expect(relativeSlip('Thanks for everything what you did.')?.kind).toBe('relWhat');
    expect(relativeSlip('Marco, that runs the warehouse, starts at seven.')?.kind).toBe('relCommaThat');
    expect(relativeSlip('The blue lamp, that George made, is on her desk.')?.kind).toBe('relCommaThat');
    expect(relativeSlip('That’s the neighbour who’s dog barks at night.')?.kind).toBe('relWhosWhose');
    expect(relativeSlip('The invoices that you must pay them by Friday are in the blue folder.')?.kind).toBe('relExtra');
    expect(relativeSlip('The invoices that you must pay it by Friday are in the blue folder.')?.kind).toBe('relExtra');
    expect(relativeSlip('The man who he lives upstairs is a doctor.')?.kind).toBe('relExtra');
    expect(relativeSlip('The printer that it never works is in the corner.')?.kind).toBe('relExtra');
    expect(relativeSlip('The colleague who I talked to him was nice.')?.kind).toBe('relExtra');
    expect(relativeSlip('The book I bought it yesterday is great.')?.kind).toBe('relExtra');
    expect(relativeSlip('Marta is the manager which signs the orders.')?.kind).toBe('relWhichPerson');
    expect(relativeSlip('Ines, which works in IT support, is on the second floor.')?.kind).toBe('relWhichPerson');
  });

  it('lets right clauses and other uses of the same words pass', () => {
    for (const s of [
      'The book which I bought was boring.', 'The email you sent me is in my spam folder.', 'The man I gave it to is my brother.',
      'The thing I like about it is the colour.', 'The box that I put it in is under the desk.', 'I think that I need it.',
      'I asked the woman which bus goes to the station.', 'I asked the man what he wanted.', 'I told the client what it means.',
      'Marco, who runs the warehouse, starts at seven.', 'The bus was late, which annoyed everyone.', 'Yes, that is right.',
      'The woman who called this morning is our new client.', 'Where did you go? There was nobody at home.', 'Who’s the man by the window?',
      'This is the café where there is always a queue.', 'The neighbour whose dog barks at night is Ana.', 'It’s the one Marta sent you this morning.',
      'The company who makes our lamps is in Porto.', 'I know, that is a problem.', 'The colleague I was talking to is Marta.',
      'The man who he likes is my brother.', 'This is what you need to do.', 'That is what she eats every day.', 'The problem is what you said.',
      'The key that opens it is on the table.', 'The printer is so old that nobody can fix it.', 'My sister has a friend who really loves her.',
      'Feed my cat, that is very important.', 'Hi Lena, that glass is for the plant.', 'We met Marta, which was nice.', 'The box that it came in is upstairs.',
      'Tell the client I can call her today.', 'The man I gave it to is my brother.', 'Thanks, Marta, that works for me.', 'OK Luca, that sounds good.', 'Thank you Marta, that helps a lot.', 'Café Rio, which we like, is near.', 'The plan that we made works very well.',
    ]) expect(relativeSlip(s), s).toBeNull();
  });

  it('ends every run of the model with a sentence free of the slips it teaches, and every broken run with one', () => {
    for (const sit of Object.keys(WHICH) as WhichSituation[]) for (const kind of ['defining', 'nondefining'] as WhichKind[]) {
      const s = whichSentence(sit, kind);
      expect(relativeSlip(s), s).toBeNull();
      expect(runWhich({ situation: sit, kind }, new Set()).at(-1)!.state.text).toBe(s);
      if (WHICH[sit].dropped) expect(relativeSlip(WHICH[sit].dropped!)).toBeNull();
    }
    for (const sit of Object.keys(WHICH) as WhichSituation[]) {
      const extra = runWhich({ situation: sit, kind: 'defining' }, new Set(['extra'])).at(-1)!;
      expect(relativeSlip(extra.stop!.tool)?.kind, extra.stop!.tool).toBe('relExtra');
      const comma = runWhich({ situation: sit, kind: 'nondefining' }, new Set(['comma-that'])).at(-1)!;
      expect(relativeSlip(comma.stop!.tool)?.kind, comma.stop!.tool).toBe('relCommaThat');
    }
    expect(relativeSlip(runWhich({ situation: 'people', kind: 'defining' }, new Set(['which-person'])).at(-1)!.stop!.tool)?.kind).toBe('relWhichPerson');
    expect(relativeSlip(runWhich({ situation: 'whose', kind: 'defining' }, new Set(['whos'])).at(-1)!.stop!.tool)?.kind).toBe('relWhosWhose');
  });
});

describe('gaps', () => {
  it('reads who’s for whose and were for where as the wrong word, not a typo', () => {
    expect(checkGap('who’s cat', 'whose cat', [])).toBe('wrong');
    expect(checkGap('were we have', 'where we have', [])).toBe('wrong');
    expect(checkGap('whos cat', 'whose cat', [])).not.toBe('ok');
    expect(checkGap('wher we have', 'where we have', [])).toBe('typo');
  });
});

describe('the which-one model', () => {
  const sits = Object.keys(WHICH) as WhichSituation[];
  const kinds: WhichKind[] = ['defining', 'nondefining'];

  it('lights all three before the clause and only the one meant after it', () => {
    for (const sit of sits) {
      const frames = runWhich({ situation: sit, kind: 'defining' }, new Set());
      expect(frames[0].state.lit.filter(Boolean)).toHaveLength(3);
      expect(frames.at(-1)!.state.lit.filter(Boolean)).toHaveLength(1);
      expect(frames.at(-1)!.state.lit[WHICH[sit].target]).toBe(true);
      const non = runWhich({ situation: sit, kind: 'nondefining' }, new Set());
      expect(non[0].state.lit.filter(Boolean)).toHaveLength(1);
      expect(non.at(-1)!.state.note).toBeTruthy();
    }
  });

  it('leaves the pronoun out only where it is the object', () => {
    expect(runWhich({ situation: 'things', kind: 'defining' }, new Set()).some((f) => f.id === 'drop')).toBe(true);
    for (const sit of ['people', 'places', 'whose'] as WhichSituation[]) expect(runWhich({ situation: sit, kind: 'defining' }, new Set()).some((f) => f.id === 'drop'), sit).toBe(false);
  });

  it('keeps every object inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const sit of sits) for (const kind of kinds) for (const br of [[], ['extra'], ['which-person'], ['whos'], ['comma-that']]) {
      const p = { situation: sit, kind };
      for (const f of runWhich(p, new Set(br))) for (const o of whichScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${sit} ${kind} narrow=${narrow}`).toBeLessThanOrEqual(narrow ? 390 : 800);
        expect((o.y ?? 0) + (o.h ?? 0), `${o.key} ${sit} ${kind} narrow=${narrow}`).toBeLessThanOrEqual(narrow ? 560 : 340);
      }
    }
  });

  it('opens a card for every object it draws', () => {
    for (const sit of sits) for (const kind of kinds) for (const f of runWhich({ situation: sit, kind }, new Set())) for (const o of whichScene.objects!(f, { narrow: false, p: { situation: sit, kind }, animate: false })) {
      expect(o.card, o.key).toBeTruthy();
      expect(whichScene.cards![o.card!], o.card).toBeTruthy();
    }
  });
});

describe('the show-around dialogue', () => {
  const line = (clip: string) => DIALOGUE_M6.find((l) => l.clip === clip)!.units!;

  it('accepts every model line with its own units', () => {
    for (const l of DIALOGUE_M6) if (l.units) expect(checkReply(l.text, l.units, 'relative').ok, l.text).toBe(true);
  });

  it('accepts natural answers and refuses the slips', () => {
    expect(checkReply('He’s Luca. He’s the man who runs the warehouse.', line('dlg-m6-02'), 'relative').ok).toBe(true);
    expect(checkReply('That’s Luca, which runs the warehouse.', line('dlg-m6-02'), 'relative').ok).toBe(false);
    expect(checkReply('That’s Luca. He runs the warehouse.', line('dlg-m6-02'), 'relative').ok).toBe(false);
    expect(checkReply('It’s a machine which prints labels for the boxes.', line('dlg-m6-04'), 'relative').ok).toBe(true);
    expect(checkReply('It’s the machine who prints the labels.', line('dlg-m6-04'), 'relative').ok).toBe(false);
    expect(checkReply('There’s a café round the corner that most of us go to.', line('dlg-m6-06'), 'relative').ok).toBe(true);
    expect(checkReply('There’s a café round the corner where most of us go there.', line('dlg-m6-06'), 'relative').ok).toBe(false);
    expect(checkReply('Ask Marta, whose team deals with the orders.', line('dlg-m6-08'), 'relative').ok).toBe(true);
    expect(checkReply('Ask Marta, who’s team deals with the orders.', line('dlg-m6-08'), 'relative').ok).toBe(false);
    expect(checkReply('Yes, it’s the form that Marta sent you.', line('dlg-m6-10'), 'relative').ok).toBe(true);
    expect(checkReply('It’s an order that a client needs very fast.', line('dlg-m6-12'), 'relative').ok).toBe(true);
    expect(checkReply('It’s an order which a client needs it very fast.', line('dlg-m6-12'), 'relative').ok).toBe(false);
  });

  it('matches the unit patterns on the model sentences', () => {
    const f = (s: string) => ` ${normalise(s)} `;
    expect(f('The colleague who runs the warehouse')).toMatch(REL_PERSON);
    expect(f('the machine that prints labels')).toMatch(REL_THING);
    expect(f('the woman whose desk is by the window')).toMatch(REL_WHOSE);
    expect(f('a café where most of us go')).toMatch(REL_WHERE);
    expect(f('the form you need')).toMatch(REL_CONTACT);
    expect(f('I think that he is late')).not.toMatch(REL_THING);
    expect(f('I know who called')).not.toMatch(REL_PERSON);
    for (const s of ['Yes. That is Luca. He runs the warehouse.', 'Ines works in IT support. Her office is on the second floor. That grey box is for lost things.', 'Please check that the door is locked.', 'It is important that you water the plant.', 'I was so busy that I forgot.', 'Please water that plant.'])
      for (const r of [REL_PERSON, REL_THING, REL_CONTACT, REL_WHERE, REL_WHOSE, NONDEF]) expect(f(s), `${s} ${r}`).not.toMatch(r);
    for (const s of ['This week you need to feed the cat twice a day.', 'At the weekend we usually go to the market.']) expect(f(s)).not.toMatch(REL_CONTACT);
    expect(f('Ask Marta where the keys are.')).not.toMatch(REL_WHERE);
    expect(f('Ask the manager where the keys are.')).not.toMatch(REL_WHERE);
    expect(f('I don’t know whose bag it is.')).not.toMatch(REL_WHOSE);
    expect(f('Hi Marta, where are the keys?')).not.toMatch(NONDEF);
    expect(f('Marta, who signs the orders, is our manager.')).not.toMatch(REL_PERSON);
    for (const s of ['Ines is the woman who does our IT support.', 'Ines is the one who’s in charge of IT.', 'It’s the machine that’s for the labels.']) expect(f(s), s).toMatch(REL_PERSON);
    for (const s of ['It’s an order a client needs very quickly.', 'The grey box you see by the door is for lost things.', 'The colleague I was talking to is Marta.', 'The keys Tom needs are in the grey cupboard.', 'The grey box is for things they find.']) expect(f(s), s).toMatch(REL_CONTACT);
    expect(f('The grey box is where people put things they find.')).toMatch(REL_WHERE);
    for (const s of ['Mr Silva, who’s got a spare key, lives opposite.', 'Marta, whom you met yesterday, signs the orders.']) expect(f(s), s).toMatch(NONDEF);
  });

  it('counts pasted replies of both role-plays only with a relative clause', () => {
    for (const s of [SHOWROUND_SCENARIO, WORDGAME_SCENARIO]) {
      expect(minReplies(s)).toBe(3);
      expect(s.selfNeeds?.[0].re.test('it\'s a person who looks after your teeth')).toBe(true);
      expect(s.selfNeeds?.[0].re.test('he looks after your teeth')).toBe(false);
      expect(s.selfNeeds?.[0].re.test('yes. that is luca. he runs the warehouse.')).toBe(false);
    }
  });
});

describe('free writing: a note for the person who takes over', () => {
  const good = 'Hi Tom! Here are a few things you need this week. Marta, who signs the orders, is our manager. Ines is the colleague whose office is next to the kitchen. She fixes the computers. The spare keys are in the grey cupboard by the door. The blue folder has the invoices that we must pay by Friday. Thanks a lot, and see you soon! Sam';

  it('checks the length and the three kinds of clause, and flags the slips', () => {
    const c = checkWrite(WRITE_NOTE, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
    expect(checkWrite(WRITE_NOTE, good.replace('Marta, who signs', 'Marta, that signs')).slip).toBeTruthy();
    expect(checkWrite(WRITE_NOTE, `${good} The report that I wrote it is in the blue folder.`).passed).toBe(false);
    expect(checkWrite(WRITE_NOTE, good.replace('Marta, who signs the orders, is our manager.', 'Marta is our manager.')).missing.length).toBeGreaterThan(0);
  });

  it('accepts a short answer in the module check and flags which for a person', () => {
    expect(checkWrite(WRITE_CHECK_M6, 'Ines is the woman who works in IT support. Her office is on the second floor. The grey box is where people put the things that they find in the office.').passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M6, 'Ines is the woman which works in IT support, on the second floor. The grey box is for things people find in the office.').passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M6, 'Ines works in IT support. Her office is on the second floor. That grey box is for lost things, so put them there.').passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M6, 'Ines works in IT support, and her office is on the second floor. The grey box by the door is where people put things they find in the office.').passed).toBe(true);
  });
});

describe('module 6', () => {
  it('has nine lessons, the model in three of them, two role-plays, free writing and a check with two listening questions and a required free answer', () => {
    expect(LESSONS_M6).toHaveLength(9);
    expect(LESSONS_M6.filter((l) => l.sections.some((s) => s.kind === 'explainer' && s.explainer === 'en-b1.x.which'))).toHaveLength(3);
    expect(LESSONS_M6.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(LESSONS_M6.find((l) => l.id === 'en-b1.talk-m6')!.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
    expect(MODULE6_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(12);
    const listen = MODULE6_EXAM.tasks.filter((x) => x.kind === 'quiz' && x.listen);
    expect(listen).toHaveLength(2);
    for (const x of listen) if (x.kind === 'quiz' && x.listen) expect(AUDIO.clips.some((c) => c.id === x.listen!.clip)).toBe(true);
    const free = MODULE6_EXAM.tasks.find((x) => x.kind === 'write')!;
    expect(free.weight).toBe(4);
    expect(free.required).toBe(true);
    expect(new Set(MODULE6_EXAM.tasks.map((x) => x.id)).size).toBe(MODULE6_EXAM.tasks.length);
    expect(isQuizCheck(MODULE6_EXAM)).toBe(true);
  });

  it('gives every question a Russian explanation and keeps the English one free of Russian', () => {
    const items = [...LESSONS_M6.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items : []))), ...MODULE6_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : []))].filter((q): q is QuizItem => typeof q !== 'string');
    expect(items.length).toBeGreaterThan(30);
    for (const q of items) for (const x of [q.explain, ...(q.kind === 'mcq' ? q.options.map((o) => o.why) : [])].filter(Boolean) as { ru: string; en: string }[]) {
      expect(x.ru, `${q.id}: ${x.en}`).toMatch(/[а-яё]/i);
      expect(x.en, q.id).not.toMatch(/[а-яё]/i);
    }
  });

  it('refers only to clips that exist and voices the dialogue with the two narrators', () => {
    const ids = new Set(AUDIO.clips.map((c) => c.id));
    for (const l of DIALOGUE_M6) expect(ids.has(l.clip), l.clip).toBe(true);
    for (const n of [1, 2, 3, 4, 5]) expect(ids.has(`dict-m6-${n}`)).toBe(true);
    for (const id of ['story-newcomer', 'gaps-defining', 'lst-m6-1', 'lst-m6-2']) expect(ids.has(id), id).toBe(true);
  });
});

describe('fixes from the interactives review', () => {
  it('catches a pronoun repeated after a preposition or before a phrase, and that after a comma before works', () => {
    expect(relativeSlip('There’s a small café round the corner which most of us go to it.')?.kind).toBe('relExtra');
    expect(relativeSlip('Yes, it’s the one that Marta sent it to you this morning.')?.kind).toBe('relExtra');
    expect(relativeSlip('The grey box is the box that people put things in it.')?.kind).toBe('relExtra');
    expect(relativeSlip('Ines, that works in IT support, has an office on the second floor.')?.kind).toBe('relCommaThat');
    expect(relativeSlip('That’s Luca which runs the warehouse.')?.kind).toBe('relWhichPerson');
    expect(relativeSlip('It’s an order what a client needs very quickly.')?.kind).toBe('relWhat');
    for (const ok of ['It’s a pity that we have to pay for it.', 'Ines, that works for me.', 'Great, that sounds good.', 'The café which most of us go to is round the corner.', 'Marta, that helps a lot, thanks.'])
      expect(relativeSlip(ok), ok).toBeNull();
  });

  it('reads one relative word for another as the wrong word, not a spelling slip', () => {
    expect(checkGap('what prints', 'that prints', ['which prints'])).toBe('wrong');
    expect(checkGap('what', 'that', ['which'])).toBe('wrong');
    expect(checkGap('who cat', 'whose cat')).toBe('wrong');
    expect(checkGap('taht prints', 'that prints')).toBe('typo');
  });

  it('fails a dictation sentence on a comma round the clause when the widget asks for commas', () => {
    const ref = 'The woman who called this morning is our new client.';
    expect(gradeDictation(ref, 'The woman, who called this morning, is our new client.', { commas: true }).passed).toBe(false);
    expect(gradeDictation(ref, 'The woman, who called this morning, is our new client.').passed).toBe(true);
    expect(gradeDictation('Marco, who runs the warehouse, starts at seven.', 'Marco who runs the warehouse starts at seven.', { commas: true }).counts.comma).toBe(2);
    const dict = LESSONS_M6.find((l) => l.id === 'en-b1.dictation-m6')!.sections.find((x) => x.id === 'dictation') as { props: { commas?: boolean } };
    expect(dict.props.commas).toBe(true);
  });

  it('reads a word that sounds the same in a dictation as a spelling slip', () => {
    const r = gradeDictation('the colleague I was talking to', 'the colleague I was talking too');
    expect(r.counts.spelling).toBe(1);
    expect(r.counts.wrong).toBe(0);
  });

  it('lists every relative slip of a note at once', () => {
    const text = 'Hi Tom! Marta, which signs the orders, sits by the window. The blue folder, that is on my desk, has the invoices. The keys are in the cupboard where we keep the paper. Ines, whose office is next to the kitchen, fixes the computers. See you soon, Liz';
    const c = checkWrite(WRITE_NOTE, text);
    expect(c.slips.length).toBe(2);
    expect(c.passed).toBe(false);
  });

  it('names a repeated pronoun in a gap instead of the authored hint', async () => {
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const el = document.createElement('div');
    document.body.append(el);
    mountGaps(el, { text: 'We need someone [who speaks Portuguese|?A person: who or that + speaks.].' }, { lessonId: 't', sectionId: 'g', complete: () => undefined, record: () => undefined } as never);
    (el.querySelector('input') as HTMLInputElement).value = 'who he speaks Portuguese';
    (el.querySelector('button') as HTMLButtonElement).click();
    expect(el.querySelector('.lang-gap-note')?.textContent).toContain('who he speaks');
  });

  it('accepts a name with a clause after it in the dialogue', () => {
    const line = DIALOGUE_M6.find((l) => l.clip === 'dlg-m6-02')!;
    expect(checkReply('It’s Luca who runs the warehouse. Call him when an order is late.', line.units!, 'relative').ok).toBe(true);
  });

  it('catches who with a noun of its own for whose', () => {
    expect(relativeSlip('Ines, who office is next to the kitchen, fixes the computers.')?.kind).toBe('relWhosWhose');
    expect(relativeSlip('Ask the man who car is outside.')?.kind).toBe('relWhosWhose');
  });

  it('does not put the right option in a cycling place', () => {
    const items = MODULE6_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' && !x.listen && typeof x.item !== 'string' ? [x.item as { options: { correct?: boolean }[] }] : []));
    const places = items.map((q) => q.options.findIndex((o) => o.correct));
    expect(places.every((p, i) => p === i % 3)).toBe(false);
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it('moves an opening quotation mark to the word it opens', () => {
    const w = (xs: string[]) => xs.map((x) => ({ w: x, line: 0 }));
    expect(quotesToNextWord(w(['I', 'said,"', "It's", 'a', 'thing."']))).toEqual(['I', 'said,', '"It\'s', 'a', 'thing."']);
    expect(quotesToNextWord(w(['He', 'said,"', 'teeth.""', 'A', 'dentist!"']))).toEqual(['He', 'said,', '"teeth."', '"A', 'dentist!"']);
  });

  it('has one gap in every phrasal-verb sentence', () => {
    for (const x of PHRASAL_SENTENCES_M6) expect(x.text.split('___').length, x.text).toBe(2);
  });
});
