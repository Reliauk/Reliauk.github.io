// 站点结构：src/content/ 下的每个 .md 是一篇文档，目录也是文档（"一切皆文章"，2026-12-03 作者定）。
//   - 文章：cp/at/agc079.md → 路径 cp/at/agc079，网址 /cp/at/agc079/
//   - 目录：cp/at/ → 路径 cp/at；内容来自 cp/at/index.md（可省略），页面正文之后自动接本目录的"目录"
//   - 首页：路径 ''，内容来自 src/content/index.md（可省略）
// 页面上不再有显式的分类体系：标题下方原作者行显示从首页到上一级的路径，每一级都可点。
import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../site.config';
import { url } from './url';

export type Entry = CollectionEntry<'docs'>;

export interface Doc {
  /** '' 为首页；其余如 'cp'、'cp/at'、'cp/at/agc079' */
  path: string;
  title: string;
  isDir: boolean;
  /** 对应的 Markdown；没有 index.md 的目录为 undefined */
  entry?: Entry;
  parent?: Doc;
  children: Doc[];
  /** 本目录下（含子目录）的文章数；文章自身为 1 */
  count: number;
}

export interface Docs {
  root: Doc;
  all: Doc[];
  byPath: Map<string, Doc>;
}

// 网址的每一段：小写字母、数字、连字符（文件名与目录名即网址）
const SEG = /^[a-z0-9][a-z0-9-]*$/;
// 不能与站点自身的顶层目录重名
const RESERVED = ['cover', 'tikz', 'fonts', '_astro', '__fandol'];

const segName = (p: string) => p.split('/').pop()!;
const parentOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');

let cache: Promise<Docs> | undefined;

async function load(): Promise<Docs> {
  const entries = await getCollection('docs', (e) => import.meta.env.DEV || !e.data.draft);
  const byPath = new Map<string, Doc>();

  const dir = (p: string): Doc => {
    let d = byPath.get(p);
    if (!d) {
      d = { path: p, title: p ? segName(p) : site.title, isDir: true, children: [], count: 0 };
      byPath.set(p, d);
      if (p !== '') {
        const parent = dir(parentOf(p));
        d.parent = parent;
        parent.children.push(d);
      }
    }
    return d;
  };
  const root = dir('');

  for (const e of entries) {
    const rel = e.filePath!.replace(/\\/g, '/').replace(/^.*?src\/content\//, '').replace(/\.md$/, '');
    const isIndex = rel === 'index' || rel.endsWith('/index');
    const p = isIndex ? parentOf(rel) : rel;
    for (const s of p ? p.split('/') : []) {
      if (!SEG.test(s)) throw new Error(`src/content/${rel}.md：路径中的"${s}"不合法（网址只能用小写字母、数字和连字符，且不能以连字符开头）`);
    }
    if (p && RESERVED.includes(p.split('/')[0])) throw new Error(`src/content/${rel}.md：顶层名称 ${p.split('/')[0]} 与站点目录 /${p.split('/')[0]}/ 冲突，请换一个`);

    if (isIndex) {
      const d = dir(p);
      if (d.entry) throw new Error(`路径 /${p}/ 重复`);
      d.entry = e;
      if (e.data.title) d.title = e.data.title;
    } else {
      if (byPath.has(p)) throw new Error(`src/content/${rel}.md 与目录 src/content/${rel}/ 同名：请把文章改名，或写成 ${rel}/index.md`);
      if (!e.data.title) throw new Error(`src/content/${rel}.md 缺少 title`);
      const parent = dir(parentOf(p));
      const d: Doc = { path: p, title: e.data.title, isDir: false, entry: e, parent, children: [], count: 1 };
      byPath.set(p, d);
      parent.children.push(d);
    }
  }

  const finish = (d: Doc): number => {
    if (!d.isDir) return d.count;
    d.children.sort(byOrder);
    return (d.count = d.children.reduce((n, c) => n + finish(c), 0));
  };
  finish(root);

  return { root, all: [...byPath.values()], byPath };
}

export const getDocs = () => (cache ??= load());

/** 同一目录下的顺序：order 小的在前；没填的排在后面，目录在文章之前，再按日期从新到旧、标题 */
function byOrder(a: Doc, b: Doc) {
  const oa = a.entry?.data.order ?? Infinity;
  const ob = b.entry?.data.order ?? Infinity;
  if (oa !== ob) return oa < ob ? -1 : 1;
  if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
  const da = a.entry?.data.date?.getTime() ?? 0;
  const db = b.entry?.data.date?.getTime() ?? 0;
  if (da !== db) return db - da;
  return a.title.localeCompare(b.title, 'zh-CN');
}

export const docUrl = (d: Doc) => url(d.path ? `${d.path}/` : '');

/** 仅正文完整等于 [TBD] 的文章是公开占位；写入正文后，目录自动恢复链接。 */
export const isPending = (d: Doc) => !d.isDir && d.entry?.body?.trim() === '[TBD]';

/** 从首页到上一级的路径（不含自身） */
export function ancestors(d: Doc): Doc[] {
  const out: Doc[] = [];
  for (let p = d.parent; p; p = p.parent) out.unshift(p);
  return out;
}

/** 标题中的撇号用弯引号（Urd's → Urd’s，同 LaTeX 的 '） */
export const typoTitle = (s: string) => s.replace(/'/g, '’');

/** ctex \today：2026 年 11 月 28 日（数字两侧 xeCJK 间距 U+2005） */
export const ctexDate = (d: Date) =>
  `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;
