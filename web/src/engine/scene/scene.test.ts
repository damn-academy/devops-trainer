// @vitest-environment jsdom
// The living-model engine: placing objects, the motion table, the model
// clock, reduced motion, keyboard access, dragging duplicated by a control,
// and the narrow layout.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bi, setLang } from '../../core/i18n';
import { KINDS, ModelClock, Stage, cycleMs, diff, dropTarget, modelAt, outside, pickMotion, place, rateFor, stepMs, undoubled, MIN_CYCLE_MS, type Obj } from '.';

const P = (objs: Obj[]) => place(objs, KINDS);
const motion = (a: Obj | undefined, b: Obj | undefined) => {
  const pa = a ? P([a]).get(a.key) : undefined;
  const pb = b ? P([b]).get(b.key) : undefined;
  return pickMotion(pa, pb, KINDS);
};

describe('the motion table', () => {
  it('a light thing flies, a heavy thing is carried, a change of anchor is a detach', () => {
    expect(motion({ key: 'e', kind: 'envelope', x: 0, y: 0 }, { key: 'e', kind: 'envelope', x: 200, y: 40 })).toEqual(['flight']);
    expect(motion({ key: 'r', kind: 'rack', x: 0, y: 0 }, { key: 'r', kind: 'rack', x: 300, y: 0 })).toEqual(['detach']);
    const a = P([{ key: 'n1', kind: 'rack', x: 0, y: 0 }, { key: 'n2', kind: 'rack', x: 300, y: 0 }, { key: 'p', kind: 'pod', at: 'n1/slot-0' }]);
    const b = P([{ key: 'n1', kind: 'rack', x: 0, y: 0 }, { key: 'n2', kind: 'rack', x: 300, y: 0 }, { key: 'p', kind: 'pod', at: 'n2/slot-1' }]);
    expect(pickMotion(a.get('p'), b.get('p'), KINDS)).toEqual(['detach']);
  });
  it('removal: a rack falls, a card is thrown out, a lamp leaves, an envelope with a target flies there', () => {
    expect(motion({ key: 'r', kind: 'rack' }, undefined)).toEqual(['fall']);
    expect(motion({ key: 'r', kind: 'rack' }, { key: 'r', kind: 'rack', state: 'removed' })).toEqual(['fall']);
    expect(motion({ key: 'c', kind: 'card' }, undefined)).toEqual(['fall']);
    expect(motion({ key: 'l', kind: 'lamp' }, undefined)).toEqual(['leave']);
    expect(motion({ key: 'e', kind: 'envelope', to: 'api' }, undefined)).toEqual(['flight']);
  });
  it('appearance: a stamp lands, a print flies out of the camera, the rest layers on top', () => {
    expect(motion(undefined, { key: 's', kind: 'stamp' })).toEqual(['stamp']);
    expect(motion(undefined, { key: 'ph', kind: 'photo', from: 'cam' })).toEqual(['flight']);
    expect(motion(undefined, { key: 'c', kind: 'card' })).toEqual(['layer']);
    expect(motion(undefined, { key: 'r', kind: 'rack' })).toEqual(['grow']);
  });
  it('state: a torn rope ruptures, a refused envelope shakes, a down rack tilts, a camera flashes', () => {
    expect(motion({ key: 'r', kind: 'rope', state: 'taut', props: { pa: [0, 0], pb: [100, 0] } }, { key: 'r', kind: 'rope', state: 'broken', props: { pa: [0, 0], pb: [100, 0] } })).toContain('rupture');
    expect(motion({ key: 'e', kind: 'envelope' }, { key: 'e', kind: 'envelope', state: 'rejected' })).toEqual(['shake']);
    expect(motion({ key: 'r', kind: 'rack' }, { key: 'r', kind: 'rack', state: 'down' })).toEqual(['tilt']);
    expect(motion({ key: 'c', kind: 'camera' }, { key: 'c', kind: 'camera', state: 'flash' })).toEqual(['flash']);
  });
  it('quantities: water grows, sand drains, an explicit motion wins', () => {
    expect(motion({ key: 'v', kind: 'vessel', value: 0.2 }, { key: 'v', kind: 'vessel', value: 0.8 })).toEqual(['grow']);
    expect(motion({ key: 'h', kind: 'hourglass', value: 1 }, { key: 'h', kind: 'hourglass', value: 0 })).toEqual(['drain']);
    expect(motion({ key: 'h', kind: 'card' }, { key: 'h', kind: 'card', x: 50, motion: 'shake' })).toEqual(['shake']);
  });
  it('children lean with their parent rack and tilt when it goes down', () => {
    const up = P([{ key: 'n', kind: 'rack', x: 10, y: 10 }, { key: 'p', kind: 'pod', at: 'n/slot-0' }]);
    const down = P([{ key: 'n', kind: 'rack', x: 10, y: 10, state: 'down' }, { key: 'p', kind: 'pod', at: 'n/slot-0' }]);
    expect(up.get('p')!.x).toBe(18);
    expect(down.get('p')!.lean!.deg).toBe(down.get('n')!.lean!.deg);
    expect(pickMotion(up.get('p'), down.get('p'), KINDS)).toEqual(['tilt']);
  });
  it('diff skips what did not change and lists what left', () => {
    const a = P([{ key: 'x', kind: 'card', x: 0, y: 0 }, { key: 'y', kind: 'card', x: 0, y: 40 }]);
    const b = P([{ key: 'x', kind: 'card', x: 0, y: 0 }]);
    const d = diff(a, b, KINDS);
    expect(d.map((c) => c.key)).toEqual(['y']);
    expect(d[0].motions).toEqual(['fall']);
  });
});

