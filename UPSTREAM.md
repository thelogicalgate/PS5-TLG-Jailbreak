# Upstream and vendored runtime

This repository is the public distribution of **TLG's Jailbreak** for PS5
14.10. It contains the runtime pieces needed by the Mac-side runner; the full
private research logs and console dumps are intentionally not included.

## Main upstream pieces

- `document/en/ps5/src/**` and `host.py`: based on
  [Andrew-dll/galberik-userland](https://github.com/Andrew-dll/galberik-userland)
  (MIT), with 14.10 calibration/runtime changes, the parked-thread command
  console, dynamic host-IP injection, and host path restrictions from this
  project's research fork.
- `document/en/ps5/src/poc/probe757_payload.elf`: stock `elfldr-v0.28` from
  [ps5-payload-dev/elfldr](https://github.com/ps5-payload-dev/elfldr), as
  distributed in [MotoSquid/PS5-14.00-Debug-Menu](https://github.com/MotoSquid/PS5-14.00-Debug-Menu).
  License notice: `document/en/ps5/src/poc/probe757_payload.LICENSE`.
- `artifacts/aniketoshen-1400/bootstrapper.elf.lzma`: LZMA-compressed
  AniketosHEN 2.1 14.00 port bootstrapper from
  [MotoSquid/PS5-Kraken-Jailbreak](https://github.com/MotoSquid/PS5-Kraken-Jailbreak)
  (`artifacts/aniketoshen-1400/`, MIT; local port diff included as
  `aniketoshen-2.1-1400-port.patch`). It is unpacked automatically to
  `bootstrapper.elf` on first use. SHA-1 is recorded in
  `artifacts/aniketoshen-1400/bootstrapper.elf.sha1`.
- `scripts/fakedns.py`: FakeDNS by Crypt0s (with the project's local patches).
- `working-set/v19/**`: the parked-thread/stale-page kernel-call drivers and
  `kprep757`/`fulljit`/`elfldr` loader chain used for PS5 14.10.
- `work/TLG-Tile/**`: clean-room standalone offline Home tile installer and
  cached exploit page (`TLGJ14101`). TLG-authored source and build files are
  provided under GPL-3.0 (`work/TLG-Tile/LICENSE`); `third_party/sdk-crt/` is
  from the PS5 Payload SDK (GPL-3.0). `page/app/1.1.0/m14/` reuses this
  project's MIT-licensed exploit chain (`LICENSES/tlg-offline-MIT.txt`).
- `artifacts/kstuff/kstuff-ng-14.10-notf-fpkgp2.elf`: experimental no-TF
  kstuff-ng payload built from `mja00/kstuff-ng` branch `feat/14.00-no-tf`
  (commit `8823d23`) plus TLG's 14.10 fixes and Kraken's syscall-path
  `mprotect` fix in `artifacts/kstuff/kstuff-14.10-no-tf-local-fixes.patch`
  (GPL-3.0; see `artifacts/kstuff/LICENSE` and `artifacts/kstuff/README.md`).
- `artifacts/kraken-inkjet-files/` and `artifacts/shellui-reset/`: MIT-licensed
  console helpers copied from MotoSquid's PS5-Kraken-Jailbreak for offline file
  deployment and ShellUI reset.
- `artifacts/orbit-store/`: TLG's PS5 14.10 firmware-acceptance patch script
  and notes for Orbit Store 1.9.7 by `saawant12/orbit-store-ps5`
  (GPL-3.0-or-later), built on MotoSquid's Kraken 14.00 service patch (same
  GPL license; see `artifacts/orbit-store/LICENSE`). The other Orbit Store
  changes (14.00 runtime stub, `0777` extraction/copy modes, Kraken
  announcement feed, update lock and app image `PPSA99177.ffpkg`) are
  Kraken/MotoSquid's. The bundled `global-fakelib/` libraries are drakmor's
  `ampr_emu`, `pgo_stub` and `dlc_emu`, copied from the Kraken repo.
- `work/TLG-Tile/page/app/inkjet/`: TLG's offline packaging of the Kraken /
  Inkjet post-jailbreak workflow; Inkjet and Kraken Auto Loader work is
  credited to MotoSquid's PS5-Kraken-Jailbreak (MIT).
- `scripts/fakedns.py`: FakeDNS by Crypt0s (with the project's local patches).
- `working-set/v19/**`: the parked-thread/stale-page kernel-call drivers and
  `kprep757`/`fulljit`/`elfldr` loader chain used for PS5 14.10.

## Not included

Private research notes (`STATE.md`, `SESSION_HANDOFF.md`), console dumps,
host logs, personal LAN/console identifiers, and local certificate private keys
are not part of this repository.
