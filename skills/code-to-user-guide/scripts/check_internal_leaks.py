#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查输出文档是否泄漏代码内部标识符 / 内部术语。

用法：
    python3 check_internal_leaks.py <代码文件> <输出文档> [--allow 名称1 名称2 ...] [--blacklist 术语1 术语2 ...] [--min-len 2]

功能：
    1. 从代码文件提取标识符（函数名、变量名、参数名、配置键等，含 $ 前缀）；
    2. 检查输出文档中是否出现这些标识符（整词匹配）；
    3. 用 --blacklist 追加内部术语黑名单（如错误码、内部缩写）一并检查；
    4. --allow 声明合法出现的名称（如产品对外名称、必要的领域术语）；
    5. 退出码：0 = 未发现泄漏，1 = 发现泄漏，2 = 参数/文件错误。

说明：
    - 代码可以不是完整文件（支持公式、配置片段）；无法从代码提取标识符时给出提示。
    - 单字母标识符（如 s、k）默认忽略（--min-len 2），避免数学公式噪声；如需检查请调低。
    - 中文文档中的英文整词也会被匹配；刻意保留的公式符号可用 --allow 声明。
"""

import argparse
import re
import sys
from pathlib import Path

# 常见编程关键字 / 类型名 / 语言保留字，不作为待检查标识符
STOPWORDS = {
    # 通用关键字
    "if", "else", "elif", "for", "while", "do", "switch", "case", "break",
    "continue", "return", "void", "var", "let", "const", "function", "func",
    "def", "class", "struct", "interface", "enum", "namespace", "using",
    "import", "from", "export", "extends", "implements", "new", "delete",
    "null", "none", "true", "false", "this", "self", "super", "static",
    "public", "private", "protected", "virtual", "override", "try", "catch",
    "throw", "throws", "finally", "lambda", "async", "await", "yield",
    "in", "out", "ref", "typeof", "instanceof", "sizeof", "operator",
    "template", "typedef", "define", "include", "default", "goto", "with",
    "assert", "global", "nonlocal", "pass", "raise", "except", "del",
    "and", "or", "not", "is", "as",
    # 常见类型 / 内建
    "int", "float", "double", "char", "bool", "boolean", "string", "str",
    "list", "dict", "set", "tuple", "array", "object", "auto", "long",
    "short", "unsigned", "signed", "constexpr", "inline", "extern",
    "uniform", "varying", "attribute", "precision", "sampler", "vec2",
    "vec3", "vec4", "mat4", "main", "void",
    "true", "false", "null", "none",
}


def read_text(path: str) -> str:
    """按 UTF-8 读取文件，失败时回退到 GBK / latin-1。"""
    raw = Path(path).read_bytes()
    for enc in ("utf-8", "gbk", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def extract_identifiers(code: str, min_len: int) -> set:
    """提取代码中的标识符（含 $ 前缀），过滤关键字、类型名。"""
    tokens = re.findall(r"\$?[A-Za-z_][A-Za-z0-9_]*", code)
    ids = set()
    for token in tokens:
        name = token.lstrip("$")
        if len(name) < min_len:
            continue
        if name in STOPWORDS:
            continue
        ids.add(name)
    return ids


def find_leaks(doc: str, identifiers: set, blacklist: set) -> list:
    """返回 [(名称, 行号, 行内容)]，按名称排序。"""
    leaks = []
    lines = doc.splitlines()
    for name in sorted(identifiers | blacklist):
        pattern = re.compile(r"(?<![A-Za-z0-9_$])" + re.escape(name) + r"(?![A-Za-z0-9_])")
        for idx, line in enumerate(lines, 1):
            if pattern.search(line):
                leaks.append((name, idx, line.strip()[:140]))
    return leaks


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("code_file", help="代码输入文件（函数/公式/配置等）")
    parser.add_argument("doc_file", help="输出文档文件（待检查的用户文档）")
    parser.add_argument("--allow", nargs="*", default=[],
                        help="允许出现的名称（产品对外名称、必要术语），不视为泄漏")
    parser.add_argument("--blacklist", nargs="*", default=[],
                        help="额外检查的内部术语（错误码、内部缩写等）")
    parser.add_argument("--min-len", type=int, default=2,
                        help="忽略短于该长度的标识符（默认 2，忽略 s/k 等单字母）")
    args = parser.parse_args()

    try:
        code = read_text(args.code_file)
        doc = read_text(args.doc_file)
    except OSError as exc:
        print(f"错误：无法读取文件 - {exc}", file=sys.stderr)
        return 2

    identifiers = extract_identifiers(code, args.min_len)
    if not identifiers and not args.blacklist:
        print("提示：未从代码中提取到标识符（可能代码过短或全为公式），"
              "建议用 --blacklist 手动指定内部术语。")

    allowed = set(args.allow)
    identifiers -= allowed
    blacklist = set(args.blacklist) - allowed

    leaks = find_leaks(doc, identifiers, blacklist)
    if not leaks:
        print("✅ 未发现内部标识符/术语泄漏。")
        return 0

    print(f"❌ 发现 {len(leaks)} 处内部标识符/术语泄漏：")
    for name, line_no, content in leaks:
        print(f"  - [{name}] 第 {line_no} 行: {content}")
    print("提示：将内部名称替换为用户语言；确需保留的用 --allow 声明。")
    return 1


if __name__ == "__main__":
    sys.exit(main())
