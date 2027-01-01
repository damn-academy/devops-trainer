// arch.m01.relay — «Ключ, которым управляет ключ» (lesson
// arch.bits-and-switches). One battery feeds a plus rail at the top and a
// minus rail at the bottom. The button joins the plus rail to the coil of
// relay 1; the coil becomes a magnet and pulls the contact of relay 1 shut;
// that contact joins the plus rail to the coil of relay 2, whose contact
// lights the lamp. Each relay takes its current from the rail, not from the
// switch before it, so the signal is full again after every relay. The
// break «long wire» leaves only 2 V of the 5 V on the wire to relay 2, below
// the 3.5 V that pulls its contact in the model, and the lamp stays dark.
// The numbers are the model's: real relays have their own pull-in voltages
// in their data sheets.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import '../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../deep/explainers/kit';
import './kinds';

/** The model's numbers: the battery, what a long wire leaves, and the voltage that pulls a relay's contact in. */
export const RELAY = { supply: 5, long: 2, pullIn: 3.5 };

export interface RState {
  button: boolean;
  coil1: boolean;
  contact1: boolean;
  coil2: boolean;
  contact2: boolean;
  lamp: boolean;
  long: boolean;
}

const OFF: RState = { button: false, coil1: false, contact1: false, coil2: false, contact2: false, lamp: false, long: false };

export function relayRun(p: Params, broken: Set<string>): Frame<RState>[] {
  const long = broken.has('long');
  if (p.button === false)
    return [{
      id: 'released',
      caption: bi(
        'Кнопка отпущена, поэтому ток через катушку первого реле не идёт. Катушка перестала быть магнитом, пружина разомкнула контакт первого реле, второе реле тоже отпустило свой контакт, и лампа погасла.',
        'The button is released, so no current flows through the coil of relay 1. The coil is no longer a magnet, a spring has opened the contact of relay 1, relay 2 has let go of its contact too, and the lamp has gone out.',
      ),
      focus: 'button',
      state: { ...OFF, long },
    }];
  const s1: RState = { ...OFF, long };
  const frames: Frame<RState>[] = [
    { id: 'idle', caption: bi('На схеме одна батарея, два реле и лампа. Верхний провод подключён к плюсу батареи, нижний к минусу, и пока кнопка не нажата, ток нигде не идёт.', 'The circuit has one battery, two relays and a lamp. The top wire is connected to the battery’s plus and the bottom one to its minus, and while the button is not pressed, no current flows anywhere.'), focus: 'battery', state: s1 },
    { id: 'press', caption: bi('Кнопку нажали, и она соединила верхний провод с катушкой первого реле. Ток пошёл от плюса через кнопку и катушку к минусу.', 'The button has been pressed and has joined the top wire to the coil of relay 1. Current flows from the plus through the button and the coil to the minus.'), focus: 'button', state: { ...s1, button: true } },
    { id: 'coil1', caption: bi('Катушка с током стала магнитом и притянула якорь, поэтому контакт первого реле замкнулся. Так одно реле работает ключом: его контактом управляет не рука, а ток в катушке.', 'The coil with current has become a magnet and pulled the armature, so the contact of relay 1 has closed. This is how a relay works as a switch: not a hand but the current in its coil controls its contact.'), focus: 'relay1', state: { ...s1, button: true, coil1: true, contact1: true } },
  ];
  if (long) {
    frames.push({
      id: 'weak',
      caption: bi('Контакт первого реле подал плюс на провод ко второму реле, но провод такой длинный, что до катушки второго реле доходит только 2 В из 5. Чтобы притянуть якорь, этому реле нужно не меньше 3,5 В, поэтому его контакт остался разомкнутым, и лампа не зажглась.', 'The contact of relay 1 has put the plus onto the wire to relay 2, but the wire is so long that only 2 V of the 5 reach the coil of relay 2. This relay needs at least 3.5 V to pull its armature, so its contact stays open and the lamp does not light.'),
      focus: 'relay2',
      state: { ...s1, button: true, coil1: true, contact1: true },
      stop: { tool: 'relay 2: 2 V < 3.5 V', note: bi('Второе реле получило напряжение ниже порога срабатывания и не замкнуло контакт. В настоящих схемах так выглядит сигнал, который ослаб по дороге: приёмник не узнаёт в нём единицу.', 'Relay 2 got a voltage below its pull-in threshold and did not close its contact. In real circuits this is what a signal that weakened on the way looks like: the receiver does not recognise it as a one.') },
    });
    return frames;
  }
  frames.push(
    { id: 'contact1', caption: bi('Замкнутый контакт первого реле соединил верхний провод с катушкой второго реле. Ток во вторую катушку идёт от батареи, а не через кнопку, поэтому до неё доходят полные 5 В.', 'The closed contact of relay 1 has joined the top wire to the coil of relay 2. The current into the second coil comes from the battery, not through the button, so the full 5 V reach it.'), focus: 'relay1', state: { ...s1, button: true, coil1: true, contact1: true, coil2: true } },
    { id: 'coil2', caption: bi('Вторая катушка притянула свой якорь, и контакт второго реле замкнулся. Один ключ включил другой ключ, и сигнал на выходе снова стал полным, каким был на входе.', 'The second coil has pulled its armature, and the contact of relay 2 has closed. One switch has turned on another switch, and the signal at the output is full again, as it was at the input.'), focus: 'relay2', state: { ...s1, button: true, coil1: true, contact1: true, coil2: true, contact2: true } },
    { id: 'lamp', caption: bi('Контакт второго реле соединил верхний провод с лампой, и лампа зажглась. Цепочку можно продолжать сколько угодно: каждое реле берёт ток из батареи и передаёт дальше полный сигнал.', 'The contact of relay 2 has joined the top wire to the lamp, and the lamp has lit. The chain can go on as long as you like: each relay takes its current from the battery and passes a full signal on.'), focus: 'lamp', state: { ...s1, button: true, coil1: true, contact1: true, coil2: true, contact2: true, lamp: true } },
  );
  return frames;
}

