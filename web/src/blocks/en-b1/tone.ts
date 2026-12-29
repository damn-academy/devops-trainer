// en-b1.x.tone — "How it lands", a living model of discussion language. A
// reply in a discussion carries two things at once: what you mean (you agree,
// you partly agree, you disagree) and how the other person hears it (polite,
// friendly, rude, unclear). The model shows both, in three parts:
//   the scale: a reply to Tom's opinion flies to its place on a line from
//     "completely agree" to "disagree", and the box of the listener says how
//     Tom hears it;
//   softening: a blunt "No, that's too late" gets one tool per step (a soft
//     opener, I don't think, might and a bit, a suggestion as a question), and
//     two gauges show that the point stays while the way it lands improves;
//   turns: at a meeting table a speaking token passes from one person to
//     another when you interrupt politely, keep your turn, bring someone in or
//     sum up.
// "Break it" plays the common slip of each part: be + agree or a blunt "You
// are not right" on the scale, so many softeners that the point is lost, and
// barging in at the table.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import { wrapText } from '../../engine/scene/library';
import '../deep/explainers/explainers.css';

export type ToneSet = 'scale' | 'soften' | 'turns';

// ── The scale: how far a reply agrees ─────────────────────────────────────────

/** Five places on the scale, from complete agreement to disagreement. */
export const ZONES: { id: string; label: Bi }[] = [
  { id: 'full', label: bi('полностью согласен', 'completely agree') },
  { id: 'agree', label: bi('согласен', 'agree') },
  { id: 'partly', label: bi('отчасти согласен', 'partly agree') },
  { id: 'doubt', label: bi('сомневаюсь', 'not sure') },
  { id: 'disagree', label: bi('не согласен', 'disagree') },
];

export interface ScaleReply {
  id: string;
  text: string;
  zone: string;
  /** Why the reply lands where it lands. */
  place: Bi;
  /** How Tom hears it. */
  hears: Bi;
  /** The slip or the blunt version of the same reply, and why it goes wrong. */
  wrong: string;
  wrongHears: Bi;
  wrongWhy: Bi;
}

const R = (x: ScaleReply) => x;
export const STATEMENT = 'Working from home on Fridays is a great idea.';

export const SCALE: ScaleReply[] = [
  R({ id: 'couldnt', text: 'I couldn’t agree more.', zone: 'full',
    place: bi('I couldn’t agree more дословно значит «больше согласиться я не мог бы», то есть вы согласны полностью. Поэтому ответ встаёт на самый левый край шкалы.', 'I couldn’t agree more means that you could not agree any more than you do: you agree completely. So the reply lands at the far left of the scale.'),
    hears: bi('Том слышит, что вы целиком на его стороне, и ему приятно.', 'Tom hears that you are completely on his side, and he is pleased.'),
    wrong: 'I am absolutely agree.', wrongHears: bi('Том понимает смысл, но спотыкается на am: так по-английски не говорят.', 'Tom understands, but he trips over am: English does not say it this way.'),
    wrongWhy: bi('В I am absolutely agree перед agree стоит am, как в русском «я абсолютно согласен». По-английски agree — глагол, и be перед ним не ставят: I absolutely agree или I couldn’t agree more.', 'I am absolutely agree puts am before agree. Agree is a verb, so it takes no am: I absolutely agree, or I couldn’t agree more.') }),
  R({ id: 'agree', text: 'I agree with you. It saves a lot of time.', zone: 'agree',
    place: bi('I agree with you говорит о согласии, а вторая фраза добавляет причину. Оговорок в ответе нет, но и усиления тоже нет, поэтому он встаёт на второе место слева.', 'I agree with you says that you agree, and the second sentence adds a reason. There is no “but” in it and no extra strength, so the reply lands in the second place from the left.'),
    hears: bi('Том слышит согласие и довод, который его поддерживает.', 'Tom hears agreement and a reason that supports him.'),
    wrong: 'I am agree with you. It saves a lot of time.', wrongHears: bi('Том понимает смысл, но am перед agree звучит для него как ошибка.', 'Tom understands, but am before agree sounds like a mistake to him.'),
    wrongWhy: bi('I am agree — самая частая ошибка русскоязычных учеников в споре: в русском «я согласен» есть прилагательное, а в английском agree — глагол. Нужно I agree with you.', 'I am agree is a very common slip: agree is a verb, not an adjective, so it takes no am. Say I agree with you.') }),
  R({ id: 'partly', text: 'I agree up to a point, but not for everyone.', zone: 'partly',
    place: bi('Up to a point значит «до известной степени»: вы соглашаетесь с частью мысли, а после but называете часть, с которой не согласны. Поэтому ответ встаёт посередине шкалы.', 'Up to a point means “partly”: you accept part of the idea, and after but you name the part you do not accept. So the reply lands in the middle of the scale.'),
    hears: bi('Том слышит, что вы согласны с ним наполовину, и готов слушать вашу оговорку.', 'Tom hears that you half agree, and he is ready to hear your “but”.'),
    wrong: 'I agree to you, but not for everyone.', wrongHears: bi('Том понимает смысл, но agree to you звучит для него странно.', 'Tom understands, but agree to you sounds strange to him.'),
    wrongWhy: bi('С человеком говорят agree with: I agree with you. Agree to значит «согласиться на» и стоит перед планом или просьбой: The owners agreed to the trial.', 'With a person, say agree with: I agree with you. Agree to means saying yes to a plan or a request: The owners agreed to the trial.') }),
  R({ id: 'soft', text: 'I see what you mean, but I’m not sure it will work.', zone: 'doubt',
    place: bi('I see what you mean показывает, что вы поняли Тома, а после but вы говорите, что сомневаетесь. Это несогласие, но мягкое, поэтому ответ встаёт на второе место справа.', 'I see what you mean shows that you have understood Tom, and after but you say that you have doubts. This is disagreement, but soft, so the reply lands in the second place from the right.'),
    hears: bi('Том слышит, что вы с ним не согласны, но уважаете его мнение, и спокойно спрашивает почему.', 'Tom hears that you disagree but respect his view, and he calmly asks why.'),
    wrong: 'You are not right. It will not work.', wrongHears: bi('Том слышит упрёк: ему кажется, что вы сердитесь, и он начинает защищаться.', 'Tom hears it as an attack: he thinks you are angry, and he starts to defend himself.'),
    wrongWhy: bi('You are not right грамматически верно, но по-английски в споре так говорят редко: прямое «вы неправы» звучит резко и обидно. Начните с того, что поняли собеседника, и смягчите несогласие: I see what you mean, but I’m not sure it will work.', 'You are not right is correct grammar, but it sounds harsh in a discussion: telling someone directly that they are wrong feels like an attack. Start by showing that you understand, then soften the disagreement: I see what you mean, but I’m not sure it will work.') }),
  R({ id: 'afraid', text: 'I’m afraid I don’t agree. My flat is too small.', zone: 'disagree',
    place: bi('I’m afraid I don’t agree прямо говорит о несогласии, а I’m afraid («боюсь, что») делает его вежливым. Поэтому ответ встаёт на правый край шкалы.', 'I’m afraid I don’t agree says plainly that you disagree, and I’m afraid makes it polite. So the reply lands at the right end of the scale.'),
    hears: bi('Том слышит твёрдое, но вежливое несогласие и причину, с которой можно спорить.', 'Tom hears a firm but polite no, with a reason he can argue with.'),
    wrong: 'No. It’s a stupid idea.', wrongHears: bi('Том обижается: вы назвали его идею глупой, и спор превращается в ссору.', 'Tom is hurt: you have called his idea stupid, and the discussion turns into a quarrel.'),
    wrongWhy: bi('No и stupid idea выражают то же несогласие, но не спорят с доводом, а высмеивают идею Тома. В рабочем споре несогласие выражают вежливо и с причиной: I’m afraid I don’t agree. My flat is too small.', 'No and stupid idea express the same disagreement, but they mock Tom’s idea instead of answering his argument. In a discussion at work, disagree politely and give a reason: I’m afraid I don’t agree. My flat is too small.') }),
];

