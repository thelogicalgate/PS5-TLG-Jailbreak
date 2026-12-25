```text
  ████████╗██╗      ██████╗       ██╗ █████╗ ██╗██╗     ██████╗ ██████╗ ███████╗ █████╗ ██╗  ██╗
  ╚══██╔══╝██║     ██╔════╝       ██║██╔══██╗██║██║     ██╔══██╗██╔══██╗██╔════╝██╔══██╗██║ ██╔╝
     ██║   ██║     ██║  ███╗      ██║███████║██║██║     ██████╔╝██████╔╝█████╗  ███████║█████╔╝
     ██║   ██║     ██║   ██║ ██   ██║██╔══██║██║██║     ██╔══██╗██╔══██╗██╔══╝  ██╔══██║██╔═██╗
     ██║   ███████╗╚██████╔╝ ╚█████╔╝██║  ██║██║███████╗██████╔╝██║  ██║███████╗██║  ██║██║  ██╗
     ╚═╝   ╚══════╝ ╚═════╝   ╚════╝ ╚═╝  ╚═╝╚═╝╚══════╝╚═════╝ ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝
                                TLG's Jailbreak
                (x.com/thelogicalgate/github.com/thelogicalgate)
  Research credits: Andriushkajs, Andrew-dll, MotoSquid, marion909,
    pastawithpesto, cobrajet302gt, xS3Cx, ps5-payload-dev, ZigZagBoi1,
    mja00, ntfargo, arg0WAK, buzzer-re, drakmor, EchoStretch, LightningMods,
    astrelsky, zecoxao, darkxex, devravik, rawgame4, GoldHEN, ChendoChap,
    PS5Dev, idlesauce, TheOfficialFloW, Gezine, 1nk1, Cryptogenic,
    aydencharles, blackbearreloaded, hammer-83, terrafirma2021, wooolu,
    X-F1REBALL-X, itsPLK, DuskFal1, Helloyunho, jordyidk, shahrilnet,
    Crypt0s, sleirsgoevy
```

# TLG's Jailbreak — PS5 14.10

## How is this different from Kraken Jailbreak?

Both projects start from the PS5 WebKit entry point and finish at
**AniketosHEN**, but the kernel stage and how the exploit is driven are
different:

| | TLG's Jailbreak (this repo) | Kraken / Inkjet |
|---|---|---|
| **Firmware** | **PS5 14.10 only**, validated on retail 14.10 | PS5 **14.00 and 14.10**, auto-selected (`probe757` / `probe1410`) |
| **Control flow** | Host-side CLI runner (`run_1410_hen.py`) on macOS/Linux/WSL or Docker starts host + fake DNS, waits for a fresh User's Guide page, and drives a page-side command console through `/beacon/cn.js` (`zkOCmd` / `zkOJob`) | In-page **Inkjet web launcher** with **Jailbreak** and **Load HEN** buttons; host handles the HEN handoff automatically |
| **Kernel stage** | After the `galberik` CSSFontFace userland ARW, builds a **parked-thread / stale-kernel-stack kernel-call session** (`seq64.py`, `fd16`/`fd18`, `run65.py`). Each named stale page performs one kernel call (`copyout`/`memcpy`); `kprep757.py` builds `payload_args` (pipe2 + IPv6 UDP socket overlap) and applies the root/JIT credential caps. | **`probe757` / `probe1410`** stale-GPU-PTE / GPU-vmid and fd-table tail-reclaim kernel R/W path: patches security flags/Debug Settings, unlocks `jitshm`, and runs the ELF loader. |
| **KASLR / slide** | `slide.py` uses the PF_ROUTE routing-socket leak, then applies the 14.10 offsets. | Kraken's probe performs its own KASLR/slide handling and kernel write path. |
| **ELF loader / HEN** | `fulljit.py` maps stock `elfldr-v0.28` into `jitshm`, calls its entry with the constructed `payload_args`, waits for TCP 9021, then installs the offline TLG tile plus the bundled **Kraken / Inkjet post-jailbreak deck**. The deck loads Kraken's AniketosHEN 2.1 bootstrapper and merged 14.10 kstuff on demand. | Leaves stock `elfldr-v0.28` on TCP 9021; Inkjet/host (or the offline deck) sends the kstuff P3 + bootstrapper to start AniketosHEN. |
| **Distribution** | Narrower 14.10 research path: CLI with high-level progress/ETA, offline **TLG's Jailbreak** tile, and the offline **Kraken Auto Loader / Inkjet** deck credited to MotoSquid's Kraken project. | Broader community distribution: in-page UI, 14.00+14.10 support, Tester server, Payload Deck / packages. |

