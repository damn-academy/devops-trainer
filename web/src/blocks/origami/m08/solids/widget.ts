// Widget `origami.m08.solids`: the live model of module 8. A polyhedron the
// learner turns with the mouse or a finger, in five modes:
//   count    — click vertices, edges and faces to count them (Platonic solids);
//   table    — switch solids and read V, E, F and V − E + F (Euler's formula);
//   dual     — the dual body grows from the face centres (dual polyhedra);
//   stellate — pyramids rise on the faces (stellation, the Sonobe pyramid);
//   colour   — colour the units of an assembly so that no rule is broken.
// Canvas 2D, flat-shaded faces sorted by depth; nothing to download.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../../core/types';
import { centroid, counts, cubeCompound, edges, faceNormal, kleetope, MENGER_1_CELLS, POLY, SONOBE_H, type PolyName, type Polyhedron, type Vec3 } from '../geometry';
import { faceEdgeGroups, faceNeighbourGroups } from '../colouring';

export type SolidsMode = 'count' | 'table' | 'dual' | 'stellate' | 'colour';
export type SolidKey = PolyName | 'menger1';

export interface SolidsProps {
  mode: SolidsMode;
  /** Solids the learner can switch between; the first is shown. */
  solids: SolidKey[];
  /** colour: the rule and the number of colours. */
  rule?: 'units-round-face' | 'neighbour-faces';
  colours?: number;
}

const NAMES: Record<SolidKey, Bi> = {
  tetrahedron: bi('тетраэдр', 'tetrahedron'),
  cube: bi('куб', 'cube'),
  octahedron: bi('октаэдр', 'octahedron'),
  dodecahedron: bi('додекаэдр', 'dodecahedron'),
  icosahedron: bi('икосаэдр', 'icosahedron'),
  cuboctahedron: bi('кубооктаэдр', 'cuboctahedron'),
  icosidodecahedron: bi('икосододекаэдр', 'icosidodecahedron'),
  truncatedTetrahedron: bi('усечённый тетраэдр', 'truncated tetrahedron'),
  truncatedOctahedron: bi('усечённый октаэдр', 'truncated octahedron'),
  truncatedIcosahedron: bi('усечённый икосаэдр', 'truncated icosahedron'),
  rhombicuboctahedron: bi('ромбокубооктаэдр', 'rhombicuboctahedron'),
  triangularBipyramid: bi('треугольная бипирамида', 'triangular bipyramid'),
  pentagonalBipyramid: bi('пятиугольная бипирамида', 'pentagonal bipyramid'),
  snubDisphenoid: bi('плосконосый двуклинник', 'snub disphenoid'),
  triaugmentedPrism: bi('трижды наращённая призма', 'triaugmented prism'),
  gyroelongatedBipyramid: bi('скрученная бипирамида', 'gyroelongated bipyramid'),
  dihedron: bi('двойной треугольник', 'double triangle'),
  pentakisDodecahedron: bi('додекаэдр с пирамидами', 'pentakis dodecahedron'),
  stellaOctangula: bi('звёздчатый октаэдр', 'stella octangula'),
  smallStellatedDodecahedron: bi('малый звёздчатый додекаэдр', 'small stellated dodecahedron'),
  menger1: bi('губка Менгера первого уровня', 'level-1 Menger sponge'),
};

export function solidOf(k: SolidKey): Polyhedron {
  if (k === 'menger1') {
    const m = cubeCompound('menger-1', MENGER_1_CELLS);
    return { ...m, vertices: m.vertices.map((v) => [v[0] / 3, v[1] / 3, v[2] / 3] as Vec3) };
  }
  return POLY[k]();
}

/** Colours of units and faces on screen: the paper colours of the course, plus the "not yet coloured" grey. */
const SWATCH = ['#c8323c', '#e0a526', '#1d8a8a', '#2b3f7a', '#f4f1ea', '#3f8a3a'];
const SWATCH_NAMES: Bi[] = [bi('красный', 'red'), bi('жёлтый', 'yellow'), bi('бирюзовый', 'teal'), bi('синий', 'blue'), bi('белый', 'white'), bi('зелёный', 'green')];
const PAPER = '#efe6d4';
const INK = '#2a2a2a';
const HILITE = '#e8731a';

