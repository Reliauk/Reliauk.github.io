import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

export interface Cat {
  /** 分类标识（如 DS、SEGT）：页面上显示，网址用小写 */
  code: string;
  name: string;
  en: string;
  desc: string;
  parent?: Cat;
  children: Cat[];
  /** 直接属于本分类的文章 + 子分类的文章 */
  posts: Post[];
}

export interface SiteData {
  tree: Cat[];
  byCode: Map<string, Cat>;
  posts: Post[]; // 全部已发布文章，日期倒序
}

let cache: Promise<SiteData> | undefined;

const byDateDesc = (a: Post, b: Post) =>
  b.data.date.getTime() - a.data.date.getTime() || postNo(b).localeCompare(postNo(a), 'en', { numeric: true });

async function load(): Promise<SiteData> {
  const raw = (await getCollection('categories')).map((e) => e.data).sort((a, b) => a.index - b.index);
  const posts = (await getCollection('posts', (p) => import.meta.env.DEV || !p.data.draft)).sort(byDateDesc);

  const byCode = new Map<string, Cat>();
  const add = (c: Cat) => {
    if (byCode.has(c.code)) throw new Error(`分类标识 ${c.code} 重复（标识需全站唯一）`);
    byCode.set(c.code, c);
  };
  // 一级分类标识直接做网址第一段（/ds/segt/），不能与站点自身的顶层目录重名
  const RESERVED = ['POSTS', 'FONTS', 'COVER'];
  // 顺序即 categories.yaml 中的书写顺序
  const tree: Cat[] = raw.map((r) => {
    if (RESERVED.includes(r.code)) throw new Error(`一级分类标识 ${r.code} 与站点目录 /${r.code.toLowerCase()}/ 冲突，请换一个`);
    const cat: Cat = { code: r.code, name: r.name, en: r.en, desc: r.desc, children: [], posts: [] };
    add(cat);
    cat.children = r.children.map((c) => {
      const child: Cat = { ...c, parent: cat, children: [], posts: [] };
      add(child);
      return child;
    });
    return cat;
  });

  const nos = new Set<string>();
  for (const p of posts) {
    const key = postNo(p).toLowerCase();
    if (nos.has(key)) throw new Error(`文章编号 No. ${postNo(p)} 重复（编号不区分大小写，需全站唯一）`);
    nos.add(key);
    const cat = byCode.get(p.data.category);
    if (!cat) throw new Error(`文章 ${p.id} 的分类 ${p.data.category} 不在 categories.yaml 中`);
    if (!cat.parent) {
      const kids = cat.children.map((c) => c.code).join('、') || '（该一级分类下还没有二级分类，请先在 categories.yaml 中添加）';
      throw new Error(`文章 ${p.id} 必须属于二级分类，不能直接放在一级分类 ${cat.code} 下；可选：${kids}`);
    }
    cat.posts.push(p);
    if (cat.parent) cat.parent.posts.push(p);
  }
  for (const c of byCode.values()) c.posts.sort(byCustomOrder);
  return { tree, byCode, posts };
}

export const getSiteData = () => (cache ??= load());

export const pad3 = (n: number) => String(n).padStart(3, '0');
/** 文章编号的显示形式：数字补零到 3 位，自定义标识原样 */
export const postNo = (p: Post) => (typeof p.data.no === 'number' ? pad3(p.data.no) : p.data.no);
/** ctex \today：2026 年 11 月 28 日（数字两侧 xeCJK 间距 U+2005） */
export const ctexDate = (d: Date) =>
  `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;
export const mmdd = (d: Date) =>
  `${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;

/** 分类页的自定义顺序：frontmatter `order` 小的在前；没填的排在后面，再按日期从新到旧 */
export function byCustomOrder(a: Post, b: Post) {
  const oa = a.data.order ?? Infinity;
  const ob = b.data.order ?? Infinity;
  if (oa !== ob) return oa < ob ? -1 : 1;
  return byDateDesc(a, b);
}

/** 所有分类按目录顺序展开（一级、其子级、下一个一级……），用于"下一展厅" */
export const flatCats = (data: SiteData) => data.tree.flatMap((c) => [c, ...c.children]);
