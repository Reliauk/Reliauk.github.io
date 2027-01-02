import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PRIVATE_DIR } from './lib/doc-path';

// 和 .gitignore 一样，排除私稿目录的所有大小写写法，避免旧目录意外发布。
const privateGlob = Array.from(PRIVATE_DIR, (c) => `[${c.toUpperCase()}${c}]`).join('');

// "一切皆文章"（2026-12-03 作者定）：src/content/ 的目录结构就是站点结构，网址即路径。
//   src/content/index.md             首页（可省略）
//   src/content/cp/index.md          /cp/        （目录页：写 toc: true 则在正文之后接本目录的"目录"）
//   src/content/cp/at/agc079.md      /cp/at/agc079/
// 没有 index.md 的子目录只保留层级，不生成页面或链接。首页始终生成。详见 src/lib/docs.ts。
const docs = defineCollection({
  loader: {
    name: 'blog-docs',
    load(ctx) {
      // 只有开发服务器提供 watcher。即使 NODE_ENV=development，构建也不读取私稿。
      return glob({
        pattern: ctx.watcher ? '**/*.md' : ['**/*.md', `!${privateGlob}/**`],
        base: 'src/content',
        // 保留原始拼写，让路径检查能指出大写文件名，避免同名文档被静默覆盖。
        generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\.md$/, ''),
      }).load(ctx);
    },
  },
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
