import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// "一切皆文章"（2026-12-03 作者定）：src/content/ 的目录结构就是站点结构，网址即路径。
//   src/content/index.md             首页（可省略）
//   src/content/cp/index.md          /cp/        （目录页：写 toc: true 则在正文之后接本目录的"目录"）
//   src/content/cp/at/agc079.md      /cp/at/agc079/
// 没有 index.md 的子目录只保留层级，不生成页面或链接。首页始终生成。详见 src/lib/docs.ts。
const docs = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: 'src/content',
    // 默认生成的 ID 会转成小写。保留相对路径，让建树时能识别仅大小写不同的文件。
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\.md$/, ''),
  }),
  schema: z.object({
    /** 标题；文章必填，目录页（index.md）不填则用目录名，首页不填则用站点完整名 */
    title: z.string().optional(),
    /** 日期：决定同一目录下的默认顺序（新的在前）；showDate 打开时显示在标题下方 */
    date: z.coerce.date().optional(),
    abstract: z.string().optional(),
    /** 在上级目录中的顺序：数字小的在前；不填的排在后面（目录在文章之前，再按日期从新到旧、标题） */
    order: z.number().optional(),
    /** 是否在标题下显示日期（ctex \today 格式）；不填则用 site.config.ts 的 showDate */
    showDate: z.boolean().optional(),
    /** 章节标题是否编号；不填则用 site.config.ts 的 numberSections */
    numberSections: z.boolean().optional(),
    /** 目录页（index.md）是否在正文之后自动生成本目录的"目录"；不填则用 site.config.ts 的 toc。对文章无效 */
    toc: z.boolean().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { docs };
