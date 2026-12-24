# TLG-Tile — standalone offline Home tile + Kraken / Inkjet deck

A standalone ELF that installs a second Home-screen tile for the offline
PS5 14.10 jailbreak / HEN loading flow. The installer, embedded page server,
manifest generator and launcher page are TLG-authored clean-room code.

## Decisions

| Item | Value |
| --- | --- |
| Tile title ID | `TLGJ14101` |
| Tile name | `TLG's Jailbreak` |
| Local launcher port | `18194` (loopback only) |
| Tile deeplink | `http://127.0.0.1:18194/app/index.html` |
| Page seed URL | `http://127.0.0.1:18194/seed.html?v=1.3.2` |
| Console data dir | `/data/TLG-Tile/` (`tile.log`, `ready`) |
| Installer path on console | `/data/homebrew/TLG-Tile/tile-installer.elf` |
| Bootstrapper path on console | `/data/homebrew/TLG-Tile/bootstrapper.elf` |
| Installer build output | `work/TLG-Tile/dist/tlg-tile-installer.elf` |
| Launcher version marker | `/app/1.1.0/__complete__` contains `1.1.0` |
| Installer version marker | `/__complete__` and `/cached?v=1.3.2` use `1.3.2` |
| Kraken Auto Loader tile | `KRKN00001` (`Kraken Auto Loader`), local deeplink `/app/inkjet/index.html` |

`assets/icon0.png` / `assets/icon0.svg` and `page/app/icon.svg` are TLG's own
red TLG logo. The launcher page under `page/app/` (HTML/CSS/JS plus icon) and
the seed page `page/seed.html` are TLG-authored clean-room assets. The offline
post-jailbreak deck `page/app/inkjet/` provides the bundled Kraken workflow:
**Load HEN + kstuff** uses Kraken's AniketosHEN 2.1 port and kstuff loading
order, and **Install / Manage with Kraken** installs the `KRKN00001` Kraken
Auto Loader tile and opens the deck. Kraken / Inkjet credit belongs to
MotoSquid's [PS5-Kraken-Jailbreak](https://github.com/MotoSquid/PS5-Kraken-Jailbreak)
(MIT; `LICENSES/kraken-MIT.txt`). The exploit bundle core lives under
`page/app/1.1.0/m14/`; only the post-exploit `offline.js` handoff changed.

## How it works

1. `tools/gen_page.py` copies `page/` to `build/page/`, writes the root
   `/__complete__` marker from `VERSION`, and builds `cache.appcache` from all
   built assets except `seed.html` and the manifest itself. `tools/gen_assets.py`
   embeds `build/page/` as C arrays; `tools/gen_icon.py` embeds the tile icon.
2. On the console, `main.c`:
   - writes `/user/app/TLGJ14101/sce_sys/param.json` and `icon0.png`
     atomically (`titleName` is `TLG's Jailbreak`, `deeplinkUri` is
     `http://127.0.0.1:18194/app/index.html`);
   - registers the tile through the system AppInstUtil service
     (`sceAppInstUtilInitialize` on a short-lived worker thread, then
     `sceAppInstUtilAppInstallTitleDir` resolved from `libSceAppInstUtil.sprx`
     with an `sceAppInstUtilAppInstallAll` fallback);
   - repairs WebBrowser `ApplicationCache.db*` ownership with `lchown` by
     copying the owning uid/gid from the browser shell's existing storage
     files;
   - starts a loopback HTTP server on `127.0.0.1:18194` serving the embedded
     assets. `/cache.appcache` is filtered for the requesting firmware from the
     User-Agent: lines for other `/offsets/*.js` files are removed, the
     matching offset is kept, and pre-14 firmware also drops `/m14/` entries.
     Other routes are `/seed.html`, `/cached?v=1.3.2`, `/failed`,
     `/__complete__`, `/version`, and the page assets themselves;
   - supports `kraken-tile.elf (small installer)`: writes `/user/app/KRKN00001/sce_sys/param.json`
     and `icon0.png` and registers/updates the Kraken Auto Loader tile, then
     exits without seeding the cache (used by the deck's
     **Install / Manage with Kraken** button);
   - opens the PS5 browser at `/seed.html?v=1.3.2`; `seed.html` waits for the
     AppCache `cached`/`noupdate`/`updateready` event, fetches
     `/__complete__`, then calls `/cached?v=<version>`;
   - waits up to 90 s for that cache marker, stops the server and writes
     `/data/TLG-Tile/ready`
     (`status=ready|cached=1|registered=1|nonce=...`) or an error/timeout
     marker, then exits.
