# Orbit Store 1.9.7 — PS5 14.10 service patch + app image

**Source / credit:** Orbit Store 1.9.7 by
[`saawant12/orbit-store-ps5`](https://github.com/saawant12/orbit-store-ps5)
(GPL-3.0-or-later), packaged for Kraken by
[`MotoSquid/PS5-Kraken-Jailbreak`](https://github.com/MotoSquid/PS5-Kraken-Jailbreak)
with its 14.00 service runtime patch, `0777` extraction/copy permissions,
Kraken announcement feed and update lock. TLG adds only the 14.10
firmware-acceptance patch below and bundles the matching global fakelib and
app-image metadata.

| File | Bytes | SHA-256 |
|---|---:|---|
| Kraken `orbit-store.elf` (14.00 build, release asset) | 60,174,944 | `912faac0dbefb7276798bcb19cf76156cf669e6cb113e4b49d3c32d977d96580` |
| TLG `orbit-store.elf` (14.00/14.10 build) | 60,174,944 | `d3daaf115eab7e4a773bed7a79fca45d5a155e9f01d2cb80dc9e8936cb2e6554` |
| Kraken `PPSA99177.ffpkg` (native TV app image, app 1.13.7) | 218,824,704 | `9fdc9a02d4ff038a8ac3256fc9af696963c4260d274bd2960971a0852fc195f7` |

Release assets (Kraken v2.0.0):
`https://github.com/MotoSquid/PS5-Kraken-Jailbreak/releases/download/v2.0.0/orbit-store.elf`
and
`https://github.com/MotoSquid/PS5-Kraken-Jailbreak/releases/download/v2.0.0/PPSA99177.ffpkg`.

## TLG 14.10 patch

Kraken's 14.00 patch appends a stub at VA `0x6F2A00` that replaces the older
payload-SDK firmware check and installs the 14.00 kernel offsets. The stub
accepts exactly `0x14000000`; on PS5 14.10 the runtime reports `0x14100000`,
so the service took the original error path and died before `main()`.

[`patch_orbit_store_1410.py`](patch_orbit_store_1410.py) extends that stub to
accept `0x14100000` as well. No offset changes are needed: ps5-payload-sdk
v0.45 (vendored in `work/TLG-Tile/third_party/sdk-crt/`) uses the same kernel
offsets for 14.00 and 14.10 (`TEXT_BASE = DATA_BASE - 0xce0000`,
`ALLPROC = +0x28d9ea0`, `SECURITY_FLAGS = +0xda4064`,
`ROOTVNODE = +0x315b510`, `BUS_DATA_DEVICES = +0x20a8878`).

```sh
python3 artifacts/orbit-store/patch_orbit_store_1410.py \
  orbit-store-1400.elf orbit-store-1410.elf
```

`run_1410_hen.py` applies this patch automatically after fetching the Kraken
release asset, and also accepts an already-patched file on later runs. The
bundled app image was not rebuilt; it still carries Kraken's 14.00 embedded
service copy, while the separately loaded `orbit-store.elf` service is the
TLG-patched one.

## Install on PS5 14.10

1. Load the patched `orbit-store.elf` as a HEN payload and enable **Autostart**
   (delay `0`, priority `989`), and keep AniketosHEN's master **Enable payload
   autostart** switch on (`payload_center.autostart_enabled=true`).
2. Copy `PPSA99177.ffpkg` to `/data/homebrew/PPSA99177.ffpkg`.
3. Copy `global-fakelib/*.sprx` to `/data/shadowmount/fakelib/` and
   `global-fakelib/emus/*.sprx` to `/data/shadowmount/emus/` (`0777`).
   Keep `/data/shadowmount/config.ini` with `install_all = on` and
   ShadowMountPlus autostarted (delay `3`, priority `999`).
4. Reboot, load HEN from the offline deck, and launch **Orbit Store** from Home
   (or let ShadowMountPlus register `PPSA99177` and launch it).

## Verified layout on retail PS5 14.10 (2026-12-24)

- Patched service launched raw over TCP 9021; it printed
  `Orbit Store 1.9.7 | PS5 | port 34177`, `Firmware raw: 0x14100003`, and
  served `GET /api/v1/system` with `version: 1.9.7`, `firmware: 14.10`,
  `stateHealthy: true`.
- ShadowMountPlus 1.7beta13 (14.10 hooks) attached `PPSA99177.ffpkg` via LVD
  and registered **Orbit Store** (`PPSA99177`, version `01.013.007`); launching
  it mounted `/system_ex/app/PPSA99177`, applied the global fakelib, and the
  app rendered at ~119 fps with the service live.
- Update lives in `run_1410_hen.py`; the app image and global fakelib remain
  Kraken/drakmor assets with their licenses/credits.

## Global fakelib

See [`global-fakelib/README.md`](global-fakelib/README.md) (ampr_emu 0.4.2.1,
pgo_stub 0.6, dlc_emu 0.3 nolog by drakmor).
