// The recorder's controls: one Record/Stop button, a level meter while
// recording, a player for the last take and a message for every reason the
// microphone may be unavailable. Takes are saved in IndexedDB under `key`.

import { h } from '../../core/dom';
import { t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { ANALYSIS_RATE } from './dsp';
import { Recorder, recorderSupported, recordingUrl, type RecorderError } from './recorder';
import { saveTake, takes } from './recordings';
import { S } from './strings';
import './audio.css';

export interface RecorderUiOptions {
  key: string;
  maxSeconds?: number;
  /** Called with every finished take (16 kHz mono). */
  onTake?(samples: Float32Array): void;
  /** Called when recording is not possible, so the trainer can offer its fallback. */
  onUnavailable?(reason: RecorderError): void;
}

const MESSAGE: Record<RecorderError, typeof S.micDenied> = {
  denied: S.micDenied,
  'no-device': S.micMissing,
  busy: S.micBusy,
  unsupported: S.micUnsupported,
  failed: S.micFailed,
};

export interface RecorderUi extends Mounted {
  /** Start or stop from outside (keyboard shortcut of a trainer). */
  toggle(): void;
}

export function mountRecorderUi(el: HTMLElement, o: RecorderUiOptions): RecorderUi {
  let rec: Recorder | null = null;
  let url = '';
  let disposed = false;
  const btn = h('button.btn.au-rec', { type: 'button', 'aria-pressed': 'false' }, '● ', t(S.record)) as HTMLButtonElement;
  const meter = h('span.au-meter', { role: 'meter', 'aria-label': t(S.level), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0, hidden: true }, h('span.au-meter-fill'));
  const fill = meter.firstElementChild as HTMLElement;
  const back = h('audio.au-take', { controls: true, hidden: true, 'aria-label': t(S.listenBack) }) as HTMLAudioElement;
  const msg = h('p.au-status.small', { role: 'status' });
  const root = h('div.au-recorder', {}, h('div.au-row', {}, btn, meter), h('p.small.muted.au-private', {}, t(S.private)), back, msg);
  el.append(root);

  const showTake = (samples: Float32Array) => {
    if (url) URL.revokeObjectURL(url);
    url = recordingUrl(samples, ANALYSIS_RATE);
    back.src = url;
    back.hidden = false;
  };
  void takes(o.key).then((list) => { if (!disposed && list.length) showTake(list[list.length - 1].samples); });

  const setIdle = () => {
    btn.textContent = '';
    btn.append('● ', t(S.record));
    btn.setAttribute('aria-pressed', 'false');
    meter.hidden = true;
    root.classList.remove('au-live');
  };

  const stop = () => {
    if (!rec) return;
    const samples = rec.stop();
    rec = null;
    setIdle();
    if (samples.length < ANALYSIS_RATE * 0.2) return;
    showTake(samples);
    // On a phone the take appears below the fold: bring it into view so the learner sees it was recorded.
    queueMicrotask(() => back.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }));
    void saveTake({ id: `${o.key}@${Date.now()}`, key: o.key, at: new Date().toISOString(), rate: ANALYSIS_RATE, samples });
    o.onTake?.(samples);
  };

  const start = async () => {
    msg.textContent = '';
    const r = new Recorder({
      maxSeconds: o.maxSeconds ?? 20,
      onLevel: (v) => { fill.style.width = `${Math.round(v * 100)}%`; meter.setAttribute('aria-valuenow', String(Math.round(v * 100))); },
      onAutoStop: () => stop(),
    });
    rec = r;
    btn.textContent = '';
    btn.append('■ ', t(S.stop));
    btn.setAttribute('aria-pressed', 'true');
    try {
      await r.start();
      if (disposed || rec !== r) { r.stop(); return; }
      meter.hidden = false;
      root.classList.add('au-live');
    } catch (e) {
      rec = null;
      setIdle();
      const reason = (typeof e === 'string' ? e : 'failed') as RecorderError;
      msg.textContent = t(MESSAGE[reason] ?? S.micFailed);
      o.onUnavailable?.(reason);
    }
  };

  const toggle = () => (rec ? stop() : void start());
  btn.addEventListener('click', toggle);
  if (!recorderSupported()) {
    msg.textContent = t(S.micUnsupported);
    btn.disabled = true;
    queueMicrotask(() => o.onUnavailable?.('unsupported'));
  }

  return {
    toggle,
    dispose() {
      disposed = true;
      rec?.stop();
      if (url) URL.revokeObjectURL(url);
      root.remove();
    },
  };
}