// ── Softening: the point stays, the way it lands changes ───────────────────────

export interface SoftStep {
  /** The tool this step adds, named for the learner. */
  tool: Bi;
  /** The reply after the step. */
  text: string;
  /** How warmly it lands, 0…1, after the step. */
  lands: number;
  caption: Bi;
}

export interface SoftSituation {
  id: string;
  who: string;
  /** What the other person says. */
  said: string;
  blunt: string;
  steps: SoftStep[];
  /** Too many softeners: the point is lost. */
  overdone: string;
  /** The prediction before the second step: the three versions to choose from. */
  ask: { right: string; blunt: string; vague: string };
}

const S = (x: SoftSituation) => x;
export const SOFTEN: SoftSituation[] = [
  S({ id: 'report', who: 'Tom', said: 'Let’s send the report to the client on Friday.', blunt: 'No. Friday is too late.',
    steps: [
      { tool: bi('мягкое начало', 'a soft opener'), text: 'I see what you mean, but Friday is too late.', lands: 0.4,
        caption: bi('Сначала вы показываете, что поняли Тома: I see what you mean, but… Смысл не изменился, вы по-прежнему против пятницы, но Том уже слышит, что его выслушали.', 'First you show that you have understood Tom: I see what you mean, but… The point has not changed, you are still against Friday, but Tom now hears that you have listened.') },
      { tool: bi('I don’t think', 'I don’t think'), text: 'I see what you mean, but I don’t think Friday is a good idea.', lands: 0.6,
        caption: bi('Вместо прямой оценки too late вы говорите о своём мнении: I don’t think Friday is a good idea. По-английски not обычно ставят при think, а не при второй части: так несогласие звучит как мнение, а не как приговор.', 'Instead of the flat judgement too late, you give your opinion: I don’t think Friday is a good idea. In English not usually goes with think, not with the second part, so the disagreement sounds like an opinion, not a verdict.') },
      { tool: bi('might и a bit', 'might and a bit'), text: 'I see what you mean, but I don’t think Friday is a good idea. It might be a bit late for the client.', lands: 0.75,
        caption: bi('Причину вы называете с might и a bit: It might be a bit late for the client. Might показывает, что это ваша оценка, а не бесспорный факт, а a bit уменьшает проблему, но не убирает её.', 'You give the reason with might and a bit: It might be a bit late for the client. Might shows that this is your judgement, not a fact, and a bit makes the problem smaller without hiding it.') },
      { tool: bi('предложение вопросом', 'a suggestion as a question'), text: 'I see what you mean, but I don’t think Friday is a good idea. It might be a bit late for the client. Wouldn’t it be better to send it on Wednesday?', lands: 0.9,
        caption: bi('В конце вы предлагаете другой день вопросом: Wouldn’t it be better to send it on Wednesday? Вопрос оставляет решение Тому, и спор превращается в обсуждение.', 'Finally you suggest another day as a question: Wouldn’t it be better to send it on Wednesday? A question leaves the decision to Tom, so the argument becomes a discussion.') },
    ],
    overdone: 'Well, I mean, maybe Friday is perhaps possibly a little bit late, or maybe not, I don’t know, it’s fine really.',
    ask: { right: 'I don’t think Friday is a good idea.', blunt: 'Friday is a terrible idea.', vague: 'Maybe Friday is perhaps not so bad, I don’t know.' } }),
  S({ id: 'dinner', who: 'Sam', said: 'Let’s have dinner at the new burger place tonight.', blunt: 'No. Burgers are boring.',
    steps: [
      { tool: bi('мягкое начало', 'a soft opener'), text: 'That sounds fun, but burgers are boring.', lands: 0.4,
        caption: bi('Сначала вы отвечаете на саму идею: That sounds fun, but… Вы по-прежнему не хотите бургеров, но Сэм слышит, что вы рады провести вечер вместе.', 'First you respond to the idea itself: That sounds fun, but… You still do not want burgers, but Sam hears that you are glad to spend the evening together.') },
      { tool: bi('I’m not sure', 'I’m not sure'), text: 'That sounds fun, but I’m not sure about burgers tonight.', lands: 0.6,
        caption: bi('Вместо оценки boring вы говорите о своём сомнении: I’m not sure about burgers tonight. Это то же «нет», но о вас, а не о вкусе Сэма.', 'Instead of the judgement boring, you speak about your doubt: I’m not sure about burgers tonight. It is the same no, but about you, not about Sam’s taste.') },
      { tool: bi('might и a bit', 'might and a bit'), text: 'That sounds fun, but I’m not sure about burgers tonight. They might be a bit heavy before bed.', lands: 0.75,
        caption: bi('Причину вы смягчаете словами might и a bit: They might be a bit heavy before bed. Это ваша оценка, а не приговор вкусу Сэма, и с ней легко согласиться.', 'You soften the reason with might and a bit: They might be a bit heavy before bed. It is your own judgement, not a verdict on Sam’s taste, and it is easy to accept.') },
      { tool: bi('предложение вопросом', 'a suggestion as a question'), text: 'That sounds fun, but I’m not sure about burgers tonight. They might be a bit heavy before bed. Couldn’t we try the Thai place instead?', lands: 0.9,
        caption: bi('В конце вы предлагаете другое место вопросом: Couldn’t we try the Thai place instead? Сэм может согласиться или предложить своё, и вечер не испорчен.', 'Finally you suggest another place as a question: Couldn’t we try the Thai place instead? Sam can agree or suggest something else, and the evening is not spoilt.') },
    ],
    overdone: 'Well, burgers are fine, I suppose, maybe, unless you think, I don’t know, whatever you like really.',
    ask: { right: 'I’m not sure about burgers tonight.', blunt: 'Burgers are boring and unhealthy.', vague: 'Burgers are maybe fine or maybe not, whatever.' } }),
  S({ id: 'deadline', who: 'Marta', said: 'Can you finish the whole catalogue by Monday?', blunt: 'No, that’s impossible.',
    steps: [
      { tool: bi('мягкое начало', 'a soft opener'), text: 'I’d really like to help, but that’s impossible.', lands: 0.4,
        caption: bi('Сначала вы показываете, что готовы помочь: I’d really like to help, but… Ответ всё ещё «нет», но Марта слышит, что вы на её стороне.', 'First you show that you want to help: I’d really like to help, but… The answer is still no, but Marta hears that you are on her side.') },
      { tool: bi('I don’t think', 'I don’t think'), text: 'I’d really like to help, but I don’t think I can finish all of it by Monday.', lands: 0.6,
        caption: bi('Вместо impossible вы говорите о своём мнении и о своих силах: I don’t think I can finish all of it by Monday. Not снова стоит при think, и отказ звучит как ваше мнение.', 'Instead of impossible, you speak about your opinion and what you can do: I don’t think I can finish all of it by Monday. Not goes with think again, so the refusal sounds like your opinion.') },
      { tool: bi('might и a bit', 'might and a bit'), text: 'I’d really like to help, but I don’t think I can finish all of it by Monday. It might take a bit longer, until Wednesday.', lands: 0.75,
        caption: bi('Срок вы называете с might и a bit: It might take a bit longer. Марта получает реальный срок, а не отказ.', 'You give the new deadline with might and a bit: It might take a bit longer. Marta gets a realistic deadline, not a refusal.') },
      { tool: bi('предложение вопросом', 'a suggestion as a question'), text: 'I’d really like to help, but I don’t think I can finish all of it by Monday. It might take a bit longer, until Wednesday. Could I send you the first part on Monday?', lands: 0.9,
        caption: bi('В конце вы предлагаете выход вопросом: Could I send you the first part on Monday? Марта получает часть работы вовремя, а вы — время на остальное.', 'Finally you offer a way out as a question: Could I send you the first part on Monday? Marta gets part of the work on time, and you get time for the rest.') },
    ],
    overdone: 'Well, I mean, I could maybe try, perhaps, it might possibly be a bit difficult, but it’s probably fine, sort of.',
    ask: { right: 'I don’t think I can finish all of it by Monday.', blunt: 'That is impossible, and you know it.', vague: 'I could maybe perhaps try, it’s probably fine, sort of.' } }),
];

