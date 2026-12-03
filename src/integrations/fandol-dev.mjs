// 开发期：以 /__fandol/<file>.otf 向 dev server 提供未裁剪的 Fandol 字体（fonts/fandol/）。
// 构建产物中这些地址由 scripts/subset-fonts.mjs 替换为按页裁剪的 woff2 子集（HANDOFF §5.3）。
import fs from 'node:fs';
import path from 'node:path';

export default function fandolDev() {
  return {
    name: 'fandol-dev',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const m = req.url && req.url.match(/\/__fandol\/([\w.-]+)$/);
          if (!m) return next();
          const file = m[1].endsWith('.otf') && path.resolve('fonts/fandol', m[1]);
          if (!file || !fs.existsSync(file)) return next();
          // 原始 OTF 每个 5–8 MB：不加缓存头时浏览器每次换页都重新下载、解析，字体先回退再替换，看起来"加载很慢"。
          // 这些文件不会变，按长期缓存发；文件若被替换，ETag（大小 + 修改时间）随之变化。
          const st = fs.statSync(file);
          const etag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`;
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          res.setHeader('ETag', etag);
          if (req.headers['if-none-match'] === etag) { res.statusCode = 304; return res.end(); }
          res.setHeader('Content-Type', 'font/otf');
          res.setHeader('Content-Length', st.size);
          fs.createReadStream(file).pipe(res);
        });
      },
    },
  };
}
