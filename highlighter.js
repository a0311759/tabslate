// Lightweight Multi-Language Syntax Highlighter
// Supports: HTML, CSS, JSON, XML, Python, C, C++, Java, Rust, C#, Go, JavaScript
(function (global) {
  "use strict";

  const EXT_MAP = {
    html: "html", htm: "html", svg: "html",
    xml: "xml", xsl: "xml", xslt: "xml", xsd: "xml", plist: "xml", rss: "xml", atom: "xml",
    json: "json", jsonc: "json", json5: "json", geojson: "json", webmanifest: "json",
    css: "css", scss: "css",
    js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript", ts: "javascript",
    py: "python", pyw: "python",
    c: "c", h: "c",
    cpp: "cpp", cc: "cpp", cxx: "cpp", hpp: "cpp", hh: "cpp", hxx: "cpp",
    java: "java",
    rs: "rust",
    cs: "csharp",
    go: "go"
  };

  function makeSet(str) {
    return new Set(str.trim().split(/\s+/));
  }

  const LANGS = {
    javascript: {
      lineComment: true, blockComment: true, backticks: true,
      keywords: makeSet(`
        async await break case catch class const continue debugger default delete do else
        export extends finally for from function if import in instanceof let new of return
        static super switch this throw try typeof var void while with yield as get set
      `),
      types: makeSet(`
        Array Boolean Date Error Function JSON Map Math Number Object Promise Proxy
        Reflect RegExp Set String Symbol WeakMap WeakSet BigInt Int32Array Uint8Array
        console document window globalThis fetch localStorage sessionStorage
      `),
      constants: makeSet("true false null undefined NaN Infinity")
    },
    python: {
      hashComment: true, tripleQuotes: true, decorators: true,
      keywords: makeSet(`
        and as assert async await break case class continue def del elif else except
        finally for from global if import in is lambda match nonlocal not or pass
        raise return try while with yield
      `),
      types: makeSet(`
        int float str bool list dict set tuple bytes bytearray complex object type
        range len print input open super self cls Exception ValueError TypeError
        KeyError IndexError RuntimeError enumerate zip map filter sum min max abs sorted
      `),
      constants: makeSet("True False None Ellipsis NotImplemented")
    },
    c: {
      lineComment: true, blockComment: true, preprocessor: true, singleCharOnly: true,
      keywords: makeSet(`
        auto break case const continue default do else enum extern for goto if inline
        register restrict return sizeof static struct switch typedef union volatile while
      `),
      types: makeSet(`
        void char short int long float double signed unsigned bool _Bool size_t ssize_t
        ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t
        FILE printf scanf malloc calloc realloc free memcpy memset strlen
      `),
      constants: makeSet("NULL true false EOF")
    },
    cpp: {
      lineComment: true, blockComment: true, preprocessor: true, singleCharOnly: true,
      keywords: makeSet(`
        alignas alignof and and_eq asm auto bitand bitor break case catch class compl
        concept const consteval constexpr constinit const_cast continue co_await
        co_return co_yield decltype default delete do dynamic_cast else enum explicit
        export extern for friend goto if inline mutable namespace new noexcept not
        not_eq operator or or_eq private protected public register reinterpret_cast
        requires return sizeof static static_assert static_cast struct switch template
        this thread_local throw try typedef typeid typename union using virtual
        volatile while xor xor_eq override final
      `),
      types: makeSet(`
        void bool char char8_t char16_t char32_t wchar_t short int long float double
        signed unsigned size_t std string vector map unordered_map set unordered_set
        pair tuple array deque queue stack unique_ptr shared_ptr weak_ptr optional
        variant cout cin cerr endl move forward
      `),
      constants: makeSet("true false nullptr NULL")
    },
    java: {
      lineComment: true, blockComment: true, decorators: true, singleCharOnly: true,
      keywords: makeSet(`
        abstract assert break case catch class const continue default do else enum
        extends final finally for goto if implements import instanceof interface native
        new package private protected public record return sealed permits static
        strictfp super switch synchronized this throw throws transient try var volatile
        while yield non-sealed
      `),
      types: makeSet(`
        void boolean byte char short int long float double String Object Class System
        Math Integer Long Double Boolean Character List ArrayList Map HashMap Set
        HashSet Optional Stream Thread Runnable Exception RuntimeException Override
      `),
      constants: makeSet("true false null")
    },
    rust: {
      lineComment: true, blockComment: true, rustAttrs: true, macros: true, lifetimes: true, singleCharOnly: true,
      keywords: makeSet(`
        as async await break const continue crate dyn else enum extern fn for if impl
        in let loop match mod move mut pub ref return self Self static struct super
        trait type unsafe use where while union
      `),
      types: makeSet(`
        i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str
        String Vec Box Rc Arc Cell RefCell Option Result HashMap HashSet BTreeMap
        Slice Copy Clone Debug Default Drop Iterator IntoIterator Send Sync
      `),
      constants: makeSet("true false Some None Ok Err")
    },
    csharp: {
      lineComment: true, blockComment: true, preprocessor: true, singleCharOnly: true,
      keywords: makeSet(`
        abstract as async await base break case catch checked class const continue
        default delegate do else enum event explicit extern finally fixed for foreach
        goto if implicit in init interface internal is lock namespace new operator out
        override params partial private protected public readonly record ref required
        return sealed sizeof stackalloc static struct switch this throw try typeof
        unchecked unsafe using var virtual volatile where while yield get set value
      `),
      types: makeSet(`
        void bool byte sbyte char decimal double float int uint nint nuint long ulong
        short ushort object string dynamic Console Task ValueTask List Dictionary
        HashSet IEnumerable Action Func StringBuilder Math Exception DateTime Guid
      `),
      constants: makeSet("true false null")
    },
    go: {
      lineComment: true, blockComment: true, backticks: true, singleCharOnly: true,
      keywords: makeSet(`
        break case chan const continue default defer else fallthrough for func go goto
        if import interface map package range return select struct switch type var
      `),
      types: makeSet(`
        any bool byte comparable complex64 complex128 error float32 float64 int int8
        int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr
        append cap clear close complex copy delete imag len make max min new panic
        print println real recover fmt
      `),
      constants: makeSet("true false nil iota")
    }
  };

  // Union sets for Auto mode (highlights mixed code snippets in .txt files)
  const AUTO_KEYWORDS = new Set();
  const AUTO_TYPES = new Set();
  const AUTO_CONSTANTS = new Set();
  Object.values(LANGS).forEach((cfg) => {
    cfg.keywords.forEach((w) => AUTO_KEYWORDS.add(w));
    cfg.types.forEach((w) => AUTO_TYPES.add(w));
    cfg.constants.forEach((w) => AUTO_CONSTANTS.add(w));
  });

  const CSS_KEYWORDS = makeSet(`
    important from to and not only all screen print auto none inherit initial unset
    revert flex inline-flex grid inline-grid block inline inline-block relative
    absolute fixed sticky hidden visible scroll clip solid dashed dotted double
    transparent currentColor bold normal italic pointer default center start end
    space-between space-around stretch wrap nowrap column row
  `);

  function esc(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function span(cls, rawText) {
    return `<span class="${cls}">${esc(rawText)}</span>`;
  }

  function detectLanguage(fileName) {
    if (!fileName) return "auto";
    const dot = fileName.lastIndexOf(".");
    if (dot === -1) return "auto";
    const ext = fileName.slice(dot + 1).toLowerCase();
    return EXT_MAP[ext] || "auto";
  }

  function highlightHtmlTag(tagText) {
    const tagRe = /(<\/?)([a-zA-Z][\w:-]*)|([a-zA-Z_:][\w:.-]*)(?=\s*=)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\/?>)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = tagRe.exec(tagText)) !== null) {
      if (m.index > last) out += esc(tagText.slice(last, m.index));
      if (m[1] && m[2]) {
        out += esc(m[1]) + span("tok-tag", m[2]);
      } else if (m[3]) {
        out += span("tok-attr", m[3]);
      } else if (m[4]) {
        out += span("tok-str", m[4]);
      } else if (m[5]) {
        out += esc(m[5]);
      }
      last = tagRe.lastIndex;
    }
    if (last < tagText.length) out += esc(tagText.slice(last));
    return out;
  }

  function highlightCSS(code) {
    const cssRe = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|@[a-zA-Z-]+|#[0-9a-fA-F]{3,8}\b|!important\b|::?[a-zA-Z-]+|(--[a-zA-Z0-9_-]+|[a-zA-Z-]+)(?=\s*:(?!:|[a-zA-Z-]))|([a-zA-Z_-][\w-]*)(?=\s*\()|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|dvh|dvw|svh|lvh|ch|ex|fr|s|ms|deg|rad|turn|vmin|vmax)?\b|\b[a-zA-Z-]+\b/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = cssRe.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("/*")) {
        out += span("tok-com", tok);
      } else if (tok[0] === '"' || tok[0] === "'") {
        out += span("tok-str", tok);
      } else if (tok[0] === "@") {
        out += span("tok-meta", tok);
      } else if (tok[0] === "#") {
        out += span("tok-const", tok);
      } else if (tok === "!important") {
        out += span("tok-kw", tok);
      } else if (tok[0] === ":") {
        out += span("tok-tag", tok);
      } else if (m[1]) {
        out += span("tok-attr", m[1]);
      } else if (m[2]) {
        out += span("tok-fn", m[2]);
      } else if (/^\d/.test(tok)) {
        out += span("tok-num", tok);
      } else if (CSS_KEYWORDS.has(tok)) {
        out += span("tok-kw", tok);
      } else {
        out += esc(tok);
      }
      last = cssRe.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  // Optimized single-pass JSON tokenizer (handles standard JSON, JSONC comments, keys, strings, numbers, booleans/null)
  function highlightJSON(code) {
    const jsonRe = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|("(?:\\.|[^"\\\n])*")(\s*:)?|\b-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b(?:true|false|null)\b/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = jsonRe.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("//") || tok.startsWith("/*")) {
        out += span("tok-com", tok);
      } else if (m[1]) {
        if (m[2]) {
          // JSON property key vs colon separator
          const colonIdx = m[2].indexOf(":");
          const ws = m[2].slice(0, colonIdx);
          const rest = m[2].slice(colonIdx);
          out += span("tok-attr", m[1]) + esc(ws + rest);
        } else {
          out += span("tok-str", m[1]);
        }
      } else if (tok === "true" || tok === "false" || tok === "null") {
        out += span("tok-const", tok);
      } else {
        out += span("tok-num", tok);
      }
      last = jsonRe.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  // Optimized single-pass XML tokenizer (handles comments, prologs/CDATA, tags, attributes, entities)
  function highlightXML(code) {
    const xmlRe = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/?[a-zA-Z_:][\w:.-]*(?:\s+[^<>]*?)?\/?>|&[a-zA-Z0-9#._-]+;/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = xmlRe.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("<!--")) {
        out += span("tok-com", tok);
      } else if (tok.startsWith("<?") || tok.startsWith("<![CDATA[")) {
        out += span("tok-meta", tok);
      } else if (tok[0] === "&") {
        out += span("tok-const", tok);
      } else {
        out += highlightHtmlTag(tok);
      }
      last = xmlRe.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  function highlightHTML(code) {
    const htmlRe = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|(<style\b[^>]*>)([\s\S]*?)(<\/style>)|(<script\b[^>]*>)([\s\S]*?)(<\/script>)|<\/?[a-zA-Z][\w:-]*(?:\s+[^<>]*?)?\/?>|&[a-zA-Z0-9#]+;/gi;
    let out = "";
    let last = 0;
    let m;
    while ((m = htmlRe.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("<!--")) {
        out += span("tok-com", tok);
      } else if (/^<!doctype/i.test(tok)) {
        out += span("tok-meta", tok);
      } else if (m[1] && m[3]) {
        out += highlightHtmlTag(m[1]) + highlightCSS(m[2]) + highlightHtmlTag(m[3]);
      } else if (m[4] && m[6]) {
        out += highlightHtmlTag(m[4]) + highlightCodeLang(m[5], LANGS.javascript, COMPILED_RE.javascript) + highlightHtmlTag(m[6]);
      } else if (tok[0] === "&") {
        out += span("tok-const", tok);
      } else {
        out += highlightHtmlTag(tok);
      }
      last = htmlRe.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  function buildCodeRegex(cfg) {
    const parts = [];
    if (cfg.blockComment) parts.push("\\/\\*[\\s\\S]*?\\*\\/");
    if (cfg.lineComment) parts.push("\\/\\/[^\\n]*");
    if (cfg.hashComment) parts.push("#[^\\n]*");
    if (cfg.tripleQuotes) parts.push('"{3}[\\s\\S]*?(?:"{3}|$)|\'{3}[\\s\\S]*?(?:\'{3}|$)');
    if (cfg.backticks) parts.push("`(?:\\\\.|[^`\\\\])*`");
    if (cfg.singleCharOnly) {
      parts.push('"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\(?:x[0-9a-fA-F]{2}|u\\{[0-9a-fA-F]+\\}|u[0-9a-fA-F]{4}|.)|[^\'\\\\\\n])\'');
    } else {
      parts.push('"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'');
    }
    if (cfg.rustAttrs) parts.push("#!?\\[[^\\]]*\\]");
    if (cfg.preprocessor) parts.push("^[ \\t]*#[a-zA-Z_]\\w*");
    if (cfg.decorators) parts.push("@[a-zA-Z_][\\w.]*");
    if (cfg.lifetimes) parts.push("'[a-zA-Z_]\\w*\\b");
    if (cfg.macros) parts.push("\\b[a-zA-Z_]\\w*!");
    parts.push("\\b0[xX][0-9a-fA-F_]+\\b|\\b0[bB][01_]+\\b|\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?[fFlLuU]*\\b");
    parts.push("\\b[a-zA-Z_]\\w*\\b(?=\\s*\\()|\\b[a-zA-Z_]\\w*\\b");
    return new RegExp(parts.join("|"), "gm");
  }

  const COMPILED_RE = {};
  Object.keys(LANGS).forEach((name) => {
    COMPILED_RE[name] = buildCodeRegex(LANGS[name]);
  });

  function highlightCodeLang(code, cfg, compiledRe) {
    const re = compiledRe || buildCodeRegex(cfg);
    re.lastIndex = 0;
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const tok = m[0];
      const ch = tok[0];

      if ((cfg.blockComment && tok.startsWith("/*")) ||
          (cfg.lineComment && tok.startsWith("//")) ||
          (cfg.hashComment && ch === "#")) {
        out += span("tok-com", tok);
      } else if (ch === '"' || ch === "`" || (ch === "'" && (!cfg.lifetimes || (tok.length > 1 && tok[tok.length - 1] === "'")))) {
        out += span("tok-str", tok);
      } else if ((cfg.rustAttrs && (tok.startsWith("#[") || tok.startsWith("#!["))) ||
                 (cfg.preprocessor && /^\s*#/.test(tok)) ||
                 (cfg.decorators && ch === "@") ||
                 (cfg.lifetimes && ch === "'")) {
        out += span("tok-meta", tok);
      } else if (cfg.macros && tok.endsWith("!")) {
        out += span("tok-fn", tok);
      } else if (/^\d/.test(tok)) {
        out += span("tok-num", tok);
      } else if (cfg.keywords.has(tok)) {
        out += span("tok-kw", tok);
      } else if (cfg.constants.has(tok)) {
        out += span("tok-const", tok);
      } else if (cfg.types.has(tok)) {
        out += span("tok-type", tok);
      } else {
        const isCall = /^\s*\(/.test(code.slice(re.lastIndex));
        out += isCall ? span("tok-fn", tok) : esc(tok);
      }
      last = re.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  // Universal Auto Highlighter (handles HTML, XML, JSON, CSS, and all 8 programming languages)
  const AUTO_RE = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|`(?:\\.|[^`\\])*`|("(?:\\.|[^"\\\n])*"\s*:)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|<\/?[a-zA-Z_:][\w:.-]*(?:\s+[^<>]*?)?\/?>|#!?\[[^\]]*\]|^[ \t]*#(?:include|define|ifdef|ifndef|endif|pragma|if|else|elif|region|endregion|undef)\b|#[0-9a-fA-F]{3,8}\b|#[^\n]*|@[a-zA-Z_-][\w.-]*|\b[a-zA-Z_]\w*!|([a-zA-Z-]+)(?=\s*:(?!:|[a-zA-Z-]))|\b0[xX][0-9a-fA-F_]+\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|dvh|dvw|s|ms|deg)?\b|\b[a-zA-Z_-][\w-]*\b/gm;

  function highlightAuto(code) {
    AUTO_RE.lastIndex = 0;
    let out = "";
    let last = 0;
    let m;
    while ((m = AUTO_RE.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const tok = m[0];
      const ch = tok[0];

      if (tok.startsWith("<!--") || tok.startsWith("/*") || tok.startsWith("//")) {
        out += span("tok-com", tok);
      } else if (tok.startsWith("<?") || tok.startsWith("<![CDATA[")) {
        out += span("tok-meta", tok);
      } else if (m[1]) {
        const colonIdx = m[1].lastIndexOf(":");
        const keyPart = m[1].slice(0, colonIdx);
        const tailPart = m[1].slice(colonIdx);
        out += span("tok-attr", keyPart) + esc(tailPart);
      } else if (ch === '"' || ch === "'" || ch === "`") {
        out += span("tok-str", tok);
      } else if (ch === "<") {
        out += highlightHtmlTag(tok);
      } else if (tok.startsWith("#[") || tok.startsWith("#![") || ch === "@" ||
                 /^\s*#(?:include|define|ifdef|ifndef|endif|pragma|if|else|elif|region|endregion|undef)\b/.test(tok)) {
        out += span("tok-meta", tok);
      } else if (/^#[0-9a-fA-F]{3,8}$/.test(tok)) {
        out += span("tok-const", tok);
      } else if (ch === "#") {
        out += span("tok-com", tok);
      } else if (tok.endsWith("!")) {
        out += span("tok-fn", tok);
      } else if (m[2] && !AUTO_KEYWORDS.has(m[2])) {
        out += span("tok-attr", m[2]);
      } else if (/^\d/.test(tok)) {
        out += span("tok-num", tok);
      } else if (AUTO_KEYWORDS.has(tok)) {
        out += span("tok-kw", tok);
      } else if (AUTO_CONSTANTS.has(tok)) {
        out += span("tok-const", tok);
      } else if (AUTO_TYPES.has(tok)) {
        out += span("tok-type", tok);
      } else {
        const isCall = /^\s*\(/.test(code.slice(AUTO_RE.lastIndex));
        out += isCall ? span("tok-fn", tok) : esc(tok);
      }
      last = AUTO_RE.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  function highlight(code, lang) {
    if (!code) return "";
    let html;
    if (lang === "plain") {
      html = esc(code);
    } else if (lang === "html") {
      html = highlightHTML(code);
    } else if (lang === "xml") {
      html = highlightXML(code);
    } else if (lang === "json") {
      html = highlightJSON(code);
    } else if (lang === "css") {
      html = highlightCSS(code);
    } else if (LANGS[lang]) {
      html = highlightCodeLang(code, LANGS[lang], COMPILED_RE[lang]);
    } else {
      html = highlightAuto(code);
    }
    // Preserve trailing newline height inside <pre>
    return code.endsWith("\n") ? html + " " : html;
  }

  global.TabSlateHighlighter = {
    detectLanguage,
    highlight,
    MAX_HIGHLIGHT_CHARS: 200000
  };
})(window);