3. The launcher page `/app/index.html` loads `/app/i18n.js`, `/app/net.js` and
   `/app/menu.js` in that order. It checks the local app/loader endpoints and
   the `/app/1.1.0/__complete__` cache marker, shows the red **Jailbreak**
   button and the blue **Install / Manage with Kraken** button. Both run the
   offline exploit; after the chain the page opens
   `/app/inkjet/index.html`, which runs the installer with
   `kraken-tile.elf (small installer)` to install/update the Kraken Auto Loader tile and then shows
   the post-jailbreak deck. The launcher footer and deck credit Kraken / Inkjet
   to MotoSquid and the AniketosHEN/kstuff contributors.
4. Subsequent reboots: the **TLG's Jailbreak** tile opens the cached launcher
   page from WebBrowser AppCache while the local server is not running. The
   exploit page runs the validated chain and gets stock elfldr/socksrv on 9021;
   it no longer installs HEN itself. It opens the cached Kraken / Inkjet deck
   (`/app/inkjet/index.html`), where **Load HEN + kstuff** sends
   `/data/homebrew/TLG-Tile/kstuff.elf?pipe=0` first and then
   `/data/homebrew/TLG-Tile/bootstrapper.elf?pipe=0` (AniketosHEN 2.1), and
   waits for `:5055`. No PC host, DNS, or network is needed after installation.
5. `run_1410_hen.py` (repo root):
   - default run: after the exploit and TCP 9021 are ready, calls the tile
     phase directly and does not install HEN;
   - tile phase: launches the bundled Kraken `inkjet-files.elf` helper raw on
     TCP 9021, uploads the unpacked AniketosHEN 2.1 bootstrapper, merged
     kstuff, ShellUI reset helper and tile installer to
     `/data/homebrew/TLG-Tile/` and `/data/homebrew/TLG-Tile/payloads/` via the
     helper's `UNPACK` protocol on 9049 (including the helper itself for the
     offline HTTP status bridge on 9050), launches the tile installer through
     socksrv 9021, and polls `TLG-Tile/ready-ok`/`ready-error` via helper `STAT`;
   - `--tile-only`: same tile phase when TCP 9021 is open; does not start/stop
     host.py/fakedns.py and does not run the exploit chain.

## Build

Requires the PS5 Payload SDK (`PS5_PAYLOAD_SDK`, tested with the local SDK in
the `ps5t-build` container at `/opt/ps5-payload-sdk`). The build links
`third_party/sdk-crt`, the startup code vendored from `ps5-payload-sdk`
(GPL-3.0; see `third_party/sdk-crt/LICENSE` and
`third_party/sdk-crt/README.md`).

```sh
# Linux/container with the SDK (for example /opt/ps5-payload-sdk):
PYTHON=python3 PS5_PAYLOAD_SDK=/opt/ps5-payload-sdk make -j4
# outputs: build/tlg-tile-installer.elf (unstripped), dist/tlg-tile-installer.elf (stripped)
```

Offline deck notes: the Payloads tab runs bundled local ELFs through TCP 9021;
Packages reports installed folder-apps via the local TCP 9050 bridge but
downloads/reinstalls require the PC-hosted Kraken tooling; Saved payload
management is disabled offline; Load HEN and Reset ShellUI work without a PC.

Local host checks (no console access):

```sh
python3 tools/gen_page.py
python3 tools/verify_page.py
node --check page/app/i18n.js
node --check page/app/net.js
node --check page/app/menu.js
node --check page/app/inkjet/app.js
node --check page/app/1.1.0/m14/src/poc/offline.js
node --check page/app/1.1.0/m14/src/main.js
node --check page/app/1.1.0/m14/src/poc/payload.js
```

## Clean-room verification

