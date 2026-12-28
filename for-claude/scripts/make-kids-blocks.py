"""P2-A3b: from the drawn blocks (p2-a3b-bake.playwright.js) to the page: assets/img/kids-blocks-{864,1728}.webp and
templates/partials/kids-blocks.html. Usage: python for-claude/scripts/make-kids-blocks.py"""
import json, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'for-claude/scratch/a3b'
for name, width in (('wide', 1728), ('small', 864)):
    im = Image.open(SRC / f'blocks-{name}.png').convert('RGBA')
    assert im.width == width, im.width
    out = ROOT / f'assets/img/kids-blocks-{width}.webp'
    im.save(out, 'WEBP', quality=72, alpha_quality=88, method=6)
    print(out.name, im.size, round(out.stat().st_size / 1024), 'KB')

d = json.loads((SRC / 'blocks.json').read_text(encoding='utf8'))
U = d['unit']
n = lambda v: f'{round(v, 3):g}'
PICTURE = ('<picture><source media="(min-width: 1024px)" srcset="{{u.img}}/kids-blocks-1728.webp"><img src="{{u.img}}/kids-blocks-864.webp" '
           f'width="{d["w"]}" height="{d["h"]}" alt="" loading="lazy" fetchpriority="low" decoding="async"></picture>')

def piece(cls, box, at, scale):
    # --w --h: size, --a --b: place in the big picture, all in units; --s: 4 for the shadows, kept at a quarter of the size
    s = f'--w:{n(box[2] - box[0])};--h:{n(box[3] - box[1])};--a:{n(at[0] / U * scale)};--b:{n(at[1] / U * scale)}' + (f';--s:{scale}' if scale > 1 else '')
    return f'<span class="{cls}" style="{s}">{PICTURE}</span>'

lines = ['<!-- P2-A3b: toy blocks round the kids corner. Written by for-claude/scripts/make-kids-blocks.py, do not edit by hand. Decoration: not',
         '     read out, not in the tab order. They stand here without a script; about.js lets them drop in, wobble and topple.',
         '     --x --y: place of a block in units (one letter cube) from the middle of its group; data-on: what it stands on. -->']
for group in ('tower', 'loose', 'castle'):
    items = [i for i in d['items'] if i['group'] == group]
    lines.append(f'<div class="toys toys--{group}" data-toys="{group}" aria-hidden="true">')
    for i in [i for i in items if i['floor']] + [i for i in items if not i['floor']]:
        b = i['box']
        pos = f'--x:{n(b[0])};--y:{n(b[1])}'
        if i['floor']:
            lines.append(f'<span class="toy-floor" style="{pos}">{piece("toy__cut", b, i["at"], 4)}</span>')
            continue
        dark = piece('toy__cut toy__dark', b, i['dark'], 4) if i.get('dark') else ''
        on = f' data-on="{" ".join(i["on"])}"' if i['on'] else ''
        lines.append(f'<span class="toy" data-toy="{i["id"]}"{on} style="{pos}">{piece("toy__cut", b, i["at"], 1)}{dark}</span>')
    lines.append('</div>')
(ROOT / 'templates/partials/kids-blocks.html').write_text('\n'.join('        ' + l for l in lines) + '\n', encoding='utf8', newline='\n')
for g in ('tower', 'loose', 'castle'):
    r = [i['raw'] for i in d['items'] if i['group'] == g and not i['floor']]
    print(g, [round(f(v[k] for v in r), 2) for k, f in ((0, min), (1, min), (2, max), (3, max))])
