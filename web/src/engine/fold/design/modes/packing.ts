// Living models of module 14: the tree editor, circle packing, rivers and the
// molecules that turn a packing into a crease pattern.

import { h, s } from '../../../../core/dom';
import { bi, count, t, type Bi } from '../../../../core/i18n';
import { area } from '../geom';
import { foldFlat, silhouette, toFold } from '../flatfold';
import { activePolygons, creasesFromPacking, insetPolygon } from '../molecule';
import { optimise, packingReport, ringPlacement, riverField } from '../packing';
import { addLeaf, degree, leafEdge, leafPairs, leaves, pathsFrom, preset, PRESET_IDS, PRESET_TITLES, removeLeaf, resolveTree, setLength, validate } from '../tree';
import type { Crease, DesignTask, LeafPlacement, PresetId, Tree, Vec } from '../types';
import { button, card, fmtNum, select, sheetPoint, slider, status, toggle } from '../ui/kit';
import { circle, creaseLine, label, line, PAD, paper, poly, px, sheetSvg, SIZE, X, Y } from '../ui/sheet';
import type { ModeApi, ModeCtx } from './types';

const leafName = (t0: Tree, id: string): Bi => t0.nodes.find((n) => n.id === id)?.label ?? bi(`клапан ${id}`, `flap ${id}`);

// ── Tree editor ─────────────────────────────────────────────────────────

