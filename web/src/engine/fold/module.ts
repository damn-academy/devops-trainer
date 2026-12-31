// The fold engine (FOLD-ENGINE.md): registers every `fold.*` widget. Each
// file widgets/<name>.ts exports a WidgetReg with id `fold.<name>` (as
// `widget` or under its own name, such as `selfcheckWidget`); its code loads
// only when a lesson mounts it. The design tools of package P10 register
// their own lazy widget from design/index.ts when that folder is present.

import { defineModule } from '../../core/define';
import type { WidgetReg } from '../../core/types';
import { lazyWidget } from '../v86/lazy';

const files = import.meta.glob<Record<string, unknown>>('./widgets/*.ts');
const design = import.meta.glob<Record<string, unknown>>('./design/index.ts', { eager: true });

/** Widget files; other files in widgets/ are helpers. */
const NAMES = new Set(['player', 'task', 'basetree', 'print', 'predict', 'selfcheck', 'photo', 'thumb', 'cp', 'construct', 'sim', 'assembly', 'exam', 'vm', 'pick']);

const isReg = (x: unknown): x is WidgetReg => !!x && typeof x === 'object' && typeof (x as WidgetReg).id === 'string' && typeof (x as WidgetReg).mount === 'function';

const widgets: WidgetReg[] = Object.entries(files).flatMap(([path, load]) => {
  const name = path.replace(/^\.\/widgets\//, '').replace(/\.ts$/, '');
  if (!NAMES.has(name)) return [];
  const id = `fold.${name}`;
  return [
    lazyWidget(id, async () => {
      const mod = await load();
      const w = Object.values(mod).find((v): v is WidgetReg => isReg(v) && v.id === id);
      if (!w) throw new Error(`widgets/${name}.ts does not export the widget ${id}`);
      return (el, props, ctx) => w.mount(el, props, ctx);
    }),
  ];
});

for (const mod of Object.values(design)) for (const v of Object.values(mod)) if (isReg(v)) widgets.push(v);

export default defineModule({ widgets });
