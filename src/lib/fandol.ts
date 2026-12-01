// Fandol 字体的开发期 @font-face：直接引用 OTF（由 src/integrations/fandol-dev.mjs 提供）。
// 构建后 scripts/subset-fonts.mjs 会把页面里的 <style data-fandol> 整块替换为本页的 woff2 子集（HANDOFF §5.3）。
// 文章页与外壳页（首页 / 分类页）共用。
import { url } from './url';

const B = url('__fandol/');
export const fandolCss = `
@font-face{font-family:'Fandol Song';src:url(${B}FandolSong-Regular.otf) format('opentype');font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:'Fandol Song';src:url(${B}FandolSong-Bold.otf) format('opentype');font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:'Fandol Kai';src:url(${B}FandolKai-Regular.otf) format('opentype');font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:'Fandol Kai';src:url(${B}FandolKai-Regular.otf) format('opentype');font-weight:400;font-style:italic;font-display:swap}`;

// 外壳页（首页 / 分类页）的中文：LXGW WenKai（霞鹜文楷，OFL，2026-12-01 作者选定）。
// @fontsource/lxgw-wenkai 是完整字体（每个字重 7–9 MB），同样只在开发期整体引用，构建后按页裁剪。
// 400 = 包内的 500 号文件（实为 Regular），700 = Bold。
export const wenkaiCss = `
@font-face{font-family:'LXGW WenKai';src:url(${B}wenkai-400.woff2) format('woff2');font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:'LXGW WenKai';src:url(${B}wenkai-700.woff2) format('woff2');font-weight:700;font-style:normal;font-display:swap}`;
