// 新建文档和构建站点共用同一套规则。文件路径就是网址，统一使用小写。
const SEG = /^[a-z0-9][a-z0-9-]*$/;
const RESERVED = ['cover', 'tikz', 'fonts', '_astro', '__fandol'];
// 相对于 src/content/ 的顶层私稿目录。与 .gitignore 保持一致。
export const PRIVATE_DIR = 'private';

export function docPathError(p: string, isDir: boolean) {
  if (p !== p.toLowerCase()) return `文档路径必须全小写，请改为 ${p.toLowerCase()}`;
  const parts = p.split('/');
  const top = parts[0];
  if (p === '404') return '路径 /404/ 已用于站点的错误页面，请换一个';
  if (RESERVED.includes(top)) return `顶层名称 ${top} 与站点目录 /${top}/ 冲突，请换一个`;
  if (!isDir && p === PRIVATE_DIR) return `请把私人文章放在 ${PRIVATE_DIR}/ 目录下，例如 ${PRIVATE_DIR}/notes`;

  // 逐级检查，包含没有 index.md 的中间目录。
  for (const s of parts) {
    if (!SEG.test(s)) return `路径中的"${s}"不合法（只能用小写英文字母、数字和连字符，且不能以连字符开头）`;
  }
}