Shared foundations: both use the `galberik-userland` CSSFontFace WebKit chain
(Andrew-dll), stock `elfldr` (ps5-payload-dev), and the source-rebuilt
AniketosHEN bootstrapper. Neither provides cold-boot persistence; both are
per-boot after the exploit runs.

---

## What is this?

A one-command host-side runner for a **PS5 14.10** jailbreak path (macOS, Linux, WSL, or Docker):

```text
User's Guide WebView (PS5 14.10)
  └─ galberik WebKit chain (userland ARW + native primitives)
       └─ beacon command console (zkOCmd / zkOJob)
            └─ Host runner drives:
                 seq64.py → fd16/fd18 parked-thread kernel calls
                 kprep757.py prepare/readchain/write/caps
                 fulljit.py + elfldr-v0.28 entry
                 TCP 9021 → offline TLG tile installer (TLGJ14101)
                 + Kraken Auto Loader deck (KRKN00001, offline)
                 on-device Load HEN + kstuff → AniketosHEN 2.1
```

**Use only on hardware you own and are authorised to test.** Keep the PS5 off
PSN, use a throw-away profile, and disable automatic updates.

---

## Quick start

Requirements: Python 3, `openssl`, and a PS5 on **14.10** on the same LAN.
The host needs UDP 53, TCP 443, and TCP 8444; if the OS refuses those ports,
run natively with `sudo`/`CAP_NET_BIND_SERVICE` or use the Docker wrapper
below. The one-click `run_1410_hen.command` launcher is macOS-only.

```sh
git clone https://github.com/thelogicalgate/PS5-TLG-Jailbreak.git
cd PS5-TLG-Jailbreak

python3 run_1410_hen.py --check       # banner + preflight + host/DNS status
python3 run_1410_hen.py --setup-only  # start host + fake DNS, print PS5 steps
python3 run_1410_hen.py               # full run (waits for a fresh Guide page)
```

You can also double-click `run_1410_hen.command` on macOS.

### Linux / WSL / Docker

**Docker wrapper (recommended for Linux, WSL2, and Windows/macOS Docker Desktop):**

```sh
python3 scripts/docker_run.py --check
python3 scripts/docker_run.py --setup-only
python3 scripts/docker_run.py               # full run
python3 scripts/docker_run.py --host-ip 192.168.1.50 --page-timeout 1800
```

The wrapper builds `ps5-tlg-jailbreak:local` on first use, bind-mounts the repo
at `/app`, detects the host LAN IP (from WSL it asks Windows for the default
adapter), and publishes `UDP 53 -> 5353`, `TCP 443 -> 8443`, and
`TCP 8444 -> 8444` to the container. All processes inside the container use
unprivileged ports. Before starting, it stops leftover containers from the TLG
image and refuses to run if another running container already publishes host
UDP 53, TCP 443, or TCP 8444 (so a stale container cannot silently take the
Guide DNS/TLS traffic). Allow those host ports through the firewall and make
sure nothing else (for example `systemd-resolved` on Linux) owns UDP 53.

The default run also installs the offline **TLG's Jailbreak** tile and
kstuff payload; the repo is bind-mounted so the tile files are available
without extra image changes. `--tile-only` and `--tile-timeout` are passed
through to the runner.

- On Windows, Docker Desktop is the easiest path; it publishes the ports on
  the Windows LAN interfaces. Docker Engine inside WSL2 needs WSL2 mirrored
  networking (or a `netsh portproxy` rule) so the PS5 can reach the ports.
- If the LAN IP is not the one you want, pass `--host-ip <your-lan-ip>` (or
  set `PS5_HOST_IP`).

**Native Linux or WSL (without Docker):**

```sh
sudo apt-get install -y python3 openssl procps iproute2
sudo python3 run_1410_hen.py --host-ip 192.168.1.50
```

