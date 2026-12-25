# Global ShadowMountPlus fakelib for Orbit Store

These are the shared emulator/dependency libraries paired with Orbit Store on
PS5 14.00/14.10. They are copied from MotoSquid's PS5-Kraken-Jailbreak
`artifacts/orbit-store/global-fakelib/` (credit: drakmor's `ampr_emu`,
`pgo_stub`, and `dlc_emu`; see Kraken's README for upstream details).

On the console (all files/directories `0777`):

- `/data/shadowmount/fakelib/`
  - `libSceAmpr.sprx` (423,350 B, SHA-256 `69e6c4d5e4f5fb83c9e01815db5861c4c75734acbf4595cafa50d4c218116d1a`)
  - `libScePlayGo.sprx` (18,150 B, SHA-256 `f5fdb0ed6cc7413e6dcac79a62e0efd8cfbae04cca0bf932e7a741aed850d213`)
  - `libSceAppContent.sprx` (32,982 B, SHA-256 `53e485e22970c693ab70c05bd78b8f627442ed41ca9a49692b38615046494a6b`)
  - `libSceGameUpdate.sprx` (9,126 B, SHA-256 `1e31ddbe4809b7c5ec117e9b7e1227befe757c31d1f5f73e6c7d5a3d2d238973`)
  - `libSceNpEntitlementAccess.sprx` (43,286 B, SHA-256 `3f1826f20e174ff0f7aaa8d7f3f7e386dfcca1136c9e4c0e72a49e041c0b1488`)
- `/data/shadowmount/emus/`
  - `libSceAmpr.sprx` and `libScePlayGo.sprx` (same hashes)

Keep `/data/shadowmount/config.ini` with `install_all = on` (v2 config) so
ShadowMountPlus registers `PPSA99177.ffpkg` and applies the global fakelib.
