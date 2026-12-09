// The newsroom desk: one column with the clock and budget, the feed, contacts
// and the conversation on the line, places, documents, a free-text move, the
// notebook, the story editor with claim tags, the competitor and the debrief.
// The page re-renders from the game state after every action; the state is
// rebuilt from the saved action log, so a reload continues the same game.

import { downloadFile, h } from '../../core/dom';
import { lang, t } from '../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { randomSeed } from '../deptsim/model';
import { ai } from '../ai/service';
import { mappingPrompt, parseMapping, statement } from './claims';
import { debrief, debriefMarkdown } from './debrief';
import { exchange, type Exchange, type ExchangeAi } from './exchange';
import { apply, newGame, replay } from './game';
import { getNewsScenario } from './registry';
import { ACTIONS, AXES, S, tx } from './strings';
import { competitorSchedule, doc, inLevel, prose, source, visibleFeed, wallClock } from './world';
import { DIFFICULTIES, type Action, type ClaimTag, type Difficulty, type GameState, type Scenario } from './types';

export const css = `
.newsroom { width:100%; max-width:760px; margin-inline:auto; display:grid; gap:14px; overflow-wrap:anywhere; }
.newsroom *, .newsroom *::before { box-sizing:border-box; min-width:0; }
.newsroom [hidden] { display:none!important; }
.newsroom section { border-top:1px solid var(--line,#d8dee9); padding-top:10px; display:grid; gap:8px; }
.newsroom h4 { margin:0; }
.newsroom .nr-bar { position:sticky; top:0; z-index:1; background:var(--bg,#fff); display:flex; flex-wrap:wrap; gap:16px; padding:6px 0; font-variant-numeric:tabular-nums; }
.newsroom .nr-row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.newsroom ul { margin:0; padding-left:20px; display:grid; gap:6px; }
.newsroom textarea, .newsroom input[type=text] { width:100%; font:inherit; }
.newsroom pre { white-space:pre-wrap; max-height:320px; overflow:auto; font-size:13px; }
.newsroom .nr-turn-reporter { font-style:italic; }
.newsroom .nr-exchange { border:1px solid var(--line,#d8dee9); border-radius:6px; padding:8px; display:grid; gap:8px; }
.newsroom table { border-collapse:collapse; width:100%; font-size:14px; }
.newsroom td, .newsroom th { border-bottom:1px solid var(--line,#d8dee9); padding:4px; text-align:left; vertical-align:top; }
.newsroom .nr-false { color:var(--bad,#b42318); }
`;

