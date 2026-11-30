// 代码清单的语法高亮：复刻 yhx-12243/OI-transit 的配色（SHJS + sh_typical 主题，与老版 UOJ 同源）。
// 语法规则转写自其 additional_files/js/sh_main.js 中的 syntax_highlight_cpp（状态机：每个状态是一组 [正则, 样式, 下一状态, 是否为"状态"]），
// 匹配引擎按 SHJS 的 sh_highlightString 语义自写：逐行处理；每步取当前状态下最早出现的匹配（同位置取先列出的规则）；
// 下一状态 -1 不变、-2 弹栈、≥0 压栈；未匹配的文本若处在"环境"（第 4 项为假）中，沿用该环境的样式。
// 输出 sh_* 类名，颜色见 article.css。只支持 C / C++；其他语言由调用方退回只加粗关键字。

const ID = '[^`~!@#$%&*()_=+{}|;:",<.>\\/?\'\\\\[\\]\\^\\-\\s]';
const CPP = [
  [ // 0
    [/(\b(?:class|struct|typename))([ \t]+)([A-Za-z0-9_]+)/g, ['sh_keyword', 'sh_normal', 'sh_classname'], -1],
    [/\b(?:class|const_cast|delete|dynamic_cast|explicit|false|friend|inline|mutable|namespace|new|operator|private|protected|public|reinterpret_cast|static_cast|template|this|throw|true|try|typeid|typename|using|virtual)\b/g, 'sh_keyword', -1],
    [/\/\/\//g, 'sh_comment', 1],
    [/\/\//g, 'sh_comment', 7],
    [/\/\*/g, 'sh_comment', 9],
    [/(\bstruct)([ \t]+)([A-Za-z0-9_]+)/g, ['sh_keyword', 'sh_normal', 'sh_classname'], -1],
    [/^[ \t]*#(?:[ \t]*include)/g, 'sh_preproc', 10, 1],
    [/^[ \t]*#(?:[ \t]*[A-Za-z0-9_]*)/g, 'sh_preproc', -1],
    [/\b[+-]?(?:(?:0x[A-Fa-f0-9]+)|(?:(?:[\d]*\.)?[\d]+(?:[eE][+-]?[\d]+)?))[uU]?(?:[lL]|ll|LL)?\b/g, 'sh_number', -1],
    [/"/g, 'sh_string', 13],
    [/'/g, 'sh_string', 14],
    [/\b(?:__asm|__cdecl|__declspec|__export|__far16|__fastcall|__fortran|__import|__pascal|__rtti|__stdcall|_asm|_cdecl|__except|_export|_far16|_fastcall|__finally|_fortran|_import|_pascal|_stdcall|__thread|__try|asm|auto|break|case|catch|cdecl|const|continue|default|do|else|enum|extern|for|goto|if|pascal|register|return|sizeof|static|struct|switch|typedef|union|volatile|while)\b/g, 'sh_keyword', -1],
    [/\b(?:bool|char|double|float|int|long|short|signed|unsigned|void|wchar_t)\b/g, 'sh_type', -1],
    [/~|!|%|\^|\*|\(|\)|-|\+|=|\[|\]|\\|:|;|,|\.|\/|\?|&|<|>|\|/g, 'sh_symbol', -1],
    [/\{|\}/g, 'sh_cbracket', -1],
    [/(?:[A-Za-z]|_)[A-Za-z0-9_]*(?=[ \t]*\()/g, 'sh_function', -1],
    [new RegExp(`([A-Za-z](?:${ID}|[_])*)(<)(.*)(>)(\\s+(?=[*&]*[A-Za-z]${ID}*\\s*[\`~!@#$%&*()_=+{}|;:",<.>\\/?'\\\\[\\]\\^\\-\\[\\]]+))`, 'g'),
      ['sh_type', 'sh_symbol', 'sh_type', 'sh_symbol', 'sh_normal'], -1],
  ],
  [ // 1：/// 文档注释
    [/$/g, null, -2],
    [/(?:<?)[A-Za-z0-9_\.\/\-_~]+@[A-Za-z0-9_\.\/\-_~]+(?:>?)|(?:<?)[A-Za-z0-9_]+:\/\/[A-Za-z0-9_\.\/\-_~]+(?:>?)/g, 'sh_url', -1],
    [/&(?:[A-Za-z0-9]+);/g, 'sh_preproc', -1],
    [/@[A-Za-z]+/g, 'sh_type', -1],
    [/([^=" \t>]+)([ \t]*)(=?)/g, ['sh_type', 'sh_normal', 'sh_symbol'], -1],
    [/"/g, 'sh_string', 3],
  ],
  [], // 2
  [[/\\(?:\\|")/g, null, -1], [/"/g, 'sh_string', -2]], // 3
  [[/>/g, 'sh_preproc', -2], [/([^=" \t>]+)([ \t]*)(=?)/g, ['sh_type', 'sh_normal', 'sh_symbol'], -1], [/"/g, 'sh_string', 3]], // 4
  [], // 5
  [[/(?:\/)?>/g, 'sh_keyword', -2], [/([^=" \t>]+)([ \t]*)(=?)/g, ['sh_type', 'sh_normal', 'sh_symbol'], -1], [/"/g, 'sh_string', 3]], // 6
  [[/$/g, null, -2]], // 7：// 注释
  [[/\*\//g, 'sh_comment', -2], [/&(?:[A-Za-z0-9]+);/g, 'sh_preproc', -1], [/@[A-Za-z]+/g, 'sh_type', -1]], // 8：/** */
  [[/\*\//g, 'sh_comment', -2]], // 9：/* */
  [ // 10：#include 之后
    [/$/g, null, -2],
    [/</g, 'sh_string', 11],
    [/"/g, 'sh_string', 12],
    [/\/\/\//g, 'sh_comment', 1],
    [/\/\//g, 'sh_comment', 7],
    [/\/\*\*/g, 'sh_comment', 8],
    [/\/\*/g, 'sh_comment', 9],
  ],
  [[/$/g, null, -2], [/>/g, 'sh_string', -2]], // 11
  [[/$/g, null, -2], [/\\(?:\\|")/g, null, -1], [/"/g, 'sh_string', -2]], // 12
  [[/"/g, 'sh_string', -2], [/\\./g, 'sh_specialchar', -1]], // 13
  [[/'/g, 'sh_string', -2], [/\\./g, 'sh_specialchar', -1]], // 14
];

const LANGS = { cpp: CPP, 'c++': CPP, c: CPP };

/** 按 SHJS 语义切分；返回每行的 [{text, style}] */
function tokenize(src, lang) {
  const stack = [];
  return src.split('\n').map((line) => {
    const out = [];
    const emit = (s, style) => {
      if (!s) return;
      if (!style && stack.length && !stack[stack.length - 1][3]) style = stack[stack.length - 1][1];
      const last = out[out.length - 1];
      if (last && last.style === style) last.text += s;
      else out.push({ text: s, style });
    };
    let pos = 0;
    for (;;) {
      const state = lang[stack.length ? stack[stack.length - 1][2] : 0];
      let best = null, pat = null;
      for (const p of state) {
        p[0].lastIndex = pos;
        const m = p[0].exec(line);
        if (m && (!best || m.index < best.index)) {
          best = m; pat = p;
          if (m.index === pos) break;
        }
      }
      if (!best) { emit(line.slice(pos), null); break; }
      if (best.index > pos) emit(line.slice(pos, best.index), null);
      if (Array.isArray(pat[1])) pat[1].forEach((st, k) => emit(best[k + 1], st));
      else emit(best[0], pat[1]);
      pos = best.index + best[0].length;
      if (pat[2] === -2) stack.pop();
      else if (pat[2] >= 0) stack.push(pat);
      if (best[0] === '' && pat[2] !== -2) break; // 防御：零宽且不弹栈的匹配会死循环（现有规则中不存在）
    }
    return out;
  });
}

/** 返回每行的 hast 子节点数组；不支持的语言返回 null */
export function highlightLines(src, lang) {
  const g = LANGS[lang?.toLowerCase()];
  if (!g) return null;
  return tokenize(src, g).map((toks) =>
    toks.map(({ text, style }) =>
      !style || style === 'sh_normal' || style === 'sh_classname'
        ? { type: 'text', value: text }
        : { type: 'element', tagName: 'span', properties: { className: [style] }, children: [{ type: 'text', value: text }] },
    ),
  );
}
