// The circuits of module 1 for the circuit editor (engine/logic/editor):
// relay keys between a battery and a lamp, in the editor's 'keys' look and
// the engine's switch mode. A key is an nMOS switch drawn as a relay: its
// contact joins pins a and b when the control wire g carries 1. The lamp is
// a load to ground, so with no closed path to the battery it is dark.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { Demo } from '../../../engine/logic/demos';
import type { ChipSpec } from '../../../engine/logic/spec';
import type { CircuitFile } from '../../../engine/logic/types';

const bat = () => part('bat', 'power', { x: 110, y: 240, params: { fixed: true } });
const lamp = () => part('l1', 'lamp', { x: 620, y: 40, params: { fixed: true } });

/** Lamp lights only when both buttons A and B are pressed (lesson arch.bits-and-switches). */
export const andKeysSpec: ChipSpec = {
  id: 'arch.m01.and-keys',
  name: { ru: 'лампа и две кнопки: горит, только если нажаты обе', en: 'a lamp and two buttons: lit only when both are pressed' },
  inputs: [{ name: 'a' }, { name: 'b' }],
  outputs: [{ name: 'lamp' }],
  mode: 'switch',
  comb(i, o) { o[0] = i[0] & i[1]; },
};

/** Lamp lights when either button is pressed (the module exam). */
export const orKeysSpec: ChipSpec = {
  id: 'arch.m01.or-keys',
  name: { ru: 'лампа и две кнопки: горит, если нажата любая', en: 'a lamp and two buttons: lit when either is pressed' },
  inputs: [{ name: 'a' }, { name: 'b' }],
  outputs: [{ name: 'lamp' }],
  mode: 'switch',
  comb(i, o) { o[0] = i[0] | i[1]; },
};

const start = (id: string): CircuitFile => circuit(id, chipDef(id, ['a', 'b'], ['lamp'], [bat(), lamp()], 'l1.a lamp'));

/** Where the learner starts: buttons A and B, a battery and a lamp, no keys. */
export const M01_AND_START = start('and-keys');
export const M01_OR_START = start('or-keys');

const oneKey = circuit('one-key', chipDef('one-key', ['a'], ['lamp'], [bat(), part('k1', 'nmos', { x: 330, y: 160 }), lamp()], 'a k1.g; bat.y k1.a; k1.b l1.a; l1.a lamp'));

export const oneKeyDemo: Demo = {
  id: 'arch.m01.one-key',
  title: { ru: 'Кнопка управляет ключом, а ключ включает лампу', en: 'A button controls a key, and the key switches the lamp' },
  mode: 'switch',
  file: oneKey,
  watch: ['a', 'lamp'],
  pace: 4500,
  script: [
    { set: { a: 1 }, caption: (g) => (g('lamp') === 1
      ? { ru: 'Кнопку A нажали, и по проводу управления к ключу пришла единица. Катушка притянула контакт, ключ замкнулся, и от батареи к лампе появился путь: лампа горит.', en: 'Button A is pressed, and the control wire brings a 1 to the key. The coil pulls the contact, the key closes, and there is now a path from the battery to the lamp: the lamp is lit.' }
      : { ru: 'Кнопку A нажали, но лампа не загорелась.', en: 'Button A is pressed, but the lamp did not light up.' }) },
    { set: { a: 0 }, caption: () => ({ ru: 'Кнопку A отпустили, на проводе управления ноль. Контакт ключа разомкнулся, путь от батареи оборвался, и лампа погасла: ток через неё больше не идёт.', en: 'Button A is released, and the control wire carries 0. The key’s contact opens, the path from the battery is broken, and the lamp goes dark: no current flows through it any more.' }) },
  ],
};

export const LOGIC_SPECS: ChipSpec[] = [andKeysSpec, orKeysSpec];
export const LOGIC_DEMOS: Demo[] = [oneKeyDemo];
