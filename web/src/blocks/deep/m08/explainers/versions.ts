// deep.version-roundtrip — one object, two versions of its kind. A form
// written in one version goes to the API server, is rewritten into the
// storage version, lies in etcd, and is read back in another version. With
// the strategy None the server changes only apiVersion, and a field the
// other version's schema lacks is pruned and lost; a conversion webhook
// renames host to domain and back. The behaviour of None is the one
// recorded on kube-apiserver 1.37.2 (module-08/real/categories-stored-versions.txt).

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, line, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

type Ver = 'v1alpha1' | 'v1';
type Fields = Record<string, string>;
interface S {
  at: 'client' | 'server' | 'etcd' | 'reader';
  form: { ver: Ver; fields: Fields } | null;
  stored: { ver: Ver; fields: Fields } | null;
  /** The fields that were cut off on the last move. */
  lost: string[];
  hook: 'idle' | 'busy' | 'down';
  storedVersions: Ver[];
  webhook: boolean;
}

/** The schema of each version: v1alpha1 had `host`, v1 renamed it to `domain`. */
const SCHEMA: Record<Ver, string[]> = { v1alpha1: ['image', 'replicas', 'host'], v1: ['image', 'replicas', 'domain'] };

/** Convert the spec of a Website between versions as the server would. */
export function convert(fields: Fields, from: Ver, to: Ver, strategy: 'None' | 'Webhook'): { fields: Fields; lost: string[] } {
  if (from === to) return { fields, lost: [] };
  let out: Fields = { ...fields };
  if (strategy === 'Webhook') {
    if (to === 'v1' && 'host' in out) { out.domain = out.host; delete out.host; }
    if (to === 'v1alpha1' && 'domain' in out) { out.host = out.domain; delete out.domain; }
  }
  const lost = Object.keys(out).filter((k) => !SCHEMA[to].includes(k));
  out = Object.fromEntries(Object.entries(out).filter(([k]) => SCHEMA[to].includes(k)));
  return { fields: out, lost };
}

