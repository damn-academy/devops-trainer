// fold.photo (contract §8.4): the camera of the device with the reference
// silhouette of the finished model laid over the picture. The learner moves,
// scales and turns the outline to match their model and takes a still. The
// picture stays on the device; only when the learner has connected their own
// AI provider and asks for a review does the still go to that provider,
// together with the reference drawing and a rubric built from the steps'
// checks. The answer is advice and never changes progress.

import { h } from '../../../core/dom';
import { bi, lang, t } from '../../../core/i18n';
import type { WidgetReg } from '../../../core/types';
import { AiError } from '../../ai/client';
import { ai, ERRORS } from '../../ai/service';
import { renderFinal, renderSilhouette } from '../notation/render';
import type { Timeline } from '../types';
import { timeline } from '../seq';
import { PROJECT_TEXT, projectModel } from './project';
import { loadTimeline, mountAsync, paperOf } from './selfcheck';

interface PhotoProps {
  model?: string;
  alternative?: string;
  /** The final project's record key (module 19): the model comes from the step editor's text. */
  project?: string;
}

const L = {
  open: bi('Открыть камеру', 'Open the camera'),
  file: bi('Выбрать фото', 'Choose a photo'),
  shot: bi('Сделать снимок', 'Take a picture'),
  again: bi('Снять ещё раз', 'Take another'),
  size: bi('Размер контура', 'Outline size'),
  turn: bi('Поворот контура', 'Outline rotation'),
  intro: bi('Положите модель на однотонный фон, наведите камеру и совместите белый контур с моделью: перетащите его, а размер и поворот подберите ползунками.', 'Put the model on a plain background, point the camera at it and line the white outline up with the model: drag it, and set its size and rotation with the sliders.'),
  noCamera: bi('Камера недоступна: разрешите доступ к ней в настройках браузера или выберите готовое фото.', 'The camera is not available: allow access to it in the browser settings or choose a photo instead.'),
  review: bi('Попросить разбор у вашей нейросети', 'Ask your AI for a review'),
  reviewing: bi('Нейросеть смотрит снимок…', 'The AI is looking at the picture…'),
  move: bi('Контур модели: перетащите его или двигайте стрелками.', 'Model outline: drag it or move it with the arrow keys.'),
};

/** The rubric sent with the photo: symmetry, sharp creases and the alignments named in the steps' checks. */
export function photoRubric(tl: Timeline): string {
  const l = lang();
  const checks = tl.steps.map((s) => s.def.check?.[l]).filter(Boolean) as string[];
  const head =
    l === 'ru'
      ? `Это фотография бумажной модели «${tl.model.title.ru}», сложенной учеником, и эталонный рисунок той же модели. Оцените по фотографии симметрию, чёткость складок и совпадение с эталоном. Проверьте совмещения, которые требуют шаги: `
      : `This is a photo of the paper model “${tl.model.title.en}” folded by a learner, and a reference drawing of the same model. Judge from the photo its symmetry, how sharp the creases are and how well it matches the reference. Check the alignments the steps ask for: `;
  const tail = l === 'ru' ? ' Ответьте коротко и по-доброму: что получилось, что поправить и на каком шаге.' : ' Answer briefly and kindly: what worked, what to fix and at which step.';
  return head + checks.join(' ') + tail;
}

