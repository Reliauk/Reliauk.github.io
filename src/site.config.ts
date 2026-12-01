// 全站配置。HANDOFF §7 中待作者确认的事项全部集中在这里（以及 src/data/categories.yaml）。
// 标记 TODO(§7) 的都是占位值。

export const site = {
  /** 站名：首页大标题 `Urd.`、各页左上角 `Urd.`、面包屑首项、<title> 后缀 */
  name: 'Urd',
  /** 完整站名：首页 <title> */
  title: "Urd's Blog",
  /** 文章默认作者（显示在文章标题下方）；单篇可用 frontmatter `author` 覆盖 */
  author: 'Urd',
  /** 文章页是否默认在作者下方显示日期；单篇可用 frontmatter `showDate` 覆盖 */
  showDate: false,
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
