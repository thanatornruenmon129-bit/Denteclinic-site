"""Make optimised WebP variants of the Phase 0 AI placeholder photos (Task 7B).

Reads  for-claude/incoming-images/*.png and, for REAL_PHOTOS slots, for-claude/real-photos/*.jpg
       (both gitignored; never modified)
Writes assets/img/{name}-{width}.webp

The client will NOT use AI images on the real site: these files are throwaway [PH] photos.

Usage (from the project root):  py -3 for-claude/scripts/make-images.py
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
QUALITY_START, QUALITY_STEP, QUALITY_MIN = 82, 4, 50
# Size check uses 2% headroom so the delivered file stays safely under the budget.
HEADROOM = 0.98


def resized(src: Image.Image, width: int) -> Image.Image:
    height = round(width * src.height / src.width)
    out = src.resize((width, height), Image.Resampling.LANCZOS)
    out.info = {}  # resize() copies .info (ICC, EXIF ...): strip it
    return out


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
        src_path = REAL_SRC / REAL_PHOTOS[name] if name in REAL_PHOTOS else SRC / f"{name}.png"
        if not src_path.exists():
            print(f"STOP: missing {src_path.name}", file=sys.stderr)
            return 1
        with Image.open(src_path) as im:
            src = im.convert("RGB")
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
            tag = f"  (real: {src_path.name})" if name in REAL_PHOTOS else ""
            print(f"{name + '-' + str(w) + '.webp':28s} {img.width:>5d}x{img.height:<5d} {len(data) / KB:7.1f}  {quality}{tag}")
    print(f"{len([w for ws, _ in SPECS.values() for w in ws])} files, {total / KB:.1f} KB total")
    return 0


if __name__ == "__main__":
    sys.exit(main())
