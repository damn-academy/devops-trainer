// A Vite dev server for the Kubernetes Time Machine: the site as usual, plus
//   /rv64/node/          proxied to https://damn.academy (the published v1.37 kube.wasm)
//   /rv64/time-machine/  a local publish directory (TM_PUBLISHED, publish.mjs output), if given
//   /tm-dev/             a local directory of raw builds (TM_DEV: tm-<version>.wasm, wasm_exec.js),
//                        opened with ?tm-dev=/tm-dev/ before the #
//
//   TM_PUBLISHED=/w/tm-pub TM_DEV=/w/tm-dist node scripts/time-machine-vite.mjs   (port 5173)
// The e2e script (time-machine-e2e.mjs) starts the same server.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const TYPES = { '.json': 'application/json', '.js': 'application/javascript', '.wasm': 'application/wasm' };

function serveDir(prefix, dir) {
  return (req, res, next) => {
    const url = (req.url ?? '').split('?')[0];
    if (!url.startsWith(prefix)) return next();
    const file = path.join(dir, decodeURIComponent(url.slice(prefix.length)));
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; res.end('not found'); return; }
    res.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Length', fs.statSync(file).size);
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  };
}

export async function timeMachineServer({ port = 5173, published = process.env.TM_PUBLISHED, dev = process.env.TM_DEV, logLevel = 'info' } = {}) {
  const plugin = {
    name: 'time-machine-assets',
    configureServer(server) {
      if (published) server.middlewares.use(serveDir('/rv64/time-machine/', path.resolve(published)));
      if (dev) server.middlewares.use(serveDir('/tm-dev/', path.resolve(dev)));
    },
  };
  const server = await createServer({
    logLevel,
    plugins: [plugin],
    server: {
      host: '127.0.0.1', port, strictPort: true,
      proxy: { '/rv64/node': { target: 'https://damn.academy', changeOrigin: true, secure: true } },
    },
  });
  await server.listen();
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const s = await timeMachineServer({ port: Number(process.env.PORT ?? 5173) });
  s.printUrls();
}
