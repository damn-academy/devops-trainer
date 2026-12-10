// cloudlab: "Build and break a cloud in 90 minutes", a workshop lab on a real
// Kubernetes control plane in the tab (kube.wasm) with CNCF projects around
// it. It registers the widget `lab:cloud-90`, shown by the hidden route
// #/lab/cloud-90. See README.md.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('lab:cloud-90', async () => (await import('./widget')).mountCloud90)],
});
