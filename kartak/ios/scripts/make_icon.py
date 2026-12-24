#!/usr/bin/env python3
"""Loly Card app icon (approved logo): cream L, cherry stamp star, amber line
on warm dark tile. Stdlib only so CI can generate it (repo stays text-only)."""
import math, os, struct, zlib

SIZE = 1024
CREAM = (255, 248, 235)
CHERRY = (217, 43, 63)
AMBER = (233, 161, 59)

def pixels():
    px = bytearray(SIZE * SIZE * 3)
    # Warm dark diagonal gradient with a soft cherry glow bottom-left
    for y in range(SIZE):
        for x in range(SIZE):
            t = (x + y) / (2 * SIZE)
            r = int(38 - 14 * t); g = int(26 - 10 * t); b = int(18 - 6 * t)
            d = math.hypot(x - 80, y - 960) / 700
            if d < 1:
                glow = (1 - d) ** 2 * 0.35
                r = int(r + (150 - r) * glow); g = int(g + (20 - g) * glow); b = int(b + (40 - b) * glow)
            i = (y * SIZE + x) * 3
            px[i], px[i+1], px[i+2] = r, g, b
    def setp(x, y, c):
        if 0 <= x < SIZE and 0 <= y < SIZE:
            i = (y * SIZE + x) * 3
            px[i:i+3] = bytes(c)
    def thick_line(x0, y0, x1, y1, w, c):
        steps = max(abs(x1-x0), abs(y1-y0), 1); r = w // 2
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
    def ring(cx, cy, r, w, c):
        for dy in range(-r-w, r+w):
            for dx in range(-r-w, r+w):
                if r*r <= dx*dx + dy*dy <= (r+w)*(r+w):
                    setp(cx+dx, cy+dy, c)
    def star(cx, cy, r_out, r_in, c):
        pts = []
        for k in range(10):
            ang = -math.pi/2 + k * math.pi/5
            r = r_out if k % 2 == 0 else r_in
            pts.append((cx + r*math.cos(ang), cy + r*math.sin(ang)))
        miny = int(min(p[1] for p in pts)); maxy = int(max(p[1] for p in pts))
        for y in range(miny, maxy+1):
            nodes = []
            for k in range(10):
                x1, y1 = pts[k]; x2, y2 = pts[(k+1) % 10]
                if (y1 <= y < y2) or (y2 <= y < y1):
                    nodes.append(x1 + (y-y1) * (x2-x1) / (y2-y1))
            nodes.sort()
            for k in range(0, len(nodes)-1, 2):
                for x in range(int(nodes[k]), int(nodes[k+1])+1):
                    setp(x, y, c)
    def sparkle(cx, cy, r, c):
        for dy in range(-r, r+1):
            w = int(r * (1 - abs(dy)/r) ** 2)
            for dx in range(-w, w+1):
                setp(cx+dx, cy+dy, c)
        for dx in range(-r, r+1):
            h = int(r * (1 - abs(dx)/r) ** 2)
            for dy in range(-h, h+1):
                setp(cx+dx, cy+dy, c)
    # Cream geometric L
    thick_line(360, 280, 360, 690, 140, CREAM)
    thick_line(360, 690, 660, 690, 140, CREAM)
    # Amber underline
    thick_line(320, 810, 700, 810, 34, AMBER)
    # Cherry stamp circle with cream ring + star
    disc(715, 300, 168, CHERRY)
    ring(715, 300, 168, 14, CREAM)
    star(715, 300, 105, 44, CREAM)
    # Sparkles
    sparkle(205, 215, 34, AMBER)
    sparkle(845, 560, 26, CREAM)
    sparkle(255, 815, 24, CHERRY)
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
