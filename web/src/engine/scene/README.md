# Living-model engine

English · [Русский](README.ru.md)

The living-model engine turns an explainer into a small machine the learner watches and touches. A scene still describes its model as a run of frames, but instead of painting each frame from scratch it names the things on the stage and their state: a node rack, a pod in one of its slots, an hourglass with a lease, a rope between two components. The engine compares two frames by key and moves every thing from its old state to the new one with the motion that means what happened, and it keeps the things that work on their own alive between steps: a lamp flashes with the kubelet's pulse, a gear turns while its controller runs, sand runs out of a lease.

The engine is shared by all courses. It uses SVG and the Web Animations API and has no dependencies beyond the project's own `core/dom` and `core/i18n`. The design source is `deep/ENGINE-DESIGN.ru.md` (section 6.6 of `design/08-multimedia-engine`); colours, type and motion limits follow sections 6.1–6.4 of that document.

## How a scene uses it

A scene in the deep course keeps its pure model: `run(params, broken)` returns frames, and the tests check the model without a browser. A living scene replaces `draw` with `objects(frame, view)`, which returns keyed objects:

```ts
objects: (f, v) => [
  { key: 'node-2', kind: 'rack', x: 540, y: 180, label: 'worker-2', state: f.state.down ? 'down' : 'ok', card: 'node-2' },
  { key: 'pod-web-2', kind: 'pod', at: 'node-2/slot-0', label: 'web-7c9d4-t3v9w', state: 'ready', card: 'pod-2' },
  { key: 'lamp-2', kind: 'lamp', at: 'node-2/lamp', state: 'on', bg: { kind: 'pulse', period: 10, note: bi('…', 'The light flashes every 10 seconds.') } },
],
time: (f) => f.state.t,          // model seconds at the end of the frame
timeLabel: (t) => `t = ${t} s`,  // the clock readout in the corner
```

The kit in `blocks/deep/explainers/kit.ts` mounts such a scene on a `Stage` and keeps everything else it already gives every scene: knobs grouped by the part of the system they change, "Break it" switches, "What will happen?" questions, cards for every element, the sticky step bar with a full-sentence caption, the phone layout and reduced motion. The step bar gains two buttons when the scene has a model clock: one stops time and one runs it faster (×1, ×2, ×4).

## Objects

An object has a `key` that stays the same across frames and a `kind` from the library. It is placed by `x` and `y` (its top-left corner) or sits on an anchor of another object (`at: 'node-2/slot-1'`). Objects on an anchor move with their parent and lean with it when it tilts. Other fields:

- `state` is what the kind draws: `on`, `off`, `down`, `broken`, `removed`, `rejected`, `flash`, and so on;
- `value` is a quantity from 0 to 1 for vessels, hourglasses and tapes;
- `card` names the card the object opens, and makes the object a focusable button;
- `bg` is a background process (`pulse`, `spin`, `flip`) with its period in model seconds and the sentence shown instead of the motion when reduced motion is on;
- `seq` orders motions inside one frame, 320 ms per step, so a cause moves before its effect;
- `from` and `to` make an appearing object fly in from another object and a leaving one fly to it;
- `motion` names the motion explicitly when the table picks the wrong one;
- `drag` makes the object draggable, and `drag.alt` names the action or knob that does the same.

The library (`library.ts`) holds the things the design calls for: an envelope with an address, a seal and an opening flap; an index card with its revision; a vessel with a limit mark that spills over; a tape with ticks and a window; a lamp; an hourglass; a gear; a node rack with pod slots, resource gauges and a socket for the kubelet's plug; a pod; a plug; a rope; a camera and a photograph; a key, a padlock, a seal and a rubber stamp; a text buffer and a cursor for the editor courses; a wrench; a "today" marker; a counter; a chip (a small labelled part, such as a component on a version ladder); and a plain labelled box, line and text. A scene can add its own kind with `defineKind`.

## Motions

`motion.ts` compares two frames by key and picks a motion for each change. One meaning always gets one motion:

| Change | Motion |
|---|---|
| a light object changes place | flight along an arc |
| a heavy object (a rack) changes place, or an object moves to another anchor | detach: lift, carry, set down |
| a new object with `from` | flight from that object |
| a new stamp or seal | stamp: it lands from above |
| a new rack (a machine, a node) | grow: it rises from the floor |
| any other new object | layer: it appears on top |
| a rack is removed | fall: it tilts and drops out of the frame, accelerating |
| an index card is removed | it is crossed out and falls out of its drawer |
| an object with `to` is removed | flight to that object |
| any other removal | leave |
| a rope becomes `broken` | rupture: the halves swing apart |
| `broken` or `rejected` on anything else | shake |
| `down` | tilt |
| a camera becomes `flash` | flash |
| a lamp turns on | one pulse |
| a quantity changes | grow; for an hourglass, drain over the step's model time |

Motions last 300–900 ms. Falling accelerates, light things fly in an arc, heavy things are carried slower. The camera never moves.

## Time

A frame may cover model time. The clock (`clock.ts`) plays the span from the previous frame's time to this one in 1.2–5 screen seconds, about ten model seconds per screen second, and shows it in the corner of the drawing. Background processes run at the same rate, so a lamp that flashes every 10 model seconds flashes four times while 40 model seconds pass; a cycle never runs faster than 550 ms on screen. Steps that cover no model time run the background at four model seconds per screen second. The learner can stop time and run it two or four times faster. Stepping back or jumping shows the frame at its end time without motion.

## Direct manipulation

A scene can let the learner drag a thing: pull the kubelet's plug out of a node, move the "today" line along a calendar, pull a component up the version ladder. The scene answers a drop with `drop(key, target, params)`, which returns the control the drag stands for: `act:<action id>` or `knob:<knob id>=<value>`. The kit runs exactly that control, so a drag and a button always do the same thing. Every draggable object must name such a control; the object's accessible name says which one, and `dragWithoutControl` in the kit lets tests check every frame. One drop may set several knobs at once (`knob:ax=2;ay=1`), and a focused draggable object steps to the nearest drop target in the direction of an arrow key. A drag may be `quiet` (no target rings) or `still` (the object stays in place while dragged, as when a surface is turned).

## Accessibility and reduced motion

Every object with a card is a focusable button with an accessible name and opens its card with Enter or Space. When the system asks for reduced motion (or the site's calm mode is on), the engine draws the end state of every step without animation and lists the background processes as sentences under the drawing ("The light on each node flashes every 10 seconds"). The clock then shows the frame's time at once.

## Files

- `types.ts`: objects, motions, background processes, drag targets and kinds.
- `motion.ts`: placing objects and anchors, the motion table, frame diff, flight and detach paths, the layout check `outside`.
- `clock.ts`: the model clock and the mapping from model time to screen time.
- `library.ts`: the kinds of objects.
- `plane.ts`, `plane-math.ts`: the coordinate plane `plane` and its draggable point `plane-pt`; see `engine/plane/README.md`.
- `stage.ts`: the SVG that lives across frames, motions with the Web Animations API, background processes, the clock readout, time buttons, cards, keyboard and dragging.
- `scene.css`: the look of the objects, in the design tokens of both themes.
- `scene.test.ts`: the motion table, the clock, reduced motion, keyboard access, dragging and the narrow layout.
