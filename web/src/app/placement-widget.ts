// A practical placement task solved in an engine widget (code editor, Turing
// machine, lambda reducer). The widget runs in exam mode: no hints, no
// mentor, its goals judged on its own facts. Every engine widget calls
// `complete()` only when all its goals pass, so that call is the evidence the
// placement counts.

import { h } from '../core/dom';
import { registry } from '../core/registry';
import { store } from '../core/store';
import type { Level, Mounted, PlacementTask } from '../core/types';
import { openDoc } from '../engine/docs/viewer';
import { prose } from './common';

type WidgetTask = Extract<PlacementTask, { kind: 'widget' }>;

export function mountPlacementWidget(host: HTMLElement, p: WidgetTask, level: Level, onPass: () => void): Mounted {
  // An editor shows its own prompt; other widgets get it above them.
  if (!(p.props as { prompt?: unknown } | null)?.prompt) host.append(prose(p.prompt));
  const w = registry.widgets.get(p.widget);
  if (!w) {
    host.append(h('p.err', {}, `Unknown widget: ${p.widget}`));
    return { dispose() {} };
  }
  const box = h('div.widget-host');
  host.append(box);
  let passed = false;
  return w.mount(box, p.props, {
    exam: true,
    level,
    complete: () => {
      if (passed) return;
      passed = true;
      onPass();
    },
    record: (e) => store.record(e),
    openDoc: (r) => openDoc(r),
  });
}
