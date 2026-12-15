---
type: Note
title: DARPA 图表与文件输出规范及实现
description: DARPA 将对话和任务 Markdown 的图表规则集中到共享 Prompt，工作区提供无系统引用的 MD，以及可选引用的 Word、PDF，共五种下载组合。下载与排版功能已独立发布到 main，MD 按图片内容复用 OSS 地址，Word 和 PDF 自动嵌图。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/2026-10-21-figure-table-format-prompt.md
  title: DARPA 图表与文件输出规范及实现（重写前全文）
---

# DARPA 图表与文件输出规范及实现

### 模型写稿，系统负责导出

少坤希望同一张图在对话和任意子目录的稿件里都能打开。DARPA 将展示规则集中到 `harness/prompts/shared/zh/output_format.md`，删除角色和 Skill 中互相冲突的相对路径要求。任务资源统一写 `/任务资料/…`，公网图片用完整 HTTP(S) 地址。工具读写参数和保存目录仍按任务约定处理。

正式图片用 `figure/img/figcaption`，图题在下。表格用 `table`，首个子元素为 `caption`，下接 `thead/tbody`，单元格中的 `|` 和 `||` 原样保留。图、表分别从 1 连续编号。只有图片路径时用中性题注，避免凭文件名补写图意。`write/edit` 增加题注存在性检查。对话和预览把反引号内的完整链接显示为加粗链接，任务文件须在当前会话中唯一可定位，其余行内内容加粗，源文件和独立代码块保持原样。

### 五种下载组合

少坤确认采用约 216px 宽的黑白灰菜单，点击格式直接下载。MD 单列，固定清除系统引用及来源信息，保留正文、图表和题注。Word、PDF 共用默认开启并记住选择的引用开关，引用显示为上角标，图片自动嵌入。Word 图题、表题居中加粗、小五号（9 磅），三线表顶底线各 1.5 磅，表头下线 0.75 磅。

MD 直接交付单个文件，图片地址替换为 OSS 地址。`file_id` 标识路径，同一路径的内容可能变化，因此按实际上传字节生成 `agent/workspace/{sandbox_id}/images/{sha256}`。每个 sandbox 在宿主目录用 `image_exports.sqlite3` 协调并发和复用。改名、复制可复用图片，内容变化则保留旧图并生成新地址。

### 发布与部署

开发机 PDF 导出曾因宿主缺少 SimSun 和 `rsvg-convert` 失败。通过软链接复用 Docker 字体并补齐转换工具后，原文件成功导出，保留 13 个 SVG 矢量路径。其他环境还需检查 XeLaTeX 和 `footnote.sty` 或 `footnotehyper.sty`。

整批误合入的 develop 已反向撤销，下载与排版功能从独立分支发布到 main，前端 `092546cb`、后端 `63ffe396`。事后审阅 PR 前端 #31、后端 #53 合入专用审阅分支。独立发布复验的 10 项真实转换用例全部通过，开发实例实际下载 Word、PDF 均返回 200。模型验证覆盖代表性图表及题注修正，完整调研 Agent 流程尚未验证。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md)

[《DARPA 图表与文件输出规范及实现》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/2026-10-21-figure-table-format-prompt.md)
