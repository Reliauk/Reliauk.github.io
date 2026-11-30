// remark 阶段的 ctexart 预处理：
//  - 把 frontmatter 的 abstract 解析成 Markdown，插到正文最前（与正文走同一条管线）
//  - :::lemma / :::theorem / ... / :::proof 定理环境（remark-directive）
//  - 行间公式后紧跟（无空行）的段落不缩进，对应 LaTeX 公式后继续同一段
//  - `## 标题 {-}` 不编号
//  - 代码块 meta（title="..."）传给 rehype 阶段
import { visit, SKIP } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';

export const THEOREMS = {
  theorem: { name: '定理', style: 'plain' },
  lemma: { name: '引理', style: 'plain' },
  corollary: { name: '推论', style: 'plain' },
  proposition: { name: '命题', style: 'plain' },
  definition: { name: '定义', style: 'definition' },
  example: { name: '例', style: 'definition' },
  remark: { name: '注', style: 'remark' },
  proof: { name: '证明', style: 'proof' },
};

export default function remarkCtex() {
  const processor = this;
  return (tree, file) => {
    // ---- 摘要 ----
    const abstract = file.data?.astro?.frontmatter?.abstract;
    if (abstract) {
      const parsed = processor.parse(String(abstract));
      tree.children.unshift({
        type: 'ctexAbstract',
        data: { hName: 'section', hProperties: { className: ['abstract'] } },
        children: [
          { type: 'paragraph', data: { hProperties: { className: ['abstract__title'] } }, children: [{ type: 'text', value: '摘要' }] },
          ...parsed.children,
        ],
      });
    }

    // ---- 定理环境；未识别的指令还原成原文（避免 std::vector 之类被误解析） ----
    visit(tree, (node, index, parent) => {
      if (node.type === 'containerDirective' && THEOREMS[node.name]) {
        let title;
        const first = node.children[0];
        if (first?.data?.directiveLabel) {
          title = toString(first);
          node.children.shift();
        }
        const { name, style } = THEOREMS[node.name];
        node.data = {
          hName: 'div',
          hProperties: {
            className: ['thm', `thm--${style}`],
            dataThm: node.name,
            dataThmName: name,
            ...(title ? { dataThmTitle: title } : {}),
            ...(node.attributes?.id ? { id: node.attributes.id } : {}),
          },
        };
        return;
      }
      if ((node.type === 'textDirective' || node.type === 'leafDirective' || node.type === 'containerDirective') && parent) {
        const colons = node.type === 'textDirective' ? ':' : node.type === 'leafDirective' ? '::' : ':::';
        const repl = [{ type: 'text', value: colons + node.name }];
        if (node.children?.length && node.type === 'textDirective') {
          repl.push({ type: 'text', value: '[' }, ...node.children, { type: 'text', value: ']' });
        } else if (node.children?.length) {
          repl.push(...node.children);
        }
        parent.children.splice(index, 1, ...repl);
        return [SKIP, index];
      }
    });

    // ---- 合并相邻文本节点（还原指令后会被拆开）；公式后续段落不缩进；不编号标题；代码 meta ----
    visit(tree, (node) => {
      if (node.children) {
        for (let i = node.children.length - 1; i > 0; i--) {
          const a = node.children[i - 1];
          const b = node.children[i];
          if (a.type === 'text' && b.type === 'text') {
            a.value += b.value;
            node.children.splice(i, 1);
          }
        }
        node.children.forEach((child, i) => {
          const prev = node.children[i - 1];
          if (
            child.type === 'paragraph' && prev?.type === 'math' &&
            child.position && prev.position &&
            child.position.start.line === prev.position.end.line + 1
          ) {
            child.data ??= {};
            child.data.hProperties = { ...(child.data.hProperties ?? {}), className: ['noindent'] };
          }
        });
      }
      if (node.type === 'heading') {
        const last = node.children[node.children.length - 1];
        if (last?.type === 'text' && /\s*\{-\}\s*$/.test(last.value)) {
          last.value = last.value.replace(/\s*\{-\}\s*$/, '');
          node.data ??= {};
          node.data.hProperties = { ...(node.data.hProperties ?? {}), dataUnnumbered: '' };
        }
      }
      if (node.type === 'code' && node.meta) {
        node.data ??= {};
        node.data.hProperties = { ...(node.data.hProperties ?? {}), dataMeta: node.meta };
      }
    });
  };
}
