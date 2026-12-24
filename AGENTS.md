# Agent setup instructions — TLG's Jailbreak (PS5 14.10)

These instructions are for an AI assistant helping a user set up and run this
repository on **macOS, Linux, WSL, or Docker** with a **PS5 on firmware 14.10**
on the same LAN.

Your job is to prepare the host side, guide the user through the console steps,
and only then help run the full chain. Work step by step and keep the user
informed with short, high-level updates.

## Hard safety rules

- Run only on hardware the user owns and is authorised to test.
- Confirm with the user before starting the full exploit run. Do not run it
  unattended.
- PS5 must be **off PSN**, use a **throw-away profile**, and have **automatic
  updates disabled**. Ask the user to confirm this before proceeding.
- Only **one driver** may talk to the console at a time. Never start a second
  `run_1410_hen.py`, `cn.py`, or other console driver while one is running.
- Never reboot, rest mode, power-cycle, or unload AniketosHEN on your own.
  Never call `cn.py reload` unless the user explicitly asks.
- Never write to `beacon/cn.js` manually except the runner's normal reset to
  `/* none */\n`. If a driver is killed or times out, make sure
  `beacon/cn.js` contains `/* none */\n` before doing anything else.
- Do not edit `document/en/ps5/**` or the exploit payload to "fix" a failed
  attempt. The chain and heap layout are calibrated.
- Do not expose the host/DNS server to the public internet. Keep it on the
  user's private LAN.
- Do not print, commit, or publish host logs, console dumps, LAN/console IPs,
  console identifiers, or certificates/private keys. Logs are private.
- Do not install random third-party scripts or binaries. This repository
  already contains everything needed (`host.py`, `scripts/fakedns.py`,
  `document/`, `artifacts/`, `working-set/v19/`).
- Do not modify the repository or create git commits unless the user asks.

## 1. Check prerequisites

In the repository root:

```sh
pwd
python3 --version
openssl version
python3 run_1410_hen.py --check
```

- Python 3 and `openssl` are required. There are no pip/npm/build dependencies.
  On Linux/WSL native runs need root or `CAP_NET_BIND_SERVICE` for UDP 53 and
  TCP 443; Docker handles the low ports via published mappings.
- For Docker (Linux/macOS/WSL2), prefer:
  `python3 scripts/docker_run.py --check`, then `--setup-only` / full run.
  The wrapper detects the host LAN IP (asking Windows from WSL), publishes
  UDP 53 and TCP 443/8444, and bind-mounts the repo at `/app`.
- `--check` must print `PREFLIGHT OK` and show host/DNS status, plus the
  standalone tile installer/kstuff preflight info. It also checks that
  `/tmp/v19` points at this checkout and creates that symlink if needed.
- The first send auto-unpacks
  `artifacts/aniketoshen-1400/bootstrapper.elf.lzma` to
  `bootstrapper.elf` (about 46 MB; SHA-1 is checked).
- If `--check` reports HEN already loaded on 5055/9048, tell the user to unload
  AniketosHEN via Toolbox first; do not unload it yourself.
- If an existing `host.py`/`fakedns.py` process is already running from a
  different folder, report that to the user before starting anything else.

## 2. Start the local host and DNS

```sh
python3 run_1410_hen.py --setup-only
```

This starts `host.py` and the fake DNS child if needed and prints the PS5
instructions. Capture the displayed **host LAN IP** (or ask the user for it /
use `--host-ip <host-lan-ip>`). With Docker use
`python3 scripts/docker_run.py --setup-only` instead.

The host needs UDP 53, TCP 443, and TCP 8444. If startup fails with a
permission error on Linux/macOS, explain that elevated privileges or the
Docker wrapper are needed and ask the user before running with `sudo` or
changing a redirect. With Docker, make sure the host firewall allows those
ports and that nothing else owns UDP 53 (for example `systemd-resolved`).

Verify the local host is alive without printing private files:

```sh
curl -sk --max-time 5 https://127.0.0.1/document/en/ps5/src/hostip.js
```

It should print `window.__TLG_HOST_IP="<host-lan-ip>";`. A request for
`/host.log` should return 404 (the host intentionally restricts paths).

## 3. Guide the user on the PS5

Ask the user to do these steps and confirm when done:

1. Set PS5 network DNS to manual:
   - Primary DNS: the host LAN IP printed by `--setup-only`
   - Secondary DNS: `0.0.0.0`
2. Open **Settings → User's Guide** (or the User's Guide tile on Home).
3. Accept the self-signed certificate once if prompted
   (**Advanced → Proceed once**).
4. Leave User's Guide open and do not close or reload it while the runner is
   working.

Stop here and wait for explicit user confirmation that the console is ready.

## 4. Run the chain (only after confirmation)

Run in the foreground / a persistent session with a generous timeout:

```sh
python3 run_1410_hen.py --page-timeout 1800
```

- The normal run takes roughly 9–10 minutes and waits for a fresh Guide page.
- The hosted Guide page uses HEN quick mode: after the initial copy/channel/
  shield trials settle, it jumps directly to the console page instead of
  walking the research scenario battery.
