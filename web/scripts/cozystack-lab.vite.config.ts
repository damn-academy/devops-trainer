// The dev server for checking the Cozystack labs in a pod without a
// published kube-wasm node: the site's config plus a proxy that takes /rv64
// (the published node kubeSource() looks for) from damn.academy.
//
//   npx vite --config scripts/cozystack-lab.vite.config.ts --host 127.0.0.1 --port 5173

import { mergeConfig } from 'vite';
import base from '../vite.config';

const proxy = {
  '/rv64': { target: 'https://damn.academy', changeOrigin: true, secure: true },
  // E5 reuses the Linux labs' Alpine kernel and demand-loaded 9p root.
  '/v86': { target: 'https://damn.academy', changeOrigin: true, secure: true },
};

// `vite build` then `vite preview` with this config measures the tab as
// visitors get it (the memory and reload checks); the dev server serves
// unbundled modules with source maps, which cost the page memory and time.
export default mergeConfig(base, {
  server: { hmr: false, watch: null, proxy },
  preview: { proxy },
});
