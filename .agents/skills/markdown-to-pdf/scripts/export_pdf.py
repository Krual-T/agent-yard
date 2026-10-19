"""Render local Markdown with the owner's formal Chinese report typography."""

import argparse
import html
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
from urllib.parse import unquote, urlsplit

from markdown_it import MarkdownIt


HERE = Path(__file__).resolve().parent
FONTS = HERE.parent / "assets/fonts"
DEFAULT_RUNTIME = Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs"


def require_font(family):
    resolved = subprocess.check_output(
        ["fc-match", "--format=%{family}", family], text=True
    ).strip()
    if family.casefold() not in {s.strip().casefold() for s in resolved.split(",")}:
        raise SystemExit(f"Missing font {family!r}; fontconfig substituted {resolved!r}. "
                         "Provide the font or explicitly choose an approved replacement.")


def font_css(family, font_file):
    if font_file is None:
        require_font(family)
        return ""
    path = font_file.resolve(strict=True)
    families = subprocess.check_output(
        ["fc-scan", "--format=%{family}\\n", str(path)], text=True
    ).strip()
    if family.casefold() not in {s.strip().casefold() for line in families.splitlines()
                                for s in line.split(",")}:
        raise SystemExit(f"{path} does not contain {family!r}; found {families!r}.")
    return "@font-face { font-family: " + json.dumps(family) + "; src: url(" \
           + json.dumps(path.as_uri()) + "); font-weight: 400; font-style: normal; }\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--song-font", default="SimSun")
    parser.add_argument("--hei-font", default="SimHei")
    parser.add_argument("--song-file", type=Path, default=FONTS / "simsun.ttc",
                        help="Original Song font; defaults to the skill's assets/fonts")
    parser.add_argument("--hei-file", type=Path, default=FONTS / "SimHei.ttf",
                        help="Original Hei font; defaults to the skill's assets/fonts")
    parser.add_argument("--latin-file", type=Path, default=FONTS / "Times New Roman.ttf",
                        help="Original Times New Roman font; defaults to the skill's assets/fonts")
    parser.add_argument("--css", type=Path)
    parser.add_argument("--chrome", default=shutil.which("google-chrome") or shutil.which("chromium"))
    parser.add_argument("--playwright-module", type=Path,
                        default=Path(os.environ.get("CODEX_PLAYWRIGHT_MODULE", DEFAULT_RUNTIME)))
    args = parser.parse_args()
    faces = font_css(args.song_font, args.song_file) + font_css(args.hei_font, args.hei_file)
    faces += font_css("Times New Roman", args.latin_file)
    if not args.chrome or not args.playwright_module.is_file():
        parser.error("Chrome and Playwright must be available; pass --chrome / --playwright-module.")

    source = args.source.resolve()
    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    md = MarkdownIt("commonmark").enable("table")
    content = source.read_text(encoding="utf-8")
    # Wiki metadata describes the source; it is not part of the printed report.
    content = re.sub(r"\A---\r?\n.*?\r?\n---(?:\r?\n|$)", "", content, count=1, flags=re.S)
    tokens = md.parse(content)
    title = source.stem
    for index, token in enumerate(tokens):
        if token.type == "heading_open" and token.tag == "h1":
            title = tokens[index + 1].content
            break
    image_count = 0
    for token in tokens:
        for child in token.children or []:
            if child.type != "image":
                continue
            ref = child.attrGet("src")
            url = urlsplit(ref)
            if not url.scheme:
                local = source.parent / unquote(url.path)
                vector = local.with_suffix(".svg")
                if vector.is_file():
                    local = vector
                if not local.is_file():
                    raise FileNotFoundError(local)
                child.attrSet("src", local.resolve().as_uri())
            image_count += 1
    css = faces + ":root { --song-font: " + json.dumps(args.song_font) + "; --hei-font: " \
          + json.dumps(args.hei_font) + '; --latin-font: "Times New Roman"; }\n'
    css += (HERE.parent / "assets/print.css").read_text(encoding="utf-8")
    if args.css:
        css += "\n" + args.css.read_text(encoding="utf-8")
    html_path = output.with_suffix(".html")
    html_path.write_text('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
                         '<title>' + html.escape(title) + '</title><style>' + css
                         + '</style></head><body>' + md.renderer.render(tokens, md.options, {})
                         + '</body></html>', encoding="utf-8")
    subprocess.run(["node", str(HERE / "print_pdf.mjs"), args.playwright_module.resolve().as_uri(),
                    args.chrome, html_path.as_uri(), str(output)], check=True)
    print(json.dumps({"pdf": str(output), "images": image_count,
                      "fonts": [args.song_font, args.hei_font, "Times New Roman"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