// ── Turns: who has the floor ─────────────────────────────────────────────────

export interface TurnMoment {
  id: string;
  /** Who speaks first, who gets the turn in the end. */
  from: string;
  to: string;
  /** What is happening at the table, in the interface language. */
  ctx: Bi;
  /** The line you say, and two wrong ones for the prediction. */
  say: string;
  rude: string;
  calque: string;
  /** The place of the right option in the prediction (0, 1, 2), so it is not always first. */
  at: number;
  why: Bi;
  after: Bi;
  rudeWhy: Bi;
}

export const PEOPLE = ['Mrs Okafor', 'Tom', 'Priya', 'Omar', 'You'] as const;
const M = (x: TurnMoment) => x;
export const TURNS: TurnMoment[] = [
  M({ id: 'add', from: 'Tom', to: 'You', ctx: bi('Том рассказывает о своём плане на пятницы, а вам нужно добавить что-то важное.', 'Tom is explaining his plan for Fridays, and you have something important to add.'), say: 'Sorry to interrupt, but could I just add something?', rude: 'Stop, I want to say something.', calque: 'Wait, listen to me now.', at: 1,
    why: bi('Словами Sorry to interrupt, but… вы извиняетесь за то, что вмешиваетесь, а could I just add something? спрашивает разрешения. Том может закончить фразу и уступить вам слово. Stop… и Wait, listen to me звучат как приказ и обрывают его.', 'Sorry to interrupt, but… apologises for coming in, and could I just add something? asks for permission. Tom can finish his sentence and give you the floor. Stop… and Wait, listen to me sound like orders and cut him off.'),
    after: bi('Том кивает и говорит Sure, go ahead. Слово переходит к вам, и никто не обижен.', 'Tom nods and says Sure, go ahead. The floor passes to you, and nobody is hurt.'),
    rudeWhy: bi('Stop, I want to say something обрывает Тома на полуслове. Слово у вас, но Том обижен, и остальные слушают уже не довод, а ссору.', 'Stop, I want to say something cuts Tom off in the middle of a sentence. You have the floor, but Tom is hurt, and the others now listen to a quarrel, not to your point.') }),
  M({ id: 'finish', from: 'You', to: 'Priya', ctx: bi('Вы объясняете свою идею, а Прия начинает говорить, не дождавшись, пока вы закончите.', 'You are explaining your idea, and Priya starts talking before you have finished.'), say: 'Sorry, could I just finish?', rude: 'Don’t interrupt me!', calque: 'Be quiet, I am speaking.', at: 2,
    why: bi('Sorry, could I just finish? вежливо просит дать вам договорить. Прия ждёт, а когда вы закончите, вы сами отдадите ей слово: Go ahead, Priya. Don’t interrupt me! и Be quiet звучат как выговор.', 'Sorry, could I just finish? politely asks to be allowed to finish. Priya waits, and when you have finished you give her the floor yourself: Go ahead, Priya. Don’t interrupt me! and Be quiet sound like a telling-off.'),
    after: bi('Вы договариваете мысль и говорите Go ahead, Priya. Слово переходит к Прии, и она не чувствует, что её оборвали.', 'You finish your point and say Go ahead, Priya. The floor passes to Priya, and she does not feel cut off.'),
    rudeWhy: bi('Don’t interrupt me! звучит как выговор. Прия замолкает, но обижается, и её довод, возможно важный, так и не прозвучит.', 'Don’t interrupt me! sounds like a telling-off. Priya stops, but she is hurt, and her point, which might be important, is never heard.') }),
  M({ id: 'invite', from: 'You', to: 'Omar', ctx: bi('Омар пока ничего не сказал, а вам хочется услышать его мнение.', 'Omar has not said anything yet, and you would like to hear his opinion.'), say: 'What do you think, Omar?', rude: 'Omar, say your opinion.', calque: 'How do you think, Omar?', at: 0,
    why: bi('What do you think, Omar? приглашает Омара в разговор. О мнении по-английски спрашивают what, а не how, как в русском «как ты думаешь?».', 'What do you think, Omar? invites Omar into the discussion. English asks for an opinion with what, not how.'),
    after: bi('Омар получает слово и рассказывает о новых сотрудниках: без вашего вопроса этот довод никто бы не услышал.', 'Omar gets the floor and talks about new staff: without your question nobody would have heard that point.'),
    rudeWhy: bi('Omar, say your opinion звучит как приказ, и Омар отвечает односложно, чтобы от него отстали.', 'Omar, say your opinion sounds like an order, and Omar answers in one word so that you leave him alone.') }),
  M({ id: 'sumup', from: 'Mrs Okafor', to: 'You', ctx: bi('Все высказались, и госпожа Окафор просит вас подвести итог, чтобы закрыть совещание решением.', 'Everyone has spoken, and Mrs Okafor asks you to sum up so that the meeting ends with a decision.'), say: 'So, to sum up: we’ll try it from March to May.', rude: 'OK, whatever, we do it.', calque: 'So, for summary, we try it.', at: 1,
    why: bi('So, to sum up: … коротко повторяет решение, чтобы все ушли с одинаковым пониманием. После итога спорить уже не о чем: доводы собраны в одно решение. For summary по-английски не говорят, а о плане на будущее обычно говорят с will: we’ll try it. OK, whatever закрывает разговор без решения.', 'So, to sum up: … repeats the decision briefly, so that everyone leaves with the same understanding. After the summary there is nothing left to argue about: the points have become one decision. English does not say for summary, and a plan for the future usually takes will: we’ll try it. OK, whatever closes the meeting without a decision.'),
    after: bi('Вы коротко повторяете решение, и доводы всех участников сходятся к нему в середине стола: пробный период с марта по май.', 'You repeat the decision briefly, and everyone’s points come together into it in the middle of the table: a trial from March to May.'),
    rudeWhy: bi('OK, whatever, we do it закрывает разговор без решения: госпожа Окафор недовольна, а каждый уходит со своим пониманием того, о чём договорились.', 'OK, whatever, we do it closes the meeting without a decision: Mrs Okafor is annoyed, and everyone leaves with their own idea of what was agreed.') }),
];

