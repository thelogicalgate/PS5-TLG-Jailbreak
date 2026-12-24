# Kraken ShellUI reset helper

`shellui-toolbox.elf` (source `shellui-toolbox.c`, MIT) is bundled from
[MotoSquid/PS5-Kraken-Jailbreak](https://github.com/MotoSquid/PS5-Kraken-Jailbreak)
(`artifacts/shellui-reset/`). It restarts `SceShellUI` and asks the
AniketosHEN daemon to re-inject the Toolbox. The offline Kraken / Inkjet deck
runs it from `/data/homebrew/TLG-Tile/shellui-toolbox.elf` through TCP 9021.

License: MIT (see `LICENSE` in this directory).
