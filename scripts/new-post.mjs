#!/usr/bin/env node
// 新建文档：npm run new
//
//   npm run new                                   逐项询问路径与标题
//   npm run new -- cp/at/agc080 "AGC 080 题解"     新建文章 src/content/cp/at/agc080.md，网址 /cp/at/agc080/
//   npm run new -- cp/cf/ Codeforces              以 / 结尾：新建目录页 src/content/cp/cf/index.md，网址 /cp/cf/
//
// 路径即网址：英文字母保留大小写，也可用数字和连字符。上级目录不存在时会一并创建。
// 新文章默认 draft: true：本地 npm run dev 能看到，构建发布时不会出现；写完删掉这一行即可发布。
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { docPathError } from '../src/lib/doc-path.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CONTENT = path.join(ROOT, 'src/content');

const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

// 现有目录（供交互时参考）
const dirs = (d, rel = '') =>
  fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory())
    .flatMap((e) => [`${rel}${e.name}/`, ...dirs(path.join(d, e.name), `${rel}${e.name}/`)]);

let [pathArg, title] = process.argv.slice(2);

if (!pathArg || !title) {
  if (!process.stdin.isTTY) fail('用法：npm run new -- <路径> <标题>（路径以 / 结尾表示新建目录页）');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  if (!pathArg) {
    const existing = dirs(CONTENT);
    if (existing.length) console.log(`现有目录：\n${existing.map((d) => `  ${d}`).join('\n')}`);
    pathArg = (await rl.question('路径（如 cp/at/agc080；以 / 结尾表示新建目录页）：')).trim();
  }
  if (!title) title = (await rl.question('标题：')).trim();
  rl.close();
}

const isDir = pathArg.endsWith('/');
const p = pathArg.replace(/^\/+|\/+$/g, '').replace(/\.md$/, '');
if (!p) fail('路径不能为空');
const spellings = new Map();
if (fs.existsSync(CONTENT)) {
  for (const item of fs.readdirSync(CONTENT, { recursive: true, withFileTypes: true })) {
    if (!item.isDirectory() && (!item.name.endsWith('.md') || item.name === 'index.md')) continue;
    const name = item.isDirectory() ? item.name : item.name.slice(0, -3);
    const rel = path.relative(CONTENT, path.join(item.parentPath, name)).split(path.sep).join('/');
    spellings.set(rel.toLowerCase(), rel);
  }
}
const error = docPathError(p, spellings);
if (error) fail(error);
if (!title) fail('标题不能为空');

const file = path.join(CONTENT, isDir ? `${p}/index.md` : `${p}.md`);
if (fs.existsSync(file)) fail(`文件已存在：${path.relative(ROOT, file)}`);
if (!isDir && fs.existsSync(path.join(CONTENT, p))) fail(`已有同名目录 src/content/${p}/：文章请换个名字`);
if (isDir && fs.existsSync(path.join(CONTENT, `${p}.md`))) fail(`已有同名文章 src/content/${p}.md`);

const today = new Date();
const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join('-');
const yamlStr = (s) => (/^[\w一-鿿]/.test(s) && !/[:#"'\[\]{}]|\s$/.test(s) ? s : JSON.stringify(s));

const content = isDir
  ? `---
title: ${yamlStr(title)}
# abstract: 一两句话的简介，以"摘要"的形式显示在标题下方
toc: true  # 在正文之后自动列出本目录的内容；想自己写链接就删掉这一行
# order: 1  # 在上级目录中的位置，数字小的在前
---

<!-- 这里可以写一段介绍（可不写）。链接到本站其他页面直接写路径，如 [AGC 079](/cp/at/agc079/)。 -->
`
  : `---
title: ${yamlStr(title)}
date: ${date}
draft: true  # 写完删掉这一行即可发布（草稿只在 npm run dev 中可见）
abstract: >-
  一两句话的摘要，显示在标题下方，也用作网页描述。不需要可以删掉 abstract 这两行。
# order: 1        # 在所在目录中的位置，数字小的在前；不填则排在有 order 的之后、按日期从新到旧
# showDate: true  # 在路径下方显示日期
# numberSections: false  # 章节标题不编号（默认编号，可在 site.config.ts 改全站默认）
---

## 题意

## 思路

## 实现

\`\`\`cpp title="C++ 实现"

\`\`\`

## 复杂度
`;

const created = [];
for (let d = path.dirname(file); !fs.existsSync(d); d = path.dirname(d)) created.unshift(path.relative(CONTENT, d));
const extra = isDir ? created.slice(0, -1) : created; // 目录页自身所在的目录不算"额外新建"
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, content);
console.log(`✓ 已创建 ${path.relative(ROOT, file)}
  网址：/${p}/` + (isDir ? '' : `
  当前是草稿：npm run dev 中可见，写完删掉 frontmatter 里的 draft 一行即可发布。`) + (extra.length ? `
  新建了目录 ${extra.map((c) => c + '/').join('、')}。没有 index.md 的子目录只显示名称，不生成页面。可用 npm run new -- ${extra[0]}/ <标题> 创建目录页。` : ''));
