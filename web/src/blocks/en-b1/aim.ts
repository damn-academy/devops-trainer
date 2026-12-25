// en-b1.x.aim — "Where does the second verb point?", a living model of verb
// patterns. A sentence with two verbs (Tom enjoys … organise the football)
// waits for its second verb. The model asks where that second action stands
// in time compared with the main verb, and the answer chooses the form:
//   the action itself, going on or being done (enjoy, finish, avoid, stop,
//     try as an experiment) → verb + -ing;
//   an action before the main verb, a memory (remember, forget) → -ing;
//   an action ahead, a plan or a goal (want, decide, hope, remember to,
//     forget to, stop to, try to) → to + verb.
// On a time line the main verb is a marker; the second action flies from the
// waiting place to its spot before, on or after the marker, and a coupler
// under the marker shows -ing or to. Two more parts of the model: with make,
// let, want and ask the second action is done by another person, and the
// verb decides whether it takes to (want you to come) or not (made me
// practise); after a preposition the verb stands where a noun could stand
// (interested in music → interested in learning), so it takes -ing, even
// after the to of look forward to. "Break it" plays the common mistake of
// each pattern (enjoy to cook, made me to practise, look forward to see) or,
// for remember, forget, stop and try, shows how the other form changes the
// meaning.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import { wrapText } from '../../engine/scene/library';
import '../deep/explainers/explainers.css';

export type AimSet = 'basic' | 'both' | 'object' | 'prep';
export type AimForm = 'ing' | 'to' | 'bare';
/** Where the second action stands compared with the main verb (time line), or who does it (object). */
export type AimWhen = 'before' | 'same' | 'ahead';

export interface AimPattern {
  id: string;
  set: AimSet;
  /** The main verb as the marker shows it. */
  verb: string;
  form: AimForm;
  when?: AimWhen;
  /** The situation the sentence describes, in English, shown in the picture. */
  ctx: string;
  /** The sentence around the gap and the second verb in its base form. */
  before: string;
  after: string;
  base: string;
  /** The second verb in its right form (organising, to learn, practise). */
  filled: string;
  /** For make, let, want and ask: who does the main action and who does the second one. */
  who?: [string, string];
  /** For a preposition: a noun that fits the same place (interested in music). */
  noun?: string;
  /** The sentence with the wrong form, and why it is wrong (or, for the verbs with two forms, what it means instead). */
  wrong: string;
  /** The wrong form of the second verb when the wrong sentence is not the right one with that verb swapped. */
  wrongFill?: string;
  wrongWhy: Bi;
  /** Why the action stands where it stands, and why that gives the form. */
  place: Bi;
  form_: Bi;
}

const P = (x: AimPattern) => x;

