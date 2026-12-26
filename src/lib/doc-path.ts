// 新建文档和构建站点共用同一套网址规则。只有检查冲突时才忽略大小写。
const SEG = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
const RESERVED = ['cover', 'tikz', 'fonts', '_astro', '__fandol'];

export function docPathError(p: string, spellings: Map<string, string>) {
  const parts = p.split('/');
  const top = parts[0].toLowerCase();
  if (RESERVED.includes(top)) return `顶层名称 ${parts[0]} 与站点目录 /${top}/ 冲突，请换一个`;

  // 逐级检查，包含没有 index.md 的中间目录。
  let prefix = '';
  for (const s of parts) {
    if (!SEG.test(s)) return `路径中的"${s}"不合法（只能用英文字母、数字和连字符，且不能以连字符开头）`;
    prefix = prefix ? `${prefix}/${s}` : s;
    const key = prefix.toLowerCase();
    const existing = spellings.get(key);
    if (existing && existing !== prefix) return `路径 /${prefix}/ 与 /${existing}/ 仅大小写不同，请统一写法`;
    spellings.set(key, prefix);
  }
}
