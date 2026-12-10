;// Default TabSlate Snippets (enclosed as a JS object so it works offline & via file://)
window.TABSLATE_SNIPPETS = {
  "html": {
    "!": {
      "prefix": "!",
      "description": "HTML5 document",
      "body": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>${1:Document}</title>\n</head>\n<body>\n  $0\n</body>\n</html>"
    },
    "html5": {
      "prefix": "html5",
      "description": "HTML5 skeleton",
      "body": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>${1:Document}</title>\n</head>\n<body>\n  $0\n</body>\n</html>"
    },
    "h": {
      "prefix": "h",
      "description": "Heading <h1>",
      "body": "<h1>$0</h1>"
    },
    "h1": {
      "prefix": "h1",
      "description": "Heading <h1>",
      "body": "<h1>$0</h1>"
    },
    "h2": {
      "prefix": "h2",
      "description": "Heading <h2>",
      "body": "<h2>$0</h2>"
    },
    "h3": {
      "prefix": "h3",
      "description": "Heading <h3>",
      "body": "<h3>$0</h3>"
    },
    "p": {
      "prefix": "p",
      "description": "Paragraph <p>",
      "body": "<p>$0</p>"
    },
    "div": {
      "prefix": "div",
      "description": "Div container",
      "body": "<div class=\"${1:box}\">\n  $0\n</div>"
    },
    "span": {
      "prefix": "span",
      "description": "Inline <span>",
      "body": "<span>$0</span>"
    },
    "a": {
      "prefix": "a",
      "description": "Anchor link",
      "body": "<a href=\"${1:#}\">$0</a>"
    },
    "img": {
      "prefix": "img",
      "description": "Image tag",
      "body": "<img src=\"$1\" alt=\"$2\">$0"
    },
    "btn": {
      "prefix": "btn",
      "description": "Button element",
      "body": "<button type=\"${1:button}\">$0</button>"
    },
    "button": {
      "prefix": "button",
      "description": "Button element",
      "body": "<button type=\"${1:button}\">$0</button>"
    },
    "inp": {
      "prefix": "inp",
      "description": "Input field",
      "body": "<input type=\"${1:text}\" name=\"$2\" placeholder=\"$3\">$0"
    },
    "input": {
      "prefix": "input",
      "description": "Input field",
      "body": "<input type=\"${1:text}\" name=\"$2\">$0"
    },
    "form": {
      "prefix": "form",
      "description": "Form element",
      "body": "<form action=\"${1:#}\" method=\"${2:post}\">\n  $0\n</form>"
    },
    "ul": {
      "prefix": "ul",
      "description": "Unordered list",
      "body": "<ul>\n  <li>$0</li>\n</ul>"
    },
    "ol": {
      "prefix": "ol",
      "description": "Ordered list",
      "body": "<ol>\n  <li>$0</li>\n</ol>"
    },
    "li": {
      "prefix": "li",
      "description": "List item",
      "body": "<li>$0</li>"
    },
    "table": {
      "prefix": "table",
      "description": "Table structure",
      "body": "<table>\n  <thead>\n    <tr>\n      <th>${1:Header}</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td>$0</td>\n    </tr>\n  </tbody>\n</table>"
    },
    "link": {
      "prefix": "link",
      "description": "Stylesheet link",
      "body": "<link rel=\"stylesheet\" href=\"${1:styles.css}\">$0"
    },
    "linkcss": {
      "prefix": "linkcss",
      "description": "Stylesheet link",
      "body": "<link rel=\"stylesheet\" href=\"${1:styles.css}\">$0"
    },
    "script": {
      "prefix": "script",
      "description": "Script tag",
      "body": "<script src=\"${1:script.js}\"></script>$0"
    },
    "scriptjs": {
      "prefix": "scriptjs",
      "description": "Script tag",
      "body": "<script src=\"${1:script.js}\"></script>$0"
    },
    "style": {
      "prefix": "style",
      "description": "Style block",
      "body": "<style>\n  $0\n</style>"
    }
  },
  "css": {
    "df": {
      "prefix": "df",
      "description": "display: flex",
      "body": "display: flex;$0"
    },
    "dg": {
      "prefix": "dg",
      "description": "display: grid",
      "body": "display: grid;$0"
    },
    "flex": {
      "prefix": "flex",
      "description": "Flex container",
      "body": "display: flex;\nalign-items: ${1:center};\njustify-content: ${2:space-between};$0"
    },
    "grid": {
      "prefix": "grid",
      "description": "Grid container",
      "body": "display: grid;\ngrid-template-columns: repeat(${1:2}, 1fr);\ngap: ${2:12px};$0"
    },
    "media": {
      "prefix": "media",
      "description": "Media query",
      "body": "@media (max-width: ${1:640px}) {\n  $0\n}"
    },
    "bg": {
      "prefix": "bg",
      "description": "background",
      "body": "background: $0;"
    },
    "var": {
      "prefix": "var",
      "description": "CSS var()",
      "body": "var(--$0)"
    },
    "calc": {
      "prefix": "calc",
      "description": "CSS calc()",
      "body": "calc($0)"
    },
    "rgb": {
      "prefix": "rgb",
      "description": "CSS rgb()",
      "body": "rgb($1, $2, $3)$0"
    },
    "rgba": {
      "prefix": "rgba",
      "description": "CSS rgba()",
      "body": "rgba($1, $2, $3, ${4:0.5})$0"
    },
    "posa": {
      "prefix": "posa",
      "description": "position: absolute",
      "body": "position: absolute;$0"
    },
    "posr": {
      "prefix": "posr",
      "description": "position: relative",
      "body": "position: relative;$0"
    },
    "tac": {
      "prefix": "tac",
      "description": "text-align: center",
      "body": "text-align: center;$0"
    }
  },
  "python": {
    "print": {
      "prefix": "print",
      "description": "print()",
      "body": "print($0)"
    },
    "pri": {
      "prefix": "pri",
      "description": "print()",
      "body": "print($0)"
    },
    "inp": {
      "prefix": "inp",
      "description": "input()",
      "body": "input(\"$0\")"
    },
    "len": {
      "prefix": "len",
      "description": "len()",
      "body": "len($0)"
    },
    "ran": {
      "prefix": "ran",
      "description": "range()",
      "body": "range($0)"
    },
    "def": {
      "prefix": "def",
      "description": "Function definition",
      "body": "def ${1:func_name}($2):\n  $0"
    },
    "cls": {
      "prefix": "cls",
      "description": "Class definition",
      "body": "class ${1:ClassName}:\n  def __init__(self$2):\n    $0"
    },
    "for": {
      "prefix": "for",
      "description": "For loop",
      "body": "for ${1:item} in ${2:items}:\n  $0"
    },
    "fori": {
      "prefix": "fori",
      "description": "For range loop",
      "body": "for ${1:i} in range(${2:n}):\n  $0"
    },
    "if": {
      "prefix": "if",
      "description": "If statement",
      "body": "if ${1:cond}:\n  $0"
    },
    "ife": {
      "prefix": "ife",
      "description": "If / else statement",
      "body": "if ${1:cond}:\n  $2\nelse:\n  $0"
    },
    "while": {
      "prefix": "while",
      "description": "While loop",
      "body": "while ${1:cond}:\n  $0"
    },
    "try": {
      "prefix": "try",
      "description": "Try / except block",
      "body": "try:\n  $1\nexcept ${2:Exception} as ${3:err}:\n  $0"
    },
    "main": {
      "prefix": "main",
      "description": "Main entry guard",
      "body": "if __name__ == \"__main__\":\n  $0"
    }
  },
  "js": {
    "cl": {
      "prefix": "cl",
      "description": "console.log()",
      "body": "console.log($0);"
    },
    "log": {
      "prefix": "log",
      "description": "console.log()",
      "body": "console.log($0);"
    },
    "fn": {
      "prefix": "fn",
      "description": "Function declaration",
      "body": "function ${1:funcName}($2) {\n  $0\n}"
    },
    "afn": {
      "prefix": "afn",
      "description": "Async arrow function",
      "body": "const ${1:funcName} = async ($2) => {\n  $0\n};"
    },
    "arr": {
      "prefix": "arr",
      "description": "Arrow function",
      "body": "const ${1:fn} = ($2) => {\n  $0\n};"
    },
    "for": {
      "prefix": "for",
      "description": "For loop",
      "body": "for (let ${1:i} = 0; ${1:i} < ${2:arr}.length; ${1:i}++) {\n  $0\n}"
    },
    "forof": {
      "prefix": "forof",
      "description": "For...of loop",
      "body": "for (const ${1:item} of ${2:items}) {\n  $0\n}"
    },
    "if": {
      "prefix": "if",
      "description": "If statement",
      "body": "if (${1:cond}) {\n  $0\n}"
    },
    "qs": {
      "prefix": "qs",
      "description": "querySelector()",
      "body": "document.querySelector(\"$1\")$0"
    },
    "ael": {
      "prefix": "ael",
      "description": "addEventListener()",
      "body": "addEventListener(\"${1:click}\", (${2:e}) => {\n  $0\n});"
    },
    "try": {
      "prefix": "try",
      "description": "Try / catch block",
      "body": "try {\n  $1\n} catch (${2:err}) {\n  $0\n}"
    }
  },
  "c": {
    "pr": {
      "prefix": "pr",
      "description": "printf()",
      "body": "printf(\"$0\\n\");"
    },
    "printf": {
      "prefix": "printf",
      "description": "printf()",
      "body": "printf(\"$0\");"
    },
    "sc": {
      "prefix": "sc",
      "description": "scanf()",
      "body": "scanf(\"${1:%d}\", &${2:var});$0"
    },
    "inc": {
      "prefix": "inc",
      "description": "#include <>",
      "body": "#include <${1:stdio.h}>$0"
    },
    "main": {
      "prefix": "main",
      "description": "main() function",
      "body": "int main(void) {\n  $0\n  return 0;\n}"
    },
    "for": {
      "prefix": "for",
      "description": "For loop",
      "body": "for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n  $0\n}"
    },
    "if": {
      "prefix": "if",
      "description": "If statement",
      "body": "if (${1:cond}) {\n  $0\n}"
    },
    "fn": {
      "prefix": "fn",
      "description": "Function definition",
      "body": "${1:void} ${2:func_name}(${3:void}) {\n  $0\n}"
    }
  },
  "cpp": {
    "cout": {
      "prefix": "cout",
      "description": "std::cout <<",
      "body": "std::cout << $0 << std::endl;"
    },
    "cin": {
      "prefix": "cin",
      "description": "std::cin >>",
      "body": "std::cin >> $0;"
    },
    "vec": {
      "prefix": "vec",
      "description": "std::vector<>",
      "body": "std::vector<${1:int}> ${2:v};$0"
    },
    "for": {
      "prefix": "for",
      "description": "For loop",
      "body": "for (int ${1:i} = 0; ${1:i} < ${2:n}; ++${1:i}) {\n  $0\n}"
    },
    "forr": {
      "prefix": "forr",
      "description": "Range-based for loop",
      "body": "for (const auto& ${1:item} : ${2:items}) {\n  $0\n}"
    },
    "if": {
      "prefix": "if",
      "description": "If statement",
      "body": "if (${1:cond}) {\n  $0\n}"
    },
    "cls": {
      "prefix": "cls",
      "description": "Class definition",
      "body": "class ${1:ClassName} {\npublic:\n  ${1:ClassName}() = default;\n  $0\n};"
    }
  },
  "java": {
    "psvm": {
      "prefix": "psvm",
      "description": "Main method",
      "body": "public static void main(String[] args) {\n  $0\n}"
    },
    "sout": {
      "prefix": "sout",
      "description": "System.out.println()",
      "body": "System.out.println($0);"
    },
    "for": {
      "prefix": "for",
      "description": "For loop",
      "body": "for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n  $0\n}"
    },
    "fore": {
      "prefix": "fore",
      "description": "Enhanced for-each",
      "body": "for (var ${1:item} : ${2:items}) {\n  $0\n}"
    },
    "if": {
      "prefix": "if",
      "description": "If statement",
      "body": "if (${1:cond}) {\n  $0\n}"
    },
    "cls": {
      "prefix": "cls",
      "description": "Class definition",
      "body": "public class ${1:Main} {\n  $0\n}"
    }
  },
  "rust": {
    "pl": {
      "prefix": "pl",
      "description": "println!()",
      "body": "println!(\"$0\");"
    },
    "println": {
      "prefix": "println",
      "description": "println!()",
      "body": "println!(\"$0\");"
    },
    "fn": {
      "prefix": "fn",
      "description": "Function definition",
      "body": "fn ${1:func_name}($2) {\n  $0\n}"
    },
    "if": {
      "prefix": "if",
      "description": "If statement",
      "body": "if ${1:cond} {\n  $0\n}"
    },
    "match": {
      "prefix": "match",
      "description": "Match expression",
      "body": "match ${1:value} {\n  $0\n  _ => {}\n}"
    },
    "struct": {
      "prefix": "struct",
      "description": "Struct definition",
      "body": "struct ${1:StructName} {\n  $0\n}"
    },
    "impl": {
      "prefix": "impl",
      "description": "Impl block",
      "body": "impl ${1:TypeName} {\n  $0\n}"
    },
    "test": {
      "prefix": "test",
      "description": "Unit test",
      "body": "#[test]\nfn ${1:it_works}() {\n  $0\n}"
    }
  }
};
