"""Tiny subset of PIL.Image: new() + save() as PNG, stdlib only."""
import os
import struct
import zlib


class _Image:
    def __init__(self, mode, size, color):
        self.mode = mode
        self.width, self.height = size
        if isinstance(color, int):
            color = (color, color, color)
        self.pixels = bytearray(bytes(color[:3]) * self.width * self.height)

    def set_px(self, x, y, color):
        if 0 <= x < self.width and 0 <= y < self.height:
            i = (y * self.width + x) * 3
            self.pixels[i:i + 3] = bytes(color[:3])

    def save(self, path):
        def chunk(tag, data):
            c = struct.pack(">I", len(data)) + tag + data
            return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

        raw = bytearray()
        stride = self.width * 3
        for y in range(self.height):
            raw.append(0)
            raw.extend(self.pixels[y * stride:(y + 1) * stride])
        png = (b"\x89PNG\r\n\x1a\n"
               + chunk(b"IHDR", struct.pack(">IIBBBBB", self.width,
                                            self.height, 8, 2, 0, 0, 0))
               + chunk(b"IDAT", zlib.compress(bytes(raw), 6))
               + chunk(b"IEND", b""))
        directory = os.path.dirname(path)
        if directory:
            os.makedirs(directory, exist_ok=True)
        with open(path, "wb") as f:
            f.write(png)


def new(mode, size, color=0):
    return _Image(mode, size, color)
