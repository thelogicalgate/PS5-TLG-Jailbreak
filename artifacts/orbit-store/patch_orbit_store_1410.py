#!/usr/bin/env python3
"""Extend Kraken's 14.00 Orbit Store service patch to accept PS5 14.10.

MotoSquid's Kraken Orbit Store 1.9.7 build patches the embedded payload SDK
runtime so `__kernel_init` accepts PS5 14.00 (`0x14000000`).  The patch stub at
VA `0x6F2A00` (file offset `0x6F6A00`) compares the firmware value exactly:

    41 81 fe 00 00 00 14    cmp $0x14000000, %r14d
    75 59                   jne err

On PS5 14.10 the runtime reports firmware `0x14100000`, so the original stub
takes the error path and the service dies before `main()`.  PS5 14.10 shares
the same kernel offsets as 14.00 in ps5-payload-sdk v0.45 / TLG's vendored
sdk-crt, so accepting `0x14100000` and running the same stub body is enough.

The appended check lives in the existing zero-filled gap after the 0x67-byte
14.00 stub; the first PT_LOAD already extends to `0x6F2A80` in Kraken's build.

Input SHA-256  (Kraken 14.00 patched build):
  912faac0dbefb7276798bcb19cf76156cf669e6cb113e4b49d3c32d977d96580
Output SHA-256 (TLG 14.00/14.10 build):
  d3daaf115eab7e4a773bed7a79fca45d5a155e9f01d2cb80dc9e8936cb2e6554

Usage: patch_orbit_store_1410.py INPUT_ELF OUTPUT_ELF
"""
from __future__ import annotations

import hashlib
import sys
from pathlib import Path

STUB_FILE_OFF = 0x6F6A00
UPSTREAM_SHA256 = "912faac0dbefb7276798bcb19cf76156cf669e6cb113e4b49d3c32d977d96580"
PATCHED_SHA256 = "d3daaf115eab7e4a773bed7a79fca45d5a155e9f01d2cb80dc9e8936cb2e6554"

# Original 14.00 stub bytes at 0x6F6A00 (first 9 bytes checked).
STUB_HEAD = bytes.fromhex("4181fe000000147559")
# Redirect jne err (75 59) to the 14.10 check appended at +0x67 (75 5e).
JNE_1410_BYTES = bytes.fromhex("755e")
# At +0x67:
#   41 81 fe 00 00 10 14   cmp $0x14100000, %r14d
#   74 99                  je  0x6F2A09 (common body)
#   e9 ed ff ff ff         jmp 0x6F2A62 (error path)
CHECK_1410 = bytes.fromhex("4181fe000010147499e9edffffff")
STUB_END_OFF = STUB_FILE_OFF + 0x67


def patch_bytes(data: bytes) -> bytes:
    digest = hashlib.sha256(data).hexdigest()
    if digest == PATCHED_SHA256:
        return data
    if digest != UPSTREAM_SHA256:
        raise ValueError(
            "unexpected Orbit Store service SHA-256 %s; expected Kraken 14.00 "
            "build %s" % (digest, UPSTREAM_SHA256)
        )
    buf = bytearray(data)
    if bytes(buf[STUB_FILE_OFF:STUB_FILE_OFF + 9]) != STUB_HEAD:
        raise ValueError("unexpected 14.00 stub bytes at file offset 0x%X" % STUB_FILE_OFF)
    if any(buf[STUB_END_OFF:STUB_END_OFF + len(CHECK_1410)]):
        raise ValueError("stub gap after 0x%X is not empty" % STUB_END_OFF)
    buf[STUB_FILE_OFF + 7:STUB_FILE_OFF + 9] = JNE_1410_BYTES
    buf[STUB_END_OFF:STUB_END_OFF + len(CHECK_1410)] = CHECK_1410
    out = bytes(buf)
    if hashlib.sha256(out).hexdigest() != PATCHED_SHA256:
        raise ValueError("patched output SHA-256 mismatch")
    return out


def patch_file(src: Path, dst: Path) -> None:
    out = patch_bytes(src.read_bytes())
    if src.resolve() == dst.resolve():
        tmp = Path(str(dst) + ".tmp")
        tmp.write_bytes(out)
        tmp.replace(dst)
    else:
        dst.write_bytes(out)
    print("wrote %s (%d bytes)" % (dst, len(out)))


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    patch_file(Path(sys.argv[1]), Path(sys.argv[2]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