The installer sources, tools and TLG launcher page assets contain no
third-party launcher implementation, headers or copied comments. The vendored
`third_party/sdk-crt` is intentionally retained from `ps5-payload-sdk` under
its own GPL-3.0 license. The Kraken / Inkjet offline deck and icon are credited
to MotoSquid's PS5-Kraken-Jailbreak under `LICENSES/kraken-MIT.txt`. The
exploit bundle core is unchanged except for the post-exploit `offline.js`
handoff.

```sh
# Expected: no output from src/, tools/ and launcher page assets
grep -RIn --exclude-dir=third_party -e 'PS5-Tools' \
  src tools page/seed.html page/app/index.html page/app/i18n.js \
  page/app/net.js page/app/menu.js page/app/style.css page/app/icon.svg
# Expected: no output (launcher assets are not byte-identical to any build copy)
shasum -a 256 page/app/index.html page/app/i18n.js page/app/net.js \
  page/app/menu.js page/app/style.css
```

The exploit bundle core remains frozen for heap-layout stability; only the
post-exploit `page/app/1.1.0/m14/src/poc/offline.js` handoff was updated to stop
before HEN loading and open the Kraken / Inkjet deck.

## Console test steps (pending on retail 14.10)

1. Build the installer ELF and ensure the AniketosHEN 2.1 lzma unlocks on the
   host (`resolve_bootstrapper()` in `run_1410_hen.py`).
2. Fresh default run (`python3 run_1410_hen.py --ps5 <console-ip>`) should
   exploit, upload the offline files via the Kraken helper, install TLG's
   Jailbreak tile and cache both the TLG launcher and offline Kraken deck.
3. Reboot and launch **TLG's Jailbreak** with no host/DNS: **Jailbreak** should
   run the exploit and open the offline deck; **Install / Manage with Kraken**
   should ensure the `KRKN00001` Kraken Auto Loader tile exists and open the
   deck.
4. In the deck, **Load HEN + kstuff** should send kstuff then AniketosHEN 2.1
   and reach `:5055`; **Load kstuff only**, **Reset ShellUI**, and FPKG launch
   should be exercised before treating the integration as validated.

## Licences / attribution

- TLG-Tile original source: `src/`, `tools/`, `page/app/index.html`,
  `page/app/i18n.js`, `page/app/net.js`, `page/app/menu.js`,
  `page/app/style.css`, `page/app/icon.svg`, `page/seed.html` and
  `assets/icon0.*` are authored by thelogicalgate (TLG) and are released under
  GPL-3.0 (see root `LICENSE`); this is compatible with the GPL-3.0 startup
  code linked into the combined ELF.
- `third_party/sdk-crt/`: startup code from
  [ps5-payload-sdk](https://github.com/ps5-payload-dev/sdk) v0.43/v0.44 with
  v0.45 kernel offsets, GPL-3.0; retain `third_party/sdk-crt/LICENSE` and
  `third_party/sdk-crt/README.md` (including `ps5upload.patch`).
- `page/app/1.1.0/m14/`: the frozen TLG/galberik-userland offline exploit
  bundle and probe757/AniketosHEN assets are MIT-licensed; see
  `LICENSES/tlg-offline-MIT.txt`, `page/app/1.1.0/m14/LICENSE` and
  `page/app/1.1.0/m14/src/poc/probe757_payload.LICENSE`.
- `page/app/inkjet/` and `page/app/inkjet/icon.png` implement the offline
  Kraken Auto Loader / Inkjet post-jailbreak workflow credited to MotoSquid's
  [PS5-Kraken-Jailbreak](https://github.com/MotoSquid/PS5-Kraken-Jailbreak)
  (MIT; `LICENSES/kraken-MIT.txt`), with the 14.10 kstuff merge work credited
  to mja00's `kstuff-ng` no-TF branch and the AniketosHEN contributors.
- Combined ELF distribution: the built `tlg-tile-installer.elf` links GPL-3.0
  `sdk-crt` and embeds the MIT-licensed exploit page and offline deck assets;
  the combined binary is distributed under GPL-3.0, with the MIT notices and
  license texts retained. The corresponding source for the ELF is this
  directory (`src/`, `tools/`, `page/`, `assets/`, `Makefile`, `VERSION`,
  `LICENSES/` and `third_party/sdk-crt/`).