export const AIM: AimPattern[] = [
  // ── The basic verbs: one form each ──────────────────────────────────────────
  P({ id: 'enjoy', set: 'basic', verb: 'enjoy', form: 'ing', when: 'same', ctx: 'Tom organises the Friday football, and he likes doing it.', before: 'Tom enjoys', after: 'the Friday football.', base: 'organise', filled: 'organising',
    wrong: 'Tom enjoys to organise the Friday football.', wrongWhy: bi('После enjoy to не ставят: enjoy говорит о самом действии, которое приносит удовольствие, а не о цели впереди. Нужно enjoys organising.', 'Enjoy is about the action itself, which you like while you do it, not a goal ahead, so it never takes to: enjoys organising.'),
    place: bi('Тому нравится то, что он делает, пока он это делает: он получает удовольствие от самой организации матчей. Поэтому второе действие стоит на самой отметке enjoy, а не впереди и не позади.', 'Tom likes what he does while he is doing it: the pleasure is in the organising itself. So the second action sits on the marker of enjoy, not ahead of it and not behind it.'),
    form_: bi('Когда глагол говорит о самом действии, второй глагол получает -ing: enjoys organising. Так же ведут себя finish, avoid, mind, suggest и keep.', 'When the main verb is about the action itself, the second verb takes -ing: enjoys organising. Finish, avoid, mind, suggest and keep work the same way.') }),
  P({ id: 'finish', set: 'basic', verb: 'finish', form: 'ing', when: 'same', ctx: 'Emma has been writing the report all morning. Now it is done.', before: 'Emma has finished', after: 'the report.', base: 'write', filled: 'writing',
    wrong: 'Emma has finished to write the report.', wrongWhy: bi('После finish to не ставят: закончить можно только то действие, которое уже идёт. Нужно has finished writing.', 'You can only finish an action that is already going on, so finish never takes to: has finished writing.'),
    place: bi('Эмма писала отчёт всё утро, и finish говорит о конце этого самого действия. Действие уже идёт и обрывается на отметке finish, поэтому оно стоит на отметке, а не впереди.', 'Emma has been writing all morning, and finish is about the end of that very action. The action is already going on and ends at the marker of finish, so it sits on the marker, not ahead.'),
    form_: bi('Действие уже идёт и заканчивается, поэтому второй глагол получает -ing: has finished writing.', 'The action is going on and comes to an end, so the second verb takes -ing: has finished writing.') }),
  P({ id: 'avoid', set: 'basic', verb: 'avoid', form: 'ing', when: 'same', ctx: 'The roads are busy at eight in the morning, so Priya goes to work by train.', before: 'Priya avoids', after: 'in the rush hour.', base: 'drive', filled: 'driving',
    wrong: 'Priya avoids to drive in the rush hour.', wrongWhy: bi('После avoid to не ставят: избегают самого действия, которое знают по опыту. Нужно avoids driving.', 'You avoid an action you know, the action itself, so avoid never takes to: avoids driving.'),
    place: bi('Прия знает, каково ехать по забитым дорогам, и держится подальше от этого действия. Avoid говорит о самом действии, а не о цели, поэтому второе действие, driving, стоит на отметке.', 'Priya knows what driving in heavy traffic is like, and she keeps away from it. Avoid is about the action itself, not a goal, so it sits on the marker.'),
    form_: bi('Глагол говорит о самом действии, поэтому второй глагол получает -ing: avoids driving.', 'The main verb is about the action itself, so the second verb takes -ing: avoids driving.') }),
  P({ id: 'want', set: 'basic', verb: 'want', form: 'to', when: 'ahead', ctx: 'Priya does not speak Spanish yet. Her boyfriend’s family lives in Valencia.', before: 'Priya wants', after: 'Spanish.', base: 'learn', filled: 'to learn',
    wrong: 'Priya wants learning Spanish.', wrongWhy: bi('После want форма на -ing не ставится: want смотрит вперёд, на то, чего ещё нет. Нужно wants to learn.', 'Want looks ahead, at something that has not happened yet, so it takes to, not -ing: wants to learn.'),
    place: bi('Прия ещё не говорит по-испански: учить язык она будет потом. Want смотрит вперёд, поэтому второе действие улетает вправо от отметки, в будущее.', 'Priya does not speak Spanish yet: the learning comes later. Want looks ahead, so the second action flies to the right of the marker, into the future.'),
    form_: bi('Действие впереди, это цель, поэтому перед вторым глаголом стоит to: wants to learn. To здесь похоже на стрелку, которая указывает вперёд.', 'The action is ahead, a goal, so the second verb takes to: wants to learn. To works like an arrow pointing forward.') }),
  P({ id: 'decide', set: 'basic', verb: 'decide', form: 'to', when: 'ahead', ctx: 'Emma and her flatmate pay too much for their big flat.', before: 'They have decided', after: 'to a smaller flat.', base: 'move', filled: 'to move',
    wrong: 'They have decided moving to a smaller flat.', wrongWhy: bi('После decide форма на -ing не ставится: решают о том, что сделают потом. Нужно have decided to move.', 'You decide about what you will do later, so decide takes to, not -ing: have decided to move.'),
    place: bi('Решение уже принято, а переезд будет потом. Decide смотрит вперёд, поэтому второе действие встаёт справа от отметки.', 'The decision is made now, and the move comes later. Decide looks ahead, so the second action stands to the right of the marker.'),
    form_: bi('Действие впереди, поэтому перед вторым глаголом стоит to: have decided to move. Так же ведут себя plan, promise, agree, refuse и would like.', 'The action is ahead, so the second verb takes to: have decided to move. Plan, promise, agree, refuse and would like work the same way.') }),
  P({ id: 'hope', set: 'basic', verb: 'hope', form: 'to', when: 'ahead', ctx: 'Emma has never led a project. Next year she would like to.', before: 'Emma hopes', after: 'a project next year.', base: 'lead', filled: 'to lead',
    wrong: 'Emma hopes leading a project next year.', wrongWhy: bi('После hope форма на -ing не ставится: надеются на то, что впереди. Нужно hopes to lead.', 'You hope for something ahead, so hope takes to, not -ing: hopes to lead.'),
    place: bi('Эмма надеется сейчас, а руководить проектом она будет в следующем году. Hope смотрит вперёд, поэтому второе действие встаёт справа от отметки.', 'Emma hopes now, and the project comes next year. Hope looks ahead, so the second action stands to the right of the marker.'),
    form_: bi('Действие впереди, поэтому перед вторым глаголом стоит to: hopes to lead.', 'The action is ahead, so the second verb takes to: hopes to lead.') }),

  // ── Verbs with two forms: the form changes the meaning ───────────────────────
  P({ id: 'stop-ing', set: 'both', verb: 'stop', form: 'ing', when: 'same', ctx: 'Tom used to eat biscuits at his desk every day. In January he gave them up.', before: 'Tom stopped', after: 'biscuits.', base: 'eat', filled: 'eating',
    wrong: 'Tom stopped to eat biscuits.', wrongWhy: bi('Stopped to eat biscuits значит совсем другое: Том прервал какое-то другое занятие, чтобы поесть печенья. Чтобы сказать, что он перестал есть печенье, нужно stopped eating.', 'Stopped to eat biscuits means something else: Tom stopped doing something in order to eat biscuits. To say that he no longer eats them, use stopped eating.'),
    place: bi('Том ел печенье каждый день, и на отметке stop это действие обрывается. Действие шло до отметки и на ней закончилось, поэтому оно стоит на отметке.', 'Tom ate biscuits every day, and at the marker of stop that action ends. The action was going on up to the marker and stops there, so it sits on the marker.'),
    form_: bi('Прекращается само действие, поэтому второй глагол получает -ing: stopped eating, «перестал есть».', 'The action itself ends, so the second verb takes -ing: stopped eating.') }),
  P({ id: 'stop-to', set: 'both', verb: 'stop', form: 'to', when: 'ahead', ctx: 'On the way back to the office Mrs Okafor saw a flower shop.', before: 'Mrs Okafor stopped', after: 'flowers.', base: 'buy', filled: 'to buy',
    wrong: 'Mrs Okafor stopped buying flowers.', wrongWhy: bi('Stopped buying flowers значит «перестала покупать цветы», то есть больше их не покупает. Чтобы сказать, что она остановилась ради покупки, нужно stopped to buy.', 'Stopped buying flowers means that she no longer buys flowers. To say that she stopped in order to buy them, use stopped to buy.'),
    place: bi('Госпожа Окафор шла в офис и остановилась, а покупка цветов идёт после остановки, это её цель. Поэтому второе действие встаёт справа от отметки.', 'Mrs Okafor was walking back and stopped; buying the flowers comes after the stop, as its purpose. So the second action stands to the right of the marker.'),
    form_: bi('Действие впереди, это цель остановки, поэтому стоит to: stopped to buy, «остановилась, чтобы купить».', 'The action is ahead, the purpose of the stop, so it takes to: stopped to buy.') }),
  P({ id: 'remember-ing', set: 'both', verb: 'remember', form: 'ing', when: 'before', ctx: 'Emma is on the bus. Did she lock the door this morning? She can see herself doing it.', before: 'Emma remembers', after: 'the door.', base: 'lock', filled: 'locking',
    wrong: 'Emma remembers to lock the door.', wrongWhy: bi('Remembers to lock the door значит «не забывает запереть дверь», то есть говорит о деле, которое ещё предстоит. Чтобы сказать о воспоминании, нужно remembers locking.', 'Remembers to lock the door means that she does not forget a task still to do. For a memory of what she did, use remembers locking.'),
    place: bi('Эмма запирала дверь утром, а вспоминает об этом сейчас, в автобусе. Действие было раньше, поэтому оно встаёт слева от отметки, в прошлом.', 'Emma locked the door this morning and remembers it now, on the bus. The action came first, so it stands to the left of the marker, in the past.'),
    form_: bi('Это воспоминание о том, что уже было, поэтому второй глагол получает -ing: remembers locking, «помнит, как запирала».', 'This is a memory of something already done, so the second verb takes -ing: remembers locking.') }),
  P({ id: 'remember-to', set: 'both', verb: 'remember', form: 'to', when: 'ahead', ctx: 'Priya is going to leave the office last tonight. Emma reminds her.', before: '“Remember', after: 'the door,” says Emma.', base: 'lock', filled: 'to lock',
    wrong: '“Remember locking the door,” says Emma.', wrongWhy: bi('Remember locking говорит о воспоминании, о том, что уже было, а Эмма напоминает о деле на вечер. Нужно remember to lock, «не забудь запереть».', 'Remember locking is a memory of what was done, but Emma is reminding Priya of a task for tonight: remember to lock.'),
    place: bi('Сначала нужно вспомнить, а запереть дверь Прия должна потом, вечером. Действие впереди, это дело, которое нельзя забыть, поэтому оно встаёт справа от отметки.', 'First you remember, then you lock the door, later tonight. The action is ahead, a task not to forget, so it stands to the right of the marker.'),
    form_: bi('Действие впереди, поэтому стоит to: remember to lock, «не забудь запереть».', 'The action is ahead, so it takes to: remember to lock.') }),
  P({ id: 'forget-ing', set: 'both', verb: 'forget', form: 'ing', when: 'before', ctx: 'Omar saw the sea for the first time when he was six. He still thinks about that day.', before: 'Omar will never forget', after: 'the sea for the first time.', base: 'see', filled: 'seeing',
    wrong: 'Omar will never forget to see the sea for the first time.', wrongWhy: bi('Forget to see значит «забыть увидеть», то есть не сделать дела, а Омар говорит о воспоминании. Нужно never forget seeing.', 'Forget to see means not doing a task, but Omar is talking about a memory: never forget seeing.'),
    place: bi('Омар увидел море давно, в шесть лет, а не забудет этого никогда. Действие было раньше, поэтому оно стоит слева от отметки.', 'Omar saw the sea long ago, at six, and he will never forget it. The action came first, so it stands to the left of the marker.'),
    form_: bi('Это воспоминание о том, что было, поэтому стоит -ing: never forget seeing. Так почти всегда говорят с never: I’ll never forget seeing…', 'This is a memory, so it takes -ing: never forget seeing. It is almost always said with never: I’ll never forget seeing…') }),
  P({ id: 'forget-to', set: 'both', verb: 'forget', form: 'to', when: 'ahead', ctx: 'Mrs Okafor had to book a room for Monday’s meeting. On Friday she realised she hadn’t.', before: 'Mrs Okafor forgot', after: 'the room.', base: 'book', filled: 'to book',
    wrong: 'Mrs Okafor forgot booking the room.', wrongWhy: bi('Forgot booking значит «забыла, что бронировала», то есть дело было сделано, но выпало из памяти. Чтобы сказать, что дело не сделано, нужно forgot to book.', 'Forgot booking means that she booked the room and then forgot that she had. To say that the task was not done, use forgot to book.'),
    place: bi('Госпожа Окафор должна была вспомнить о переговорной, а потом забронировать её, но забыла, и бронирования не случилось. Несделанное дело осталось впереди, поэтому действие встаёт справа от отметки.', 'The booking should have come after she thought of it, but she forgot, so it never happened. The action is ahead, so it stands to the right of the marker.'),
    form_: bi('Дело осталось впереди и не сделано, поэтому стоит to: forgot to book, «забыла забронировать».', 'The task stayed ahead and was not done, so it takes to: forgot to book.') }),
  P({ id: 'try-ing', set: 'both', verb: 'try', form: 'ing', when: 'same', ctx: 'The laptop is very slow. George is not sure what will help.', before: '“Try', after: 'it,” says George.', base: 'restart', filled: 'restarting',
    wrong: '“Try to restart it,” says George.', wrongWhy: bi('Try to restart значит «постарайтесь перезагрузить», как будто перезагрузить трудно. Джордж предлагает проверить, поможет ли перезагрузка, а для этого нужно try restarting.', 'Try to restart means “make an effort to restart”, as if restarting were hard. George suggests restarting it to see whether it helps, which is try restarting.'),
    place: bi('Перезагрузить ноутбук нетрудно: Джордж предлагает сделать это и посмотреть, поможет ли. Действие делают сразу, как опыт, поэтому оно стоит на отметке.', 'Restarting is easy: George suggests doing it and seeing whether it helps. The action is done at once, as an experiment, so it sits on the marker.'),
    form_: bi('Это опыт, само действие, поэтому стоит -ing: try restarting, «попробуй перезагрузить и посмотри».', 'This is an experiment, the action itself, so it takes -ing: try restarting.') }),
  P({ id: 'try-to', set: 'both', verb: 'try', form: 'to', when: 'ahead', ctx: 'The window in the meeting room is stuck. Emma pushes it hard, but it does not move.', before: 'Emma tried', after: 'the window, but it was stuck.', base: 'open', filled: 'to open',
    wrong: 'Emma tried opening the window, but it was stuck.', wrongWhy: bi('Try opening значит «открыть на пробу, чтобы посмотреть, поможет ли», а окно так и не открылось. Когда цель трудная и её не достигли, говорят tried to open.', 'Tried opening means opening it as an experiment, to see whether it helps, but the window never opened. For a hard goal that was not reached, use tried to open.'),
    place: bi('Эмма изо всех сил толкала окно, а открыть его так и не получилось. Открытое окно осталось целью впереди, поэтому действие встаёт справа от отметки.', 'Emma pushed hard, but the window never opened. The open window stayed a goal ahead, so the action stands to the right of the marker.'),
    form_: bi('Действие — трудная цель впереди, поэтому стоит to: tried to open, «пыталась открыть».', 'The action is a hard goal ahead, so it takes to: tried to open.') }),

  // ── A second person does the action: make, let, want, ask ────────────────────
  P({ id: 'make', set: 'object', verb: 'make', form: 'bare', who: ['Mrs Okafor', 'Emma'], ctx: 'Emma did not want to practise her presentation again, but Mrs Okafor insisted.', before: 'Mrs Okafor made me', after: 'it three times.', base: 'practise', filled: 'practise',
    wrong: 'Mrs Okafor made me to practise it three times.', wrongWhy: bi('После make с человеком to не ставят: made me practise. По-русски мы говорим «заставила меня отрепетировать», и рука сама тянется поставить to, но make его не берёт. Сравните force: тот же смысл, но forced me to practise.', 'After make with a person there is no to: made me practise. Compare force, which means much the same but takes to: forced me to practise.'),
    place: bi('Здесь действуют два человека: госпожа Окафор заставляет, а репетирует сама Эмма, которая об этом рассказывает. Репетиция идёт после приказа, но линия времени здесь форму не решает: решает сам главный глагол.', 'Two people act here: Mrs Okafor makes, and Emma, who tells the story, practises. The practising comes after the order, but here the time line does not decide the form: the main verb does.'),
    form_: bi('Make и let — особые глаголы: они сцепляют человека прямо с действием, без to и без -ing, как в let’s go: made me practise. Глаголы с близким смыслом, force и allow, берут to, поэтому make и let приходится запомнить отдельно. Help бывает и с to, и без него.', 'Make and let are special: they join the person straight to the action, with no to and no -ing, as in let’s go: made me practise. Verbs with a similar meaning, force and allow, take to, so make and let have to be learnt on their own. Help can go either way.') }),
  P({ id: 'let', set: 'object', verb: 'let', form: 'bare', who: ['Mrs Okafor', 'Tom'], ctx: 'Tom needed a computer to book the meeting room, and Mrs Okafor said yes.', before: 'She let him', after: 'her laptop.', base: 'use', filled: 'use',
    wrong: 'She let him to use her laptop.', wrongWhy: bi('После let с человеком to не ставят: let him use. Allow значит то же, но берёт to: allowed him to use.', 'After let with a person there is no to: let him use. Allow means the same but takes to: allowed him to use.'),
    place: bi('Разрешает госпожа Окафор, а ноутбуком пользуется Том. Let открывает Тому дорогу к действию, и стрелка показывает, что выбор за ним.', 'Mrs Okafor says yes, and Tom uses the laptop. Let opens the way to the action, and the arrow shows that the choice is Tom’s.'),
    form_: bi('Let, как и make, сцепляет человека прямо с действием: let him use. То же в let’s: Let’s go. Allow значит то же самое, но берёт to: allowed him to use.', 'Like make, let joins the person straight to the action: let him use. The same in let’s: Let’s go. Allow means the same but takes to: allowed him to use.') }),
  P({ id: 'want-you', set: 'object', verb: 'want', form: 'to', who: ['Priya', 'Emma'], ctx: 'Priya has signed up for a Spanish class and would like Emma to join her.', before: 'Priya wants Emma', after: 'the class.', base: 'join', filled: 'to join',
    wrong: 'Priya wants that Emma joins the class.', wrongFill: 'that … joins', wrongWhy: bi('По-русски мы говорим «хочет, чтобы Эмма пошла», и рука пишет want that. По-английски после want идёт человек, потом to и глагол: wants Emma to join.', 'Want does not take that + a sentence: wants Emma to join.'),
    place: bi('Хочет Прия, а пойти на курс должна Эмма, и это будет потом. Want смотрит вперёд и на другого человека.', 'Priya wants, and Emma is the one to join, later. Want looks ahead, at the other person.'),
    form_: bi('После want и человека стоит to и начальная форма: wants Emma to join. Так же строятся ask, tell, would like, allow и remind.', 'After want and the person comes to and the base verb: wants Emma to join. Ask, tell, would like, allow and remind work the same way.') }),
  P({ id: 'ask', set: 'object', verb: 'ask', form: 'to', who: ['Tom', 'Priya'], ctx: 'Tom eats too many biscuits. He has an idea.', before: 'Tom asked Priya', after: 'the biscuit tin.', base: 'hide', filled: 'to hide',
    wrong: 'Tom asked Priya hide the biscuit tin.', wrongWhy: bi('После ask и человека нужно to: asked Priya to hide. Без to обходятся только make и let, а help бывает и так, и так.', 'After ask and the person, to is needed: asked Priya to hide. Only make and let do without it; help can go either way.'),
    place: bi('Просит Том, а прятать банку будет Прия, после просьбы. Ask смотрит вперёд, на чужое действие.', 'Tom asks, and Priya will hide the tin after that. Ask looks ahead, at someone else’s action.'),
    form_: bi('После ask и человека стоит to и начальная форма: asked Priya to hide.', 'After ask and the person comes to and the base verb: asked Priya to hide.') }),

  // ── After a preposition: the -ing form ────────────────────────────────────────
  P({ id: 'interested', set: 'prep', verb: 'interested in', form: 'ing', noun: 'music', ctx: 'Priya likes the idea of speaking Spanish one day.', before: 'Priya is interested in', after: 'Spanish.', base: 'learn', filled: 'learning',
    wrong: 'Priya is interested in learn Spanish.', wrongWhy: bi('После предлога in начальная форма не ставится: interested in learning.', 'A bare verb cannot follow the preposition in: interested in learning.'),
    place: bi('После предлога in обычно стоит существительное: interested in music. Глагол встаёт на то же место, и предлог ждёт от него того же, что от существительного.', 'After in there is usually a noun: interested in music. The verb takes the same place, so it has to work like a noun too.'),
    form_: bi('Форма на -ing делает из глагола название действия, и оно встаёт на место существительного: interested in learning.', 'The -ing form turns the verb into the name of an action, which fits where a noun stands: interested in learning.') }),
  P({ id: 'forward', set: 'prep', verb: 'look forward to', form: 'ing', noun: 'the weekend', ctx: 'Omar’s evening class starts in January, and he can’t wait.', before: 'Omar is looking forward to', after: 'the class.', base: 'start', filled: 'starting',
    wrong: 'Omar is looking forward to start the class.', wrongWhy: bi('To в look forward to — предлог, как в look forward to the weekend, а не частица перед глаголом. Поэтому нужно looking forward to starting.', 'The to of look forward to is a preposition, as in look forward to the weekend, not the to of an infinitive: looking forward to starting.'),
    place: bi('После look forward to может стоять существительное: looking forward to the weekend. Значит, to здесь предлог, и глагол встаёт на место существительного.', 'A noun can follow look forward to: looking forward to the weekend. So to here is a preposition, and the verb takes the place of a noun.'),
    form_: bi('На месте существительного глагол получает -ing, даже после to: looking forward to starting.', 'In the place of a noun the verb takes -ing, even after to: looking forward to starting.') }),
  P({ id: 'before', set: 'prep', verb: 'before', form: 'ing', noun: 'lunch', ctx: 'Emma wrote her plans on a card at the end of the day, and then she went home.', before: 'Before', after: 'home, Emma wrote her plans on a card.', base: 'go', filled: 'going',
    wrong: 'Before go home, Emma wrote her plans on a card.', wrongWhy: bi('После before глагол не стоит в начальной форме: before going или before she went.', 'A bare verb cannot follow before: before going, or before she went.'),
    place: bi('После before может стоять существительное: before lunch. Глагол без подлежащего встаёт на то же место.', 'A noun can follow before: before lunch. A verb with no subject takes the same place.'),
    form_: bi('На месте существительного глагол получает -ing: before going home. Так же after, without и instead of.', 'In the place of a noun the verb takes -ing: before going home. After, without and instead of work the same way.') }),
  P({ id: 'instead', set: 'prep', verb: 'instead of', form: 'ing', noun: 'the bus', ctx: 'It was a sunny day, so Emma and Tom walked to the restaurant. Usually they take the bus.', before: 'They walked instead of', after: 'the bus.', base: 'take', filled: 'taking',
    wrong: 'They walked instead of take the bus.', wrongWhy: bi('После instead of начальная форма не ставится: instead of taking.', 'A bare verb cannot follow instead of: instead of taking.'),
    place: bi('После instead of может стоять существительное: instead of the bus. Глагол встаёт на то же место.', 'A noun can follow instead of: instead of the bus. The verb takes the same place.'),
    form_: bi('На месте существительного глагол получает -ing: instead of taking.', 'In the place of a noun the verb takes -ing: instead of taking.') }),
];

