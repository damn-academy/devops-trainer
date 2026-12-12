// The headline A/B desk (news.abtest): the learner writes two headlines for
// one story, and the audience model of audience.ts shows how a thousand
// people in a feed react to each of them.

import { bi } from '../../core/i18n';
import { h } from '../../core/dom';
import type { Mounted, WidgetCtx, WidgetReg } from '../../core/types';
import { news1Data } from '../../newsroom/news1-data';
import { audience, SEEN, type AudienceResult } from './audience';
import { button, frame, language, load, save } from './drill-widgets';
import { prose } from './world';
import { tx } from './strings';
import { D } from './drill-strings';

export const A = {
  title: bi('Два заголовка к одной новости', 'Two headlines for one story'),
  task: bi(
    'Редакции часто показывают читателям два заголовка к одной новости и смотрят, какой из них привлечёт больше читателей. Напишите два разных заголовка к новости ниже, например точный и заманивающий, и сравните, как на них отзовётся тысяча человек, которые видят заголовок в ленте.',
    'Newsrooms often show readers two headlines for the same story and watch which works better. Write two different headlines for the story below, for example an accurate one and a teasing one, and compare how a thousand people who see the headline in a feed respond to each.',
  ),
  a: bi('Заголовок А', 'Headline A'),
  b: bi('Заголовок Б', 'Headline B'),
  compare: bi('Показать читателям', 'Show them to readers'),
  needTwo: bi('Напишите два разных заголовка.', 'Write two different headlines.'),
  opened: bi('Открыли новость', 'Opened the story'),
  informed: bi('Узнали главное', 'Learned the main point'),
  misled: bi('Запомнили неправду из заголовка', 'Took away a false claim from the headline'),
  cheated: bi('Открыли и почувствовали себя обманутыми', 'Opened it and felt cheated'),
  trust: bi('Доверие к изданию', 'Trust in the site'),
  of: bi('из', 'of'),
  model: bi(
    'Модель условная: она показывает, в какую сторону действует каждый приём, а не настоящие доли. Из тысячи человек примерно 300 новость касается напрямую, 600 листают ленту, редко что-то открывают и половина из них не дочитывает даже заголовок, а 100 читают внимательно и не любят приманок. Заголовок, который сообщает главное, многие не открывают, но новость узнают из него самого. Заголовок-приманка и заголовок-вопрос собирают больше щелчков у тех, кто листает, но читатель, который открыл новость ради обещанного, разочаровывается, и издание теряет доверие. Оценка в заголовке («обирают», «позор») отталкивает внимательных читателей и всех, кто с ней не согласен, даже если главное в заголовке есть.',
    'The model is stylised: it shows which way each technique pushes, not real rates. Of a thousand people, about 300 are directly affected by the news, 600 scroll the feed, rarely open anything and half of them do not even finish the headline, and 100 read carefully and dislike bait. Many people do not click on a headline that states the main point, but they learn the news from the headline itself. Bait and questions win more clicks from people who scroll, but a reader who opened the story for what was promised is let down, and the site loses trust. A verdict in the headline (“fleece”, “disgrace”) puts off careful readers and everyone who disagrees, even when the main point is there.',
  ),
  whyJudged: bi('В заголовке оценка вместо факта («{w}»): внимательные читатели и те, кто с ней не согласен, перестают доверять изданию.', 'The headline passes a verdict instead of stating a fact (“{w}”): careful readers and everyone who disagrees stop trusting the site.'),
  lessTrust: bi('Больше доверия сохранил заголовок', 'More trust was kept by headline'),
  lessMisled: bi('Меньше людей запомнили неправду благодаря заголовку', 'Fewer people took away a false claim with headline'),
  chars: bi('знаков', 'characters'),
  whyClear: bi('Заголовок сообщает главное, поэтому новость узнают и те, кто не стал её открывать.', 'The headline states the main point, so even people who do not open the story learn the news.'),
  whyVague: bi('В заголовке нет главного, поэтому те, кто не открыл новость, так ничего и не узнали.', 'The headline lacks the main point, so people who do not open the story learn nothing.'),
  whyBait: bi('Приманка или вопрос заманивают тех, кто листает ленту, но больше половины тех, кто открыл новость, не находят обещанного.', 'Bait or a question lures people who scroll, but more than half of those who open the story do not find what was promised.'),
  whyWrong: bi('В заголовке есть неправда, и каждый, кто прочитал заголовок, но не открыл новость, запомнил её как факт.', 'The headline contains a false claim, and everyone who reads the headline without opening the story remembers it as fact.'),
  verdict: bi('Что показал опыт', 'What the test showed'),
  moreClicks: bi('Больше щелчков собрал заголовок', 'More clicks went to headline'),
  moreInformed: bi('Больше людей узнали новость благодаря заголовку', 'More people learned the news thanks to headline'),
  same: bi('Оба заголовка сработали одинаково.', 'Both headlines performed equally.'),
  lesson: bi(
    'Редакция выбирает заголовок не только по щелчкам: щелчок, за которым следует разочарование, обходится изданию потерей доверия, а доверие возвращается медленно.',
    'A newsroom does not choose a headline by clicks alone: a click followed by disappointment costs trust, and trust comes back slowly.',
  ),
};

