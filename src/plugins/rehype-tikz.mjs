// ```tikz 代码块 → 构建时用 xelatex + dvisvgm 编译成 SVG（HANDOFF §4.3）。
//
//   ```tikz title="线段树的结构"
//   \begin{tikzpicture} … \end{tikzpicture}
//   ```
//
// - 模板：standalone[11pt] + ctex（fontset=fandol）+ src/data/tikz-preamble.tex；TikZ 必须用 pgfsys-dvisvgm 驱动，
//   否则 xelatex 默认生成给 PDF 的指令，dvisvgm 读不懂（文字叠在一处、线条丢失）。代码块里若没有
//   \begin{tikzpicture}，自动包一层。文字全部转成路径，图里的公式与中文就是 TeX 排出来的样子。
// - 缓存：public/tikz/<哈希>.svg（哈希 = 模板 + 导言区 + 图的代码），提交进仓库。内容不变就不再编译；
//   CI 上不装 TeX，遇到没有缓存的图直接报错，提示先在本地构建一次。
// - 尺寸：按 TeX 的实际尺寸显示——TeX 的 11pt 对应正文字号 --F，故宽度 = SVG 宽(bp) ÷ 10.95 × --F。
// - 编号："图 n: 标题"放在图下方居中，与代码清单分开计数。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { visit } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import { el, text, textWithMath, parseMeta } from './util.mjs';
import { PRIVATE_DIR } from '../lib/doc-path.ts';

const run = promisify(execFile);
const ROOT = process.cwd();
const CACHE = path.join(ROOT, 'public/tikz');
const PRIVATE_CONTENT = path.join(ROOT, 'src/content', PRIVATE_DIR).toLowerCase() + path.sep;
const PRIVATE_CACHE = path.join(ROOT, '.astro/tikz-private');
const PREAMBLE = path.join(ROOT, 'src/data/tikz-preamble.tex');
const VERSION = 'tikz-v2'; // 改动模板或 dvisvgm 参数时递增，使缓存全部失效
const BP_PER_F = 10.95; // TeX 11pt = 10.95bp ↔ 正文字号 --F

const template = (preamble, body) => String.raw`\documentclass[11pt,border=1pt]{standalone}
\usepackage[UTF8,fontset=fandol]{ctex}
\def\pgfsysdriver{pgfsys-dvisvgm.def}
\usepackage{tikz}
${preamble}
\begin{document}
${/\\begin\{tikzpicture\}/.test(body) ? body : `\\begin{tikzpicture}\n${body}\n\\end{tikzpicture}`}
\end{document}
`;

/** 图的缓存文件名（不含扩展名）：模板 + 导言区 + 图的代码。scripts/prune-tikz.mjs 也用它判断哪些缓存仍在使用 */
export function tikzHash(body, preamble = fs.existsSync(PREAMBLE) ? fs.readFileSync(PREAMBLE, 'utf8') : '') {
  return crypto.createHash('sha256').update(VERSION + '\0' + template(preamble, body)).digest('hex').slice(0, 16);
}

/** 编译一张图，返回 SVG 文本；失败时抛出带 LaTeX 报错摘要的错误 */
async function compile(tex) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tikz-'));
  try {
    fs.writeFileSync(path.join(dir, 'fig.tex'), tex);
    try {
      await run('xelatex', ['-no-pdf', '-interaction=nonstopmode', '-halt-on-error', 'fig.tex'], { cwd: dir, timeout: 120_000 });
    } catch (e) {
      const log = fs.existsSync(path.join(dir, 'fig.log')) ? fs.readFileSync(path.join(dir, 'fig.log'), 'utf8') : String(e.stdout ?? e);
      const i = log.indexOf('\n!');
      throw new Error(`TikZ 编译失败：\n${i >= 0 ? log.slice(i + 1, i + 800) : log.slice(-800)}`);
    }
    await run('dvisvgm', ['--no-fonts', '--bbox=papersize', '--optimize', '-o', 'fig.svg', 'fig.xdv'], { cwd: dir, timeout: 120_000 });
    return fs.readFileSync(path.join(dir, 'fig.svg'), 'utf8');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export default function rehypeTikz({ base = '/' } = {}) {
  const prefix = base.replace(/\/?$/, '/');
  return async (tree, file) => {
    const jobs = [];
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || node.children?.[0]?.tagName !== 'code') return;
      const code = node.children[0];
      const cls = code.properties?.className ?? [];
      if (!cls.includes('language-tikz')) return;
      jobs.push({ node, index, parent, code });
    });
    if (!jobs.length) return;

    // 私稿的图以内嵌 SVG 显示，缓存也只留在本地，避免 public/ 中的文件随站点发布。
    const isPrivate = file.path && path.resolve(file.path).toLowerCase().startsWith(PRIVATE_CONTENT);
    const cache = isPrivate ? PRIVATE_CACHE : CACHE;
    const preamble = fs.existsSync(PREAMBLE) ? fs.readFileSync(PREAMBLE, 'utf8') : '';
    let figNo = 0;
    for (const { index, parent, code } of jobs) {
      const meta = parseMeta(code.properties?.dataMeta ?? code.data?.meta ?? '');
      const caption = meta.title ?? meta.caption;
      const body = toString(code).replace(/\n$/, '');
      const tex = template(preamble, body);
      const hash = tikzHash(body, preamble);
      const out = path.join(cache, `${hash}.svg`);

      if (!fs.existsSync(out)) {
        const where = `${path.relative(ROOT, file.path ?? '(未知文件)')} 的第 ${figNo + 1} 张 TikZ 图`;
        if (process.env.CI && !isPrivate) {
          throw new Error(`${where} 没有编译缓存（public/tikz/${hash}.svg）。CI 上不编译 TikZ：请在本地运行 npm run build，把生成的 SVG 一起提交。`);
        }
        let svg;
        try {
          svg = await compile(tex);
        } catch (e) {
          throw new Error(`${where}：${e.message}`);
        }
        fs.mkdirSync(cache, { recursive: true });
        fs.writeFileSync(out, svg);
      }

      const svg = fs.readFileSync(out, 'utf8');
      const w = parseFloat(svg.match(/<svg[^>]*\swidth=['"]([\d.]+)pt/)?.[1] ?? '0');
      const h = parseFloat(svg.match(/<svg[^>]*\sheight=['"]([\d.]+)pt/)?.[1] ?? '0');
      const no = ++figNo;
      const children = [
        el('div', { className: ['tikz__body'] }, [
          el('img', {
            src: isPrivate ? `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}` : `${prefix}tikz/${hash}.svg`,
            alt: caption ? `图 ${no}: ${caption.replace(/\$/g, "")}` : `图 ${no}`,
            width: Math.round(w * 4 / 3), height: Math.round(h * 4 / 3), // 原始像素尺寸（防止载入时跳动），实际显示尺寸见 style
            style: `width: calc(var(--F) * ${(w / BP_PER_F).toFixed(3)})`,
            loading: 'lazy', decoding: 'async',
          }, []),
        ]),
      ];
      if (caption) children.push(el('figcaption', { className: ['tikz__cap'] }, [text(`图 ${no}: `), ...textWithMath(caption)]));
      else children.push(el('figcaption', { className: ['tikz__cap'] }, [text(`图 ${no}`)]));
      parent.children[index] = el('figure', { className: ['tikz'] }, children);
    }
  };
}
