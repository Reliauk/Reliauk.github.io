// 代码块 → algorithm2e 风格伪代码 / listings 风格代码清单。
//  ```algorithm title="..."   [ruled, linesnumbered]，按缩进画竖线，$...$ 为公式，关键字加粗
//  ```cpp title="..."         frame=lines, numbers=left，标题"代码 n: ..."，关键字加粗、单色
import { visit, SKIP } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import { el, text, textWithMath, parseMeta, hasClass } from './util.mjs';
import { highlightLines } from './highlight.mjs';

const ALGO_KW = /\b(for|to|do|while|if|then|else|end|return|and|or|repeat|until|foreach|in|not)\b/g;

const LANG_KW = {
  cpp: 'alignas alignof and asm auto bool break case catch char class const constexpr const_cast continue decltype default define delete do double dynamic_cast else enum explicit extern false float for friend goto if ifdef ifndef endif include inline int long mutable namespace new noexcept not nullptr operator or pragma private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this throw true try typedef typeid typename union unsigned using virtual void volatile while',
  c: 'auto break case char const continue default define do double else enum extern float for goto if include inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while',
  python: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield',
  java: 'abstract boolean break byte case catch char class continue default do double else extends final finally float for if implements import instanceof int interface long new package private protected public return short static super switch this throw throws try void while',
  rust: 'as break const continue crate else enum false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
};
LANG_KW['c++'] = LANG_KW.cpp;
LANG_KW.py = LANG_KW.python;

const kwRegex = (lang) => {
  const words = LANG_KW[lang];
  return words ? new RegExp(`\\b(${words.split(' ').join('|')})\\b`, 'g') : null;
};

/** 在纯文本中把关键字包成 <b> */
function boldKeywords(s, re) {
  if (!re) return [text(s)];
  const out = [];
  let last = 0;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(text(s.slice(last, m.index)));
    out.push(el('b', {}, [text(m[1])]));
    last = re.lastIndex;
  }
  if (last < s.length) out.push(text(s.slice(last)));
  return out;
}

function langOf(code) {
  const c = code.properties?.className;
  const list = Array.isArray(c) ? c : [];
  const l = list.find((x) => String(x).startsWith('language-'));
  return l ? String(l).slice('language-'.length) : null;
}

export default function rehypeCtexBlocks() {
  return (tree) => {
    let algoNo = 0;
    let listingNo = 0;
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || node.children?.[0]?.tagName !== 'code') return;
      const code = node.children[0];
      if (hasClass(code, 'math-display')) return;
      const lang = langOf(code);
      const meta = parseMeta(code.properties?.dataMeta ?? code.data?.meta ?? '');
      const src = toString(code).replace(/\n$/, '');

      if (lang === 'algorithm') {
        const lines = src.split('\n');
        const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length);
        const unit = Math.min(...indents.filter((x) => x > 0), Infinity);
        const rows = lines.map((line, i) => {
          const depth = unit === Infinity ? 0 : Math.round(line.match(/^ */)[0].length / unit);
          let content = textWithMath(line.trim(), (t) => boldKeywords(t, ALGO_KW));
          for (let d = 0; d < depth; d++) content = [el('span', { className: ['algo__ind'] }, content)];
          return el('div', { className: ['algo__line'] }, [
            el('span', { className: ['algo__ln'], ariaHidden: 'true' }, [text(String(i + 1))]),
            el('span', { className: ['algo__code'] }, content),
          ]);
        });
        const no = ++algoNo;
        parent.children[index] = el('figure', { className: ['algo'] }, [
          el('figcaption', { className: ['algo__cap'] }, [
            el('b', {}, [text(`Algorithm ${no}:`)]),
            text(' '),
            ...(meta.title ? textWithMath(meta.title) : []),
          ]),
          el('div', { className: ['algo__body'] }, rows),
        ]);
        return SKIP;
      }

      // C / C++ 按 SHJS 规则高亮（yhx-12243/OI-transit 的 sh_typical 配色，见 highlight.mjs）；其余语言退回只加粗关键字
      const re = lang ? kwRegex(lang.toLowerCase()) : null;
      const hl = highlightLines(src, lang);
      const lineNodes = (line, i) => {
        if (!line) return [text(' ')];
        return hl ? hl[i] : boldKeywords(line, re);
      };
      const rows = src.split('\n').map((line, i) =>
        el('div', { className: ['lst__line'] }, [
          el('span', { className: ['lst__ln'], ariaHidden: 'true' }, [text(String(i + 1))]),
          el('code', { className: ['lst__code'] }, lineNodes(line, i)),
        ]),
      );
      const children = [];
      if (meta.title) {
        const no = ++listingNo;
        children.push(el('figcaption', { className: ['lst__cap'] }, [text(`代码 ${no}: `), ...textWithMath(meta.title)]));
      }
      children.push(el('div', { className: ['lst__body'], ...(lang ? { dataLang: lang } : {}) }, [el('div', { className: ['lst__inner'] }, rows)]));
      parent.children[index] = el('figure', { className: ['lst'] }, children);
      return SKIP;
    });
  };
}
