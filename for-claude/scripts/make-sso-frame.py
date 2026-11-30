# Task 8A-5: assets/img/sso-frame.webp (140px wide) and sso-frame-2x.webp (280px) from Pao's
# for-claude/reference/sso-frame-kraft.png (1228x1266, transparent outside and inside).
# Pao 2026-11-30: the closed inner window is filled white (flood fill from the centre over the not-fully-opaque
# pixels, composited over white); the outside stays transparent. Proportional LANCZOS resize only.
# Usage: python -I for-claude/scripts/make-sso-frame.py <repo root>
import sys
from collections import deque
from os.path import join
from PIL import Image

root = sys.argv[1]
src = Image.open(join(root, 'for-claude', 'reference', 'sso-frame-kraft.png')).convert('RGBA')
W, H = src.size
px = src.load()
seen = bytearray(W * H)
q = deque([(W // 2, H // 2)])
seen[(H // 2) * W + W // 2] = 1
box = [W, H, 0, 0]
n = 0
while q:
    x, y = q.popleft()
    r, g, b, a = px[x, y]
    k = a / 255  # composite over white
    px[x, y] = (round(r * k + 255 * (1 - k)), round(g * k + 255 * (1 - k)), round(b * k + 255 * (1 - k)), 255)
    n += 1
    box = [min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y)]
    if a >= 250:
        continue  # edge pixel: filled, but do not spread past it
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and not seen[ny * W + nx]:
            seen[ny * W + nx] = 1
            q.append((nx, ny))
print(f'filled {n} px, box x {box[0]}-{box[2]} y {box[1]}-{box[3]}')
if box[0] < 150 or box[1] < 150 or box[2] > W - 150 or box[3] > H - 150:
    raise SystemExit('fill leaked outside the window')
for w, name in ((140, 'sso-frame.webp'), (280, 'sso-frame-2x.webp')):
    h = round(H * w / W)
    out = src.resize((w, h), Image.LANCZOS)
    out.save(join(root, 'assets', 'img', name), 'WEBP', quality=90, method=6)
    print(name, out.size)
