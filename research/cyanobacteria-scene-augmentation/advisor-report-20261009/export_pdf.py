"""Export the current Markdown and local figures to a paginated, searchable PDF.

Run with python3. Requires markdown-it-py, Chrome, and bundled Playwright.
Generated HTML and PDF stay under export/; source Markdown is left unchanged.
"""

import json
from pathlib import Path
import subprocess

from markdown_it import MarkdownIt


HERE = Path(__file__).resolve().parent
OUT = HERE / "export"
RUNTIME = Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs"

CSS = """
@page { size: A4; }
* { box-sizing: border-box; }
body { margin: 0; font: 10pt/1.65 'Noto Sans CJK SC', sans-serif; color: #26343c; }
h1 { font-size: 21pt; line-height: 1.4; text-align: center; margin: 0 0 15pt; }
h1 + p { font-size: 8.5pt; color: #68757e; text-align: center; margin-bottom: 22pt; }
h2 { font-size: 16pt; line-height: 1.45; margin: 18pt 0 10pt; color: #234c74;
     break-after: avoid; break-before: page; padding-bottom: 5pt; border-bottom: 1pt solid #dce4eb; }
h1 + p + h2 { break-before: auto; }
h3 { font-size: 12pt; line-height: 1.5; margin: 16pt 0 8pt; break-after: avoid; }
p { margin: 0 0 9pt; orphans: 3; widows: 3; }
strong { font-weight: 700; }
a { color: #315b7b; text-decoration: none; overflow-wrap: anywhere; }
ul, ol { padding-left: 20pt; margin: 6pt 0 12pt; }
li { padding-left: 2pt; margin-bottom: 6pt; orphans: 3; widows: 3; }
blockquote { margin: 10pt 0 13pt; padding: 8pt 12pt; background: #f2f5f8;
             border-left: 2pt solid #8fa8bd; break-inside: avoid; }
blockquote p:last-child { margin-bottom: 0; }
table { border-collapse: collapse; width: 100%; margin: 10pt 0 14pt; font-size: 8.6pt; line-height: 1.55;
        break-inside: avoid; }
thead { display: table-header-group; background: #eaf0f5; }
th, td { padding: 6pt 7pt; border: .5pt solid #d7dfe6; vertical-align: top; }
th { font-weight: 700; text-align: left; }
th:nth-child(2) { white-space: nowrap; }
tr { break-inside: avoid; }
tbody tr:nth-child(even) { background: #f8fafb; }
p:has(> img) { text-align: center; margin: 12pt 0 14pt; break-inside: avoid; }
p:has(+ p > img) { break-after: avoid; }
img { max-width: 100%; max-height: 138mm; object-fit: contain; display: inline-block; }
code { font-family: 'Noto Sans Mono', monospace; font-size: .9em; }
"""


def main():
    OUT.mkdir(exist_ok=True)
    md = MarkdownIt("commonmark").enable("table")
    tokens = md.parse((HERE / "report.md").read_text())
    image_count = 0
    for token in tokens:
        for child in token.children or []:
            if child.type != "image":
                continue
            source = HERE / child.attrGet("src")
            vector = source.with_suffix(".svg")
            if vector.exists():
                source = vector
            if not source.is_file():
                raise FileNotFoundError(source)
            child.attrSet("src", source.as_uri())
            image_count += 1
    html = OUT / "report-print.html"
    html.write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
                    '<title>蓝藻分割项目进度汇报</title><style>' + CSS + '</style><body>'
                    + md.renderer.render(tokens, md.options, {}) + '</body></html>')
    pdf = OUT / "蓝藻项目进度汇报-20261009.pdf"
    script = """
const {chromium} = await import(process.argv[1]);
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome', headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files']});
try {
  const page = await browser.newPage();
  await page.goto(process.argv[2], {waitUntil:'load'});
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
  });
  const images = await page.locator('img').count();
  await page.pdf({path:process.argv[3], format:'A4', printBackground:true, preferCSSPageSize:true,
    margin:{top:'16mm',right:'15mm',bottom:'18mm',left:'15mm'}, displayHeaderFooter:true,
    headerTemplate:'<span></span>',
    footerTemplate:'<div style="font-size:8px;color:#75808a;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'});
  console.log(JSON.stringify({pdf:process.argv[3],images}));
} finally { await browser.close(); }
"""
    subprocess.run(["node", "--input-type=module", "-e", script, RUNTIME.as_uri(),
                    html.as_uri(), str(pdf)], check=True)
    print(json.dumps({"source_images": image_count, "output": str(pdf)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
