// The audio player of language lessons: a waveform drawn from the sidecar's
// precomputed peaks, a karaoke transcript from its word timings (hidden until
// the learner opens it), an A–B loop, speed from 0.5 to 1.25 with the pitch
// preserved, and full keyboard control. It uses a plain <audio> element, so
// the browser streams and decodes the Opus file itself.

import { h } from '../../core/dom';
import { fmt, lang, t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { clipUrl, lastWordBefore, loadSidecar, loopJump, SPEEDS, stepSpeed, type Sidecar } from './clip';
import { S } from './strings';
import { S as L } from '../lang/strings';
import { closeGloss, showGloss } from '../lang/gloss';
import './audio.css';

export interface PlayerOptions {
  course: string;
  clip: string;
  /** 'hidden': a button opens the transcript; 'shown': open from the start; 'none': never (dictation). */
  transcript?: 'hidden' | 'shown' | 'none';
  /** Names shown before each line of a dialogue, by speaker id. */
  speakers?: Record<string, string>;
  /** Limit on how many times playback may start (dictation); unlimited when absent. */
  maxPlays?: number;
  /** Plays already used before this mount (an exam restored from its draft keeps its count). */
  usedPlays?: number;
  /** Called with the new count each time a listen is counted (a start from the beginning, not a resume). */
  onCount?(plays: number): void;
  /**
   * Tap a word of the transcript to see its meaning and hear it (lang/gloss.ts);
   * on by default. Off: a tap jumps to the word and plays from there.
   */
  gloss?: boolean;
  /** A translation of the whole clip into Russian, folded under the transcript in the Russian interface only. */
  translation?: string;
  /** A smaller player: no waveform, no loop controls (a word card, a dialogue line). */
  compact?: boolean;
  onPlay?(): void;
  onEnded?(): void;
}

export interface Player extends Mounted {
  audio: HTMLAudioElement;
  ready: Promise<Sidecar>;
  play(): Promise<void>;
  pause(): void;
}

const fmtTime = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;

/** The speed the learner chose last; the next player starts at it (a slow listener keeps 0.5× across tries and drills). */
let lastRate = 1;

export function mountPlayer(el: HTMLElement, o: PlayerOptions): Player {
  const audio = h('audio', { preload: 'metadata', src: clipUrl(o.course, o.clip, 'opus') }) as HTMLAudioElement;
  // preservesPitch is standard; the prefixed names cover older Safari and Firefox.
  const pitch = audio as HTMLAudioElement & { mozPreservesPitch?: boolean; webkitPreservesPitch?: boolean };
  pitch.preservesPitch = true;
  pitch.mozPreservesPitch = true;
  pitch.webkitPreservesPitch = true;

  let side: Sidecar | null = null;
  let a: number | null = null, b: number | null = null, looping = false;
  let plays = o.usedPlays ?? 0;
  audio.defaultPlaybackRate = lastRate;
  audio.playbackRate = lastRate;
  // A listen is counted when playback starts from the beginning or after the end,
  // not when the learner resumes after a pause (dictation limits listens).
  let fresh = true;
  let raf = 0;
  let disposed = false;

  const playBtn = h('button.btn.au-play', { type: 'button', 'aria-label': t(S.play) }, '▶') as HTMLButtonElement;
  const time = h('span.au-time', { 'aria-live': 'off' }, '0:00');
  const canvas = h('canvas.au-wave', { role: 'slider', tabindex: '-1', 'aria-label': t(S.waveform), title: t(S.synthetic), 'aria-valuemin': 0, 'aria-valuenow': 0 }) as HTMLCanvasElement;
  const speed = h('select.au-speed', { 'aria-label': t(S.speed) }, ...SPEEDS.map((v) => h('option', { value: String(v), selected: v === lastRate }, `${v}×`))) as HTMLSelectElement;
  // Each button says what it does on its face; the tooltip says how the three work together.
  const aBtn = h('button.btn.ghost.au-mark', { type: 'button', title: t(S.setATip) }, t(S.setA));
  const bBtn = h('button.btn.ghost.au-mark', { type: 'button', title: t(S.setBTip) }, t(S.setB));
  const loopBtn = h('button.btn.ghost.au-loop', { type: 'button', 'aria-pressed': 'false', title: t(S.loopTip) }, t(S.loop));
  const textBtn = h('button.btn.ghost.au-text-btn', { type: 'button', 'aria-expanded': String(o.transcript === 'shown') }, t(o.transcript === 'shown' ? S.hideText : S.showText));
  const playsLine = h('span.au-plays.small.muted');
  const transcript = h('div.au-transcript', { hidden: o.transcript !== 'shown' });
  const glossOn = o.gloss !== false;
  if (glossOn) transcript.append(h('p.small.muted.au-gloss-hint', {}, t(L.glossHint)));
  // The translation is for the Russian interface: the English one has no other language to offer.
  if (o.translation && lang() === 'ru') transcript.append(h('details.au-translation', {}, h('summary', {}, t(L.translation)), ...o.translation.split(/\n\s*\n/).map((x) => h('p', {}, x))));
  const status = h('p.au-status.small', { role: 'status' });
  const spans: HTMLElement[] = [];

  const root = h(`div.au-player${o.compact ? '.au-compact' : ''}`, { tabindex: '0', 'aria-keyshortcuts': 'Space ArrowLeft ArrowRight A B L Escape T Minus Equal', title: o.compact ? undefined : t(S.keys) },
    audio,
    h('div.au-row', {}, playBtn, o.compact ? null : canvas, time, o.compact ? h('label.au-speed-l', {}, speed) : null, o.compact ? playsLine : null),
    o.compact ? null : h('div.au-row.au-tools', {}, aBtn, bBtn, loopBtn, h('label.au-speed-l', {}, t(S.speed), ' ', speed), o.transcript === 'none' ? null : textBtn, playsLine),
    o.compact || o.transcript === 'none' ? null : transcript,
    status,
  );
  el.append(root);

  const playsLeft = () => (o.maxPlays === undefined ? Infinity : o.maxPlays - plays);
  const syncPlays = () => {
    if (o.maxPlays === undefined) return;
    const left = playsLeft();
    playsLine.textContent = left > 0 ? t(fmt(S.playsLeft, { n: left })) : t(S.noPlays);
    playBtn.disabled = left <= 0 && audio.paused;
  };
  syncPlays();

  const draw = () => {
    if (!side || o.compact) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 600, hgt = canvas.clientHeight || 56;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr); }
    const g = canvas.getContext('2d');
    if (!g) return;
    const css = getComputedStyle(root);
    const ink = css.getPropertyValue('--ink').trim() || '#333', muted = css.getPropertyValue('--line').trim() || '#ccc', hi = css.getPropertyValue('--highlight').trim() || '#ffd';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, hgt);
    const dur = side.duration || audio.duration || 1;
    if (a !== null && b !== null) {
      g.fillStyle = hi;
      g.fillRect((a / dur) * w, 0, ((b - a) / dur) * w, hgt);
    }
    const peaks = side.peaks;
    const bars = Math.min(peaks.length, Math.floor(w / 3));
    const per = peaks.length / bars;
    const played = audio.currentTime / dur;
    for (let i = 0; i < bars; i++) {
      let m = 0;
      for (let k = Math.floor(i * per); k < Math.floor((i + 1) * per); k++) m = Math.max(m, peaks[k]);
      const bh = Math.max(2, (m / 255) * (hgt - 6));
      g.fillStyle = i / bars <= played ? ink : muted;
      g.fillRect(i * 3, (hgt - bh) / 2, 2, bh);
    }
    for (const [x, label] of [[a, 'A'], [b, 'B']] as const) {
      if (x === null) continue;
      g.fillStyle = ink;
      g.fillRect((x / dur) * w, 0, 1.5, hgt);
      g.font = '11px var(--font-ui, sans-serif)';
      g.fillText(label, (x / dur) * w + 3, 11);
    }
  };

  let current = -1;
  const tick = () => {
    if (disposed) return;
    const tNow = audio.currentTime;
    time.textContent = `${fmtTime(tNow)} / ${fmtTime(side?.duration ?? audio.duration ?? 0)}`;
    canvas.setAttribute('aria-valuenow', String(Math.round(tNow)));
    const jump = looping ? loopJump(a, b, tNow) : null;
    if (jump !== null && !audio.paused) audio.currentTime = jump;
    if (side) {
      const i = lastWordBefore(side.words, tNow);
      const on = i >= 0 && tNow < side.words[i].e + 0.25 ? i : -1;
      if (on !== current) {
        spans[current]?.classList.remove('au-on');
        spans[on]?.classList.add('au-on');
        current = on;
      }
    }
    draw();
    if (!audio.paused) raf = requestAnimationFrame(tick);
  };

  const ready = loadSidecar(o.course, o.clip).then((sc) => {
    if (disposed) return sc;
    side = sc;
    canvas.setAttribute('aria-valuemax', String(Math.round(sc.duration)));
    let line = -1;
    let p: HTMLElement | null = null;
    const after = transcript.querySelector('.au-translation');
    const shown = quotesToNextWord(sc.words);
    sc.words.forEach((w, wi) => {
      if (w.line !== line) {
        line = w.line;
        const who = sc.lines[line]?.speaker;
        p = h('p.au-line', {}, o.speakers && who ? h('span.au-speaker', {}, `${o.speakers[who] ?? who}: `) : null);
        transcript.insertBefore(p, after);
      }
      const span = h(`span.au-word${glossOn ? '.lg-w' : ''}`, { 'data-s': w.s }, shown[wi]);
      const playHere = () => { audio.currentTime = w.s; void doPlay(); };
      span.addEventListener('click', () => {
        if (!glossOn) return playHere();
        void showGloss(span, {
          course: o.course,
          soundOf: () => ({ clip: o.clip, s: w.s, e: w.e }),
          extra: (_sp, close) => { const b = h('button.btn.ghost', { type: 'button' }, t(L.playFromHere)); b.addEventListener('click', () => { close(); playHere(); }); return b; },
        });
      });
      spans.push(span);
      p!.append(span, ' ');
    });
    draw();
    return sc;
  });
  ready.catch(() => { if (!disposed) status.textContent = t(S.loadError); });

  // The lock screen of a phone shows the clip and its play and pause buttons.
  const setMediaSession = () => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
    if (!ms || typeof MediaMetadata === 'undefined') return;
    ms.metadata = new MediaMetadata({ title: side?.lines.map((l) => l.text).join(' ').slice(0, 80) || o.clip, artist: 'damn.academy' });
    ms.setActionHandler('play', () => void doPlay());
    ms.setActionHandler('pause', () => pause());
  };

  async function doPlay(): Promise<void> {
    if (!audio.paused) return;
    if (playsLeft() <= 0) return;
    if (audio.ended || (audio.duration && audio.currentTime >= audio.duration - 0.05)) { audio.currentTime = looping && a !== null ? a : 0; fresh = true; }
    if (audio.currentTime < 0.05) fresh = true;
    try {
      await audio.play();
    } catch (e) {
      // A play cut short by a pause (another player of the dialogue starts) or refused before a
      // tap is not a loading failure; only a real media error says the recording could not load.
      const name = (e as { name?: string } | null)?.name;
      if (name === 'AbortError' || name === 'NotAllowedError') return;
      status.textContent = t(S.loadError);
    }
  }
  const pause = () => audio.pause();
  const toggle = () => (audio.paused ? void doPlay() : pause());

  // A recording that does play was loaded after all: drop an earlier error.
  audio.addEventListener('playing', () => { if (status.textContent === t(S.loadError)) status.textContent = ''; });
  audio.addEventListener('play', () => {
    if (fresh) { plays++; fresh = false; o.onCount?.(plays); }
    setMediaSession();
    syncPlays();
    playBtn.textContent = '❚❚';
    playBtn.setAttribute('aria-label', t(S.pause));
    o.onPlay?.();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  });
  audio.addEventListener('pause', () => { playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', t(S.play)); syncPlays(); tick(); });
  audio.addEventListener('ended', () => {
    if (looping && a !== null && b !== null) { audio.currentTime = a; void audio.play(); return; }
    fresh = true;
    o.onEnded?.();
  });
  audio.addEventListener('loadedmetadata', () => tick());
  audio.addEventListener('seeked', () => tick());

  const seekBy = (d: number) => { audio.currentTime = Math.max(0, Math.min((side?.duration ?? audio.duration) || 0, audio.currentTime + d)); tick(); };
  const setRate = (v: number) => { audio.playbackRate = v; speed.value = String(v); lastRate = v; };
  // The repeat says on its face whether it is on and which part it repeats: a pressed look alone was missed,
  // and a learner who pressed it after B (which already turns it on) turned it off (persona Galina, round of module 9).
  const loopState = h('span.au-loop-state.small', { 'aria-live': 'polite' });
  loopBtn.after(loopState);
  const setLoop = (on: boolean) => {
    looping = on && a !== null && b !== null && b > a;
    loopBtn.setAttribute('aria-pressed', String(looping));
    loopBtn.textContent = t(looping ? S.loopOn : S.loop);
    loopState.textContent = looping ? t(fmt(S.loopRange, { a: fmtTime(a!), b: fmtTime(b!) })) : a !== null && b === null ? t(fmt(S.loopFrom, { a: fmtTime(a) })) : '';
    if (looping && !audio.paused && (audio.currentTime < a! - 0.05 || audio.currentTime >= b!)) audio.currentTime = a!;
    draw();
  };
  const markA = () => { a = audio.currentTime; if (b !== null && b <= a) b = null; setLoop(looping); draw(); };
  const markB = () => { b = audio.currentTime; if (a === null) a = 0; if (b <= a) { b = null; } setLoop(b !== null); draw(); };
  const clearLoop = () => { a = b = null; setLoop(false); };
  const toggleText = () => {
    if (o.transcript === 'none') return;
    transcript.hidden = !transcript.hidden;
    textBtn.textContent = t(transcript.hidden ? S.showText : S.hideText);
    textBtn.setAttribute('aria-expanded', String(!transcript.hidden));
  };

  playBtn.addEventListener('click', toggle);
  aBtn.addEventListener('click', markA);
  bBtn.addEventListener('click', markB);
  loopBtn.addEventListener('click', () => (looping ? setLoop(false) : setLoop(true)));
  speed.addEventListener('change', () => setRate(Number(speed.value)));
  textBtn.addEventListener('click', toggleText);

  // The waveform: a click jumps, a Shift-drag selects the loop.
  const at = (ev: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * ((side?.duration ?? audio.duration) || 0);
  };
  let dragFrom: number | null = null;
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.shiftKey) { dragFrom = at(ev); canvas.setPointerCapture(ev.pointerId); return; }
    audio.currentTime = at(ev);
    tick();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (dragFrom === null) return;
    const x = at(ev);
    a = Math.min(dragFrom, x); b = Math.max(dragFrom, x);
    draw();
  });
  canvas.addEventListener('pointerup', () => { if (dragFrom !== null) { dragFrom = null; setLoop(true); } });

  root.addEventListener('keydown', (ev) => {
    const tag = (ev.target as HTMLElement).tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA' || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    // A focused button handles its own Space and Enter.
    if (tag === 'BUTTON' && (ev.key === ' ' || ev.key === 'Enter')) return;
    const k = ev.key;
    const handled = (() => {
      if (k === ' ' || k === 'k' || k === 'K') { toggle(); return true; }
      if (k === 'ArrowLeft') { seekBy(-2); return true; }
      if (k === 'ArrowRight') { seekBy(2); return true; }
      if (o.compact) return false;
      if (k === 'a' || k === 'A') { markA(); return true; }
      if (k === 'b' || k === 'B') { markB(); return true; }
      if (k === 'l' || k === 'L') { setLoop(!looping); return true; }
      if (k === 'Escape') { clearLoop(); return true; }
      if (k === '-' || k === '_') { setRate(stepSpeed(audio.playbackRate, -1)); return true; }
      if (k === '=' || k === '+') { setRate(stepSpeed(audio.playbackRate, 1)); return true; }
      if (k === 't' || k === 'T') { toggleText(); return true; }
      return false;
    })();
    if (handled) ev.preventDefault();
  });

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => draw()) : null;
  ro?.observe(canvas);

  return {
    audio,
    ready,
    play: doPlay,
    pause,
    dispose() {
      disposed = true;
      closeGloss();
      cancelAnimationFrame(raf);
      ro?.disconnect();
      audio.pause();
      audio.removeAttribute('src');
      root.remove();
    },
    describe: () => `Audio player: ${o.clip}${side ? `, ${Math.round(side.duration)} s` : ''}`,
  };
}

