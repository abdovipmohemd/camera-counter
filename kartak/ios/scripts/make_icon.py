#!/usr/bin/env python3
"""Loly Card icon: white geometric L + cherry stamp dot on dark tile. Stdlib only."""
import os, struct, zlib

SIZE = 1024
DARK = (25, 20, 16)
CREAM = (255, 253, 248)
CHERRY = (217, 43, 63)
AMBER = (233, 161, 59)

def pixels():
    px = bytearray(SIZE * SIZE * 3)
    for i in range(SIZE * SIZE):
        px[i*3:i*3+3] = bytes(DARK)
    def setp(x, y, c):
        if 0 <= x < SIZE and 0 <= y < SIZE:
            i = (y * SIZE + x) * 3
            px[i:i+3] = bytes(c)
    def thick_line(x0, y0, x1, y1, w, c):
        steps = max(abs(x1-x0), abs(y1-y0), 1)
        r = w // 2
        for s in range(steps + 1):
            x = int(x0 + (x1-x0) * s / steps); y = int(y0 + (y1-y0) * s / steps)
            for dy in range(-r, r):
                for dx in range(-r, r):
                    if dx*dx + dy*dy <= r*r:
                        setp(x+dx, y+dy, c)
    def disc(cx, cy, r, c):
        for dy in range(-r, r):
            for dx in range(-r, r):
                if dx*dx + dy*dy <= r*r:
                    setp(cx+dx, cy+dy, c)
    # Geometric L (matches site logoMark proportions)
    thick_line(384, 256, 384, 704, 128, CREAM)
    thick_line(384, 704, 736, 704, 128, CREAM)
    # Cherry stamp dot with cream star centre
    disc(720, 288, 128, CHERRY)
    disc(720, 288, 44, CREAM)
    disc(720, 288, 20, AMBER)
    return px

def write_png(path, px):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = bytearray(); stride = SIZE * 3
    for y in range(SIZE):
        raw.append(0); raw.extend(px[y*stride:(y+1)*stride])
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(bytes(raw), 6))
           + chunk(b"IEND", b""))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(png)

if __name__ == "__main__":
    out = os.path.normpath(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "..",
        "LolyCard", "Assets.xcassets", "AppIcon.appiconset", "AppIcon.png"))
    write_png(out, pixels())
    print("icon generated:", out)
