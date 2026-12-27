"""Draw plain test pictures for the fixture releases (Task P1-A19). No person, no photo, nothing of the clinic.

Writes for-claude/scratch/test-pictures/{name}-{width}.webp, the names of PICTURES in build/tests/release-fixtures.mjs.
hero-fixture is a cut-out (transparent background); hero-rect is a rectangle that fills its 4:3 frame.
Usage (from the project root):  py -3 for-claude/scripts/test-pictures.py      Needs Pillow with WebP support.
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "scratch" / "test-pictures"
INK, SKY, HILL, SUN, POT = (96, 64, 48), (214, 232, 238), (150, 190, 160), (250, 214, 110), (222, 150, 110)


def scene(w: int, h: int, tint: int = 0) -> Image.Image:
    img = Image.new("RGB", (w, h), tuple(max(0, c - tint * 12) for c in SKY))
    d = ImageDraw.Draw(img)
    d.ellipse((w * 0.68, h * 0.12, w * 0.68 + h * 0.24, h * 0.36), fill=SUN)
    d.ellipse((-w * 0.2, h * 0.55, w * 0.7, h * 1.6), fill=HILL)
    d.ellipse((w * 0.4, h * 0.65, w * 1.3, h * 1.7), fill=tuple(c - 20 for c in HILL))
    d.rectangle((2, 2, w - 3, h - 3), outline=INK, width=max(2, w // 200))
    return img


def cutout(w: int, h: int) -> Image.Image:
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for x, y, r in ((0.5, 0.26, 0.17), (0.38, 0.36, 0.14), (0.62, 0.36, 0.14), (0.5, 0.45, 0.15)):   # a round plant
        d.ellipse((w * x - h * r, h * y - h * r, w * x + h * r, h * y + h * r), fill=HILL + (255,))
    d.polygon([(w * 0.32, h * 0.58), (w * 0.68, h * 0.58), (w * 0.62, h), (w * 0.38, h)], fill=POT + (255,))   # in a pot
    d.rectangle((w * 0.29, h * 0.55, w * 0.71, h * 0.64), fill=tuple(c - 18 for c in POT) + (255,))
    return img


def save(name: str, big: Image.Image, widths: list[int]) -> None:
    for w in widths:
        big.resize((w, round(w * big.height / big.width)), Image.Resampling.LANCZOS).save(OUT / f"{name}-{w}.webp", quality=80)


OUT.mkdir(parents=True, exist_ok=True)
HERO = [480, 768, 1024, 1440]
save("hero-fixture", cutout(1440, 1080), HERO)
save("hero-rect", scene(1440, 1080), HERO)
for n in range(1, 5):
    save(f"promo-fixture-{n}", scene(960, 540, n), [320, 640, 960])
for n in range(1, 4):
    save(f"article-fixture-{n}", scene(960, 720, n), [320, 640, 960])
print(f"{len(list(OUT.glob('*.webp')))} files in {OUT}")
