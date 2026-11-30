// 所有内部链接都经由这里，兼容项目仓库的 base 路径。
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const url = (path = '') => BASE + path.replace(/^\//, '');
/** 二级分类页：/<一级标识>/<二级标识>/（小写），如 /ds/segt/ */
export const catUrl = (cat: { code: string; parent?: { code: string } }) =>
  url(`${cat.parent ? cat.parent.code.toLowerCase() + '/' : ''}${cat.code.toLowerCase()}/`);
/** 参数为文章编号的显示形式（见 postNo），网址用小写 */
export const postUrl = (no: string) => url(`posts/${no.toLowerCase()}/`);
