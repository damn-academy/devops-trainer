// Moving progress to another device by a link and a QR code (Settings), and
// accepting such a link on the other device (/<lang>/p/<code>). The link is
// given as /<lang>/#/p/<code>: the code carries the key, and a fragment never
// reaches the server or its logs; the app moves it into the path on load
// (core/legacy.ts).

import { h, toast } from '../core/dom';
import { bi, lang, t } from '../core/i18n';
import { href } from '../core/router';
import { decodeLink, encodeLink, isShortCode, LONG_LINK, resolveShortCode, shortCode, TransferGone } from '../core/progress-transfer';
import { store } from '../core/store';
import { endpoint, exportWithFeedback } from '../engine/feedback/threads';
import { importProgressText } from './progress-io';

/** The feedback service keeps short codes next to the reports. */
const transferService = (): string => (endpoint() ? `${endpoint()}/transfer` : '');
const linkBase = (): string => `${location.origin}/${lang()}/#/p/`;

const L = {
  transfer: bi('Перенести на другое устройство', 'Transfer to another device'),
  about: bi(
    'Можно обойтись и без файла. Кнопка «Перенести на другое устройство» показывает ссылку и QR-код: наведите на код камеру телефона или перешлите ссылку себе, откройте её на другом устройстве в течение семи дней и подтвердите загрузку.',
    'You can also do without a file. “Transfer to another device” shows a link and a QR code: point the phone’s camera at the code or send the link to yourself, open it on the other device within seven days and confirm the import.',
  ),
  ready: bi(
    'Наведите на код камеру телефона или скопируйте ссылку и откройте её на другом устройстве. Ссылка действует семь дней.',
    'Point the phone’s camera at the code, or copy the link and open it on the other device. The link works for seven days.',
  ),
  long: bi(
    'Прогресса накопилось много, поэтому ссылка вышла длинной: мессенджер может разбить её на несколько сообщений, а QR-код получился бы слишком плотным для камеры. Короткую ссылку может сделать наш сервер. Прогресс шифруется прямо в браузере, а ключ остаётся только в самой ссылке, поэтому сервер хранит одни зашифрованные данные и через семь дней удаляет их.',
    'There is a lot of progress, so the link came out long: a messenger may split it into several messages, and a QR code would be too dense for a camera. Our server can make a short link. The progress is encrypted right in the browser and the key stays only in the link itself, so the server keeps nothing but encrypted data and deletes it after seven days.',
  ),
  longOffline: bi(
    'Прогресса накопилось много, поэтому ссылка вышла длинной. Если мессенджер разобьёт её на несколько сообщений, выгрузите файл прогресса и перешлите его себе.',
    'There is a lot of progress, so the link came out long. If a messenger splits it into several messages, export the progress file and send it to yourself instead.',
  ),
  makeShort: bi('Сделать короткую ссылку', 'Make a short link'),
  shortFailed: bi(
    'Не удалось связаться с сервером. Скопируйте длинную ссылку или выгрузите файл прогресса.',
    'Could not reach the server. Copy the long link or export the progress file.',
  ),
  failed: bi('Не удалось создать ссылку, поэтому воспользуйтесь выгрузкой файла.', 'Could not create a link, so use the file export instead.'),
  copy: bi('Скопировать ссылку', 'Copy link'),
  copied: bi('Ссылка скопирована.', 'The link is copied.'),
  field: bi('Ссылка для переноса прогресса', 'Progress transfer link'),
  qr: bi('QR-код ссылки для переноса прогресса', 'QR code of the progress transfer link'),
  incomingTitle: bi('Перенос прогресса', 'Progress transfer'),
  incoming: bi(
    'Эта ссылка переносит прогресс с другого устройства. Пройденные уроки добавятся к тому, что уже сохранено здесь, и ничего не сотрут.',
    'This link brings progress over from another device. The lessons you have done are added to what is already saved here, and nothing is erased.',
  ),
  accept: bi('Загрузить прогресс по ссылке', 'Import progress from this link'),
  gone: bi(
    'Ссылка повреждена или срок её действия истёк. Создайте новую на исходном устройстве.',
    'The link is damaged or has expired. Make a new one on the source device.',
  ),
  offline: bi(
    'Не удалось получить прогресс с сервера. Проверьте соединение с сетью и попробуйте ещё раз.',
    'The progress could not be fetched from the server. Check the network connection and try again.',
  ),
};

