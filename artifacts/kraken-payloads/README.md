# Bundled Kraken payloads (offline deck)

Payloads in this directory are bundled from MotoSquid's PS5-Kraken-Jailbreak so the offline Inkjet Payload Deck can run them without a PC host. Each file keeps its original license/source; see the catalog metadata in `work/TLG-Tile/page/app/inkjet/offline-data.js` and the Kraken repository.

`orbit-store.elf` and `recompstore-installer.elf` are large release assets fetched on demand by `run_1410_hen.py` with pinned size + SHA-256 and are gitignored; the others are committed in this directory.

| File | Bytes | SHA-256 | Source |
|---|---:|---|---|
| `pldmgr_v0.6.6.elf` | 2845144 | `43817f3d8bc7ab7fde0d38b042b16bd5593999ffca00cbcceef0d9efde087e43` | Kraken repo artifacts |
| `ftpsrv.elf` | 192728 | `93a20d6279e41af4a3d7c5d19edfa7954711a30e6dee921f7a33f3e447ef2ab9` | Kraken repo artifacts |
| `shsrv.elf` | 986184 | `fa4ccb2587bb61be317df0d001f668b17ebf9b4aafad87acf691b1fb8da0bd2d` | Kraken repo artifacts |
| `garlic-savemgr.elf` | 1885080 | `136da378b5660e8c5a5a6702e45234adb386a88827a6911c43d77bdc5e981ded` | Kraken repo artifacts |
| `web-file-manager.elf` | 1084968 | `256cea35bffa7e3135561af3dab61e6aa258e91ecd6b6b41348e9a5f382cd9f8` | Kraken repo artifacts |
| `shadowmountplus.elf` | 3610368 | `c86272e42c3a8f1e4f2017bd17fea3b6dc7c446e856afb3a4e4a76d31924f9cd` | Kraken repo artifacts |
| `mount-retro.elf` | 111112 | `b0b923e37ab124f8a5cbb9f6c4bf3136cb957cf929eb35b257bbbd969c2cc37c` | Kraken repo artifacts |
| `orbit-store.elf` (source) | 60174944 | `912faac0dbefb7276798bcb19cf76156cf669e6cb113e4b49d3c32d977d96580` | https://github.com/MotoSquid/PS5-Kraken-Jailbreak/releases/download/v2.0.0/orbit-store.elf (runner patches to 14.10 build `d3daaf115eab7e4a773bed7a79fca45d5a155e9f01d2cb80dc9e8936cb2e6554`; see `artifacts/orbit-store/`) |
| `recompstore-installer.elf` | 26796232 | `f02bd11fe1df7ce0954c082bc4657167369c2500f044d172d268081c109759d6` | https://github.com/MotoSquid/PS5-Kraken-Jailbreak/releases/download/v2.0.0/RecompStore-Installer-14.00.elf |

Credit: MotoSquid / PS5-Kraken-Jailbreak and the original payload authors listed in each catalog entry.
