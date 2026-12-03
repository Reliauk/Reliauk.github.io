// 所有内部链接都经由这里，兼容项目仓库的 base 路径。
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const url = (path = '') => BASE + path.replace(/^\//, '');