// ── The run ───────────────────────────────────────────────────────────────────

export interface TState {
  set: ToneSet;
  id: string;
  stage: 'setup' | 'place' | 'lands' | 'done';
  text: string;
  /** For softening: how many tools are on, and how the reply lands (0…1) and how clear its point is (0…1). */
  step?: number;
  lands?: number;
  point?: number;
  broken?: boolean;
}

/** A quote inside a Russian sentence: the final full stop goes, as Russian punctuation wants (? and ! stay). */
const q = (s: string) => `«${s.replace(/\.$/, '')}»`;
/** The Russian names of the people in the captions. */
const NAME_RU: Record<string, string> = { Tom: 'Том', Sam: 'Сэм', Marta: 'Марта', Priya: 'Прия', Omar: 'Омар', 'Mrs Okafor': 'Госпожа Окафор' };
const ru = (who: string) => NAME_RU[who] ?? who;
/** The same quote at the end of a sentence: a full stop after it, unless the quote ends with ? or !. */
const qe = (s: string) => (/[?!]$/.test(s) ? q(s) : `${q(s)}.`);
export const scaleById = (id: string) => SCALE.find((x) => x.id === id) ?? SCALE[0];
export const softById = (id: string) => SOFTEN.find((x) => x.id === id) ?? SOFTEN[0];
export const turnById = (id: string) => TURNS.find((x) => x.id === id) ?? TURNS[0];
export const zoneLabel = (id: string) => ZONES.find((z) => z.id === id)!.label;

export function runTone(p: Params, broken: Set<string>): Frame<TState>[] {
  const set = String(p.set ?? 'scale') as ToneSet;
  if (set === 'soften') return runSoften(softById(String(p.situation ?? 'report')), broken);
  if (set === 'turns') return runTurns(turnById(String(p.moment ?? 'add')), broken);
  return runScale(scaleById(String(p.reply ?? 'agree')), broken);
}

function runScale(x: ScaleReply, broken: Set<string>): Frame<TState>[] {
  const st = (stage: TState['stage'], text: string, extra: Partial<TState> = {}): TState => ({ set: 'scale', id: x.id, stage, text, ...extra });
  const frames: Frame<TState>[] = [
    { id: 'setup', focus: 'said', caption: bi(`Том говорит: ${qe(STATEMENT)} Ваш ответ, ${q(x.text)}, пока ждёт внизу. Сначала посмотрим, насколько этот ответ соглашается с Томом, а потом — как Том его услышит.`, `Tom says: “${STATEMENT}” Your reply, “${x.text}”, is waiting below. First see how far the reply agrees with Tom, then how Tom hears it.`), state: st('setup', x.text) },
    { id: 'place', focus: 'reply', caption: x.place, state: st('place', x.text) },
  ];
  if (broken.has('slip')) {
    // The slip is on: say so at once, or the learner watches the right reply for two steps and wonders what the switch did.
    frames[0] = { ...frames[0], caption: bi(`Том говорит: ${qe(STATEMENT)} Ваш ответ, ${q(x.text)}, пока ждёт внизу. Переключатель «Частая ошибка» включён, поэтому на шаге 3 вы услышите этот ответ с типичной ошибкой или сказанный резко: ${qe(x.wrong)}`, `Tom says: “${STATEMENT}” Your reply, “${x.text}”, is waiting below. The “A common mistake” switch is on, so at step 3 you hear the reply with a common slip or said bluntly: “${x.wrong}”`) };
    frames.push({ id: 'b-slip', focus: 'listener', caption: x.wrongWhy, state: st('lands', x.wrong, { broken: true }), stop: { tool: x.wrong, note: bi(`Лучше так: ${q(x.text)}`, `Better: “${x.text}”`) } });
    return frames;
  }
  frames.push({ id: 'lands', focus: 'listener', caption: x.hears, state: st('lands', x.text) });
  frames.push({ id: 'done', focus: 'stamp', caption: bi(`Ответ ${q(x.text)} встал на деление «${zoneLabel(x.zone).ru}», и Том слышит его так, как вы хотели. Попробуйте другие ответы: место на шкале меняется, а вежливость остаётся.`, `The reply “${x.text}” sits at “${zoneLabel(x.zone).en}”, and Tom hears it the way you meant it. Try the other replies: the place on the scale changes, but the politeness stays.`), state: st('done', x.text) });
  return frames;
}

function runSoften(x: SoftSituation, broken: Set<string>): Frame<TState>[] {
  const st = (stage: TState['stage'], text: string, step: number, lands: number, point: number, extra: Partial<TState> = {}): TState => ({ set: 'soften', id: x.id, stage, text, step, lands, point, ...extra });
  const frames: Frame<TState>[] = [
    { id: 'setup', focus: 'said', caption: bi(`${ru(x.who)} говорит: ${qe(x.said)} Вы не согласны, и первым на ум приходит ответ ${qe(x.blunt)} Смысл в нём ясен, верхняя шкала почти полна, но звучит он резко: нижняя шкала почти пуста.`, `${x.who} says: “${x.said}” You disagree, and the first reply that comes to mind is “${x.blunt}” Its point is clear, so the upper gauge is almost full, but it sounds harsh: the lower gauge is almost empty.`), state: st('setup', x.blunt, 0, 0.15, 0.95) },
  ];
  x.steps.forEach((s, i) => frames.push({ id: i === 1 ? 'place' : `tool-${i + 1}`, focus: 'reply', caption: s.caption, state: st(i === 3 ? 'lands' : 'place', s.text, i + 1, s.lands, 0.9) }));
  if (broken.has('overdo')) {
    frames.push({ id: 'b-overdo', focus: 'point', caption: bi(`Если смягчать без меры, смысл теряется: ${qe(x.overdone)} ${ru(x.who)} уже не понимает, согласны вы или нет, и, скорее всего, сделает по-своему. Одного-двух смягчений в предложении достаточно, а само несогласие должно прозвучать ясно.`, `Soften too much and the point is lost: “${x.overdone}” ${x.who} can no longer tell whether you agree, and will probably do it their way. One or two softeners in a sentence are enough, and the disagreement itself must stay clear.`), state: st('lands', x.overdone, 4, 0.6, 0.15, { broken: true }), stop: { tool: x.overdone, note: bi(`Лучше так: ${q(x.steps[3].text)}`, `Better: “${x.steps[3].text}”`) } });
    return frames;
  }
  frames.push({ id: 'done', focus: 'stamp', caption: bi(`Ответ готов. Он говорит то же, что и ${q(x.blunt)}, и верхняя шкала почти не опустилась, но нижняя поднялась почти до конца: ${ru(x.who)} слышит вежливое несогласие с причиной и предложением.`, `The reply is ready. It says the same as “${x.blunt}”, and the upper gauge has hardly moved, but the lower one is almost full: ${x.who} hears a polite disagreement with a reason and a suggestion.`), state: st('done', x.steps[3].text, 4, 0.9, 0.9) });
  return frames;
}

