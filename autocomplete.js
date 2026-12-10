
// Emmet HTML Expansion, Auto-Pairs & Snippets Engine
(function (global) {
  "use strict";

  const SNIPPETS_SESSION_KEY = "tabslate_snippets_v1";

  const EXT_TO_LANG = {
    c: "c", h: "c",
    cpp: "cpp", cc: "cpp", cxx: "cpp", hpp: "cpp", hh: "cpp", hxx: "cpp",
    java: "java",
    py: "python", pyw: "python",
    rs: "rust",
    html: "html", htm: "html",
    css: "css", scss: "css",
    js: "js", mjs: "js", cjs: "js", jsx: "js", ts: "js"
  };

  const BOILERPLATES = {
    c: `#include <stdio.h>

int main(void) {
  printf("Hello, World!\\n");
  return 0;
}
`,
    cpp: `#include <iostream>

int main() {
  std::cout << "Hello, World!" << std::endl;
  return 0;
}
`,
    java: `public class Main {
  public static void main(String[] args) {
    System.out.println("Hello, World!");
  }
}
`,
    python: `def main() -> None:
  print("Hello, World!")


if __name__ == "__main__":
  main()
`,
    rust: `fn main() {
  println!("Hello, World!");
}
`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Document</title>
</head>
<body>

</body>
</html>
`,
    css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: sans-serif;
}
`,
    js: `"use strict";

function main() {
  console.log("Hello, World!");
}

main();
`
  };

  // Callable built-ins per language: auto-expand to name($0) when accepted!
  const CALLABLE_WORDS = {
    python: new Set([
      "print", "input", "len", "range", "int", "float", "str", "bool", "list", "dict", "set",
      "tuple", "open", "super", "type", "enumerate", "zip", "map", "filter", "sum", "min",
      "max", "abs", "sorted", "any", "all", "isinstance", "hasattr", "getattr", "setattr",
      "append", "extend", "insert", "pop", "remove", "clear", "index", "count", "get", "split",
      "join", "strip", "replace", "format"
    ]),
    js: new Set([
      "fetch", "addEventListener", "removeEventListener", "querySelector", "querySelectorAll",
      "getElementById", "createElement", "setTimeout", "clearTimeout", "setInterval",
      "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "push", "pop", "shift",
      "unshift", "slice", "splice", "map", "filter", "reduce", "find", "some", "every",
      "includes", "indexOf", "join", "split", "trim", "replace", "startsWith", "endsWith",
      "alert", "parseInt", "parseFloat", "isNaN"
    ]),
    c: new Set([
      "printf", "scanf", "fprintf", "sprintf", "snprintf", "fgets", "puts", "getchar",
      "putchar", "malloc", "calloc", "realloc", "free", "memcpy", "memmove", "memset",
      "memcmp", "strlen", "strcpy", "strncpy", "strcat", "strcmp", "sizeof"
    ]),
    cpp: new Set([
      "push_back", "emplace_back", "begin", "end", "size", "empty", "clear", "move", "forward",
      "getline", "make_unique", "make_shared", "sort", "find", "sizeof"
    ]),
    java: new Set([
      "println", "print", "printf", "equals", "toString", "length", "size", "get", "set",
      "add", "remove", "contains", "substring", "split", "trim", "valueOf"
    ]),
    rust: new Set([
      "unwrap", "expect", "clone", "iter", "into_iter", "map", "and_then", "len", "is_empty",
      "push", "pop", "Some", "Ok", "Err"
    ]),
    css: new Set([
      "calc", "min", "max", "clamp", "var", "rgb", "rgba", "hsl", "hsla",
      "linear-gradient", "radial-gradient", "url", "cubic-bezier", "repeat", "minmax"
    ])
  };

  const RUST_MACROS = new Set(["println", "print", "eprintln", "format", "vec", "assert", "assert_eq", "dbg", "panic"]);

  const WORDS = {
    c: `
      auto break case char const continue default do double else enum extern float for goto
      if inline int long register restrict return short signed sizeof static struct switch
      typedef union unsigned void volatile while _Bool size_t ssize_t NULL true false EOF
      FILE printf scanf fprintf sprintf snprintf fgets gets puts getchar putchar malloc calloc
      realloc free memcpy memmove memset memcmp strlen strcpy strncpy strcat strcmp
    `,
    cpp: `
      alignas alignof and and_eq asm auto bitand bitor bool break case catch char char8_t
      char16_t char32_t class compl concept const consteval constexpr constinit const_cast
      continue co_await co_return co_yield decltype default delete do double dynamic_cast
      else enum explicit export extern false float for friend goto if inline int long mutable
      namespace new noexcept not not_eq nullptr operator or or_eq private protected public
      register reinterpret_cast requires return short signed sizeof static static_assert
      static_cast struct switch template this thread_local throw true try typedef typeid
      typename union unsigned using virtual void volatile wchar_t while xor xor_eq override
      final std string vector map unordered_map set unordered_set pair tuple array unique_ptr
      shared_ptr weak_ptr optional variant cout cin cerr endl move forward push_back emplace_back
      begin end size empty clear getline make_unique make_shared sort find
    `,
    java: `
      abstract assert boolean break byte case catch char class const continue default do double
      else enum extends final finally float for goto if implements import instanceof int
      interface long native new package private protected public record return sealed permits
      short static strictfp super switch synchronized this throw throws transient try var void
      volatile while yield non-sealed String Object Class System Math Integer Long Double
      Boolean Character List ArrayList Map HashMap Set HashSet Optional Stream Thread Runnable
      Exception RuntimeException Override out println print printf err equals toString length
    `,
    python: `
      and as assert async await break case class continue def del elif else except finally
      for from global if import in is lambda match nonlocal not or pass raise return try
      while with yield int float str bool list dict set tuple bytes bytearray complex object
      type range len print input open super self cls Exception ValueError TypeError KeyError
      IndexError RuntimeError enumerate zip map filter sum min max abs sorted any all append
      extend insert pop remove clear index count keys values items get split join strip replace
      format isinstance hasattr getattr setattr
    `,
    rust: `
      as async await break const continue crate dyn else enum extern fn for if impl in let
      loop match mod move mut pub ref return self Self static struct super trait type unsafe
      use where while union i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool
      char str String Vec Box Rc Arc Cell RefCell Option Result HashMap HashSet BTreeMap
      Some None Ok Err clone copy debug default drop iter into_iter unwrap expect ok err map
      and_then len is_empty push pop println print eprintln format vec assert assert_eq dbg panic
    `,
    html: `
      html head body title meta link script style div span p a ul ol li table thead tbody tr
      th td form input button label select option textarea nav header footer main section
      article aside h1 h2 h3 h4 h5 h6 img video audio canvas svg path pre code blockquote hr br
      iframe charset name content rel href src type value placeholder class id disabled checked
      required readonly rows cols method action target lang alt width height
    `,
    css: `
      display position top right bottom left width height min-width max-width min-height
      max-height margin padding border border-radius background background-color color font-size
      font-weight font-family line-height letter-spacing text-align text-decoration overflow
      overflow-x overflow-y flex flex-direction flex-wrap justify-content align-items align-self
      gap grid grid-template-columns grid-template-rows grid-column grid-row z-index opacity
      transform transition animation box-shadow cursor user-select white-space text-overflow
      calc min max clamp var rgb rgba hsl hsla linear-gradient radial-gradient url cubic-bezier
      repeat minmax flex inline-flex grid inline-grid block inline inline-block relative absolute
      fixed sticky hidden visible scroll auto none inherit initial unset important media keyframes import
    `,
    js: `
      async await break case catch class const continue debugger default delete do else export
      extends finally for from function if import in instanceof let new of return static super
      switch this throw try typeof var void while with yield as get set true false null
      undefined NaN Infinity Array Boolean Date Error Function JSON Map Math Number Object
      Promise Proxy Reflect RegExp Set String Symbol WeakMap WeakSet BigInt console document
      window globalThis fetch localStorage sessionStorage addEventListener removeEventListener
      querySelector querySelectorAll getElementById createElement setTimeout clearTimeout
      setInterval clearInterval requestAnimationFrame cancelAnimationFrame JSON.stringify
      JSON.parse push pop shift unshift slice splice map filter reduce find some every
      includes indexOf join split trim replace startsWith endsWith keys values entries assign
    `
  };

  // HTML Emmet tag definitions
  const HTML_VOID_TAGS = new Set([
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"
  ]);
  const HTML_KNOWN_TAGS = new Set([
    "a", "abbr", "address", "area", "article", "aside", "audio", "b", "base", "blockquote", "body", "br",
    "button", "canvas", "caption", "code", "col", "colgroup", "data", "datalist", "dd", "del", "details",
    "dialog", "div", "dl", "dt", "em", "embed", "fieldset", "figcaption", "figure", "footer", "form",
    "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hr", "html", "i", "iframe", "img", "input",
    "ins", "kbd", "label", "legend", "li", "link", "main", "map", "mark", "menu", "meta", "meter", "nav",
    "noscript", "object", "ol", "optgroup", "option", "output", "p", "picture", "pre", "progress", "q",
    "s", "samp", "script", "search", "section", "select", "small", "source", "span", "strong", "style",
    "sub", "summary", "sup", "svg", "table", "tbody", "td", "template", "textarea", "tfoot", "th", "thead",
    "time", "title", "tr", "track", "u", "ul", "var", "video", "wbr"
  ]);
  const HTML_TAG_ALIASES = {
    h: "h1",
    btn: "button",
    inp: "input",
    sect: "section",
    hdr: "header",
    ftr: "footer",
    art: "article",
    bq: "blockquote"
  };

  function getBaseSnippetsObject() {
    if (global.TABSLATE_SNIPPETS && typeof global.TABSLATE_SNIPPETS === "object" && !Array.isArray(global.TABSLATE_SNIPPETS)) {
      return global.TABSLATE_SNIPPETS;
    }
    return {};
  }

  let baseSnippetsRaw = JSON.stringify(getBaseSnippetsObject(), null, 2);
  let activeSnippetsMap = parseSnippetsObject(getBaseSnippetsObject());
  let isCustomSessionSnippets = false;

  function parseSnippetsObject(obj) {
    const out = {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
    for (const [langKey, entries] of Object.entries(obj)) {
      const lang = String(langKey).trim().toLowerCase();
      if (!lang || !entries || typeof entries !== "object") continue;
      out[lang] = [];
      if (Array.isArray(entries)) {
        for (const item of entries) {
          if (item && typeof item.prefix === "string" && typeof item.body === "string") {
            out[lang].push({
              prefix: item.prefix.trim(),
              label: item.label || item.prefix.trim(),
              description: item.description || "Snippet",
              body: item.body
            });
          }
        }
      } else {
        for (const [name, item] of Object.entries(entries)) {
          if (!item || typeof item !== "object") continue;
          const prefix = typeof item.prefix === "string" && item.prefix.trim()
            ? item.prefix.trim()
            : String(name).trim();
          const bodyVal = Array.isArray(item.body) ? item.body.join("\n") : item.body;
          if (prefix && typeof bodyVal === "string") {
            out[lang].push({
              prefix,
              label: name,
              description: item.description || name,
              body: bodyVal
            });
          }
        }
      }
    }
    return out;
  }

  function applySnippetsJsonText(jsonText, persistInSession) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Snippets JSON must be an object keyed by language.");
    }
    const normalized = parseSnippetsObject(parsed);
    activeSnippetsMap = normalized;
    baseSnippetsRaw = jsonText;
    if (persistInSession) {
      sessionStorage.setItem(SNIPPETS_SESSION_KEY, jsonText);
      isCustomSessionSnippets = true;
    }
    return normalized;
  }

  function loadSessionSnippetsOverride() {
    try {
      const saved = sessionStorage.getItem(SNIPPETS_SESSION_KEY);
      if (saved) {
        applySnippetsJsonText(saved, false);
        isCustomSessionSnippets = true;
        return true;
      }
    } catch (_) {}
    isCustomSessionSnippets = false;
    return false;
  }

  function clearSessionSnippetsOverride() {
    try {
      sessionStorage.removeItem(SNIPPETS_SESSION_KEY);
    } catch (_) {}
    isCustomSessionSnippets = false;
    const baseObj = getBaseSnippetsObject();
    baseSnippetsRaw = JSON.stringify(baseObj, null, 2);
    activeSnippetsMap = parseSnippetsObject(baseObj);
  }

  function initSnippets() {
    if (!loadSessionSnippetsOverride()) {
      const baseObj = getBaseSnippetsObject();
      baseSnippetsRaw = JSON.stringify(baseObj, null, 2);
      activeSnippetsMap = parseSnippetsObject(baseObj);
    }
    return Promise.resolve();
  }

  function getSnippetsRawText() {
    return baseSnippetsRaw;
  }

  function isUsingSessionSnippets() {
    return isCustomSessionSnippets;
  }

  function getLanguageFromFileName(fileName) {
    if (!fileName) return null;
    const dot = fileName.lastIndexOf(".");
    if (dot === -1 || dot === fileName.length - 1) return null;
    const ext = fileName.slice(dot + 1).toLowerCase();
    return EXT_TO_LANG[ext] || null;
  }

  function getBoilerplate(fileName) {
    const lang = getLanguageFromFileName(fileName);
    if (!lang || !BOILERPLATES[lang]) return "";
    return BOILERPLATES[lang];
  }

  // Parse VS Code snippet syntax ($0, $1, ${1:default}) and apply current line indentation
  function parseSnippetTemplate(template, baseIndent) {
    const indent = baseIndent || "";
    const indented = indent
      ? String(template).replace(/\n/g, "\n" + indent)
      : String(template);

    const tokenRe = /\$\{(\d+):([^}]*)\}|\$(\d+)/g;
    let text = "";
    let last = 0;
    const stopsByOrder = new Map();
    let m;

    while ((m = tokenRe.exec(indented)) !== null) {
      text += indented.slice(last, m.index);
      const num = parseInt(m[1] !== undefined ? m[1] : m[3], 10);
      const placeholder = m[2] !== undefined ? m[2] : "";
      const start = text.length;
      text += placeholder;
      const end = text.length;

      if (!stopsByOrder.has(num)) {
        stopsByOrder.set(num, { start, end });
      }
      last = tokenRe.lastIndex;
    }
    text += indented.slice(last);

    const positiveKeys = Array.from(stopsByOrder.keys())
      .filter((k) => k > 0)
      .sort((a, b) => a - b);

    const stops = positiveKeys.map((k) => stopsByOrder.get(k));
    if (stopsByOrder.has(0)) {
      stops.push(stopsByOrder.get(0));
    } else if (!stops.length) {
      stops.push({ start: text.length, end: text.length });
    }

    return { text, stops };
  }

  // --- VS Code Emmet HTML Expander ---
  // Supports: !, h, h1..h6, p, div, a, img, .card, #app, div.box#main, ul>li*3, h1+p, button.btn{Click}, input[type=email]
  function parseSingleEmmetNode(rawNode, stopCounter) {
    let str = rawNode.trim();
    if (!str) return null;

    // Extract repeat count *N at end
    let count = 1;
    const mulMatch = str.match(/\*(\d+)$/);
    if (mulMatch) {
      count = Math.max(1, Math.min(20, parseInt(mulMatch[1], 10)));
      str = str.slice(0, mulMatch.index);
    }

    // Extract text content {hello}
    let textContent = null;
    const textMatch = str.match(/\{([^}]*)\}$/);
    if (textMatch) {
      textContent = textMatch[1];
      str = str.slice(0, textMatch.index);
    }

    // Extract custom attributes [a=b c="d"]
    const extraAttrs = [];
    str = str.replace(/\[([^\]]+)\]/g, (_, inside) => {
      const attrRe = /([a-zA-Z_:][\w:.-]*)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g;
      let am;
      while ((am = attrRe.exec(inside)) !== null) {
        const key = am[1];
        const val = am[2] !== undefined ? am[2] : (am[3] !== undefined ? am[3] : am[4]);
        if (val !== undefined) extraAttrs.push(`${key}="${val}"`);
        else extraAttrs.push(key);
      }
      return "";
    });

    // Extract tag name, #id, and .classes
    const tagMatch = str.match(/^([a-zA-Z][a-zA-Z0-9:-]*)/);
    let rawTag = tagMatch ? tagMatch[1] : "";
    let rest = tagMatch ? str.slice(rawTag.length) : str;

    let id = "";
    const classes = [];
    const modRe = /([#.])([a-zA-Z0-9_-]+)/g;
    let mm;
    let consumed = 0;
    while ((mm = modRe.exec(rest)) !== null) {
      if (mm.index !== consumed) return null;
      if (mm[1] === "#") id = mm[2];
      else classes.push(mm[2]);
      consumed = modRe.lastIndex;
    }
    if (consumed !== rest.length) return null;

    if (!rawTag) {
      if (!id && !classes.length) return null;
      rawTag = "div";
    }

    const lowerTag = rawTag.toLowerCase();
    const tag = HTML_TAG_ALIASES[lowerTag] || lowerTag;

    // Only accept known HTML tags or explicit class/id/attrs/count/text syntax
    const hasEmmetSyntax = Boolean(id || classes.length || extraAttrs.length || count > 1 || textContent !== null);
    if (!HTML_KNOWN_TAGS.has(tag) && !hasEmmetSyntax) return null;

    // Default helpful attributes for common tags
    const attrs = [];
    if (id) attrs.push(`id="${id}"`);
    if (classes.length) attrs.push(`class="${classes.join(" ")}"`);
    if (extraAttrs.length) attrs.push(...extraAttrs);

    const hasAttr = (name) => attrs.some((a) => a.startsWith(name + "=") || a === name);
    if (tag === "a" && !hasAttr("href")) attrs.push(`href="$${stopCounter.next()}"`);
    if (tag === "img") {
      if (!hasAttr("src")) attrs.push(`src="$${stopCounter.next()}"`);
      if (!hasAttr("alt")) attrs.push(`alt="$${stopCounter.next()}"`);
    }
    if (tag === "input" && !hasAttr("type")) attrs.push(`type="\${${stopCounter.next()}:text}"`);
    if (tag === "link" && !hasAttr("rel")) {
      attrs.push(`rel="stylesheet"`);
      if (!hasAttr("href")) attrs.push(`href="\${${stopCounter.next()}:styles.css}"`);
    }

    return { tag, attrs, count, textContent, isVoid: HTML_VOID_TAGS.has(tag) };
  }

  function renderEmmetChain(chainStr, stopCounter) {
    // Split top-level '+' siblings (ignoring '+' inside [] or {})
    const siblings = splitOutsideBrackets(chainStr, "+");
    if (!siblings.length) return null;

    const renderedSiblings = [];
    for (const sib of siblings) {
      const levels = splitOutsideBrackets(sib, ">");
      if (!levels.length) return null;
      const out = renderEmmetLevels(levels, 0, "", stopCounter);
      if (out === null) return null;
      renderedSiblings.push(out);
    }
    return renderedSiblings.join("\n");
  }

  function renderEmmetLevels(levels, idx, indent, stopCounter) {
    const node = parseSingleEmmetNode(levels[idx], stopCounter);
    if (!node) return null;

    const attrStr = node.attrs.length ? " " + node.attrs.join(" ") : "";
    const hasChild = idx < levels.length - 1;
    const results = [];

    for (let i = 0; i < node.count; i++) {
      if (node.isVoid) {
        results.push(`${indent}<${node.tag}${attrStr}>`);
      } else if (hasChild) {
        const inner = renderEmmetLevels(levels, idx + 1, indent + "  ", stopCounter);
        if (inner === null) return null;
        results.push(`${indent}<${node.tag}${attrStr}>\n${inner}\n${indent}</${node.tag}>`);
      } else {
        const innerVal = node.textContent !== null
          ? node.textContent
          : `$${stopCounter.next()}`;
        results.push(`${indent}<${node.tag}${attrStr}>${innerVal}</${node.tag}>`);
      }
    }
    return results.join("\n");
  }

  function splitOutsideBrackets(str, delim) {
    const out = [];
    let buf = "";
    let br = 0;
    let cur = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === "[") br++;
      else if (ch === "]" && br > 0) br--;
      else if (ch === "{") cur++;
      else if (ch === "}" && cur > 0) cur--;
      else if (ch === delim && br === 0 && cur === 0) {
        if (!buf.trim()) return [];
        out.push(buf.trim());
        buf = "";
        continue;
      }
      buf += ch;
    }
    if (br !== 0 || cur !== 0 || !buf.trim()) return [];
    out.push(buf.trim());
    return out;
  }

  function extractEmmetCandidate(text, caretPos) {
    const safeText = text || "";
    const pos = Math.max(0, Math.min(caretPos || 0, safeText.length));
    const lineStart = safeText.lastIndexOf("\n", pos - 1) + 1;
    const before = safeText.slice(lineStart, pos);

    // Do not trigger inside an already opened HTML tag like `<div cla|`
    const lastLt = before.lastIndexOf("<");
    const lastGt = before.lastIndexOf(">");
    if (lastLt > lastGt) return null;

    // Match ! or Emmet expression right before caret (after whitespace or >)
    const m = before.match(/(?:^|[\s>])(!|[a-zA-Z#.][a-zA-Z0-9_:.#*+>{}\[\]="\'-]*)$/);
    if (!m) return null;

    const abbr = m[1];
    const start = pos - abbr.length;
    return { abbr, start, end: pos };
  }

  function expandHtmlEmmet(abbr) {
    if (!abbr) return null;
    if (abbr === "!") {
      const htmlSnips = activeSnippetsMap.html || [];
      const bang = htmlSnips.find((s) => s.prefix === "!");
      return bang ? bang.body : BOILERPLATES.html;
    }

    // Check exact HTML snippet match first when simple word (so user's custom snippets win!)
    if (/^[a-zA-Z][a-zA-Z0-9-]*$/.test(abbr)) {
      const htmlSnips = activeSnippetsMap.html || [];
      const exact = htmlSnips.find((s) => s.prefix.toLowerCase() === abbr.toLowerCase());
      if (exact) return exact.body;
    }

    let counter = 1;
    const stopCounter = { next: () => counter++ };
    const expanded = renderEmmetChain(abbr, stopCounter);
    if (!expanded) return null;
    // If only a single stop was created, turn $1 into $0 for clean completion
    return counter === 2 ? expanded.replace("$1", "$0") : expanded + "$0";
  }

  function tryExpandTab(text, caretPos, fileName) {
    const lang = getLanguageFromFileName(fileName);
    if (lang === "html") {
      const cand = extractEmmetCandidate(text, caretPos);
      if (cand) {
        const tpl = expandHtmlEmmet(cand.abbr);
        if (tpl) {
          return { start: cand.start, end: cand.end, template: tpl, label: cand.abbr };
        }
      }
    }

    // Exact snippet match for any language on Tab even if popup was dismissed
    const safeText = text || "";
    const pos = Math.max(0, Math.min(caretPos || 0, safeText.length));
    const before = safeText.slice(0, pos);
    const wordMatch = before.match(/[A-Za-z_][A-Za-z0-9_-]*$/);
    if (wordMatch) {
      const prefix = wordMatch[0];
      const lower = prefix.toLowerCase();
      const snips = lang && activeSnippetsMap[lang] ? activeSnippetsMap[lang] : [];
      const exact = snips.find((s) => s.prefix.toLowerCase() === lower);
      if (exact) {
        return { start: pos - prefix.length, end: pos, template: exact.body, label: exact.prefix };
      }
    }
    return null;
  }

  function getSuggestions(text, caretPos, fileName) {
    const safeText = text || "";
    const pos = Math.max(0, Math.min(caretPos || 0, safeText.length));
    const lang = getLanguageFromFileName(fileName);

    // Check live HTML Emmet expression first (e.g. `div.box`, `ul>li*3`, `!`, `h`)
    const items = [];
    const seenTexts = new Set();

    if (lang === "html") {
      const emmetCand = extractEmmetCandidate(safeText, pos);
      if (emmetCand) {
        const hasComplex = /[.#>*+\[{!]/.test(emmetCand.abbr);
        const expanded = expandHtmlEmmet(emmetCand.abbr);
        if (expanded && (hasComplex || HTML_TAG_ALIASES[emmetCand.abbr.toLowerCase()] || HTML_KNOWN_TAGS.has(emmetCand.abbr.toLowerCase()))) {
          seenTexts.add(expanded);
          const preview = expanded.replace(/\$\{\d+:([^}]*)\}/g, "$1").replace(/\$\d+/g, "").replace(/\s+/g, " ").trim().slice(0, 32);
          items.push({
            label: `${emmetCand.abbr} ⇥ ${preview}`,
            insertText: expanded,
            isSnippet: true,
            start: emmetCand.start,
            end: emmetCand.end
          });
          if (hasComplex) {
            return { prefix: emmetCand.abbr, start: emmetCand.start, end: emmetCand.end, items };
          }
        }
      }
    }

    const before = safeText.slice(0, pos);
    const match = before.match(/[A-Za-z_][A-Za-z0-9_-]*$/);
    if (!match) {
      return items.length
        ? { prefix: items[0].label, start: items[0].start, end: items[0].end, items }
        : { prefix: "", start: pos, end: pos, items: [] };
    }

    const prefix = match[0];
    const start = pos - prefix.length;
    const lowerPrefix = prefix.toLowerCase();

    const snippetCandidates = [];
    const wordPool = new Set();

    const addLangWords = (l) => {
      if (l && WORDS[l]) {
        for (const w of WORDS[l].trim().split(/\s+/)) {
          if (w) wordPool.add(w);
        }
      }
    };

    const addLangSnips = (l) => {
      if (l && Array.isArray(activeSnippetsMap[l])) {
        for (const sn of activeSnippetsMap[l]) {
          snippetCandidates.push(sn);
        }
      }
    };

    if (lang) {
      addLangSnips(lang);
      addLangWords(lang);
    } else {
      Object.keys(activeSnippetsMap).forEach(addLangSnips);
      Object.keys(WORDS).forEach(addLangWords);
    }

    const docTokens = safeText.match(/[A-Za-z_][A-Za-z0-9_]{2,}/g);
    if (docTokens) {
      for (const tok of docTokens) {
        if (tok !== prefix) wordPool.add(tok);
      }
    }

    // Rank exact prefix snippets first, then startsWith snippets
    const exactSnips = [];
    const startsSnips = [];
    for (const sn of snippetCandidates) {
      const pLower = sn.prefix.toLowerCase();
      if (pLower === lowerPrefix) exactSnips.push(sn);
      else if (pLower.startsWith(lowerPrefix)) startsSnips.push(sn);
    }
    startsSnips.sort((a, b) => a.prefix.length - b.prefix.length || a.prefix.localeCompare(b.prefix));

    for (const sn of exactSnips.concat(startsSnips)) {
      if (items.length >= 8) break;
      if (!seenTexts.has(sn.body)) {
        seenTexts.add(sn.body);
        items.push({
          label: `${sn.prefix} ⇥ ${sn.description}`,
          insertText: sn.body,
          isSnippet: true,
          start,
          end: pos
        });
      }
    }

    // Words & smart callable functions (e.g. `pri` -> `print($0)`)
    const startsWith = [];
    const includesSub = [];
    for (const candidate of wordPool) {
      if (candidate === prefix) continue;
      const cLower = candidate.toLowerCase();
      if (cLower.startsWith(lowerPrefix)) {
        startsWith.push(candidate);
      } else if (prefix.length >= 2 && cLower.includes(lowerPrefix)) {
        includesSub.push(candidate);
      }
    }

    startsWith.sort((a, b) => a.length - b.length || a.localeCompare(b));
    includesSub.sort((a, b) => a.length - b.length || a.localeCompare(b));

    const callables = lang ? CALLABLE_WORDS[lang] : null;
    for (const w of startsWith.concat(includesSub)) {
      if (items.length >= 8) break;
      let insertText = w;
      let label = w;
      let isSnippet = false;

      if (lang === "rust" && RUST_MACROS.has(w)) {
        insertText = `${w}!($0)`;
        label = `${w}!()`;
        isSnippet = true;
      } else if (callables && callables.has(w)) {
        insertText = `${w}($0)`;
        label = `${w}()`;
        isSnippet = true;
      } else if (lang === "html" && HTML_KNOWN_TAGS.has(w) && !HTML_VOID_TAGS.has(w)) {
        insertText = `<${w}>$0</${w}>`;
        label = `<${w}>`;
        isSnippet = true;
      }

      if (!seenTexts.has(insertText)) {
        seenTexts.add(insertText);
        items.push({
          label,
          insertText,
          isSnippet,
          start,
          end: pos
        });
      }
    }

    return { prefix, start, end: pos, items: items.slice(0, 8) };
  }

  // VSCode-style auto-closing pairs by language
  function getAutoClosePair(charTyped, nextChar, fileName) {
    const lang = getLanguageFromFileName(fileName);
    const pairMap = { "(": ")", "[": "]", "{": "}" };

    if (pairMap[charTyped]) return pairMap[charTyped];

    if (charTyped === '"') {
      if (/[A-Za-z0-9_\\]/.test(nextChar || "")) return null;
      return '"';
    }

    if (charTyped === "'") {
      if (/[A-Za-z0-9_\\]/.test(nextChar || "")) return null;
      if (lang === "python" && nextChar === "'") return null;
      return "'";
    }

    if (charTyped === "`") {
      if (lang === "js" || lang === "html" || !lang) return "`";
    }

    return null;
  }

  function analyzeIssues(text, fileName) {
    const safeText = text || "";
    if (!safeText) return [];
    const lang = getLanguageFromFileName(fileName);
    const lines = safeText.split("\n");
    const issues = [];

    const pairs = { ")": "(", "]": "[", "}": "{" };
    const openers = { "(": ")", "[": "]", "{": "}" };
    const stack = [];

    let inBlockComment = false;
    let inTripleDouble = false;
    let inTripleSingle = false;

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const lineNum = lineIdx + 1;
      const line = lines[lineIdx];

      const trimmed = line.trim();
      if (
        trimmed.length > 0 &&
        !trimmed.startsWith("//") &&
        !trimmed.startsWith("/*") &&
        !trimmed.startsWith("*") &&
        !trimmed.startsWith("#") &&
        !trimmed.startsWith("<!--")
      ) {
        const leadingMatch = line.match(/^[ \t]+/);
        const leading = leadingMatch ? leadingMatch[0] : "";
        const hasSpace = leading.includes(" ");
        const hasTab = leading.includes("\t");

        if (hasSpace && hasTab) {
          issues.push({
            line: lineNum,
            kind: "indent",
            message: `Ln ${lineNum}: Mixed tabs and spaces in indentation`
          });
        } else if (lang === "python") {
          if (hasTab) {
            issues.push({
              line: lineNum,
              kind: "indent",
              message: `Ln ${lineNum}: Tab indentation in Python file (use spaces)`
            });
          } else if (leading.length % 2 !== 0 && leading.length % 4 !== 0) {
            issues.push({
              line: lineNum,
              kind: "indent",
              message: `Ln ${lineNum}: Odd indentation width (${leading.length} spaces)`
            });
          }
        } else if (hasSpace && leading.length % 2 !== 0) {
          issues.push({
            line: lineNum,
            kind: "indent",
            message: `Ln ${lineNum}: Odd space indentation (${leading.length} spaces)`
          });
        }
      }

      let inDouble = false;
      let inSingle = false;
      let inBacktick = false;
      let escaped = false;

      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const next = line[i + 1] || "";
        const next2 = line[i + 2] || "";

        if (inBlockComment) {
          if (ch === "*" && next === "/") {
            inBlockComment = false;
            i++;
          }
          continue;
        }
        if (inTripleDouble) {
          if (ch === '"' && next === '"' && next2 === '"') {
            inTripleDouble = false;
            i += 2;
          }
          continue;
        }
        if (inTripleSingle) {
          if (ch === "'" && next === "'" && next2 === "'") {
            inTripleSingle = false;
            i += 2;
          }
          continue;
        }

        if (escaped) {
          escaped = false;
          continue;
        }
        if (ch === "\\") {
          escaped = true;
          continue;
        }

        if (inDouble) {
          if (ch === '"') inDouble = false;
          continue;
        }
        if (inSingle) {
          if (ch === "'") inSingle = false;
          continue;
        }
        if (inBacktick) {
          if (ch === "`") inBacktick = false;
          continue;
        }

        if ((lang !== "python" && ch === "/" && next === "/") || (lang === "python" && ch === "#")) {
          break;
        }
        if (ch === "/" && next === "*") {
          inBlockComment = true;
          i++;
          continue;
        }
        if (lang === "python" && ch === '"' && next === '"' && next2 === '"') {
          inTripleDouble = true;
          i += 2;
          continue;
        }
        if (lang === "python" && ch === "'" && next === "'" && next2 === "'") {
          inTripleSingle = true;
          i += 2;
          continue;
        }

        if (ch === '"') { inDouble = true; continue; }
        if (ch === "'") { inSingle = true; continue; }
        if (ch === "`") { inBacktick = true; continue; }

        if (ch === "(" || ch === "[" || ch === "{") {
          stack.push({ char: ch, line: lineNum, col: i + 1 });
        } else if (ch === ")" || ch === "]" || ch === "}") {
          const expectedOpen = pairs[ch];
          if (!stack.length || stack[stack.length - 1].char !== expectedOpen) {
            issues.push({
              line: lineNum,
              kind: "bracket",
              message: `Ln ${lineNum}: Unmatched closing '${ch}'`
            });
          } else {
            stack.pop();
          }
        }
      }
    }

    for (const item of stack) {
      issues.push({
        line: item.line,
        kind: "bracket",
        message: `Ln ${item.line}: Unclosed '${item.char}' (expected '${openers[item.char]}')`
      });
    }

    issues.sort((a, b) => a.line - b.line);
    return issues.slice(0, 25);
  }

  global.TabSlateAutocomplete = {
    getLanguageFromFileName,
    getBoilerplate,
    getSuggestions,
    parseSnippetTemplate,
    expandHtmlEmmet,
    tryExpandTab,
    getAutoClosePair,
    analyzeIssues,
    initSnippets,
    initSnippetsFromFile: initSnippets,
    applySnippetsJsonText,
    clearSessionSnippetsOverride,
    getSnippetsRawText,
    isUsingSessionSnippets
  };
})(window);
