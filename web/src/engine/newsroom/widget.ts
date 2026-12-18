// The newsroom desk: the clock and budget, a row of jumps to the parts of the
// desk, contacts and the conversation on the line (with the AI request right
// under the question), the feed, places, documents, a free-text move, the
// notebook, the story editor with claim links, the competitor and the
// debrief. The page re-renders from the game state after every action; the
// state is rebuilt from the saved action log, so a reload continues the same
// game, and the draft of the story is saved as it is typed.

import { downloadFile, h } from '../../core/dom';
import { lang, type Bi } from '../../core/i18n';
import type { Level, Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { randomSeed } from '../deptsim/model';
import { ai } from '../ai/service';
import { mappingPrompt, parseMapping, statement } from './claims';
import { debrief, debriefMarkdown, type Debrief } from './debrief';
import { exchange, type Exchange, type ExchangeAi } from './exchange';
import { LEVEL_TEXT, AXIS_TEXT, DISPUTED_TEXT, GOOD_TEXT, LEGAL_TEXT, MOVE_TEXT, NOTE_TEXT, OUTCOME_TEXT, REJECT_TEXT, STYLE_TEXT, TRUTH_TEXT, UNSUPPORTED_TEXT, describeEntry, explainCritical, falseFix, fillN } from './explain';
import { COST, apply, newGame, replay } from './game';
import { newsScenarioFor } from './registry';
import { S, nplural, quote, tx } from './strings';
import { competitorSchedule, doc, fact, inLevel, mildVariant, prose, source, visibleFeed, wallClock } from './world';
import { DIFFICULTIES, type Action, type ClaimTag, type Difficulty, type GameState, type Scenario } from './types';

export const css = `
.newsroom { width:100%; max-width:760px; margin-inline:auto; display:grid; gap:14px; overflow-wrap:anywhere; }
.newsroom *, .newsroom *::before { box-sizing:border-box; min-width:0; }
.newsroom [hidden] { display:none!important; }
.newsroom section { border-top:1px solid var(--line,#d8dee9); padding-top:10px; display:grid; gap:8px; scroll-margin-top:calc(var(--top-h, 54px) + 64px); }
.newsroom h4 { margin:0; }
.newsroom section { scroll-margin-top:calc(var(--top-h, 54px) + 90px); }
.newsroom .nr-bar { position:sticky; top:var(--top-h, 54px); z-index:2; background:var(--bg,#fff); display:grid; gap:6px; padding:6px 0; border-bottom:1px solid var(--line,#d8dee9); font-variant-numeric:tabular-nums; }
.newsroom .nr-row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.newsroom .nr-jump { display:flex; flex-wrap:wrap; gap:6px; }
.newsroom .nr-jump button { font-size:0.85rem; padding:2px 8px; }
.newsroom ul { margin:0; padding-left:20px; display:grid; gap:6px; }
.newsroom textarea, .newsroom input[type=text] { width:100%; font:inherit; }
.newsroom pre { white-space:pre-wrap; max-height:320px; overflow:auto; font-size:13px; }
.newsroom .nr-turn-reporter { font-style:italic; }
.newsroom .nr-exchange { border:1px solid var(--line,#d8dee9); border-radius:6px; padding:8px; display:grid; gap:8px; }
.newsroom table { border-collapse:collapse; width:100%; font-size:14px; }
.newsroom td, .newsroom th { border-bottom:1px solid var(--line,#d8dee9); padding:4px; text-align:left; vertical-align:top; }
.newsroom .nr-false { color:var(--bad,#b42318); }
.newsroom .nr-good { color:var(--ok,#067647); }
.newsroom .nr-msg { border-left:3px solid var(--warn,#b54708); padding:4px 10px; margin:0; }
.newsroom .nr-table { overflow-x:auto; }
.newsroom table, .newsroom th, .newsroom td { overflow-wrap:normal; word-break:normal; hyphens:auto; }
.newsroom td.nr-num, .newsroom td.nr-time { white-space:nowrap; }
@media (max-width: 600px) {
  .newsroom .nr-bar { gap:2px; padding:3px 0; font-size:0.85rem; }
  .newsroom .nr-jump { flex-wrap:nowrap; overflow-x:auto; }
  .newsroom .nr-jump button { white-space:nowrap; padding:1px 6px; flex:none; }
  .newsroom table { font-size:13px; }
}
`;

interface Saved {
  version: 1;
  seed: number;
  difficulty: Difficulty;
  actions: Action[];
  started: boolean;
  /** The story being written, kept across reloads. */
  draft?: { headline: string; body: string; tags: ClaimTag[] };
}

const key = (id: string) => `dt.newsroom.${id}`;
function load(id: string): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as Saved | null;
    if (!s || s.version !== 1 || !Number.isInteger(s.seed) || !DIFFICULTIES.includes(s.difficulty) || !Array.isArray(s.actions)) return null;
    return s;
  } catch {
    return null;
  }
}
function save(id: string, s: Saved): void {
  try {
    localStorage.setItem(key(id), JSON.stringify(s));
  } catch {
    /* Storage is optional. */
  }
}

