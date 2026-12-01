#!/usr/bin/env node
// 构建后按页裁剪 Fandol 字体（HANDOFF §5.3）。在 `astro build` 之后运行（npm run build 已串好）。
//
// 对 dist/ 中每个含 <style data-fandol> 的页面（文章页用 Fandol；带 data-fonts="wenkai" 的外壳页用 LXGW WenKai）：
//   1. 解析 HTML，按排版上下文收集字符：全部可见文字 → 宋体常规；粗体上下文 → 宋体粗；斜体上下文 → 楷体
//   2. 用 subset-font 生成 woff2 子集，文件名带内容哈希，写入 dist/fonts/fandol/（相同子集自动复用）
//   3. 把 <style data-fandol> 整块替换为指向子集的 @font-face，并 preload 宋体常规
// 最后检查：dist/ 中不得有 .otf、不得残留 /__fandol/ 地址；报告每页体积与缺字。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import subsetFont from 'subset-font';
import { fromHtml } from 'hast-util-from-html';
import * as hb from 'harfbuzzjs';
import fontverter from 'fontverter';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'fonts/fandol');
const OUT_DIR = path.join(DIST, 'fonts/fandol');
const WARN_KB = 600;

const WK = path.join(ROOT, 'node_modules/@fontsource/lxgw-wenkai/files');
// key：字体；set：用哪一类上下文收集到的字符（见 collect）
const FONTS = {
  song: { file: path.join(SRC, 'FandolSong-Regular.otf'), family: 'Fandol Song', weight: 400, styles: ['normal'], set: 'song' },
  songBold: { file: path.join(SRC, 'FandolSong-Bold.otf'), family: 'Fandol Song', weight: 700, styles: ['normal'], set: 'songBold' },
  kai: { file: path.join(SRC, 'FandolKai-Regular.otf'), family: 'Fandol Kai', weight: 400, styles: ['normal', 'italic'], set: 'kai' },
  // 外壳页：霞鹜文楷（fontsource 包内为完整字体，500 号文件实为 Regular）
  wenkai: { file: path.join(WK, 'lxgw-wenkai-latin-500-normal.woff2'), family: 'LXGW WenKai', weight: 400, styles: ['normal'], set: 'song' },
  wenkaiBold: { file: path.join(WK, 'lxgw-wenkai-latin-700-normal.woff2'), family: 'LXGW WenKai', weight: 700, styles: ['normal'], set: 'songBold' },
};
const PAGE_FONTS = { fandol: ['song', 'songBold', 'kai'], wenkai: ['wenkai', 'wenkaiBold'] };
const outName = (font) => path.basename(font.file).replace(/\.(otf|woff2)$/, '').replace(/^lxgw-wenkai-latin-(\d+)-normal$/, 'LXGWWenKai-$1');

// ---------- 工具 ----------
const walkFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walkFiles(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );
const classes = (n) => {
  const c = n.properties?.className;
  return Array.isArray(c) ? c.map(String) : [];
};
const coverage = (buf) => {
  const face = new hb.Face(new hb.Blob(buf), 0);
  return new Set(face.collectUnicodes());
};

// 按排版上下文收集字符（宁多勿少：多收只多几个字形，少收会回退到系统字体）
function collect(tree) {
  const sets = { song: new Set(), songBold: new Set(), kai: new Set() };
  const visit = (node, ctx) => {
    if (node.type === 'text') {
      for (const ch of node.value) {
        const cp = ch.codePointAt(0);
        if (cp < 0x80) continue; // ASCII 由 Latin Modern 负责
        if (ctx.math && cp < 0x2e80) continue; // 公式由 KaTeX 字体渲染，只有 \text{} 里的中文落到 Fandol
        sets.song.add(ch);
        if (ctx.bold) sets.songBold.add(ch);
        if (ctx.kai) sets.kai.add(ch);
      }
      return;
    }
    if (node.type !== 'element' && node.type !== 'root') return;
    const t = node.tagName;
    if (t === 'script' || t === 'style' || t === 'head' || t === 'template') return;
    const cls = classes(node);
    if (cls.includes('katex-mathml')) return;
    const next = {
      math: (ctx.math || cls.includes('katex')) && !cls.includes('katex-punct'),
      bold: ctx.bold || ['h2', 'h3', 'h4', 'h5', 'h6', 'b', 'strong', 'th'].includes(t) || cls.includes('abstract__title') ||
        node.properties?.dataFandolBold !== undefined, // 外壳页里用 CSS 加粗的元素需标 data-fandol-bold
      kai: ctx.kai || t === 'em' || t === 'i' || cls.includes('thm--plain') ||
        (cls.includes('thm__head') && t === 'i'),
    };
    for (const c of node.children ?? []) visit(c, next);
  };
  visit(tree, { math: false, bold: false, kai: false });
  return sets;
}