The runner listens on UDP 53, TCP 443, and TCP 8444; root (or
`CAP_NET_BIND_SERVICE`) is needed for the privileged ports. Native WSL2 needs
mirrored networking or a Windows port proxy manually; the Docker wrapper does
the port publishing for you. The runner creates a `/tmp/v19` symlink to this
checkout, which works on Linux/WSL as on macOS.

**Native Windows (PowerShell):**

```powershell
python run_1410_hen.py --host-ip 192.168.1.50 --page-timeout 1800
```

Runs the same chain without WSL or Docker. The runner replaces the POSIX-only
bits transparently: `/tmp/v19` is created as a directory junction (`mklink /J`)
instead of a symlink, process detection goes through `Get-CimInstance
Win32_Process` instead of `pgrep`, `cn.py` falls back to `msvcrt.locking` and
retries command-file replacement on Windows, and the fake DNS binds to the
specific host LAN IP (not `0.0.0.0`) so it coexists with Windows services that
keep `UDP 0.0.0.0:53` reserved (ICS / Internet Connection Sharing). Open
PowerShell as Administrator for the privileged ports (TCP 443, TCP 8444,
UDP 53); make sure Windows Firewall allows them on your LAN profile and nothing
else owns UDP 53.

Useful options:

```sh
python3 run_1410_hen.py --ps5 <console-ip>
python3 run_1410_hen.py --host-ip <host-lan-ip>
python3 run_1410_hen.py --attempts 1 --max-extra-batches 4
python3 run_1410_hen.py --page-timeout 1800
python3 run_1410_hen.py --tile-only     # update offline tiles/deck files when TCP 9021 is open
python3 run_1410_hen.py --verbose       # include raw driver/boot output
```

By default the runner prints only high-level progress lines with the current
time and an ETA remaining; full driver output still goes to the orchestrator
log under `working-set/v19/work/`.

### On the PS5

1. Unload any running AniketosHEN from Toolbox before a full run.
2. Set the console DNS to manual:
   - **Primary DNS:** the host LAN IP printed by the runner
   - **Secondary DNS:** `0.0.0.0`
3. Open **Settings → User's Guide** and leave it open. Accept the self-signed
   certificate once (`Advanced → Proceed once`).
4. The runner detects the fresh page, runs the kernel chain, loads
   `elfldr-v0.28`, opens TCP 9021, and installs the offline **TLG's Jailbreak**
   tile plus the **Kraken Auto Loader / Inkjet** deck files. HEN is not loaded
   by the runner; open the TLG tile and press **Jailbreak**, then
   **Install / Manage with Kraken** (or the Kraken Auto Loader tile) to load
   AniketosHEN 2.1 + kstuff on demand.

Do not close, reload, or navigate the Guide while the runner is working. The
runner always resets `beacon/cn.js` to idle before exiting.

Reliability depends on the WebContent heap layout. A first fresh Guide page can
reach kernel R/W and then a later reload in the same browser process can still
stop at `CAL_ADD_TABLE_REPLACED` (the sprayed string and fake font table no
longer line up). For another attempt, fully close the User's Guide app and
reopen it (not just reload); if the fresh page still fails, reboot the console
and open User's Guide again. Do not convert line endings or otherwise rewrite
files under `document/en/ps5/`: the served byte sizes are part of that heap
layout.

The hosted Guide payload runs in HEN quick mode (advertised by `host.py` via
`window.__TLG_HEN_FAST`): after the initial copy/channel/shield trial pages
settle, it jumps straight to the console page (scenario 44 run 360) instead of
walking the internal research scenario battery.

### Offline tiles and the Kraken post-jailbreak deck (no host PC after setup)

By default the runner installs and caches:
- **TLG's Jailbreak** (`TLGJ14101`, local port 18194): the reliable offline
  exploit entry (Jailbreak only; it no longer auto-loads HEN).
- the bundled **Kraken Auto Loader / Inkjet** offline deck (Kraken's actual
  Payload Deck UI with Payloads / Packages / Updates / Saved / Bookmarks tabs)
  and helper files under `/data/homebrew/TLG-Tile/`: merged 14.10 kstuff P3,
  AniketosHEN 2.1 bootstrapper, ShellUI reset helper, bundled Kraken payload
  ELFs (including Orbit Store 1.9.7 — patched for 14.10 firmware acceptance —
  and RecompStore Installer, fetched on demand with pinned hashes), a local
  HTTP status bridge (TCP 9050), and the tile installer.