/** An SVG string as a PNG data URL (for the AI request). */
async function svgToPng(svg: string, width = 640): Promise<string> {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('svg'));
      img.src = url;
    });
    const c = document.createElement('canvas');
    c.width = width;
    c.height = Math.round((width * (img.naturalHeight || width)) / (img.naturalWidth || width));
    const g = c.getContext('2d');
    if (!g) return '';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const photoWidget: WidgetReg = {
  id: 'fold.photo',
  mount(el, props) {
    const p = props as PhotoProps;
    return mountAsync(el, async (root) => {
      let tl: Timeline;
      if (p.project) {
        const m = await projectModel(p.project);
        if (!m) {
          root.replaceChildren(h('p', { class: 'fold-note' }, t(PROJECT_TEXT.empty)));
          return;
        }
        tl = timeline(m);
      } else tl = await loadTimeline(p.model ?? '', p.alternative);
      let stream: MediaStream | null = null;
      const stage = h('div', { class: 'fold-photo-stage', style: 'position:relative;width:100%;max-width:520px;aspect-ratio:3/4;background:#222;border-radius:var(--r,8px);overflow:hidden;touch-action:none' });
      const video = h('video', { playsinline: true, muted: true, autoplay: true, style: 'width:100%;height:100%;object-fit:cover' }) as HTMLVideoElement;
      const still = h('img', { alt: '', hidden: true, style: 'width:100%;height:100%;object-fit:cover' }) as HTMLImageElement;
      const overlay = h('div', { tabindex: '0', role: 'img', 'aria-label': t(L.move), style: 'position:absolute;left:50%;top:50%;width:60%;cursor:grab;transform-origin:center' });
      overlay.innerHTML = renderSilhouette(tl.final, { size: 320 });
      stage.append(video, still, overlay);
      let x = 0;
      let y = 0;
      let k = 1;
      let deg = 0;
      const place = () => (overlay.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${deg}deg) scale(${k})`);
      place();
      let drag: { px: number; py: number; x: number; y: number } | null = null;
      overlay.addEventListener('pointerdown', (e) => {
        drag = { px: e.clientX, py: e.clientY, x, y };
        overlay.setPointerCapture(e.pointerId);
      });
      overlay.addEventListener('pointermove', (e) => {
        if (!drag) return;
        x = drag.x + e.clientX - drag.px;
        y = drag.y + e.clientY - drag.py;
        place();
      });
      overlay.addEventListener('pointerup', () => (drag = null));
      overlay.addEventListener('keydown', (e) => {
        const d = e.shiftKey ? 20 : 4;
        if (e.key === 'ArrowLeft') x -= d;
        else if (e.key === 'ArrowRight') x += d;
        else if (e.key === 'ArrowUp') y -= d;
        else if (e.key === 'ArrowDown') y += d;
        else return;
        e.preventDefault();
        place();
      });
      const range = (label: string, min: number, max: number, val: number, step: number, set: (v: number) => void) => {
        const input = h('input', { type: 'range', min, max, step, value: val }) as HTMLInputElement;
        input.addEventListener('input', () => {
          set(Number(input.value));
          place();
        });
        return h('label', { style: 'display:grid;gap:4px' }, label, input);
      };
      const status = h('div', { role: 'status' });
      const answer = h('div', { class: 'fold-answer' });
      const openBtn = h('button', { type: 'button', class: 'btn primary' }, t(L.open));
      const fileInput = h('input', { type: 'file', accept: 'image/*', hidden: true }) as HTMLInputElement;
      const fileBtn = h('button', { type: 'button', class: 'btn' }, t(L.file));
      const shotBtn = h('button', { type: 'button', class: 'btn', hidden: true }, t(L.shot));
      const againBtn = h('button', { type: 'button', class: 'btn', hidden: true }, t(L.again));
      const reviewBtn = h('button', { type: 'button', class: 'btn', hidden: true }, t(L.review));
      let photo = '';
      const showStill = (url: string) => {
        photo = url;
        still.src = url;
        still.hidden = false;
        video.hidden = true;
        shotBtn.hidden = true;
        againBtn.hidden = false;
        reviewBtn.hidden = !ai().status.configured;
      };
      const stop = () => {
        stream?.getTracks().forEach((tr) => tr.stop());
        stream = null;
      };
      openBtn.addEventListener('click', async () => {
        status.textContent = '';
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
          video.srcObject = stream;
          video.hidden = false;
          still.hidden = true;
          shotBtn.hidden = false;
          againBtn.hidden = true;
          openBtn.hidden = true;
        } catch {
          status.textContent = t(L.noCamera);
        }
      });
      shotBtn.addEventListener('click', () => {
        const c = document.createElement('canvas');
        c.width = video.videoWidth || 960;
        c.height = video.videoHeight || 1280;
        c.getContext('2d')?.drawImage(video, 0, 0, c.width, c.height);
        stop();
        showStill(c.toDataURL('image/jpeg', 0.85));
      });
      againBtn.addEventListener('click', () => {
        still.hidden = true;
        openBtn.hidden = false;
        againBtn.hidden = true;
        reviewBtn.hidden = true;
        openBtn.click();
      });
      fileBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (!f) return;
        stop();
        const r = new FileReader();
        r.onload = () => showStill(String(r.result));
        r.readAsDataURL(f);
      });
      reviewBtn.addEventListener('click', async () => {
        reviewBtn.disabled = true;
        answer.textContent = t(L.reviewing);
        try {
          const ref = await svgToPng(renderFinal(tl, { ...paperOf(tl), resolve: true, lang: lang() }));
          let text = '';
          const run = ai().stream(
            {
              messages: [{ role: 'user', content: photoRubric(tl), images: ref ? [photo, ref] : [photo] }],
              maxTokens: 700,
              temperature: 0.3,
            },
            (d) => {
              text += d;
              answer.textContent = text;
            },
          );
          answer.textContent = await run.done;
        } catch (e) {
          answer.textContent = e instanceof AiError ? t(ERRORS[e.code]) : String(e);
        } finally {
          reviewBtn.disabled = false;
        }
      });
      root.replaceChildren(
        h('p', {}, t(L.intro)),
        stage,
        h('div', { class: 'fold-grid' }, range(t(L.size), 0.3, 2.5, 1, 0.01, (v) => (k = v)), range(t(L.turn), -180, 180, 0, 1, (v) => (deg = v))),
        h('div', { class: 'fold-row' }, openBtn, fileBtn, shotBtn, againBtn, reviewBtn, fileInput),
        status,
        answer,
      );
      return stop;
    });
  },
};
