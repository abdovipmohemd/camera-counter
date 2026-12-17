"""Tiny subset of PIL.ImageDraw: line() + rounded_rectangle() outlines."""


class _Draw:
    def __init__(self, image):
        self.image = image

    def line(self, xy, fill=None, width=1):
        (x0, y0), (x1, y1) = xy[0], xy[1]
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for s in range(steps + 1):
            x = int(x0 + (x1 - x0) * s / steps)
            y = int(y0 + (y1 - y0) * s / steps)
            for dy in range(-width // 2, width // 2 + 1):
                for dx in range(-width // 2, width // 2 + 1):
                    self.image.set_px(x + dx, y + dy, fill)

    def rounded_rectangle(self, xy, radius=0, outline=None, width=1, fill=None):
        x0, y0, x1, y1 = [int(v) for v in xy]
        w, h = x1 - x0, y1 - y0
        for yy in range(y0, y1):
            for xx in range(x0, x1):
                cx = min(max(xx, x0 + radius), x1 - radius)
                cy = min(max(yy, y0 + radius), y1 - radius)
                dist = ((xx - cx) ** 2 + (yy - cy) ** 2) ** 0.5
                edge = min(xx - x0, x1 - 1 - xx, yy - y0, y1 - 1 - yy)
                corner = (xx < x0 + radius or xx >= x1 - radius) and \
                         (yy < y0 + radius or yy >= y1 - radius)
                on_border = (corner and abs(dist - radius) < width / 2) or \
                            (not corner and edge < width)
                if on_border and outline is not None:
                    self.image.set_px(xx, yy, outline)
                elif fill is not None and dist <= radius:
                    self.image.set_px(xx, yy, fill)


def Draw(image):
    return _Draw(image)
