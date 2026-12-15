import { lang, onLangChange } from '../../core/i18n';
import { categories, prepare, separateTerminal, selectionContext, snapshots, type Report } from './data';
import { collectContext, listenFeedback, recentErrors, transcript } from './context';
import { FeedbackQueue, indexedQueue } from './queue';
import { endpoint, newToken, checkThreads, follows, unread, saveFollow } from './threads';
import './feedback.css';
const word = (ru: string, en: string) => lang() === 'ru' ? ru : en;
const button = (text: string, action: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = action; return b; };
export function mountFeedback(): void {
  listenFeedback();
  const queue = new FeedbackQueue(indexedQueue(), endpoint());
  const status = document.createElement('p'); status.className = 'feedback-status'; status.role = 'status';
  document.body.append(status);
  let toastTimer: ReturnType<typeof setTimeout>;
  const toast = (text: string) => { clearTimeout(toastTimer); toastTimer = setTimeout(() => status.replaceChildren(), 12000); status.replaceChildren(document.createTextNode(text + ' ')); const link = document.createElement('a'); link.href = '#/messages'; link.textContent = word('Мои сообщения', 'My messages'); status.append(link); };
  const flush = async () => { try { if ((await queue.flush()).length) toast(word('Сообщение отправлено.', 'Your report has been sent.')); } catch { /* IndexedDB may be unavailable in private mode. */ } };
  window.addEventListener('online', () => void flush()); setInterval(() => void flush(), 30000); void flush();
  let opened = false;
  async function open(target?: Element, selected?: unknown, type: 'report' | 'contact' = 'report') {
    if (opened) return; opened = true;
    const focus = document.activeElement as HTMLElement | null;
    if (!target) {
      target = focus?.closest('.goal,.quiz-item,.ex2-card,[data-model],.lsec') ?? undefined;
      if (!target) target = [...document.querySelectorAll('.lsec,[data-model],.ex2-card')].find(el => {
        const rect = el.getBoundingClientRect(); return rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2;
      });
      target ??= [...document.querySelectorAll('.lsec')].find(el => { const rect = el.getBoundingClientRect(); return rect.bottom > 0 && rect.top < innerHeight; });
    }
    const dialog = document.createElement('dialog'); dialog.className = 'feedback-dialog';
    dialog.setAttribute('aria-label', type === 'contact' ? word('Написать автору', 'Contact the author') : word('Сообщить о проблеме', 'Report a problem'));
    const form = document.createElement('form');
    const title = document.createElement('h2'); title.textContent = type === 'contact' ? word('Написать автору', 'Contact the author') : word('Сообщить о проблеме', 'Report a problem');
    const field = (name: string, input: HTMLElement) => { const label = document.createElement('label'); label.append(name, input); form.append(label); };
    form.append(title);
    let category = target?.closest('.lab')?.matches('[data-feedback-failed="true"]') || target?.closest('.lab')?.querySelector('.lab-fail,[data-feedback-failed="true"],.fail,.failed,.err,.no,[data-correct="false"]') || target?.closest('.lsec')?.querySelector('.lab-fail,[data-feedback-failed="true"],.lab .fail,.lab .err,.lab .no') ? 'broken' : 'other';
    const chips = document.createElement('div'); chips.className = 'feedback-chips'; chips.setAttribute('aria-label', word('Тему можно уточнить.', 'You can pick a topic.')); chips.role = 'group';
    const ru = ['Ошибка в тексте', 'Непонятно', 'Не работает', 'Среда зависла', 'Предложение', 'Другое'];
    const en = ['Text error', 'Unclear', 'Not working', 'Frozen', 'Suggestion', 'Other'];
    categories.forEach((v, i) => {
      const chip = button((lang() === 'ru' ? ru : en)[i], () => { category = v; for (const c of chips.children) c.setAttribute('aria-pressed', String(c === chip)); });
      chip.dataset.category = v; chip.setAttribute('aria-pressed', String(v === category)); chips.append(chip);
    });
    if (type === 'report') form.append(chips);
    if (type === 'report' && matchMedia('(pointer: coarse)').matches) {
      const places = [...document.querySelectorAll<HTMLElement>('.lsec')];
      const place = document.createElement('select'); place.add(new Option(word('Об открытой странице.', 'About the open page.'), ''));
      places.forEach((el,i) => { const option = new Option(el.querySelector('h2,h3')?.textContent ?? word('Раздел ', 'Section ') + (i + 1), String(i)); option.selected = el === target || !!target && el.contains(target); place.add(option); });
      place.onchange = () => { target = place.value === '' ? undefined : places[Number(place.value)]; };
      field(word('О каком месте вы хотите сообщить?', 'Which part of the page is this about?'), place);
    }
    // A report about a quiz section or about a review card names the question
    // (learner reports of 13–14.12.2026 came without it and could not be checked).
    if (type === 'report' && !target?.closest('.quiz-item')) {
      const section = target;
      const scope = section ? section.closest('.lsec') ?? section : document.getElementById('main');
      const items = scope ? [...scope.querySelectorAll<HTMLElement>('.quiz-item')] : [];
      if (items.length === 1) target = items[0];
      else if (items.length > 1) {
        const which = document.createElement('select'); which.add(new Option(word('Обо всём разделе.', 'About the whole section.'), ''));
        items.forEach((el, i) => { const text = (el.querySelector('.q-prompt')?.textContent ?? '').trim(); which.add(new Option(`${i + 1}. ${text.length > 90 ? text.slice(0, 89) + '…' : text}`, String(i))); });
        which.onchange = () => { target = which.value === '' ? section : items[Number(which.value)]; };
        field(word('О каком вопросе вы пишете?', 'Which question is this about?'), which);
      }
    }
    const message = document.createElement('textarea'); message.name = 'message'; message.required = true; message.maxLength = 12000; message.rows = 4;
    field(type === 'contact' ? word('Напишите автору.', 'Write to the author.') : word('Расскажите, что произошло.', 'Describe what happened.'), message);
    const contact = document.createElement('input'); contact.type = 'text'; contact.name = 'contact'; contact.maxLength = 254;
    if (type === 'contact') { field(word('Если хотите, оставьте почту или имя в Telegram, которое начинается с @.', 'Optionally leave your email or Telegram @username.'), contact);
      const email = import.meta.env.VITE_AUTHOR_EMAIL; if (email && /^[^\s@]+@[^\s@]+$/.test(email)) { const link = document.createElement('a'); link.href = 'mailto:' + email; link.textContent = word('Можно написать по электронной почте.', 'You can also send an email.'); form.append(link); }
    }
    const trap = document.createElement('input'); trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.className = 'feedback-trap'; trap.setAttribute('aria-hidden', 'true'); form.append(trap);
    const preview = document.createElement('pre'); preview.tabIndex = 0; preview.setAttribute('aria-label', word('Точный состав сообщения', 'Exact report payload'));
    const send = document.createElement('button'); send.type = 'submit'; send.textContent = word('Отправить', 'Send'); send.disabled = false;
    const close = () => dialog.close();
    const details = document.createElement('details'); const summary = document.createElement('summary'); summary.textContent = word('Вместе с сообщением уйдут: место в курсе и вывод терминала', 'Included: course location and terminal output'); details.append(summary, preview);
    if (type === 'report') { const label = document.createElement('label'); label.append(word('Если хотите, оставьте почту или имя в Telegram для ответа.', 'Optionally leave your email or Telegram @username for a reply.'), contact); details.append(label); form.append(details); }
    const error = document.createElement('p'); error.role = 'status'; form.append(error);
    form.append(send, button(word('Отмена', 'Cancel'), close)); dialog.append(form); document.body.append(dialog); dialog.showModal(); message.focus();
    dialog.addEventListener('close', () => { dialog.remove(); opened = false; focus?.focus(); });
    const base: Report = { schema: 'dt.feedback/v1', id: crypto.randomUUID(), time: new Date().toISOString(), type, category: 'other', message: '', contact: '', website: '', context: type === 'contact' ? {} : collectContext(target, selected), attachments: {}, omitted: [] };
    const attachments: Record<string, unknown> = {};
    const collecting = type === 'contact' ? Promise.resolve() : snapshots(target?.closest('.lab') ?? undefined).then(environment => {
      attachments.errors = recentErrors();
      const separated = separateTerminal(environment);
      attachments.transcript = (JSON.stringify(separated.records, null, 2).slice(-32000) + '\n' + transcript()).slice(-64000);
      attachments.environment = separated.state;
    });
    if (type === 'report' && endpoint()) {
      const context = collectContext(target);
      const query = new URLSearchParams(Object.entries(context).filter(([k,v]) => ['route','section','task','quiz','examCard','explainer','step'].includes(k) && typeof v === 'string') as [string,string][]);
      const hintURL = endpoint() + '/hint?' + query;
      void fetch(hintURL, { credentials: 'omit', signal: AbortSignal.timeout(5000) }).then(r => r.ok ? r.json() : null).then(hint => {
        if (!hint?.open || !dialog.isConnected) return;
        const hintLine = document.createElement('p'); hintLine.className = 'feedback-hint'; hintLine.append(word('Об этом месте уже сообщили, мы разбираемся. ', 'Someone has already reported this part, and we are looking into it. '));
        const same = button(word('У меня то же самое', 'I have the same problem'), () => {
          same.disabled = true;
          void fetch(hintURL, { method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(10000) }).then(r => { if (!r.ok) throw new Error(); close(); toast(word('Спасибо, мы учли ваше сообщение.', 'Thank you, we have counted your report.')); }).catch(() => { same.disabled = false; error.textContent = word('Не удалось отправить сообщение. Попробуйте ещё раз.', 'The message could not be sent. Please try again.'); });
        });
        hintLine.append(same); form.insertBefore(hintLine, chips);
      }).catch(() => {});
    }
    let payload: Report;
    let sending = false; const followToken = newToken();
    const refresh = () => {
      try {
        payload = prepare({ ...base, category, message: message.value, contact: contact.value, website: trap.value, omitted: [], context: type === 'contact' ? {} : collectContext(target, selected), attachments });
        preview.textContent = JSON.stringify(payload, null, 2); send.disabled = sending;
      } catch { preview.textContent = word('Сообщение слишком большое. Сократите текст.', 'The report is too large. Shorten your message.'); send.disabled = true; }
    };
    form.addEventListener('input', refresh); refresh(); void collecting.then(refresh);
    form.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
    form.onsubmit = async e => {
      e.preventDefault();
      const address = contact.value.trim();
      if (address && !/^(?:[^\s@]+@[^\s@]+\.[^\s@]+|@[A-Za-z0-9_]{5,32})$/.test(address)) { error.textContent = word('Проверьте адрес почты или имя в Telegram, которое начинается с @.', 'Check the email address or the Telegram username, which starts with @.'); if (type === 'report') details.open = true; contact.focus(); return; }
      if (sending || send.disabled || !message.value.trim()) return; sending = true; send.disabled = true; await collecting; refresh(); send.disabled = true;
      try {
        await queue.enqueue({ ...payload!, followToken }); close();
        toast(word('Сообщение сохранено и ожидает отправки.', 'Your message is saved and waiting to be sent.'));
        void flush();
      } catch { sending = false; send.disabled = false; error.textContent = word('Браузер не смог сохранить сообщение. Скопируйте текст и попробуйте ещё раз.', 'The browser could not save your report. Copy your message and try again.'); }
    };
  }
  window.addEventListener('feedback-contact', () => void open(undefined, undefined, 'contact'));
  const global = button(word('Сообщить о проблеме', 'Report a problem'), () => void open()); global.className = 'feedback-launch'; document.body.append(global);
  onLangChange(() => { global.textContent = word('Сообщить о проблеме', 'Report a problem'); decorate(); placeLaunch(); });
  // The button floats only in a margin wide enough for it; otherwise it
  // stands at the end of the page, so it never covers lesson text or trainer
  // controls (review round of 11.12.2026).
  function placeLaunch() {
    const main = document.getElementById('main');
    if (!main) return;
    const wide = innerWidth - 1;
    let right = 0;
    for (const el of main.querySelectorAll<HTMLElement>(':scope > *, :scope > * > *, :scope > * > * > *')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.width < wide) right = Math.max(right, r.right);
    }
    global.classList.remove('feedback-launch-inline');
    const room = innerWidth - right;
    const need = innerWidth - global.getBoundingClientRect().left + 12;
    global.classList.toggle('feedback-launch-inline', !right || room < need);
  }
  addEventListener('resize', () => placeLaunch());
  const select = button(word('Комментировать', 'Comment'), () => void open(selectionTarget, selected)); select.className = 'feedback-selection'; select.hidden = true; document.body.append(select);
  let selected: unknown, selectionTarget: Element | undefined;
  select.onpointerdown = e => e.preventDefault();
  document.addEventListener('selectionchange', () => {
    if (opened) return;
    const selection = getSelection(); selected = selectionContext(selection); selectionTarget = selection?.anchorNode?.parentElement ?? undefined;
    // A trainer that selects the text of its own field (a word picked in the
    // proofreading text) reports a selection with an empty box: the button
    // then landed over the logo in the top left corner (review of 11.12.2026).
    const rect = selection?.rangeCount ? selection.getRangeAt(0).getBoundingClientRect() : undefined;
    select.hidden = !selected || !rect || (rect.width === 0 && rect.height === 0) || !!selectionTarget?.closest('input,textarea,dialog') || !!document.activeElement?.closest('input,textarea');
    if (!select.hidden && rect) {
      select.style.left = `${Math.min(innerWidth - 160, Math.max(8, rect.left))}px`; select.style.top = `${Math.min(innerHeight - 45, Math.max(8, rect.bottom + 5))}px`;
      select.textContent = word('Комментировать', 'Comment');
    }
  });
  function decorate() {
    document.querySelectorAll<HTMLElement>('.lsec,.goal[data-task],.quiz-item,.ex2-card,[data-model]').forEach(el => {
      if (!el.querySelector(':scope > .feedback-comment')) {
        const b = button(word('Комментировать', 'Comment'), () => void open(el)); b.className = 'feedback-comment'; el.append(b);
      } else el.querySelector(':scope > .feedback-comment')!.textContent = word('Комментировать', 'Comment');
    });
  }
  let scheduled = false;
  new MutationObserver(records => {
    if (!records.some(r => [...r.addedNodes].some(n => n instanceof Element && !n.matches('.feedback-comment')))) return;
    if (!scheduled) { scheduled = true; requestAnimationFrame(() => { scheduled = false; decorate(); placeLaunch(); }); }
  }).observe(document.getElementById('main')!, { childList: true, subtree: true });
  const updates = async () => {
    const entries = await follows();
    document.querySelectorAll('.feedback-menu').forEach(el => {
      el.classList.toggle('has-unread', entries.some(unread));
      const label = entries.some(unread) ? word('Мои сообщения. Есть новые ответы.', 'My messages. There are new replies.') : word('Мои сообщения', 'My messages');
      el.setAttribute('aria-label', label);
      el.setAttribute('title', label);
    });
    for (const f of entries) {
      if (f.fixedSeen || f.thread?.status !== 'fixed' || String(f.context.route).split('/').slice(0,3).join('/') !== location.hash.split('?')[0].split('/').slice(0,3).join('/')) continue;
      const section = typeof f.context.section === 'string' ? document.getElementById('s-' + f.context.section) : document.getElementById('main');
      if (!section) continue;
      const note = document.createElement('p'); note.className = 'feedback-fixed'; note.textContent = word('Это место исправили по вашему сообщению. Спасибо.', 'We fixed this part after your report. Thank you.'); section.prepend(note);
      f.fixedSeen = true; await saveFollow(f);
    }
  };
  window.addEventListener('feedback-page', () => { void updates().catch(() => {}); });
  window.addEventListener('feedback-updated', () => { void updates().catch(() => {}); });
  void checkThreads().then(updates).catch(() => {});
  setInterval(() => void checkThreads().catch(() => {}), 3600000);
  decorate();
}