const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });

const CARDS: Record<string, Card> = {
  battery: card(bi('Батарея', 'The battery'), bi('Даёт 5 В между плюсом и минусом. Верхний провод подключён к плюсу, нижний к минусу, и все ключи берут ток отсюда.', 'Gives 5 V between its plus and its minus. The top wire is connected to the plus, the bottom one to the minus, and all the switches take their current from here.'), bi('В компьютере эту роль играет блок питания.', 'In a computer the power supply plays this part.')),
  plus: card(bi('Верхний провод: плюс', 'The top wire: plus'), bi('Провод, подключённый к плюсу батареи. Кнопка и контакты реле соединяют его с катушками и лампой.', 'The wire connected to the battery’s plus. The button and the relay contacts join it to the coils and the lamp.'), bi('Батарея.', 'The battery.')),
  minus: card(bi('Нижний провод: минус', 'The bottom wire: minus'), bi('Провод, подключённый к минусу батареи, по которому ток возвращается от катушек и лампы.', 'The wire connected to the battery’s minus: current returns along it from the coils and the lamp.'), bi('Батарея.', 'The battery.')),
  button: card(bi('Кнопка', 'The button'), bi('Единственный ключ, которым управляет рука. Нажмите на кнопку на схеме или переключите её над схемой.', 'The only switch a hand controls. Tap the button on the diagram or switch it above the diagram.'), bi('Ручка «Кнопка нажата».', 'The knob “The button is pressed”.')),
  relay1: card(bi('Первое реле', 'Relay 1'), bi('Катушка внизу становится магнитом, когда через неё идёт ток, и притягивает железный якорь, который лежит над ней на шарнире. Якорь через стержень из изолятора (пунктир) толкает подвижный контакт наверху, и контакт замыкается; когда ток пропадает, пружина возвращает якорь вверх, и контакт размыкается. Контакт и катушка связаны только этим стержнем, а не проводом, поэтому контакт управляет другой, отдельной цепью.', 'The coil at the bottom becomes a magnet when current flows through it and pulls down the iron armature hinged above it. Through a rod made of an insulator (the dashed line) the armature pushes the moving contact at the top, and the contact closes; when the current stops, a spring lifts the armature and the contact opens. The contact and the coil are linked only by this rod, not by a wire, so the contact controls another circuit.'), bi('Реле делали для телефонных станций; в части 7 курса из них собирают первые вычислительные машины.', 'Relays were made for telephone exchanges; in part 7 of the course the first computing machines are built from them.')),
  relay2: card(bi('Второе реле', 'Relay 2'), bi('Такое же реле, но его катушкой управляет контакт первого реле, а не кнопка. В модели его якорь притягивается, когда на катушке не меньше 3,5 В.', 'The same kind of relay, but the contact of relay 1 controls its coil, not the button. In the model its armature is pulled in when the coil has at least 3.5 V.'), bi('Поломка «Длинный провод ко второму реле» оставляет на его катушке 2 В.', 'The break “A long wire to relay 2” leaves 2 V on its coil.')),
  lamp: card(bi('Лампа', 'The lamp'), bi('Горит, когда контакт второго реле соединяет её с верхним проводом. По лампе видно, какой сигнал вышел из цепочки ключей.', 'Lights when the contact of relay 2 joins it to the top wire. The lamp shows which signal came out of the chain of switches.'), bi('Выход схемы.', 'The output of the circuit.')),
  loop1: card(bi('Цепь кнопки', 'The button’s circuit'), bi('Путь тока от плюса через кнопку и катушку первого реле к минусу. Зелёным показан провод, по которому идёт ток.', 'The path of current from the plus through the button and the coil of relay 1 to the minus. Green shows a wire that carries current.'), bi('Кнопка.', 'The button.')),
  loop2: card(bi('Цепь первого контакта', 'The circuit of the first contact'), bi('Путь тока от плюса через контакт первого реле и катушку второго реле к минусу. Жёлтый пунктир означает, что напряжение на длинном проводе упало.', 'The path of current from the plus through the contact of relay 1 and the coil of relay 2 to the minus. A yellow dashed line means the voltage on the long wire has dropped.'), bi('Первое реле.', 'Relay 1.')),
  loop3: card(bi('Цепь лампы', 'The lamp’s circuit'), bi('Путь тока от плюса через контакт второго реле и лампу к минусу.', 'The path of current from the plus through the contact of relay 2 and the lamp to the minus.'), bi('Второе реле.', 'Relay 2.')),
};

