// 开发期：把 fonts/fandol/*.otf 以 /__fandol/<file> 提供给 dev server。
// 构建产物中这些地址由 scripts/subset-fonts.mjs 替换为按页裁剪的 woff2 子集（HANDOFF §5.3）。
import fs from 'node:fs';
import path from 'node:path';

export default function fandolDev() {
  return {
    name: 'fandol-dev',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const m = req.url && req.url.match(/\/__fandol\/([\w.-]+\.otf)$/);
          if (!m) return next();
          const file = path.resolve('fonts/fandol', m[1]);
          if (!fs.existsSync(file)) return next();
          res.setHeader('Content-Type', 'font/otf');
          fs.createReadStream(file).pipe(res);
        });
      },
    },
  };
}
