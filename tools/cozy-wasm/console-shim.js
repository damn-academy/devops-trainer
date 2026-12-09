// Loaded first by the Cozystack console page when it runs inside a
// damn.academy lesson page (tools/cozy-wasm/publish.mjs puts it in the
// console's index.html). The console is a pure SPA that calls the
// Kubernetes API with fetch on its own origin; here those calls go to the
// parent page, which serves them from kube.wasm in the tab
// (web/src/engine/cozystack-kw/console.ts). Everything else is fetched as usual.
(function () {
  // Loaded as .../console/index.html (a development server has no directory
  // index); the console's router expects the directory itself.
  if (/\/index\.html$/.test(location.pathname)) history.replaceState(null, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash);
  var host = window.parent && window.parent !== window ? window.parent.__cozystackKw : undefined;
  if (!host) return;
  var native = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.href);
    if (url.origin === location.origin && /^\/(api|apis|oauth2|branding)(\/|$)/.test(url.pathname)) {
      var req = typeof input === 'string' || input instanceof URL ? undefined : input;
      return host.fetch(url.pathname + url.search, {
        method: (init && init.method) || (req && req.method) || 'GET',
        headers: Array.from(new Headers((init && init.headers) || (req && req.headers) || {}).entries()),
        body: init && init.body,
        signal: (init && init.signal) || (req && req.signal),
      });
    }
    return native(input, init);
  };
})();