// ---------- 主流程 ----------
if (!fs.existsSync(DIST)) {
  console.error('dist/ 不存在，请先运行 astro build');
  process.exit(1);
}
// subset-font 直接接受 OTF / woff2；harfbuzz 统计覆盖范围需要 sfnt，woff2 先解包
const sources = Object.fromEntries(Object.entries(FONTS).map(([k, f]) => [k, fs.readFileSync(f.file)]));
// 逐个解包（fontverter 的 woff2 解码器不能并发调用，并发时结果会错）
const cover = {};
for (const [k, b] of Object.entries(sources)) {
  cover[k] = coverage(FONTS[k].file.endsWith('.woff2') ? Buffer.from(await fontverter.convert(b, 'sfnt')) : b);
}
// Latin Modern（woff2）的覆盖范围：Fandol 缺而 LM 有的字符不算缺字
const lmCover = new Set();
for (const f of ['lmroman10-regular.woff2', 'lmroman10-italic.woff2', 'lmroman10-bold.woff2']) {
  const sfnt = await fontverter.convert(fs.readFileSync(path.join(ROOT, 'src/assets/fonts/latin-modern', f)), 'sfnt');
  for (const u of coverage(sfnt)) lmCover.add(u);
}
// 空白与零宽字符不需要字形
const IGNORABLE = (cp) => cp <= 0x20 || cp === 0xa0 || (cp >= 0x2000 && cp <= 0x200f) || (cp >= 0x2028 && cp <= 0x202f) || cp === 0x2060 || cp === 0xfeff;

fs.mkdirSync(OUT_DIR, { recursive: true });
const written = new Map(); // hash → 文件名
const STYLE_RE = /<style data-fandol[^>]*>([\s\S]*?)<\/style>/;
let pages = 0;
let failed = false;

for (const file of walkFiles(DIST).filter((f) => f.endsWith('.html'))) {
  let html = fs.readFileSync(file, 'utf8');
  const m = html.match(STYLE_RE);
  if (!m) continue;
  pages++;
  const base = (m[1].match(/url\(([^)]*?)__fandol\//) ?? [, '/'])[1];
  const sets = collect(fromHtml(html));
  const kind = /data-fonts="wenkai"/.test(m[0]) ? 'wenkai' : 'fandol';

  let css = '';
  let preload = '';
  let total = 0;
  const missing = new Set();
  for (const key of PAGE_FONTS[kind]) {
    const font = FONTS[key];
    const chars = [...sets[font.set]];
    for (const ch of chars) {
      const cp = ch.codePointAt(0);
      if (!cover[key].has(cp) && !lmCover.has(cp) && !IGNORABLE(cp)) missing.add(`${ch} U+${cp.toString(16).toUpperCase().padStart(4, '0')} (${path.basename(font.file)})`);
    }
    if (chars.length === 0) continue;
    const buf = await subsetFont(sources[key], chars.join(''), { targetFormat: 'woff2' });
    const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
    const name = `${outName(font)}.${hash}.woff2`;
    if (!written.has(hash)) {
      fs.writeFileSync(path.join(OUT_DIR, name), buf);
      written.set(hash, name);
    }
    total += buf.length;
    const href = `${base}fonts/fandol/${name}`;
    for (const style of font.styles) {
      css += `@font-face{font-family:'${font.family}';src:url(${href}) format('woff2');font-weight:${font.weight};font-style:${style};font-display:swap}`;
    }
    if (key === 'song' || key === 'wenkai') preload = `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>`;
  }

  html = html.replace(STYLE_RE, () => `${preload}<style data-fandol data-fonts="${kind}">${css}</style>`);
  fs.writeFileSync(file, html);
  const rel = path.relative(DIST, file);
  const kb = (total / 1024).toFixed(0);
  console.log(`[subset-fonts] ${rel}: ${sets.song.size} 字 → ${kb} KB` + (kind === 'wenkai'
    ? ` (文楷 ${sets.song.size} / 文楷粗 ${sets.songBold.size})`
    : ` (宋 ${sets.song.size} / 粗宋 ${sets.songBold.size} / 楷 ${sets.kai.size})`));
  if (total / 1024 > WARN_KB) console.warn(`[subset-fonts] 警告：${rel} 的 Fandol 子集超过 ${WARN_KB} KB`);
  if (missing.size) {
    failed = true;
    console.error(`[subset-fonts] ${rel} 缺字（Fandol 与 Latin Modern 都没有）：\n  ${[...missing].join('\n  ')}`);
  }
}

// ---------- 发布前检查 ----------
const all = walkFiles(DIST);
const otf = all.filter((f) => /\.otf$/i.test(f) || /lxgw-wenkai-latin/i.test(path.basename(f)) ||
  /fandol/i.test(path.basename(f)) && !/\.[0-9a-f]{10}\.woff2$/.test(f));
const leftover = all.filter((f) => f.endsWith('.html') && fs.readFileSync(f, 'utf8').includes('__fandol/'));
if (otf.length) { failed = true; console.error(`[subset-fonts] dist/ 中出现未裁剪的原始字体：\n  ${otf.join('\n  ')}`); }
if (leftover.length) { failed = true; console.error(`[subset-fonts] 仍引用开发期字体地址 /__fandol/：\n  ${leftover.join('\n  ')}`); }

console.log(`[subset-fonts] 处理 ${pages} 页，写出 ${written.size} 个子集文件`);
if (failed) process.exit(1);
