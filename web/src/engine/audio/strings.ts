// Interface strings of the audio engine.
// RU-DRAFT: every Russian string in this file is an agent's draft waiting for the owner's rewrite.

import { bi } from '../../core/i18n';

export const S = {
  play: bi('Слушать', 'Play'),
  pause: bi('Пауза', 'Pause'),
  back: bi('Назад на 2 секунды', 'Back 2 seconds'),
  forward: bi('Вперёд на 2 секунды', 'Forward 2 seconds'),
  setA: bi('Начало повтора (A)', 'Loop start (A)'),
  setB: bi('Конец повтора (B)', 'Loop end (B)'),
  loop: bi('Повтор A–B', 'A–B loop'),
  clearLoop: bi('Сбросить повтор', 'Clear the loop'),
  speed: bi('Скорость', 'Speed'),
  showText: bi('Показать текст', 'Show the transcript'),
  hideText: bi('Скрыть текст', 'Hide the transcript'),
  waveform: bi('Звуковая волна: щелчок переходит к месту, перетаскивание с Shift задаёт участок повтора', 'Waveform: click to jump, Shift-drag to set the loop'),
  keys: bi('Клавиши: пробел — слушать или пауза, ← → — на 2 секунды, A и B — границы повтора, L — повтор, Esc — сбросить, − и = — скорость, T — текст.', 'Keys: Space plays or pauses, ← → move 2 seconds, A and B set the loop, L toggles it, Esc clears it, − and = change the speed, T shows the transcript.'),
  synthetic: bi('Голос синтезирован моделью Kokoro-82M.', 'The voice is synthesised by the Kokoro-82M model.'),
  playsLeft: bi('Осталось прослушиваний: {n}', 'Plays left: {n}'),
  noPlays: bi('Прослушивания закончились', 'No plays left'),
  loadError: bi('Не удалось загрузить запись. Проверьте соединение и обновите страницу.', 'The recording could not be loaded. Check the connection and reload the page.'),
  record: bi('Записать', 'Record'),
  stop: bi('Остановить', 'Stop'),
  recording: bi('Идёт запись', 'Recording'),
  listenBack: bi('Ваша запись', 'Your recording'),
  micDenied: bi('Браузер не дал доступ к микрофону. Разрешите микрофон для этого сайта в настройках браузера и нажмите «Записать» ещё раз, или выполните задание без записи: повторяйте вслух за диктором.', 'The browser did not allow the microphone. Allow it for this site in the browser settings and press Record again, or do the task without recording: repeat aloud after the speaker.'),
  micMissing: bi('Микрофон не найден. Подключите микрофон или выполните задание без записи: повторяйте вслух за диктором.', 'No microphone was found. Connect one, or do the task without recording: repeat aloud after the speaker.'),
  micBusy: bi('Микрофон занят другой программой. Закройте её и попробуйте ещё раз.', 'Another program is using the microphone. Close it and try again.'),
  micUnsupported: bi('Этот браузер не умеет записывать звук на странице. Выполните задание без записи: повторяйте вслух за диктором.', 'This browser cannot record audio on a page. Do the task without recording: repeat aloud after the speaker.'),
  micFailed: bi('Запись не началась. Обновите страницу и попробуйте ещё раз.', 'Recording did not start. Reload the page and try again.'),
  private: bi('Записи хранятся только в этом браузере и никуда не отправляются.', 'Recordings stay in this browser and are never sent anywhere.'),
  level: bi('Громкость микрофона', 'Microphone level'),
};
