// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import { site } from './src/site.config.ts';
import remarkCtex from './src/plugins/remark-ctex.mjs';
import rehypeCtexBlocks from './src/plugins/rehype-ctex-blocks.mjs';
import rehypeCtexMath from './src/plugins/rehype-ctex-math.mjs';
import rehypeCjk from './src/plugins/rehype-cjk.mjs';
import fandolDev from './src/integrations/fandol-dev.mjs';

// 随 Astro 配置一起刷新链接和图片插件，避免开发服务器沿用旧路径和公开缓存规则。
const reload = new URL(import.meta.url).search;
const { default: rehypeCtexStructure } = await import('./src/plugins/rehype-ctex-structure.mjs' + reload);
const { default: rehypeTikz } = await import('./src/plugins/rehype-tikz.mjs' + reload);

// CI（GitHub Actions）里由 actions/configure-pages 的输出注入，自动适配用户页 / 项目仓库 / 自定义域名；
// 本地构建回退到 site.config.ts。
const SITE = process.env.SITE_ORIGIN || site.url;
const BASE = process.env.SITE_BASE_PATH || site.base || '/';

export default defineConfig({
  site: SITE,
  base: BASE,
  // 让无尾斜杠的错链也能进入自定义 404。生成的文档链接仍以 / 结尾。
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  integrations: [fandolDev()],
  markdown: {
    syntaxHighlight: false,
    processor: unified({
      smartypants: false, // 引号由 rehype-cjk 处理
      gfm: true, // 脚注
      remarkPlugins: [remarkMath, remarkDirective, remarkCtex],
      // 顺序有依赖：TikZ 图 → 代码块 → 公式（收集公式标签）→ 结构（编号、引用）→ 中文引号与间距
      rehypePlugins: [[rehypeTikz, { base: BASE }], rehypeCtexBlocks, rehypeCtexMath, [rehypeCtexStructure, { numberSections: site.numberSections }], rehypeCjk],
    }),
  },
});
