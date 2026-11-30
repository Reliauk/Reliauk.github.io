#!/usr/bin/env python3
"""用 Latin Modern Math 生成替换 KaTeX 正体 / 数学斜体的 woff2 及其 @font-face（离线运行一次，产物提交到仓库）。

为什么：KaTeX 自带的 KaTeX_Main / KaTeX_Math 比 TeX 实际使用的 CM（cmr10 / cmmi10）明显更粗，
与作者的 ctexart 编译稿对比时公式显得发黑。Latin Modern Math 与 CM 同源、粗细一致。

只替换"度量与 KaTeX 吻合"的字符：KaTeX 用它自带的字宽、高度来排版，若某个字形在 LM Math 中
宽度或上下位置不同（如 …、⋯、′、√、∫ 在 OpenType 数学字体里的设计不同），换掉就会错位或挤在一起，
这类字符保留 KaTeX 原字形。判定阈值：字宽差 ≤ 15/1000 em，且字形上下边界差 ≤ 40/1000 em。

产物：
  src/assets/fonts/latin-modern/lmmath-main.woff2    正体（原码位）
  src/assets/fonts/latin-modern/lmmath-italic.woff2  数学斜体（取自 U+1D434… 数学斜体区，重新映射到 ASCII / 希腊字母码位，
                                                 因为 KaTeX 的 .mathnormal 用普通码位 + 斜体字族来取字形）
  src/assets/fonts/latin-modern/lmmath-size{1..4}.woff2  大号运算符与定界符：在 LM Math 的竖直尺寸变体（MATH 表）中
                                                 找与 KaTeX_Size1–4 同一字符度量吻合的字形，映射到原码位
  src/styles/math-fonts.css                      同名覆盖 KaTeX_Main / KaTeX_Math / KaTeX_Size1–4 的 @font-face（精确的 unicode-range）

依赖：pip install fonttools brotli
用法：python3 scripts/build-math-fonts.py [latinmodern-math.otf]
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else
           '/usr/share/texmf/fonts/opentype/public/lm-math/latinmodern-math.otf')
OUT = ROOT / 'src/assets/fonts/latin-modern'
CSS = ROOT / 'src/styles/math-fonts.css'
KATEX = ROOT / 'node_modules/katex/dist/fonts'
MAX_DW, MAX_DY = 15, 40

# 候选码位：KaTeX_Main 用到的正体字符
MAIN_RANGES = [
    (0x0021, 0x007E), (0x00A0, 0x00FF), (0x0131, 0x0131), (0x0237, 0x0237),
    (0x0391, 0x03A9), (0x03B1, 0x03C9), (0x03D1, 0x03D1), (0x03D5, 0x03D6), (0x03F1, 0x03F1), (0x03F5, 0x03F5),
    (0x2010, 0x2027), (0x2032, 0x2037), (0x2100, 0x214F), (0x2190, 0x21FF), (0x2200, 0x22FF),
    (0x2300, 0x23FF), (0x25A0, 0x25FF), (0x27E8, 0x27E9),
]


def italic_map():
    """目标码位 → Latin Modern Math 中数学斜体字形的源码位"""
    m = {}
    for i in range(26):
        m[0x41 + i] = 0x1D434 + i          # A–Z
        m[0x61 + i] = 0x1D44E + i          # a–z
    m[0x68] = 0x210E                        # h（数学斜体 h 在 Planck 常数码位）
    for i in range(25):
        m[0x0391 + i] = 0x1D6E2 + i        # Α–Ω
        m[0x03B1 + i] = 0x1D6FC + i        # α–ω
    m.update({0x03F5: 0x1D716, 0x03D1: 0x1D717, 0x03D5: 0x1D719, 0x03F1: 0x1D71A, 0x03D6: 0x1D71B,
              0x0131: 0x1D6A4, 0x0237: 0x1D6A5})
    return m


def bounds(font, gname):
    gs = font.getGlyphSet()
    pen = BoundsPen(gs)
    gs[gname].draw(pen)
    return pen.bounds


def matches(lm, lm_g, kt, kt_g):
    if lm['hmtx'][lm_g][0] - kt['hmtx'][kt_g][0] not in range(-MAX_DW, MAX_DW + 1):
        return False
    a, b = bounds(lm, lm_g), bounds(kt, kt_g)
    if a is None or b is None:
        return a is None and b is None
    return abs(a[1] - b[1]) <= MAX_DY and abs(a[3] - b[3]) <= MAX_DY


def options():
    o = subset.Options()
    o.flavor = 'woff2'
    o.layout_features = ['kern']
    o.drop_tables += ['MATH', 'FFTM']
    o.name_IDs = ['*']
    o.notdef_outline = True
    # 去掉 CFF 微调指令（hinting）：LM Math 的数学斜体在 36px 左右起会被 FreeType 把 x 高度向上取整，
    # 小写字母突然高出约 13%（显得瘦高）。无微调时各字号比例都与轮廓一致。
    o.hinting = False
    return o


def ranges(cps):
    cps = sorted(cps)
    out, start, prev = [], cps[0], cps[0]
    for c in cps[1:] + [None]:
        if c is not None and c == prev + 1:
            prev = c
            continue
        out.append(f'U+{start:04X}' if start == prev else f'U+{start:04X}-{prev:04X}')
        if c is not None:
            start = prev = c
    return ', '.join(out)


def build_main():
    font, kt = TTFont(SRC), TTFont(KATEX / 'KaTeX_Main-Regular.woff2')
    lc, kc = font.getBestCmap(), kt.getBestCmap()
    cand = [c for a, b in MAIN_RANGES for c in range(a, b + 1) if c in lc]
    keep = [c for c in cand if c not in kc or matches(font, lc[c], kt, kc[c])]
    # KaTeX_Main 没有的字符替换也无妨（原本就会回退）；只排除"两边都有但度量不同"的
    skipped = [c for c in cand if c not in keep]
    s = subset.Subsetter(options())
    s.populate(unicodes=keep)
    s.subset(font)
    font.flavor = 'woff2'
    out = OUT / 'lmmath-main.woff2'
    font.save(out)
    print(f'{out.name}: {len(keep)} 个码位, {out.stat().st_size // 1024} KB；度量不符保留 KaTeX 原字形 {len(skipped)} 个：'
          + ''.join(chr(c) for c in skipped))
    return keep


def build_italic():
    font, kt = TTFont(SRC), TTFont(KATEX / 'KaTeX_Math-Italic.woff2')
    lc, kc = font.getBestCmap(), kt.getBestCmap()
    mapping = {}
    skipped = []
    for dst, src in italic_map().items():
        if src not in lc:
            continue
        if dst in kc and not matches(font, lc[src], kt, kc[dst]):
            skipped.append(dst)
            continue
        mapping[dst] = lc[src]
    s = subset.Subsetter(options())
    s.populate(glyphs=sorted(set(mapping.values())))
    s.subset(font)
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap = dict(mapping)
    font.flavor = 'woff2'
    out = OUT / 'lmmath-italic.woff2'
    font.save(out)
    print(f'{out.name}: {len(mapping)} 个码位, {out.stat().st_size // 1024} KB；度量不符保留 KaTeX 原字形 {len(skipped)} 个：'
          + ''.join(chr(c) for c in skipped))
    return list(mapping)


def build_sizes():
    """KaTeX_Size1–4：大号运算符（∑ ∏ …）与各级定界符。LM Math 中这些字形没有码位，只在 MATH 表的竖直变体里；
    对 KaTeX_SizeN 的每个字符，在该字符的全部 LM 变体（含基本字形）中找度量吻合者。"""
    result = {}
    for n in (1, 2, 3, 4):
        font, kt = TTFont(SRC), TTFont(KATEX / f'KaTeX_Size{n}-Regular.woff2')
        lc, kc = font.getBestCmap(), kt.getBestCmap()
        mv = font['MATH'].table.MathVariants
        cov = mv.VertGlyphCoverage.glyphs
        mapping = {}
        for cp, kg in kc.items():
            if cp < 0x21 or cp not in lc:
                continue
            base = lc[cp]
            cands = [base]
            if base in cov:
                cands += [r.VariantGlyph for r in mv.VertGlyphConstruction[cov.index(base)].MathGlyphVariantRecord]
            hit = next((g for g in cands if matches(font, g, kt, kg)), None)
            if hit:
                mapping[cp] = hit
        if not mapping:
            continue
        s = subset.Subsetter(options())
        s.populate(glyphs=sorted(set(mapping.values())))
        s.subset(font)
        for table in font['cmap'].tables:
            if table.isUnicode():
                table.cmap = dict(mapping)
        font.flavor = 'woff2'
        out = OUT / f'lmmath-size{n}.woff2'
        font.save(out)
        print(f'{out.name}: {len(mapping)}/{len([c for c in kc if c >= 0x21])} 个码位吻合, {out.stat().st_size // 1024} KB：'
              + ''.join(chr(c) for c in sorted(mapping)))
        result[n] = list(mapping)
    return result


def write_css(main_cps, italic_cps, size_cps):
    sizes = ''.join(f"""@font-face {{
  font-family: 'KaTeX_Size{n}'; src: url(../assets/fonts/latin-modern/lmmath-size{n}.woff2) format('woff2');
  font-weight: 400; font-style: normal; font-display: swap;
  unicode-range: {ranges(cps)};
}}
""" for n, cps in size_cps.items())
    CSS.write_text(f"""/* 由 scripts/build-math-fonts.py 生成，勿手改。
   公式改用 Latin Modern Math 的字形：KaTeX 自带字体比 TeX 的 CM 明显更粗。
   同名覆盖 KaTeX_Main（正体）与 KaTeX_Math（数学斜体）；须在 katex.min.css 之后引入（后声明者优先）。
   unicode-range 只含度量与 KaTeX 吻合的字符，其余字符仍用 KaTeX 原字体。
   字体地址相对本文件，由构建工具改写（带 base 前缀与哈希），部署在子路径下也能加载。 */
@font-face {{
  font-family: 'KaTeX_Main'; src: url(../assets/fonts/latin-modern/lmmath-main.woff2) format('woff2');
  font-weight: 400; font-style: normal; font-display: swap;
  unicode-range: {ranges(main_cps)};
}}
@font-face {{
  font-family: 'KaTeX_Math'; src: url(../assets/fonts/latin-modern/lmmath-italic.woff2) format('woff2');
  font-weight: 400; font-style: italic; font-display: swap;
  unicode-range: {ranges(italic_cps)};
}}
""" + sizes, encoding='utf-8')
    print(f'{CSS.relative_to(ROOT)} 已写出')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    write_css(build_main(), build_italic(), build_sizes())
