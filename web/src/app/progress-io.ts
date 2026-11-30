// Export and import of the progress file, shared by the top bar, the footer,
// the reminder and Settings, so that every place that saves the file also
// tells the learner how to load it on another device.

import { downloadFile, pickFile, toast } from '../core/dom';
import { bi, fmt, t, type Bi } from '../core/i18n';
import { ImportError, store } from '../core/store';
import { exportWithFeedback, importFeedback } from '../engine/feedback/threads';

export const MOVE_HINT = bi(
  'Чтобы продолжить на другом устройстве, выгрузите здесь файл прогресса, перешлите его себе, например по почте или в мессенджере, а на другом устройстве откройте «Настройки» и нажмите «Загрузить прогресс». Файл добавит пройденные уроки к тому, что уже сохранено на втором устройстве, и ничего там не сотрёт.',
  'To continue on another device, export the progress file here, send it to yourself, for example by e-mail or in a messenger, and on the other device open Settings and press “Import progress”. The file adds the lessons you have done to what is already saved on the second device and erases nothing there.',
);

export async function exportProgressFile(): Promise<void> {
  downloadFile(`devops-trainer-progress-${new Date().toISOString().slice(0, 10)}.json`, await exportWithFeedback(store.exportJSON()));
  toast(t(bi('Файл прогресса сохранён. На другом устройстве откройте «Настройки» и нажмите «Загрузить прогресс».', 'The progress file is saved. On another device open Settings and press “Import progress”.')), 6000);
}

const IMPORT_ERRORS: Record<ImportError['code'], Bi> = {
  json: bi('Этот файл не похож на файл прогресса: в нём нет данных в формате JSON.', 'This file does not look like a progress file: it holds no JSON data.'),
  format: bi('Этот файл не похож на файл прогресса курса. Выберите файл devops-trainer-progress, выгруженный кнопкой «Выгрузить прогресс».', 'This is not a course progress file. Choose a devops-trainer-progress file saved with “Export progress”.'),
  version: bi('Файл выгружен более новой версией курса. Обновите страницу и попробуйте ещё раз.', 'The file was saved by a newer version of the course. Reload the page and try again.'),
};

/** The learner-facing outcome of importing a progress file's text (or of a transfer link, `from: 'link'`). */
export async function importProgressText(text: string, from: 'file' | 'link' = 'file'): Promise<{ ok: boolean; message: string }> {
  try {
    const r = await store.importJSON(text);
    await importFeedback(text);
    return {
      ok: true,
      message: r.added
        ? t(fmt(bi('Прогресс загружен: добавлено записей журнала {n}. То, что уже было на этом устройстве, сохранилось.', 'Progress imported: {n} log entries added. What was already on this device is kept.'), { n: r.added }))
        : from === 'link'
          ? t(bi('Всё, что передано по этой ссылке, уже есть на этом устройстве, поэтому ничего не изменилось.', 'Everything this link carries is already on this device, so nothing has changed.'))
          : t(bi('Всё из этого файла уже есть на этом устройстве, поэтому ничего не изменилось.', 'Everything in this file is already on this device, so nothing has changed.')),
    };
  } catch (e) {
    return { ok: false, message: t(e instanceof ImportError ? IMPORT_ERRORS[e.code] : IMPORT_ERRORS.format) };
  }
}

export async function importProgressFile(): Promise<void> {
  const text = await pickFile();
  if (text === null) return;
  toast((await importProgressText(text)).message, 6000);
}
