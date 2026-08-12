#!/usr/bin/env python3
"""Render free-form periodic analyses into local, standalone visual reports."""

from __future__ import annotations

import argparse
import html
import os
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

from report_common import parse_frontmatter


PERIOD_LABELS = {
    "day": "日报",
    "week": "周报",
    "month": "月报",
    "year": "年报",
}

TOKEN_RE = re.compile(
    r"`([^`]+)`|\[([^\]\n]+)\]\(([^)\n]+)\)|\*\*([^*\n]+)\*\*|(?<!\*)\*([^*\n]+)\*(?!\*)"
)
HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*$")
LIST_RE = re.compile(r"^\s*([-*+]|\d+[.)])\s+(.+)$")
TABLE_DIVIDER_RE = re.compile(r"^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$")


@dataclass(frozen=True)
class Section:
    title: str
    anchor: str
    markdown: str
    tone: str


def default_output_root(bundle: Path) -> Path:
    return bundle.resolve() / "evidence" / "visualizations" / "periodic-reports"


def report_output_path(bundle: Path, analysis: Path, output_root: Path) -> Path:
    relative_parent = analysis.resolve().parent.relative_to(bundle.resolve())
    return output_root.resolve() / relative_parent / "index.html"


def classify_heading(title: str) -> str:
    normalized = title.lower()
    if any(word in normalized for word in ("风险", "阻塞", "问题", "未闭环", "失败", "限制")):
        return "risk"
    if any(word in normalized for word in ("下一", "行动", "计划", "接续", "待办", "重点")):
        return "action"
    if any(word in normalized for word in ("结果", "成果", "产出", "完成", "影响")):
        return "result"
    if any(word in normalized for word in ("决定", "判断", "取舍", "调整", "转折")):
        return "decision"
    return "neutral"


def split_sections(body: str) -> tuple[str, list[Section]]:
    lines = body.splitlines()
    document_title = ""
    for index, line in enumerate(lines):
        match = HEADING_RE.match(line)
        if match and len(match.group(1)) == 1:
            document_title = match.group(2).strip()
            lines = lines[:index] + lines[index + 1 :]
            break

    sections: list[Section] = []
    prelude = ""
    current_title = ""
    current_lines: list[str] = []

    def append_section() -> None:
        nonlocal prelude
        content = "\n".join(current_lines).strip()
        if not content and not current_title:
            return
        if not current_title:
            prelude = content
            return
        sections.append(
            Section(
                title=current_title,
                anchor=f"section-{len(sections) + 1}",
                markdown=content,
                tone=classify_heading(current_title),
            )
        )

    for line in lines:
        match = HEADING_RE.match(line)
        if match and len(match.group(1)) == 2:
            append_section()
            current_title = match.group(2).strip()
            current_lines = []
        else:
            current_lines.append(line)
    append_section()

    if prelude and sections:
        first = sections[0]
        sections[0] = Section(
            title=first.title,
            anchor=first.anchor,
            markdown=prelude + "\n\n" + first.markdown,
            tone=first.tone,
        )
    if not sections:
        sections = [Section("报告正文", "section-1", prelude or body.strip(), "neutral")]
    return document_title, sections


def rewrite_link(destination: str, source_dir: Path, output_dir: Path) -> str:
    destination = destination.strip()
    if destination.startswith("<") and destination.endswith(">"):
        destination = destination[1:-1]
    parts = destination.split(maxsplit=1)
    target = parts[0]
    parsed = urlsplit(target)
    if parsed.scheme or target.startswith("#"):
        return "#" if parsed.scheme.lower() in {"javascript", "data"} else target
    path_part, separator, fragment = target.partition("#")
    resolved = (source_dir / path_part).resolve()
    relative = Path(os.path.relpath(resolved, output_dir)).as_posix()
    return relative + (separator + fragment if separator else "")


