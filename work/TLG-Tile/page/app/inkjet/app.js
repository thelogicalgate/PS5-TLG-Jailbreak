"use strict";

(function () {
  var LOADER = "http://127.0.0.1:9021";
  var HEN_HEALTH = "http://127.0.0.1:5055/api/v1/health";
  var DIR = "/data/homebrew/TLG-Tile/";
  var stateEl = document.getElementById("state");
  var logEl = document.getElementById("log");
  var loadHenBtn = document.getElementById("load-hen");
  var loadKstuffBtn = document.getElementById("load-kstuff");
  var resetBtn = document.getElementById("reset-shellui");
  var openTlgBtn = document.getElementById("open-tlg");
  var busy = false;
  var statusTimer = null;

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function logLine(text, cls) {
    var span = document.createElement("span");
    if (cls) span.className = cls;
    var now = new Date();
    var stamp = ("0" + now.getHours()).slice(-2) + ":" +
                ("0" + now.getMinutes()).slice(-2) + ":" +
                ("0" + now.getSeconds()).slice(-2);
    span.textContent = "[" + stamp + "] " + String(text) + "\n";
    logEl.appendChild(span);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function setState(text, cls) {
    stateEl.textContent = text;
    stateEl.className = "state" + (cls ? " " + cls : "");
  }

  function reach(url, timeoutMs) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        resolve(false);
      }, timeoutMs);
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
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        resolve("accepted");
      }, waitMs);
      try {
        fetch(url, { mode: "no-cors", cache: "no-store" }).then(function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve("ok");
        }, function (e) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve("transport: " + String((e && e.message) || e));
        });
      } catch (e) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve("transport: " + String((e && e.message) || e));
      }
    });
  }

  function setBusy(flag) {
    busy = !!flag;
    [loadHenBtn, loadKstuffBtn, resetBtn].forEach(function (btn) {
      if (btn) btn.disabled = flag;
    });
    if (!flag) refreshStatus();
  }

  function refreshStatus() {
    if (busy) return Promise.resolve(false);
    return reach(LOADER + "/", 1200).then(function (jailbroken) {
      if (!jailbroken) {
        setState("Not jailbroken yet — open TLG's Jailbreak and run Jailbreak first.", "warn");
        if (loadHenBtn) loadHenBtn.disabled = true;
        if (loadKstuffBtn) loadKstuffBtn.disabled = true;
        if (resetBtn) resetBtn.disabled = true;
        return false;
      }
      return reach(HEN_HEALTH, 1200).then(function (henUp) {
        if (henUp) {
          setState("Jailbroken · HEN is live. Press Reload / Load HEN + kstuff if the Toolbox is missing.", "good");
        } else {
          setState("Jailbroken · TCP 9021 is ready. Press Load HEN + kstuff.", "good");
        }
        if (loadHenBtn) {
          loadHenBtn.disabled = false;
          loadHenBtn.textContent = henUp ? "Reload HEN + kstuff" : "Load HEN + kstuff";
        }
        if (loadKstuffBtn) loadKstuffBtn.disabled = false;
        if (resetBtn) resetBtn.disabled = false;
        return true;
      });
    });
  }

  function logLoaderResult(label, result) {
    if (result === "ok" || result === "accepted") logLine(label + " request sent.", "ok");
    else logLine(label + " transport: " + result + " (continuing; the loader may still have accepted it).", "warn");
  }

  function loadKstuff() {
    if (busy) return Promise.resolve(false);
    setBusy(true);
    setState("Sending kstuff-ng P3 (14.10 merged)…", "");
    logLine("Requesting kstuff.elf on TCP 9021…");
    return fireLoader(DIR + "kstuff.elf?pipe=0", 15000).then(function (res) {
      logLoaderResult("kstuff.elf", res);
      logLine("Waiting for kstuff installation…");
      return sleep(8000);
    }).then(function () {
      logLine("kstuff request complete.", "ok");
      setBusy(false);
      return true;
    });
  }

  function loadHen() {
    if (busy) return Promise.resolve(false);
    setBusy(true);
    setState("Loading kstuff-ng P3, then AniketosHEN 2.1 — stay on this screen for a moment…", "");
    logLine("Loading order: kstuff.elf first, then bootstrapper.elf (Kraken flow).");
    return fireLoader(DIR + "kstuff.elf?pipe=0", 15000).then(function (res) {
      logLoaderResult("kstuff.elf", res);
      logLine("Waiting for kstuff installation…");
      return sleep(8000);
    }).then(function () {
      setState("Starting AniketosHEN 2.1 bootstrapper…", "");
      logLine("Requesting bootstrapper.elf on TCP 9021…");
      return fireLoader(DIR + "bootstrapper.elf?pipe=0", 15000);
    }).then(function (res) {
      logLoaderResult("bootstrapper.elf", res);
      logLine("Waiting for AniketosHEN API on 5055…");
      setState("AniketosHEN 2.1 is starting — wait for HEN READY. If the browser stays open, back out to Home to show the Toolbox.", "");
      return poll(HEN_HEALTH, 120000, 1200);
    }).then(function (up) {
      setBusy(false);
      if (up) {
        setState("HEN READY — AniketosHEN 2.1 and kstuff P3 are live. FPKG/FSELF support is armed.", "good");
        logLine("HEN health endpoint answered on 5055.", "ok");
        logLine("You can close this page and return to Home.", "ok");
        return true;
      }
      setState("AniketosHEN API did not answer within 120 s. If User's Guide/browser is open, back out to Home, then press Reload HEN + kstuff.", "bad");
      logLine("HEN health endpoint timed out.", "err");
      return false;
    });
  }

  function resetShellUI() {
    if (busy) return Promise.resolve(false);
    setBusy(true);
    setState("Resetting SceShellUI and asking AniketosHEN to re-inject the Toolbox…", "");
    logLine("Requesting shellui-toolbox.elf on TCP 9021…");
    return fireLoader(DIR + "shellui-toolbox.elf?pipe=0", 30000).then(function (res) {
      logLoaderResult("shellui-toolbox.elf", res);
      setState("ShellUI reset requested — wait for the Toolbox to reconnect.", "");
      return sleep(10000);
    }).then(function () {
      setBusy(false);
      return true;
    });
  }

  function takeInstallFlag() {
    try {
      if (sessionStorage.getItem("tlgInstallKraken") === "1") {
        sessionStorage.removeItem("tlgInstallKraken");
        return true;
      }
    } catch (ignore_storage) {}
    return window.location.search.indexOf("install=1") >= 0 ||
           window.location.hash.indexOf("install=1") >= 0;
  }

  function ensureKrakenIcon() {
    if (!takeInstallFlag()) return Promise.resolve();
    return reach(LOADER + "/", 1500).then(function (up) {
      if (!up) return;
      setState("Installing / updating the Kraken Auto Loader tile…", "");
      logLine("Requesting tile-installer.elf --kraken-only on TCP 9021…");
      return fireLoader("/data/homebrew/TLG-Tile/tile-installer.elf?pipe=0&args=--kraken-only", 30000).then(function (res) {
        logLoaderResult("tile-installer.elf --kraken-only", res);
        return sleep(6000);
      }).then(function () {
        logLine("Kraken Auto Loader tile install/update request finished.", "ok");
        try {
          if (window.history && history.replaceState) {
            history.replaceState(null, "", "/app/inkjet/index.html");
          }
        } catch (ignore_history) {}
      });
    });
  }

  loadHenBtn.addEventListener("click", function () { loadHen(); });
  loadKstuffBtn.addEventListener("click", function () { loadKstuff(); });
  resetBtn.addEventListener("click", function () { resetShellUI(); });
  openTlgBtn.addEventListener("click", function () {
    window.location.href = "/app/index.html";
  });

  ensureKrakenIcon().then(function () {
    logLine("TLG's Jailbreak offline deck ready.", "ok");
    logLine("Kraken / Inkjet post-jailbreak workflow credit: MotoSquid (PS5-Kraken-Jailbreak).");
    return refreshStatus();
  });
  statusTimer = setInterval(function () {
    if (!busy && document.visibilityState !== "hidden") refreshStatus();
  }, 2500);
  window.addEventListener("pagehide", function () {
    if (statusTimer) clearInterval(statusTimer);
  });
})();
