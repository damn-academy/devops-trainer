// cloudlab: the stage of the workshop "Kubernetes in 90 minutes", a lab on a real
// Kubernetes control plane in the tab (kube.wasm) with CNCF projects around
// it. It registers the widget `lab:kubernetes-in-90-minutes`, shown by the route
// #/workshop/kubernetes-in-90-minutes/run. See README.md.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('lab:kubernetes-in-90-minutes', async () => (await import('./widget')).mountCloud90)],
});