export const aimById = (id: string): AimPattern => AIM.find((x) => x.id === id) ?? AIM[0];

/** The pattern a set of parameters shows. */
export function aimPattern(p: Params): AimPattern {
  const set = String(p.set ?? 'basic') as AimSet;
  if (set === 'both') return aimById(`${String(p.verbBoth ?? 'remember')}-${String(p.meaning ?? 'ing')}`);
  if (set === 'object') return aimById(String(p.verbObject ?? 'make'));
  if (set === 'prep') return aimById(String(p.verbPrep ?? 'interested'));
  return aimById(String(p.verbBasic ?? 'enjoy'));
}

/** The finished sentence of a pattern. */
export const aimSentence = (x: AimPattern): string => `${x.before} ${x.filled} ${x.after}`;

/** The second verb as the wrong sentence has it (to organise for organising). */
export function aimWrongFill(x: AimPattern): string {
  if (x.wrongFill) return x.wrongFill;
  if (x.wrong.startsWith(x.before) && x.wrong.endsWith(x.after)) return x.wrong.slice(x.before.length, x.wrong.length - x.after.length).trim();
  return x.filled;
}

export interface AState { id: string; stage: 'setup' | 'place' | 'form' | 'done'; text: string; broken?: boolean }

const q = (s: string) => `«${s}»`;
const FORM_LABEL: Record<AimForm, Bi> = { ing: bi('-ing', '-ing'), to: bi('to', 'to'), bare: bi('без to', 'no to') };

