"""Command line: persian-text clean|stats|slug|words [file]"""
from __future__ import annotations

import argparse
import json
import sys

from .analyze import readability, slugify, word_count
from .normalize import clean
from .numbers import number_to_words


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="persian-text",
                                description="ابزار متن فارسی / Persian text tool")
    sub = p.add_subparsers(dest="cmd", required=True)
    for name in ("clean", "stats", "slug"):
        sp = sub.add_parser(name)
        sp.add_argument("file", nargs="?", help="input file (default: stdin)")
    wp = sub.add_parser("words")
    wp.add_argument("number", type=int)
    args = p.parse_args(argv)

    if args.cmd == "words":
        print(number_to_words(args.number))
        return 0
    text = (open(args.file, encoding="utf-8").read() if args.file
            else sys.stdin.read())
    if args.cmd == "clean":
        print(clean(text))
    elif args.cmd == "slug":
        print(slugify(text, persian=True))
    else:
        print(json.dumps({"words": word_count(text),
                          **readability(text)}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