function column(label: string, headline: string, r: AudienceResult): HTMLElement {
  const bar = (n: number, cls: string) => h('div.ab-bar', {}, h('div', { class: `ab-fill ${cls}`, style: `width: ${Math.round((n / SEEN) * 100)}%` }));
  const row = (title: string, n: number, cls: string) => h('div.ab-row', {}, h('div.small', {}, `${title}: ${n} ${tx(A.of)} ${SEEN}`), bar(n, cls));
  const why = [
    r.check.wrong.length ? tx(A.whyWrong) : null,
    r.check.bait.length || r.check.question ? tx(A.whyBait) : null,
    r.clear ? tx(A.whyClear) : r.check.wrong.length ? null : tx(A.whyVague),
    r.judged ? tx(A.whyJudged).replace('{w}', r.judged) : null,
  ].filter((x): x is string => !!x).map((b) => h('li.small', {}, b));
  return h('div.ab-col', {},
    h('h4', {}, label), h('p', {}, h('strong', {}, prose(headline))),
    row(tx(A.opened), r.opened, 'ab-open'),
    row(tx(A.informed), r.informed, 'ab-inf'),
    r.misled ? row(tx(A.misled), r.misled, 'ab-bad') : null,
    r.cheated ? row(tx(A.cheated), r.cheated, 'ab-bad') : null,
    h('div.small', {}, `${tx(A.trust)}: ${r.trust > 0 ? '+' : ''}${r.trust}`),
    h('ul', {}, ...why));
}

const CSS = `.ab-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr));gap:1rem}.ab-bar{background:var(--border,#ddd);border-radius:4px;height:.6rem;margin:.15rem 0 .5rem}.ab-fill{height:100%;border-radius:4px}.ab-open{background:#6b8fd6}.ab-inf{background:#3a9a5b}.ab-bad{background:#c8553d}`;

export function mountAbTest(el: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const { root, done } = frame(el);
  root.append(h('style', {}, CSS));
  const { HEADLINES } = news1Data(language());
  // The fare story: its main point is a number, so the headlines differ visibly.
  const item = HEADLINES.find((x) => x.id === 'hl.fare') ?? HEADLINES[0];
  const saved = load<{ a: string; b: string }>(`ab.${item.id}`) ?? { a: '', b: '' };
  const counters: Record<'a' | 'b', HTMLElement> = { a: h('span.small'), b: h('span.small') };
  const count = (key: 'a' | 'b') => { counters[key].textContent = `${[...saved[key]].length} ${tx(A.chars)}`; };
  const input = (label: string, key: 'a' | 'b') => {
    // A two-line field, so a long headline stays visible on a phone.
    const i = h('textarea', { rows: '2', 'aria-label': label }) as HTMLTextAreaElement;
    i.value = saved[key];
    i.oninput = () => { saved[key] = i.value.replace(/\n/g, ' '); save(`ab.${item.id}`, saved); count(key); };
    count(key);
    return i;
  };
  const ia = input(tx(A.a), 'a');
  const ib = input(tx(A.b), 'b');
  const result = h('div', { role: 'status' });
  let completed = false;
  root.append(
    h('h3', {}, tx(A.title)),
    h('p', {}, tx(A.task)),
    h('blockquote.dr-material', {}, h('p', {}, prose(item.story))),
    h('label', {}, tx(A.a), ia, counters.a),
    h('label', {}, tx(A.b), ib, counters.b),
    button(tx(A.compare), () => {
      const a = ia.value.trim();
      const b = ib.value.trim();
      if (!a || !b || a === b) {
        result.replaceChildren(h('p.nr-msg', {}, tx(A.needTwo)));
        return;
      }
      const ra = audience(item, a);
      const rb = audience(item, b);
      const which = (x: number, y: number) => (x === y ? null : x > y ? 'А' : 'Б');
      const letter = (s: string | null) => (s && language() === 'en' ? (s === 'А' ? 'A' : 'B') : s);
      const clicks = letter(which(ra.opened, rb.opened));
      const informed = letter(which(ra.informed, rb.informed));
      const trust = letter(which(ra.trust, rb.trust));
      const misled = letter(which(rb.misled, ra.misled));
      const said = [
        clicks ? `${tx(A.moreClicks)} ${clicks}.` : '',
        informed ? `${tx(A.moreInformed)} ${informed}.` : '',
        trust ? `${tx(A.lessTrust)} ${trust}.` : '',
        misled ? `${tx(A.lessMisled)} ${misled}.` : '',
      ].filter(Boolean);
      result.replaceChildren(
        h('div.ab-cols', {}, column(tx(A.a), a, ra), column(tx(A.b), b, rb)),
        h('h4', {}, tx(A.verdict)),
        h('p', {}, [...(said.length ? said : [tx(A.same)]), tx(A.lesson)].join(' ')),
        h('details', {}, h('summary', {}, tx(D.howModel)), h('p.small', {}, tx(A.model))),
      );
      if (!completed) { completed = true; ctx.complete(); }
    }),
    result,
  );
  return { dispose: done };
}

export const audienceWidgets: WidgetReg[] = [{ id: 'news.abtest', mount: mountAbTest }];