export function treeMode(c: ModeCtx): ModeApi {
  const task = c.task?.kind === 'tree' ? c.task : undefined;
  let tree: Tree = c.props.preset ? preset(c.props.preset) : task ? { nodes: [{ id: 'a', at: [0.5, 0.6] }, { id: 'b', at: [0.5, 0.35] }], edges: [{ a: 'a', b: 'b', len: 1 }] } : preset('beetle');
  let sel: string | null = null;
  const st = status();
  const cd = card();
  const svg = s('svg.fd-tree', { viewBox: '0 0 400 400', role: 'img', 'aria-label': t(bi('Дерево модели', 'The tree of the model')) }) as SVGSVGElement;
  const table = h('div.fd-table');
  const pt = (e: PointerEvent): Vec => {
    const r = svg.getBoundingClientRect();
    return [Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width)), Math.max(0.02, Math.min(0.98, 1 - (e.clientY - r.top) / r.height))];
  };
  let drag: string | null = null, moved = false;
  const geoLen = (a: Vec, b: Vec) => Math.max(0.1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * 40) / 10);
  function draw() {
    svg.replaceChildren();
    for (const e of tree.edges) {
      const A = tree.nodes.find((n) => n.id === e.a)!.at, B = tree.nodes.find((n) => n.id === e.b)!.at;
      svg.append(s('line.fd-stick', { x1: A[0] * 400, y1: (1 - A[1]) * 400, x2: B[0] * 400, y2: (1 - B[1]) * 400 }));
      svg.append(s('text.fd-len', { x: ((A[0] + B[0]) / 2) * 400 + 6, y: (1 - (A[1] + B[1]) / 2) * 400 - 4 }, fmtNum(e.len, 1)));
    }
    const ls = new Set(leaves(tree));
    for (const n of tree.nodes) {
      const g = s('g.fd-node' + (ls.has(n.id) ? '.fd-leaf' : '') + (sel === n.id ? '.fd-sel' : ''), { tabindex: 0, role: 'button', 'aria-label': t(n.label ?? bi(ls.has(n.id) ? 'лист дерева' : 'узел дерева', ls.has(n.id) ? 'leaf of the tree' : 'node of the tree')) });
      g.append(s('circle', { cx: n.at[0] * 400, cy: (1 - n.at[1]) * 400, r: ls.has(n.id) ? 9 : 7 }));
      if (n.label) g.append(s('text.fd-label', { x: n.at[0] * 400, y: (1 - n.at[1]) * 400 - 13, 'text-anchor': 'middle' }, t(n.label)));
      g.addEventListener('pointerdown', (e) => { e.stopPropagation(); drag = n.id; moved = false; svg.setPointerCapture((e as PointerEvent).pointerId); });
      g.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { sel = n.id; update(); } });
      svg.append(g);
    }
  }
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    moved = true;
    const p = pt(e);
    tree = { ...tree, nodes: tree.nodes.map((n) => (n.id === drag ? { ...n, at: p } : n)) };
    for (const e2 of tree.edges.filter((x) => x.a === drag || x.b === drag)) {
      const A = tree.nodes.find((n) => n.id === e2.a)!.at, B = tree.nodes.find((n) => n.id === e2.b)!.at;
      tree = setLength(tree, e2.a, e2.b, geoLen(A, B));
    }
    update();
  });
  svg.addEventListener('pointerup', (e) => {
    if (drag && !moved) { sel = drag; drag = null; update(); return; }
    if (drag) { drag = null; update(); return; }
    if (sel) {
      const p = pt(e);
      const from = tree.nodes.find((n) => n.id === sel)!.at;
      const r = addLeaf(tree, sel, p, geoLen(from, p));
      tree = r.tree;
      sel = r.id;
      update();
    }
  });
  function update() {
    draw();
    const ls = leaves(tree);
    const bad = validate(tree);
    st.set(bad ? bi('Дерево пока не годится: у него должно быть хотя бы два листа.', 'The tree is not ready yet: it needs at least two leaves.') : bi(`У дерева ${count(ls.length, ['лист', 'листа', 'листьев'], ['leaf', 'leaves'])}, значит, у базы будет ${ls.length} ${ls.length % 10 === 1 && ls.length % 100 !== 11 ? 'клапан' : ls.length % 10 >= 2 && ls.length % 10 <= 4 && (ls.length % 100 < 10 || ls.length % 100 >= 20) ? 'клапана' : 'клапанов'}.`, `The tree has ${ls.length} leaves, so the base will have ${ls.length} flaps.`));
    table.replaceChildren();
    if (sel && ls.includes(sel)) {
      const ps = pathsFrom(tree, sel);
      table.append(h('p', {}, t(bi(`Длины путей по дереву от листа «${t(leafName(tree, sel), 'ru')}» до остальных листьев:`, `Path lengths along the tree from the leaf “${t(leafName(tree, sel), 'en')}” to the other leaves:`))));
      table.append(h('table', {}, ...ls.filter((x) => x !== sel).map((x) => h('tr', {}, h('td', {}, t(leafName(tree, x))), h('td', {}, fmtNum(ps.get(x)!.d, 1))))));
    } else table.append(h('p.muted', {}, t(bi('Щёлкните лист, чтобы увидеть длины путей от него до остальных листьев.', 'Click a leaf to see the path lengths from it to the other leaves.'))));
    if (task) {
      const lens = ls.map((id) => leafEdge(tree, id)).sort((a, b) => a - b);
      const want = task.lengths ? [...task.lengths].sort((a, b) => a - b) : null;
      const ok = !bad && ls.length === task.leaves && (!want || (want.length === lens.length && want.every((w, i) => Math.abs(w - lens[i]) < 0.051)));
      c.report({ pass: ok, score: ok ? 1 : 0, seen: `${ls.length} leaves` });
    }
  }
  const controls = h('div.fd-controls', {},
    button(bi('Удалить лист', 'Remove the leaf'), () => { if (sel && degree(tree, sel) === 1 && tree.nodes.length > 2) { tree = removeLeaf(tree, sel); sel = null; update(); } }),
    button(bi('Очистить', 'Clear'), () => { tree = { nodes: [{ id: 'a', at: [0.5, 0.6] }, { id: 'b', at: [0.5, 0.35] }], edges: [{ a: 'a', b: 'b', len: 1 }] }; sel = 'a'; update(); }),
    button(bi('Жук', 'Beetle'), () => { tree = preset('beetle'); sel = null; update(); }),
    select(bi('Готовое дерево', 'Ready-made tree'), PRESET_IDS.map((id) => ({ id, label: PRESET_TITLES[id] })), (c.props.preset ?? 'beetle') as PresetId, (v) => { tree = preset(v); sel = null; update(); }),
  );
  c.host.append(st.el, h('div.fd-row', {}, svg, table), controls, cd.el);
  cd.clear();
  update();
  return { dispose() {}, describe: () => `tree: ${leaves(tree).length} leaves` };
}

// ── Circles, rivers, molecules ──────────────────────────────────────────

