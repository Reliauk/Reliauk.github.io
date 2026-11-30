// 插件共用的小工具：CJK 字符分类、KaTeX 渲染、hast 辅助函数。
import katex from 'katex';
import { fromHtml } from 'hast-util-from-html';

// ctexart 五号字换算：1bp = 18/10.5 px
export const BP = 18 / 10.5;
export const px = (bp) => +(bp * BP).toFixed(1);

/** CJK 表意文字（xeCJK 的 CJK 类，只含汉字，不含标点）——按码位判断 */
export function isIdeograph(cp) {
  return (
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0x20000 && cp <= 0x2ebef) ||
    (cp >= 0x30000 && cp <= 0x323af)
  );
}
/** 中文标点与全角符号 */
export function isCjkPunct(cp) {
  return (cp >= 0x3000 && cp <= 0x303f) || (cp >= 0xff00 && cp <= 0xffef) || cp === 0x2014 || cp === 0x2026 || cp === 0x201c || cp === 0x201d || cp === 0x2018 || cp === 0x2019 || cp === 0x00b7;
}
export const isLatinAlnum = (cp) =>
  (cp >= 0x30 && cp <= 0x39) || (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a);
export const hasCjk = (s) => {
  for (const ch of s) if (isIdeograph(ch.codePointAt(0))) return true;
  return false;
};

const strict = (code) => (code === 'unicodeTextInMathMode' || code === 'unknownSymbol' ? 'ignore' : 'warn');

/** KaTeX → hast 节点（构建时渲染，output: 'html'） */
export function renderMath(tex, displayMode = false) {
  const html = katex.renderToString(tex, { output: 'html', displayMode, throwOnError: true, strict });
  const root = fromHtml(html, { fragment: true });
  return root.children.length === 1 ? root.children[0] : { type: 'element', tagName: 'span', properties: {}, children: root.children };
}

/** 把含 `$...$` 的纯文本切成 [文本 | 公式] 的 hast 节点数组 */
export function textWithMath(s, mapText = (t) => [{ type: 'text', value: t }]) {
  const out = [];
  const re = /\$([^$]+)\$/g;
  let last = 0;
  let m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(...mapText(s.slice(last, m.index)));
    out.push(renderMath(m[1]));
    last = re.lastIndex;
  }
  if (last < s.length) out.push(...mapText(s.slice(last)));
  return out;
}

export const hasClass = (node, cls) => {
  const c = node?.properties?.className;
  return Array.isArray(c) ? c.includes(cls) : typeof c === 'string' && c.split(/\s+/).includes(cls);
};
export const addClass = (node, ...cls) => {
  node.properties ??= {};
  const c = node.properties.className;
  node.properties.className = [...(Array.isArray(c) ? c : c ? String(c).split(/\s+/) : []), ...cls];
};
export const el = (tagName, props, children = []) => ({
  type: 'element',
  tagName,
  properties: props ?? {},
  children: Array.isArray(children) ? children : [children],
});
export const text = (value) => ({ type: 'text', value });

/** 解析代码块 meta：title="..." */
export function parseMeta(meta = '') {
  const out = {};
  const re = /(\w+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g;
  let m;
  while ((m = re.exec(meta))) out[m[1]] = m[2] ?? m[3] ?? m[4];
  return out;
}
