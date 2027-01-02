#!/usr/bin/env node
// npm run tikz:prune：删掉 public/tikz/ 中已经没有任何文章用到的 SVG（改过的图会留下旧版本）。
// 按 src/content/**/*.md 里现有的 ```tikz 代码块重新计算缓存名，不在其中的文件即为无用。
// 普通草稿里的图也算"在用"。private/ 的图有独立的本地缓存。
import fs from 'node:fs';
import path from 'node:path';
import { tikzHash } from '../src/plugins/rehype-tikz.mjs';
import { PRIVATE_DIR } from '../src/lib/doc-path.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const POSTS = path.join(ROOT, 'src/content');
const CACHE = path.join(ROOT, 'public/tikz');
if (!fs.existsSync(CACHE)) { console.log('public/tikz/ 不存在，无需清理'); process.exit(0); }

const walk = (d) => fs.readdirSync(d, { withFileTypes: true })
  .filter((e) => d !== POSTS || e.name.toLowerCase() !== PRIVATE_DIR)
  .flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []);
const used = new Set();
for (const f of walk(POSTS)) {
  const md = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  // 与 Markdown 解析一致：围栏内的代码（去掉末尾换行）
  for (const m of md.matchAll(/^(`{3,}|~{3,})tikz\b[^\n]*\n([\s\S]*?)\n?^\1[ \t]*$/gm)) used.add(tikzHash(m[2].replace(/\n$/, '')));
}
const stale = fs.readdirSync(CACHE).filter((f) => f.endsWith('.svg') && !used.has(f.slice(0, -4)));
for (const f of stale) fs.rmSync(path.join(CACHE, f));
console.log(`TikZ 缓存：在用 ${used.size} 个，删除 ${stale.length} 个无用文件${stale.length ? '：\n  ' + stale.join('\n  ') : ''}`);
