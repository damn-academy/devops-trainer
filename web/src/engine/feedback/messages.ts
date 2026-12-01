import { h } from '../../core/dom';
import { bi, lang, t } from '../../core/i18n';
import { registry } from '../../core/registry';
import { checkThreads, follows, replyTo, revision, saveFollow, sentAt, statusText, unread, type Follow } from './threads';
import type { Page } from '../../app/common';

/** Small safe Markdown subset. No HTML, images or links supplied by a message. */
export function markdownLight(text: string): HTMLElement {
  const el = h('div.feedback-prose');
  for (const line of text.split('\n')) {
    const p = h('p');
    for (const part of line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
      p.append(part.startsWith('**') && part.endsWith('**') ? h('strong', {}, part.slice(2,-2)) : part.startsWith('`') && part.endsWith('`') ? h('code', {}, part.slice(1,-1)) : document.createTextNode(part));
    }
    el.append(p);
  }
  return el;
}
/** The message's topic: the lesson it was sent from, else its first line. */
function topic(f: Follow): string {
  const lesson = typeof f.context?.lesson === 'string' ? registry.lessons.get(f.context.lesson) : undefined;
  if (lesson) return t(lesson.title);
  if (f.type === 'contact') return t(bi('Письмо автору', 'Message to the author'));
  const line = f.message.split('\n').find(l => l.trim())?.trim() ?? '';
  return line.length > 70 ? `${line.slice(0, 69)}…` : line;
}
const shortDate = (iso: string) => iso ? new Date(iso).toLocaleDateString(lang() === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short' }) : '';

export function messagesPage(): Page {
  const list = h('div.feedback-threads');
  const note = h('p', { role: 'status' }, t(bi('Проверяем, появились ли ответы.', 'Checking for new replies.')));
  const el = h('section.feedback-messages', {}, h('h1', {}, t(bi('Мои сообщения', 'My messages'))), h('p', {}, t(bi('Ответы доступны в этом браузере без аккаунта. Чтобы перенести переписку, сохраните файл прогресса в настройках.', 'Replies are available in this browser without an account. To move the conversation, save the progress file in Settings.'))), note, list);
  let disposed = false;
  const replyIds = new Map<string, string>();
  const render = async () => {
    const entries = await follows(); if (disposed) return;
    const drafts = new Map([...list.querySelectorAll<HTMLTextAreaElement>('textarea[data-thread]')].map(input => [input.dataset.thread!, input.value]));
    const open = new Set([...list.querySelectorAll<HTMLDetailsElement>('details[data-thread][open]')].map(d => d.dataset.thread!));
    list.replaceChildren();
    if (!entries.length) { list.append(h('p', {}, t(bi('Вы пока не отправляли сообщений.', 'You have not sent any messages yet.')))); return; }
    // Numbers follow the order of sending, the list shows the newest first.
    entries.sort((a, b) => sentAt(a).localeCompare(sentAt(b)));
    const numbered = entries.map((f, i) => ({ f, n: i + 1 })).reverse();
    for (const { f, n } of numbered) {
      const isUnread = unread(f);
      const summary = h('summary.feedback-row', {},
        h('span.feedback-row-n', {}, `№ ${n}`),
        h('span.feedback-row-date', {}, shortDate(sentAt(f))),
        h('span.feedback-row-topic', {}, topic(f)),
        h('span.feedback-row-status', {}, statusText(f.thread)));
      if (isUnread) summary.classList.add('has-unread');
      const article = h('details.feedback-thread', {}, summary, markdownLight(f.message)) as HTMLDetailsElement;
      article.dataset.thread = f.id;
      if (open.has(f.id)) article.open = true;
      for (const reply of f.thread?.replies ?? []) article.append(h('section.feedback-reply', {}, h('small', {}, `${reply.author === 'author' ? t(bi('Автор ответил', 'The author replied')) : t(bi('Вы написали', 'You wrote'))}, ${shortDate(reply.time)}:`), markdownLight(reply.message)));
      const input = h('textarea', { rows: 3, maxLength: 12000, required: true, 'aria-label': t(bi('Добавьте ответ.', 'Add a reply.')) });
      input.dataset.thread = f.id; input.value = drafts.get(f.id) ?? '';
      const send = h('button.btn', { type: 'submit' }, t(bi('Отправить', 'Send'))) as HTMLButtonElement;
      const error = h('p', { role: 'status' });
      const form = h('form', {}, h('label', {}, t(bi('Добавьте ответ.', 'Add a reply.')), input), send, error);
      if (!replyIds.has(f.id)) replyIds.set(f.id, crypto.randomUUID());
      form.addEventListener('submit', async e => {
        e.preventDefault(); if (!input.value.trim() || send.disabled) return; send.disabled = true;
        try { await replyTo(f, input.value.trim(), replyIds.get(f.id)!); input.value = ''; replyIds.set(f.id, crypto.randomUUID()); await render(); }
        catch { error.textContent = t(bi('Ответ не отправлен. Текст сохранён в форме, попробуйте ещё раз.', 'The reply was not sent. The text is kept in the form; please try again.')); send.disabled = false; }
      });
      input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
      article.append(form); list.append(article);
      // A thread counts as read once the learner opens it.
      if (f.thread && isUnread) article.addEventListener('toggle', () => { if (article.open && f.thread) { f.seen = revision(f.thread); summary.classList.remove('has-unread'); void saveFollow(f); } }, { once: false });
    }
  };
  void (async () => { await render(); await checkThreads(true); if (!disposed) { note.textContent = t(bi('Здесь показаны последние полученные ответы. Если сети нет, новые ответы появятся при следующем открытии.', 'These are the latest replies received. Without a network, new replies appear the next time you open this page.')); await render(); } })();
  return { el, dispose() { disposed = true; } };
}
