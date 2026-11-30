// The lesson's practice on the real cluster in the tab (kube.wasm and one
// worker node in the RV64 emulator, src/engine/kube-wasm/tab-cluster.ts).
// The section tells which tasks of the lesson run on both engines, which
// need the training image set and which stay in the simulator and why, and
// switches the lesson's terminals between the engines. A lesson whose tasks
// all stay in the simulator gets a free kubectl terminal on the real
// cluster instead. The section is complete as soon as it is shown.

import './kube.css';
import { clear, h } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import { registry } from '../../../core/registry';
import type { Mounted, Section, Task, WidgetCtx, WidgetReg } from '../../../core/types';
import { ENGINE_L, enginePref, loadEnginePref, onEnginePref, realCapability, setEnginePref, taskOnReal } from '../../../app/real-engine';
import type { Bi } from '../../../core/i18n';

/** The published node's own page (kubectl prompt and node console), which the Sandbox frames. */
export const REAL_CLUSTER_PATH = 'src/engine/kube-wasm/node.html?node=/rv64/node/node.json';

// The lesson page's terminal (its modules touch the document when loaded).
const page = () => Promise.all([import('../../../app/terminal-section')]);
const para = (text: Bi) => h('p', {}, t(text));

const L = {
  title: bi('Те же задания на настоящем Kubernetes', 'The same tasks on real Kubernetes'),
  intro: bi('Терминалы этого урока могут работать не только в симуляторе, но и в настоящем кластере, который запускается прямо в этой вкладке. Переключатель стоит над каждым терминалом, а кнопка ниже переключает их все сразу. Выбор запоминается, и вернуться в симулятор можно в любой момент.', 'The terminals of this lesson can run not only in the simulator but also on a real cluster started right in this tab. The switch is above every terminal, and the button below switches all of them at once. The choice is remembered, and you can go back to the simulator at any time.'),
  toReal: bi('Перевести терминалы урока на настоящий кластер', 'Move the lesson’s terminals to the real cluster'),
  toSim: bi('Вернуть терминалы урока в симулятор', 'Return the lesson’s terminals to the simulator'),
  both: bi('Проверяются на обоих движках', 'Checked on both engines'),
  images: bi('Пойдут на настоящем кластере, когда на узле появится набор учебных образов', 'Run on the real cluster once the node has the training image set'),
  imagesNote: bi('Пока узел вкладки запускает только busybox, поэтому поды этих заданий останутся в ImagePullBackOff, а сами задания удобнее выполнить в симуляторе.', 'So far the node of the tab runs only busybox, so the pods of these tasks stay in ImagePullBackOff, and the tasks are better done in the simulator.'),
  sim: bi('Только в симуляторе', 'Simulator only'),
  freeIntro: bi('Задания этого урока проверяются только в симуляторе, и почему, написано ниже. Но команды урока можно повторить и в настоящем кластере в этой вкладке: терминал ниже работает с ним без проверок.', 'The tasks of this lesson are checked in the simulator only, and the reasons are below. But the lesson’s commands can be repeated on a real cluster in this tab: the terminal below works with it without checks.'),
};

interface Row { section: string; task: Task }

function lessonTasks(lessonId: string | undefined): Row[] {
  const lesson = lessonId ? registry.lessons.get(lessonId) : undefined;
  return (lesson?.sections ?? []).flatMap((s: Section) => (s.kind === 'terminal' ? s.tasks.map((task) => ({ section: s.id, task })) : []));
}

function mountRealCluster(root: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const rows = lessonTasks(ctx.lessonId);
  const both = rows.filter((r) => { const x = taskOnReal(r.task); return x.runs && !x.missing; });
  const images = rows.filter((r) => taskOnReal(r.task).missing);
  const sim = rows.filter((r) => !taskOnReal(r.task).runs);
  const cap = realCapability();
  const list = (items: Row[], why = false) => h('ul.kr-results', {}, ...items.map((r) => h('li', {}, h('span', {}, t(r.task.prompt)), why ? h('span.why', {}, t(taskOnReal(r.task).why!)) : null)));
  const toggle = h('button.btn.primary.small', { type: 'button' }) as HTMLButtonElement;
  const showToggle = () => { toggle.textContent = t(enginePref() === 'real' ? L.toSim : L.toReal); };
  toggle.addEventListener('click', () => setEnginePref(enginePref() === 'real' ? 'sim' : 'real'));
  const unsubscribe = onEnginePref(showToggle);
  void loadEnginePref().then(showToggle);
  showToggle();
  const lab = h('div.lab-host');
  let mounted: Mounted | undefined;
  let disposed = false;
  const prose = para;
  clear(root);
  const runnable = both.length + images.length > 0;
  root.append(
    h(
      'div.kx',
      {},
      h('h3', {}, t(L.title)),
      prose(runnable ? L.intro : L.freeIntro),
      prose(ENGINE_L.cost),
      cap.ok ? (cap.warn ? prose(cap.warn) : null) : prose(cap.why!),
      cap.ok && runnable ? h('div.kx-row', {}, toggle) : null,
      both.length ? h('h4.kx-h', {}, t(L.both)) : null,
      both.length ? list(both) : null,
      images.length ? h('h4.kx-h', {}, t(L.images)) : null,
      images.length ? prose(L.imagesNote) : null,
      images.length ? list(images) : null,
      sim.length ? h('h4.kx-h', {}, t(L.sim)) : null,
      sim.length ? list(sim, true) : null,
      cap.ok && !runnable ? lab : null,
    ),
  );
  if (cap.ok && !runnable && ctx.lessonId) {
    const lessonId = ctx.lessonId;
    void page().then(([{ mountLab }]) => {
      if (disposed) return;
      mounted = mountLab(lab, { key: `${lessonId}/${ctx.sectionId ?? 'real-cluster'}`, setup: { hostname: 'laptop', ext: { k8s: {} } }, tasks: [], level: ctx.level, lessonId, index: 0, count: 1, guide: false, freeReal: true });
    });
  }
  ctx.complete();
  return {
    dispose() { disposed = true; unsubscribe(); mounted?.dispose(); },
    describe: () => `${t(L.title)}: ${both.length} / ${images.length} / ${sim.length}`,
  };
}

export const realClusterWidget: WidgetReg = { id: 'k8s.real-cluster', mount: mountRealCluster };