- the **Kraken Auto Loader** tile (`KRKN00001`, installed by the TLG launcher's
  **Install / Manage with Kraken** button when you first run **Jailbreak**; it
  opens the cached offline deck at `http://127.0.0.1:18194/app/inkjet/index.html`).

After that, no host PC, DNS server, or network connection is needed:

1. Reboot the PS5.
2. Open **TLG's Jailbreak** and press **Jailbreak** (or **Install / Manage with
   Kraken**). The cached page runs the exploit chain and opens the offline
   Kraken / Inkjet deck; the Auto Loader tile is installed/updated on the way.
3. In the Payload Deck press **Load HEN** (or the Launcher view's Load HEN +
   kstuff) to send `/data/homebrew/TLG-Tile/kstuff.elf` first and then the
   AniketosHEN 2.1 bootstrapper over TCP 9021, and wait for `:5055`. Bundled
   payload cards run their local ELF directly over TCP 9021; **Reset ShellUI**
   is available too. After HEN is ready the offline deck also checks TCP 10101
   (ShadowMountPlus) and 34177 (Orbit Store service) and starts the bundled
   copies over TCP 9021 if the HEN autostart did not bring them up. The Packages
   tab reports installed folder-apps via the local status bridge; package
   downloads/reinstalls still require the PC-hosted Kraken tooling, while
   FPKG/fake-SELF support is provided by kstuff P3.
   Orbit Store's separate app image (`/data/homebrew/PPSA99177.ffpkg`) and
   global fakelib (`/data/shadowmount/fakelib`, `/data/shadowmount/emus`)
   are a one-time console-side setup; see
   [`artifacts/orbit-store/README.md`](artifacts/orbit-store/README.md).
4. FPKG/FSELF support comes from the kstuff P3 payload; stay off PSN and
   use a throw-away profile.