- Do not start another copy if it appears to be waiting.
- Do not touch the console while it is working.
- Output is intentionally high-level only: steps, `[OK]` lines, current time,
  and ETA. Full driver output goes to
  `working-set/v19/work/orchestrator-<stamp>.log`. Use `--verbose` only when
  debugging and avoid dumping raw memory details to the user unless needed.
- If it fails and waits for a fresh page, ask the user to fully close and
  reopen User's Guide (not just reload), then let the runner continue. If the
  new page still stops at `CAL_ADD_TABLE_REPLACED`, ask the user to reboot the
  console and open User's Guide again. Do not manually edit `cn.js`.
- The runner always resets `beacon/cn.js` to `/* none */\n` on exit and stops
  the host/fake-DNS processes it manages.
- After the exploit opens TCP 9021, the default run installs the offline files:
  the **TLG's Jailbreak** tile (`TLGJ14101`), the bundled offline **Kraken
  Auto Loader / Inkjet** deck and the AniketosHEN 2.1 bootstrapper + merged
  14.10 kstuff under `/data/homebrew/TLG-Tile/`. It does **not** load HEN
  automatically; the console-side Kraken deck does that after the user presses
  **Load HEN + kstuff**. A short-lived PS5 browser page may open to save the
  offline AppCache; wait for the runner to report `[DONE] offline tiles ready`.
  If TCP 9021 is already open and only the files need updating, use
  `python3 run_1410_hen.py --tile-only`.
- Credit for the post-jailbreak app/workflow belongs to MotoSquid's
  PS5-Kraken-Jailbreak / Inkjet (MIT), with mja00's kstuff-ng no-TF work and
  AniketosHEN contributors; do not present it as TLG-authored.

## 5. Confirm success

A successful hosted run ends with `[DONE] offline tiles ready ...` after the
tile installer reports ready (it no longer ends at `HEN READY`; HEN is loaded
later from the offline deck). It reports the tile installer/deck upload result
and the orchestrator log path. On the console, the user opens **TLG's
Jailbreak** -> **Jailbreak** (or **Install / Manage with Kraken**), which opens
the offline Kraken / Inkjet deck and installs the **Kraken Auto Loader** tile,
then presses **Load HEN + kstuff**; HEN should answer on HTTP 5055 / control
9048.

Tell the user:

- HEN is **per-boot**; a cold reboot loses it. After the offline tiles are
  installed, the user opens **TLG's Jailbreak** on the home screen, presses
  **Jailbreak** (or **Install / Manage with Kraken**) to open the offline
  Kraken / Inkjet deck, then presses **Load HEN + kstuff**. No host PC/DNS is
  needed for that step.
- The Kraken Auto Loader / Inkjet post-jailbreak workflow is MotoSquid's
  PS5-Kraken-Jailbreak (MIT), with mja00's kstuff-ng no-TF work and AniketosHEN
  contributors; give them credit.
- Rest Mode preserves the HEN daemon/ShellUI on the tested path. If the
  Connect web server on 5055 does not answer after resume, toggle the
  Connect/Toolbox web server once.
- The fake DNS forwards ordinary domains (including `pkg-zone.com`) to the
  upstream resolver and returns `NXDOMAIN` for built-in PlayStation/Sony/PSN
  suffixes, so the PS5 can access package catalogs without switching DNS to
  Automatic and re-entering PSN/update exposure. Keep the PS5 on manual DNS
  (host LAN IP + `0.0.0.0`) while the listener is running. This is DNS
  filtering only, not firewall isolation; stay signed out of PSN, keep
  automatic updates disabled, and use a throw-away profile. If other apps
  need general internet without blocking, stop `fakedns.py` first, then
  restore DNS to Automatic only if the user accepts PSN exposure.
- Keep logs/state private.

## Troubleshooting quick reference

| Symptom | What to do |
|---|---|
| `PREFLIGHT FAILED` | Read the missing file/path in the message; do not invent files. Confirm you are in the repo root. |
| `host: 443` / UDP 53 bind failure | Ask the user before using `sudo`, stopping `systemd-resolved`, or configuring a redirect; Docker publishes those ports automatically. |
| `AniketosHEN already appears loaded` | Ask the user to unload via Toolbox → AniketosHEN → Unload, then reopen User's Guide. |
| Guide page never answers | Confirm PS5 DNS primary is the host LAN IP, secondary `0.0.0.0`; firewall allows UDP 53/TCP 443/TCP 8444; reopen User's Guide. |
| Attempt failed / timed out | Ensure `beacon/cn.js` is `/* none */\n`; fully close/reopen User's Guide for a fresh page; retry. If it stops at `CAL_ADD_TABLE_REPLACED`, reboot and open User's Guide again. |
| 5055 closed after Rest Mode | Toggle Connect web server in Toolbox once. |
| `--verbose` needed | Use it only for diagnosis; summarize high-level errors back to the user. |
