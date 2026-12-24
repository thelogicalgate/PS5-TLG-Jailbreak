/* Small companion installer for the KRKN00001 Kraken Auto Loader tile.
 * Used by the offline deck's Install / Manage with Kraken action so the
 * launcher does not need to load the 6 MB tile installer via TCP 9021.
 */
#include "log.h"
#include "tile.h"
#include "tlg.h"
#include "util.h"

#include <signal.h>
#include <stdio.h>
#include <sys/syscall.h>
#include <unistd.h>

int main(void)
{
    signal(SIGPIPE, SIG_IGN);
    syscall(SYS_thr_set_name, -1, "kraken-tile.elf");
    if (tlg_make_dirs(TLG_DATA_DIR, 0755) != 0)
        return 1;
    tlg_log_init();
    tlg_log_write("kraken-tile: starting KRKN00001 install/update");
    if (tlg_make_dirs(TLG_HOMEBREW_DIR, 0755) != 0)
        return 1;
    if (kraken_write_files() != 0) {
        tlg_log_write("kraken-tile: write failed");
        return 1;
    }
    int rc = kraken_register();
    if (rc != 0) {
        tlg_log_write("kraken-tile: register failed 0x%08x", (unsigned)rc);
        return 1;
    }
    tlg_log_write("kraken-tile: Kraken Auto Loader ready");
    tile_notify("Kraken Auto Loader ready");
    return 0;
}
