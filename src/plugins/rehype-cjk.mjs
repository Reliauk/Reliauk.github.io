// 中文排版：直引号 → 中文引号；xeCJK 中西文间距（\CJKecglue = 西文词间空格：LM Roman 中宽 0.333em，实测自作者的 ctexart 编译稿）。
// 以"块"为单位处理文本流，跨越 <em>/<b>/<a> 等行内元素；行内公式、行内代码视为一个西文单元，
// code / pre / 公式内部不处理。参考实现：scripts/reference/gen-article.js 的 glue()。
import { hasClass, isIdeograph, isCjkPunct, isLatinAlnum, hasCjk } from './util.mjs';

const BLOCK = new Set('p li h1 h2 h3 h4 h5 h6 figcaption td th dt dd div section article aside header footer nav main blockquote figure ol ul table thead tbody tr pre hr'.split(' '));
const SKIP_TAGS = new Set(['pre', 'script', 'style', 'svg', 'math']);
const GLUE = ' ';

/** 遍历每个块的行内文本流：items = {text node} | {atom} | {break} */
function forEachRun(tree, cb) {
  let run = [];
  const flush = () => {
    if (run.some((x) => x.node)) cb(run);
    run = [];
  };
  const walk = (node) => {
    for (const child of node.children ?? []) {
      if (child.type === 'text') { run.push({ node: child }); continue; }
      if (child.type !== 'element') continue;
      const t = child.tagName;
      if (SKIP_TAGS.has(t) || hasClass(child, 'lst__body')) { flush(); continue; }
      if (hasClass(child, 'katex') || t === 'code' || t === 'kbd') { run.push({ atom: true }); continue; }
      if (t === 'br' || t === 'sup' || t === 'img' || hasClass(child, 'secnum')) { run.push({ brk: true }); continue; }
      if (BLOCK.has(t) || hasClass(child, 'eq')) { flush(); walk(child); flush(); continue; }
      walk(child);
    }
  };
  walk(tree);
  flush();
}

const cls = (ch) => {
  const cp = ch.codePointAt(0);
  if (isIdeograph(cp)) return 'C';
  if (isLatinAlnum(cp)) return 'L';
  if (ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r') return 'S';
  if (isCjkPunct(cp)) return 'P';
  return 'O';
};

function quotes(run) {
  const texts = run.filter((x) => x.node);
  if (!texts.some((x) => hasCjk(x.node.value))) return;
  let open = true;
  for (const { node } of texts) {
    if (!node.value.includes('"')) continue;
    node.value = node.value.replace(/"/g, () => {
      const q = open ? '“' : '”';
      open = !open;
      return q;
    });
  }
}

function glue(run) {
  // 展开成字符序列
  const chars = [];
  for (const item of run) {
    if (item.node) for (const ch of item.node.value) chars.push({ ch, c: cls(ch), node: item.node });
    else chars.push({ c: item.atom ? 'L' : 'B' });
  }
  const out = new Map(run.filter((x) => x.node).map((x) => [x.node, []]));
  let pending = '';
  const emit = (ref, s) => {
    if (ref?.node) {
      if (pending) { out.get(ref.node).push(pending); pending = ''; }
      out.get(ref.node).push(s);
    } else pending += s;
  };
  const mixed = (a, b) => (a?.c === 'C' && b?.c === 'L') || (a?.c === 'L' && b?.c === 'C');
  const cjkish = (x) => x?.c === 'C' || x?.c === 'P';

  for (let i = 0; i < chars.length; ) {
    const cur = chars[i];
    if (cur.c === 'S') {
      let j = i;
      let nl = false;
      while (j < chars.length && chars[j].c === 'S') { nl ||= chars[j].ch === '\n'; j++; }
      const prev = chars[i - 1];
      const next = chars[j];
      if (prev && next && mixed(prev, next)) emit(cur, GLUE);
      else if (nl && cjkish(prev) && cjkish(next)) emit(cur, '');
      else for (let k = i; k < j; k++) emit(chars[k], chars[k].ch);
      i = j;
      continue;
    }
    if (cur.node) emit(cur, cur.ch);
    const next = chars[i + 1];
    if (mixed(cur, next)) {
      if (cur.node) emit(cur, GLUE);
      else pending += GLUE;
    }
    i++;
  }
  for (const [node, parts] of out) node.value = parts.join('');
}

// 禁则：行内公式与紧随的中文标点（，。、；：！？）”』」 等）不拆行，前置的（“『「 同理。
// 公式的每段（.katex-base）是 inline-block，Chrome 总允许在其后断行（WORD JOINER 也无效）。
// 做法：把标点移进公式，与"最后一段"一起包进 white-space: nowrap 的 span；
// 公式其余各段之间仍可断行，避免窄屏上整段公式不可断、前一行被两端对齐撑散。
const CLOSE = /^[，。、；：！？）〉》」』”’…—]+/;
const OPEN = /[（〈《「『“‘]+$/;
const punct = (value) => ({ type: 'element', tagName: 'span', properties: { className: ['katex-punct'] }, children: [{ type: 'text', value }] });
function bindPunct(tree) {
  const walk = (node) => {
    const kids = node.children;
    if (!kids) return;
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i];
      if (k.type === 'element' && hasClass(k, 'katex')) {
        const html = k.children.find((c) => c.type === 'element' && hasClass(c, 'katex-html'));
        const bases = html ? html.children.filter((c) => c.type === 'element') : [];
        if (!bases.length) continue;
        const next = kids[i + 1];
        const prev = kids[i - 1];
        let m;
        if (next?.type === 'text' && (m = next.value.match(CLOSE))) {
          next.value = next.value.slice(m[0].length);
          const last = bases[bases.length - 1];
          html.children[html.children.indexOf(last)] = { type: 'element', tagName: 'span', properties: { className: ['nobr'] }, children: [last, punct(m[0])] };
        }
        if (prev?.type === 'text' && (m = prev.value.match(OPEN))) {
          prev.value = prev.value.slice(0, -m[0].length);
          const first = bases[0];
          const idx = html.children.indexOf(first);
          if (idx >= 0) html.children[idx] = { type: 'element', tagName: 'span', properties: { className: ['nobr'] }, children: [punct(m[0]), first] };
          else {
            // 第一段已与收尾标点合并（只有一段的公式）
            const wrap = html.children.find((c) => hasClass(c, 'nobr'));
            wrap.children.unshift(punct(m[0]));
          }
        }
        continue;
      }
      if (k.type === 'element' && !SKIP_TAGS.has(k.tagName) && k.tagName !== 'code') walk(k);
    }
  };
  walk(tree);
}

export default function rehypeCjk() {
  return (tree) => {
    forEachRun(tree, quotes);
    forEachRun(tree, glue);
    bindPunct(tree);
  };
}