type Pt = [number, number];
/** A wire along several points, as straight segments with one card. */
const wire = (key: string, pts: Pt[], state: string, cardId: string): Obj[] =>
  pts.slice(1).map((b, i) => ({ key: `${key}-${i}`, kind: 'line', props: { pa: pts[i], pb: b }, state, card: cardId }));

export const relayScene: Scene<RState> = {
  id: 'arch.m01.relay',
  title: bi('Ключ, которым управляет ключ', 'A switch controlled by a switch'),
  summary: bi(
    'Слева батарея, вверху провод от её плюса, внизу провод от минуса. Кнопка включает катушку первого реле, контакт первого реле включает катушку второго, а контакт второго реле включает лампу. Зелёным показаны провода, по которым идёт ток.',
    'On the left is the battery, at the top the wire from its plus, at the bottom the wire from its minus. The button turns on the coil of relay 1, the contact of relay 1 turns on the coil of relay 2, and the contact of relay 2 turns on the lamp. Green shows the wires that carry current.',
  ),
  knobs: [{ id: 'button', label: bi('Кнопка нажата', 'The button is pressed'), kind: 'toggle', default: true }],
  breaks: [{ id: 'long', label: bi('Длинный провод ко второму реле: до катушки доходит 2 В из 5', 'A long wire to relay 2: only 2 V of the 5 reach its coil') }],
  asks: [
    {
      id: 'long',
      prompt: bi('Провод ко второму реле удлинили так, что до его катушки доходит 2 В из 5, а якорь притягивается от 3,5 В. Загорится ли лампа, если нажать кнопку?', 'The wire to relay 2 is made so long that only 2 V of the 5 reach its coil, and its armature is pulled in from 3.5 V. Will the lamp light when the button is pressed?'),
      options: [{ id: 'yes', text: bi('Загорится, но слабее', 'It will light, but dimmer') }, { id: 'no', text: bi('Не загорится', 'It will not light') }],
      trigger: (c) => c.kind === 'break' && c.id === 'long' && c.on,
      resolve: (f, p) => (p.button === false ? 'no' : (f[f.length - 1] as Frame<RState>).state.lamp ? 'yes' : 'no'),
      why: bi('Реле не бывает «немного замкнутым», потому что якорь либо притянут, либо нет. 2 В меньше порога в 3,5 В, поэтому контакт второго реле остаётся разомкнутым, и лампа не горит вовсе.', 'A relay is never “a little closed”: the armature is either pulled in or not. 2 V is below the 3.5 V threshold, so the contact of relay 2 stays open, and the lamp does not light at all.'),
    },
  ],
  cards: CARDS,
  autoplay: true,
  firstTouch: 'knob-button',
  firstTouchLabel: bi('Отпустите кнопку', 'Release the button'),
  scrollOnPhone: true,
  size: () => ({ w: 640, h: 300 }),
  run: relayRun,
  tap: (id, p) => (id === 'button' ? `knob:button=${p.button === false ? 'true' : 'false'}` : null),
  objects(f) {
    const s = f.state;
    const out: Obj[] = [];
    const TOP = 30, BOT = 262;
    out.push({ key: 'battery', kind: 'arch-battery', x: 10, y: 116, w: 40, h: 60, label: t(bi('5 В', '5 V')), card: 'battery' });
    out.push(...wire('plus', [[30, 116], [30, TOP], [600, TOP]], 'wire', 'plus'));
    out.push(...wire('minus', [[30, 176], [30, BOT], [600, BOT]], 'wire', 'minus'));
    // The button's circuit: plus → button → coil 1 → minus.
    const l1 = s.button ? 'live' : 'wire';
    out.push(...wire('l1a', [[70, TOP], [70, 86]], l1, 'loop1'));
    out.push({ key: 'button', kind: 'arch-button', x: 70, y: 50, w: 70, h: 50, state: s.button ? 'on' : 'off', label: t(bi('кнопка', 'button')), card: 'button' });
    out.push(...wire('l1b', [[140, 86], [160, 86], [160, 178], [190, 178]], l1, 'loop1'));
    out.push(...wire('l1c', [[300, 178], [312, 178], [312, BOT]], l1, 'loop1'));
    out.push({ key: 'relay1', kind: 'arch-relay', x: 190, y: 110, w: 110, h: 90, state: s.contact1 ? 'on' : 'off', label: t(bi('реле 1', 'relay 1')), props: { armature: t(bi('якорь', 'armature')) }, card: 'relay1', seq: 1 });
    // The first contact's circuit: plus → contact 1 → coil 2 → minus.
    const l2 = s.contact1 ? (s.long ? 'weak' : 'live') : 'wire';
    out.push(...wire('l2a', [[176, TOP], [176, 128], [190, 128]], s.contact1 ? 'live' : 'wire', 'loop2'));
    out.push(...wire('l2b', [[300, 128], [340, 128], [340, 178], [380, 178]], l2, 'loop2'));
    out.push(...wire('l2c', [[490, 178], [500, 178], [500, BOT]], l2, 'loop2'));
    out.push({ key: 'relay2', kind: 'arch-relay', x: 380, y: 110, w: 110, h: 90, state: s.contact2 ? 'on' : 'off', label: t(bi('реле 2', 'relay 2')), props: { armature: t(bi('якорь', 'armature')) }, card: 'relay2', seq: 2 });
    if (s.long && s.contact1) out.push({ key: 'weak-label', kind: 'text', x: 300, y: 196, w: 80, label: t(bi('2 В', '2 V')), props: { size: 'small' }, state: 'err', card: 'loop2' });
    // The lamp's circuit: plus → contact 2 → lamp → minus.
    const l3 = s.contact2 ? 'live' : 'wire';
    out.push(...wire('l3a', [[366, TOP], [366, 128], [380, 128]], l3, 'loop3'));
    out.push(...wire('l3b', [[490, 128], [560, 128], [560, 150]], l3, 'loop3'));
    out.push({ key: 'lamp', kind: 'lamp', x: 549, y: 150, w: 22, h: 22, state: s.lamp ? 'on' : 'off', card: 'lamp', seq: 3 });
    out.push(...wire('l3c', [[560, 172], [560, BOT]], l3, 'loop3'));
    out.push({ key: 'lamp-label', kind: 'text', x: 576, y: 154, w: 60, label: t(s.lamp ? bi('горит', 'lit') : bi('темно', 'dark')), props: { size: 'small' }, state: s.lamp ? 'ok' : 'muted', card: 'lamp' });
    return out;
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1].state;
    if (c.kind === 'param') return s.button ? bi('Кнопку нажали, и цепочка реле снова дошла до лампы.', 'The button has been pressed, and the chain of relays has reached the lamp again.') : bi('Кнопку отпустили: оба реле разомкнулись, и лампа погасла.', 'The button has been released: both relays have opened, and the lamp has gone out.');
    if (c.kind === 'break') return c.on ? bi('Провод ко второму реле стал длинным, и до его катушки доходит только 2 В.', 'The wire to relay 2 is now long, and only 2 V reach its coil.') : bi('Провод снова короткий, и до второй катушки доходят полные 5 В.', 'The wire is short again, and the full 5 V reach the second coil.');
    return null;
  },
  done: bi('Нажмите кнопку на схеме несколько раз и проследите, как сигнал проходит через два ключа. Затем включите поломку «Длинный провод» и посмотрите, где цепочка остановится.', 'Tap the button on the diagram several times and follow the signal through the two switches. Then turn on the break “A long wire” and see where the chain stops.'),
};
