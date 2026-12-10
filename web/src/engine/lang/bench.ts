// The speech benchmark page, #/lab/speech-bench (not linked from the site).
// It measures Whisper base and small through transformers.js on WebGPU and on
// WebAssembly on the current device: model load time, real-time factor and
// word error rate on nine course clips with known text, and the JS heap where
// the browser reports it. The results decide the default models of the
// speech service (RESEARCH.md, section 6.9) and are copied as JSON.
//
// transformers.js is imported from a pinned CDN URL only on this page: the
// package pulls onnxruntime-node and sharp into npm installs, which the site
// does not need. Models download from Hugging Face into the browser cache.

import { copyText, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { clipUrl, loadSidecar } from '../audio/clip';
import { decodeTo16k } from '../audio/recorder';
import { summarise, wer, type BenchRun } from './bench-model';
import './lang.css';

// The +esm build of jsDelivr rewrites bare imports (onnxruntime-web) to CDN URLs,
// so the browser resolves them without an import map.
export const TRANSFORMERS_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/+esm';
const COURSE = 'en-b1';
const CLIPS = ['dict-1', 'dict-2', 'dict-3', 'dict-4', 'dict-5', 'shadow-1', 'shadow-2', 'shadow-3', 'shadow-4'];
export const MODELS = [
  { id: 'onnx-community/whisper-base', label: 'Whisper base', mb: { wasm: 77, webgpu: 146 } },
  { id: 'onnx-community/whisper-small', label: 'Whisper small', mb: { wasm: 249, webgpu: 486 } },
] as const;

const S = {
  title: bi('Замер распознавания речи на этом устройстве', 'Speech recognition benchmark on this device'),
  intro: bi('Страница скачивает модели Whisper и распознаёт девять фраз курса, текст которых известен заранее. Когда замеры закончатся, скопируйте результаты в формате JSON.', 'The page downloads Whisper models and transcribes nine course clips whose text is known. Copy the results as JSON when the runs finish.'),
  device: bi('Устройство', 'Device'),
  run: bi('Запустить', 'Run'),
  runAll: bi('Запустить все доступные', 'Run all available'),
  copy: bi('Скопировать результаты (JSON)', 'Copy the results (JSON)'),
  copied: bi('Скопировано.', 'Copied.'),
  noGpu: bi('WebGPU недоступен в этом браузере', 'WebGPU is not available in this browser'),
  loading: bi('Загрузка модели', 'Loading the model'),
  running: bi('Идёт распознавание', 'Transcribing'),
};

interface Asr {
  (audio: Float32Array, opts?: Record<string, unknown>): Promise<{ text: string }>;
  dispose?(): Promise<void>;
}

async function gpuInfo(): Promise<{ ok: boolean; f16: boolean; adapter: string }> {
  const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<{ features: Set<string>; info?: { vendor?: string; architecture?: string; description?: string } } | null> } }).gpu;
  if (!gpu) return { ok: false, f16: false, adapter: '' };
  try {
    const a = await gpu.requestAdapter();
    if (!a) return { ok: false, f16: false, adapter: '' };
    return { ok: true, f16: a.features.has('shader-f16'), adapter: [a.info?.vendor, a.info?.architecture, a.info?.description].filter(Boolean).join(' ') };
  } catch {
    return { ok: false, f16: false, adapter: '' };
  }
}