interface Saved {
  version: 1;
  seed: number;
  difficulty: Difficulty;
  actions: Action[];
  started: boolean;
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

export function mountNewsroom(el: HTMLElement, props: unknown, ctx: WidgetCtx, service: ExchangeAi = ai()): Mounted {
  const id = props && typeof props === 'object' && 'scenario' in props ? (props as { scenario: unknown }).scenario : undefined;
  const scenario = typeof id === 'string' ? getNewsScenario(id) : undefined;
  const root = h('div.newsroom');
  const style = h('style', {}, css);
  el.append(style, root);
  if (!scenario) {
    root.textContent = tx(S.missing);
    return { dispose: () => { root.remove(); style.remove(); } };
  }
  const sc: Scenario = scenario;
  let saved: Saved = load(sc.id) ?? { version: 1, seed: randomSeed(), difficulty: 'like-life', actions: [], started: false };
  let state: GameState = replay(sc, saved.seed, saved.difficulty, saved.actions);
  let question = '';
  let freeText = '';
  let headline = state.versions.at(-1)?.headline ?? '';
  let body = state.versions.at(-1)?.text ?? '';
  let tags: ClaimTag[] = [];
  let tagNote = '';
  let pendingEx: { prompt: string; ex: Exchange } | null = null;
  let mappingEx: { prompt: string; ex: Exchange } | null = null;
  let completed = false;

  function act(a: Action) {
    const next = apply(sc, state, a);
    saved = { ...saved, actions: [...saved.actions, a], started: true };
    save(sc.id, saved);
    state = next;
    if (state.over && !completed) {
      completed = true;
      ctx.complete();
    }
    draw();
  }

  const btn = (label: string, onclick: () => void, disabled = false) => {
    const b = h('button.btn', { type: 'button' }, label) as HTMLButtonElement;
    b.onclick = onclick;
    b.disabled = disabled;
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
    return h('section', {}, h('div', {}, tx(S.level), radios), h('label', {}, tx(S.seed), ' ', seed), btn(tx(S.start), () => {
      saved = { ...saved, started: true, actions: [] };
      state = newGame(sc, saved.seed, saved.difficulty);
      save(sc.id, saved);
      draw();
    }));
  }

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

  function feed(): HTMLElement {
    const posts = visibleFeed(sc, state.seed, state.difficulty, state.clock).reverse();
    return h('section', {}, h('h4', {}, tx(S.feed)), h('ul', {}, ...posts.map((p) => h('li', {},
      h('strong', {}, prose(p.author)), ` · ${clock(p.at)} · ${p.sharesNow} ${tx(S.shares)}`, h('div', {}, prose(p.text)),
      p.image ? h('div', {}, h('em', {}, `[${prose(p.image)}]`), ' ', state.checked.includes(p.id) ? null : btn(tx(S.checkImage), () => act({ type: 'check-image', post: p.id }), state.over)) : null))));
  }

  function contacts(): HTMLElement {
    const list = h('ul', {}, ...state.contacts.map((cid) => {
      const s = source(sc, cid);
      return h('li', {}, h('strong', {}, prose(s.name)), `, ${prose(s.role)} `, state.line === cid ? h('em', {}, tx(S.onLine)) : btn(tx(S.call), () => act({ type: 'call', source: cid }), state.over));
    }));
    const out = h('section', {}, h('h4', {}, tx(S.contacts)), list);
    if (state.line) {
      const convo = state.conversations[state.line]?.turns ?? [];
      const q = h('textarea', { rows: 2, 'aria-label': tx(S.question) }) as HTMLTextAreaElement;
      q.value = question;
      q.oninput = () => { question = q.value; };
      const line = state.line;
      out.append(
        h('div', {}, ...convo.map((tn) => h('p', { class: tn.who === 'reporter' ? 'nr-turn-reporter' : '' }, `${clock(tn.at)} ${tn.who === 'reporter' ? '—' : `${prose(source(sc, line).name)}:`} ${tn.text}`))),
        h('label', {}, tx(S.question), q),
        btn(tx(S.ask), () => { if (question.trim()) { const text = question.trim(); question = ''; act({ type: 'ask', source: line, text }); } }, state.over),
      );
    }
    return out;
  }

  function places(): HTMLElement {
    return h('section', {}, h('h4', {}, tx(S.places)), h('ul', {}, ...sc.places.map((p) => h('li', {}, prose(p.name), ` · ${p.minutes} ${tx(S.minutes)} · ${p.cost} ₽ `, btn(tx(S.go), () => act({ type: 'visit', place: p.id }), state.over || p.cost > state.budget)))));
  }

  function docs(): HTMLElement {
    const requestable = sc.docs.filter((d) => d.obtain.by === 'request' && inLevel(d, state.difficulty) && !state.docs.includes(d.id));
    return h('section', {}, h('h4', {}, tx(S.docs)),
      h('ul', {}, ...requestable.map((d) => {
        const due = state.requested[d.id];
        const from = d.obtain.by === 'request' ? d.obtain.from : 0;
        return h('li', {}, prose(d.title), ' ', due !== undefined ? `${tx(S.due)} ${clock(due)}` : state.clock < from ? `(${tx(S.notYet)})` : btn(tx(S.request), () => act({ type: 'request', doc: d.id }), state.over));
      })),
      ...state.docs.map((did) => { const d = doc(sc, did); return h('details', {}, h('summary', {}, prose(d.title)), h('p', {}, prose(d.text))); }));
  }

  function freeMove(): HTMLElement {
    const ta = h('textarea', { rows: 2, 'aria-label': tx(S.free) }) as HTMLTextAreaElement;
    ta.value = freeText;
    ta.oninput = () => { freeText = ta.value; };
    const last = state.log.at(-1);
    return h('section', {}, h('h4', {}, tx(S.free)), ta, h('div.nr-row', {},
      btn(tx(S.freeGo), () => { if (freeText.trim()) { const text = freeText.trim(); freeText = ''; act({ type: 'free', text }); } }, state.over),
      ...[15, 30, 60].map((m) => btn(`${tx(S.wait)} ${m} ${tx(S.minutes)}`, () => act({ type: 'wait', minutes: m }), state.over))),
      last?.note.startsWith('could not classify') ? h('p', { role: 'status' }, tx(S.classifyFailed)) : null);
  }

  function notes(): HTMLElement {
    const via = { source: S.viaSource, doc: S.viaDoc, observed: S.viaObserved, feed: S.viaFeed } as const;
    return h('section', {}, h('h4', {}, tx(S.notes)), h('ul', {}, ...Object.entries(state.evidence).map(([fid, ev]) => h('li', {}, statement(sc, fid), ' — ', [...new Set(ev.map((e) => tx(via[e.kind])))].join(', ')))));
  }

  function storyEditor(): HTMLElement {
    const hl = h('input', { type: 'text', 'aria-label': tx(S.headline) }) as HTMLInputElement;
    hl.value = headline;
    hl.oninput = () => { headline = hl.value; };
    const ta = h('textarea', { rows: 8, 'aria-label': tx(S.body) }) as HTMLTextAreaElement;
    ta.value = body;
    ta.oninput = () => { body = ta.value; };
    const tagBox = h('div');
    const startMapping = btn(tx(S.tagAi), () => {
      const prompt = mappingPrompt(sc, state, headline, body);
      mappingEx?.ex.dispose();
      const snapshot = { headline, body };
      mappingEx = { prompt, ex: exchange(prompt, (reply) => {
        const r = parseMapping(sc, reply, snapshot.headline, snapshot.body);
        tags = r.accepted;
        tagNote = `${tx(S.tagsAccepted)}: ${r.accepted.length}; ${tx(S.tagsRejected)}: ${r.rejected.length}`;
        mappingEx?.ex.dispose();
        mappingEx = null;
        draw();
      }, service) };
      draw();
    }, state.over || !body.trim());
    if (mappingEx) tagBox.append(mappingEx.ex.el);
    if (tags.length || tagNote) tagBox.append(h('p', {}, tagNote), h('ul', {}, ...tags.map((tg) => h('li', {}, `${tg.fact}: «${tg.quote}»`))));
    const publish = btn(tx(state.versions.length ? S.update : S.publish), () => {
      if (!body.trim()) return;
      act({ type: 'publish', headline, text: body, tags });
    }, state.over);
    return h('section', {}, h('h4', {}, tx(S.story)), h('label', {}, tx(S.headline), hl), h('label', {}, tx(S.body), ta), startMapping, tagBox, publish,
      ...state.versions.map((v) => h('p', {}, `${tx(S.published)} ${clock(v.at)}: ${v.headline}`)));
  }

  function competitor(): HTMLElement {
    const items = competitorSchedule(sc, state.seed, state.difficulty).filter((c) => c.at <= state.clock);
    return h('section', {}, h('h4', {}, `${tx(S.competitor)}: ${prose(sc.competitor.name)}`), h('ul', {}, ...items.map((c) => h('li', {}, `${clock(c.at)} ${prose(c.headline)}`))));
  }

  function debriefView(): HTMLElement {
    const d = debrief(sc, state);
    const md = debriefMarkdown(sc, state, d);
    return h('section', {}, h('h4', {}, tx(S.debrief)),
      h('p', {}, h('strong', {}, `${tx(S.grade)}: ${d.grade === null ? tx(S.fail) : `${d.grade} / 100`}`)),
      d.critical.length ? h('ul.nr-false', {}, ...d.critical.map((c) => h('li', {}, c))) : null,
      h('table', {}, h('caption', {}, tx(S.axes)), ...AXES.map((a) => h('tr', {}, h('td', {}, tx(a.label)), h('td', {}, String(d.scores[a.key]))))),
      h('h4', {}, tx(S.falseClaims)), h('ul', {}, ...(d.falseClaims.length ? d.falseClaims.map((c) => h('li.nr-false', {}, `${clock(c.at)} «${c.sentence}»`)) : [h('li', {}, tx(S.none))])),
      h('h4', {}, tx(S.missed)), h('ul', {}, ...(d.missed.length ? d.missed.map((m) => h('li', {}, statement(sc, m))) : [h('li', {}, tx(S.none))])),
      h('h4', {}, tx(S.truthTable)), h('table', {}, ...d.truth.map((r) => h('tr', {}, h('td', {}, r.truth === 'true' ? '✓' : '✗'), h('td', {}, r.statement), h('td', {}, r.foundAt !== undefined ? clock(r.foundAt) : '—')))),
      h('h4', {}, tx(S.timeline)), h('table', {}, ...d.timeline.map((e) => h('tr', {}, h('td', {}, e.clock), h('td', {}, ACTIONS[e.action] ? tx(ACTIONS[e.action]) : e.action), h('td', {}, e.learned.map((f) => statement(sc, f)).join(' '))))),
      btn(tx(S.export), () => downloadFile(`${sc.id}-${state.seed}.md`, md, 'text/markdown;charset=utf-8')));
  }

  function draw() {
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    root.replaceChildren();
    root.append(h('h3', {}, prose(sc.title)), h('p', {}, prose(sc.premise)));
    if (lang() === 'en') root.append(h('p.small.muted', {}, t(S.russianOnly)));
    if (!saved.started) {
      root.append(setup());
      return;
    }
    root.append(h('div.nr-bar', { role: 'status' },
      h('span', {}, `${tx(S.time)}: ${clock(state.clock)} (${tx(S.shiftEnds)} ${clock(sc.length)})`),
      h('span', {}, `${tx(S.budget)}: ${state.budget}`),
      h('span', {}, tx(S[state.difficulty]))));
    const pend = pendingBlock();
    const last = state.log.at(-1);
    if (last?.note.startsWith('rejected reply:')) root.append(h('p', { role: 'status' }, tx(S.rejected)));
    if (state.over) root.append(debriefView());
    if (pend) root.append(pend);
    root.append(contacts(), feed(), places(), docs(), freeMove(), notes(), storyEditor(), competitor());
    if (!state.over) root.append(btn(tx(S.end), () => act({ type: 'end' })));
    root.append(btn(tx(S.restart), () => {
      pendingEx?.ex.dispose(); pendingEx = null; mappingEx?.ex.dispose(); mappingEx = null;
      saved = { version: 1, seed: randomSeed(), difficulty: saved.difficulty, actions: [], started: false };
      state = newGame(sc, saved.seed, saved.difficulty);
      headline = ''; body = ''; tags = []; tagNote = ''; completed = false;
      save(sc.id, saved);
      draw();
    }));
    if (typeof window !== 'undefined' && window.scrollY !== scrollY) window.scrollTo(0, scrollY);
  }

  draw();
  if (state.over && !completed) { completed = true; ctx.complete(); }
  return {
    dispose() {
      pendingEx?.ex.dispose();
      mappingEx?.ex.dispose();
      root.remove();
      style.remove();
    },
    describe: () => `${prose(sc.title)}: ${clock(state.clock)}, ${state.versions.length} versions`,
  };
}

export const newsroomWidget: WidgetReg = { id: 'newsroom', mount: (el, props, ctx) => mountNewsroom(el, props, ctx) };
