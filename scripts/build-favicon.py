#!/usr/bin/env python3
"""生成网站图标 public/favicon.png：与首页头像同一张插画，从原图裁出头部后缩成 96×96 圆形（圆外透明）。
裁切比首页头像（x 680–1300、y 180–800）略紧，16px 时贝雷帽和眼睛仍能看清。不改原图。
依赖：Pillow。用法：python3 scripts/build-favicon.py"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public/cover/cover-geo@2x.webp'  # 3840×2160，下面的坐标按 1920×1080 写
BOX = (760, 220, 1240, 700)
SIZE, SS = 96, 4  # 圆形蒙版先按 4 倍画再缩小，边缘抗锯齿

im = Image.open(SRC).convert('RGB')
k = im.width / 1920
icon = im.crop(tuple(round(v * k) for v in BOX)).resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')
mask = Image.new('L', (SIZE * SS, SIZE * SS), 0)
ImageDraw.Draw(mask).ellipse((0, 0, SIZE * SS - 1, SIZE * SS - 1), fill=255)
icon.putalpha(mask.resize((SIZE, SIZE), Image.LANCZOS))
out = ROOT / 'public/favicon.png'
icon.save(out, optimize=True)
print(out.relative_to(ROOT), out.stat().st_size, 'bytes')
