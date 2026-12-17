#!/usr/bin/env python3
"""Generate the Gardy Man app icon with the Python standard library only.

No Pillow: the macOS GitHub runner's python3 is externally managed
(PEP 668), so `pip install Pillow` fails and killed the first build.
This writes a valid 1024x1024 RGB PNG directly (zlib + struct).
"""
import os
import struct
import zlib

SIZE = 1024
BG = (11, 13, 16)
GOLD = (201, 162, 88)


def make_pixels():
    px = bytearray(bytes(BG) * SIZE * SIZE)

    def set_px(x, y, color=GOLD):
        if 0 <= x < SIZE and 0 <= y < SIZE:
            i = (y * SIZE + x) * 3
            px[i:i + 3] = bytes(color)

    def hline(x0, x1, y, width):
        for yy in range(y - width // 2, y + width // 2):
            for xx in range(x0, x1):
                set_px(xx, yy)

    def rounded_rect_outline(x, y, w, h, radius, width):
        # Distance-to-rounded-rect border test per pixel in the bbox.
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                # Clamp to inner rect to get distance to the rounded edge.
                cx = min(max(xx, x + radius), x + w - radius)
                cy = min(max(yy, y + radius), y + h - radius)
                dist = ((xx - cx) ** 2 + (yy - cy) ** 2) ** 0.5
                inside = x <= xx < x + w and y <= yy < y + h
                # Border band: near the rounded-rect perimeter.
                edge = min(xx - x, x + w - 1 - xx, yy - y, y + h - 1 - yy)
                corner = (xx < x + radius or xx >= x + w - radius) and \
                         (yy < y + radius or yy >= y + h - radius)
                if inside and ((corner and abs(dist - radius) < width / 2) or
                               (not corner and edge < width)):
                    set_px(xx, yy)

    for shelf_y in (520, 880):
        hline(90, 934, shelf_y, 34)
    bottles = [(170, 210, 300), (390, 150, 360), (610, 230, 280), (810, 170, 340),
               (250, 610, 260), (500, 570, 300), (740, 630, 240)]
    for x, y, h in bottles:
        rounded_rect_outline(x, y, 110, h, 26, 30)
    return px


def write_png(path, pixels):
    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw = bytearray()
    stride = SIZE * 3
    for y in range(SIZE):
        raw.append(0)  # filter: none
        raw.extend(pixels[y * stride:(y + 1) * stride])
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(bytes(raw), 6))
           + chunk(b"IEND", b""))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..",
                       "GardyMan", "Assets.xcassets",
                       "AppIcon.appiconset", "AppIcon.png")
    out = os.path.normpath(out)
    write_png(out, make_pixels())
    print("icon generated:", out)


if __name__ == "__main__":
    main()
