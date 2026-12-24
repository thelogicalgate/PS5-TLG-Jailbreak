#ifndef TLG_H
#define TLG_H

#define TLG_TITLE_ID "TLGJ14101"
#define TLG_TITLE_NAME "TLG's Jailbreak"
#define TLG_PORT 18194
#define TLG_DATA_DIR "/data/TLG-Tile"
#define TLG_LOG_PATH TLG_DATA_DIR "/tile.log"
#define TLG_READY_PATH TLG_DATA_DIR "/ready"
#define TLG_BOOTSTRAPPER_PATH "/data/homebrew/TLG-Tile/bootstrapper.elf"
#define TLG_HOMEBREW_DIR "/data/homebrew/TLG-Tile"
#define TLG_READY_OK_PATH TLG_HOMEBREW_DIR "/ready-ok"
#define TLG_READY_ERROR_PATH TLG_HOMEBREW_DIR "/ready-error"
#define TLG_DEEPLINK "http://127.0.0.1:18194/app/index.html"
#define KRKN_TITLE_ID "KRKN00001"
#define KRKN_TITLE_NAME "Kraken Auto Loader"
#define KRKN_DEEPLINK "http://127.0.0.1:18194/app/inkjet/index.html"

#ifndef TLG_VERSION
#define TLG_VERSION "1.0.2"
#endif

#endif
