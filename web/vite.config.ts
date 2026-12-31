import { lessonMediaPlugin } from './src/core/lesson-media-plugin.ts';
import { feedbackPlugin } from './src/engine/feedback/vite-plugin.ts';
import { defineConfig } from 'vitest/config';
import { manifestPlugin } from './src/core/manifest-plugin.ts';
import { pwaPlugin } from './src/engine/pwa/vite-plugin.ts';
import { publicRawPlugin } from './src/core/public-raw-plugin.ts';
import { chunkRetryPlugin } from './src/core/chunk-retry-plugin.ts';
import { pyodidePlugin } from './src/engine/code/vite-plugin.ts';

// Cross-origin isolation lets later engines (v86, the RV64 track) share memory
// between workers through SharedArrayBuffer. The production server must send
// the same two headers.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  // Absolute: pages live at nested addresses (/ru/lesson/<id>), so assets are named from the site root.
  base: '/',
  // virtual:dt-manifest: the light course manifest the home page paints from;
  // sw.js + manifest.webmanifest for offline use (design 09 §3.2);
  // every dynamic import retried on a dropped connection (chunk-load.ts).
  plugins: [lessonMediaPlugin(), feedbackPlugin(), publicRawPlugin(), manifestPlugin(), pwaPlugin(), chunkRetryPlugin(), pyodidePlugin()],
  // RV64_PROXY=https://damn.academy serves /rv64 (kube.wasm of the published
  // node) from the site during development and e2e runs of the cloud workshop.
  server: {
    headers: isolation,
    ...(process.env.RV64_MEASURE === '1' ? { hmr: false, watch: null } : {}),
    ...(process.env.RV64_PROXY ? { proxy: { '/rv64': { target: process.env.RV64_PROXY, changeOrigin: true } } } : {}),
  },
  preview: { headers: isolation },
  // PGlite loads its WebAssembly and data files next to its own module
  // (new URL('pglite.data', import.meta.url)); pre-bundled into
  // node_modules/.vite/deps they are not there, and the dev server answers
  // the data request with index.html. The production build is not affected.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      // node.html: kube.wasm with an RV64 worker node, opened as
      // src/engine/kube-wasm/node.html?node=/rv64/node/node.json.
      input: { index: 'index.html', 'kube-node': 'src/engine/kube-wasm/node.html' },
      output: {
        // The lab definitions of the Linux block (~76 kB of exam and machine
        // data) stay out of the block chunk: they are only needed together
        // with the emulator UI, which already loads lazily.
        manualChunks(id: string) {
          if (id.endsWith('src/blocks/linux/reallab/labs.ts')) return 'linux-labs';
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/setup-registry.ts'],
  },
});
