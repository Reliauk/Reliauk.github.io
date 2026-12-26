// 站点结构：src/content/ 下的每个 .md 是一篇文档。
//   - 文章：cp/at/agc079.md → 路径 cp/at/agc079，网址 /cp/at/agc079/
//   - 子目录：有 index.md 才生成页面，否则只在路径和目录中保留层级。
//   - 首页：路径 ''，没有 src/content/index.md 时自动列出目录。
import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../site.config';
import { docPathError } from './doc-path';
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
  pages: Doc[];
  byPath: Map<string, Doc>;
}

// 首页始终存在。其余节点只有在当前构建中有对应的 Markdown 时才有页面和链接。
const hasPage = (d: Doc) => d.path === '' || d.entry !== undefined;

const segName = (p: string) => p.split('/').pop()!;
const parentOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
const fileDirConflict = (p: string) =>
  new Error(`src/content/${p}.md 与目录 src/content/${p}/ 同名：请把文章改名，或写成 ${p}/index.md`);

let cache: Promise<Docs> | undefined;

async function load(): Promise<Docs> {
  const entries = await getCollection('docs', (e) => import.meta.env.DEV || !e.data.draft);
  const byPath = new Map<string, Doc>();
  const spellings = new Map<string, string>();

  const dir = (p: string): Doc => {
    let d = byPath.get(p);
    if (d && !d.isDir) throw fileDirConflict(p);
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
    const rel = e.id;
    const isIndex = rel === 'index' || rel.endsWith('/index');
    const p = isIndex ? parentOf(rel) : rel;
    const error = p && docPathError(p, spellings);
    if (error) throw new Error(`src/content/${rel}.md：${error}`);

    if (isIndex) {
      const d = dir(p);
      if (d.entry) throw new Error(`路径 /${p}/ 重复`);
      d.entry = e;
      if (e.data.title) d.title = e.data.title;
    } else {
      if (byPath.has(p)) throw fileDirConflict(p);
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

  return { root, pages: [...byPath.values()].filter(hasPage), byPath };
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

export const docUrl = (d: Doc) => hasPage(d) ? url(d.path ? `${d.path}/` : '') : undefined;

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