/** The tree of a placement mode: from the task, from the preset, or the beetle. */
function startTree(c: ModeCtx): Tree {
  const tk = c.task;
  if (tk && 'tree' in tk) return resolveTree(tk.tree);
  return preset(c.props.preset ?? 'lizard');
}

function startPlacement(c: ModeCtx, tr: Tree): LeafPlacement {
  const tk = c.task;
  if (tk && (tk.kind === 'find-overlap' || tk.kind === 'scale')) return { ...tk.placement };
  if (c.props.placement) return { ...c.props.placement };
  return ringPlacement(tr);
}

export function packingMode(c: ModeCtx, kind: 'circles' | 'rivers' | 'molecule'): ModeApi {
  const task = c.task;
  const tree = startTree(c);
  const ids = leaves(tree);
  const initial = startPlacement(c, tree);
  let place: LeafPlacement = kind === 'molecule' && !c.props.placement && !task ? optimise(tree).placement : { ...initial };
  const locked = task?.kind === 'find-overlap' || task?.kind === 'scale';
  const pairs = leafPairs(tree);
  const ratio = (p: { a: string; b: string; d: number }) => Math.hypot(place[p.a][0] - place[p.b][0], place[p.a][1] - place[p.b][1]) / p.d;
  // the scale circles are drawn at
  let target = task?.kind === 'pack' ? task.minScale : packingReport(tree, place).scale;
  if (task?.kind === 'find-overlap') {
    const rs = pairs.map(ratio).sort((a, b) => a - b);
    target = (rs[0] + (rs[1] ?? rs[0] * 2)) / 2;
  }
  const st = status();
  const cd = card();
  const svg = sheetSvg(t(bi('Квадрат листа с кругами клапанов', 'The square sheet with the circles of the flaps')));
  const riverImg = s('image', { x: PAD, y: PAD, width: SIZE, height: SIZE, preserveAspectRatio: 'none' });
  const gRiver = s('g'), gMain = s('g'), gTop = s('g');
  svg.append(paper(), riverImg, gRiver, gMain, gTop);
  const mini = s('svg.fd-mini', { viewBox: '0 0 200 200', role: 'img', 'aria-label': t(bi('Дерево модели', 'The tree of the model')) }) as SVGSVGElement;
  let hiEdge: string | null = null;
  let picked: string[] = [];
  let stepNo = kind === 'molecule' ? 5 : 0;
  let inset = 0;
  let showFold = false;
  let answer = '';

  function drawMini() {
    mini.replaceChildren();
    for (const e of tree.edges) {
      const A = tree.nodes.find((n) => n.id === e.a)!.at, B = tree.nodes.find((n) => n.id === e.b)!.at;
      const on = hiEdge === `${e.a}-${e.b}`;
      mini.append(s('line' + (on ? '.fd-stick.fd-hi' : '.fd-stick'), { x1: A[0] * 200, y1: (1 - A[1]) * 200, x2: B[0] * 200, y2: (1 - B[1]) * 200 }));
    }
    for (const n of tree.nodes) mini.append(s('circle.fd-mini-node', { cx: n.at[0] * 200, cy: (1 - n.at[1]) * 200, r: ids.includes(n.id) ? 4 : 3 }));
  }

  let rafRiver = 0;
  function drawRivers(m: number) {
    if (kind === 'circles' || typeof document === 'undefined') { riverImg.removeAttribute('href'); return; }
    cancelAnimationFrame(rafRiver);
    rafRiver = requestAnimationFrame(() => {
      const N = 160;
      const cv = document.createElement('canvas');
      cv.width = N; cv.height = N;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      const img = ctx.createImageData(N, N);
      const f = riverField(tree, place, m);
      const hues = new Map<string, number>();
      tree.edges.forEach((e, i) => hues.set(`${e.a}-${e.b}`, i));
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const r = f([(x + 0.5) / N, 1 - (y + 0.5) / N]);
          const o = (y * N + x) * 4;
          if (r.kind === 'river') {
            const k = hues.get(r.id) ?? 0;
            const hi = hiEdge === r.id;
            img.data[o] = hi ? 230 : 120 + ((k * 53) % 90); img.data[o + 1] = hi ? 150 : 160 + ((k * 37) % 60); img.data[o + 2] = hi ? 60 : 200; img.data[o + 3] = hi ? 170 : 110;
          }
        }
      ctx.putImageData(img, 0, 0);
      riverImg.setAttribute('href', cv.toDataURL());
    });
  }

  function update() {
    const rep = packingReport(tree, place, target);
    const own = packingReport(tree, place).scale;
    gRiver.replaceChildren(); gMain.replaceChildren(); gTop.replaceChildren();
    drawRivers(target);
    const showCircles = kind !== 'molecule' || stepNo <= 1;
    // circles
    if (showCircles)
      for (const id of ids) {
        const bad = rep.overlaps.some((o) => o.a === id || o.b === id) && task?.kind !== 'find-overlap';
        const el = circle(place[id], target * leafEdge(tree, id), 'fd-flap' + (bad ? ' fd-bad' : '') + (picked.includes(id) ? ' fd-sel' : ''));
        el.addEventListener('click', (e) => { e.stopPropagation(); clickLeaf(id); });
        gMain.append(el);
      }
    // active paths and overlaps
    const act = new Set(rep.active.map((a) => `${a.a}|${a.b}`));
    for (const p of pairs) {
      if (act.has(`${p.a}|${p.b}`) && (kind !== 'molecule' || stepNo >= 1)) gMain.append(line(place[p.a], place[p.b], 'fd-active'));
      if (task?.kind !== 'find-overlap' && rep.overlaps.some((o) => o.a === p.a && o.b === p.b)) gMain.append(line(place[p.a], place[p.b], 'fd-overlap'));
    }
    if (kind === 'molecule') drawMolecule(target);
    for (const id of ids) {
      const dot = circle(place[id], 0.012, 'fd-dot', { tabindex: 0, role: 'button', 'aria-label': t(leafName(tree, id)) });
      dot.addEventListener('pointerdown', (e) => startDrag(e as PointerEvent, id));
      dot.addEventListener('click', (e) => { e.stopPropagation(); clickLeaf(id); });
      gTop.append(dot, label(place[id], t(leafName(tree, id)), 'fd-label', -10));
    }
    drawMini();
    // status
    if (task?.kind === 'find-overlap') st.set(bi('Одна пара кругов перекрывается. Щёлкните по очереди два круга этой пары.', 'One pair of circles overlaps. Click the two circles of that pair one after the other.'));
    else if (task?.kind === 'scale') st.set(bi('Найдите масштаб базы для этого расположения и введите его с точностью до сотых.', 'Find the scale of the base for this placement and type it to two decimals.'));
    else if (rep.outside.length) st.set(bi('Кончик одного из клапанов оказался за краем бумаги, а он должен лежать на листе.', 'One of the leaves is off the sheet: the tip of a flap must lie on the paper.'), 'err');
    else if (rep.overlaps.length) {
      const o = rep.overlaps[0];
      st.set(bi(`Круги «${t(leafName(tree, o.a), 'ru')}» и «${t(leafName(tree, o.b), 'ru')}» перекрываются: расстояние между ними на бумаге равно ${fmtNum(o.have)} стороны листа, а клапанам нужно ${fmtNum(o.need)}.`, `The circles “${t(leafName(tree, o.a), 'en')}” and “${t(leafName(tree, o.b), 'en')}” overlap: there is ${fmtNum(o.have)} of paper between them, and the flaps need ${fmtNum(o.need)}.`), 'err');
    } else st.set(bi(`Круги не перекрываются. Масштаб базы равен ${fmtNum(own)}: клапан длиной в одну единицу дерева займёт ${fmtNum(own)} стороны листа.`, `No overlaps. The scale of the base is ${fmtNum(own)}: a flap one tree unit long takes ${fmtNum(own)} of the side of the sheet.`), 'ok');
    // goals
    if (task?.kind === 'pack') {
      const ok = rep.overlaps.length === 0 && rep.outside.length === 0;
      c.report({ pass: ok, score: ok ? 1 : 0, seen: `scale ${own.toFixed(3)}` });
    }
  }

  function clickLeaf(id: string) {
    cd.show(leafName(tree, id), [
      bi(`Кончик этого клапана лежит в центре круга. Радиус круга равен длине клапана на бумаге: ${fmtNum(leafEdge(tree, id), 1)} единицы дерева × масштаб ${fmtNum(target)} = ${fmtNum(leafEdge(tree, id) * target)} стороны листа.`, `The tip of this flap lies at the centre of the circle. The radius is the length of the flap on paper: ${fmtNum(leafEdge(tree, id), 1)} tree units × scale ${fmtNum(target)} = ${fmtNum(leafEdge(tree, id) * target)} of the side of the sheet.`),
      bi('Бумага внутри круга уйдёт на этот клапан, поэтому круги соседних клапанов не должны перекрываться.', 'The paper inside the circle goes into this flap, so the circles of neighbouring flaps must not overlap.'),
    ]);
    if (task?.kind === 'find-overlap') {
      picked = [...picked.filter((x) => x !== id), id].slice(-2);
      if (picked.length === 2) {
        const worst = [...pairs].sort((a, b) => ratio(a) - ratio(b))[0];
        const ok = (picked[0] === worst.a && picked[1] === worst.b) || (picked[0] === worst.b && picked[1] === worst.a);
        c.report({ pass: ok, score: ok ? 1 : 0, seen: picked.join('+') });
        st.set(ok ? bi('Верно: эти два клапана требуют больше бумаги, чем есть между их кончиками.', 'Right: these two flaps need more paper than there is between their tips.') : bi('Эти два круга не перекрываются. Найдите пару клапанов, у которых расстояние между кончиками меньше суммы радиусов и ширины рек между ними.', 'These two circles do not overlap. Look for the pair whose tips are closer than the sum of their radii and the rivers between them.'), ok ? 'ok' : 'warn');
      }
    }
    update();
  }

  function startDrag(e: PointerEvent, id: string) {
    if (locked) return;
    e.stopPropagation();
    svg.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const p = sheetPoint(svg, ev, PAD, SIZE);
      place = { ...place, [id]: [Math.max(0, Math.min(1, p[0])), Math.max(0, Math.min(1, p[1]))] };
      if (task?.kind !== 'pack') target = Math.min(target, Math.max(0.01, packingReport(tree, place).scale)) || target;
      update();
    };
    const up = () => { svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
  }

  svg.addEventListener('click', (e) => {
    if (kind === 'circles') return;
    const p = sheetPoint(svg, e as MouseEvent, PAD, SIZE);
    const r = riverField(tree, place, target)(p);
    if (r.kind === 'river') {
      hiEdge = r.id;
      const [a, b] = r.id.split('-');
      const edge = tree.edges.find((x) => x.a === a && x.b === b)!;
      cd.show(bi('Река', 'River'), [
        bi(`Эта полоса изображает ребро дерева длиной ${fmtNum(edge.len, 1)}, которое соединяет два узла внутри модели. На бумаге ребро становится рекой шириной ${fmtNum(edge.len * target)}, то есть полосой, которая уйдёт на участок тела между клапанами.`, `This band is an edge of the tree between nodes inside the model, ${fmtNum(edge.len, 1)} long. On paper it becomes a river ${fmtNum(edge.len * target)} wide: a band that goes into the part of the body between the flaps.`),
        bi('Справа на дереве это ребро подсвечено.', 'The edge is highlighted on the tree on the right.'),
      ]);
      update();
    }
  });

  // molecule drawing
  let lastCp: Crease[] = [];
  function drawMolecule(m: number) {
    const polys = activePolygons(tree, place, m);
    if (stepNo >= 2)
      for (const pg of polys) {
        const el = poly(pg.pts, 'fd-poly' + (pg.supported ? '' : ' fd-unsupported'));
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          cd.show(bi(`Активный многоугольник из ${pg.leaves.length} вершин`, `Active polygon with ${pg.leaves.length} corners`), [
            pg.supported ? bi('Стороны этого многоугольника служат активными путями. Внутри него строится своя молекула складок, независимо от соседних многоугольников.', 'Its sides are active paths. A molecule of creases is built inside it, independently of the neighbouring polygons.') : bi('Этот многоугольник не выпуклый, и программа не строит для него молекулу. Подвиньте кончики клапанов, чтобы активные пути разбили его на выпуклые части.', 'This polygon is not convex, and the model builds no molecule for it. Move the flap tips so that the active paths split it into convex parts.'),
          ]);
        });
        gMain.append(el);
        if (inset > 0 && pg.supported) {
          const D = pg.leaves.map((a) => pg.leaves.map((b) => (a === b ? 0 : m * pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a))!.d)));
          const r = insetPolygon(pg.pts, D, inset * 0.3);
          gMain.append(poly(r.pts, 'fd-inset'));
        }
      }
    if (stepNo >= 3) {
      const { cp } = creasesFromPacking(tree, place, m);
      lastCp = cp.creases;
      for (const cr of cp.creases) {
        if (cr.role === 'hinge' && stepNo < 4) continue;
        if (cr.role === 'axial' && stepNo < 3) continue;
        const el = creaseLine(cr, { tabindex: 0 });
        el.addEventListener('click', (e) => { e.stopPropagation(); creaseCard(cr); });
        gMain.append(el);
      }
      if (stepNo >= 5 && showFold) {
        const f = foldFlat({ boundary: cp.boundary, creases: cp.creases.filter((x) => x.role !== 'axial') });
        if (!f.conflicts.length) {
          const sil = silhouette(f);
          if (Math.abs(area(sil)) > 1e-6) gTop.append(poly(sil, 'fd-shadow'));
        } else gTop.append(s('text.fd-label', { x: PAD + SIZE / 2, y: PAD + 16, 'text-anchor': 'middle' }, t(bi('Тень базы не построена, потому что в узоре не хватает сгибов между молекулами.', 'No shadow of the base: the pattern lacks creases between the molecules.'))));
      }
    }
  }

  function creaseCard(cr: Crease) {
    const what: Record<string, Bi> = {
      axial: bi('Осевой сгиб. Он идёт по активному пути, и в сложенной базе все осевые сгибы ложатся на одну линию, ось базы.', 'Axial crease. It runs along an active path, and in the folded base all axial creases lie on one line, the axis of the base.'),
      ridge: bi('Сгиб по гребню. Он идёт по биссектрисе угла многоугольника и в базе становится ребром, по которому сходятся слои одного клапана.', 'Ridge crease. It runs along the bisector of a corner of the polygon and becomes the edge where the layers of one flap meet in the base.'),
      hinge: bi('Шарнирный сгиб. Он перпендикулярен стороне многоугольника и в базе становится границей между соседними клапанами, вокруг которой клапан поворачивается.', 'Hinge crease. It is perpendicular to a side of the polygon and becomes the boundary between neighbouring flaps, about which a flap swings.'),
      gusset: bi('Разделяющий сгиб. Здесь сокращённый путь между двумя вершинами стал активным, и многоугольник разделился на два многоугольника, которые дальше сжимаются по отдельности.', 'Splitting crease. Here the reduced path between two corners became active, and the polygon split into two that shrink separately from here on.'),
    };
    cd.show(bi('Линия сгиба', 'Crease'), [what[cr.role ?? 'axial'] ?? what.axial]);
  }

  // controls
  const controls = h('div.fd-controls');
  const tries: number[] = [];
  const log = h('p.fd-hint');
  if (!locked) {
    controls.append(
      button(bi('Подобрать', 'Fit'), () => {
        const o = optimise(tree, place, { seed: 7 + tries.length });
        place = o.placement;
        if (task?.kind !== 'pack') target = o.scale;
        tries.push(o.scale);
        log.textContent = t(bi(`Масштаб после каждой попытки: ${tries.map((x, i) => `${i + 1}) ${fmtNum(x, 3)}`).join(', ')}.`, `Tries: ${tries.map((x, i) => `${i + 1}) ${fmtNum(x, 3)}`).join(', ')}.`));
        update();
      }),
      button(bi('Сбросить', 'Reset'), () => { place = { ...initial }; if (task?.kind !== 'pack') target = packingReport(tree, place).scale; update(); }),
      button(bi('Перемешать', 'Shuffle'), () => { place = Object.fromEntries(ids.map((id) => [id, [Math.random(), Math.random()] as Vec])); if (task?.kind !== 'pack') target = Math.max(0.05, packingReport(tree, place).scale); update(); }),
    );
    if (task?.kind !== 'pack') controls.append(slider(bi('Масштаб', 'Scale'), 0.05, 0.8, 0.005, target, (v) => { target = v; update(); }).el);
  }
  if (task?.kind === 'scale') {
    const inp = h('input.fd-answer', { type: 'text', inputmode: 'decimal', 'aria-label': t(bi('Масштаб базы', 'Scale of the base')), placeholder: '0,00' }) as HTMLInputElement;
    const check = () => {
      answer = inp.value.replace(',', '.').trim();
      const want = packingReport(tree, place).scale;
      const v = Number(answer);
      const ok = Number.isFinite(v) && Math.abs(v - want) <= 0.0051;
      c.report({ pass: ok, score: ok ? 1 : 0, seen: answer });
      st.set(ok ? bi('Верно.', 'Right.') : bi('Пока неверно. Масштаб равен наименьшему отношению расстояния между двумя кончиками к длине пути между ними по дереву.', 'Not yet. The scale is the smallest ratio of the distance between two tips to the length of the path between them along the tree.'), ok ? 'ok' : 'warn');
    };
    controls.append(h('label.fd-select', {}, h('span.fd-lab', {}, t(bi('Масштаб базы', 'Scale of the base'))), inp), button(bi('Проверить', 'Check'), check));
  }
  if (kind === 'molecule') {
    const names: Bi[] = [bi('упаковка кругов', 'the circle packing'), bi('активные пути', 'active paths'), bi('активные многоугольники', 'active polygons'), bi('осевые сгибы и сгибы по гребням', 'axial creases and ridges'), bi('шарнирные сгибы', 'hinge creases'), bi('весь узор', 'the whole pattern')];
    const stepLab = h('span.fd-val', {}, t(names[stepNo]));
    controls.append(
      button(bi('◀ Шаг назад', '◀ Step back'), () => { stepNo = Math.max(0, stepNo - 1); stepLab.textContent = t(names[stepNo]); update(); }),
      button(bi('▶ Следующий шаг', '▶ Next step'), () => { stepNo = Math.min(5, stepNo + 1); stepLab.textContent = t(names[stepNo]); update(); }),
      stepLab,
      slider(bi('Сдвиг сторон', 'Move the sides'), 0, 1, 0.01, 0, (v) => { inset = v; if (stepNo < 2) stepNo = 2; update(); }).el,
      toggle(bi('Сложить', 'Fold'), false, (v) => { showFold = v; stepNo = 5; update(); }),

    );
  }
  if (!locked) controls.append(
      button(bi('Скачать FOLD', 'Download FOLD'), () => {
        const fold = toFold({ boundary: [[0, 0], [1, 0], [1, 1], [0, 1]], creases: lastCp.length ? lastCp : creasesFromPacking(tree, place, target).cp.creases });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(fold, null, 1)], { type: 'application/json' }));
        a.download = 'design.fold';
        a.click();
      }));
  c.host.append(st.el, h('div.fd-row', {}, svg, h('div.fd-side', {}, mini, h('p.fd-legend', {}, t(legend(kind))))), controls, log, cd.el);
  cd.clear();
  update();
  return { dispose() { cancelAnimationFrame(rafRiver); }, describe: () => `${kind}: scale ${packingReport(tree, place).scale.toFixed(3)}` };
}

function legend(kind: string): Bi {
  if (kind === 'molecule') return bi('Чёрные линии показывают осевые сгибы, красные — сгибы по гребням, синие — шарнирные сгибы, зелёные — разделяющие сгибы. Щёлкните линию, чтобы прочитать, что она делает.', 'Black lines are axial creases, red ones ridges, blue ones hinge creases, green ones splitting creases. Click a line to have it explained.');
  if (kind === 'rivers') return bi('Круги изображают клапаны, а цветные полосы изображают реки, то есть рёбра дерева внутри модели. Щёлкните реку, и её ребро подсветится на дереве.', 'Circles are flaps, coloured bands are rivers, the edges of the tree inside the model. Click a river to highlight its edge on the tree.');
  return bi('Точка отмечает кончик клапана, а круг вокруг неё — бумагу, которая уйдёт на этот клапан. Тёмная линия соединяет клапаны, круги которых касаются, а красная линия соединяет клапаны, круги которых перекрываются.', 'A dot is the tip of a flap, a circle the paper that goes into the flap. A dark line joins flaps whose circles touch, a red one those whose circles overlap.');
}

export { px, X, Y };
export type { DesignTask };
