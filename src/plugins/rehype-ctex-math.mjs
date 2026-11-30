// 构建时用 KaTeX 渲染公式；行间公式自动编号 (n)，支持 \label / \eqref / \ref，
// 含 \notag / \nonumber / \tag 时不自动编号。
import { visit, SKIP } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import { renderMath, hasClass, el, text } from './util.mjs';

const LABEL = /\\label\{([^}]*)\}/g;

export default function rehypeCtexMath() {
  return (tree, file) => {
    const labels = (file.data.ctexLabels ??= {});
    const displays = [];

    // 第一遍：给行间公式编号、收集标签
    let n = 0;
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'pre' && node.children?.[0]?.tagName === 'code' && hasClass(node.children[0], 'math-display')) {
        let tex = toString(node.children[0]);
        const found = [...tex.matchAll(LABEL)].map((m) => m[1]);
        tex = tex.replace(LABEL, '');
        let num = null;
        if (/\\(notag|nonumber)\b/.test(tex)) tex = tex.replace(/\\(notag|nonumber)\b/g, '');
        else if (!/\\tag\*?\{/.test(tex)) num = ++n;
        for (const l of found) {
          if (num == null) file.message(`\\label{${l}} 位于不编号的公式中`);
          else labels[l] = { kind: 'eq', num: String(num) };
        }
        displays.push({ node, index, parent, tex, num });
        return SKIP;
      }
    });

    const resolve = (tex) =>
      tex
        .replace(/\\eqref\{([^}]*)\}/g, (_, l) => `\\text{(${labels[l]?.num ?? '??'})}`)
        .replace(/\\ref\{([^}]*)\}/g, (_, l) => `\\text{${labels[l]?.num ?? '??'}}`);

    for (const { node, index, parent, tex, num } of displays) {
      parent.children[index] = el('div', { className: ['eq'] }, [
        el('div', { className: ['eq__body'] }, [renderMath(resolve(tex), true)]),
        ...(num != null ? [el('span', { className: ['eq__no'] }, [text(`(${num})`)])] : []),
      ]);
      void node;
    }

    // 行内公式
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'code' && hasClass(node, 'math-inline')) {
        parent.children[index] = renderMath(resolve(toString(node)), false);
        return SKIP;
      }
    });
  };
}
