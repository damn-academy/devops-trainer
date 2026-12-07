// The certificate section at the end of a course page and a profession page.
// Progress lives in the learner's browser, so the browser decides that a
// product is finished: every lesson of its blocks done (or credited by a level
// check) and every exam of those blocks passed in exam mode. Then it asks the
// feedback service for a certificate of completion with the learner's name;
// the service signs it and serves a page at /cert/<id> that anyone can open
// to check it, download it or add it to LinkedIn (service/feedback/cert.go).
// Every new course and profession gets this section through coursePage and
// professionPage; design/10, section «Сертификат о прохождении».

import { h, toast } from '../core/dom';
import { bi, lang as getLang, t } from '../core/i18n';
import { loadBlocks, registry } from '../core/registry';
import { store } from '../core/store';
import { endpoint } from '../engine/feedback/threads';
import { lessonStatus } from './status';

export interface Completion {
  lessons: { done: number; total: number };
  exams: { done: number; total: number };
  /** The date the last lesson or exam was finished, YYYY-MM-DD; absent until everything is done. */
  completed?: string;
}

const STORAGE = 'dt.certificates';

interface Issued {
  id: string;
  url: string;
  name: string;
  at: string;
}

function issued(): Record<string, Issued> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) ?? '{}') as Record<string, Issued>;
  } catch {
    return {};
  }
}

function remember(product: string, cert: Issued): void {
  localStorage.setItem(STORAGE, JSON.stringify({ ...issued(), [product]: cert }));
}

/** What the learner has finished of these blocks, from the progress in this browser. */
export function completion(blockIds: string[]): Completion {
  const lessons = blockIds.flatMap((b) => registry.blocks.get(b)?.lessons ?? []);
  const exams = [...registry.exams.values()].filter((x) => blockIds.includes(x.block)).map((x) => x.id);
  const st = store.state;
  const doneLessons = lessons.filter((id) => ['done', 'credited'].includes(lessonStatus({ id })));
  const passed = exams.map((id) => (st.exams[id] ?? []).find((r) => r.passed && r.mode === 'exam')).filter((r) => !!r);
  const c: Completion = { lessons: { done: doneLessons.length, total: lessons.length }, exams: { done: passed.length, total: exams.length } };
  if (lessons.length && c.lessons.done === c.lessons.total && c.exams.done === c.exams.total) {
    const dates = [...doneLessons.map((id) => st.lessons[id]?.doneAt ?? ''), ...passed.map((r) => r.at)].filter(Boolean).sort();
    c.completed = (dates.at(-1) ?? new Date().toISOString()).slice(0, 10);
  }
  return c;
}

const TEXT = {
  title: bi('Сертификат', 'Certificate'),
  locked: bi(
    'Когда вы пройдёте все уроки и сдадите все экзамены, здесь можно будет получить сертификат о прохождении. У него будет своя ссылка: по ней любой, например работодатель, проверит, что сертификат настоящий, а вы сможете одной кнопкой добавить его в профиль LinkedIn.',
    'Once you finish every lesson and pass every exam, you can get a certificate of completion here. It has its own link, so anyone, an employer for example, can check that it is genuine, and one button adds it to your LinkedIn profile.',
  ),
  ready: bi(
    'Вы прошли всё, что нужно для сертификата. Впишите имя так, как оно должно стоять в сертификате. Имя сохранится на сервере damn.academy, и его увидит каждый, кто откроет ссылку на сертификат.',
    'You have finished everything the certificate needs. Type your name as it should appear on the certificate. The name is stored on the damn.academy server, and anyone who opens the certificate link sees it.',
  ),
  name: bi('Имя и фамилия', 'Full name'),
  get: bi('Получить сертификат', 'Get the certificate'),
  wait: bi('Выдаём сертификат…', 'Issuing the certificate…'),
  have: bi('Ваш сертификат: ', 'Your certificate: '),
  again: bi('Выдать заново на другое имя', 'Issue it again under another name'),
  failed: bi('Сертификат не выдан: сервис недоступен. Попробуйте позже.', 'The certificate was not issued: the service is unavailable. Try again later.'),
  off: bi('На этой установке выдача сертификатов выключена.', 'Certificates are turned off on this install.'),
  checking: bi('Проверяем, что всё пройдено…', 'Checking that everything is done…'),
};

const counts = (c: Completion) =>
  bi(
    `Пройдено уроков: ${c.lessons.done} из ${c.lessons.total}` + (c.exams.total ? `, сдано экзаменов: ${c.exams.done} из ${c.exams.total}.` : '.'),
    `Lessons done: ${c.lessons.done} of ${c.lessons.total}` + (c.exams.total ? `, exams passed: ${c.exams.done} of ${c.exams.total}.` : '.'),
  );

/** The certificate section for a product made of these blocks. */
export function certificateSection(product: string, blockIds: string[]): HTMLElement {
  const root = h('section.certificate', { 'aria-labelledby': `cert-${product}` });
  const body = h('div.certificate-body', {}, h('p.small.muted', {}, t(TEXT.checking)));
  root.append(h('h2', { id: `cert-${product}` }, t(TEXT.title)), body);
  const draw = (force = false) => {
    body.replaceChildren();
    const mine = issued()[product];
    if (mine && !force) {
      body.append(
        h('p', {}, t(TEXT.have), h('a', { href: `${mine.url}?lang=${getLang()}`, target: '_blank', rel: 'noopener' }, mine.url)),
        h('p.small', {}, h('button.btn.ghost.small', { type: 'button', onclick: () => draw(true) }, t(TEXT.again))),
      );
      return;
    }
    const c = completion(blockIds);
    if (!c.completed) {
      body.append(h('p', {}, t(TEXT.locked)), h('p.small.muted', {}, t(counts(c))));
      return;
    }
    if (!endpoint()) {
      body.append(h('p.small.muted', {}, t(TEXT.off)));
      return;
    }
    const input = h('input', { type: 'text', name: 'name', autocomplete: 'name', maxlength: '100', required: true }) as HTMLInputElement;
    const button = h('button.btn.primary', { type: 'submit' }, t(TEXT.get)) as HTMLButtonElement;
    const form = h('form.certificate-form', {},
      h('label', {}, t(TEXT.name), input),
      button,
    ) as HTMLFormElement;
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      button.disabled = true;
      button.textContent = t(TEXT.wait);
      try {
        const res = await fetch(`${endpoint()}/cert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'omit',
          body: JSON.stringify({ product, name, lang: getLang(), completed: c.completed, lessons: c.lessons.total, exams: c.exams.total }),
          signal: AbortSignal.timeout(15_000),
        });
        if (res.status !== 201) throw new Error(String(res.status));
        const out = (await res.json()) as { id: string; url: string };
        remember(product, { id: out.id, url: out.url, name, at: new Date().toISOString() });
        window.open(`${out.url}?lang=${getLang()}`, '_blank', 'noopener');
        draw();
      } catch {
        toast(t(TEXT.failed));
        button.disabled = false;
        button.textContent = t(TEXT.get);
      }
    };
    body.append(h('p', {}, t(TEXT.ready)), h('p.small.muted', {}, t(counts(c))), form);
  };
  // Exams come with the block modules, which the profession page does not load by itself.
  void loadBlocks(blockIds).then(() => draw(), () => draw());
  return root;
}
