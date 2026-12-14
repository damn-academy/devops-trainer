// Loaded first by the Cozystack console page when it runs inside a
// damn.academy lesson page (tools/cozy-wasm/publish.mjs puts it in the
// console's index.html). The console is a pure SPA that calls the
// Kubernetes API with fetch on its own origin; here those calls go to the
// parent page, which serves them from kube.wasm in the tab
// (web/src/engine/cozystack-kw/console.ts). Everything else is fetched as usual.
//
// The console opens the serial console and VNC of a VMInstance with a
// WebSocket to .../subresources.kubevirt.io/.../virtualmachineinstances/<vmi>/
// console or /vnc. The serial one is served by the parent page's guest
// (the same one `virtctl console` reaches in the terminal); the VNC one closes
// with a reason, because the tab has no graphical console.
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

  var NativeWebSocket = window.WebSocket;
  var KUBEVIRT = /\/apis\/subresources\.kubevirt\.io\/v1\/namespaces\/([^/]+)\/virtualmachineinstances\/([^/?]+)\/(console|vnc)(?:[/?]|$)/;

  // A WebSocket to the parent page's guest: binary frames in both directions, as plain.kubevirt.io carries them.
  function GuestSocket(url, protocols) {
    var self = this;
    var m = KUBEVIRT.exec(new URL(url, location.href).pathname);
    this.url = url;
    this.protocol = Array.isArray(protocols) ? protocols[0] || '' : protocols || '';
    this.binaryType = 'blob';
    this.readyState = 0;
    this.bufferedAmount = 0;
    this.extensions = '';
    this.onopen = this.onmessage = this.onerror = this.onclose = null;
    this._listeners = {};
    this._line = null;
    var enc = new TextEncoder();
    this._data = function (text) {
      if (!text || self.readyState !== 1) return;
      var bytes = enc.encode(text);
      self._emit('message', { data: self.binaryType === 'arraybuffer' ? bytes.buffer : new Blob([bytes]) });
    };
    setTimeout(function () {
      if (m[3] === 'vnc') return self._finish(1011, 'This lab has no graphical console: open the Console tab, or run virtctl console in the terminal.');
      host.serial(decodeURIComponent(m[1]), decodeURIComponent(m[2])).then(function (line) {
        if (typeof line === 'string') return self._finish(1011, line);
        self._line = line;
        self.readyState = 1;
        self._emit('open', {});
        if (line.onOutput) self._stopOutput = line.onOutput(self._data);
        if (line.onClose) self._stopClose = line.onClose(function () { self._finish(1000, ''); });
        if (line.start) self._data(line.start());
      }, function (e) { self._finish(1011, String(e && e.message || e)); });
    }, 0);
  }
  GuestSocket.prototype._emit = function (type, ev) {
    ev.type = type;
    ev.target = this;
    var h = this['on' + type];
    if (typeof h === 'function') h.call(this, ev);
    (this._listeners[type] || []).slice().forEach(function (f) { f.call(this, ev); }, this);
  };
  GuestSocket.prototype._finish = function (code, reason) {
    if (this.readyState === 3) return;
    this.readyState = 3;
    if (this._stopOutput) this._stopOutput();
    if (this._stopClose) this._stopClose();
    if (this._line && this._line.close) this._line.close();
    this._emit('close', { code: code, reason: reason, wasClean: code === 1000 });
  };
  GuestSocket.prototype.addEventListener = function (type, f) { (this._listeners[type] = this._listeners[type] || []).push(f); };
  GuestSocket.prototype.removeEventListener = function (type, f) { this._listeners[type] = (this._listeners[type] || []).filter(function (x) { return x !== f; }); };
  GuestSocket.prototype.send = function (data) {
    if (this.readyState !== 1 || !this._line) return;
    var text = typeof data === 'string' ? data : new TextDecoder().decode(data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    var out = this._line.key(text);
    this._data(out);
    if (this._line.done) this._finish(1000, '');
  };
  GuestSocket.prototype.close = function () { this._finish(1000, ''); };
  GuestSocket.CONNECTING = 0;
  GuestSocket.OPEN = 1;
  GuestSocket.CLOSING = 2;
  GuestSocket.CLOSED = 3;

  window.WebSocket = function (url, protocols) {
    if (KUBEVIRT.test(new URL(url, location.href).pathname)) return new GuestSocket(url, protocols);
    return protocols === undefined ? new NativeWebSocket(url) : new NativeWebSocket(url, protocols);
  };
  window.WebSocket.prototype = NativeWebSocket.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { window.WebSocket[k] = NativeWebSocket[k]; });
})();
