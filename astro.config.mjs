// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import { site } from './src/site.config.ts';
import remarkCtex from './src/plugins/remark-ctex.mjs';
import rehypeCtexBlocks from './src/plugins/rehype-ctex-blocks.mjs';
import rehypeCtexMath from './src/plugins/rehype-ctex-math.mjs';
import rehypeCtexStructure from './src/plugins/rehype-ctex-structure.mjs';
import rehypeCjk from './src/plugins/rehype-cjk.mjs';
import rehypeTikz from './src/plugins/rehype-tikz.mjs';
import fandolDev from './src/integrations/fandol-dev.mjs';

// CI（GitHub Actions）里由 actions/configure-pages 的输出注入，自动适配用户页 / 项目仓库 / 自定义域名；
// 本地构建回退到 site.config.ts。
const SITE = process.env.SITE_ORIGIN || site.url;
const BASE = process.env.SITE_BASE_PATH || site.base || '/';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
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
