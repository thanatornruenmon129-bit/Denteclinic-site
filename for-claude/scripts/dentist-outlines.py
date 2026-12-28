"""Dentists page (Phase 2, P2-A2): the small portrait and the cut-paper outlines, from the cut-out's own transparency.

Reads  content-private/dentists/<photo>-cutout.webp   (720 x 960, transparent around the person)
Writes content-private/dentists/<photo>-face.webp     (160 x 160, for the row of small portraits)
       content-private/dentists/<photo>-outline.json  ({"white": [3 paths], "orange": [3 paths]}: the same edge cut three
                                                       times by hand, so the page can let it tremble)
All of it is private (gitignored, guarded by check-private.mjs); the build copies it into the page.

Usage (from the project root):  python for-claude/scripts/dentist-outlines.py [photo ...]     Needs Pillow with WebP.
"""
from __future__ import annotations

import json
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

FOLDER = Path(__file__).resolve().parents[2] / "content-private" / "dentists"
PAD = 120                         # room around the picture for the edges
SCALE = 2                         # the outline is traced at half size
# name: (how far outside the person, corner tolerance = how coarse the scissors are, tremble), in pixels of the picture
EDGES = {"white": (15, 3.2, 1.5), "orange": (40, 13.0, 2.6)}


def grow(mask: Image.Image, by: int) -> Image.Image:
    """The mask made larger by a round brush (MaxFilter alone would give square corners)."""
    out = mask
    for _ in range(max(1, round(by / 2))):
        out = out.filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: 255 if v > 42 else 0)
    return out


def shrink(mask: Image.Image, by: int) -> Image.Image:
    return grow(mask.point(lambda v: 255 - v), by).point(lambda v: 255 - v)


def trace(mask: Image.Image) -> list[tuple[int, int]]:
    """The border of the largest shape, clockwise (Moore neighbours)."""
    # keep the largest shape only
    seed, best = None, 0
    probe = mask.copy()
    w, h = mask.size
    for y in range(0, h, 6):
        for x in range(0, w, 6):
            if probe.getpixel((x, y)) == 255:
                before = probe.histogram()[255]
                ImageDraw.floodfill(probe, (x, y), 128)
                size = before - probe.histogram()[255]
                if size > best:
                    seed, best = (x, y), size
    one = mask.copy()
    ImageDraw.floodfill(one, seed, 128)
    px = one.load()
    inside = lambda p: 0 <= p[0] < w and 0 <= p[1] < h and px[p[0], p[1]] == 128
    start = next((x, y) for y in range(h) for x in range(w) if px[x, y] == 128)
    ring = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
    path, at, d = [start], start, 0
    while True:
        for k in range(8):
            n = (d + 6 + k) % 8
            q = (at[0] + ring[n][0], at[1] + ring[n][1])
            if inside(q):
                at, d = q, n
                break
        if at == start and len(path) > 2:
            return path
        path.append(at)


def corners(points: list[tuple[float, float]], tol: float) -> list[tuple[float, float]]:
    """Fewer points (Douglas-Peucker): straight cuts of the scissors."""
    keep, stack = {0, len(points) - 1}, [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = points[a], points[b]
        length = math.hypot(x2 - x1, y2 - y1) or 1e-9
        far, where = 0.0, -1
        for i in range(a + 1, b):
            x, y = points[i]
            off = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / length if (x1, y1) != (x2, y2) else math.hypot(x - x1, y - y1)
            if off > far:
                far, where = off, i
        if far > tol:
            keep.add(where)
            stack += [(a, where), (where, b)]
    return [points[i] for i in sorted(keep)]


def outlines(alpha: Image.Image) -> dict[str, list[str]]:
    w, h = alpha.size
    solid = alpha.point(lambda v: 255 if v > 110 else 0)
    big = Image.new("L", (w + 2 * PAD, h + 2 * PAD), 0)
    big.paste(solid, (PAD, PAD))
    bottom = solid.getbbox()[3]                      # the person goes on below the stage: no edge there
    row = solid.crop((0, bottom - 6, w, bottom - 5)).resize((w, h + PAD - bottom + 6))
    big.paste(row, (PAD, PAD + bottom - 6))
    small = big.resize((big.width // SCALE, big.height // SCALE), Image.BILINEAR).point(lambda v: 255 if v > 127 else 0)
    out = {}
    for name, (by, tol, shake) in EDGES.items():
        close = 26 // SCALE                          # loose hair and narrow gaps: paper is not cut into them
        shape = shrink(grow(small, by // SCALE + close), close)
        ring = [(x * SCALE - PAD, y * SCALE - PAD) for x, y in trace(shape)]
        half = max(range(len(ring)), key=lambda i: math.dist(ring[i], ring[0]))
        pts = corners(ring[: half + 1], tol)[:-1] + corners(ring[half:] + ring[:1], tol)[:-1]
        cuts = []
        for frame in range(3):
            rnd = random.Random(f"{name}{frame}")
            cuts.append("M" + "L".join(f"{round(x + rnd.uniform(-shake, shake))} {round(y + rnd.uniform(-shake, shake))}" for x, y in pts) + "Z")
        out[name] = cuts
    return out


def face(im: Image.Image) -> Image.Image:
    a = im.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    top = a.getbbox()[1]
    left, _, right, _ = a.crop((0, top + 60, im.width, top + 200)).getbbox()
    side = max(392, min(430, round((right - left) * 1.3)))
    x = round((left + right) / 2 - side / 2)
    return im.crop((x, top - 14, x + side, top - 14 + side)).resize((160, 160), Image.LANCZOS)


def main() -> None:
    names = sys.argv[1:] or sorted(p.name[: -len("-cutout.webp")] for p in FOLDER.glob("*-cutout.webp"))
    if not names:
        sys.exit("no <photo>-cutout.webp in content-private/dentists/")
    for name in names:
        im = Image.open(FOLDER / f"{name}-cutout.webp").convert("RGBA")
        lines = outlines(im.getchannel("A"))
        (FOLDER / f"{name}-outline.json").write_text(json.dumps(lines), encoding="utf-8")
        face(im).save(FOLDER / f"{name}-face.webp", quality=82, method=6)
        print(f"{name}: white {lines['white'][0].count('L') + 1} corners, orange {lines['orange'][0].count('L') + 1}, face {(FOLDER / f'{name}-face.webp').stat().st_size} bytes")


if __name__ == "__main__":
    main()
