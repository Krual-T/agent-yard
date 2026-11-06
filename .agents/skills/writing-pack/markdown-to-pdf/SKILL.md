---
name: markdown-to-pdf
description: 将 Markdown 汇报或中文正式文稿导出为 PDF，采用标题黑体、中文正文小四宋体、英文 Times New Roman、首行缩进两字及三线表。用户要求 Markdown 转 PDF、按个人格式排版或复用这套汇报格式时使用；不用于任意 PDF 编辑或幻灯片。
---

# Markdown 转 PDF

汤少坤于 2026-10-09 明确指定下列默认格式。用户当次要求优先；不因排版擅自改写正文、删除内容或给标题添加“草稿”和整理日期。

## 格式

- 中文标题用黑体（SimHei）；中文正文用宋体（SimSun），小四，即 **12 pt**。
- 英文及数字用 **Times New Roman**，正文同为 12 pt。CSS 将西文字体放在中文字体前，避免英文字母被中文字体接管。
- 普通正文段落首行缩进 **两个汉字宽度**（12 pt 字号时为 24 pt / `2em`）。标题、图片、图注、表格、列表不套用正文缩进。
- 表格为三线表：顶线、底线各 **1.5 pt**，表头下方线 **0.75 pt**；无竖线、内行线、底色和斑马纹。保留原表数据与强调。
- 大标题居中。默认 A4 纵向、正文 1.5 倍行距；标题字号、边距和分页按内容调整。这些是排版默认值，不是用户明确指定的硬性尺寸。
- 图片保留原内容，优先使用同名 SVG。图中已转为路径的文字不会随正文 CSS 改字体；用户要求图内字体一致时，修改制图源文件后再生成。

## 导出

优先使用用户提供并保存在 `assets/fonts/` 的 `simsun.ttc`、`SimHei.ttf`、`Times New Roman.ttf`，直接加载，无需系统安装。这三份个人字体只保存在本地，不进入 Git；迁移实例时需另行携带。公共随附的两份思源字体与许可证由 Git 管理。先用 `fc-scan` 核对实际字体 family，不能只写字体名然后让系统静默替换。缺字体时先查已有本地资源；原字体确实不可用时说明缺项，等待用户给出可读取的字体路径。

可复用本技能的脚本（Python 的 `markdown_it`、Node 的 Playwright、Chrome 和 fontconfig 必须可用）：

```bash
pdf_skill="$PWD/.agents/skills/writing-pack/markdown-to-pdf"
python3 "$pdf_skill/scripts/export_pdf.py" /absolute/path/report.md \
  --output /absolute/path/export/report.pdf \
  --song-font SimSun --song-file "$pdf_skill/assets/fonts/simsun.ttc" \
  --hei-font SimHei --hei-file "$pdf_skill/assets/fonts/SimHei.ttf" \
  --latin-font 'Times New Roman' --latin-file "$pdf_skill/assets/fonts/Times New Roman.ttf"
```

以上命令在实例仓库根目录执行，显式保留本人的 SimSun、SimHei 和 Times New Roman 选择。共享脚本未传字体参数时使用随附的思源字体，因此本实例导出须保留这三个参数，不能裸用公共默认值。脚本按 **Markdown 所在目录** 解析图片，输出同目录同名 HTML，等待字体与图片加载后打印；字体选择也覆盖独立页脚。其他路径通过相同文件参数指定；可用 `--css` 加载文稿专用的补充样式。

本次用户已明确 **必须使用原版宋体、黑体**，不接受思源字体替代。缺少原字体时继续完成源文件和样式，等待可读取的字体路径后再导出，不将替代字体版交付为完成品。脚本保留 `--song-font` / `--hei-font` / `--latin-font` 以支持未来用户明确改变字体要求；不能自行启用替代。

使用宿主现有的 Playwright runtime；非默认环境通过 `--playwright-module` 指定其 `index.mjs`，通过 `--chrome` 指定浏览器。不要为转换文稿擅自安装依赖或下载来历不明的字体。可复用资产见 [print.css](assets/print.css)。

## 交付验证

按任务需要复用 PDF 技能的渲染检查流程。导出后用 `pdffonts` 核对实际嵌入字体，用 `pdftotext -layout` 核对标题、正文和表格内容；用 `pdftoppm` 渲染并逐页查看，检查截断、空白页、标题孤悬、图文分离及表格分页。

较短表格保持完整；长表必须允许跨页并重复表头，不能为压进一页而缩小正文到难以阅读。表头下边框按 0.75 pt 处理；不要让每个单元格各自带边框。检查实际 PDF 线条和字体，不能只确认 CSS 字符串存在。

源 Markdown 和图片保持便于一起携带的目录结构。导出位置遵循用户与工作区的数据策略；源代码可版本管理，PDF、HTML、预览图等可重建产物不默认入库。
