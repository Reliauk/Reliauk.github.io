// 开发期：以 /__fandol/<file> 向 dev server 提供未裁剪的中文字体——
//   *.otf          → fonts/fandol/（Fandol，文章页）
//   wenkai-<w>.woff2 → @fontsource/lxgw-wenkai 的完整字体（外壳页）
// 构建产物中这些地址由 scripts/subset-fonts.mjs 替换为按页裁剪的 woff2 子集（HANDOFF §5.3）。
import fs from 'node:fs';
import path from 'node:path';

const WENKAI = { 400: 500, 700: 700 }; // 我们的字重 → fontsource 文件名中的字重

export default function fandolDev() {
  return {
    name: 'fandol-dev',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const m = req.url && req.url.match(/\/__fandol\/([\w.-]+)$/);
          if (!m) return next();
          let file, type;
          const wk = m[1].match(/^wenkai-(400|700)\.woff2$/);
          if (wk) {
            file = path.resolve(`node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-${WENKAI[wk[1]]}-normal.woff2`);
            type = 'font/woff2';
          } else if (m[1].endsWith('.otf')) {
            file = path.resolve('fonts/fandol', m[1]);
            type = 'font/otf';
          }
          if (!file || !fs.existsSync(file)) return next();
          res.setHeader('Content-Type', type);
          fs.createReadStream(file).pipe(res);
        });
      },
    },
  };
}