const written = (ver: Ver): Fields => (ver === 'v1alpha1' ? { image: 'trainer/web:1.0', replicas: '1', host: 'old.example.com' } : { image: 'trainer/web:1.0', replicas: '1', domain: 'old.example.com' });
const show = (f: Fields) => Object.entries(f).map(([k, v]) => `${k}: ${v}`);

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const writeAs = p.writeAs as Ver;
  const storage = p.storage as Ver;
  // A broken webhook implies there is one.
  const strategy = broken.has('down') ? 'Webhook' : (p.strategy as 'None' | 'Webhook');
  const readAs: Ver = writeAs === 'v1' ? 'v1alpha1' : 'v1';
  const frames: Frame<S>[] = [];
  let st: S = { at: 'client', form: { ver: writeAs, fields: written(writeAs) }, stored: null, lost: [], hook: 'idle', storedVersions: [storage], webhook: strategy === 'Webhook' };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, stop });
  };
  push('write', fmt(bi(
    'Старый клиент пишет Website в версии {w}. В его бланке поле {f}: так эта версия называет домен сайта.',
    'An old client writes a Website in version {w}. Its form has the field {f}: that is what this version calls the site’s domain.'), { w: writeAs, f: writeAs === 'v1alpha1' ? 'host' : 'domain' }), 'client', {});
  push('arrive', fmt(bi(
    'Бланк пришёл на API-сервер. Хранит CRD объекты только в одной версии, в той, у которой storage: true. Сейчас это {s}.',
    'The form has reached the API server. The CRD keeps objects in one version only, the one with storage: true. Now that is {s}.'), { s: storage }), 'server', { at: 'server' });
  const needHook = strategy === 'Webhook' && writeAs !== storage;
  if (needHook && broken.has('down')) {
    push('down', bi(
      'Версии разные, и сервер вызывает вебхук преобразования, но сервис вебхука не отвечает. Сервер не может записать объект в версии хранения и отказывает в записи.',
      'The versions differ, so the server calls the conversion webhook, but the webhook’s service does not answer. The server cannot write the object in the storage version and refuses the write.'),
    'hook', { hook: 'down' }, { tool: `$ kubectl apply -f old.yaml\nError from server: error when creating "old.yaml": conversion webhook for web.example.com/${writeAs}, Kind=Website failed: Post "https://website-conversion.web-system.svc:443/convert?timeout=30s": dial tcp 10.96.14.7:443: connect: connection refused`, note: bi('Пока вебхук не работает, объекты этого вида нельзя ни записать, ни прочитать в другой версии. Поэтому вебхук преобразования разворачивают в нескольких копиях, как и сам API-сервер.', 'While the webhook is down, objects of this kind can be neither written nor read in another version. That is why a conversion webhook is deployed in several copies, like the API itself.') });
    return frames;
  }
  const inStore = convert(st.form!.fields, writeAs, storage, strategy);
  push('to-storage', writeAs === storage
    ? bi('Бланк уже в версии хранения, преобразовывать нечего. Сервер проверяет его по схеме этой версии.', 'The form is already in the storage version, so there is nothing to convert. The server checks it against that version’s schema.')
    : strategy === 'Webhook'
      ? fmt(bi('Версии разные. Сервер отправляет объект вебхуку преобразования, и тот переименовывает поле: {a} становится {b}.', 'The versions differ. The server sends the object to the conversion webhook, which renames the field: {a} becomes {b}.'), { a: writeAs === 'v1alpha1' ? 'host' : 'domain', b: writeAs === 'v1alpha1' ? 'domain' : 'host' })
      : fmt(bi('Версии разные, а стратегия преобразования None: сервер только меняет apiVersion на {s}. Поля {l} в схеме {s} нет, и сервер его отсекает.', 'The versions differ, and the conversion strategy is None: the server only changes apiVersion to {s}. The field {l} is not in the {s} schema, and the server prunes it.'), { s: storage, l: inStore.lost.join(', ') || '—' }),
  needHook ? 'hook' : 'server', { form: { ver: storage, fields: inStore.fields }, lost: inStore.lost, hook: needHook ? 'busy' : 'idle' });
  push('etcd', fmt(bi(
    'В etcd лежит объект в версии {s}. В status CRD сервер записал storedVersions: [{v}], все версии, которые хоть раз были версией хранения: в них объекты могут лежать в etcd.',
    'etcd holds the object in version {s}. In the CRD’s status the server recorded storedVersions: [{v}], every version that has ever been the storage version: objects may lie in etcd in them.'), { s: storage, v: st.storedVersions.join(', ') }),
  'etcd', { at: 'etcd', stored: { ver: storage, fields: inStore.fields }, form: null, hook: 'idle' });
  const back = convert(inStore.fields, storage, readAs, strategy);
  const hookOnRead = strategy === 'Webhook' && storage !== readAs;
  if (hookOnRead && broken.has('down')) {
    push('down-read', bi(
      'Новый клиент читает объект в другой версии, сервер вызывает вебхук преобразования, но его сервис не отвечает. Чтение завершается ошибкой, хотя сам объект в etcd цел.',
      'A new client reads the object in another version, the server calls the conversion webhook, but its service does not answer. The read fails, although the object itself is intact in etcd.'),
    'hook', { hook: 'down' }, { tool: `$ kubectl get website blog\nError from server: conversion webhook for web.example.com/${storage}, Kind=Website failed: Post "https://website-conversion.web-system.svc:443/convert?timeout=30s": dial tcp 10.96.14.7:443: connect: connection refused`, note: bi('Пока вебхук не работает, объекты этого вида нельзя прочитать в другой версии. Поэтому вебхук преобразования разворачивают в нескольких копиях.', 'While the webhook is down, objects of this kind cannot be read in another version. That is why a conversion webhook is deployed in several copies.') });
    return frames;
  }
  push('read', fmt(bi(
    'Новый клиент читает тот же объект в версии {r}. Сервер достаёт его из etcd и {how}',
    'A new client reads the same object in version {r}. The server takes it from etcd and {how}'), {
    r: readAs,
    how: storage === readAs ? t(bi('отдаёт как есть, потому что версия совпадает.', 'returns it as it is: the version matches.'))
      : hookOnRead ? t(bi('просит вебхук переписать его в эту версию.', 'asks the webhook to rewrite it into this version.'))
        : t(bi('меняет только apiVersion; поля, которых нет в схеме этой версии, отсекаются.', 'changes only apiVersion; fields that are not in this version’s schema are pruned.')),
  }), hookOnRead ? 'hook' : 'server', { at: 'reader', form: { ver: readAs, fields: back.fields }, lost: back.lost, hook: hookOnRead ? 'busy' : 'idle' });
  const kept = 'domain' in back.fields || 'host' in back.fields;
  push('result', kept
    ? bi('Домен сайта дошёл до читателя: с какой версией ни работай, данные одни и те же. Так и должно быть, когда версии отличаются только формой.', 'The site’s domain reached the reader: whichever version you use, the data is the same. That is how it should be when versions differ only in form.')
    : bi('Домен сайта потерян: одно поле переименовали, а без вебхука сервер не знает, что host и domain одно и то же. Стратегия None годится, только когда схемы версий совпадают.', 'The site’s domain is lost: a field was renamed, and without a webhook the server does not know that host and domain are the same thing. The None strategy fits only when the versions’ schemas match.'),
  'reader', { hook: 'idle' });
  return frames;
}