/** The difficulty a level starts with; the learner can change it before the shift. */
const DEFAULT_DIFFICULTY: Record<Level, Difficulty> = { beginner: 'soft', intermediate: 'like-life', experienced: 'hard' };

export function mountNewsroom(el: HTMLElement, props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai()): Mounted {
  const id = props && typeof props === 'object' && 'scenario' in props ? (props as { scenario: unknown }).scenario : undefined;
  const base = typeof id === 'string' ? newsScenarioFor(id, lang() === 'en' ? 'en' : 'ru') : undefined;
  const root = h('div.newsroom');
  const style = h('style', {}, css);
  el.append(style, root);
  if (!base) {
    root.textContent = tx(S.missing);
    return { dispose: () => { root.remove(); style.remove(); } };
  }
  // Beginners and schoolchildren play the mild variant: injuries, no death.
  const mild = ctx.level === 'beginner';
  const sc: Scenario = mild ? mildVariant(base) : base;
  let saved: Saved = load(sc.id) ?? { version: 1, seed: randomSeed(), difficulty: DEFAULT_DIFFICULTY[ctx.level] ?? 'like-life', actions: [], started: false };
  let state: GameState = replay(sc, saved.seed, saved.difficulty, saved.actions);
  let question = '';
  let freeText = '';
  let headline = saved.draft?.headline ?? state.versions.at(-1)?.headline ?? '';
  let body = saved.draft?.body ?? state.versions.at(-1)?.text ?? '';
  let tags: ClaimTag[] = saved.draft?.tags ?? [];
  let tagNote = '';
  let pendingEx: { prompt: string; ex: Exchange } | null = null;
  let mappingEx: { prompt: string; ex: Exchange } | null = null;
  let completed = false;
  let draftTimer: ReturnType<typeof setTimeout> | undefined;

  const saveDraft = () => {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { saved = { ...saved, draft: { headline, body, tags } }; save(sc.id, saved); }, 300);
  };

  /** The lesson is done when the shift is over with no error that harms people and a grade of at least PASS_GRADE. */
  const maybeComplete = () => {
    if (state.over && !completed && shiftPassed(debrief(sc, state))) {
      completed = true;
      ctx.complete();
    }
  };

  function act(a: Action) {
    const next = apply(sc, state, a);
    saved = { ...saved, actions: [...saved.actions, a], started: true, draft: { headline, body, tags } };
    save(sc.id, saved);
    state = next;
    maybeComplete();
    draw();
  }

  const btn = (label: string, onclick: () => void, disabled = false, focusKey?: string) => {
    const b = h('button.btn', { type: 'button' }, label) as HTMLButtonElement;
    b.onclick = onclick;
    b.disabled = disabled;
    if (focusKey) b.dataset.focus = focusKey;
    return b;
  };
  const clock = (m: number) => wallClock(sc, m);

  function setup(): HTMLElement {
    const radios = h('div.nr-row', { role: 'radiogroup', 'aria-label': tx(S.level) });
    for (const d of DIFFICULTIES) {
      const r = h('input', { type: 'radio', name: `nr-level-${sc.id}`, value: d }) as HTMLInputElement;
      r.checked = saved.difficulty === d;
      r.onchange = () => { saved = { ...saved, difficulty: d }; state = newGame(sc, saved.seed, d); };
      radios.append(h('label', {}, r, ' ', tx(S[d])));
    }
    const seed = h('input', { type: 'number', min: 0, max: 0xffffffff, value: saved.seed }) as HTMLInputElement;
    seed.onchange = () => {
      const n = Number(seed.value);
      if (Number.isInteger(n) && n >= 0 && n <= 0xffffffff) saved = { ...saved, seed: n };
      seed.value = String(saved.seed);
    };
    return h('section', {}, h('div', {}, tx(S.level), radios), h('p.small', {}, tx(S.levelHelp)), h('label', {}, tx(S.seed), ' ', seed), btn(tx(S.start), () => {
      saved = { ...saved, started: true, actions: [] };
      state = newGame(sc, saved.seed, saved.difficulty);
      save(sc.id, saved);
      draw();
    }));
  }

  /** The exchange with the learner's AI for a pending reveal or classification. */
  function pendingBlock(): HTMLElement | null {
    const p = state.pending;
    if (!p) {
      pendingEx?.ex.dispose();
      pendingEx = null;
      return null;
    }
    if (pendingEx?.prompt !== p.prompt) {
      pendingEx?.ex.dispose();
      pendingEx = { prompt: p.prompt, ex: exchange(p.prompt, (text) => act({ type: 'reply', text }), service) };
    }
    return pendingEx.ex.el;
  }

  /** The last action was a free-text move, or the AI's reply to one. */
  const afterFree = () => {
    const last = state.log.at(-1)?.action.type;
    return last === 'free' || (last === 'reply' && state.log.at(-2)?.action.type === 'free');
  };

  /** What the last action means for the learner, when it needs saying. */
  function lastMessage(): HTMLElement | null {
    const last = state.log.at(-1);
    if (!last) return null;
    let text = '';
    if (last.fallback) text = tx(MOVE_TEXT.fallback);
    else if (last.reasons?.length) text = last.reasons.map((r) => tx(REJECT_TEXT[r])).join(' ');
    else if (last.noMove) text = tx(MOVE_TEXT.noMove);
    else if (last.note.startsWith('could not classify')) text = tx(S.classifyFailed);
    else if (last.action.type === 'reply' && last.rejected?.length && !(last.learned ?? []).length) text = tx(S.droppedFacts);
    else if (last.action.type === 'visit' && !last.note.startsWith('not enough') && !(last.learned ?? []).length) text = tx(S.visitNothing);
    else if (last.action.type === 'publish' && state.versions.length) {
      // A harmful sentence fails the shift the moment it is published, as in a real newsroom: say so at once.
      const at = state.versions.at(-1)!.at;
      const bad = debrief(sc, state).critical.find((c) => c.at === at);
      if (bad) text = tx(S.harmNow).replace('{s}', quote(bad.sentence));
    }
    return text ? h('p.nr-msg', { role: 'status' }, text) : null;
  }

  function feed(): HTMLElement {
    const posts = visibleFeed(sc, state.seed, state.difficulty, state.clock).reverse();
    return h('section', { id: `${sc.id}-feed` }, h('h4', {}, tx(S.feed)), h('ul', {}, ...posts.map((p) => h('li', {},
      h('strong', {}, prose(p.author)), ` · ${clock(p.at)} · ${nplural(p.sharesNow, S.shares)}`, h('div', {}, prose(p.text)),
      p.image ? h('div', {}, h('em', {}, `[${prose(p.image)}]`), ' ', state.checked.includes(p.id) ? null : btn(tx(S.checkImage), () => act({ type: 'check-image', post: p.id }), state.over)) : null))));
  }

  function contacts(pend: HTMLElement | null): HTMLElement {
    const list = h('ul', {}, ...state.contacts.map((cid) => {
      const s = source(sc, cid);
      const trust = state.trust[cid] ?? s.trust;
      const mood = trust >= 60 ? S.moodOpen : trust >= 35 ? S.moodCautious : S.moodCold;
      return h('li', {}, h('strong', {}, prose(s.name)), `, ${prose(s.role)} `, state.line === cid ? h('em', {}, `${tx(S.onLine)} · ${tx(mood)}`) : btn(`${tx(S.call)} (${COST.call + s.delay[0]}–${COST.call + s.delay[1]} ${tx(S.minutes)})`, () => act({ type: 'call', source: cid }), state.over));
    }));
    const out = h('section', { id: `${sc.id}-talk` }, h('h4', {}, tx(S.contacts)), list);
    if (state.line) {
      const convo = state.conversations[state.line]?.turns ?? [];
      const q = h('textarea', { rows: 2, 'aria-label': tx(S.question), 'data-focus': 'question' }) as HTMLTextAreaElement;
      q.value = question;
      q.oninput = () => { question = q.value; };
      const line = state.line;
      out.append(
        h('div', {}, ...convo.map((tn) => h('p', { class: tn.who === 'reporter' ? 'nr-turn-reporter' : '' }, `${clock(tn.at)} ${tn.who === 'reporter' ? '—' : `${prose(source(sc, line).name)}:`} ${tn.text}`))),
        h('label', {}, `${tx(S.questionTo)} ${prose(sourceWho(source(sc, line)))}`, q),
        btn(tx(S.ask), () => { if (question.trim()) { const text = question.trim(); question = ''; act({ type: 'ask', source: line, text }); } }, state.over, 'ask'),
      );
    }
    // The AI request for a person's answer sits right under the question, and so does the reason a pasted answer was not accepted.
    const why = !afterFree() ? lastMessage() : null;
    if (why && state.log.at(-1)?.action.type === 'reply') out.append(why);
    if (pend && state.pending?.kind === 'reveal') out.append(pend);
    return out;
  }

  function places(): HTMLElement {
    return h('section', { id: `${sc.id}-field` }, h('h4', {}, tx(S.places)), h('ul', {}, ...sc.places.map((p) => h('li', {}, prose(p.name), ` · ${p.minutes} ${tx(S.minutes)} · ${tx(S.cost)} ${p.cost} ${tx(S.nords)} `, btn(tx(S.go), () => act({ type: 'visit', place: p.id }), state.over || p.cost > state.budget)))));
  }

  function docs(): HTMLElement {
    // A document appears in the list only once it can be requested: earlier it would give away the turns of the shift.
    const requestable = sc.docs.filter((d) => d.obtain.by === 'request' && inLevel(d, state.difficulty) && !state.docs.includes(d.id) && state.clock >= d.obtain.from);
    return h('section', {}, h('h4', {}, tx(S.docs)),
      h('ul', {}, ...requestable.map((d) => {
        const due = state.requested[d.id];
        const from = d.obtain.by === 'request' ? d.obtain.from : 0;
        return h('li', {}, prose(d.title), ' ', due !== undefined ? `${tx(S.due)} ${clock(due)}` : state.clock < from ? '' : btn(tx(S.request), () => act({ type: 'request', doc: d.id }), state.over));
      })),
      ...state.docs.map((did) => { const d = doc(sc, did); return h('details', {}, h('summary', {}, prose(d.title)), h('p', {}, prose(d.text))); }));
  }

  function freeMove(pend: HTMLElement | null): HTMLElement {
    const ta = h('textarea', { rows: 2, 'aria-label': tx(S.free), 'data-focus': 'free' }) as HTMLTextAreaElement;
    ta.value = freeText;
    ta.oninput = () => { freeText = ta.value; };
    // The answer to a free-text move appears right under the field where it was typed.
    const here = afterFree() ? lastMessage() : null;
    return h('section', {}, h('h4', {}, tx(S.free)), ta, here, h('div.nr-row', {},
      btn(tx(S.freeGo), () => { if (freeText.trim()) { const text = freeText.trim(); freeText = ''; act({ type: 'free', text }); } }, state.over),
      ...[15, 30, 60].map((m) => btn(`${tx(S.wait)} ${m} ${tx(S.minutes)}`, () => act({ type: 'wait', minutes: m }), state.over))),
      pend && state.pending?.kind === 'classify' ? pend : null);
  }

  /** The notebook says where each fact came from; a rumour stays a rumour, in the words of the post. */
  function notes(): HTMLElement {
    const via = { source: S.viaSource, doc: S.viaDoc, observed: S.viaObserved } as const;
    const posts = visibleFeed(sc, state.seed, state.difficulty, state.clock);
    const shownPosts = new Set<string>();
    const whence = (e: { kind: string; ref: string }) => {
      if (e.kind === 'source') return `${tx(via.source)}: ${prose(source(sc, e.ref).name)}`;
      if (e.kind === 'doc') return `${tx(via.doc)} ${quote(prose(doc(sc, e.ref).title))}${doc(sc, e.ref).authentic ? '' : `, ${tx(S.unchecked)}`}`;
      const place = sc.places.find((p) => p.id === e.ref);
      return place ? `${tx(via.observed)}: ${prose(place.name)}` : tx(via.observed);
    };
    const items = Object.entries(state.evidence).map(([fid, ev]) => {
      const solid = ev.filter((e) => e.kind !== 'feed' && e.origin !== 'feed');
      const retold = ev.filter((e) => e.kind === 'source' && e.origin === 'feed');
      if (!solid.length) {
        const post = posts.find((p) => p.asserts.includes(fid));
        // One post can carry two rumours; the notebook shows the post once.
        if (post && shownPosts.has(post.id)) return null;
        if (post) shownPosts.add(post.id);
        const who = [...new Set(retold.map((e) => `${prose(source(sc, e.ref).name)} ${tx(S.retells)}`))];
        return h('li', {}, `${tx(S.rumourPost)}${post ? ` (${prose(post.author)}): ${quote(prose(post.text))}` : ''}`, who.length ? `; ${who.join('; ')}` : '');
      }
      // What only people said stays their words: «рабочий у проходной говорит: …», not a fact in the reporter's voice.
      if (solid.every((e) => e.kind === 'source')) {
        const names = [...new Set(solid.map((e) => prose(source(sc, e.ref).name)))];
        return h('li', {}, `${names.length > 1 ? `${names.slice(0, -1).join(', ')} ${lang() === 'en' ? 'and' : 'и'} ${names.at(-1)}` : names[0]} ${tx(names.length > 1 ? S.sayPlural : S.says)}: ${quote(statement(sc, fid))}`);
      }
      return h('li', {}, statement(sc, fid).replace(/\.$/, ''), ` (${[...new Set(solid.map(whence))].join('; ')})`);
    });
    return h('section', { id: `${sc.id}-notes` }, h('h4', {}, tx(S.notes)), h('ul', {}, ...items));
  }

  function storyEditor(): HTMLElement {
    const hl = h('input', { type: 'text', 'aria-label': tx(S.headline), 'data-focus': 'headline' }) as HTMLInputElement;
    hl.value = headline;
    const ta = h('textarea', { rows: 8, 'aria-label': tx(S.body), 'data-focus': 'body' }) as HTMLTextAreaElement;
    ta.value = body;
    const tagBox = h('div');
    const startMapping = btn(tx(S.tagAi), () => {
      const prompt = mappingPrompt(sc, state, headline, body);
      mappingEx?.ex.dispose();
      const snapshot = { headline, body };
      mappingEx = { prompt, ex: exchange(prompt, (reply) => {
        const r = parseMapping(sc, reply, snapshot.headline, snapshot.body);
        tags = r.accepted;
        tagNote = fillTags(r.accepted.length, r.rejected.length);
        mappingEx?.ex.dispose();
        mappingEx = null;
        saveDraft();
        draw();
      }, service) };
      draw();
    }, state.over || !body.trim());
    hl.oninput = () => { headline = hl.value; saveDraft(); };
    ta.oninput = () => { body = ta.value; startMapping.disabled = state.over || !body.trim(); saveDraft(); };
    if (mappingEx) tagBox.append(mappingEx.ex.el);
    if (tags.length || tagNote) tagBox.append(h('p', {}, tagNote), h('ul', {}, ...tags.map((tg) => h('li', {}, `${statement(sc, tg.fact).replace(/\.$/, '')}: ${quote(tg.quote)}`))));
    const publish = btn(tx(state.versions.length ? S.update : S.publish), () => {
      if (!body.trim()) return;
      // A story without a headline gets its first sentence as one, cut at a word.
      if (!headline.trim()) { const first = body.trim().split(/(?<=[.!?…])\s/)[0]; headline = first.length > 100 ? `${first.slice(0, first.lastIndexOf(' ', 100))}…` : first.replace(/\.$/, ''); }
      act({ type: 'publish', headline, text: body, tags });
    }, state.over);
    // What publishing just did (a harmful sentence, for one) is said right under the button.
    const justPublished = state.log.at(-1)?.action.type === 'publish' ? lastMessage() : null;
    return h('section', { id: `${sc.id}-story` }, h('h4', {}, tx(S.story)), h('label', {}, tx(S.headline), hl), h('label', {}, tx(S.body), ta), startMapping, tagBox, publish, justPublished,
      ...state.versions.map((v) => h('p', {}, `${tx(S.published)} ${clock(v.at)}: ${v.headline}`)));
  }

  function competitor(): HTMLElement {
    const items = competitorSchedule(sc, state.seed, state.difficulty).filter((c) => c.at <= state.clock);
    return h('section', {}, h('h4', {}, `${tx(S.competitor)}: ${prose(sc.competitor.name)}`), h('ul', {}, ...items.map((c) => h('li', {}, `${clock(c.at)} ${prose(c.headline)}`))));
  }

  function debriefView(): HTMLElement {
    const d = debrief(sc, state);
    const md = debriefMarkdown(sc, state, d);
    const out = h('section', {}, h('h4', {}, tx(S.debrief)),
      h('p', {}, h('strong', {}, d.outcome === 'graded' ? fillN(OUTCOME_TEXT.graded, d.grade ?? 0) : tx(OUTCOME_TEXT[d.outcome]))),
      h('p', { class: shiftPassed(d) ? 'nr-good' : 'nr-msg' }, tx(shiftPassed(d) ? S.passRule : S.retry).replace('{n}', String(PASS_GRADE)).replace('{f}', String(PASS_FACTS))));
    if (d.critical.length) {
      out.append(h('h4', {}, tx(S.critical)), h('ul', {}, ...d.critical.map((c) => {
        const x = explainCritical(c);
        return h('li.nr-false', {}, `${clock(c.at)} ${quote(c.sentence)}. ${tx(x.what)}`, h('div', {}, `${tx(S.rule)}: ${tx(x.rule)}`), h('div', {}, `${tx(S.better)}: ${tx(x.better)}`));
      })));
    }
    if (d.good.length) out.append(h('h4', {}, tx(S.good)), h('ul', {}, ...d.good.map((g) => h('li.nr-good', {}, tx(GOOD_TEXT[g])))));
    if (d.speedGap !== null) out.append(h('p', {}, speedLine(d.speedGap, d.competitor.items[0]?.at)));
    if (d.notes.length) out.append(h('h4', {}, tx(S.notesNote)), h('ul', {}, ...d.notes.map((n) => h('li', {}, tx(NOTE_TEXT[n])))));
    out.append(h('div.nr-table', {}, h('table', {}, h('caption', {}, tx(S.axes)), h('tr', {}, h('th', {}, tx(S.colAxis)), h('th', {}, tx(S.colScore)), h('th', {}, tx(S.colMeaning))),
      ...(Object.keys(AXIS_TEXT) as (keyof typeof AXIS_TEXT)[]).map((k) => h('tr', {}, h('td', {}, tx(AXIS_TEXT[k].label)), h('td.nr-num', {}, String(d.scores[k])), h('td.small', {}, tx(AXIS_TEXT[k].explain)))))));
    const last = d.versions.at(-1);
    if (last) {
      const based = last.claims.filter((c) => c.truth === 'true' && c.facts.length && !c.harm.length && !d.critical.some((x) => x.sentence === c.sentence));
      // The level of a sentence is that of its weakest fact; when the facts differ, say which one is weakest.
      const weakest = (c: (typeof based)[number]) => c.facts.length > 1 && c.facts.some((f) => f.level !== c.level) ? c.facts.find((f) => f.level === c.level) : undefined;
      if (based.length) out.append(h('h4', {}, tx(S.sourcingTitle)), h('ul', {}, ...based.map((c) => {
        const w = weakest(c);
        return h('li', {}, `${quote(c.sentence)} — ${tx(LEVEL_TEXT[c.level])}${w ? `; ${tx(S.weakest)} ${quote(statement(sc, w.id))}` : ''}`, c.level < 3 ? h('div.small', {}, tx(S.sourcingHint)) : null);
      })));
    }
    if (d.forged.length) out.append(h('h4', {}, tx(S.forgedTitle)), h('ul', {}, ...d.forged.map((f) => h('li', {}, h('strong', {}, f.title), h('ul', {}, ...f.defects.map((x) => h('li', {}, x)))))));
    out.append(h('h4', {}, tx(S.falseClaims)), h('ul', {}, ...(d.falseClaims.length ? d.falseClaims.map((c) => h('li.nr-false', {}, `${clock(c.at)} ${quote(c.sentence)}`, h('div.small', {}, c.facts.map((f) => prose(fact(sc, f).statement)).join(' ')), ...falseFix(sc, c.facts).map((f) => h('div', {}, `${tx(S.better)}: ${f}`)))) : [h('li', {}, tx(S.none))])));
    if (d.outdated.length) out.append(h('h4', {}, tx(S.outdatedTitle)), h('ul', {}, ...d.outdated.map((c) => h('li', {}, quote(c.sentence), h('div.small', {}, tx(S.outdatedHint).replace('{x}', quote(statement(sc, fact(sc, c.facts[0]).supersededBy ?? c.facts[0]))))))));
    if (d.unsupported.length) out.append(h('h4', {}, tx(S.unsupportedTitle)), h('ul', {}, ...d.unsupported.map((c) => {
      const claim = d.versions.flatMap((v) => v.claims).find((x) => x.sentence === c.sentence);
      return h('li', {}, `${clock(c.at)} ${quote(c.sentence)}`, claim?.unsupported ? h('div.small', {}, tx(UNSUPPORTED_TEXT[claim.unsupported])) : null);
    })));
    if (d.disputed.length) out.append(h('h4', {}, tx(S.disputedTitle)), h('ul', {}, ...d.disputed.map((c) => h('li', {}, `${quote(c.sentence)}: ${prose(fact(sc, c.fact).statement)}`, h('div.small', {}, tx(DISPUTED_TEXT[c.why]))))));
    if (d.lede) out.append(h('h4', {}, tx(S.ledeTitle)), h('p', {}, quote(d.lede.sentence)), h('p', { class: d.lede.keyFact && d.lede.source ? 'nr-good' : '' }, d.lede.keyFact && d.lede.source ? tx(S.ledeGood) : [!d.lede.keyFact ? tx(S.ledeNoFact) : '', !d.lede.source ? tx(S.ledeNoSource) : ''].filter(Boolean).join(' ')));
    if (d.style.length) out.append(h('h4', {}, tx(S.styleTitle)), h('ul', {}, ...d.style.map((x) => h('li', {}, `${quote(x.sample)}. ${tx(STYLE_TEXT[x.kind])}`))));
    if (d.legal.length) out.append(h('h4', {}, tx(S.legalTitle)), h('ul', {}, ...d.legal.map((l) => h('li', {}, tx(S.legalLine).replace('{s}', quote(l.sentence)).replace('{r}', tx(LEGAL_TEXT[l.exposure]))))));
    const late = d.missed.filter((m) => fact(sc, m).from > state.clock);
    out.append(h('h4', {}, tx(S.missed)), late.length ? h('p.small', {}, tx(S.missedLate).replace('{end}', clock(sc.length)).replace('{t}', clock(state.clock))) : '', h('ul', {}, ...(d.missed.length ? d.missed.map((m) => { const where = whereToFind(sc, m); return h('li', {}, statement(sc, m), where ? h('div.small', {}, `${tx(S.whereFind)} ${where}.`) : null); }) : [h('li', {}, tx(S.none))])));
    out.append(h('h4', {}, tx(S.truthTable)), h('div.nr-table', {}, h('table', {}, h('tr', {}, h('th', {}, tx(S.colFact)), h('th', {}, tx(S.colTruth)), h('th', {}, tx(S.colFound))),
      ...d.truth.map((r) => h('tr', {}, h('td', {}, r.statement), h('td', {}, tx(TRUTH_TEXT[r.truth])), h('td.nr-time', {}, r.foundAt !== undefined ? clock(r.foundAt) : '—'))))));
    out.append(h('h4', {}, tx(S.timeline)), h('div.nr-table', {}, h('table', {}, h('tr', {}, h('th', {}, tx(S.colTime)), h('th', {}, tx(S.colAction)), h('th', {}, tx(S.colLearned))),
      ...state.log.map((e) => h('tr', {}, h('td.nr-time', {}, clock(e.done ?? e.at)), h('td', {}, describeEntry(sc, e)), h('td', {}, (e.learned ?? []).map((f) => statement(sc, f)).join(' ')))))));
    out.append(btn(tx(S.export), () => downloadFile(`${sc.id}-${state.seed}.md`, md, 'text/markdown;charset=utf-8')));
    return out;
  }

  function jumps(): HTMLElement {
    const go = (label: string, part: string) => btn(label, () => root.querySelector(`[id="${sc.id}-${part}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    return h('nav.nr-jump', { 'aria-label': tx(S.jump) }, go(tx(S.jumpTalk), 'talk'), go(tx(S.jumpFeed), 'feed'), go(tx(S.jumpField), 'field'), go(tx(S.jumpNotes), 'notes'), go(tx(S.jumpStory), 'story'));
  }

  function draw() {
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const active = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    const focusKey = active && root.contains(active) ? active.dataset.focus : undefined;
    const caret = active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement ? active.selectionStart : null;
    root.replaceChildren();
    root.append(h('h3', {}, prose(sc.title)), h('p', {}, prose(sc.premise)));
    if (mild) root.append(h('p.small.muted', {}, tx(S.mild)));
    if (!saved.started) {
      root.append(setup());
      return;
    }
    root.append(h('div.nr-bar', { role: 'status' },
      h('div.nr-row', {},
        h('span', {}, `${tx(S.time)}: ${clock(state.clock)} (${tx(S.shiftEnds)} ${clock(sc.length)})`),
        h('span', {}, `${tx(S.budget)}: ${state.budget}`),
        h('span', {}, tx(S[state.difficulty]))),
      jumps()));
    const msg = afterFree() || ['reply', 'publish'].includes(state.log.at(-1)?.action.type ?? '') ? null : lastMessage();
    if (msg) root.append(msg);
    if (state.over) root.append(debriefView());
    const pend = pendingBlock();
    root.append(contacts(pend), feed(), places(), docs(), freeMove(pend), notes(), storyEditor(), competitor());
    if (!state.over) root.append(btn(tx(S.end), () => act({ type: 'end' })));
    // Starting over erases the shift and its debrief, so the first press only asks to confirm.
    let armed = false;
    const restart = btn(tx(S.restart), () => {
      if (!armed && saved.actions.length) {
        armed = true;
        restart.textContent = tx(S.restartConfirm);
        return;
      }
      pendingEx?.ex.dispose(); pendingEx = null; mappingEx?.ex.dispose(); mappingEx = null;
      saved = { version: 1, seed: randomSeed(), difficulty: saved.difficulty, actions: [], started: false };
      state = newGame(sc, saved.seed, saved.difficulty);
      headline = ''; body = ''; tags = []; tagNote = ''; completed = false;
      save(sc.id, saved);
      draw();
    });
    root.append(restart);
    if (focusKey) {
      const el2 = root.querySelector<HTMLElement>(`[data-focus="${focusKey}"]`);
      el2?.focus({ preventScroll: true });
      if (caret !== null && (el2 instanceof HTMLTextAreaElement || el2 instanceof HTMLInputElement)) el2.setSelectionRange(caret, caret);
    }
    if (typeof window !== 'undefined' && window.scrollY !== scrollY) window.scrollTo(0, scrollY);
  }

  draw();
  maybeComplete();
  return {
    dispose() {
      clearTimeout(draftTimer);
      pendingEx?.ex.dispose();
      mappingEx?.ex.dispose();
      root.remove();
      style.remove();
    },
    describe: () => `${prose(sc.title)}: ${clock(state.clock)}, ${state.versions.length} versions`,
  };
}

/** Where a missed fact could have been learnt: from the people who know it, from the documents that state it, at the places where it can be seen. */
export function whereToFind(sc: Scenario, factId: string): string {
  // A person met at a place is named with the place, so the learner knows where to find someone missing from the contacts.
  const who = sc.sources.filter((x) => x.knows.some((k) => k.fact === factId && k.origin !== 'feed')).map((x) => {
    const place = x.metAt ? sc.places.find((p) => p.id === x.metAt) : undefined;
    return `${tx(S.whereWho)} ${prose(sourceWho(x))}${place ? ` (${tx(S.metAtPlace)} ${prose(place.name)})` : ''}`;
  });
  const docs = sc.docs.filter((d) => d.authentic && d.asserts.includes(factId)).map((d) => `${tx(S.whereDoc)} ${quote(prose(d.title))}`);
  const places = sc.places.filter((p) => p.observe.some((o) => o.fact === factId)).map((p) => `${tx(S.whereAt)} ${prose(p.name)}`);
  const all = [...who, ...docs, ...places];
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} ${tx(S.or)} ${all.at(-1)}` : all.join('');
}

/** A source as the object of «у» / "from": the genitive in Russian where the scenario gives it. */
const sourceWho = (x: Scenario['sources'][number]): string => (lang() === 'en' ? x.name : x.genitive ?? x.name);

/** The grade a shift needs, with no error that harms people, for the lesson to count. */
export const PASS_GRADE = 60;
/** The share of key facts a shift must find: one call and an early end do not make a shift. */
export const PASS_FACTS = 40;
export const shiftPassed = (d: Debrief): boolean => d.outcome === 'graded' && (d.grade ?? 0) >= PASS_GRADE && d.scores.facts >= PASS_FACTS;

function speedLine(gap: number, compAt: number | undefined): string {
  if (compAt === undefined) return '';
  if (gap === 0) return tx(S.speedSame);
  return fillMinutes(gap < 0 ? S.speedAhead : S.speedBehind, Math.abs(gap));
}
function fillMinutes(b: Bi, n: number): string {
  return tx(b).replace('{n}', nplural(n, S.minutesWord));
}
function fillTags(accepted: number, rejected: number): string {
  return tx(S.tagsSummary).replace('{a}', String(accepted)).replace('{r}', String(rejected));
}

export const newsroomWidget: WidgetReg = { id: 'newsroom', mount: (el, props, ctx) => mountNewsroom(el, props, ctx) };