def render_inline(value: str, source_dir: Path, output_dir: Path) -> str:
    chunks: list[str] = []
    cursor = 0
    for match in TOKEN_RE.finditer(value):
        chunks.append(html.escape(value[cursor : match.start()]))
        code, label, destination, strong, emphasis = match.groups()
        if code is not None:
            chunks.append(f"<code>{html.escape(code)}</code>")
        elif label is not None and destination is not None:
            href = rewrite_link(destination, source_dir, output_dir)
            external = bool(urlsplit(href).scheme in {"http", "https"})
            attributes = ' target="_blank" rel="noreferrer"' if external else ""
            chunks.append(
                f'<a href="{html.escape(href, quote=True)}"{attributes}>'
                f"{html.escape(label)}</a>"
            )
        elif strong is not None:
            chunks.append(f"<strong>{html.escape(strong)}</strong>")
        elif emphasis is not None:
            chunks.append(f"<em>{html.escape(emphasis)}</em>")
        cursor = match.end()
    chunks.append(html.escape(value[cursor:]))
    return "".join(chunks)


def split_table_row(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def is_block_start(lines: list[str], index: int) -> bool:
    line = lines[index]
    if not line.strip():
        return True
    if HEADING_RE.match(line) or LIST_RE.match(line) or line.startswith(">"):
        return True
    if line.strip().startswith("```"):
        return True
    return index + 1 < len(lines) and TABLE_DIVIDER_RE.match(lines[index + 1]) is not None


def render_markdown(markdown: str, source_dir: Path, output_dir: Path) -> str:
    lines = markdown.splitlines()
    output: list[str] = []
    index = 0
    while index < len(lines):
        line = lines[index]
        if not line.strip():
            index += 1
            continue

        if line.strip().startswith("```"):
            language = line.strip()[3:].strip()
            index += 1
            code_lines = []
            while index < len(lines) and not lines[index].strip().startswith("```"):
                code_lines.append(lines[index])
                index += 1
            index += index < len(lines)
            language_attr = f' data-language="{html.escape(language, quote=True)}"' if language else ""
            output.append(
                f"<pre{language_attr}><code>{html.escape(chr(10).join(code_lines))}</code></pre>"
            )
            continue

        heading = HEADING_RE.match(line)
        if heading:
            level = min(max(len(heading.group(1)) + 1, 3), 6)
            output.append(
                f"<h{level}>{render_inline(heading.group(2), source_dir, output_dir)}</h{level}>"
            )
            index += 1
            continue

        if index + 1 < len(lines) and TABLE_DIVIDER_RE.match(lines[index + 1]):
            headers = split_table_row(line)
            index += 2
            rows: list[list[str]] = []
            while index < len(lines) and "|" in lines[index] and lines[index].strip():
                rows.append(split_table_row(lines[index]))
                index += 1
            header_html = "".join(
                f"<th>{render_inline(cell, source_dir, output_dir)}</th>" for cell in headers
            )
            body_html = "".join(
                "<tr>"
                + "".join(
                    f"<td>{render_inline(cell, source_dir, output_dir)}</td>" for cell in row
                )
                + "</tr>"
                for row in rows
            )
            output.append(
                '<div class="table-wrap"><table><thead><tr>'
                + header_html
                + "</tr></thead><tbody>"
                + body_html
                + "</tbody></table></div>"
            )
            continue

        list_match = LIST_RE.match(line)
        if list_match:
            ordered = list_match.group(1)[0].isdigit()
            tag = "ol" if ordered else "ul"
            items = []
            while index < len(lines):
                candidate = LIST_RE.match(lines[index])
                if not candidate or candidate.group(1)[0].isdigit() != ordered:
                    break
                items.append(
                    f"<li>{render_inline(candidate.group(2), source_dir, output_dir)}</li>"
                )
                index += 1
            output.append(f"<{tag}>" + "".join(items) + f"</{tag}>")
            continue

        if line.startswith(">"):
            quote_lines = []
            while index < len(lines) and lines[index].startswith(">"):
                quote_lines.append(lines[index].lstrip("> "))
                index += 1
            output.append(
                "<blockquote>"
                + render_inline(" ".join(quote_lines), source_dir, output_dir)
                + "</blockquote>"
            )
            continue

        paragraph = [line.strip()]
        index += 1
        while index < len(lines) and not is_block_start(lines, index):
            paragraph.append(lines[index].strip())
            index += 1
        output.append(
            "<p>" + render_inline(" ".join(paragraph), source_dir, output_dir) + "</p>"
        )
    return "\n".join(output)


def style_sheet() -> str:
    return """
:root {
  color-scheme: light dark;
  --bg: #f4f5f6;
  --surface: #ffffff;
  --text: #1d2329;
  --muted: #667085;
  --line: #d9dde3;
  --accent: #1769aa;
  --risk: #b42318;
  --action: #a15c00;
  --result: #18794e;
  --decision: #5b4db7;
  --code: #eef1f4;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #151719;
    --surface: #1c1f22;
    --text: #edf0f2;
    --muted: #a9b0b8;
    --line: #383d43;
    --accent: #65a9dc;
    --risk: #ff8d85;
    --action: #f4bd68;
    --result: #70cf9f;
    --decision: #aaa1ef;
    --code: #272b2f;
  }
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: Inter, "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif;
  font-size: 16px;
  line-height: 1.72;
  letter-spacing: 0;
}
a { color: var(--accent); text-underline-offset: 3px; }
.shell { width: min(1120px, calc(100% - 40px)); margin: 0 auto; }
.topbar {
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
}
.topbar-inner {
  min-height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}
.brand { color: var(--text); font-weight: 600; text-decoration: none; }
.toplinks { display: flex; gap: 18px; flex-wrap: wrap; font-size: 14px; }
.masthead { padding: 44px 0 32px; }
.period-label { margin: 0 0 8px; color: var(--accent); font-size: 14px; font-weight: 600; }
h1 { margin: 0; max-width: 860px; font-size: 34px; line-height: 1.25; letter-spacing: 0; }
.meta {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  margin: 28px 0 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}
.meta div { padding: 12px 18px 12px 0; }
.meta dt { color: var(--muted); font-size: 12px; }
.meta dd { margin: 2px 0 0; font-weight: 600; overflow-wrap: anywhere; }
.map { padding: 26px 0 12px; }
.map h2 { margin: 0 0 12px; font-size: 16px; }
.map-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--line); }
.map-item {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
  min-height: 58px;
  padding: 12px 12px 12px 0;
  border-bottom: 1px solid var(--line);
  color: var(--text);
  text-decoration: none;
}
.map-item:nth-child(3n + 2), .map-item:nth-child(3n + 3) { padding-left: 14px; }
.map-index { color: var(--muted); font-variant-numeric: tabular-nums; }
.reader { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.report-section {
  display: grid;
  grid-template-columns: minmax(180px, 250px) minmax(0, 1fr);
  gap: 42px;
  padding: 38px 0;
  border-bottom: 1px solid var(--line);
  scroll-margin-top: 24px;
}
.report-section:last-child { border-bottom: 0; }
.section-heading { border-left: 4px solid var(--line); padding-left: 14px; align-self: start; }
.report-section.tone-risk .section-heading { border-color: var(--risk); }
.report-section.tone-action .section-heading { border-color: var(--action); }
.report-section.tone-result .section-heading { border-color: var(--result); }
.report-section.tone-decision .section-heading { border-color: var(--decision); }
.section-number { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.section-heading h2 { margin: 4px 0 0; font-size: 20px; line-height: 1.4; }
.prose { min-width: 0; }
.prose > :first-child { margin-top: 0; }
.prose > :last-child { margin-bottom: 0; }
.prose p { margin: 0 0 16px; }
.prose h3, .prose h4, .prose h5, .prose h6 { margin: 28px 0 12px; font-size: 17px; line-height: 1.45; }
.prose ul, .prose ol { margin: 0 0 18px; padding-left: 1.4em; }
.prose li { margin: 0 0 9px; padding-left: 3px; }
.prose blockquote { margin: 0 0 18px; padding: 10px 16px; border-left: 3px solid var(--accent); color: var(--muted); }
code { padding: 2px 5px; border-radius: 4px; background: var(--code); font-family: ui-monospace, monospace; font-size: 0.9em; }
pre { overflow: auto; padding: 16px; border: 1px solid var(--line); border-radius: 6px; background: var(--code); }
pre code { padding: 0; background: transparent; }
.table-wrap { max-width: 100%; overflow-x: auto; margin: 0 0 18px; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 10px 12px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
th { font-size: 13px; color: var(--muted); }
.footer { padding: 28px 0 44px; color: var(--muted); font-size: 13px; }
.catalog { padding: 36px 0 56px; }
.catalog-intro { max-width: 720px; color: var(--muted); }
.catalog-group { margin-top: 38px; }
.catalog-group h2 { margin: 0; font-size: 20px; }
.catalog-list { margin-top: 12px; border-top: 1px solid var(--line); }
.catalog-link {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr) 110px;
  gap: 20px;
  padding: 15px 0;
  border-bottom: 1px solid var(--line);
  color: var(--text);
  text-decoration: none;
}
.catalog-link:hover .catalog-title { color: var(--accent); }
.catalog-period, .catalog-status { color: var(--muted); }
.catalog-status { text-align: right; }
@media (max-width: 760px) {
  .shell { width: min(100% - 28px, 1120px); }
  .topbar-inner { align-items: flex-start; flex-direction: column; padding: 12px 0; gap: 6px; }
  .masthead { padding: 30px 0 24px; }
  h1 { font-size: 27px; }
  .meta { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .map-grid { grid-template-columns: 1fr; }
  .map-item:nth-child(n) { padding-left: 0; }
  .report-section { grid-template-columns: 1fr; gap: 20px; padding: 30px 0; }
  .catalog-link { grid-template-columns: 100px minmax(0, 1fr); gap: 8px 14px; }
  .catalog-status { grid-column: 2; text-align: left; }
}
@media print {
  .topbar, .map { display: none; }
  body { background: #fff; color: #000; }
  .reader { border: 0; }
  .report-section { break-inside: avoid; }
}
"""


def relative_href(target: Path, page: Path) -> str:
    return Path(os.path.relpath(target.resolve(), page.resolve().parent)).as_posix()


def render_report(bundle: Path, analysis: Path, output_root: Path | None = None) -> Path:
    bundle = bundle.resolve()
    analysis = analysis.resolve()
    output_root = (output_root or default_output_root(bundle)).resolve()
    if not analysis.is_file() or bundle not in analysis.parents:
        raise ValueError(f"analysis must be an existing file inside {bundle}: {analysis}")

    metadata, body = parse_frontmatter(analysis)
    profile = metadata.get("x-lifekernel") or {}
    document_title, sections = split_sections(body)
    title = str(metadata.get("title") or document_title or analysis.parent.name)
    period = str(profile.get("period") or "")
    period_id = str(profile.get("period_id") or analysis.parent.name)
    start = str(profile.get("start") or "未知")
    end = str(profile.get("end") or "未知")
    coverage = str(profile.get("coverage") or "未知")
    status = str(metadata.get("status") or "未知")
    page = report_output_path(bundle, analysis, output_root)
    page.parent.mkdir(parents=True, exist_ok=True)

    map_html = "".join(
        f'<a class="map-item" href="#{section.anchor}">'
        f'<span class="map-index">{index:02d}</span>'
        f'<span>{html.escape(section.title)}</span></a>'
        for index, section in enumerate(sections, 1)
    )
    section_html = "".join(
        f'<section class="report-section tone-{section.tone}" id="{section.anchor}">'
        f'<header class="section-heading"><span class="section-number">{index:02d}</span>'
        f'<h2>{html.escape(section.title)}</h2></header>'
        f'<div class="prose">{render_markdown(section.markdown, analysis.parent, page.parent)}</div>'
        f"</section>"
        for index, section in enumerate(sections, 1)
    )
    facts = analysis.with_name("facts.md")
    generated = metadata.get("generated") or {}
    generated_at = str(generated.get("at") or "未知") if isinstance(generated, dict) else "未知"
    page.write_text(
        "<!doctype html>\n"
        '<html lang="zh-CN"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        f"<title>{html.escape(title)}</title><style>{style_sheet()}</style></head><body>"
        '<nav class="topbar"><div class="shell topbar-inner">'
        f'<a class="brand" href="{html.escape(relative_href(output_root / "index.html", page), quote=True)}">LifeKernel 周期复盘</a>'
        '<div class="toplinks">'
        f'<a href="{html.escape(relative_href(analysis, page), quote=True)}">分析原文</a>'
        + (
            f'<a href="{html.escape(relative_href(facts, page), quote=True)}">事实记录</a>'
            if facts.exists()
            else ""
        )
        + "</div></div></nav>"
        '<header class="masthead"><div class="shell">'
        f'<p class="period-label">{html.escape(PERIOD_LABELS.get(period, "周期报告"))} · {html.escape(period_id)}</p>'
        f"<h1>{html.escape(title)}</h1>"
        '<dl class="meta">'
        f"<div><dt>起始</dt><dd>{html.escape(start)}</dd></div>"
        f"<div><dt>结束（不含）</dt><dd>{html.escape(end)}</dd></div>"
        f"<div><dt>覆盖</dt><dd>{html.escape(coverage)}</dd></div>"
        f"<div><dt>状态</dt><dd>{html.escape(status)}</dd></div>"
        "</dl></div></header>"
        '<section class="map"><div class="shell"><h2>内容地图</h2>'
        f'<div class="map-grid">{map_html}</div></div></section>'
        f'<main class="reader"><div class="shell">{section_html}</div></main>'
        f'<footer class="footer"><div class="shell">报告生成于 {html.escape(generated_at)}；页面按原文结构自动呈现。</div></footer>'
        "</body></html>\n",
        encoding="utf-8",
    )
    return page


def rebuild_catalog(bundle: Path, output_root: Path) -> Path:
    bundle = bundle.resolve()
    output_root = output_root.resolve()
    records: dict[str, list[tuple[str, str, str, Path]]] = {
        period: [] for period in PERIOD_LABELS
    }
    for analysis in sorted(bundle.rglob("analysis.md")):
        page = report_output_path(bundle, analysis, output_root)
        if not page.exists():
            continue
        metadata, _ = parse_frontmatter(analysis)
        profile = metadata.get("x-lifekernel") or {}
        period = str(profile.get("period") or "")
        if period not in records:
            continue
        records[period].append(
            (
                str(profile.get("period_id") or analysis.parent.name),
                str(metadata.get("title") or analysis.parent.name),
                str(profile.get("coverage") or metadata.get("status") or "未知"),
                page,
            )
        )

    groups = []
    for period, label in PERIOD_LABELS.items():
        items = sorted(records[period], key=lambda item: item[0], reverse=True)
        if not items:
            continue
        links = "".join(
            f'<a class="catalog-link" href="{html.escape(relative_href(page, output_root / "index.html"), quote=True)}">'
            f'<span class="catalog-period">{html.escape(period_id)}</span>'
            f'<span class="catalog-title">{html.escape(title)}</span>'
            f'<span class="catalog-status">{html.escape(coverage)}</span></a>'
            for period_id, title, coverage, page in items
        )
        groups.append(
            f'<section class="catalog-group"><h2>{label}</h2><div class="catalog-list">{links}</div></section>'
        )

    output_root.mkdir(parents=True, exist_ok=True)
    catalog = output_root / "index.html"
    catalog.write_text(
        "<!doctype html>\n"
        '<html lang="zh-CN"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        f"<title>LifeKernel 周期复盘</title><style>{style_sheet()}</style></head><body>"
        '<nav class="topbar"><div class="shell topbar-inner"><span class="brand">LifeKernel 周期复盘</span></div></nav>'
        '<main class="shell catalog"><h1>周期复盘</h1>'
        '<p class="catalog-intro">报告保留自由写作结构；这里按周期集中呈现已经生成的可视化版本。</p>'
        + "".join(groups)
        + "</main></body></html>\n",
        encoding="utf-8",
    )
    return catalog


def render_all(bundle: Path, output_root: Path | None = None) -> list[Path]:
    bundle = bundle.resolve()
    output_root = (output_root or default_output_root(bundle)).resolve()
    pages = [render_report(bundle, analysis, output_root) for analysis in bundle.rglob("analysis.md")]
    rebuild_catalog(bundle, output_root)
    return pages


def main() -> int:
    parser = argparse.ArgumentParser(description="Render LifeKernel periodic report visuals")
    parser.add_argument("--bundle", default="feishu/logs")
    parser.add_argument("--output-root")
    parser.add_argument("--analysis")
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    bundle = Path(args.bundle).resolve()
    output_root = Path(args.output_root).resolve() if args.output_root else default_output_root(bundle)
    if args.all == bool(args.analysis):
        parser.error("choose exactly one of --all or --analysis")
    if args.all:
        pages = render_all(bundle, output_root)
        print(f"rendered {len(pages)} reports")
    else:
        page = render_report(bundle, Path(args.analysis), output_root)
        rebuild_catalog(bundle, output_root)
        print(f"rendered: {page}")
    print(f"catalog: {output_root / 'index.html'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