export function runAim(p: Params, broken: Set<string>): Frame<AState>[] {
  const x = aimPattern(p);
  const gap = `${x.before} ___ ${x.after}`;
  const st = (stage: AState['stage'], text: string, extra: Partial<AState> = {}): AState => ({ id: x.id, stage, text, ...extra });
  const setup: Bi = x.set === 'object'
    ? bi(`В предложении ${q(gap)} два действия и два человека: ${x.who![0]} делает одно, а ${x.who![1]} другое. Второе действие, ${x.base}, пока ждёт внизу. Сначала посмотрим, кто его делает, а потом узнаем, какую форму оно получит.`, `The sentence “${gap}” has two actions and two people: ${x.who![0]} does one, ${x.who![1]} the other. The second action, ${x.base}, is waiting below. First see who does it, then which form it takes.`)
    : x.set === 'prep'
      ? bi(`В предложении ${q(gap)} после ${x.verb} должно встать действие ${x.base}. Обычно на этом месте стоит существительное, например ${x.noun}, и оно уже лежит в гнезде. Посмотрим, что будет, когда на его место придёт глагол.`, `In “${gap}” the action ${x.base} has to follow ${x.verb}. Usually a noun stands there, such as ${x.noun}, and it is in the slot now. Watch what happens when a verb comes to take its place.`)
      : bi(`Ситуация: ${q(x.ctx)} В предложении ${q(gap)} главный глагол ${x.verb} стоит на линии времени отметкой, а второе действие, ${x.base}, ждёт внизу. Его форма зависит от того, где оно окажется на линии: до отметки, на ней или после.`, `The situation: “${x.ctx}” In “${gap}” the main verb ${x.verb} is a marker on the time line, and the second action, ${x.base}, is waiting below. Its form depends on where it lands on the line: before the marker, on it or after it.`);
  const frames: Frame<AState>[] = [{ id: 'setup', focus: x.set === 'prep' ? 'slot' : 'verb', caption: setup, state: st('setup', gap) }];
  frames.push({ id: 'place', focus: 'action', caption: x.place, state: st('place', gap) });
  if (broken.has('swap')) {
    frames.push({ id: 'b-swap', focus: 'sentence', caption: x.wrongWhy, state: st('done', x.wrong, { broken: true }), stop: { tool: x.wrong, note: bi(`Верно: ${q(aimSentence(x))}`, `Right: “${aimSentence(x)}”`) } });
    return frames;
  }
  frames.push({ id: 'form', focus: 'coupler', caption: x.form_, state: st('form', aimSentence(x)) });
  const rule = (person: string, verb: string) => x.form === 'bare' ? `${x.verb} + ${person} + ${verb}` : x.set === 'object' ? `${x.verb} + ${person} + to + ${verb}` : x.form === 'to' ? `${x.verb} + to + ${verb}` : `${x.verb} + ${verb}-ing`;
  frames.push({ id: 'done', focus: 'stamp', caption: bi(`Предложение готово: ${q(aimSentence(x))} Форму второго глагола задал главный глагол, а коротко правило записывается так: ${rule('человек', 'глагол')}.`, `The sentence is ready: “${aimSentence(x)}” The main verb set the form of the second verb, and the rule in short is: ${rule('person', 'verb')}.`), state: st('done', aimSentence(x)) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'verbBasic', label: bi('Главный глагол', 'The main verb'), kind: 'choice', default: 'enjoy', when: (p) => (p.set ?? 'basic') === 'basic', options: [
    { id: 'enjoy', label: bi('enjoy: нравится делать', 'enjoy') },
    { id: 'finish', label: bi('finish: закончить', 'finish') },
    { id: 'avoid', label: bi('avoid: избегать', 'avoid') },
    { id: 'want', label: bi('want: хотеть', 'want') },
    { id: 'decide', label: bi('decide: решить', 'decide') },
    { id: 'hope', label: bi('hope: надеяться', 'hope') },
  ] },
  { id: 'verbBoth', label: bi('Глагол с двумя формами', 'A verb with two forms'), kind: 'choice', default: 'remember', when: (p) => p.set === 'both', options: [
    { id: 'remember', label: bi('remember: помнить, не забыть', 'remember') },
    { id: 'forget', label: bi('forget: забыть', 'forget') },
    { id: 'stop', label: bi('stop: перестать, остановиться', 'stop') },
    { id: 'try', label: bi('try: попробовать, постараться', 'try') },
  ] },
  { id: 'meaning', label: bi('Ситуация', 'The situation'), kind: 'choice', default: 'ing', when: (p) => p.set === 'both', options: [
    { id: 'ing', label: bi('первая', 'the first') },
    { id: 'to', label: bi('вторая', 'the second') },
  ] },
  { id: 'verbObject', label: bi('Главный глагол', 'The main verb'), kind: 'choice', default: 'make', when: (p) => p.set === 'object', options: [
    { id: 'make', label: bi('make: заставить', 'make') },
    { id: 'let', label: bi('let: разрешить', 'let') },
    { id: 'want-you', label: bi('want: хотеть, чтобы кто-то сделал', 'want someone to') },
    { id: 'ask', label: bi('ask: попросить', 'ask') },
  ] },
  { id: 'verbPrep', label: bi('Предлог', 'The preposition'), kind: 'choice', default: 'interested', when: (p) => p.set === 'prep', options: [
    { id: 'interested', label: bi('interested in', 'interested in') },
    { id: 'forward', label: bi('look forward to', 'look forward to') },
    { id: 'before', label: bi('before', 'before') },
    { id: 'instead', label: bi('instead of', 'instead of') },
  ] },
];

const FORMS = [
  { id: 'ing', text: bi('глагол с -ing: organising', 'the verb with -ing: organising') },
  { id: 'to', text: bi('to и глагол: to organise', 'to + the verb: to organise') },
  { id: 'bare', text: bi('глагол без to: organise', 'the verb without to: organise') },
];

const WHEN_OPTIONS = [
  { id: 'before', text: bi('слева: оно было раньше, это воспоминание', 'on the left: it happened before, a memory') },
  { id: 'same', text: bi('на отметке: это само действие, которое идёт, кончается или пробуется', 'on the marker: the action itself, going on, ending or being tried') },
  { id: 'ahead', text: bi('справа: оно впереди, это цель или дело', 'on the right: it is ahead, a goal or a task') },
];

/**
 * One prediction per pattern, so a learner who switches the verb or the
 * situation is asked again and the hardest verbs of the lesson (stop,
 * forget, try) are not left without a question (review round of 25.12.2026).
 */
const asks: Ask[] = AIM.map((x): Ask => (x.set === 'basic' || x.set === 'both'
  ? {
    id: `when-${x.id}`,
    prompt: bi('Где на линии времени окажется второе действие по сравнению с главным глаголом?', 'Where on the time line will the second action land, compared with the main verb?'),
    // A memory appears only in the lesson about remember and forget.
    options: x.set === 'basic' ? WHEN_OPTIONS.filter((o) => o.id !== 'before') : WHEN_OPTIONS,
    trigger: (c, p) => c.kind === 'frame' && c.id === 'place' && aimPattern(p).id === x.id,
    resolve: () => x.when ?? 'same',
    why: bi('Глаголы, которые говорят о самом действии, ставят его на отметку: им наслаждаются (enjoy), его заканчивают (finish), его избегают, потому что знают по опыту (avoid), его прекращают (stop doing) или пробуют, чтобы посмотреть, что выйдет (try doing). Воспоминание (remember doing, forget doing) стоит слева, а цель или дело (want, decide, hope, remember to, forget to, stop to, try to) справа.', 'Verbs about the action itself put it on the marker: you enjoy it, finish it, keep away from it because you know it (avoid), end it (stop doing) or try it to see what happens (try doing). A memory (remember doing, forget doing) stands on the left, a goal or a task (want, decide, hope, remember to, forget to, stop to, try to) on the right.'),
  }
  : {
    id: `form-${x.id}`,
    prompt: bi('Какую форму получит второй глагол?', 'Which form will the second verb take?'),
    options: FORMS,
    trigger: (c, p) => c.kind === 'frame' && c.id === 'form' && aimPattern(p).id === x.id,
    resolve: () => x.form,
    why: bi('Make и let с человеком сцепляют его прямо с глаголом без to, после want, ask, tell и would like с человеком нужно to, а после предлога, даже после to в look forward to, глагол получает -ing.', 'Make and let join the person straight to the verb with no to; want, ask, tell and would like with a person take to; and after a preposition, even the to of look forward to, the verb takes -ing.'),
  }));

const cards: Scene<AState>['cards'] = {
  ctx: { title: bi('Ситуация', 'The situation'), what: bi('Ситуация говорит, что на самом деле происходит: когда случилось второе действие и кто его делает. От этого зависит форма второго глагола.', 'The situation says what really happens: when the second action takes place and who does it. The form of the second verb depends on that.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Ситуацию выбирают поля над схемой: главный глагол и, где оно есть, поле «Ситуация».', 'The switches above the diagram: the main verb and, where there is one, the situation switch.') },
  verb: { title: bi('Главный глагол', 'The main verb'), what: bi('Отметка на линии времени показывает момент главного глагола: когда Том получает удовольствие, Эмма вспоминает или Прия решает. Слева от отметки прошлое, справа будущее.', 'The marker on the time line is the moment of the main verb: when Tom enjoys, Emma remembers or Priya decides. Left of it is the past, right of it the future.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Главный глагол выбирают в поле над схемой.', 'You choose the main verb in the switch above the diagram.') },
  action: { title: bi('Второе действие', 'The second action'), what: bi('Второе действие ждёт внизу в начальной форме, а потом улетает на своё место: на отметку, если это само действие, влево, если это воспоминание, и вправо, если это цель или дело. Когда действие делает другой человек, оно встаёт под этим человеком.', 'The second action waits below in its base form, then flies to its place: onto the marker if it is the action itself, to the left if it is a memory, to the right if it is a goal or a task. When another person does it, it stands under that person.'), whoLabel: bi('Что решает его место', 'What decides its place'), who: bi('Место второго действия определяют смысл главного глагола и ситуация.', 'The meaning of the main verb and the situation decide where it goes.') },
  coupler: { title: bi('Сцепка', 'The link'), what: bi('Сцепка показывает, какой формой второй глагол цепляется к главному: -ing, to или глагол без to.', 'The link shows how the second verb hooks onto the main one: -ing, to, or the bare verb with no to.'), whoLabel: bi('Что её выбирает', 'What chooses it'), who: bi('Главный глагол: каждый берёт свою сцепку, а remember, forget, stop и try берут разные сцепки для разного смысла.', 'The main verb: each takes its own link, and remember, forget, stop and try take different links for different meanings.') },
  people: { title: bi('Кто действует', 'Who acts'), what: bi('Слева тот, кто заставляет, разрешает, хочет или просит, справа тот, кто делает второе действие. Стрелка между ними подписана тем, что делает первый человек.', 'On the left is the person who makes, lets, wants or asks; on the right, the person who does the second action. The arrow between them is labelled with what the first person does.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Людей и подпись на стрелке задаёт главный глагол, выбранный в поле над схемой.', 'The main verb chosen above the diagram sets the people and the label on the arrow.') },
  slot: { title: bi('Место после предлога', 'The place after a preposition'), what: bi('После предлога стоит существительное: interested in music, before lunch. Глагол может встать на это место только в форме на -ing, которая называет действие, как существительное называет предмет.', 'After a preposition there is a noun: interested in music, before lunch. A verb can take that place only in its -ing form, which names an action as a noun names a thing.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Предлог выбирают в поле над схемой.', 'You choose the preposition in the switch above the diagram.') },
  sentence: { title: bi('Предложение', 'The sentence'), what: bi('Предложение собирается по мере того, как второе действие находит место и форму. Красная рамка означает ошибку или смысл, который не подходит к ситуации.', 'The sentence comes together as the second action finds its place and form. A red frame marks a mistake, or a meaning that does not fit the situation.'), whoLabel: bi('Как оно построено', 'How it is built'), who: bi('Сначала идёт главный глагол, а за ним второй глагол в нужной форме.', 'The main verb comes first, then the second verb in the right form.') },
  stamp: { title: bi('Правило', 'The rule'), what: bi('Печать называет правило главного глагола коротко, так, как его удобно запомнить.', 'The stamp names the rule of the main verb briefly, in a form that is easy to remember.'), whoLabel: bi('Что её задаёт', 'What sets it'), who: bi('Печать задают главный глагол и место второго действия.', 'The main verb and the place of the second action set it.') },
};

const WHEN_X = (narrow: boolean): Record<AimWhen, number> => (narrow ? { before: 8, same: 137, ahead: 266 } : { before: 110, same: 325, ahead: 540 });

export const aimScene: Scene<AState> = {
  id: 'en-b1.x.aim',
  title: bi('Куда смотрит второй глагол', 'Where the second verb points'),
  summary: bi('Вверху написана ситуация, а под ней проведена линия времени. Отметка на линии обозначает момент главного глагола: слева от неё прошлое, справа будущее. Второе действие ждёт внизу и улетает на своё место, а сцепка под отметкой показывает, какую форму оно получило: -ing или to. В части о make, let, want и ask вместо линии стоят два человека и стрелка между ними, а в части о предлогах — гнездо, в котором обычно стоит существительное. Бледные элементы ещё не участвуют в разборе, а красная рамка отмечает ошибку.', 'At the top is the situation, below it a time line: its marker is the moment of the main verb, the past is on the left and the future on the right. The second action waits below and flies to its place, and the link under the marker shows its form: -ing or to. In the part about make, let, want and ask the line gives way to two people with an arrow between them, and in the part about prepositions to a slot where a noun usually stands. Faded things are not in play yet; a red frame marks a mistake.'),
  knobs,
  breaks: [
    { id: 'swap', label: bi('Взять для второго глагола другую форму', 'Give the second verb the other form') },
  ],
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Что здесь не так', 'What goes wrong'),
  asks,
  cards,
  compactPhone: true,
  size: (narrow) => (narrow ? { w: 390, h: 640 } : { w: 800, h: 380 }),
  run: runAim,
  objects(f, v) {
    const st = f.state;
    const x = aimById(st.id);
    const out: Obj[] = [];
    const n = v.narrow;
    const W = n ? 390 : 800;
    const ctx = n ? { x: 10, y: 46, w: 370, h: 92 } : { x: 20, y: 46, w: 760, h: 50 };
    out.push({ key: 'ctx', kind: 'box', ...ctx, label: t(bi('Ситуация', 'The situation')), sub: x.ctx, card: 'ctx', props: { fam: 'neutral' } });
    const cw = n ? 116 : 150, ch = n ? 40 : 34;
    const wait = n ? { x: 137, y: 300 } : { x: 325, y: 246 };
    const placed = st.stage !== 'setup';
    const formed = st.stage === 'form' || st.stage === 'done';
    const label = st.broken ? aimWrongFill(x) : formed ? x.filled : x.base;
    if (x.set === 'basic' || x.set === 'both') {
      const ly = n ? 210 : 160;
      const mx = n ? 195 : 400;
      out.push({ key: 'axis', kind: 'line', card: 'verb', props: { pa: [n ? 14 : 40, ly], pb: [n ? 376 : 760, ly] } });
      out.push({ key: 'past', kind: 'text', x: n ? 14 : 40, y: ly + 8, w: 90, label: t(bi('← раньше', '← before')), card: 'verb', state: 'muted', props: { size: 'small' } });
      out.push({ key: 'future', kind: 'text', x: n ? 286 : 670, y: ly + 8, w: 90, label: t(bi('позже →', 'later →')), card: 'verb', state: 'muted', props: { size: 'small', anchor: 'end' } });
      out.push({ key: 'verb', kind: 'marker', x: mx, y: ly - 40, h: 60, label: x.verb, card: 'verb' });
      // The wrong form of a two-form verb lands on the other side: the meaning moves with the form.
      const when: AimWhen = st.broken && x.set === 'both' ? (x.when === 'ahead' ? (x.id.startsWith('remember') || x.id.startsWith('forget') ? 'before' : 'same') : 'ahead') : x.when ?? 'same';
      const at = placed ? { x: WHEN_X(n)[when], y: n ? 150 : 104 } : wait;
      out.push({ key: 'action', kind: 'chip', ...at, w: cw, h: ch, label: label, state: st.broken ? 'err' : placed ? undefined : 'off', card: 'action', props: { fam: placed ? 'flow' : 'neutral' }, cls: placed ? undefined : 'sc-off' });
      if (formed || st.broken) out.push({ key: 'coupler', kind: 'chip', x: mx - 40, y: n ? 262 : 206, w: 80, h: 26, label: t(st.broken ? FORM_LABEL[x.form === 'ing' ? 'to' : 'ing'] : FORM_LABEL[x.form]), state: st.broken ? 'err' : undefined, card: 'coupler', props: { fam: 'store' } });
    } else if (x.set === 'object') {
      const by = n ? 160 : 112;
      const bw = n ? 150 : 200;
      const left = n ? 10 : 40, right = n ? 230 : 330;
      out.push({ key: 'doer', kind: 'box', x: left, y: by, w: bw, h: 50, label: x.who![0], sub: x.verb, card: 'people', props: { fam: 'store' } });
      out.push({ key: 'person', kind: 'box', x: right, y: by, w: bw, h: 50, label: x.who![1], sub: t(bi('делает второе действие', 'does the second action')), card: 'people', props: { fam: 'store' }, state: placed ? undefined : 'off' });
      if (placed) out.push({ key: 'push', kind: 'line', card: 'people', props: { pa: [left + bw, by + 25], pb: [right, by + 25] } });
      if (placed) out.push({ key: 'push-label', kind: 'text', x: left + bw + 4, y: by - 16, w: right - left - bw - 8, label: x.id === 'make' ? 'makes' : x.id === 'let' ? 'lets' : x.id === 'ask' ? 'asks' : 'wants', card: 'people', state: 'muted', props: { size: 'small', mono: true } });
      const at = placed ? (n ? { x: right + 17, y: by + 64 } : { x: right + bw + 40, y: by + 8 }) : wait;
      out.push({ key: 'action', kind: 'chip', ...at, w: cw, h: ch, label, state: st.broken ? 'err' : placed ? undefined : 'off', card: 'action', props: { fam: placed ? 'flow' : 'neutral' }, cls: placed ? undefined : 'sc-off' });
      if (formed || st.broken) out.push({ key: 'coupler', kind: 'chip', x: n ? right + 35 : right + bw + 75, y: n ? by + 112 : by + 52, w: 80, h: 26, label: t(st.broken ? (x.form === 'bare' ? FORM_LABEL.to : FORM_LABEL.bare) : FORM_LABEL[x.form]), state: st.broken ? 'err' : undefined, card: 'coupler', props: { fam: 'store' } });
    } else {
      const by = n ? 160 : 112;
      const bx = n ? 10 : 160, bw = n ? 370 : 480;
      out.push({ key: 'prep', kind: 'box', x: bx, y: by, w: bw, h: 64, label: `${x.verb} ___`, card: 'slot', props: { fam: 'store' } });
      const slot = { x: bx + bw - cw - 14, y: by + 22 };
      // The noun leaves the slot when the verb comes; the verb fits only once it has its -ing.
      if (!placed) out.push({ key: 'noun', kind: 'chip', ...slot, w: cw, h: ch, label: x.noun!, card: 'slot', props: { fam: 'neutral' } });
      const at = formed || st.broken ? slot : placed ? { x: slot.x, y: by + 78 } : wait;
      out.push({ key: 'action', kind: 'chip', ...at, w: cw, h: ch, label, state: st.broken ? 'err' : placed ? (formed ? undefined : 'warn') : 'off', card: 'action', props: { fam: placed ? 'flow' : 'neutral' }, cls: placed ? undefined : 'sc-off' });
      if (formed || st.broken) out.push({ key: 'coupler', kind: 'chip', x: bx + 14, y: by + 26, w: 80, h: 26, label: st.broken ? t(bi('без to', 'bare')) : '-ing', state: st.broken ? 'err' : undefined, card: 'coupler', props: { fam: 'store' } });
    }
    const sy = n ? 350 : 290;
    out.push({ key: 'sentence', kind: 'chip', x: n ? 10 : 20, y: sy, w: n ? 370 : 760, h: n ? 64 : 44, label: wrapText(st.text, n ? 44 : 92).join('\n'), state: st.broken ? 'err' : st.stage === 'done' ? undefined : 'warn', card: 'sentence', props: { fam: 'flow' }, from: formed ? 'action' : undefined });
    if (st.stage === 'done') {
      out.push({ key: 'stamp', kind: 'stamp', x: 20, y: 8, w: n ? 300 : 360, h: 32, label: st.broken ? t(x.set === 'both' ? bi('ДРУГАЯ ФОРМА — ДРУГОЙ СМЫСЛ', 'THE OTHER FORM, ANOTHER MEANING') : bi('ДРУГАЯ ФОРМА — ОШИБКА', 'THE WRONG FORM')) : `${x.verb.toUpperCase()} + ${x.form === 'ing' ? '-ING' : x.form === 'to' ? 'TO' : t(bi('ГЛАГОЛ БЕЗ TO', 'VERB, NO TO'))}`, state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'sentence' });
      if (!st.broken) out.push({ key: 'form', kind: 'text', card: 'sentence', x: n ? 10 : 20, y: sy + (n ? 74 : 54), w: W - 40, label: t(x.form === 'ing' ? (x.set === 'prep' ? bi('предлог + глагол с -ing', 'preposition + verb-ing') : x.when === 'before' ? bi('глагол + -ing: воспоминание о том, что было', 'verb + -ing: a memory of what happened') : bi('глагол + -ing: само действие', 'verb + -ing: the action itself')) : x.form === 'to' ? (x.set === 'object' ? bi('глагол + человек + to + глагол', 'verb + person + to + verb') : bi('глагол + to + глагол: цель или дело впереди', 'verb + to + verb: a goal or a task ahead')) : bi('make / let + человек + глагол без to', 'make / let + person + verb, no to')), state: 'muted', props: { size: 'small', mono: true, wrap: n ? 52 : 100 } });
    }
    return out;
  },
};

export const aimExplainer: ExplainerReg = {
  id: aimScene.id,
  title: aimScene.title,
  block: 'en-b1',
  summary: aimScene.summary,
  mount: (el, ctx) => mountScene(aimScene, el, ctx),
};