export function mountBench(el: HTMLElement): Mounted {
  const runs: BenchRun[] = [];
  const log = h('pre.bench-log', { 'aria-live': 'polite' });
  const table = h('table.bench-table');
  const info = h('ul.small');
  const status = h('p.small', { role: 'status' });
  const buttons = h('div.tr-actions');
  const root = h('section.lang-trainer.bench', {}, h('h1', {}, t(S.title)), h('p', {}, t(S.intro)), h('h3', {}, t(S.device)), info, buttons, status, table, log);
  el.append(root);
  let gpu = { ok: false, f16: false, adapter: '' };
  const say = (s: string) => { log.textContent += `${s}\n`; };

  const nav = navigator as Navigator & { deviceMemory?: number };
  void gpuInfo().then((g) => {
    gpu = g;
    info.replaceChildren(
      h('li', {}, `userAgent: ${navigator.userAgent}`),
      h('li', {}, `CPU threads: ${navigator.hardwareConcurrency ?? '?'}; memory: ${nav.deviceMemory ?? '?'} GB; crossOriginIsolated: ${String(globalThis.crossOriginIsolated)}`),
      h('li', {}, g.ok ? `WebGPU: ${g.adapter || 'adapter'}; shader-f16: ${g.f16}` : t(S.noGpu)),
    );
  });

  let audio: { clip: string; samples: Float32Array; text: string }[] | null = null;
  const clips = async () => {
    audio ??= await Promise.all(CLIPS.map(async (c) => {
      const [samples, side] = await Promise.all([decodeTo16k(clipUrl(COURSE, c, 'opus')), loadSidecar(COURSE, c)]);
      return { clip: c, samples, text: side.lines.map((l) => l.text).join(' ') };
    }));
    return audio;
  };

  const drawTable = () => {
    table.replaceChildren(h('thead', {}, h('tr', {}, ...['model', 'device', 'dtype', 'load, s', 'RTF', 'WER', 'heap, MB', 'error'].map((x) => h('th', {}, x)))),
      h('tbody', {}, ...runs.map((r) => {
        const s = summarise(r);
        return h('tr', {}, h('td', {}, r.model.split('/')[1]), h('td', {}, r.device), h('td', {}, r.dtype), h('td', {}, (r.loadMs / 1000).toFixed(1)), h('td', {}, r.clips.length ? s.rtf.toFixed(2) : '—'), h('td', {}, r.clips.length ? `${(s.wer * 100).toFixed(1)}%` : '—'), h('td', {}, r.heapMb ? String(r.heapMb) : '—'), h('td', {}, r.error ?? ''));
      })));
  };

  let busy = false;
  const runOne = async (model: (typeof MODELS)[number], device: 'webgpu' | 'wasm') => {
    const dtype = device === 'wasm' ? 'q8' : gpu.f16 ? 'fp16' : 'fp32';
    const run: BenchRun = { model: model.id, device, dtype, loadMs: 0, clips: [] };
    runs.push(run);
    try {
      if (device === 'webgpu' && !gpu.ok) throw new Error('WebGPU is not available');
      status.textContent = `${t(S.loading)} ${model.label} (${device}, ~${model.mb[device]} MB)…`;
      const tf = (await import(/* @vite-ignore */ TRANSFORMERS_URL)) as { pipeline(task: string, model: string, o: Record<string, unknown>): Promise<Asr> };
      const t0 = performance.now();
      const asr = await tf.pipeline('automatic-speech-recognition', model.id, { device, dtype });
      run.loadMs = Math.round(performance.now() - t0);
      say(`${model.label} ${device} ${dtype}: loaded in ${run.loadMs} ms`);
      for (const c of await clips()) {
        status.textContent = `${t(S.running)} ${c.clip}…`;
        const s0 = performance.now();
        const out = await asr(c.samples, { language: 'english', task: 'transcribe' });
        const ms = Math.round(performance.now() - s0);
        run.clips.push({ clip: c.clip, audioSeconds: c.samples.length / 16000, ms, text: out.text.trim(), wer: wer(c.text, out.text) });
        say(`  ${c.clip}: ${ms} ms, “${out.text.trim()}”`);
        drawTable();
      }
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      if (mem) run.heapMb = Math.round(mem.usedJSHeapSize / 1e6);
      await asr.dispose?.();
    } catch (e) {
      run.error = (e as Error).message ?? String(e);
      say(`${model.label} ${device}: ${run.error}`);
    }
    status.textContent = '';
    drawTable();
  };

  const guard = (fn: () => Promise<void>) => async () => {
    if (busy) return;
    busy = true;
    buttons.querySelectorAll('button').forEach((b) => { if (!b.classList.contains('bench-copy')) (b as HTMLButtonElement).disabled = true; });
    try { await fn(); } finally {
      busy = false;
      buttons.querySelectorAll('button').forEach((b) => { (b as HTMLButtonElement).disabled = false; });
    }
  };
  for (const m of MODELS) for (const d of ['webgpu', 'wasm'] as const) {
    buttons.append(h('button.btn', { type: 'button', onclick: guard(() => runOne(m, d)) }, `${t(S.run)}: ${m.label}, ${d === 'webgpu' ? 'WebGPU' : 'WebAssembly'} (~${m.mb[d]} MB)`));
  }
  // «Run all» skips WebGPU where the browser has none, instead of filling the table with errors.
  buttons.append(h('button.btn.primary', { type: 'button', onclick: guard(async () => { for (const m of MODELS) for (const d of ['webgpu', 'wasm'] as const) if (d === 'wasm' || gpu.ok) await runOne(m, d); }) }, t(S.runAll)));
  buttons.append(h('button.btn.ghost.bench-copy', { type: 'button', onclick: async () => {
    const ok = await copyText(JSON.stringify({ at: new Date().toISOString(), userAgent: navigator.userAgent, threads: navigator.hardwareConcurrency, memoryGb: nav.deviceMemory, gpu, runs: runs.map((r) => ({ ...r, summary: summarise(r) })) }, null, 2));
    status.textContent = ok ? t(S.copied) : '';
  } }, t(S.copy)));
  return { dispose: () => root.remove() };
}
