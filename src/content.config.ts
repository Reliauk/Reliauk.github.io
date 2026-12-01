import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { load as loadYaml } from 'js-yaml';

// 分类标识：大写字母开头，可含数字与连字符（如 DS、SEGT、ABC-2）；页面显示原样，网址用小写 /<一级>/<二级>/
const code = z.string().regex(/^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*$/, '分类标识只能用大写字母、数字和连字符，且以字母开头');

// 可省略的文字字段：不写、或写了键但留空（YAML 读作 null）都当作空字符串
const optText = z.string().nullish().transform((v) => v ?? '');

const categories = defineCollection({
  loader: file('src/data/categories.yaml', {
    parser: (text) =>
      // index 记录书写顺序：file() loader 返回时会按 id 重新排序
      ((loadYaml(text) as any[] | null) ?? []).map((c, index) => ({ id: c.code, index, ...c })), // 文件全是注释时读作 null
  }),
  schema: z.object({
    index: z.number(),
    code,
    name: z.string(),
    en: optText, // 英文名，目前页面未显示
    desc: optText,
    children: z
      .array(z.object({ code, name: z.string(), en: optText, desc: optText }))
      .nullish()
      .transform((v) => v ?? []), // children: 留空同样视为没有二级分类
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: 'src/content/posts' }),
  schema: z.object({
    /** 文章编号：可自定义。数字显示为 3 位补零（25 → No. 025）；也可写字母数字标识（如 CF1234A、SEGT-1）。
     *  网址为编号的小写形式：/posts/025/、/posts/cf1234a/。全站唯一（不区分大小写）。 */
    no: z.union([
      z.number().int().positive(),
      z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, '文章编号只能用字母、数字和连字符，且以字母或数字开头'),
    ]),
    title: z.string(),
    category: code, // 必须是二级分类（构建时校验）
    date: z.coerce.date(),
    abstract: z.string().optional(),
    /** 分类页中的显示顺序：数字小的在前；不填的排在所有填了的之后，再按日期从新到旧 */
    order: z.number().optional(),
    author: z.string().optional(),
    /** 是否在标题下显示日期（ctex \today 格式）；不填则用 site.config.ts 的 showDate */
    showDate: z.boolean().optional(),
    /** 章节标题是否编号；不填则用 site.config.ts 的 numberSections */
    numberSections: z.boolean().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { categories, posts };