function runTurns(x: TurnMoment, broken: Set<string>): Frame<TState>[] {
  const st = (stage: TState['stage'], text: string, extra: Partial<TState> = {}): TState => ({ set: 'turns', id: x.id, stage, text, ...extra });
  const frames: Frame<TState>[] = [
    { id: 'setup', focus: 'token', caption: bi(`Ситуация: ${x.ctx.ru} Значок «говорит» стоит у того, кому сейчас принадлежит слово, а остальные слушают. Посмотрим, как слово перейдёт к другому участнику.`, `The situation: ${x.ctx.en} The “speaking” token is next to the person who has the floor now, and the others are listening. Watch how the floor passes to someone else.`), state: st('setup', x.ctx.en) },
  ];
  if (broken.has('barge')) {
    frames.push({ id: 'b-barge', focus: 'table', caption: x.rudeWhy, state: st('lands', x.rude, { broken: true }), stop: { tool: x.rude, note: bi(`Лучше так: ${q(x.say)}`, `Better: “${x.say}”`) } });
    return frames;
  }
  frames.push({ id: 'place', focus: 'line', caption: x.why, state: st('place', x.say) });
  frames.push({ id: 'lands', focus: 'token', caption: x.after, state: st('lands', x.say) });
  frames.push({ id: 'done', focus: 'stamp', caption: x.id === 'sumup'
    ? bi(`Совещание закончилось решением: ${qe(x.say)} Выберите другой момент разговора и сравните, какая фраза нужна там.`, `The meeting ends with a decision: “${x.say}” Choose another moment of the meeting and compare which phrase it needs.`)
    : bi(`Слово перешло вежливо: ${qe(x.say)} Выберите другой момент разговора и сравните, какая фраза нужна там.`, `The floor passed politely: “${x.say}” Choose another moment of the meeting and compare which phrase it needs.`), state: st('done', x.say) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'reply', label: bi('Ваш ответ Тому', 'Your reply to Tom'), kind: 'choice', default: 'agree', when: (p) => (p.set ?? 'scale') === 'scale', options: SCALE.map((x) => ({ id: x.id, label: bi(x.text, x.text) })) },
  { id: 'situation', label: bi('Ситуация', 'The situation'), kind: 'choice', default: 'report', when: (p) => p.set === 'soften', options: [
    { id: 'report', label: bi('коллега: отправить отчёт в пятницу', 'a colleague: send the report on Friday') },
    { id: 'dinner', label: bi('друг: ужин в бургерной', 'a friend: dinner at a burger place') },
    { id: 'deadline', label: bi('начальница: всё к понедельнику', 'your manager: everything by Monday') },
  ] },
  { id: 'moment', label: bi('Момент разговора', 'The moment in the meeting'), kind: 'choice', default: 'add', when: (p) => p.set === 'turns', options: [
    { id: 'add', label: bi('вы хотите добавить, пока говорит Том', 'you want to add something while Tom speaks') },
    { id: 'finish', label: bi('Прия перебивает вас', 'Priya interrupts you') },
    { id: 'invite', label: bi('Омар молчит', 'Omar has not spoken') },
    { id: 'sumup', label: bi('пора подвести итог', 'time to sum up') },
  ] },
];

/** The three replies of a turns prediction, with the right one at its own place. */
const turnOptions = (x: TurnMoment) => {
  const wrong = [{ id: 'rude', text: bi(x.rude, x.rude) }, { id: 'calque', text: bi(x.calque, x.calque) }];
  wrong.splice(x.at, 0, { id: 'say', text: bi(x.say, x.say) });
  return wrong;
};

const asks: Ask[] = [
  ...SCALE.map((x): Ask => ({
    id: `zone-${x.id}`,
    prompt: bi(`Где на шкале окажется ответ ${q(x.text)}?`, `Where on the scale will the reply “${x.text}” land?`),
    options: ZONES.map((z) => ({ id: z.id, text: z.label })),
    trigger: (c, p) => c.kind === 'frame' && c.id === 'place' && (p.set ?? 'scale') === 'scale' && String(p.reply ?? 'agree') === x.id,
    resolve: () => x.zone,
    why: x.place,
  })),
  ...SOFTEN.map((x): Ask => {
    // The right option's place differs by situation, so it is not always first.
    const right = { id: 'right', text: bi(x.ask.right, x.ask.right) }, blunt = { id: 'blunt', text: bi(x.ask.blunt, x.ask.blunt) }, vague = { id: 'vague', text: bi(x.ask.vague, x.ask.vague) };
    const options = [[right, blunt, vague], [blunt, right, vague], [blunt, vague, right]][SOFTEN.indexOf(x) % 3];
    return {
      id: `soft-${x.id}`,
      prompt: bi('Какой вариант звучит мягче и всё ещё ясно говорит, что вы не согласны?', 'Which version sounds softer and still makes it clear that you disagree?'),
      options,
      trigger: (c, p) => c.kind === 'frame' && c.id === 'place' && p.set === 'soften' && String(p.situation ?? 'report') === x.id,
      resolve: () => 'right',
      why: x.steps[1].caption,
    };
  }),
  ...TURNS.map((x): Ask => ({
    id: `turn-${x.id}`,
    prompt: bi(`Ситуация: ${x.ctx.ru} Что вы скажете?`, `${x.ctx.en} What do you say?`),
    options: turnOptions(x),
    trigger: (c, p, br) => c.kind === 'frame' && c.id === 'place' && p.set === 'turns' && String(p.moment ?? 'add') === x.id && !br?.has('barge'),
    resolve: () => 'say',
    why: x.why,
  })),
];

const cards: Scene<TState>['cards'] = {
  // Each set of the scene has cards of its own, so a card never sends the learner to a field or a part another lesson shows.
  said: { title: bi('Что сказал собеседник', 'What the other person said'), what: bi('Реплика, на которую вы отвечаете: Том считает, что офис стоит закрывать по пятницам.', 'The line you are answering: Tom thinks the office should close on Fridays.'), whoLabel: bi('Что её задаёт', 'What sets it'), who: bi('Здесь это всегда мнение Тома, а меняется только ваш ответ.', 'Here it is always Tom’s opinion; only your reply changes.') },
  'said-soften': { title: bi('Что сказал собеседник', 'What the other person said'), what: bi('Реплика, на которую вы отвечаете: предложение коллеги или друга или просьба начальницы.', 'The line you are answering: a colleague’s or a friend’s suggestion, or your manager’s request.'), whoLabel: bi('Что её задаёт', 'What sets it'), who: bi('Ситуация, выбранная в поле «Ситуация» над схемой.', 'The situation you choose under “The situation” above the diagram.') },
  reply: { title: bi('Ваш ответ', 'Your reply'), what: bi('Ответ ждёт внизу, а потом встаёт на деление шкалы, которое показывает, насколько вы согласны.', 'The reply waits below, then moves to the place on the scale that shows how far you agree.'), whoLabel: bi('Что его выбирает', 'What chooses it'), who: bi('Ответ выбирают в поле «Ваш ответ Тому» над схемой.', 'You choose it under “Your reply to Tom” above the diagram.') },
  'reply-soften': { title: bi('Ваш ответ', 'Your reply'), what: bi('Резкий ответ меняется по шагам: каждый шаг добавляет одно средство вежливости, а смысл остаётся тем же.', 'The blunt reply changes step by step: each step adds one tool of politeness, and the point stays the same.'), whoLabel: bi('Что его меняет', 'What changes it'), who: bi('Шаги схемы: кнопки ▶ и ◀ или «Проиграть».', 'The steps of the diagram: the ▶ and ◀ buttons or “Play”.') },
  tool: { title: bi('Средство вежливости', 'A tool of politeness'), what: bi('Каждая плашка — одно средство, которое смягчает ответ. Мягкое начало (I see what you mean, but…) показывает, что вы поняли собеседника. I don’t think делает несогласие вашим мнением, а не приговором. Might и a bit делают недостаток меньше и менее определённым. Предложение вопросом (Wouldn’t it be better to…?) оставляет решение собеседнику.', 'Each chip is one tool that softens the reply. A soft opener (I see what you mean, but…) shows that you understood the other person. I don’t think makes the disagreement your opinion, not a verdict. Might and a bit make the drawback smaller and less certain. A suggestion as a question (Wouldn’t it be better to…?) leaves the decision to the other person.'), whoLabel: bi('Когда плашка загорается', 'When a chip lights up'), who: bi('На том шаге, где это средство добавляется в ответ.', 'At the step where the tool is added to the reply.') },
  scale: { title: bi('Шкала согласия', 'The scale of agreement'), what: bi('Слева полное согласие, справа несогласие. Место ответа на шкале говорит, насколько вы согласны, и не зависит от того, вежливо ли вы это сказали.', 'Complete agreement is on the left, disagreement on the right. The place of a reply says how far you agree; it does not depend on how politely you say it.'), whoLabel: bi('Что решает место', 'What decides the place'), who: bi('Слова ответа: I couldn’t agree more, up to a point, I’m not sure, I’m afraid I don’t agree.', 'The words of the reply: I couldn’t agree more, up to a point, I’m not sure, I’m afraid I don’t agree.') },
  listener: { title: bi('Как это слышит собеседник', 'How the other person hears it'), what: bi('Рамка показывает, как ответ доходит до собеседника. Зелёная рамка значит, что он понял вас так, как вы хотели, а красная — что ответ прозвучал грубо или с ошибкой.', 'The frame shows how the reply comes across to the other person. A green frame means they understood you as you meant; a red one means the reply sounded rude or had a mistake.'), whoLabel: bi('От чего это зависит', 'What it depends on'), who: bi('Вежливые обороты и верная грамматика.', 'Polite phrases and correct grammar.') },
  point: { title: bi('Ясно ли, что вы не согласны', 'Is it clear that you disagree'), what: bi('Верхняя шкала показывает, насколько ясно собеседник понимает, что вы не согласны. Смягчения не должны её опустошать.', 'The upper gauge shows how clearly the other person understands that you disagree. Softeners must not empty it.'), whoLabel: bi('Что её опускает', 'What lowers it'), who: bi('Лишние смягчения: maybe, perhaps, sort of, I don’t know, все в одном предложении.', 'Too many softeners at once: maybe, perhaps, sort of, I don’t know.') },
  lands: { title: bi('Как это звучит', 'How it lands'), what: bi('Нижняя шкала показывает, насколько вежливо и дружелюбно звучит ответ. Каждое средство смягчения поднимает её.', 'The lower gauge shows how polite and friendly the reply sounds. Each softening tool raises it.'), whoLabel: bi('Что её поднимает', 'What raises it'), who: bi('Мягкое начало, I don’t think, might и a bit, предложение в виде вопроса.', 'A soft opener, I don’t think, might and a bit, a suggestion as a question.') },
  table: { title: bi('Стол совещания', 'The meeting table'), what: bi('За столом сидят участники совещания о пятницах. Тот, у кого значок «говорит», держит слово, остальные слушают.', 'The people at the meeting about Fridays sit round the table. The one with the “speaking” token has the floor; the others listen.'), whoLabel: bi('Кто здесь', 'Who is here'), who: bi('Госпожа Окафор ведёт совещание, а Том, Прия, Омар и вы спорите.', 'Mrs Okafor runs the meeting, and Tom, Priya, Omar and you discuss the idea.') },
  token: { title: bi('Значок «говорит»', 'The “speaking” token'), what: bi('Значок показывает, у кого сейчас слово. Вежливая фраза передаёт его спокойно, а грубая вырывает.', 'The token shows who has the floor now. A polite phrase passes it calmly; a rude one snatches it.'), whoLabel: bi('Что его передаёт', 'What passes it'), who: bi('Фразы для разговора: Sorry to interrupt, Could I just finish?, What do you think?, So, to sum up.', 'Discussion phrases: Sorry to interrupt, Could I just finish?, What do you think?, So, to sum up.') },
  line: { title: bi('Ваша фраза', 'Your line'), what: bi('Фраза, которой вы берёте, держите или отдаёте слово.', 'The phrase you use to take, keep or give the floor.'), whoLabel: bi('Что её выбирает', 'What chooses it'), who: bi('Момент разговора, выбранный в поле «Момент разговора» над схемой.', 'You choose the moment under “The moment in the meeting” above the diagram.') },
  stamp: { title: bi('Итог', 'The result'), what: bi('Печать коротко называет результат: где ответ встал на шкале, как он прозвучал или как перешло слово.', 'The stamp names the result briefly: where the reply sits on the scale, how it landed or how the floor passed.'), whoLabel: bi('Что её задаёт', 'What sets it'), who: bi('Ответ и момент разговора.', 'The reply and the moment of the meeting.') },
};

/** Where each person sits at the meeting table. */
const SEATS = (n: boolean): Record<string, { x: number; y: number }> => (n
  ? { 'Mrs Okafor': { x: 135, y: 150 }, Tom: { x: 10, y: 214 }, Priya: { x: 260, y: 214 }, Omar: { x: 10, y: 330 }, You: { x: 260, y: 330 } }
  : { 'Mrs Okafor': { x: 320, y: 50 }, Tom: { x: 40, y: 150 }, Priya: { x: 600, y: 150 }, Omar: { x: 150, y: 260 }, You: { x: 490, y: 260 } });

const PERSON_LABEL: Record<string, Bi> = { 'Mrs Okafor': bi('Госпожа Окафор', 'Mrs Okafor'), Tom: bi('Том', 'Tom'), Priya: bi('Прия', 'Priya'), Omar: bi('Омар', 'Omar'), You: bi('Вы', 'You') };

const SUMMARY: Record<string, Bi> = {
  scale: bi('У каждого ответа в споре две стороны: насколько вы согласны и как это слышит собеседник. Ответ встаёт на шкалу от полного согласия до несогласия, а рамка под шкалой показывает, как его услышал Том. Бледные элементы ещё не участвуют в разборе, зелёная рамка значит «понято так, как вы хотели», а красная отмечает грубость или ошибку.', 'Every reply in a discussion has two sides: how far you agree and how the other person hears it. The reply lands on a scale from complete agreement to disagreement, and the frame under the scale shows how Tom heard it. Faded things are not in play yet; a green frame means “understood as you meant”, and a red one marks rudeness or a mistake.'),
  soften: bi('Резкий ответ шаг за шагом получает средства вежливости. Две шкалы показывают, что смысл остаётся, а звучание меняется: верхняя — ясно ли, что вы не согласны, нижняя — насколько вежливо это звучит. Плашки справа называют средства, которые уже добавлены, а красный цвет отмечает ответ, в котором смысл потерялся.', 'A blunt reply gets one tool of politeness per step. Two gauges show that the point stays while the sound changes: the upper one shows whether it is clear that you disagree, the lower one how politely it sounds. The chips on the right name the tools added so far, and red marks a reply whose point is lost.'),
  turns: bi('За столом идёт совещание о пятницах. Значок «говорит» стоит у того, у кого сейчас слово, и вежливая фраза передаёт его спокойно, а грубая вырывает. Бледные участники сейчас только слушают, а красный цвет отмечает того, кого обидела грубая фраза.', 'A meeting about Fridays goes on round the table. The “speaking” token is next to the person who has the floor; a polite phrase passes it calmly, and a rude one snatches it. Faded people are only listening now, and red marks the person a rude phrase has hurt.'),
};

export const toneScene: Scene<TState> = {
  id: 'en-b1.x.tone',
  title: bi('Как это звучит', 'How it lands'),
  // Each lesson shows one part of the scene, so its summary describes only that part (personas Galina and Igor, round of module 10).
  summaryFor: (p) => SUMMARY[String(p.set ?? 'scale')],
  summary: bi('У каждого ответа в споре две стороны: что вы имеете в виду и как это слышит собеседник. В части о согласии ответ встаёт на шкалу от полного согласия до несогласия, а рамка собеседника показывает, как он его услышал. В части о смягчении резкий ответ шаг за шагом получает средства вежливости, и две шкалы показывают, что смысл остаётся, а звучание меняется. В части о разговоре за столом значок «говорит» переходит от одного участника к другому. Бледные элементы ещё не участвуют в разборе, зелёная рамка значит «понято так, как вы хотели», а красная отмечает грубость или ошибку.', 'Every reply in a discussion has two sides: what you mean and how the other person hears it. In the part about agreeing, the reply lands on a scale from complete agreement to disagreement, and the frame of the listener shows how they heard it. In the part about softening, a blunt reply gets one tool of politeness per step, and two gauges show that the point stays while the sound changes. In the part about the meeting table, a “speaking” token passes from one person to another. Faded things are not in play yet; a green frame means “understood as you meant”, and a red one marks rudeness or a mistake.'),
  knobs,
  breaks: [
    { id: 'slip', label: bi('Сказать то же с типичной ошибкой или резко', 'Say the same with a common slip or bluntly'), when: (p) => (p.set ?? 'scale') === 'scale' },
    { id: 'overdo', label: bi('Смягчить так сильно, что смысл потеряется', 'Soften so much that the point is lost'), when: (p) => p.set === 'soften' },
    { id: 'barge', label: bi('Ворваться в разговор без вежливой фразы', 'Barge in without a polite phrase'), when: (p) => p.set === 'turns' },
  ],
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Что здесь не так', 'What goes wrong'),
  // The kit's own line about a stopped run speaks of breaks and failures; a language learner chose a common mistake.
  doneFor: (frames) => {
    const stopAt = frames.findIndex((x) => x.stop);
    return stopAt >= 0
      ? { ok: false, text: bi(`Просмотр завершён. На шаге ${stopAt + 1} видно, что не так в этой фразе. Выключите переключатель в разделе «Частая ошибка», чтобы услышать, как сказать вежливо и верно.`, `Walkthrough complete. Step ${stopAt + 1} shows what is wrong with this sentence. Turn off the switch under “A common mistake” to hear how to say it politely and correctly.`) }
      : { ok: true, text: bi('Просмотр завершён. Можно выбрать другой вариант или частую ошибку и сравнить.', 'Walkthrough complete. You can choose another option or a common mistake and compare.') };
  },
  asks,
  cards,
  compactPhone: true,
  size: (narrow) => (narrow ? { w: 390, h: 560 } : { w: 800, h: 430 }),
  run: runTone,
  objects(f, v) {
    const st = f.state;
    const n = v.narrow;
    const W = n ? 390 : 800;
    const out: Obj[] = [];
    const sy = n ? 440 : 340;
    const sentence = (text: string, state?: string) => out.push({ key: 'sentence', kind: 'chip', x: n ? 10 : 20, y: sy, w: W - (n ? 20 : 40), h: n ? 76 : 50, label: wrapText(text, n ? 44 : 92).join('\n'), state, card: st.set === 'turns' ? 'line' : st.set === 'soften' ? 'reply-soften' : 'reply', props: { fam: 'flow' } });
    if (st.set === 'scale') {
      const x = scaleById(st.id);
      out.push({ key: 'said', kind: 'box', x: n ? 10 : 20, y: 40, w: W - (n ? 20 : 40), h: n ? 56 : 46, label: t(bi('Том говорит', 'Tom says')), sub: STATEMENT, card: 'said', props: { fam: 'neutral' } });
      // The scale: five places from left (agree) to right (disagree).
      const zy = n ? 150 : 130;
      const zw = n ? 72 : 148, gap = n ? 3 : 4, zx = n ? 10 : 20;
      ZONES.forEach((z, i) => out.push({ key: `zone-${z.id}`, kind: 'box', x: zx + i * (zw + gap), y: zy, w: zw, h: n ? 44 : 36, label: t(z.label), card: 'scale', props: { fam: i < 2 ? 'flow' : i === 2 ? 'neutral' : 'store' }, state: st.stage === 'setup' ? 'off' : undefined }));
      const idx = ZONES.findIndex((z) => z.id === x.zone);
      const placed = st.stage !== 'setup';
      const rw = n ? 72 : 148;
      const at = placed ? { x: zx + idx * (zw + gap), y: zy + (n ? 54 : 46) } : { x: (W - rw) / 2, y: n ? 300 : 236 };
      out.push({ key: 'reply', kind: 'chip', ...at, w: rw, h: n ? 30 : 28, label: t(bi('ваш ответ', 'your reply')), state: st.broken ? 'err' : placed ? undefined : 'off', card: 'reply', props: { fam: placed ? 'flow' : 'neutral' }, cls: placed ? undefined : 'sc-off' });
      if (st.stage === 'lands' || st.stage === 'done') {
        out.push({ key: 'listener', kind: 'box', x: n ? 10 : 20, y: n ? 250 : 240, w: W - (n ? 20 : 40), h: n ? 64 : 50, label: t(bi('Как это слышит Том', 'How Tom hears it')), sub: t(st.broken ? x.wrongHears : x.hears), state: st.broken ? 'err' : undefined, card: 'listener', props: { fam: st.broken ? 'neutral' : 'flow' } });
      }
      sentence(st.text, st.broken ? 'err' : st.stage === 'done' ? undefined : 'warn');
      if (st.stage === 'done') out.push({ key: 'stamp', kind: 'stamp', x: n ? 60 : 440, y: n ? 518 : 396, w: n ? 270 : 320, h: 30, label: t(zoneLabel(x.zone)).toUpperCase(), state: 'ok', card: 'stamp', from: 'sentence' });
    } else if (st.set === 'soften') {
      const x = softById(st.id);
      out.push({ key: 'said', kind: 'box', x: n ? 10 : 20, y: 40, w: W - (n ? 20 : 40), h: n ? 56 : 46, label: t(bi(`${ru(x.who)} говорит`, `${x.who} says`)), sub: x.said, card: 'said-soften', props: { fam: 'neutral' } });
      // Two gauges: what you mean (it must stay full) and how it lands (it grows with each tool).
      const gx = n ? 10 : 20, gw = n ? 370 : 360;
      const gy = n ? 120 : 112;
      out.push({ key: 'point-label', kind: 'text', x: gx, y: gy, w: gw, label: t(bi('Ясно ли, что вы не согласны', 'Is it clear that you disagree')), card: 'point', state: 'muted', props: { size: 'small' } });
      out.push({ key: 'point', kind: 'tape', x: gx, y: gy + 18, w: gw, h: 24, props: { a: 0, b: st.point ?? 0.9 }, state: (st.point ?? 1) < 0.5 ? 'err' : 'ok', card: 'point' });
      out.push({ key: 'lands-label', kind: 'text', x: gx, y: gy + 52, w: gw, label: t(bi('Как это звучит', 'How it lands')), card: 'lands', state: 'muted', props: { size: 'small' } });
      out.push({ key: 'lands', kind: 'tape', x: gx, y: gy + 70, w: gw, h: 24, props: { a: 0, b: st.lands ?? 0.15 }, state: (st.lands ?? 0) < 0.35 ? 'err' : (st.lands ?? 0) < 0.7 ? 'warn' : 'ok', card: 'lands' });
      // The tools applied so far, as chips beside the gauges (under them on a phone).
      x.steps.forEach((s, i) => {
        const on = (st.step ?? 0) > i;
        const tx = n ? 10 + (i % 2) * 186 : 410 + (i % 2) * 190;
        const ty = n ? 226 + Math.floor(i / 2) * 36 : 112 + Math.floor(i / 2) * 42;
        out.push({ key: `tool-${i}`, kind: 'chip', x: tx, y: ty, w: n ? 180 : 180, h: 30, label: `${i + 1}. ${t(s.tool)}`, state: on ? undefined : 'off', cls: on ? undefined : 'sc-off', card: 'tool', props: { fam: on ? 'store' : 'neutral' } });
      });
      sentence(st.text, st.broken ? 'err' : st.stage === 'done' ? undefined : 'warn');
      if (st.stage === 'done') out.push({ key: 'stamp', kind: 'stamp', x: n ? 60 : 440, y: n ? 518 : 396, w: n ? 270 : 320, h: 30, label: t(bi('СМЫСЛ ТОТ ЖЕ, ТОН ВЕЖЛИВЫЙ', 'SAME POINT, POLITE TONE')), state: 'ok', card: 'stamp', from: 'sentence' });
    } else {
      const x = turnById(st.id);
      const seats = SEATS(n);
      out.push({ key: 'table', kind: 'box', x: n ? 120 : 290, y: n ? 262 : 150, w: n ? 150 : 220, h: n ? 52 : 70, label: t(bi('Совещание', 'Meeting')), sub: t(bi('закрывать ли офис по пятницам', 'closing the office on Fridays')), card: 'table', props: { fam: 'neutral' }, state: st.broken ? 'err' : undefined });
      const holder = st.stage === 'lands' || st.stage === 'done' ? x.to : st.broken ? 'You' : x.from;
      const bw = n ? 120 : 160, bh = n ? 44 : 50;
      for (const who of PEOPLE) {
        const seat = seats[who];
        const hurt = st.broken && who === (x.from === 'You' ? x.to : x.from);
        out.push({ key: `p-${who}`, kind: 'box', x: seat.x, y: seat.y, w: bw, h: bh, label: t(PERSON_LABEL[who]), sub: hurt ? t(who === 'Mrs Okafor' ? bi('недовольна', 'annoyed') : who === 'Priya' ? bi('обижена', 'hurt') : bi('обижен', 'hurt')) : who === holder ? t(who === 'You' ? bi('говорите', 'speaking') : bi('говорит', 'speaking')) : t(who === 'You' ? bi('слушаете', 'listening') : bi('слушает', 'listening')), state: hurt ? 'err' : who === holder || who === x.to || who === x.from ? undefined : 'off', card: 'table', props: { fam: who === 'You' ? 'flow' : 'store' } });
      }
      const seat = seats[holder];
      out.push({ key: 'token', kind: 'chip', x: seat.x + bw - (n ? 50 : 70), y: seat.y - 14, w: n ? 50 : 70, h: 22, label: t(bi('говорит', 'speaking')), state: st.broken ? 'err' : undefined, card: 'token', props: { fam: 'flow' } });
      if (st.stage === 'done' && x.id === 'sumup') {
        // The points of everyone gather in the middle of the table as one decision.
        out.push({ key: 'decision', kind: 'chip', x: n ? 125 : 300, y: n ? 316 : 222, w: n ? 140 : 200, h: 26, label: t(bi('пробный период: март–май', 'trial: March to May')), card: 'stamp', props: { fam: 'store' } });
      }
      sentence(st.stage === 'setup' ? t(x.ctx) : st.text, st.broken ? 'err' : st.stage === 'done' ? undefined : 'warn');
      if (st.stage === 'done') out.push({ key: 'stamp', kind: 'stamp', x: n ? 60 : 440, y: n ? 518 : 396, w: n ? 270 : 320, h: 30, label: x.id === 'sumup' ? t(bi('СОВЕЩАНИЕ ЗАКОНЧИЛОСЬ РЕШЕНИЕМ', 'THE MEETING ENDS WITH A DECISION')) : t(bi('СЛОВО ПЕРЕШЛО ВЕЖЛИВО', 'THE FLOOR PASSED POLITELY')), state: 'ok', card: 'stamp', from: 'sentence' });
    }
    return out;
  },
};

export const toneExplainer: ExplainerReg = {
  id: toneScene.id,
  title: toneScene.title,
  block: 'en-b1',
  summary: toneScene.summary,
  mount: (el, ctx) => mountScene(toneScene, el, ctx),
};