/** A QR code as an SVG element, drawn from the module matrix (the encoder is loaded on first use and works offline). */
export async function qrCode(text: string, label: string): Promise<SVGSVGElement> {
  const { default: qrcode } = await import('qrcode-generator');
  // Low error correction keeps long links at a version a phone camera still reads.
  const qr = qrcode(0, text.length > 300 ? 'L' : 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 4;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${n + 2 * quiet} ${n + 2 * quiet}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.classList.add('qr-code');
  const bg = document.createElementNS(ns, 'rect');
  bg.setAttribute('width', '100%');
  bg.setAttribute('height', '100%');
  bg.setAttribute('fill', '#fff');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#000');
  svg.append(bg, path);
  return svg;
}

function linkField(url: string): HTMLElement[] {
  const field = h('textarea', { rows: url.length > 200 ? 4 : 2, readonly: true, 'aria-label': t(L.field) }) as HTMLTextAreaElement;
  field.value = url;
  const copy = h('button.btn', { type: 'button' }, t(L.copy));
  copy.addEventListener('click', async () => {
    field.select();
    try {
      await navigator.clipboard.writeText(url);
      toast(t(L.copied));
    } catch {
      field.focus();
    }
  });
  return [field, copy];
}

async function showLink(box: HTMLElement, url: string, before: Node[] = []): Promise<void> {
  const qr = h('div.transfer-qr');
  box.replaceChildren(...before, h('p', {}, t(L.ready)), qr, ...linkField(url));
  try {
    qr.append(await qrCode(url, t(L.qr)));
  } catch {
    qr.remove();
  }
}

/** The "Transfer to another device" button with its explanation and the box where the link appears. */
export function transferControls(): { button: HTMLElement; about: HTMLElement; box: HTMLElement } {
  const box = h('div.progress-transfer', { 'aria-live': 'polite' });
  const button = h('button.btn', { type: 'button' }, t(L.transfer));
  button.addEventListener('click', async () => {
    button.setAttribute('disabled', '');
    try {
      const json = await exportWithFeedback(store.exportJSON());
      const url = linkBase() + (await encodeLink(json));
      if (url.length <= LONG_LINK) return await showLink(box, url);
      const service = transferService();
      if (!service) {
        box.replaceChildren(h('p', {}, t(L.longOffline)), ...linkField(url));
        return;
      }
      const make = h('button.btn', { type: 'button' }, t(L.makeShort));
      const status = h('p.small.muted', { role: 'status' });
      make.addEventListener('click', async () => {
        make.setAttribute('disabled', '');
        try {
          await showLink(box, linkBase() + (await shortCode(json, service)));
        } catch {
          status.textContent = t(L.shortFailed);
          make.removeAttribute('disabled');
        }
      });
      box.replaceChildren(h('p', {}, t(L.long)), h('div.row', {}, make), status, ...linkField(url));
    } catch {
      toast(t(L.failed));
    } finally {
      button.removeAttribute('disabled');
    }
  });
  return { button, about: h('p', {}, t(L.about)), box };
}

/** The panel at the top of Settings when the page was opened by a transfer link. */
export function incomingTransfer(code: string): HTMLElement {
  const accept = h('button.btn', { type: 'button' }, t(L.accept));
  const result = h('p', { role: 'status' });
  accept.addEventListener('click', async () => {
    accept.setAttribute('disabled', '');
    let json: string;
    try {
      json = isShortCode(code) && transferService() ? await resolveShortCode(code, transferService()) : await decodeLink(code);
    } catch (e) {
      const offline = isShortCode(code) && !(e instanceof TransferGone);
      result.textContent = t(offline ? L.offline : L.gone);
      if (offline) accept.removeAttribute('disabled');
      return;
    }
    const r = await importProgressText(json, 'link');
    result.textContent = r.message;
    if (r.ok) {
      accept.remove();
      history.replaceState(null, '', href({ name: 'settings' }));
    } else accept.removeAttribute('disabled');
  });
  return h('section.settings-sec.transfer-incoming', { 'data-id': 'transfer' }, h('h2', {}, t(L.incomingTitle)), h('p', {}, t(L.incoming)), h('div.row', {}, accept), result);
}
