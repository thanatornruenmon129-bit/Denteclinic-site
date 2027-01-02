# P2-A10: the pictures of the lower part of /services/braces/, made small from the finished originals Pao approved
# (for-claude/scratch/phase2-service-models/images/braces/, drawn from the toy model with one light).
#   braces-tooth-1..4.webp  a tooth for each colour of the elastics (orange, yellow, green, pink), cut close
#   braces-wire.webp        a narrow piece of the same picture with nothing but the wire: stretched across the screen under the teeth of a row, in
#                           the same box, it continues their wire without a joint (the wire is the same in every column of the picture)
#   braces-crowded, braces-bite  the two sheets;  braces-pulled + braces-pulled-wire  the two teeth of "how it feels"
# Usage: python for-claude/scripts/make-braces-pictures.py (from the project root; needs Pillow), then build
import os
from PIL import Image
SRC, OUT = 'for-claude/scratch/phase2-service-models/images/braces/', 'assets/img/'

def small(im, width, name, q=84):
    # premultiplied while it gets smaller: no dark line round a soft shadow
    im = im.convert('RGBa').resize((width, round(im.height * width / im.width)), Image.LANCZOS).convert('RGBA')
    im.save(f'{OUT}{name}.webp', quality=q, alpha_quality=90, method=6, exact=False)
    print(f'{name}.webp', im.size, f'{os.path.getsize(f"{OUT}{name}.webp") / 1024:.1f} KB')

def bare(im, rows, teeth):   # beside the teeth the picture leaves the wire to the one that runs under it: two edges on each other would look thicker there
    a, b = rows; alpha = im.getchannel('A')
    for x in range(im.width):
        k = min(1, max(0, (x - teeth[0]) / 48, 0) if x < im.width / 2 else max(0, (teeth[1] - 1 - x) / 48))   # 48 points from the outline inwards they melt into each other
        if k < 1: alpha.paste(alpha.crop((x, a, x + 1, b)).point(lambda v: round(v * k)), (x, a))
    im.putalpha(alpha); return im

TOOTH = (330, 60, 1410, 1220)
for i in range(4): small(bare(Image.open(f'{SRC}t{i}.png').convert('RGBA'), (612, 695), (366, 1314)).crop(TOOTH), 432, f'braces-tooth-{i + 1}')
def wire(im, x, box, width, name):   # one column, drawn 8 wide, in the height of the picture it continues
    h = round((box[3] - box[1]) * width / (box[2] - box[0])); col = im.convert('RGBA').crop((x, box[1], x + 1, box[3])).convert('RGBa').resize((1, h), Image.LANCZOS).resize((8, h), Image.NEAREST).convert('RGBA')
    col.save(f'{OUT}{name}.webp', lossless=True, exact=False); print(f'{name}.webp', col.size)
wire(Image.open(f'{SRC}tx.png'), 840, TOOTH, 432, 'braces-wire')
PULLED = (230, 130, 1910, 1030); mac = Image.open(f'{SRC}mac.png').convert('RGBA')
wire(mac, 250, PULLED, 1040, 'braces-pulled-wire'); small(bare(mac, (557, 622), (288, 1814)).crop(PULLED), 1040, 'braces-pulled')
small(Image.open(f'{SRC}a.png').crop((240, 230, 1640, 736)), 860, 'braces-crowded')
small(Image.open(f'{SRC}b.png').crop((110, 32, 1580, 1168)), 760, 'braces-bite')
