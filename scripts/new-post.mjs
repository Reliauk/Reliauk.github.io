#!/usr/bin/env node
// 新建文章：npm run new
//
//   npm run new                              逐项询问分类与标题
//   npm run new -- STACK "所有子区间最小值之和"   编号自动取"现有最大数字编号 + 1"
//   npm run new -- STACK "某场比赛 A 题" CF1234A  自定义编号（字母、数字、连字符）
//
// 生成 src/content/posts/<编号>.md，带好 frontmatter 和题解常用的章节骨架。
// 新文章默认 draft: true：本地 npm run dev 能看到，构建发布时不会出现；写完删掉这一行即可发布。
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { load } from 'js-yaml';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const POSTS = path.join(ROOT, 'src/content/posts');
const CATS = path.join(ROOT, 'src/data/categories.yaml');

const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

// 二级分类（文章只能放在二级分类下）
const tree = load(fs.readFileSync(CATS, 'utf8'));
const subs = (tree ?? []).flatMap((top) => (top.children ?? []).map((c) => ({ ...c, top })));
if (!subs.length) fail('还没有任何二级分类：先在 src/data/categories.yaml 里定义分类（文件里有写法示例）');
const listSubs = () => subs.map((c) => `  ${c.top.code}.${c.code}  ${c.top.name} / ${c.name}`).join('\n');

// 现有文章编号（frontmatter 的 no 字段）
const existing = fs
  .readdirSync(POSTS)
  .filter((f) => f.endsWith('.md'))
  .map((f) => fs.readFileSync(path.join(POSTS, f), 'utf8').match(/^no:\s*["']?([^"'\n]+?)["']?\s*$/m)?.[1])
  .filter(Boolean);
const taken = new Set(existing.map((n) => n.toLowerCase()));
const nextNo = Math.max(0, ...existing.filter((n) => /^\d+$/.test(n)).map(Number)) + 1;

let [catArg, title, noArg] = process.argv.slice(2);

if (!catArg || !title) {
  if (!process.stdin.isTTY) fail('用法：npm run new -- <二级分类> <标题> [编号]');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  if (!catArg) {
    console.log(`可选的二级分类：\n${listSubs()}`);
    catArg = (await rl.question('分类标识（如 STACK）：')).trim();
  }
  if (!title) title = (await rl.question('标题：')).trim();
  if (!noArg) noArg = (await rl.question(`编号（回车使用 ${String(nextNo).padStart(3, '0')}）：`)).trim();
  rl.close();
}

// 分类：不区分大小写，也接受 DS.STACK 的写法
const code = catArg.toUpperCase().split('.').pop();
const cat = subs.find((c) => c.code === code);
if (!cat) {
  const top = (tree ?? []).find((t) => t.code === code);
  fail(top
    ? `${code} 是一级分类，文章必须放在二级分类下。可选：\n${listSubs()}`
    : `找不到二级分类 ${catArg}。可选：\n${listSubs()}`);
}
if (!title) fail('标题不能为空');

// 编号：默认自动递增；自定义编号只能含字母、数字、连字符
let no = noArg || String(nextNo);
if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(no)) fail(`编号 ${no} 不合法：只能含字母、数字、连字符，且不能以连字符开头`);
if (/^\d+$/.test(no)) no = String(Number(no));
if (taken.has(no.toLowerCase())) fail(`编号 ${no} 已被占用`);

const display = /^\d+$/.test(no) ? no.padStart(3, '0') : no;
const file = path.join(POSTS, `${display.toLowerCase()}.md`);
if (fs.existsSync(file)) fail(`文件已存在：${path.relative(ROOT, file)}`);

const today = new Date();
const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join('-');
const yamlStr = (s) => (/^[\w一-鿿]/.test(s) && !/[:#"'\[\]{}]|\s$/.test(s) ? s : JSON.stringify(s));

const content = `---
no: ${/^\d+$/.test(no) ? no : yamlStr(no)}
title: ${yamlStr(title)}
category: ${cat.code}
date: ${date}
draft: true  # 写完删掉这一行即可发布（草稿只在 npm run dev 中可见）
abstract: >-
  一两句话的摘要，显示在标题下方，也用作网页描述。不需要可以删掉 abstract 这两行。
# order: 1        # 在分类页中的位置，数字小的在前；不填则排在有 order 的文章之后、按日期从新到旧
# showDate: true  # 在作者下方显示日期
# author: 某某     # 作者名，默认用 site.config.ts 的 author
# numberSections: false  # 章节标题不编号（默认编号，可在 site.config.ts 改全站默认）
---

## 题意

## 思路

## 实现

\`\`\`cpp title="C++ 实现"

\`\`\`

## 复杂度
`;

fs.writeFileSync(file, content);
console.log(`✓ 已创建 ${path.relative(ROOT, file)}
  分类：${cat.top.code}.${cat.code}（${cat.top.name} / ${cat.name}）
  网址：/posts/${display.toLowerCase()}/
  当前是草稿：npm run dev 中可见，写完删掉 frontmatter 里的 draft 一行即可发布。`);
