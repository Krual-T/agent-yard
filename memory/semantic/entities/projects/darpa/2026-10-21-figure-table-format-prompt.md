---
type: Note
title: DARPA 图表与文件输出规范及实现
description: DARPA 将对话和任务 Markdown 的图表规则集中到共享 Prompt，工作区提供无系统引用的 MD，以及可选引用的 Word、PDF，共五种下载组合。下载与排版功能已独立发布到 main，MD 按图片内容复用 OSS 地址，Word 和 PDF 自动嵌图。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-21-figure-table-format-prompt.md
  title: DARPA 图表与文件输出规范及实现（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/53"
  title: "DARPA 图表与文件输出规范及实现 · workspace-download-backend-post-review-20261022"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/31"
  title: "DARPA 图表与文件输出规范及实现 · workspace-download-frontend-post-review-20261022"
- resource: "git://darpa_backend/63ffe396393b0585579815b0fa1a7ff85ca097f7"
  title: "DARPA 图表与文件输出规范及实现 · workspace-download-backend-release-20261022"
- resource: "git://darpa_fullstack/092546cbab464f10866ed8eed4573c47ee8883fd"
  title: "DARPA 图表与文件输出规范及实现 · workspace-download-frontend-release-20261022"
- resource: "git://darpa_backend/07b71c5cede364dbbd93a41e6aeb714b98c45a2b"
  title: "DARPA 图表与文件输出规范及实现 · workspace-download-implementation-20261022"
- resource: "conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e"
  title: "DARPA 图表与文件输出规范及实现 · owner-workspace-download-20261022"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20"
  title: "DARPA 图表与文件输出规范及实现 · frontend-figure-table-pr-20261021"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42"
  title: "DARPA 图表与文件输出规范及实现 · backend-figure-table-pr-20261021"
- resource: "git://darpa_backend/558f6c78/app/modules/agent/harness/prompts/shared/zh/output_format.md"
  title: "DARPA 图表与文件输出规范及实现 · implemented-output-format-20261021"
- resource: "git://darpa_fullstack/de4168c6/frontend/components/ui/markdown.tsx"
  title: "DARPA 图表与文件输出规范及实现 · implemented-inline-markdown-20261021"
- resource: "conversation://codex/01a15cc6-7af1-7953-a3a5-081ee00838c5"
  title: "DARPA 图表与文件输出规范及实现 · owner-absolute-paths-and-examples-20261021"
- resource: "git://darpa_backend/7429a68c/app/modules/agent/harness/prompts/shared/zh/working_with_user.md"
  title: "DARPA 图表与文件输出规范及实现 · prompt-consumers-inspection-20261021"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48"
  title: "后端 PR #48"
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

[《DARPA 图表与文件输出规范及实现》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-21-figure-table-format-prompt.md)
