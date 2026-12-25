"use strict";
/*
 * TLG offline shim for the Kraken / Inkjet payload deck.
 * The UI is Kraken's MIT-licensed Inkjet page (credit: MotoSquid's
 * PS5-Kraken-Jailbreak). This shim replaces the PC host's HTTP endpoints with
 * console-local TCP 9021 / 5055 / 9050 calls so the deck works from the cached
 * TLG tile without a host PC, DNS server, or network connection.
 */
(function () {
  var DATA = window.TLG_OFFLINE_DATA || { payloads: [], payloadFiles: {}, unavailable: {}, packageTargets: {} };
  var LOADER = "http://127.0.0.1:9021";
  var HEN_HEALTH = "http://127.0.0.1:5055/api/v1/health";
  var BRIDGE = "http://127.0.0.1:9050";
  var DIR = "/data/homebrew/TLG-Tile/";
  var NativeXHR = window.XMLHttpRequest;
  var henState = { state: "idle", message: "HEN has not been loaded from the offline deck yet.", updated: Math.floor(Date.now() / 1000) };
  var shelluiState = { state: "idle", message: "", updated: 0 };
  var henRunning = false;
  var shelluiRunning = false;
  var bridgePromise = null;
  var bridgeUp = false;

  function nowSec() { return Math.floor(Date.now() / 1000); }
  function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  function reach(url, ms) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; resolve(false); } }, ms);
      try {
        fetch(url, { mode: "no-cors", cache: "no-store" }).then(function () {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(true);
        }, function () {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(false);
        });
      } catch (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(false);
      }
    });
  }

  function poll(url, totalMs, gapMs) {
    var end = Date.now() + totalMs;
    function step() {
      return reach(url, Math.min(1800, Math.max(350, end - Date.now()))).then(function (ok) {
        if (ok || Date.now() >= end) return ok;
        return sleep(gapMs).then(step);
      });
    }
    return step();
  }

  function fireLoader(rel, waitMs) {
    var url = LOADER + rel + (rel.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
    return new Promise(function (resolve) {
      var settled = false;
      function finish(v) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(v);
      }
      var timer = setTimeout(function () { finish("accepted"); }, waitMs);
      try {
        fetch(url, { mode: "no-cors", cache: "no-store" }).then(
          function () { finish("ok"); },
          function (e) { finish("transport: " + String((e && e.message) || e)); }
        );
      } catch (e) {
        finish("transport: " + String((e && e.message) || e));
      }
    });
  }

  function bridgeJson(path) {
    return fetch(BRIDGE + path, { cache: "no-store" }).then(function (r) {
      return r.ok ? r.json() : null;
    }).catch(function () { return null; });
  }

  function ensureBridge() {
    if (bridgePromise) return bridgePromise;
    bridgePromise = reach(LOADER + "/", 1000).then(function (up) {
      if (!up) return false;
      return bridgeJson("/health").then(function (j) {
        if (j && j.ok) { bridgeUp = true; return true; }
        fireLoader(DIR + "inkjet-files.elf?pipe=0", 8000);
        return sleep(1500).then(function () {
          return fetch(BRIDGE + "/health", { cache: "no-store" }).then(function (r) {
            return r.ok ? r.json() : null;
          }).catch(function () { return null; });
        }).then(function (j2) {
          bridgeUp = !!(j2 && j2.ok);
          return bridgeUp;
        });
      });
    }).catch(function () { return false; });
    return bridgePromise;
  }

  function probeState() {
    return Promise.all([reach(LOADER + "/", 1200), reach(HEN_HEALTH, 1200)]).then(function (r) {
      var jb = r[0];
      var hen = r[1];
      if (hen) henState = { state: "live", message: "HEN is live.", updated: nowSec() };
      return {
        ok: true,
        jailbroken: jb,
        hen_running: hen,
        shellui: hen,
        ps5_ip: "",
        hen_status: henState,
        shellui_reset: shelluiState
      };
    });
  }

  function setStatus(text, kind) {
    if (typeof inkjetSetStatus === "function") inkjetSetStatus(text, kind);
  }

  function offlineLoadHen() {
    if (henRunning) return;
    henRunning = true;
    if (typeof inkjetSetHenBusy === "function") inkjetSetHenBusy(true);
    henState = { state: "sending", message: "Sending kstuff-ng P3 to the console…", updated: nowSec() };
    setStatus("Loading HEN — sending kstuff-ng P3 (14.10 merge) first…", "busy");
    reach(LOADER + "/", 1500).then(function (up) {
      if (!up) {
        henRunning = false;
        henState = { state: "failed", message: "Jailbreak loader TCP 9021 is not up. Open TLG's Jailbreak first.", updated: nowSec() };
        if (typeof inkjetHenFailed === "function") inkjetHenFailed(henState.message);
        return;
      }
      return fireLoader(DIR + "kstuff.elf?pipe=0", 15000).then(function () {
        henState = { state: "booting", message: "Waiting for kstuff installation…", updated: nowSec() };
        setStatus("kstuff sent — waiting for installation before AniketosHEN 2.1…", "busy");
        return sleep(8000);
      }).then(function () {
        henState = { state: "booting", message: "Sending AniketosHEN 2.1 bootstrapper…", updated: nowSec() };
        setStatus("Starting AniketosHEN 2.1 bootstrapper…", "busy");
        return fireLoader(DIR + "bootstrapper.elf?pipe=0", 15000);
      }).then(function () {
        henState = { state: "booting", message: "Waiting for AniketosHEN API on 5055…", updated: nowSec() };
        setStatus("AniketosHEN 2.1 is starting — wait for HEN READY. If the browser stays open, back out to Home to show the Toolbox.", "busy");
        return poll(HEN_HEALTH, 120000, 1200);
      }).then(function (up) {
        henRunning = false;
        if (up) {
          henState = { state: "live", message: "HEN is live.", updated: nowSec() };
          if (typeof inkjetSetHenReady === "function") {
            inkjetSetHenReady("HEN READY — AniketosHEN 2.1 and kstuff P3 are live. If the browser stays open, back out to Home to show the Toolbox.");
          }
          if (typeof inkjetRefreshState === "function") inkjetRefreshState();
          ensurePostHenServices();
        } else {
          henState = { state: "stalled", message: "AniketosHEN API did not answer on 5055 within 120 s.", updated: nowSec() };
          if (typeof inkjetHenFailed === "function") {
            inkjetHenFailed("AniketosHEN API did not answer within 120 s. Back out to Home if needed, then press Retry HEN.");
          }
        }
      });
    }).catch(function (e) {
      henRunning = false;
      henState = { state: "failed", message: "Offline HEN load failed: " + String((e && e.message) || e), updated: nowSec() };
      if (typeof inkjetHenFailed === "function") inkjetHenFailed(henState.message);
    });
  }

  // On 14.10 the HEN payload autostart path can lag or miss large payloads;
  // if ShadowMountPlus (10101) or the Orbit Store service (34177) is not up a
  // little after HEN becomes ready, start the bundled copies over TCP 9021.
  function ensurePostHenServices() {
    return sleep(22000).then(function () {
      return Promise.all([
        reach("http://127.0.0.1:10101/api/v1", 1500),
        reach("http://127.0.0.1:34177/api/v1/system", 1500)
      ]);
    }).then(function (r) {
      var chain = Promise.resolve();
      if (!r[0]) {
        setStatus("Starting bundled ShadowMountPlus…", "busy");
        chain = chain.then(function () {
          return fireLoader(DIR + "payloads/shadowmountplus.elf?pipe=0", 18000);
        }).then(function () { return sleep(3500); });
      }
      if (!r[1]) {
        setStatus("Starting bundled Orbit Store service…", "busy");
        chain = chain.then(function () {
          return fireLoader(DIR + "payloads/orbit-store.elf?pipe=0", 18000);
        }).then(function () { return sleep(1500); });
      }
      return chain;
    }).then(function () {
      return Promise.all([
        reach("http://127.0.0.1:10101/api/v1", 1200),
        reach("http://127.0.0.1:34177/api/v1/system", 1200)
      ]);
    }).then(function (r) {
      if (r[0] || r[1]) setStatus("HEN READY — post-HEN services checked.", "ok");
      if (typeof inkjetRefreshState === "function") inkjetRefreshState();
    }).catch(function () {});
  }

  function offlineResetShellui() {
    if (shelluiRunning) return;
    shelluiRunning = true;
    if (typeof inkjetSetShelluiBusy === "function") inkjetSetShelluiBusy(true);
    shelluiState = { state: "running", message: "Resetting SceShellUI…", updated: nowSec() };
    setStatus("Resetting ShellUI…", "busy");
    reach(LOADER + "/", 1500).then(function (up) {
      if (!up) throw new Error("TCP 9021 is not up");
      return fireLoader(DIR + "shellui-toolbox.elf?pipe=0", 30000);
    }).then(function () {
      return sleep(10000);
    }).then(function () {
      return reach(HEN_HEALTH, 1500);
    }).then(function (up) {
      shelluiRunning = false;
      if (up) {
        shelluiState = { state: "done", message: "ShellUI reset — Toolbox reconnected.", updated: nowSec() };
        setStatus("ShellUI reset — Toolbox reconnected.", "ok");
      } else {
        shelluiState = { state: "failed", message: "ShellUI reset requested, but HEN did not reconnect yet.", updated: nowSec() };
        setStatus("ShellUI reset requested — wait for the Toolbox to reconnect.", "busy");
      }
      if (typeof inkjetSetShelluiBusy === "function") inkjetSetShelluiBusy(false);
      if (typeof inkjetRefreshState === "function") inkjetRefreshState();
    }).catch(function (e) {
      shelluiRunning = false;
      shelluiState = { state: "failed", message: "ShellUI reset failed: " + String((e && e.message) || e), updated: nowSec() };
      if (typeof inkjetShelluiResetFailed === "function") inkjetShelluiResetFailed(shelluiState.message);
    });
  }

  function packageStatuses() {
    var ids = Object.keys(DATA.packageTargets || {});
    var base = {};
    ids.forEach(function (id) { base[id] = { installed: false, target: DATA.packageTargets[id] }; });
    return ensureBridge().then(function () { return bridgeJson("/packages"); }).then(function (j) {
      if (j && j.ok && j.packages) {
        ids.forEach(function (id) {
          var p = j.packages[id];
          if (p) base[id] = { installed: !!p.installed, target: p.target || DATA.packageTargets[id] };
        });
      }
      return base;
    });
  }

  function packageUpdatesPayload() {
    return packageStatuses().then(function (status) {
      var packages = {};
      (DATA.payloads || []).forEach(function (item) {
        if (item.type !== "package") return;
        var st = status[item.id] || { installed: false, target: item.target };
        packages[item.id] = {
          id: item.id,
          name: item.name,
          target: item.target,
          installed: !!st.installed,
          latest_version: item.version || "",
          installed_version: st.installed ? (item.version || "") : null,
          installed_content_version: st.installed ? (item.content_version || null) : null,
          latest_content_version: item.content_version || null,
          update_available: false,
          state: st.installed ? "up_to_date" : "not_installed",
          available_versions: [],
          previous_versions: 0
        };
      });
      return { ok: true, checked_at: nowSec(), source: "local", remote_error: "", packages: packages, updates: [], update_count: 0 };
    });
  }

  function savedPayloads() {
    return ensureBridge().then(function () { return bridgeJson("/saved"); }).then(function (j) {
      return (j && j.ok && Array.isArray(j.files)) ? j.files : [];
    });
  }

  function iconStatus() {
    return ensureBridge().then(function () { return bridgeJson("/icon"); }).then(function (j) {
      if (j && j.ok && j.state) return j.state;
      return "installed";
    }).catch(function () { return "installed"; });
  }

  function reply(xhr, status, body, async) {
    var text = typeof body === "string" ? body : JSON.stringify(body);
    function apply() {
      try {
        xhr._state.readyState = 4;
        xhr._state.status = status;
        xhr._state.statusText = status >= 200 && status < 300 ? "OK" : "Error";
        xhr._state.responseText = text;
        xhr._state.response = text;
      } catch (e) {}
      try { if (typeof xhr.onreadystatechange === "function") xhr.onreadystatechange(); } catch (e2) {}
      try { if (typeof xhr.onload === "function") xhr.onload(); } catch (e3) {}
    }
    if (async === false) apply();
    else setTimeout(apply, 0);
  }

  function findPayload(id) {
    var list = DATA.payloads || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function handleXhr(xhr, t, body) {
    var p = t.path;
    var async = t.async;
    if (p.indexOf("/beacon/") === 0) {
      if (p === "/beacon/HEN_LOAD") offlineLoadHen();
      else if (p === "/beacon/SHELLUI_RESET") offlineResetShellui();
      return reply(xhr, 204, "", async);
    }
    if (p === "/inkjet/status") {
      probeState().then(function (state) { reply(xhr, 200, state, async); });
      return;
    }
    if (p === "/hen/status") {
      return reply(xhr, 200, henState, async);
    }
    if (p === "/payloads/catalog") {
      return reply(xhr, 200, { payloads: DATA.payloads || [], busy: false, active: null, ps5_ip: "" }, async);
    }
    if (p === "/payloads/saved") {
      savedPayloads().then(function (files) { reply(xhr, 200, { ok: true, files: files, ps5_ip: "" }, async); });
      return;
    }
    if (p === "/icon/status") {
      iconStatus().then(function (state) { reply(xhr, 200, { ok: true, state: state }, async); });
      return;
    }
    if (p === "/icon/install") {
      ensureBridge();
      reach(LOADER + "/", 1200).then(function (up) {
        if (!up) { reply(xhr, 503, { ok: false, error: "Jailbreak loader TCP 9021 is not up." }, async); return null; }
        return fireLoader(DIR + "kraken-tile.elf?pipe=0", 30000).then(function () {
          return sleep(6000);
        }).then(function () {
          reply(xhr, 200, { ok: true, state: "installed" }, async);
        });
      });
      return;
    }
    if (p === "/packages/status") {
      packageStatuses().then(function (packages) { reply(xhr, 200, { ok: true, packages: packages }, async); });
      return;
    }
    if (p === "/packages/updates") {
      packageUpdatesPayload().then(function (res) { reply(xhr, 200, res, async); });
      return;
    }
    if (p === "/packages/progress") {
      return reply(xhr, 200, { ok: true, progress: { active: false, phase: "idle" } }, async);
    }
    if (p === "/packages/install" || p === "/packages/remove") {
      return reply(xhr, 501, { ok: false, error: "Package install/remove needs the PC-hosted Kraken host. The offline deck can run bundled payloads and report installed packages." }, async);
    }
    if (p === "/payloads/run") {
      var req = {};
      try { req = JSON.parse(body || "{}"); } catch (e) {}
      var id = req && req.id;
      var item = findPayload(id);
      var name = item ? item.name : String(id || "payload");
      if (DATA.unavailable && DATA.unavailable[id]) {
        return reply(xhr, 502, { ok: false, error: DATA.unavailable[id] }, async);
      }
      var path = DATA.payloadFiles && DATA.payloadFiles[id];
      if (!path) return reply(xhr, 404, { ok: false, error: "Unknown payload: " + name }, async);
      var started = Date.now();
      reach(LOADER + "/", 1200).then(function (up) {
        if (!up) { reply(xhr, 503, { ok: false, error: "PS5 is not jailbroken yet (TCP 9021 is not open). Open TLG's Jailbreak first." }, async); return null; }
        return fireLoader(path, 18000).then(function (res) {
          reply(xhr, 200, {
            ok: true,
            id: id,
            name: name,
            state: "silent",
            elapsed: ((Date.now() - started) / 1000).toFixed(2),
            output: "Offline deck sent " + path + " to TCP 9021 (" + res + ")."
          }, async);
        });
      });
      return;
    }
    if (p === "/payloads/save") {
      return reply(xhr, 501, { ok: false, error: "Saving is disabled in the offline deck. The bundled payloads already live under /data/homebrew/TLG-Tile/." }, async);
    }
    if (p === "/payloads/saved/run" || p === "/payloads/saved/delete") {
      return reply(xhr, 501, { ok: false, error: "Saved payload management is not available in the offline deck." }, async);
    }
    return reply(xhr, 404, { ok: false, error: "Offline endpoint not implemented: " + p }, async);
  }

  var HANDLED = {
    "/inkjet/status": 1,
    "/hen/status": 1,
    "/payloads/catalog": 1,
    "/payloads/saved": 1,
    "/payloads/run": 1,
    "/payloads/save": 1,
    "/payloads/saved/run": 1,
    "/payloads/saved/delete": 1,
    "/icon/status": 1,
    "/icon/install": 1,
    "/packages/status": 1,
    "/packages/updates": 1,
    "/packages/progress": 1,
    "/packages/install": 1,
    "/packages/remove": 1
  };

  function localPathOf(url) {
    var s = String(url || "");
    if (s.indexOf("http://127.0.0.1:18194") === 0) s = s.slice("http://127.0.0.1:18194".length);
    else if (/^[a-z]+:\/\//i.test(s)) return null;
    return s.split("?")[0];
  }

  function OfflineXHR() {
    var self = this;
    this._native = new NativeXHR();
    this._intercept = false;
    this._state = { readyState: 0, status: 0, statusText: "", response: "", responseText: "", responseType: "" };
    this._listeners = {};
    this._tlg = null;
    ["readyState", "status", "statusText", "response", "responseText", "responseType", "timeout", "withCredentials"].forEach(function (name) {
      Object.defineProperty(self, name, {
        configurable: true,
        enumerable: true,
        get: function () { return self._intercept ? self._state[name] : self._native[name]; },
        set: function (value) {
          if (self._intercept) self._state[name] = value;
          else self._native[name] = value;
        }
      });
    });
    ["onload", "onerror", "ontimeout", "onreadystatechange", "onabort", "onprogress"].forEach(function (name) {
      Object.defineProperty(self, name, {
        configurable: true,
        enumerable: true,
        get: function () { return self._listeners[name] || null; },
        set: function (fn) {
          self._listeners[name] = fn;
          if (!self._intercept) self._native[name] = fn;
        }
      });
    });
  }
  OfflineXHR.prototype.open = function (method, url, async) {
    var path = localPathOf(url);
    var intercept = !!(path && (path.indexOf("/beacon/") === 0 || HANDLED[path]));
    this._tlg = {
      method: String(method || "GET").toUpperCase(),
      url: String(url),
      path: path,
      async: async !== false,
      intercept: intercept,
      headers: {}
    };
    this._intercept = intercept;
    if (intercept) {
      this._state.readyState = 1;
      return;
    }
    Object.keys(this._listeners).forEach(function (name) {
      if (this._listeners[name]) this._native[name] = this._listeners[name];
    }, this);
    return this._native.open.apply(this._native, arguments);
  };
  OfflineXHR.prototype.setRequestHeader = function (key, value) {
    if (this._intercept && this._tlg) {
      this._tlg.headers[String(key).toLowerCase()] = String(value);
      return;
    }
    return this._native.setRequestHeader.apply(this._native, arguments);
  };
  OfflineXHR.prototype.send = function (body) {
    if (this._intercept) {
      try { handleXhr(this, this._tlg, body); }
      catch (e) { reply(this, 500, { ok: false, error: String((e && e.message) || e) }, this._tlg ? this._tlg.async : true); }
      return;
    }
    return this._native.send.apply(this._native, arguments);
  };
  OfflineXHR.prototype.abort = function () {
    if (this._intercept) return;
    return this._native.abort();
  };
  OfflineXHR.prototype.getAllResponseHeaders = function () {
    if (this._intercept) return "";
    return this._native.getAllResponseHeaders();
  };
  OfflineXHR.prototype.getResponseHeader = function (name) {
    if (this._intercept) return null;
    return this._native.getResponseHeader(name);
  };
  OfflineXHR.UNSENT = 0;
  OfflineXHR.OPENED = 1;
  OfflineXHR.HEADERS_RECEIVED = 2;
  OfflineXHR.LOADING = 3;
  OfflineXHR.DONE = 4;
  window.XMLHttpRequest = OfflineXHR;

  window.tlgOfflineLoadHen = offlineLoadHen;
  window.tlgOfflineResetShellui = offlineResetShellui;
  window.TLG_OFFLINE_STATE = function () { return { hen: henState, shellui: shelluiState }; };

  setTimeout(function () { ensureBridge(); }, 100);
})();
