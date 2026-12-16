// #/sandbox: every emulator of the platform on its own, without a lesson or
// goals; #/sandbox/<id>: one emulator on a full page. Nothing heavy loads
// before the start button: the page shows what the emulator downloads and
// how much memory it takes first. Sessions here do not count as lesson
// progress: widgets get a context that records nothing and completes nothing,
// and keep their saved state under the Sandbox's own section ids.

import './sandbox.css';
import { clear, h, icon } from '../../core/dom';
import { bi, fmt, t, UI, type Bi } from '../../core/i18n';
import { registry } from '../../core/registry';
import { href } from '../../core/router';
import type { Mounted, WidgetCtx } from '../../core/types';
import { openDoc } from '../../engine/docs/viewer';
import { emptyState, prose, setDescription, setTitle, type Page } from '../common';
import { inPageCluster, mountKubeSandbox, nodeImages, workersPicker } from './kube-real';
import { emulator, EMULATORS, GROUPS, sourceUrl, type SandboxEmulator, type SandboxNeeds, type Variant } from './registry';
import { mountSimSandbox } from './sim';
import { L, titleOf } from './texts';


const ramText = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(1).replace('.', t(bi(',', '.')))} ${t(bi('ГБ', 'GB'))}` : `${mb} ${t(bi('МБ', 'MB'))}`);

/** The needs of an emulator in one connected paragraph, shown before the start. */
export function needsText(n: SandboxNeeds): string {
  const first = n.downloadMB === 0 ? t(fmt(L.noDownload, { ram: ramText(n.ramMB) })) : t(fmt(L.download, { mb: n.downloadMB, ram: ramText(n.ramMB) }));
  return `${first} ${t(n.device === 'any' ? L.any : L.computer)}`;
}

function needsLine(n: SandboxNeeds): string {
  return [n.downloadMB === 0 ? t(L.cardFree) : t(fmt(L.cardMb, { mb: n.downloadMB })), t(fmt(L.cardRam, { ram: ramText(n.ramMB) })), t(n.device === 'any' ? L.cardAny : L.cardComputer)].join(' · ');
}

/** The context of a widget in the Sandbox: no lesson, nothing recorded, nothing completed. */
export function sandboxCtx(sectionId: string): WidgetCtx {
  return { level: 'experienced', sectionId, complete() {}, record() {}, openDoc: (r) => openDoc(r) };
}

export function sandboxPage(): Page {
  setTitle(t(L.title));
  setDescription(t(L.lede));
  const el = h(
    'div.sandbox',
    {},
    h('h1', {}, t(L.title)),
    h('p.lede', {}, t(L.lede)),
    ...GROUPS.flatMap((g) => {
      const items = EMULATORS.filter((e) => e.group === g.id);
      if (!items.length) return [];
      return [
        h('h2.sb-group', {}, t(g.title)),
        h(
          'ul.sb-grid',
          {},
          ...items.map((e) =>
            h(
              'li',
              {},
              h(
                'a.sb-card',
                { href: href({ name: 'sandbox', id: e.id }), 'data-emulator': e.id },
                h('span.sb-card-icon', { 'aria-hidden': 'true' }, icon(e.icon)),
                h('span.sb-card-title', {}, t(titleOf(e))),
                h('span.sb-card-text', {}, t(e.tagline)),
                h('span.sb-card-needs', {}, needsLine(e.needs)),
              ),
            ),
          ),
        ),
      ];
    }),
    h('p.small.muted.sb-foot', {}, t(L.open), ' ', h('a', { href: 'https://github.com/damn-academy/devops-trainer', rel: 'noopener' }, 'github.com/damn-academy/devops-trainer')),
  );
  return { el };
}

function variantPicker<T>(variants: Variant<T>[] | undefined): { el: HTMLElement | null; value(): Variant<T> | undefined } {
  if (!variants?.length) return { el: null, value: () => undefined };
  const select = h('select', { id: 'sb-variant' }, ...variants.map((v) => h('option', { value: v.id }, t(v.label)))) as HTMLSelectElement;
  return { el: h('label.sb-field', { for: 'sb-variant' }, h('span', {}, t(L.variant)), select), value: () => variants.find((v) => v.id === select.value) ?? variants[0] };
}

function kubeHow(): HTMLElement {
  const inPage = inPageCluster();
  const how: Bi = inPage
    ? bi(
        'Терминал под кнопкой запуска работает с кластером этой вкладки. Команда `kubectl` уже настроена: её kubeconfig показывает `cat ~/.kube/config`, а команда `help` перечисляет всё, что умеет терминал. Свой манифест вставьте в редактор «Свой манифест» над терминалом и нажмите «Сохранить и применить»: файл ляжет в домашний каталог, и его можно применять снова командой `kubectl apply -f имя.yaml`. Число рабочих узлов выбирают до запуска, и каждый следующий узел становится Ready примерно через десять минут.',
        'The terminal under the start button works with the cluster of this tab. `kubectl` is already configured: `cat ~/.kube/config` shows its kubeconfig, and `help` lists everything the terminal can do. Paste your own manifest into the “Your manifest” editor above the terminal and press “Save and apply”: the file goes to the home directory, and `kubectl apply -f name.yaml` applies it again. The number of worker nodes is chosen before the start, and each next node becomes Ready in about ten minutes.',
      )
    : bi(
        'После запуска слева появится строка `kubectl`, которая уже настроена на кластер этой вкладки, а справа консоль рабочего узла. Свой манифест передайте через стандартный ввод: `kubectl apply -f -` в строке kubectl принимает текст, а для быстрых проверок подходят `kubectl create deployment` и `kubectl run`. В этой сборке кластер запускается с одним рабочим узлом.',
        'After the start a `kubectl` line appears on the left, already configured for the cluster of this tab, and the worker node’s console on the right. Pass your own manifest on standard input: `kubectl apply -f -` on the kubectl line takes the text, and `kubectl create deployment` and `kubectl run` suit quick checks. In this build the cluster starts with one worker node.',
      );
  return h(
    'section.sb-section',
    {},
    h('h2', {}, t(L.k8sHow)),
    prose(how),
    h('h3', {}, t(L.k8sImages)),
    prose(bi('Эти образы уже лежат на узле, поэтому под с `imagePullPolicy: IfNotPresent` запускается с ними без скачивания:', 'These images are already on the node, so a pod with `imagePullPolicy: IfNotPresent` starts with them without a pull:')),
    h('ul.sb-images', {}, ...nodeImages(inPage).map((i) => h('li', {}, h('code', {}, i.ref), ' — ', t(i.note)))),
  );
}

export function sandboxEmulatorPage(id: string): Page {
  const e = emulator(id);
  if (!e) return { el: emptyState(UI.notFound, undefined, { label: L.back, href: href({ name: 'sandbox' }) }) };
  setTitle(t(titleOf(e)), t(L.title));
  setDescription(t(e.tagline));
  const run = e.run;
  const explainerVariants: Variant<unknown>[] | undefined = run.kind === 'explainer' ? [...registry.explainers.values()].map((x) => ({ id: x.id, label: x.title, value: x.id })).sort((a, b) => t(a.label).localeCompare(t(b.label))) : undefined;
  const variants = variantPicker<unknown>(run.kind === 'sim' || run.kind === 'widget' ? (run.variants as Variant<unknown>[] | undefined) : explainerVariants);
  const workers = run.kind === 'kube-real' && inPageCluster() ? workersPicker() : null;
  const stage = h('div.sb-stage', { 'data-emulator': e.id });
  const startBtn = h('button.btn.primary', { type: 'button' }, icon('play'), t(L.start)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button', hidden: true }, icon('repeat'), t(L.reset)) as HTMLButtonElement;
  let mounted: (Mounted & { reset?(): Promise<void> }) | null = null;

  const launch = () => {
    mounted?.dispose();
    clear(stage);
    const v = variants.value();
    if (run.kind === 'sim') mounted = mountSimSandbox(stage, (v?.value as typeof run.setup | undefined) ?? run.setup);
    else if (run.kind === 'kube-real') mounted = mountKubeSandbox(stage, workers?.value() ?? 1);
    else if (run.kind === 'explainer') {
      const reg = v ? registry.explainers.get(String(v.value)) : undefined;
      if (!reg) return;
      const host = h('div.ex-host');
      stage.append(host);
      mounted = reg.mount(host, { level: 'experienced', onComplete: () => {}, record: () => {}, openDoc: (r) => openDoc(r) });
    } else if (run.kind === 'ai') mounted = mountAi(stage);
    else if (run.kind === 'info') return;
    else {
      const w = registry.widgets.get(run.widget);
      if (!w) {
        stage.append(h('p.err', {}, `${run.widget}: ${t(UI.notFound)}`));
        mounted = null;
        return;
      }
      mounted = w.mount(stage, v?.value ?? run.props ?? {}, sandboxCtx(`sandbox.${e.id}${v ? `.${v.id}` : ''}`));
    }
    startBtn.hidden = true;
    resetBtn.hidden = false;
    variants.el?.querySelector('select')?.setAttribute('disabled', '');
    workers?.el.querySelector('select')?.setAttribute('disabled', '');
  };
  startBtn.addEventListener('click', launch);
  resetBtn.addEventListener('click', () => {
    // A simulator and the cluster go back to their start in place; a widget is mounted afresh.
    if (mounted?.reset) void mounted.reset();
    else launch();
  });

  const el = h(
    'div.sandbox-page',
    { 'data-emulator': e.id },
    h('nav.crumbs', {}, h('a', { href: href({ name: 'sandbox' }) }, t(L.title))),
    h('h1', {}, t(titleOf(e))),
    prose(e.intro),
    h('section.sb-section', {}, h('h2', {}, t(L.limits)), prose(e.limits)),
    run.kind === 'info' ? null : h('section.sb-section', {}, h('h2', {}, t(L.needs)), h('div.prose', {}, h('p', {}, needsText(e.needs)))),
    run.kind === 'kube-real' ? kubeHow() : null,
    run.kind === 'info'
      ? h('section.sb-section', {}, h('h2', {}, t(L.where)), h('ul.sb-links', {}, ...run.links.map((l) => h('li', {}, h('a', { href: l.href }, t(l.label))))))
      : h('div.sb-controls', {}, variants.el, workers?.el ?? null, startBtn, resetBtn),
    stage,
    sourceLine(e),
  );
  return {
    el,
    dispose: () => mounted?.dispose(),
  };
}

/** The mentor's connection settings and a button that opens its panel in free mode. */
function mountAi(stage: HTMLElement): Mounted {
  const parts: Mounted[] = [];
  const section = registry.settings.find((x) => x.id === 'ai');
  if (section) {
    const box = h('section.sb-section', {}, h('h2', {}, t(section.title)));
    stage.append(box);
    parts.push(section.mount(box));
  }
  const tutor = registry.widgets.get('ai.tutor');
  if (tutor) {
    const box = h('div.sb-tutor');
    stage.append(box);
    parts.push(tutor.mount(box, { mode: 'free', label: bi('Открыть панель наставника', 'Open the mentor panel') }, sandboxCtx('sandbox.ai')));
  }
  return { dispose: () => parts.forEach((p) => p.dispose()) };
}

function sourceLine(e: SandboxEmulator): HTMLElement {
  return h(
    'p.small.muted.sb-source',
    {},
    `${t(L.source)}: `,
    ...e.source.flatMap((p, i) => [i ? ', ' : '', h('a', { href: sourceUrl(p), rel: 'noopener' }, h('code', {}, p))]),
    '. ',
    t(L.license),
  );
}
