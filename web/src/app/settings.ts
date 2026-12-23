// Settings: language, theme, calm mode, progress export/import, storage,
// and sections registered by modules (the AI builder adds "Your AI" here).

import { h, icon, toast } from '../core/dom';
import { bi, lang, LANG_NAMES, LANGS, t, UI } from '../core/i18n';
import { registry } from '../core/registry';
import { currentQuery, go, href, switchLangHref } from '../core/router';
import { store } from '../core/store';
import type { Mounted } from '../core/types';
import { setTitle, type Page } from './common';
import { exportProgressFile, importProgressFile, MOVE_HINT } from './progress-io';
import { LOCAL_LAB_LINK } from './help';
import { incomingTransfer, transferControls } from './progress-transfer-ui';
import { getTheme, isCalm, setCalm, setTheme, type Theme } from './theme';
import { PRESENTER_UI, presenterOn, setPresenter } from './presenter';

/** Settings; `transfer` is the code of a transfer link the page was opened with. */
export function settingsPage(transfer?: string): Page {
  setTitle(t(UI.settings));
  const mounts: Mounted[] = [];
  const themeSel = h(
    'div.segmented',
    { role: 'radiogroup', 'aria-label': t(UI.theme) },
    ...(['auto', 'light', 'dark'] as Theme[]).map((th) => {
      const r = h('input', { type: 'radio', name: 'theme', value: th, checked: getTheme() === th }) as HTMLInputElement;
      r.addEventListener('change', () => setTheme(th));
      return h('label', {}, r, h('span', {}, t(th === 'auto' ? UI.themeAuto : th === 'light' ? UI.themeLight : UI.themeDark)));
    }),
  );
  const langSel = h(
    'div.segmented',
    { role: 'radiogroup', 'aria-label': t(UI.language) },
    ...LANGS.map((l) => {
      const r = h('input', { type: 'radio', name: 'lang', value: l, checked: lang() === l }) as HTMLInputElement;
      r.addEventListener('change', () => go(switchLangHref(l)));
      return h('label', {}, r, h('span', {}, LANG_NAMES[l]));
    }),
  );
  const calm = h('input', { type: 'checkbox', role: 'switch', checked: isCalm() }) as HTMLInputElement;
  calm.addEventListener('change', () => setCalm(calm.checked));

  const p = store.state;
  const persistLine =
    store.persisted === true
      ? t(bi('Браузер обещал не удалять данные курса.', 'The browser promised to keep the course data.'))
      : store.persisted === false
        ? t(bi('Браузер может удалить данные сам (например, Safari — после 7 дней без визитов). Выгружайте файл прогресса.', 'The browser may clear the data on its own (Safari does after 7 days without visits). Export a progress file.'))
        : t(bi('Браузер не сообщает, сохранит ли он данные.', 'The browser does not say whether it will keep the data.'));

  const exportBtn = h('button.btn', { type: 'button' }, icon('download'), t(UI.export));
  exportBtn.addEventListener('click', async () => {
    await exportProgressFile();
  });
  const transferUi = transferControls();
  // Links made before format 2 opened Settings with `?transfer=`.
  const incoming = transfer ?? new URLSearchParams(currentQuery()).get('transfer') ?? undefined;
  const importBtn = h('button.btn.ghost', { type: 'button' }, icon('upload'), t(UI.import));
  importBtn.addEventListener('click', async () => {
    await importProgressFile();
  });
  const resetBtn = h('button.btn.danger', { type: 'button' }, t(bi('Стереть прогресс в этом браузере', 'Erase progress in this browser')));
  resetBtn.addEventListener('click', async () => {
    if (!confirm(t(bi('Стереть весь прогресс в этом браузере? Сначала лучше выгрузить файл.', 'Erase all progress in this browser? Export a file first.')))) return;
    await store.reset();
    toast(t(bi('Прогресс стёрт', 'Progress erased')));
  });

  const extra = registry.settings.map((s) => {
    const host = h('div');
    mounts.push(s.mount(host));
    return h('section.settings-sec', { 'data-id': s.id }, h('h2', {}, t(s.title)), host);
  });
  const aiPlaceholder = registry.settings.some((s) => s.id === 'ai')
    ? null
    : h(
        'section.settings-sec',
        { 'data-id': 'ai' },
        h('h2', {}, t(bi('Ваша нейросеть', 'Your AI'))),
        h(
          'p',
          {},
          t(
            bi(
              'Наставник работает на нейросети ученика: запросы идут прямо из браузера к вашему провайдеру, наш сервер ключа не видит. Подключение появится здесь.',
              'The mentor runs on the learner’s own AI: requests go straight from the browser to your provider; our server never sees the key. Connecting will appear here.',
            ),
          ),
        ),
      );

  const el = h(
    'div.settings',
    {},
    h('h1', {}, t(UI.settings)),
    incoming ? incomingTransfer(incoming) : null,
    h('button.btn', { type: 'button', onclick: () => window.dispatchEvent(new Event('feedback-contact')) }, t(bi('Написать автору', 'Contact the author'))),
    h('section.settings-sec', {}, h('h2', {}, t(UI.language)), langSel),
    h('section.settings-sec', {}, h('h2', {}, t(PRESENTER_UI.mode)),
      h('label.switch-row', {}, h('label.switch', {}, h('input', { type: 'checkbox', role: 'switch', checked: presenterOn(), onchange: (e: Event) => setPresenter((e.target as HTMLInputElement).checked) }), h('span.switch-track', { 'aria-hidden': 'true' })),
        h('span', {}, t(bi('Показывать в уроках заметки для ведущего занятия', 'Show notes for the session presenter in lessons'), ), h('span.muted.small', {}, ` — ${t(bi('минуты по порциям, что показывает ведущий, ответы на вопросы и ссылку на план занятия', 'minutes per portion, what the presenter shows, answers to the questions and a link to the session plan'))}`)))),
    h('section.settings-sec', {}, h('h2', {}, t(UI.theme)), themeSel, h('label.switch-row', {}, h('label.switch', {}, calm, h('span.switch-track', { 'aria-hidden': 'true' })), h('span', {}, t(UI.calm), h('span.muted.small', {}, ` — ${t(UI.calmHint)}`)))),
    h(
      'section.settings-sec',
      {},
      h('h2', {}, t(UI.progress)),
      h(
        'p',
        {},
        t(bi('Прогресс автоматически сохраняется в этом браузере после каждого действия.', 'Progress is saved automatically in this browser after every action.')),
      ),
      h('p.small.muted', {}, persistLine, store.volatile ? ' ' + t(bi('Хранилище недоступно: прогресс живёт до закрытия вкладки.', 'Storage is unavailable: progress lives until the tab is closed.')) : ''),
      h('p.small.muted', {}, `${t(bi('Событий в журнале', 'Events in the log'))}: ${p.meta.events}${p.meta.lastExportAt ? ` · ${t(bi('последняя выгрузка', 'last export'))}: ${p.meta.lastExportAt.slice(0, 10)}` : ''}`),
      h('div.row', {}, exportBtn, importBtn, transferUi.button), h('p', {}, t(MOVE_HINT)), transferUi.about, transferUi.box,
      h('p.small.muted', {}, t(bi('Вход по ссылке на почту, через GitHub или Google появится позже — тогда журнал будет синхронизироваться.', 'Sign-in by e-mail link, GitHub or Google comes later; then the log will sync.'))),
    ),
    h(
      'section.settings-sec',
      { 'data-id': 'local-lab' },
      h('h2', {}, t(LOCAL_LAB_LINK)),
      h('p', {}, t(bi('Для уроков и экзаменов на настоящих машинах программа dtlab бесплатно запускает виртуальные машины курса на вашем компьютере, а когда они больше не нужны, одной командой убирает их за собой.', 'For lessons and exams on real machines the dtlab program runs the course’s virtual machines on your computer for free, and removes them with one command when they are no longer needed.'))),
      h('a.btn', { href: href({ name: 'local-lab' }) }, t(bi('Как поставить лабораторию', 'How to install the lab'))),
    ),
    h(
      'section.settings-sec',
      { 'data-id': 'about' },
      h('h2', {}, t(bi('Справка о платформе', 'About the platform'))),
      h('p', {}, t(bi('В справке рассказано, как пользоваться курсом и как он устроен, как развернуть его в своей компании или школе и как предложить в него исправление.', 'The help tells how to use the course and how it is built, how to run it in your own company or school and how to propose a fix to it.'))),
      h('a.btn', { href: href({ name: 'about' }) }, t(bi('Открыть справку', 'Open the help'))),
    ),
    ...extra,
    aiPlaceholder,
    h('section.settings-sec', {}, h('h2', {}, t(bi('Опасная зона', 'Danger zone'))), resetBtn),
  );
  return { el, dispose: () => mounts.forEach((m) => m.dispose()) };
}