/**
 * The speech engine glues an opening quotation mark to the word before it
 * (`said,"` then `It's`), so direct speech would read «I said," It's…». The
 * marks are counted along each line: a quotation mark at the end of a word
 * that opens a quote moves to the start of the next word.
 */
export function quotesToNextWord(words: readonly { w: string; line: number }[]): string[] {
  const out = words.map((x) => x.w);
  let line = -1, open = false;
  for (let i = 0; i < out.length; i++) {
    if (words[i].line !== line) { line = words[i].line; open = false; }
    const w = out[i];
    const lead = w.replace(/^["“”]+/, '');
    for (const ch of w.slice(0, w.length - lead.length)) if (/["“”]/.test(ch)) open = !open;
    const tail = /["“”]+$/.exec(lead)?.[0] ?? '';
    const body = lead.slice(0, lead.length - tail.length);
    for (const ch of body) if (/["“”]/.test(ch)) open = !open;
    let keep = '', move = '';
    for (const ch of tail) {
      // An opening mark moves on, and the next word counts it as its own leading mark.
      if (!open && i + 1 < out.length && words[i + 1].line === line && body !== '') move += ch;
      else { keep += ch; open = !open; }
    }
    out[i] = w.slice(0, w.length - lead.length) + body + keep;
    if (move) out[i + 1] = move + out[i + 1];
  }
  return out;
}
