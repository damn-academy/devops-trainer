// The standalone Kubernetes Time Machine: only the Time Machine pages of the
// site (src/time-machine/main.ts), built into dist-time-machine/ with
// time-machine.html as its index.html. tools/time-machine/standalone/ packs it
// with the published builds into the image ghcr.io/damn-academy/k8s-time-machine.
//
//   npx vite build -c vite.time-machine.config.ts
//   npx vite -c vite.time-machine.config.ts     # development, /rv64 from RV64_PROXY
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

/** Renames the built time-machine.html to index.html. */
function asIndex(): Plugin {
  let outDir = '';
  return {
    name: 'time-machine-index',
    apply: 'build',
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const page = path.join(outDir, 'time-machine.html');
      if (fs.existsSync(page)) fs.renameSync(page, path.join(outDir, 'index.html'));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [asIndex()],
  server: {
    headers: isolation,
    open: '/time-machine.html',
    ...(process.env.RV64_PROXY ? { proxy: { '/rv64': { target: process.env.RV64_PROXY, changeOrigin: true } } } : {}),
  },
  preview: { headers: isolation },
  build: {
    target: 'es2022',
    outDir: 'dist-time-machine',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
    copyPublicDir: false,
    rollupOptions: { input: { index: 'time-machine.html' } },
  },
});