describe('the model clock', () => {
  it('plays a step span in a few screen seconds and scales the background by the same rate', () => {
    expect(stepMs(0)).toBe(0);
    expect(stepMs(5)).toBe(1200);
    expect(stepMs(40)).toBe(4000);
    expect(stepMs(3000)).toBe(5000);
    expect(rateFor(40)).toBe(10);
    expect(cycleMs(10, 10)).toBe(1000);
    expect(cycleMs(10, 600)).toBe(MIN_CYCLE_MS);
    expect(modelAt(0, 40, 2000, 4000)).toBe(20);
  });
  it('stops and runs faster', () => {
    let now = 0;
    const c = new ModelClock(() => now);
    c.start(0, 40);
    now = 1000;
    expect(c.time()).toBe(10);
    c.pause(true);
    now = 3000;
    expect(c.time()).toBe(10);
    c.pause(false);
    c.setSpeed(2);
    now = 4000;
    expect(c.time()).toBe(30);
    expect(c.faster()).toBe(4);
    expect(c.faster()).toBe(1);
    c.start(0, 40, false);
    expect(c.time()).toBe(40);
    expect(c.done()).toBe(true);
  });
});

describe('the stage', () => {
  let calls: { el: Element; frames: Keyframe[] }[];
  const fake = { pause() {}, play() {}, cancel() {}, playbackRate: 1, playState: 'running', onfinish: null } as unknown as Animation;
  beforeEach(() => {
    calls = [];
    (Element.prototype as unknown as { animate: unknown }).animate = function (this: Element, frames: Keyframe[]) {
      calls.push({ el: this, frames });
      return { ...fake };
    };
    setLang('en');
  });
  afterEach(() => {
    delete (Element.prototype as unknown as { animate?: unknown }).animate;
    setLang('ru');
  });
  const frameA: Obj[] = [
    { key: 'n1', kind: 'rack', x: 10, y: 10, label: 'worker-1', card: 'node' },
    { key: 'n2', kind: 'rack', x: 300, y: 10, label: 'worker-2', card: 'node' },
    { key: 'l1', kind: 'lamp', at: 'n1/lamp', state: 'on', card: 'lamp', bg: { kind: 'pulse', period: 10, note: bi('лампа мигает раз в 10 секунд', 'the light flashes every 10 seconds') } },
    { key: 'p', kind: 'pod', at: 'n1/slot-0', label: 'web', card: 'pod', drag: { alt: 'act:move', targets: [{ id: 'n2', x: 410, y: 90 }] } },
  ];
  const frameB: Obj[] = [
    { key: 'n1', kind: 'rack', x: 10, y: 10, label: 'worker-1', card: 'node', state: 'down' },
    { key: 'n2', kind: 'rack', x: 300, y: 10, label: 'worker-2', card: 'node' },
    { key: 'l1', kind: 'lamp', at: 'n1/lamp', state: 'off', card: 'lamp' },
    { key: 'p', kind: 'pod', at: 'n2/slot-0', label: 'web', card: 'pod' },
    { key: 'st', kind: 'stamp', x: 40, y: 40, label: 'NotReady', state: 'err', seq: 1 },
  ];
  const make = (reduced: boolean, onPick = vi.fn(), onDrop = vi.fn()) => {
    const st = new Stage({ cardLabel: (id) => `card ${id}`, onPick, onDrop, altLabel: (a) => (a === 'act:move' ? 'Move the pod' : undefined), reduced: () => reduced, timeLabel: (tm) => `t = ${Math.round(tm)} s` });
    document.body.append(st.el);
    return st;
  };

  it('moves every change with its motion and runs background processes', () => {
    const st = make(false);
    st.show(frameA, { size: { w: 600, h: 300 }, animate: false, t: 0 });
    expect(calls.some((c) => c.el.classList.contains('sc-pulse'))).toBe(true);
    calls = [];
    st.show(frameB, { size: { w: 600, h: 300 }, animate: true, t: 40, tPrev: 0 });
    const on = (cls: string) => calls.filter((c) => c.el.closest(`[data-key="${cls}"]`));
    expect(on('n1').some((c) => JSON.stringify(c.frames).includes('rotate'))).toBe(true); // tilt
    expect(on('p').some((c) => JSON.stringify(c.frames).includes('translate'))).toBe(true); // detach
    expect(on('st').some((c) => JSON.stringify(c.frames).includes('scale(1.9)'))).toBe(true); // stamp
    expect(st.el.querySelector('.sc-clock-t')).not.toBeNull();
    st.dispose();
  });

  it('reduced motion: end states without animation, background processes as text', () => {
    const st = make(true);
    st.show(frameA, { size: { w: 600, h: 300 }, animate: false, t: 0 });
    st.show(frameB, { size: { w: 600, h: 300 }, animate: true, t: 40, tPrev: 0 });
    expect(calls).toHaveLength(0);
    expect(st.el.querySelector('[data-key="n1"] .sc-lean')!.getAttribute('style')).toContain('rotate(4deg)');
    expect(st.el.querySelector('.sc-clock-t')!.textContent).toBe('t = 40 s');
    st.show(frameA, { size: { w: 600, h: 300 }, animate: false, t: 50 });
    const notes = st.el.querySelector('.sc-calm') as HTMLElement;
    expect(notes.hidden).toBe(false);
    expect(notes.textContent).toContain('the light flashes every 10 seconds');
    st.dispose();
  });

  it('keyboard: every object with a card is a focusable button that opens it; a drag names its control', () => {
    const onPick = vi.fn();
    const st = make(true, onPick);
    st.show(frameA, { size: { w: 600, h: 300 }, animate: false });
    const items = Array.from(st.el.querySelectorAll('[data-card]'));
    expect(items.length).toBe(4);
    for (const it of items) {
      expect(it.getAttribute('tabindex')).toBe('0');
      expect(it.getAttribute('role')).toBe('button');
    }
    const pod = st.el.querySelector('[data-key="p"]')!;
    expect(pod.getAttribute('aria-label')).toContain('Move the pod');
    pod.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onPick).toHaveBeenCalledWith('pod', 'p');
    (st.el.querySelector('[data-key="n2"]') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onPick).toHaveBeenLastCalledWith('node', 'n2');
    expect(undoubled(frameA, (a) => a === 'act:move')).toEqual([]);
    expect(undoubled(frameA, () => false)).toEqual(['p']);
    st.dispose();
  });

  it('a drag lands on the nearest target in reach', () => {
    const placed = P(frameA);
    const pod = placed.get('p')!;
    expect(dropTarget(pod, [410 - (pod.x + pod.w / 2), 90 - (pod.y + pod.h / 2)])).toBe('n2');
    expect(dropTarget(pod, [0, 0])).toBeNull();
  });

  it('time controls stop the clock and speed it up', () => {
    const st = make(false);
    st.show(frameA, { size: { w: 600, h: 300 }, animate: false, t: 0 });
    const [pause, speed] = Array.from(st.controls.querySelectorAll('button'));
    pause.click();
    expect(st.clock.paused).toBe(true);
    expect(pause.getAttribute('aria-pressed')).toBe('true');
    speed.click();
    expect(st.clock.speed).toBe(2);
    expect(speed.textContent).toContain('×2');
    st.dispose();
  });

  it('narrow layout: the viewBox follows the size, and the layout check finds what sticks out', () => {
    const st = make(true);
    st.show(frameA, { size: { w: 600, h: 300 }, animate: false });
    expect(st.svg.getAttribute('viewBox')).toBe('0 0 600 300');
    st.show(frameA, { size: { w: 390, h: 640 }, animate: true });
    expect(st.svg.getAttribute('viewBox')).toBe('0 0 390 640');
    expect(outside(P(frameA), KINDS, { w: 390, h: 640 })).toEqual(['n2']);
    expect(outside(P(frameA), KINDS, { w: 600, h: 300 })).toEqual([]);
    st.dispose();
  });

  it('every kind of the library draws in both states without throwing', () => {
    const st = make(true);
    const objs: Obj[] = Object.keys(KINDS).map((k, i) => ({ key: `k${i}`, kind: k, x: 10, y: 10, label: k, value: 0.5, props: { pa: [0, 0], pb: [50, 50], lines: ['a', 'b'], gauges: [{ label: 'cpu', value: 0.4 }], n: 3 } }));
    st.show(objs, { size: { w: 900, h: 900 }, animate: false });
    st.show(objs.map((o) => ({ ...o, state: 'broken', value: 0 })), { size: { w: 900, h: 900 }, animate: false });
    expect(st.el.querySelectorAll('.sc-obj').length).toBe(objs.length);
    st.dispose();
  });
});
