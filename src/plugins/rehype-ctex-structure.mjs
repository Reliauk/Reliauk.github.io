// 文档结构：章节编号、定理计数与标题、证明末尾 □、脚注改造、参考文献、\ref / \eqref、网址字体。
import { visit, SKIP } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import { el, text, addClass, hasClass } from './util.mjs';

const isEl = (n, tag) => n?.type === 'element' && (!tag || n.tagName === tag);

// numberSections：章节标题左侧是否显示编号（1 / 2.1）。全站默认来自 site.config.ts，单篇用 frontmatter `numberSections` 覆盖。
export default function rehypeCtexStructure({ numberSections = true } = {}) {
  return (tree, file) => {
    const labels = (file.data.ctexLabels ??= {});
    const numbered = file.data.astro?.frontmatter?.numberSections ?? numberSections;

    // ---- 脚注：文末 2in 横线 + 六号字，去掉返回链接与"Footnotes"标题 ----
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'section' || node.properties?.dataFootnotes === undefined) return;
      const ol = node.children.find((c) => isEl(c, 'ol'));
      const items = ol ? ol.children.filter((c) => isEl(c, 'li')) : [];
      const notes = [];
      items.forEach((li, i) => {
        visit(li, 'element', (a, j, p) => {
          if (a.tagName === 'a' && a.properties?.dataFootnoteBackref !== undefined) {
            p.children.splice(j, 1);
            // 去掉返回链接前的空格
            const prev = p.children[j - 1];
            if (prev?.type === 'text') prev.value = prev.value.replace(/\s+$/, '');
            return [SKIP, j];
          }
        });
        const paras = li.children.filter((c) => isEl(c));
        paras.forEach((p, k) => {
          addClass(p, 'fn');
          if (k === 0) {
            p.properties.id = li.properties?.id;
            p.children.unshift(el('sup', { className: ['fn__mark'] }, [text(String(i + 1))]));
          }
          notes.push(p);
        });
      });
      parent.children[index] = el('div', { className: ['footnotes'], role: 'doc-endnotes' }, [el('div', { className: ['footnotes__rule'] }), ...notes]);
      return SKIP;
    });
    visit(tree, 'element', (node) => {
      if (node.tagName === 'a' && node.properties?.dataFootnoteRef !== undefined) {
        delete node.properties.ariaDescribedBy;
        addClass(node, 'fnref');
      }
    });

    // ---- 章节编号 ----
    let sec = 0;
    let sub = 0;
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
      const unnumbered = !numbered || node.properties?.dataUnnumbered !== undefined;
      delete node.properties.dataUnnumbered;
      if (unnumbered) {
        if (node.tagName === 'h2' && toString(node).trim() === '参考文献') {
          const next = parent.children.slice(index + 1).find((c) => isEl(c));
          if (isEl(next, 'ol')) addClass(next, 'bib');
        }
        return;
      }
      let num;
      if (node.tagName === 'h2') { sec++; sub = 0; num = String(sec); }
      else { sub++; num = `${sec}.${sub}`; }
      node.children.unshift(el('span', { className: ['secnum'] }, [text(num)]));
      node.properties.id ??= `sec-${num}`;
    });

    // ---- 定理类：按类型各自计数 ----
    const counters = {};
    visit(tree, 'element', (node) => {
      if (!hasClass(node, 'thm')) return;
      const kind = node.properties.dataThm;
      const name = node.properties.dataThmName;
      const title = node.properties.dataThmTitle;
      delete node.properties.dataThm;
      delete node.properties.dataThmName;
      delete node.properties.dataThmTitle;

      let first = node.children.find((c) => isEl(c));
      if (!isEl(first, 'p')) {
        first = el('p', {}, []);
        node.children.unshift(first);
      }

      if (kind === 'proof') {
        first.children.unshift(el('i', { className: ['thm__head'] }, [text(`${title ?? name}.`)]), text(' '));
        const paras = node.children.filter((c) => isEl(c));
        let last = paras[paras.length - 1];
        if (!isEl(last, 'p')) {
          last = el('p', { className: ['noindent'] }, []);
          node.children.push(last);
        }
        last.children.push(el('span', { className: ['qed'], ariaLabel: '证毕' }, [text('□')]));
        return;
      }

      const num = (counters[kind] = (counters[kind] ?? 0) + 1);
      if (node.properties.id) labels[node.properties.id] = { kind: 'thm', num: String(num) };
      const head = `${name} ${num}${title ? ` (${title})` : ''}.`;
      const tag = hasClass(node, 'thm--remark') ? 'i' : 'b';
      first.children.unshift(el(tag, { className: ['thm__head'] }, [text(head)]), text(' '));
    });

    // ---- \ref / \eqref（正文文本中） ----
    visit(tree, (node, index, parent) => {
      if (isEl(node) && (node.tagName === 'code' || node.tagName === 'pre' || hasClass(node, 'katex'))) return SKIP;
      if (node.type !== 'text' || !/\\(eq)?ref\{/.test(node.value)) return;
      node.value = node.value.replace(/\\(eq)?ref\{([^}]*)\}/g, (_, eq, l) => {
        const hit = labels[l];
        if (!hit) file.message(`未定义的引用 ${l}`);
        const n = hit?.num ?? '??';
        return eq ? `(${n})` : n;
      });
      void parent; void index;
    });

    // ---- 网址：链接文字就是地址时用等宽字体（\url） ----
    visit(tree, 'element', (node) => {
      if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
        const t = toString(node).trim();
        if (t && (t === node.properties.href || `mailto:${t}` === node.properties.href)) addClass(node, 'url');
        // 只统一站内文档路径。外链、带扩展名的资源、查询串和锚点保留原样。
        node.properties.href = node.properties.href.replace(/^(?:\/[a-z0-9][a-z0-9-]*)+\/?(?=[?#]|$)/i, (p) => p.toLowerCase());
      }
    });
  };
}
