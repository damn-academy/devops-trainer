// The operator lab of module 8 (widget deep.operator-lab): the learner writes
// reconcile(site, k) for the Website kind and runs it as a controller-runtime
// controller runs, on the kube-lite simulator in the tab: the work queue with
// its keys, the cluster's objects, the DNS zone outside the cluster and the
// log of the informer, the worker and the API server. The engine is in
// engine.ts, the exercises in exercises.ts; the learner's code runs in the
// kube-lite sandbox (a Worker without network or storage).

import '../../../../engine/kube-lite/ui/kube.css';
import './lab.css';
import { clear, h } from '../../../../core/dom';
import { bi, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../../core/types';
import { SandboxRunner } from '../../../../engine/kube-lite/sandbox';
import type { Obj } from '../../../../engine/kube-lite/util';
import { deploymentOf, FINALIZER, OperatorSim, readyCondition, scenario, type Run } from './engine';
import { EXERCISES, PROPERTIES, type ExerciseId } from './exercises';

const L = {
  start: bi('Запустить оператор', 'Start the operator'),
  stop: bi('Остановить оператор', 'Stop the operator'),
  step: bi('Один шаг', 'One step'),
  restart: bi('Перезапустить оператор', 'Restart the operator'),
  reset: bi('Начать заново', 'Start over'),
  check: bi('Проверить сценарием', 'Run the scenario'),
  queue: bi('Очередь работ', 'Work queue'),
  cluster: bi('Кластер', 'Cluster'),
  zone: bi('Зона DNS: ConfigMap dns/zone вместо провайдера', 'DNS zone: the ConfigMap dns/zone standing in for the provider'),
  empty: bi('пусто', 'empty'),
  retry: bi('повтор через', 'retry in'),
  sec: bi('с', 's'),
  goal: bi('Цель', 'Goal'),
  reached: bi('Цель достигнута: оператор привёл кластер к желаемому и держит его.', 'Goal reached: the operator brought the cluster to the desired state and keeps it there.'),
  passed: bi('Сценарий пройден целиком.', 'The scenario passed in full.'),
  failed: bi('Сценарий не пройден: посмотрите, какие свойства не выполнены.', 'The scenario did not pass: see which properties do not hold.'),
  noWorker: bi('Этот браузер не умеет запускать Web Worker, а код ученика без песочницы тренажёр не выполняет.', 'This browser cannot start a Web Worker, and the trainer does not run learner code without the sandbox.'),
  sandbox: bi('Код выполняется в отдельной среде без сети и без доступа к хранилищу тренажёра, не дольше 200 мс за вызов. Кластером здесь служит симулятор во вкладке.', 'The code runs in an isolated worker without network or access to the trainer’s storage, at most 200 ms per call. The cluster here is the simulator in the tab.'),
  stopped: bi('оператор остановлен', 'the operator is stopped'),
};

const fmtSite = (s: Obj | undefined) => {
  if (!s) return [h('p.ol-note', {}, 'Website blog: —')];
  const ready = readyCondition(s);
  return [
    h('p', {}, `Website ${s.metadata.name}: replicas ${s.spec.replicas}, generation ${s.metadata.generation}`),
    h('p', {}, `finalizers: ${(s.metadata.finalizers ?? []).join(', ') || '—'}`),
    s.metadata.deletionTimestamp ? h('p.ol-deleting', {}, `deletionTimestamp: ${s.metadata.deletionTimestamp}`) : null,
    h('p', {}, ready ? `Ready=${ready.status} (${ready.reason}), observedGeneration ${ready.observedGeneration}` : 'status: —'),
  ].filter(Boolean) as HTMLElement[];
};

function mount(root: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const ex = EXERCISES[((props ?? {}) as { exercise?: ExerciseId }).exercise ?? 'reconcile'];
  const runner = SandboxRunner.available() ? new SandboxRunner(200) : null;
  const run: Run | null = runner ? (code, obj, world) => runner.run(code, obj, world) : null;
  let sim = new OperatorSim();
  let timer: ReturnType<typeof setInterval> | null = null;
  let busy = false;
  let done = false;
  let disposed = false;

  const code = h('textarea.kl-code', { spellcheck: 'false', 'aria-label': 'reconcile', rows: 22 }) as HTMLTextAreaElement;
  code.value = ex.starter;
  const status = h('p.kl-status', { 'aria-live': 'polite' });
  const queueCol = h('div.ol-col');
  const clusterCol = h('div.ol-col');
  const zoneCol = h('div.ol-col.outside');
  const actions = h('div.kx-row');
  const props_ = h('ul.ol-props');
  const log = h('pre.kx-pre.kl-log.ol-log', { 'aria-live': 'polite' });

  const finish = (why: string) => {
    if (done) return;
    done = true;
    ctx.record({ kind: 'x.deep.operator.goal', exercise: ex.id, why });
    ctx.complete();
  };

  const draw = () => {
    clear(queueCol); clear(clusterCol); clear(zoneCol); clear(actions);
    queueCol.append(h('h6', {}, t(L.queue)));
    if (!sim.running) queueCol.append(h('p.ol-note', {}, t(L.stopped)));
    for (const k of sim.queue) queueCol.append(h('span.ol-key', {}, k));
    for (const [k, x] of sim.later) queueCol.append(h('span.ol-key.retry', {}, `${k} · ${t(L.retry)} ${x.at - sim.tick} ${t(L.sec)}`));
    if (sim.running && !sim.queue.length && !sim.later.size) queueCol.append(h('p.ol-note', {}, t(L.empty)));
    clusterCol.append(h('h6', {}, t(L.cluster)), ...fmtSite(sim.website()));
    const d = deploymentOf(sim);
    clusterCol.append(h('p', {}, d ? `Deployment ${d.metadata.name}: ${d.status?.readyReplicas ?? 0}/${d.spec.replicas} ready, owner ${(d.metadata.ownerReferences ?? []).map((r: Obj) => `${r.kind} ${r.name}`).join(', ') || '—'}` : 'Deployment blog: —'));
    zoneCol.append(h('h6', {}, t(L.zone)));
    const data = sim.c.get('ConfigMap', 'dns', 'zone')?.data ?? {};
    const rows = Object.entries(data);
    if (!rows.length) zoneCol.append(h('p.ol-note', {}, t(L.empty)));
    for (const [k, v] of rows) zoneCol.append(h('p', {}, `${v}  ← ${k}`));
    for (const a of ex.actions) {
      if (a.when && !a.when(sim)) continue;
      actions.append(h('button.btn.ghost.small', { type: 'button', onclick: () => { sim.act(t(a.label), a.run); draw(); } }, t(a.label)));
    }
    clear(log);
    for (const l of sim.log.slice(-40)) log.append(h(`span.${l.who}`, {}, `${l.who.padEnd(8)} ${l.text}\n`));
    log.scrollTop = log.scrollHeight;
    if (!ex.scenario && !done && ex.reached(sim)) finish('state');
    status.className = done ? 'kl-status ok' : 'kl-status';
    status.textContent = done && !ex.scenario ? t(L.reached) : `${t(L.goal)}: ${t(ex.goal)}`;
  };

  const tick = async () => {
    if (busy || disposed) return;
    if (!run) {
      status.className = 'kl-status err';
      status.textContent = t(L.noWorker);
      stop();
      return;
    }
    busy = true;
    await sim.step(code.value, run);
    busy = false;
    draw();
  };
  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
    startBtn.textContent = t(L.start);
  };
  const startBtn = h('button.btn.primary.small', { type: 'button', onclick: () => {
    if (timer) return stop();
    timer = setInterval(() => void tick(), 900);
    startBtn.textContent = t(L.stop);
    void tick();
  } }, t(L.start));
  const stepBtn = h('button.btn.small', { type: 'button', onclick: () => void tick() }, t(L.step));
  const restartBtn = h('button.btn.small', { type: 'button', onclick: () => { sim.stop(); sim.start(); draw(); } }, t(L.restart));
  const resetBtn = h('button.btn.ghost.small', { type: 'button', onclick: () => { stop(); sim = new OperatorSim(); draw(); } }, t(L.reset));
  const checkBtn = h('button.btn.primary.small', { type: 'button', onclick: async () => {
    if (!run) return;
    stop();
    checkBtn.setAttribute('disabled', '');
    const res = await scenario(code.value, run);
    checkBtn.removeAttribute('disabled');
    clear(props_);
    for (const p of res) props_.append(h(`li.${p.ok ? 'ok' : 'no'}`, {}, t(PROPERTIES[p.id])));
    const all = res.every((p) => p.ok);
    status.className = all ? 'kl-status ok' : 'kl-status err';
    status.textContent = t(all ? L.passed : L.failed);
    if (all) finish('scenario');
  } }, t(L.check));

  clear(root);
  root.append(h('div.kx', {},
    h('div.kx-row', {}, startBtn, stepBtn, restartBtn, resetBtn, ...(ex.scenario ? [checkBtn] : [])),
    code,
    h('p.kx-note', {}, t(L.sandbox)),
    actions,
    h('div.ol-cols', {}, queueCol, clusterCol, zoneCol),
    status,
    props_,
    log,
  ));
  draw();
  return {
    dispose() {
      disposed = true;
      stop();
      runner?.dispose();
    },
    describe: () => `Operator lab (${ex.id}, finalizer ${FINALIZER}): ${sim.calls} reconcile calls; ${status.textContent ?? ''}`,
  };
}

export const mountOperatorLab = mount;
