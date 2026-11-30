#!/usr/bin/env python3
"""生成网站图标（16px 时 Instrument Serif 的细笔画过淡，"U" 加 22 单位同色描边加粗） public/favicon.svg：Instrument Serif 的 "U" + 斜体句点（与首页 Urd. 的写法一致，句点用 --accent-soft）。
字形转成 SVG 路径，不依赖网页字体。依赖：pip install fonttools brotli
用法：python3 scripts/build-favicon.py"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parent.parent
FS = ROOT / 'node_modules/@fontsource/instrument-serif/files'
INK, DOT = '#1A1916', '#C57F78'


def glyph(path, ch, dx):
    f = TTFont(path)
    gs = f.getGlyphSet()
    g = f.getBestCmap()[ord(ch)]
    pen = SVGPathPen(gs)
    # 字体坐标 y 向上，SVG 向下：翻转 y，并水平平移 dx
    gs[g].draw(TransformPen(pen, (1, 0, 0, -1, dx, 0)))
    b = BoundsPen(gs); gs[g].draw(b)
    return pen.getCommands(), f['hmtx'][g][0], b.bounds


u, uw, ub = glyph(FS / 'instrument-serif-latin-400-normal.woff2', 'U', 0)
d, dw, db = glyph(FS / 'instrument-serif-latin-400-italic.woff2', '.', uw - 40)
# 视框：取两字形的实际外框，补成正方形并留一点边
x0, x1 = ub[0], uw - 40 + db[2]
y0, y1 = -ub[3], -min(ub[1], db[1])
w, h = x1 - x0, y1 - y0
s = max(w, h) * 1.04
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
vb = f'{cx - s / 2:.0f} {cy - s / 2:.0f} {s:.0f} {s:.0f}'
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">
<path fill="{INK}" stroke="{INK}" stroke-width="22" stroke-linejoin="round" d="{u}"/>
<path fill="{DOT}" d="{d}"/>
</svg>
'''
(ROOT / 'public/favicon.svg').write_text(svg, encoding='utf-8')
print('public/favicon.svg', len(svg), 'bytes, viewBox', vb)
