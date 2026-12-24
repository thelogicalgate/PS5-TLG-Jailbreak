# kstuff (14.10 no-TF experimental build)

`kstuff-ng-14.10-notf-fpkgp2.elf` is a prebuilt experimental kstuff-ng payload
for PS5 14.10, built from the `mja00/kstuff-ng` branch `feat/14.00-no-tf`
(commit `8823d23`) with:

```sh
make -j"$(nproc)" \
  KSTUFF_KELF_NO_TF=1 \
  FPKG_FW_14_PLUS=1 \
  KSTUFF_FPKG_P2=1 \
  KSTUFF_FSELF_P3=1
```

It is loaded by the standalone TLG-Tile offline page after AniketosHEN starts.
It implements the no-TF 14.xx startup path (avoiding ring-0 single-step/debug
registers), the P2 FPKG `verifyImage`/`verifySuperBlock` hooks, P3 FSELF
hooks, and the no-TF crypt singleton hook used for fake-key FPKG crypto.

This payload keeps the 16 KiB shared-area layout required by the P2/P3 hooks
(`KSTUFF_FPKG_P2` / `KSTUFF_FSELF_P3`); an 8 KiB shared-area build is not
compatible with those hooks.

On a retail PS5 running 14.10, this build boots, applies the ShellCore and
FPKG patches, launched an installed FPKGi fake package (`PKGI13337`) with the
fake-key PFS crypto path emulated, and exited/unmounted it cleanly. It remains
experimental: full upstream kstuff feature parity and compatibility with every
title are not claimed.

Local changes on top of upstream `8823d23` (included as
`kstuff-14.10-no-tf-local-fixes.patch` in this directory):

- port the GAME_MOUNT `verifySuperBlock` P2 lock-return hook so fake-package
  game mounts can derive and register fake keys;
- re-enable the crypt singleton `#GP` poison under no-TF mode now that the
  ret-terminated CR0/FPU chain is available;
- retry the ShellCore wrapper `mmap` when the first remote syscall fails;
- intercept `GAME_UNMOUNT` ClearKey for the legacy fake-key pair and release
  those keys, so fake-package exits unmount cleanly;
- include Kraken's no-TF `handle_syscall_fix`/`mprotect` max-protection fix
  (`kstuff-ng-p3-local-changes-8823-mprotect.patch` from
  [MotoSquid/PS5-Kraken-Jailbreak](https://github.com/MotoSquid/PS5-Kraken-Jailbreak),
  credited there to Kraken / mja00).

SHA-256: `fac21d48d553047a92893e5330098586bd39dd386cbc939b7f54285f785023f6`
(also recorded in `kstuff-ng-14.10-notf-fpkgp2.elf.sha256`).

Upstream project: <https://github.com/EchoStretch/kstuff-ng>  
Experiment branch: <https://github.com/mja00/kstuff-ng/tree/feat/14.00-no-tf>

License: GPL-3.0 (see `LICENSE` in this directory). The corresponding source
is the upstream branch at the commit above plus the included local-fixes patch;
build with the flags shown above.
