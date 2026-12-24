#!/usr/bin/env python3
"""Embed the tile icon PNG as a C byte array."""
import os
import sys


def format_blob(name, payload):
    lines = ["const unsigned char %s[] = {" % name]
    for offset in range(0, len(payload), 24):
        lines.append("    " + ",".join(str(byte) for byte in payload[offset:offset + 24]) + ",")
    lines.append("    0};")
    return lines


def main():
    if len(sys.argv) not in (3, 4):
        sys.stderr.write("usage: gen_icon.py <tlg-png> [kraken-png] <out.c>\n")
        return 2
    if len(sys.argv) == 3:
        sources = [("tlg_icon0_png", sys.argv[1])]
        output_path = sys.argv[2]
    else:
        sources = [("tlg_icon0_png", sys.argv[1]), ("kraken_icon0_png", sys.argv[2])]
        output_path = sys.argv[3]

    parent = os.path.dirname(output_path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    lines = []
    total = 0
    for symbol, source in sources:
        with open(source, "rb") as fh:
            payload = fh.read()
        total += len(payload)
        lines.extend(format_blob(symbol, payload))
        lines.append("const unsigned int %s_len = %du;" % (symbol, len(payload)))

    tmp = output_path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    os.replace(tmp, output_path)
    print("gen_icon: %d bytes -> %s" % (total, os.path.relpath(output_path)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