The **Kraken Auto Loader / Inkjet post-jailbreak workflow** is **MotoSquid's**
work from [PS5-Kraken-Jailbreak](https://github.com/MotoSquid/PS5-Kraken-Jailbreak)
(MIT), with mja00's kstuff-ng no-TF branch and the AniketosHEN contributors.
TLG packages it for offline use with credit; it is not claimed as TLG's own
post-jailbreak app.

The tiles survive reboots and can be refreshed while TCP 9021 is open with
`python3 run_1410_hen.py --tile-only` (does not start the host or DNS). This is
**offline reload**, not automatic cold-boot execution — you still tap the tile
after each cold boot.

The no-TF kstuff payload is experimental: it avoids the 14.xx ring-0
`#DB` path, includes the P2/P3 lock-poison hooks and fake-key FPKG crypto
emulation, and has been used to launch an installed FPKGi fake package on
retail 14.10. This build merges our 14.10 crypt/ClearKey fixes with Kraken's
syscall-path `mprotect` max-protection fix. See `artifacts/kstuff/README.md`.

### Controlled DNS for FPKGi / package catalogs (stay off PSN)

`scripts/fakedns.py` resolves `manuals.playstation.net` to the host (for the
User's Guide chain), forwards unmatched lookups to an upstream resolver
(`--dns`, default `8.8.8.8`), and returns `NXDOMAIN` for known
PlayStation/Sony/PSN suffixes by default. That means ordinary internet domains
and `pkg-zone.com` resolve normally while PSN account/store/update/telemetry
domains are blocked. `pkg-zone.com` is allowlisted by default; add more
exceptions with `--allow-suffix <domain>` or an extra suffix list with
`--blocklist <file>` (`--no-ps-blocking` disables the filter).

To keep only the DNS listener running at the host LAN IP:

```sh
mkdir -p config
printf 'A manuals.playstation.net <host-lan-ip>\n' > config/dns.conf
python3 scripts/fakedns.py -c config/dns.conf -p 53
```

Leave the PS5 on manual DNS (`Primary = host LAN IP`, `Secondary = 0.0.0.0`).
If you start `fakedns.py` standalone, stop it before a full
`run_1410_hen.py` run; the runner starts and manages its own host/DNS pair
(`python3 host.py --ip <host-lan-ip>` is also detected and reused by the
runner).

**Caveat:** DNS filtering is not firewall isolation. Apps with hardcoded IPs,
DNS-over-HTTPS/TLS, or IPv6 can bypass it. Stay signed out of PSN, keep
automatic updates disabled, use a throw-away profile, and add LAN firewall rules
if you need a hard guarantee.

---

## Notes / limitations

- **PS5 14.10 only** in the current public package.
- **No automatic cold-boot persistence.** Rest Mode preserves the HEN
  daemon/ShellUI on the tested path; if the Connect web server on 5055 does not
  answer after resume, toggle the Connect/Toolbox web server once. After a cold
  reboot, open the installed **TLG's Jailbreak** tile to jailbreak offline, then
  use **Install / Manage with Kraken** or the **Kraken Auto Loader** tile to
  load AniketosHEN 2.1 + kstuff, or run the host runner again if the tile was
  not installed.
- `services.kstuff=true` in `/api/v1/console` is an AniketosHEN ready marker;
  it can be set even when kstuff autoload is disabled or skipped. It is not by
  itself proof that kstuff is running.
- The runner keeps page-pipe writes at `<= 0x800` bytes and uses kernel
  virtual addresses for kernel copyout; do not feed user/XOM virtual addresses
  to kernel `copyout`.
- Logs and state are written under `working-set/v19/work/`; treat them as
  private to your console.

---

## Repository layout

| Path | Purpose |
|---|---|
| `run_1410_hen.py` / `.command` | Host-side orchestrator (`.command` is the macOS double-click launcher) |
| `host.py` | Restricted HTTPS host + fake DNS + dynamic host-IP endpoint |
| `scripts/fakedns.py` | Fake DNS server |
| `scripts/docker_run.py`, `Dockerfile`, `.dockerignore` | Docker wrapper for Linux/macOS/WSL2 (publishes UDP 53 and TCP 443/8444) |
| `document/en/ps5/` | User's Guide exploit page and runtime payload |
| `artifacts/aniketoshen-1400/` | AniketosHEN 2.1 14.00 port bootstrapper (Kraken) + patch/hash |
| `artifacts/kstuff/` | Merged 14.10 no-TF kstuff P3 payload + GPL-3.0 license/source patch |
| `artifacts/kraken-inkjet-files/` | Kraken files helper (MIT) used by the runner to upload offline files |
| `artifacts/shellui-reset/` | Kraken ShellUI reset helper (MIT) bundled for the offline deck |
| `artifacts/orbit-store/` | Orbit Store 1.9.7 14.10 firmware-acceptance patch script, docs, global fakelib (Kraken/drakmor) |
| `work/TLG-Tile/` | Standalone offline TLG tile + Kraken / Inkjet deck installer source + prebuilt installer |
| `working-set/v19/` | Parked-thread/kernel-call drivers and channel helpers (`seq64.py` is the portable setup runner) |
| `certs/README.md` | Certificate generation note (no private key shipped) |
| `14.10.md` | 14.10-specific flow and caveats |
| `AGENTS.md` | Safe step-by-step instructions for AI assistants to set up and guide a run |
| `CREDITS.md` | Research and component credits |
| `UPSTREAM.md` | Upstream sources and vendored files |

## AI-assisted setup

Point your AI assistant at [`AGENTS.md`](AGENTS.md) for safe, step-by-step
setup instructions: prerequisite checks, starting the local host/DNS, guiding
the PS5 DNS/User's Guide steps, and running the chain only after you confirm
the console is ready.

---

## Credits and license

See [CREDITS.md](CREDITS.md) for the full research and component credits, and
[UPSTREAM.md](UPSTREAM.md) for vendored sources.

MIT — see [LICENSE](LICENSE). Bundled GPL-3.0 components (`work/TLG-Tile/`,
`work/TLG-Tile/third_party/sdk-crt/`, and `artifacts/kstuff/`) retain their
own licenses; see `UPSTREAM.md` and their license files.

Follow: `(x.com/thelogicalgate/github.com/thelogicalgate)`