const POS = (n: boolean): Record<'client' | 'server' | 'etcd' | 'reader' | 'hook', Pt> => (n
  ? { client: [100, 70], server: [190, 230], etcd: [100, 400], reader: [280, 400], hook: [280, 70] }
  : { client: [100, 150], server: [330, 150], etcd: [560, 260], reader: [700, 110], hook: [330, 300] });

export const versionsScene: Scene<S> = {
  id: 'deep.version-roundtrip',
  title: bi('Одна запись, две версии', 'One record, two versions'),
  summary: bi(
    'Объект Website существует в двух версиях вида: в v1alpha1 домен сайта называется host, в v1 — domain. Конверт с бланком идёт от старого клиента к API-серверу, ложится в etcd в версии хранения и уходит к новому клиенту в другой версии. Следите, какие поля доходят до нового клиента.',
    'The Website object lives in two versions of its kind: in v1alpha1 the site’s domain is called host, in v1 it is domain. The envelope with the form goes from an old client to the API server, lies in etcd in the storage version and goes to a new client in another version. Watch which fields make it to the end.'),
  legend: [
    { cls: 'sw-env', text: bi('бланк объекта в пути', 'the object’s form on its way') },
    { cls: 'sw-err', text: bi('поле отсечено', 'a pruned field') },
  ],
  knobs: [
    { id: 'writeAs', label: bi('В какой версии пишет клиент', 'Which version the client writes'), kind: 'choice', default: 'v1alpha1', options: [{ id: 'v1alpha1', label: bi('v1alpha1 (host)', 'v1alpha1 (host)') }, { id: 'v1', label: bi('v1 (domain)', 'v1 (domain)') }], group: bi('Клиенты', 'Clients') },
    { id: 'storage', label: bi('Версия хранения в CRD', 'The storage version in the CRD'), kind: 'choice', default: 'v1', options: [{ id: 'v1', label: bi('v1', 'v1') }, { id: 'v1alpha1', label: bi('v1alpha1', 'v1alpha1') }], group: bi('Описание CRD', 'The CRD') },
    { id: 'strategy', label: bi('Преобразование версий', 'Version conversion'), kind: 'choice', default: 'None', options: [{ id: 'None', label: bi('None: только apiVersion', 'None: apiVersion only') }, { id: 'Webhook', label: bi('Webhook: своя программа', 'Webhook: your program') }], group: bi('Описание CRD', 'The CRD') },
  ],
  breaks: [{ id: 'down', label: bi('Сервис вебхука преобразования не отвечает (при Webhook и разных версиях)', 'The conversion webhook’s service does not answer (with Webhook and different versions)') }],
  asks: [{
    id: 'none-host',
    prompt: bi('Клиент пишет v1alpha1 с полем host, хранится v1, преобразование None. Что увидит клиент, который прочитает объект в той же v1alpha1?', 'A client writes v1alpha1 with the field host, v1 is stored, conversion is None. What will a client see who reads the object in the same v1alpha1?'),
    options: [{ id: 'kept', text: bi('host на месте: читаем в той же версии', 'host is there: we read in the same version') }, { id: 'lost', text: bi('host пропал: его отсекли при записи в v1', 'host is gone: it was pruned on the write into v1') }],
    trigger: (c, p) => c.kind === 'param' && c.id === 'strategy' && c.value === 'None' && p.writeAs === 'v1alpha1' && p.storage === 'v1',
    resolve: (_f, p) => ('host' in convert(convert(written(p.writeAs as Ver), p.writeAs as Ver, p.storage as Ver, 'None').fields, p.storage as Ver, 'v1alpha1', 'None').fields ? 'kept' : 'lost'),
    why: bi('Объект хранится в v1, а поля host в схеме v1 нет. Его отсекли ещё при записи, и при обратном чтении в v1alpha1 взять его неоткуда. Так ведёт себя kube-apiserver 1.37 на CRD без вебхука.', 'The object is stored in v1, and the v1 schema has no host field. It was pruned on the write, and reading back in v1alpha1 has nowhere to get it from. That is what kube-apiserver 1.37 does for a CRD without a webhook.'),
  }],
  cards: {
    client: { title: bi('Старый клиент', 'Old client'), what: bi('Программа или манифест, написанные под прошлую версию вида. Они продолжают работать, пока версия обслуживается (served: true).', 'A program or manifest written for an earlier version of the kind. They keep working while the version is served (served: true).'), who: bi('Вы или чужой скрипт.', 'You or someone’s script.'), see: 'kubectl apply -f old.yaml' },
    server: { title: 'kube-apiserver', what: bi('Принимает объект в любой обслуживаемой версии, а записывает только в версии хранения. Без вебхука он лишь меняет apiVersion и отсекает поля, которых нет в схеме.', 'Accepts an object in any served version but writes only in the storage version. Without a webhook it just changes apiVersion and prunes the fields missing from the schema.'), who: bi('Сервер расширений внутри kube-apiserver.', 'The extensions server inside kube-apiserver.'), see: 'kubectl get crd websites.web.example.com -o jsonpath={.spec.conversion}' },
    hook: { title: bi('Вебхук преобразования', 'Conversion webhook'), what: bi('Программа автора оператора, которая получает ConversionReview со списком объектов и возвращает их в нужной версии. Она знает, что host и domain одно и то же.', 'The operator author’s program that receives a ConversionReview with a list of objects and returns them in the requested version. It knows that host and domain are the same thing.'), who: bi('Его пишет автор оператора, а адрес сервиса записан в поле spec.conversion.webhook CRD.', 'The operator’s author; its address is in the CRD’s spec.conversion.webhook.'), see: 'kubectl -n web-system get svc website-conversion' },
    etcd: { title: 'etcd', what: bi('Хранит объект в одной версии, той, что была версией хранения в момент записи. Старые объекты остаются в старой версии, пока их не перезапишут.', 'Holds the object in one version, the one that was the storage version at the moment of the write. Old objects stay in the old version until they are rewritten.'), who: bi('kube-apiserver пишет, etcd хранит.', 'kube-apiserver writes, etcd keeps.'), see: 'kubectl get crd websites.web.example.com -o jsonpath={.status.storedVersions}' },
    reader: { title: bi('Новый клиент', 'New client'), what: bi('Программа, которая уже знает новую версию. Какую версию прочитать, она выбирает в адресе запроса.', 'A program that already knows the new version. It chooses the version to read in the request path.'), who: bi('Вы или оператор.', 'You or the operator.'), see: 'kubectl get websites.v1.web.example.com old -o yaml' },
    lost: { title: bi('Отсечённые поля', 'Pruned fields'), what: bi('Поля, которых нет в схеме версии. Сервер выбрасывает их и ничего об этом не сообщает. Команда kubectl apply без флага --validate=false в таком случае ответила бы ошибкой unknown field.', 'Fields that are not in the version’s schema. The server drops them silently; kubectl apply without --validate=false would give you an unknown field error.'), who: bi('kube-apiserver.', 'kube-apiserver.'), see: 'kubectl apply -f old.yaml --validate=false' },
  },
  size: (n) => (n ? { w: 380, h: 560 } : { w: 820, h: 400 }),
  run: (p, b) => run(p, b),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const P = POS(n);
    const box = (id: string, at: Pt, title: string, sub: string, cls: string, w = 150) => el(id, versionsScene, '', rect(at[0] - w / 2, at[1] - 28, w, 56, cls),
      text(at[0], at[1] - 4, title, 'dx-big', 0, 'middle'), text(at[0], at[1] + 14, sub, 'dx-small dx-muted', 0, 'middle'));
    g.append(line(P.client, P.server, 'wire-thin'), line(P.server, P.etcd, 'wire-thin'), line(P.server, P.reader, 'wire-thin'));
    if (st.webhook) g.append(line(P.server, P.hook, st.hook === 'down' ? 'wire-err' : 'wire-dash'));
    g.append(box('client', P.client, t(bi('Старый клиент', 'Old client')), `apiVersion: ${v.p.writeAs}`, 'box', n ? 150 : 170));
    g.append(box('server', P.server, 'kube-apiserver', `storage: ${v.p.storage}`, 'box-kernel'));
    g.append(box('reader', P.reader, t(bi('Новый клиент', 'New client')), `apiVersion: ${v.p.writeAs === 'v1' ? 'v1alpha1' : 'v1'}`, 'box', 150));
    if (st.webhook) g.append(box('hook', P.hook, t(bi('Вебхук', 'Webhook')), 'ConversionReview', st.hook === 'down' ? 'box-err' : st.hook === 'busy' ? 'box-ok' : 'box-proc', 160));
    const e = el('etcd', versionsScene, '', rect(P.etcd[0] - 90, P.etcd[1] - 28, 180, st.stored ? 100 : 56, 'box'), text(P.etcd[0], P.etcd[1] - 8, 'etcd', 'dx-big', 0, 'middle'));
    if (st.stored) {
      e.append(text(P.etcd[0] - 80, P.etcd[1] + 12, `apiVersion: ${st.stored.ver}`, 'dx-mono dx-small'));
      show(st.stored.fields).forEach((l, i) => e.append(text(P.etcd[0] - 80, P.etcd[1] + 26 + i * 13, l, 'dx-mono dx-small')));
    }
    g.append(e);
    if (st.form) {
      const to: Pt = st.at === 'client' ? [P.client[0], P.client[1] + (n ? 75 : 85)] : st.at === 'server' ? [P.server[0] + (n ? 0 : 0), P.server[1] + (n ? 80 : -95)] : [P.reader[0], P.reader[1] + (n ? 85 : 85)];
      const from: Pt | undefined = st.at === 'server' ? [P.client[0], P.client[1] + 85] : st.at === 'reader' ? P.etcd : undefined;
      g.append(mover(from, to, v, envelope([`apiVersion: ${st.form.ver}`, ...show(st.form.fields)], '', 170)));
    }
    if (st.lost.length) {
      const at: Pt = st.at === 'reader' ? [P.reader[0], P.reader[1] + (n ? 150 : 150)] : [P.server[0], n ? P.server[1] + 150 : P.server[1] - 30 + 100];
      g.append(el('lost', versionsScene, 'dx-pop', rect(at[0] - 85, at[1] - 13, 170, 26, 'box-err', 4), text(at[0], at[1] + 5, `${t(bi('отсечено', 'pruned'))}: ${st.lost.join(', ')}`, 'dx-small dx-errt', 0, 'middle')));
    }
  },
  delta(_a, next, c) {
    if (c.kind !== 'param') return null;
    const last = next[next.length - 1].state;
    const kept = !!last.form && ('domain' in last.form.fields || 'host' in last.form.fields);
    return kept ? bi('Теперь домен сайта доходит до нового клиента.', 'Now the site’s domain reaches the new client.') : bi('Теперь домен сайта теряется по дороге.', 'Now the site’s domain is lost on the way.');
  },
};