interface Projected {
  x: number;
  y: number;
  z: number;
}

export function mountSolids(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = rawProps as SolidsProps;
  let key: SolidKey = props.solids[0];
  let poly = solidOf(key);
  let yaw = 0.6;
  let pitch = -0.45;
  let slider = props.mode === 'dual' ? 0.5 : 0;
  let hover: { kind: 'v' | 'e' | 'f'; i: number } | null = null;
  // count mode: what the learner counts now and the elements marked so far, in marking order.
  let counting: 'v' | 'e' | 'f' = 'v';
  const marked: Record<'v' | 'e' | 'f', number[]> = { v: [], e: [], f: [] };
  // table mode: solids viewed.
  const viewed = new Set<SolidKey>([key]);
  // colour mode: colour index per unit (-1: none).
  let paint: number[] = [];
  let done = false;

  const canvas = h('canvas', { class: 'origami-solids-canvas', width: 520, height: 420, role: 'img', tabindex: 0 }) as HTMLCanvasElement;
  canvas.style.cssText = 'width:100%;max-width:520px;aspect-ratio:520/420;touch-action:none;cursor:grab;background:#fbf8f2;border-radius:8px;display:block';
  const status = h('p.origami-solids-status', { 'aria-live': 'polite' });
  const controls = h('div.origami-solids-controls');
  controls.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
  const readout = h('div.origami-solids-readout');
  el.append(controls, canvas, readout, status);
  const g = canvas.getContext('2d');

  const es = () => edges(poly);
  const unitCount = () => (props.rule === 'neighbour-faces' ? poly.faces.length : es().length);

  function resetSolid(k: SolidKey): void {
    key = k;
    poly = solidOf(k);
    viewed.add(k);
    marked.v = [];
    marked.e = [];
    marked.f = [];
    paint = new Array(unitCount()).fill(-1);
    hover = null;
    buildControls();
    draw();
  }

  // ── Geometry on screen ────────────────────────────────────────────────

  /** The body shown: the solid itself, or the solid with pyramids at the slider height. */
  function shown(): Polyhedron {
    if (props.mode !== 'stellate') return poly;
    return kleetope('shown', poly, () => slider);
  }

  function project(v: Vec3, scale: number): Projected {
    const [x0, y0, z0] = v;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const x1 = cy * x0 + sy * z0;
    const z1 = -sy * x0 + cy * z0;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const y2 = cp * y0 - sp * z1;
    const z2 = sp * y0 + cp * z1;
    const persp = 1 / (1 - z2 * 0.08);
    return { x: canvas.width / 2 + x1 * scale * persp, y: canvas.height / 2 - y2 * scale * persp, z: z2 };
  }

  function radius(p: Polyhedron): number {
    return Math.max(...p.vertices.map((v) => Math.hypot(v[0], v[1], v[2])));
  }

  function lightOf(n: Vec3): number {
    // Rotate the normal as the vertices are rotated and light it from the upper left front.
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const x1 = cy * n[0] + sy * n[2];
    const z1 = -sy * n[0] + cy * n[2];
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const y2 = cp * n[1] - sp * z1;
    const z2 = sp * n[1] + cp * z1;
    const l = (-0.4 * x1 + 0.5 * y2 + 0.77 * z2) / 1.08;
    return (0.62 + 0.38 * Math.max(0, l)) * (z2 > -1e-6 ? 1 : 0.85);
  }

  function shade(hex: string, k: number): string {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * k);
    const gg = Math.round(((n >> 8) & 255) * k);
    const b = Math.round((n & 255) * k);
    return `rgb(${Math.min(255, r)},${Math.min(255, gg)},${Math.min(255, b)})`;
  }

  // ── Drawing ───────────────────────────────────────────────────────────

  function draw(): void {
    if (!g) return;
    const body = shown();
    const scale = (Math.min(canvas.width, canvas.height) * 0.38) / radius(props.mode === 'stellate' ? kleetope('max', poly, () => maxHeight()) : body);
    const pv = body.vertices.map((v) => project(v, scale));
    g.clearRect(0, 0, canvas.width, canvas.height);
    const faceIdx = body.faces.map((f, i) => ({ f, i, z: f.reduce((s, vi) => s + pv[vi].z, 0) / f.length }));
    faceIdx.sort((a, b) => a.z - b.z);
    const edgeColour = new Map<string, number>();
    if (props.mode === 'colour' && props.rule !== 'neighbour-faces') es().forEach(([a, b], i) => edgeColour.set(`${a}-${b}`, paint[i]));
    const conflictsF = props.mode === 'colour' ? conflictFaces() : new Set<number>();
    const alpha = props.mode === 'dual' ? 1 - 0.75 * slider : 1;
    for (const { f, i } of faceIdx) {
      let base = PAPER;
      if (props.mode === 'colour' && props.rule === 'neighbour-faces' && paint[i] >= 0) base = SWATCH[paint[i]];
      if (props.mode === 'count' && counting === 'f' && marked.f.includes(i)) base = '#f3c98b';
      if (hover?.kind === 'f' && hover.i === i) base = '#f6b26b';
      g.globalAlpha = alpha;
      g.fillStyle = shade(base, lightOf(faceNormal(body, f)));
      g.beginPath();
      f.forEach((vi, k) => (k ? g.lineTo(pv[vi].x, pv[vi].y) : g.moveTo(pv[vi].x, pv[vi].y)));
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = conflictsF.has(i) ? '#d0021b' : 'rgba(42,42,42,0.55)';
      g.lineWidth = conflictsF.has(i) ? 3 : 1;
      g.stroke();
      // Sonobe colouring: each unit is drawn as a band along its edge on the faces it touches.
      if (props.mode === 'colour' && props.rule !== 'neighbour-faces') {
        const c = centroid(f.map((vi) => body.vertices[vi]));
        f.forEach((a, k) => {
          const b = f[(k + 1) % f.length];
          const ci = edgeColour.get(a < b ? `${a}-${b}` : `${b}-${a}`) ?? -1;
          if (ci < 0) return;
          const pa = project(mix(body.vertices[a], c, 0.12), scale);
          const pb = project(mix(body.vertices[b], c, 0.12), scale);
          const pc = project(mix(mix(body.vertices[a], body.vertices[b], 0.5), c, 0.55), scale);
          g.fillStyle = shade(SWATCH[ci], lightOf(faceNormal(body, f)));
          g.beginPath();
          g.moveTo(pa.x, pa.y);
          g.lineTo(pb.x, pb.y);
          g.lineTo(pc.x, pc.y);
          g.closePath();
          g.fill();
        });
      }
    }
    // Edges and vertices on top: front ones solid, back ones (count mode) dotted.
    if ((props.mode === 'count' || props.mode === 'colour') && body === poly) {
      es().forEach(([a, b], i) => {
          const isHover = hover?.kind === 'e' && hover.i === i;
          const isMarked = props.mode === 'count' && counting === 'e' && marked.e.includes(i);
          if (!isHover && !isMarked) return;
          g.strokeStyle = isHover ? HILITE : '#b5651d';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(pv[a].x, pv[a].y);
          g.lineTo(pv[b].x, pv[b].y);
          g.stroke();
        });
    }
    if (props.mode === 'count') {
      pv.forEach((p, i) => {
        const isMarked = counting === 'v' && marked.v.includes(i);
        const isHover = hover?.kind === 'v' && hover.i === i;
        if (!isMarked && !isHover && p.z < -0.05) return;
        g.fillStyle = isHover ? HILITE : isMarked ? '#b5651d' : INK;
        g.beginPath();
        g.arc(p.x, p.y, isHover ? 6 : 4, 0, Math.PI * 2);
        g.fill();
      });
      // Numbers on the marked elements: the order in which the learner counted them.
      g.font = '600 13px system-ui, sans-serif';
      g.fillStyle = INK;
      const label = (n: number, x: number, y: number) => {
        g.fillStyle = '#fffdf8';
        g.fillRect(x - 9, y - 9, 18, 16);
        g.fillStyle = INK;
        g.fillText(String(n), x - (n > 9 ? 7 : 4), y + 4);
      };
      if (counting === 'v') marked.v.forEach((vi, n) => label(n + 1, pv[vi].x + 10, pv[vi].y - 8));
      if (counting === 'e') marked.e.forEach((ei, n) => {
        const [a, b] = es()[ei];
        label(n + 1, (pv[a].x + pv[b].x) / 2, (pv[a].y + pv[b].y) / 2);
      });
      if (counting === 'f') marked.f.forEach((fi, n) => {
        const c = project(centroid(poly.faces[fi].map((vi) => poly.vertices[vi])), scale);
        label(n + 1, c.x, c.y);
      });
    }
    if (props.mode === 'dual' && slider > 0) drawDual(scale);
    readout.replaceChildren(...readoutFor());
  }

  function mix(a: Vec3, b: Vec3, s: number): Vec3 {
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
  }

  function drawDual(scale: number): void {
    if (!g) return;
    const cs = poly.faces.map((f) => centroid(f.map((vi) => poly.vertices[vi])));
    // The dual's vertices grow out of the face centres as the slider moves.
    const grow = (c: Vec3): Vec3 => {
      const r = Math.hypot(c[0], c[1], c[2]);
      const target = radius(poly) * 0.92;
      const k = 1 + (target / r - 1) * Math.max(0, slider - 0.3) / 0.7;
      return [c[0] * k, c[1] * k, c[2] * k];
    };
    const pts = cs.map((c) => project(grow(c), scale));
    g.strokeStyle = '#1d6fa5';
    g.lineWidth = 2.5;
    for (const [fa, fb] of faceNeighbourGroups(poly)) {
      g.globalAlpha = Math.min(1, slider * 1.6) * (pts[fa].z + pts[fb].z > -0.2 ? 1 : 0.35);
      g.beginPath();
      g.moveTo(pts[fa].x, pts[fa].y);
      g.lineTo(pts[fb].x, pts[fb].y);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#1d6fa5';
    pts.forEach((p) => {
      g.beginPath();
      g.arc(p.x, p.y, 4, 0, Math.PI * 2);
      g.fill();
    });
  }

  // ── Rules and readouts ────────────────────────────────────────────────

  function groups(): number[][] {
    return props.rule === 'neighbour-faces' ? faceNeighbourGroups(poly) : faceEdgeGroups(poly);
  }

  /** Faces where the rule is broken (Sonobe: a repeated colour round a face; faces: two neighbours alike). */
  function conflictFaces(): Set<number> {
    const out = new Set<number>();
    if (props.rule === 'neighbour-faces') {
      for (const [a, b] of faceNeighbourGroups(poly)) if (paint[a] >= 0 && paint[a] === paint[b]) out.add(a).add(b);
    } else {
      faceEdgeGroups(poly).forEach((grp, fi) => {
        const cs = grp.map((ei) => paint[ei]).filter((c) => c >= 0);
        if (new Set(cs).size < cs.length) out.add(fi);
      });
    }
    return out;
  }

  function maxHeight(): number {
    const sides = poly.faces[0].length;
    return sides === 3 ? 1.1 : sides === 5 ? 1.45 : 1.1;
  }

  function readoutFor(): (Node | string)[] {
    const c = counts(poly);
    const name = t(NAMES[key]);
    const row = (label: string, value: string | number) => h('span', {}, h('b', {}, `${label} `), String(value));
    const line = (...xs: Node[]) => {
      const d = h('div', {});
      d.style.cssText = 'display:flex;gap:16px;flex-wrap:wrap;font-variant-numeric:tabular-nums';
      d.append(...xs);
      return d;
    };
    switch (props.mode) {
      case 'count': {
        const what = { v: bi('вершин', 'vertices'), e: bi('рёбер', 'edges'), f: bi('граней', 'faces') }[counting];
        return [line(row(t(bi('Отмечено', 'Marked')), `${marked[counting].length} ${t(what)}`))];
      }
      case 'table':
        return [line(row('V', c.V), row('E', c.E), row('F', c.F), row('V − E + F', c.V - c.E + c.F))];
      case 'dual':
        return [
          h('p', {}, t(bi(
            `У тела «${name}» ${c.F} граней и ${c.V} вершин; у двойника наоборот: ${c.F} вершин, по одной в центре каждой грани, и ${c.V} граней. Рёбер у обоих ${c.E}.`,
            `The ${name} has ${c.F} faces and ${c.V} vertices; its dual has it the other way round: ${c.F} vertices, one at the centre of each face, and ${c.V} faces. Both have ${c.E} edges.`,
          ))),
        ];
      case 'stellate': {
        const sonobe = Math.abs(slider - SONOBE_H) < 0.02 && poly.faces[0].length === 3;
        const kepler = key === 'octahedron' && Math.abs(slider - Math.sqrt(2 / 3)) < 0.02;
        const note = sonobe
          ? bi('Это высота пирамидки Сонобе: три её грани сходятся под прямыми углами, как у угла куба.', 'This is the height of the Sonobe pyramid: its three faces meet at right angles, like a corner of a cube.')
          : kepler
            ? bi('Каждая пирамида стала правильным тетраэдром: это звезда Кеплера, два тетраэдра, проросшие друг сквозь друга.', 'Every pyramid has become a regular tetrahedron: this is Kepler\'s star, two tetrahedra grown through each other.')
            : bi('Двигайте ползунок: пирамиды на гранях растут, а число граней тела уже стало в несколько раз больше.', 'Move the slider: the pyramids on the faces grow, and the body already has several times as many faces.');
        const k = counts(shown());
        return [line(row('V', k.V), row('E', k.E), row('F', k.F)), h('p', {}, t(note))];
      }
      case 'colour': {
        const left = paint.filter((x) => x < 0).length;
        const bad = conflictFaces().size;
        return [line(row(t(bi('Без цвета', 'Uncoloured')), left), row(t(bi('Нарушений', 'Rule broken at')), bad))];
      }
    }
  }

  function setStatus(b: Bi): void {
    status.textContent = t(b);
  }

  function finish(b: Bi): void {
    setStatus(b);
    if (!done) {
      done = true;
      ctx.complete();
    }
  }

  // ── Controls ──────────────────────────────────────────────────────────

  function button(label: Bi, on: () => void, pressed?: boolean): HTMLButtonElement {
    const b = h('button.btn.small', { type: 'button', onclick: on, ...(pressed !== undefined ? { 'aria-pressed': pressed ? 'true' : 'false' } : {}) }, t(label)) as HTMLButtonElement;
    b.style.minHeight = '28px';
    return b;
  }

  function buildControls(): void {
    const parts: Node[] = [];
    if (props.solids.length > 1) {
      const sel = h('select', { 'aria-label': t(bi('Тело', 'Solid')) }) as HTMLSelectElement;
      for (const k of props.solids) sel.append(h('option', { value: k, ...(k === key ? { selected: true } : {}) }, t(NAMES[k])));
      sel.addEventListener('change', () => {
        resetSolid(sel.value as SolidKey);
        if (props.mode === 'table' && viewed.size >= Math.min(3, props.solids.length))
          finish(bi('Вы посмотрели несколько тел: у каждого выпуклого V − E + F = 2.', 'You have looked at several solids: for each convex one V − E + F = 2.'));
      });
      parts.push(sel);
    }
    if (props.mode === 'count') {
      for (const [k, label] of [['v', bi('Считать вершины', 'Count vertices')], ['e', bi('Считать рёбра', 'Count edges')], ['f', bi('Считать грани', 'Count faces')]] as const)
        parts.push(button(label, () => {
          counting = k;
          buildControls();
          draw();
        }, counting === k));
      parts.push(button(bi('Сбросить отметки', 'Clear marks'), () => {
        marked[counting] = [];
        draw();
      }));
      parts.push(button(bi('Проверить счёт', 'Check the count'), checkCount));
    }
    if (props.mode === 'dual' || props.mode === 'stellate') {
      const max = props.mode === 'dual' ? 1 : maxHeight();
      const input = h('input', { type: 'range', min: 0, max, step: 0.005, value: slider, 'aria-label': t(props.mode === 'dual' ? bi('Рост двойника', 'Growth of the dual') : bi('Высота пирамид', 'Height of the pyramids')) }) as HTMLInputElement;
      input.addEventListener('input', () => {
        slider = Number(input.value);
        draw();
        if (props.mode === 'dual' && slider > 0.95) finish(bi('Двойник вырос целиком: его вершины стоят над центрами граней исходного тела.', 'The dual has grown in full: its vertices stand over the face centres of the original solid.'));
        if (props.mode === 'stellate' && slider > 0.3) finish(bi('Пирамиды поднялись: так из тела получается звёздчатая форма.', 'The pyramids have risen: this is how a solid becomes a stellated form.'));
      });
      parts.push(input);
      if (props.mode === 'stellate' && poly.faces[0].length === 3)
        parts.push(button(bi('Высота Сонобе', 'Sonobe height'), () => {
          slider = SONOBE_H;
          input.value = String(slider);
          draw();
        }));
    }
    if (props.mode === 'colour') {
      parts.push(button(bi('Стереть цвета', 'Clear colours'), () => {
        paint = new Array(unitCount()).fill(-1);
        done = false;
        draw();
      }));
    }
    controls.replaceChildren(...parts);
  }

  function checkCount(): void {
    const c = counts(poly);
    const want = { v: c.V, e: c.E, f: c.F }[counting];
    const got = marked[counting].length;
    const what = { v: bi('вершин', 'vertices'), e: bi('рёбер', 'edges'), f: bi('граней', 'faces') }[counting];
    if (got === want) {
      if (!checkedOk.includes(counting)) checkedOk.push(counting);
      if (checkedOk.length === 3) finish(bi(`Верно: V = ${c.V}, E = ${c.E}, F = ${c.F}.`, `Right: V = ${c.V}, E = ${c.E}, F = ${c.F}.`));
      else setStatus(bi(`Верно, ${t(what, 'ru')} ${want}. Теперь посчитайте остальное.`, `Right, ${want} ${t(what, 'en')}. Now count the rest.`));
    } else
      setStatus(got < want
        ? bi(`Пока отмечено ${got}: какие-то ${t(what, 'ru')} не видны с этой стороны. Поверните тело.`, `${got} marked so far: some ${t(what, 'en')} are out of sight from this side. Turn the solid.`)
        : bi(`Отмечено ${got}, а это больше, чем есть: вероятно, что-то отмечено дважды. Сбросьте отметки и посчитайте заново.`, `${got} marked, which is more than there are: something was probably marked twice. Clear the marks and count again.`));
  }
  const checkedOk: ('v' | 'e' | 'f')[] = [];

  // ── Picking and rotation ──────────────────────────────────────────────

  function pick(mx: number, my: number): { kind: 'v' | 'e' | 'f'; i: number } | null {
    const body = poly;
    const scale = (Math.min(canvas.width, canvas.height) * 0.38) / radius(body);
    const pv = body.vertices.map((v) => project(v, scale));
    const want = props.mode === 'count' ? counting : props.rule === 'neighbour-faces' ? 'f' : 'e';
    if (want === 'v') {
      let best = -1;
      let bd = 12;
      pv.forEach((p, i) => {
        const d = Math.hypot(p.x - mx, p.y - my);
        if (p.z > -0.05 && d < bd) {
          bd = d;
          best = i;
        }
      });
      return best >= 0 ? { kind: 'v', i: best } : null;
    }
    // Front faces only: the nearest face under the pointer.
    const front = body.faces
      .map((f, i) => ({ f, i, z: f.reduce((s, vi) => s + pv[vi].z, 0) / f.length }))
      .filter(({ f }) => inside(f.map((vi) => pv[vi]), mx, my))
      .sort((a, b) => b.z - a.z)[0];
    if (want === 'f') return front ? { kind: 'f', i: front.i } : null;
    let best = -1;
    let bd = 10;
    es().forEach(([a, b], i) => {
      if (pv[a].z + pv[b].z < -0.1) return;
      const d = segDist(mx, my, pv[a], pv[b]);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best >= 0 ? { kind: 'e', i: best } : null;
  }

  function inside(poly2: Projected[], x: number, y: number): boolean {
    let c = false;
    for (let i = 0, j = poly2.length - 1; i < poly2.length; j = i++) {
      const a = poly2[i];
      const b = poly2[j];
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }

  function segDist(x: number, y: number, a: Projected, b: Projected): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy || 1;
    const s = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
    return Math.hypot(a.x + s * dx - x, a.y + s * dy - y);
  }

  function toCanvas(e: PointerEvent): [number, number] {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * canvas.width) / r.width, ((e.clientY - r.top) * canvas.height) / r.height];
  }

  let drag: { x: number; y: number; moved: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.moved) {
        yaw += dx * 0.01;
        pitch = Math.max(-1.5, Math.min(1.5, pitch + dy * 0.01));
        drag.x = e.clientX;
        drag.y = e.clientY;
        draw();
      }
      return;
    }
    if (props.mode === 'count' || props.mode === 'colour') {
      const [x, y] = toCanvas(e);
      const hv = pick(x, y);
      if (hv?.kind !== hover?.kind || hv?.i !== hover?.i) {
        hover = hv;
        draw();
      }
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    const wasDrag = drag?.moved;
    drag = null;
    if (wasDrag) return;
    const [x, y] = toCanvas(e);
    const hit = pick(x, y);
    if (!hit) return;
    if (props.mode === 'count') {
      const list = marked[hit.kind];
      const at = list.indexOf(hit.i);
      if (at >= 0) list.splice(at, 1);
      else list.push(hit.i);
      draw();
    } else if (props.mode === 'colour') {
      const k = props.colours ?? 3;
      paint[hit.i] = paint[hit.i] + 1 >= k ? -1 : paint[hit.i] + 1;
      draw();
      ctx.record({ kind: 'x.origami.colour', id: `${ctx.sectionId ?? 'colour'}`, unit: hit.i, colour: paint[hit.i] } as never);
      if (paint.every((c) => c >= 0) && conflictFaces().size === 0)
        finish(bi(`Раскраска верна: правило выполнено для всех ${unitCount()} модулей.`, `The colouring is right: the rule holds for all ${unitCount()} units.`));
    }
  });

  // Keyboard: arrows turn the solid.
  canvas.addEventListener('keydown', (e) => {
    const step = 0.12;
    if (e.key === 'ArrowLeft') yaw -= step;
    else if (e.key === 'ArrowRight') yaw += step;
    else if (e.key === 'ArrowUp') pitch = Math.max(-1.5, pitch - step);
    else if (e.key === 'ArrowDown') pitch = Math.min(1.5, pitch + step);
    else return;
    e.preventDefault();
    draw();
  });

  paint = new Array(unitCount()).fill(-1);
  buildControls();
  draw();
  if (props.mode === 'colour')
    setStatus(props.rule === 'neighbour-faces'
      ? bi('Щёлкайте по граням: каждый щелчок меняет цвет грани по кругу.', 'Click the faces: each click moves the face to the next colour.')
      : bi('Щёлкайте по рёбрам: каждое ребро — один модуль Сонобе, и щелчок меняет его цвет по кругу.', 'Click the edges: each edge is one Sonobe unit, and a click moves it to the next colour.'));

  return {
    dispose() {
      el.replaceChildren();
    },
    describe() {
      const c = counts(poly);
      const colours = props.mode === 'colour' ? ` ${t(bi('Цвета', 'Colours'))}: ${SWATCH_NAMES.slice(0, props.colours ?? 3).map((s) => t(s)).join(', ')}.` : '';
      return `${t(NAMES[key])}: V=${c.V}, E=${c.E}, F=${c.F}. ${readout.textContent ?? ''} ${status.textContent ?? ''}${colours}`;
    },
  };
}
