"""Task P1-A19: lay the page pictures of p1-a19-shots.playwright.js on sheets, to look at every page.

Reads  for-claude/scratch/pages/<site>-<width>-<nn>-<page>.png
Writes for-claude/scratch/sheets/<site>-<width>-<n>.png: columns of 2000 px, the name of the page above each; 1440 at 55 %.
Usage (from the project root):  py -3 for-claude/scripts/p1-a19-sheets.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

SCRATCH = Path(__file__).resolve().parents[1] / "scratch"
OUT = SCRATCH / "sheets"
COL, HEAD, GAP = 2000, 18, 12
OUT.mkdir(exist_ok=True)
for old in OUT.glob("*.png"):
    old.unlink()
for site in ("full", "least"):
    for width, scale, per in ((360, 1.0, 5), (1440, 0.55, 2)):
        # all pages under each other, each with its name above it, cut into columns
        columns = [[]]
        room = COL
        for file in sorted((SCRATCH / "pages").glob(f"{site}-{width}-*.png")):
            img = Image.open(file).convert("RGB")
            img = img.resize((round(img.width * scale), round(img.height * scale)), Image.Resampling.LANCZOS)
            name, y = file.stem.split("-", 2)[2], 0
            while y < img.height:
                if room < 200:
                    columns.append([])
                    room = COL
                h = min(room - HEAD, img.height - y)
                columns[-1].append((COL - room, name + (" (more)" if y else ""), img.crop((0, y, img.width, y + h))))
                room -= h + HEAD
                y += h
        for n in range(0, len(columns), per):
            w = round(width * scale)
            sheet = Image.new("RGB", (per * (w + GAP), COL), (90, 90, 90))
            draw = ImageDraw.Draw(sheet)
            for k, column in enumerate(columns[n:n + per]):
                for top, name, part in column:
                    draw.text((k * (w + GAP) + 4, top + 3), name, fill=(255, 255, 255))
                    sheet.paste(part, (k * (w + GAP), top + HEAD))
            sheet.save(OUT / f"{site}-{width}-{n // per + 1:02}.png")
print(len(list(OUT.glob("*.png"))), "sheets")
