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
