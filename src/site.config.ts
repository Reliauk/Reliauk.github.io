// 全站配置。HANDOFF §7 中待作者确认的事项全部集中在这里。站点结构由 src/content/ 的目录决定（见 src/lib/docs.ts）。
// 标记 TODO(§7) 的都是占位值。

export const site = {
  /** 站名：<title> 后缀（"AtCoder · Urd"） */
  name: 'Urd',
  /** 完整站名：首页的标题与 <title>，也是各页路径的第一项 */
  title: "Urd's Blog",
  /** 是否默认在路径下方显示日期（只对写了 date 的文档有效）；单篇可用 frontmatter `showDate` 覆盖 */
  showDate: false,
  /** 目录页是否默认在正文之后自动生成"目录"；单页可用 index.md 的 frontmatter `toc` 覆盖。首页缺少 index.md 时总是显示目录 */
  toc: false,
  /** 文章章节标题左侧是否显示编号（1 题意、2.1 贡献法）；单篇可用 frontmatter `numberSections` 覆盖 */
  numberSections: true,

  /**
   * 部署地址：用户页仓库 Reliauk/Reliauk.github.io（2026-11-30 作者确定）。GitHub Actions 部署时会自动用 Pages 的实际地址覆盖这两项
   * （见 astro.config.mjs 与 .github/workflows/deploy.yml），这里只影响本地构建。
   * 用户页仓库 <user>.github.io：site = 'https://<user>.github.io'，base = '/'
   * 项目仓库 <repo>：site = 'https://<user>.github.io'，base = '/<repo>'
   * 自定义域名：site = 'https://example.com'，base = '/'
   */
  url: 'https://reliauk.github.io',
  base: '/',

};
