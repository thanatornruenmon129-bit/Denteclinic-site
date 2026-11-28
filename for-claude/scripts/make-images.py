"""Make optimised WebP variants of the Phase 0 AI placeholder photos (Task 7B).

Reads  for-claude/incoming-images/*.png and, for REAL_PHOTOS slots, for-claude/real-photos/*.jpg
       (both gitignored; never modified)
Writes assets/img/{name}-{width}.webp

The client will NOT use AI images on the real site: these files are throwaway [PH] photos.

Usage (from the project root):  py -3 for-claude/scripts/make-images.py
       --check   verify the outputs (Task 7C: hero alpha, decor files, budgets, no metadata)
       --edges   write the hero edge-review composites to for-claude/screenshots/
Needs Pillow with WebP support (checked at start). No site dependency is added.

Per image, the WebP quality is searched from QUALITY_START downwards in QUALITY_STEP steps
until the LARGEST width fits the byte budget; the same quality is then used for every width
of that image. Metadata is stripped (no EXIF / ICC / XMP chunks), verified after writing.
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

try:
    from PIL import Image, features
except ImportError:  # stop, do not install anything
    sys.exit("STOP: Pillow is not installed (py -m pip install pillow).")

if not features.check("webp"):
    sys.exit("STOP: this Pillow build has no WebP support.")

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "for-claude" / "incoming-images"
OUT = ROOT / "assets" / "img"

KB = 1024
# name: (widths, budget in bytes for the largest width)
SPECS: dict[str, tuple[list[int], int]] = {
    "hero":              ([480, 768, 1024, 1440], 150 * KB),
    "why-interior":      ([480, 768, 1024],       120 * KB),
    "promo-implant":     ([320, 640, 960],        120 * KB),
    "promo-kids":        ([320, 640, 960],        120 * KB),
    "promo-braces":      ([320, 640, 960],        120 * KB),
    "promo-whitening":   ([320, 640, 960],        120 * KB),
    "article-brushing":  ([320, 640, 960],        120 * KB),
    "article-whitening": ([320, 640, 960],        120 * KB),
    "article-kids":      ([320, 640, 960],        120 * KB),
}
# Real photos from the owner (Task 7D): these slots read the original from for-claude/real-photos/
# (gitignored; never modified, cropped or retouched: only resized + re-encoded) instead of the AI PNG.
# The AI originals stay in for-claude/incoming-images/.
REAL_PHOTOS: dict[str, str] = {
    "why-interior": "351626.jpg",  # reception, owner's phone photo, 1477x1108
}
REAL_SRC = ROOT / "for-claude" / "real-photos"
# Cut-outs with alpha (Task 7C): same output names, the source is an RGBA PNG and the WebP keeps alpha.
CUTOUTS: dict[str, str] = {
    "hero": "hero-cutout.png",  # AI placeholder girl, 1448x1086 RGBA, transparent background
}
# Paper-cut accents (Task 7C): sliced from the two sheets, exported at 2x their largest CSS width.
# (output name, sheet prefix, 1-based index in the sliced order, export width px)
# Picks: orange-500 family, readable on cream; no peach shape that would vanish on the peach blob.
DECOR: list[tuple[str, str, int, int]] = [
    ("decor-heart-a",   "heart",   1, 96),   # large orange heart (mean ~#FC8843), CSS ≤ 48 px
    ("decor-heart-b",   "heart",   7, 72),   # medium coral heart (mean ~#FC8151), CSS ≤ 36 px
    ("decor-sparkle-a", "sparkle", 1, 64),   # orange four-point sparkle, hero, CSS ≤ 32 px
    ("decor-sparkle-b", "sparkle", 7, 64),   # coral-orange sparkle, Why section, CSS ≤ 32 px
]
SLICED = SRC / "sliced"   # inside the gitignored incoming-images folder
QUALITY_START, QUALITY_STEP, QUALITY_MIN = 82, 4, 50
# Size check uses 2% headroom so the delivered file stays safely under the budget.
HEADROOM = 0.98


def resized(src: Image.Image, width: int) -> Image.Image:
    height = round(width * src.height / src.width)
    if src.mode == "RGBA":
        # resample premultiplied so transparent pixels' hidden colour cannot bleed into the edge
        out = src.convert("RGBa").resize((width, height), Image.Resampling.LANCZOS).convert("RGBA")
    else:
        out = src.resize((width, height), Image.Resampling.LANCZOS)
    out.info = {}  # resize() copies .info (ICC, EXIF ...): strip it
    return out


def defringe(img: Image.Image) -> Image.Image:
    """Remove light/odd-coloured halos on cut-out edges (method: edge colour decontamination).

    1. Alpha snap: >= 250 -> 255 (the sources top out at 253-254), <= 8 -> 0 (stray haze).
    2. For every partly transparent pixel, blend its colour toward the colour of the nearby SOLID
       pixels (Gaussian-weighted average of alpha = 255 pixels, radius 6 px), weighted by its own
       transparency: rgb' = rgb * a + solid * (1 - a). Hair wisps keep hair colour; the background
       colour baked into the edge (white/red/yellow seen on dark) is removed. Alpha is never eroded,
       so fine hair is not thinned.
    3. Fully transparent pixels get RGB 0 (smaller files, nothing hidden to bleed).
    """
    from PIL import ImageChops, ImageFilter
    rgba = img.convert("RGBA")
    a = rgba.getchannel("A").point(lambda v: 255 if v >= 250 else (0 if v <= 8 else v))
    rgb = rgba.convert("RGB")
    solid = a.point(lambda v: 255 if v == 255 else 0)
    blur = ImageFilter.GaussianBlur(6)
    num = Image.composite(rgb, Image.new("RGB", rgb.size), solid).filter(blur)   # sum(colour * mask)
    den = solid.filter(blur)                                                      # sum(mask)
    # per channel: num / den (normalised average of solid neighbours); where den is ~0, keep the pixel
    bands = []
    for n_band, o_band in zip(num.split(), rgb.split()):
        nb, ob, db = n_band.load(), o_band.load(), den.load()
        out = Image.new("L", rgb.size)
        px = out.load()
        w, h = rgb.size
        for y in range(h):
            for x in range(w):
                d = db[x, y]
                px[x, y] = min(255, round(nb[x, y] * 255 / d)) if d >= 8 else ob[x, y]
        bands.append(out)
    neighbour = Image.merge("RGB", bands)
    clean = Image.composite(rgb, neighbour, a)            # rgb * a + neighbour * (1 - a)
    clean = Image.composite(clean, Image.new("RGB", rgb.size), a.point(lambda v: 255 if v else 0))
    out = clean.convert("RGBA")
    out.putalpha(a)
    return out


def slice_sheet(path: Path, out_dir: Path, prefix: str, pad: int = 4) -> list[Path]:
    """Cut a sheet of shapes into one PNG per object.

    Connected components of alpha > 8 (labelled on a 1/4-scale mask for speed, bbox refined at full
    size), tight bbox + pad, sorted top row first then left to right. Pieces whose bboxes are closer
    than 40 px count as one object (a sparkle cluster's big + small star). Files: {prefix}-{n}.png.
    """
    with Image.open(path) as im:
        sheet = im.convert("RGBA")
    W, H = sheet.size
    alpha = sheet.getchannel("A").point(lambda v: 255 if v > 8 else 0)
    s = 4
    small = alpha.resize((W // s, H // s), Image.Resampling.BOX).point(lambda v: 255 if v else 0)
    px, (w, h) = small.load(), small.size
    seen = bytearray(w * h)
    boxes: list[list[int]] = []
    for y in range(h):
        for x in range(w):
            if px[x, y] and not seen[y * w + x]:
                seen[y * w + x] = 1
                stack, x0, y0, x1, y1, n = [(x, y)], x, y, x, y, 0
                while stack:
                    cx, cy = stack.pop()
                    n += 1
                    x0, y0, x1, y1 = min(x0, cx), min(y0, cy), max(x1, cx), max(y1, cy)
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and not seen[ny * w + nx]:
                            seen[ny * w + nx] = 1
                            stack.append((nx, ny))
                if n >= 50:   # ignore specks
                    boxes.append([x0 * s, y0 * s, (x1 + 1) * s, (y1 + 1) * s])
    # merge pieces closer than 40 px (clusters)
    merged = True
    while merged:
        merged = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                gx = max(0, max(a[0], b[0]) - min(a[2], b[2]))
                gy = max(0, max(a[1], b[1]) - min(a[3], b[3]))
                if gx < 40 and gy < 40:
                    boxes[i] = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]
                    del boxes[j]
                    merged = True
                    break
            if merged:
                break
    # refine at full size, pad, sort (rows split at the sheet's middle: both sheets are 2 rows)
    out_dir.mkdir(parents=True, exist_ok=True)
    found = []
    for b in boxes:
        win = (max(0, b[0] - s), max(0, b[1] - s), min(W, b[2] + s), min(H, b[3] + s))
        bb = alpha.crop(win).getbbox()
        bb = (win[0] + bb[0], win[1] + bb[1], win[0] + bb[2], win[1] + bb[3])
        found.append((max(0, bb[0] - pad), max(0, bb[1] - pad), min(W, bb[2] + pad), min(H, bb[3] + pad)))
    found.sort(key=lambda b: ((b[1] + b[3]) / 2 >= H / 2, b[0]))
    paths = []
    for n, b in enumerate(found, 1):
        p = out_dir / f"{prefix}-{n}.png"
        piece = defringe(sheet.crop(b))
        piece.info = {}
        piece.save(p)
        paths.append(p)
    return paths


def make_decor() -> tuple[int, int]:
    """Slice both sheets, export the 4 accents. Returns (files, bytes)."""
    sliced = {
        "heart": slice_sheet(SRC / "hearts-sheet.png", SLICED, "heart"),
        "sparkle": slice_sheet(SRC / "sparkles-sheet.png", SLICED, "sparkle"),
    }
    print(f"sliced: {len(sliced['heart'])} hearts, {len(sliced['sparkle'])} sparkles -> {SLICED.relative_to(ROOT)}")
    total = 0
    for name, prefix, idx, width in DECOR:
        with Image.open(sliced[prefix][idx - 1]) as im:
            src = im.convert("RGBA")
        img = resized(src, width)
        quality = QUALITY_START
        while quality > QUALITY_MIN and len(encode(img, quality)) > DECOR_BUDGET * HEADROOM:
            quality -= QUALITY_STEP
        data = encode(img, quality)
        if chunks(data) & {"EXIF", "ICCP", "XMP "} or len(data) > DECOR_BUDGET:
            raise SystemExit(f"STOP: {name}.webp metadata or over budget")
        (OUT / f"{name}.webp").write_bytes(data)
        total += len(data)
        print(f"{name + '.webp':28s} {img.width:>5d}x{img.height:<5d} {len(data) / KB:7.1f}  {quality}  ({prefix}-{idx})")
    return len(DECOR), total


def edge_review() -> None:
    """Step 4 of Task 7C: composite the hero outputs on the two backgrounds they meet, crop hair + fingers.

    Backgrounds mirror the tokens: --color-decor-soft (--peach-200 #F9D2B6, the blob) and the hero
    section background --color-surface-tint (--peach-50 #FCF2E6). 360 = hero-768 (what a 2x phone
    loads), 1440 = hero-1440. Crops are shown at 2x (nearest) so a 1 px fringe is visible.
    """
    bgs = [(0xF9, 0xD2, 0xB6), (0xFC, 0xF2, 0xE6)]
    crops = [(0.17, 0.05, 0.47, 0.55), (0.33, 0.40, 0.73, 0.72)]   # hair (left side), hands + fingers
    shots = ROOT / "for-claude" / "screenshots"
    for label, w in (("360", 768), ("1440", 1440)):
        with Image.open(OUT / f"hero-{w}.webp") as im:
            hero = im.convert("RGBA")
        tiles = []
        for c in crops:
            box = tuple(round(v * (hero.width if i % 2 == 0 else hero.height)) for i, v in enumerate(c))
            for bg in bgs:
                t = Image.alpha_composite(Image.new("RGBA", hero.size, bg + (255,)), hero).crop(box)
                tiles.append(t.resize((t.width * 2, t.height * 2), Image.Resampling.NEAREST) if w == 768 else t)
        tw, th = max(t.width for t in tiles), max(t.height for t in tiles)
        sheet = Image.new("RGB", (tw * 2 + 8, th * 2 + 8), (255, 255, 255))
        for i, t in enumerate(tiles):
            sheet.paste(t.convert("RGB"), ((i % 2) * (tw + 8), (i // 2) * (th + 8)))
        sheet.save(shots / f"task7c-edges-{label}.png")
        print(f"edge review -> for-claude/screenshots/task7c-edges-{label}.png (rows: hair, fingers; columns: decor-soft, hero bg)")


def encode(img: Image.Image, quality: int) -> bytes:
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def chunks(data: bytes) -> set[str]:
    """RIFF chunk ids in a WebP file (to prove no metadata chunk was written)."""
    ids, pos = set(), 12
    while pos + 8 <= len(data):
        cid = data[pos:pos + 4].decode("ascii", "replace")
        size = int.from_bytes(data[pos + 4:pos + 8], "little")
        ids.add(cid)
        pos += 8 + size + (size & 1)
    return ids


def main() -> int:
    if not SRC.is_dir():
        print(f"STOP: {SRC} not found", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    print(f"{'file':28s} {'size':>11s} {'KB':>7s}  q")
    for name, (widths, budget) in SPECS.items():
        if name in REAL_PHOTOS:
            src_path = REAL_SRC / REAL_PHOTOS[name]
        elif name in CUTOUTS:
            src_path = SRC / CUTOUTS[name]
        else:
            src_path = SRC / f"{name}.png"
        if not src_path.exists():
            print(f"STOP: missing {src_path.name}", file=sys.stderr)
            return 1
        with Image.open(src_path) as im:
            src = defringe(im) if name in CUTOUTS else im.convert("RGB")
        largest = resized(src, max(widths))
        quality = QUALITY_START
        while quality > QUALITY_MIN and len(encode(largest, quality)) > budget * HEADROOM:
            quality -= QUALITY_STEP
        for w in widths:
            img = largest if w == max(widths) else resized(src, w)
            data = encode(img, quality)
            bad = chunks(data) & {"EXIF", "ICCP", "XMP "}
            if bad:
                print(f"STOP: metadata chunk(s) {bad} in {name}-{w}.webp", file=sys.stderr)
                return 1
            if w == max(widths) and len(data) > budget:
                print(f"STOP: {name}-{w}.webp is {len(data) / KB:.1f} KB > budget {budget / KB:.0f} KB", file=sys.stderr)
                return 1
            (OUT / f"{name}-{w}.webp").write_bytes(data)
            total += len(data)
            tag = f"  (real: {src_path.name})" if name in REAL_PHOTOS else (f"  (cut-out: {src_path.name}, alpha)" if name in CUTOUTS else "")
            print(f"{name + '-' + str(w) + '.webp':28s} {img.width:>5d}x{img.height:<5d} {len(data) / KB:7.1f}  {quality}{tag}")
    n_decor, decor_bytes = make_decor()
    total += decor_bytes
    print(f"{len([w for ws, _ in SPECS.values() for w in ws]) + n_decor} files, {total / KB:.1f} KB total")
    return 0


HERO_WIDTHS = [480, 768, 1024, 1440]
HERO_BUDGET = 150 * KB
DECOR_FILES = ["decor-heart-a", "decor-heart-b", "decor-sparkle-a", "decor-sparkle-b"]
DECOR_BUDGET = 20 * KB


def verify() -> int:
    """Task 7C check (`--check`): hero files carry alpha, decor files exist; budgets; no metadata."""
    fails: list[str] = []
    for w in HERO_WIDTHS:
        p = OUT / f"hero-{w}.webp"
        if not p.exists():
            fails.append(f"{p.name}: missing")
            continue
        data = p.read_bytes()
        with Image.open(p) as im:
            if im.mode != "RGBA":
                fails.append(f"{p.name}: mode {im.mode}, want RGBA (cut-out with alpha)")
            elif im.getpixel((0, 0))[3] != 0 or im.getpixel((im.width - 1, 0))[3] != 0:
                fails.append(f"{p.name}: top corner pixels must be fully transparent")
            if im.width != w or im.height != round(w * 3 / 4):
                fails.append(f"{p.name}: {im.width}x{im.height}, want {w}x{round(w * 3 / 4)}")
        if len(data) > HERO_BUDGET:
            fails.append(f"{p.name}: {len(data) / KB:.1f} KB > 150 KB")
        if chunks(data) & {"EXIF", "XMP ", "ICCP"}:
            fails.append(f"{p.name}: metadata chunk present")
    for name in DECOR_FILES:
        p = OUT / f"{name}.webp"
        if not p.exists():
            fails.append(f"{p.name}: missing")
            continue
        data = p.read_bytes()
        with Image.open(p) as im:
            if im.mode != "RGBA":
                fails.append(f"{p.name}: mode {im.mode}, want RGBA")
        if len(data) > DECOR_BUDGET:
            fails.append(f"{p.name}: {len(data) / KB:.1f} KB > 20 KB")
        if chunks(data) & {"EXIF", "XMP ", "ICCP"}:
            fails.append(f"{p.name}: metadata chunk present")
    for f in fails:
        print(f"FAIL  {f}")
    print("check: FAIL" if fails else "check: PASS (hero alpha + 4 decor files, budgets, no metadata)")
    return 1 if fails else 0


if __name__ == "__main__":
    if "--check" in sys.argv[1:]:
        sys.exit(verify())
    if "--edges" in sys.argv[1:]:
        edge_review()
        sys.exit(0)
    sys.exit(main())
