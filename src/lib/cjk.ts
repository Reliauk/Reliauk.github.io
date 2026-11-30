// 纯文本版的 xeCJK 间距（用于标题等不经过 Markdown 管线的字符串），同 gen-article.js 的 glue()。
const CJK = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff';
const LAT = 'A-Za-z0-9';

export const glueText = (s: string) =>
  s
    .replace(new RegExp(`([${CJK}]) +(?=[${LAT}])`, 'g'), '$1')
    .replace(new RegExp(`([${LAT}]) +(?=[${CJK}])`, 'g'), '$1')
    .replace(new RegExp(`([${CJK}])(?=[${LAT}])`, 'g'), '$1 ')
    .replace(new RegExp(`([${LAT}])(?=[${CJK}])`, 'g'), '$1 ');

/** 纯文本中的直双引号按出现顺序换成中文引号“”（同 rehype-cjk 对正文的处理），用于网页描述等不经过 Markdown 管线的字符串。 */
export const cnQuotes = (s: string) => {
  let open = true;
  return s.replace(/"/g, () => ((open = !open) ? '”' : '“'));
};
