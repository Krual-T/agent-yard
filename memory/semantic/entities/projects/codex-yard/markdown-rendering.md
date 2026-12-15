---
type: Diagnostic
title: Yard 对话与文件的 Markdown 渲染回归
description: Yard 的对话和 Markdown 文件预览共用富内容渲染，原生文件引用、临时图片和带行号的链接各有独立的处理规则。少坤希望文档里的 HTML 图解能直接操作，本机 `2b85b3a5` 已支持相对路径图片引用和交互状态恢复。
tags:
- codex-yard
- markdown
- rendering
- regression
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/markdown-rendering.md
  title: Yard 对话与文件的 Markdown 渲染回归（重写前全文）
- resource: "conversation://codex/01a210ed-4fb2-70c0-b81f-9ed883a5a2fa"
  title: "本人澄清希望Markdown文档像图片一样引用HTML组成的内容，在文件预览正文内呈现"
- resource: "git://lifekernel/be9071e3/projects/codex-yard/src/workspace/message-markdown.tsx"
  title: "HTML图片引用复用可视化组件，补齐右栏对话上下文，隐藏引用定义并保留源码和交互状态"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-html-embeds-20261125/summary.json"
  title: "546项测试、17项可视化、桌面和窄屏Markdown及真实CLI本机和SSH运输夹具通过"
- resource: "git://lifekernel/2b85b3a5/.agents/skills/writing-pack/presentation-style/SKILL.md"
  title: "按理解需要主动为Markdown配图，使用相对HTML图片引用并随文档交付和验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-html-embeds-20261125/deployment/deployment-result.json"
  title: "本机8765部署2b85b3a5，保留共享daemon、业务数据、通知与转发配置"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-html-embeds-20261125/deployment/live-smoke.json"
  title: "正式HTTP与HTTPS实测Markdown相对HTML引用、交互、源码切换、展开、重新打开及402px布局共12项通过"
- resource: "git://lifekernel/df99f91c/projects/codex-yard/src/workspace/output-preview.tsx"
  title: "移除Markdown预览对行号的持续限制，现有验收增加单行和行范围的模式往返用例"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-fix-20261125/validation.json"
  title: "类型检查、546项测试、桌面及窄屏各16项Markdown检查、真实CLI及SSH文件运输夹具13项检查通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-fix-20261125/deployment/deployment-result.json"
  title: "本人要求修复并部署后，10:01本机8765切换efa7e9dc，保留共享daemon、定时任务和通知配置"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-fix-20261125/deployment/live-smoke.json"
  title: "正式HTTP桌面与HTTPS触控模拟中点击原文件第3行链接，渲染20条列表和21处加粗，源码定位往返正常"
- resource: "conversation://codex/01a21054-c040-7ea1-a008-9b2cced5991b"
  title: "Pad截图中level-1-text.md选择预览后仍显示行号与Markdown源码，要求排查"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-diagnosis-20261125/result.json"
  title: "正式3335d31c构建资源的隔离触控及桌面复现，普通链接正常，带行号及行范围链接切预览失败"
- resource: "conversation://codex/01a20415-8917-76c3-8a09-52ded964d421"
  title: "截图反馈Word成稿文件入口未显示，要求排查、接齐同类缺口并对齐样式"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/src/workspace/message-native-content.tsx"
  title: "755f7317接入原生回复组件、特殊链接、文件位置导航和原版静态图标"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/summary.json"
  title: "原版明暗样式对照、独立构建、502项测试与CLI及SSH运输夹具验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/deployment/deployment-result.json"
  title: "本人授权更新后，本机8765切换bee6635a，保留共享CLI、通知与原端口转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/deployment/live-smoke.json"
  title: "正式HTTP桌面明色与HTTPS窄屏暗色复验原会话Word引用、三张嵌入图片和原字节下载"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/deployment/business-state-check.json"
  title: "4项定时任务定义、21条运行历史和另一Yard实例均保留"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rich-reply-audit-20261123/report.md"
  title: "正式8a7e25e8资源的隔离浏览器复现、原版19个指令注册与特殊链接分派对照"
- resource: "conversation://codex/01a20147-adef-7070-8bff-2fab61d69122"
  title: "本人反馈四张蓝藻原图未显示，要求对照原版行为、修复并重新部署"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tool-image-links-20261122/deployment/validation-summary.json"
  title: "固定原版对照、489项测试、无App干净构建、桌面与窄屏验收及正式入口四图复验通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tool-image-links-20261122/deployment/deployment-result.json"
  title: "本机部署85614932，保留共享daemon、通知、定时任务和原端口转发"
- resource: "https://github.com/Krual-T/codex-yard/commit/86e9a205acdc3e88ede6578a39057ac0c8ab576d"
  title: "对话与文件支持HTML和caret上标，Markdown文件恢复独立Metadata区并保留源码"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-metadata-20261122/deployment/validation-summary.json"
  title: "488项测试、屏蔽App的干净构建、桌面与窄屏、真实CLI及SSH文件预览通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-metadata-20261122/deployment/deployment-result.json"
  title: "本机01:26部署c7455a0f，保留共享daemon、通知与原端口转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-metadata-20261122/deployment/live-smoke.json"
  title: "本机1440px与星曜402px正式HTTPS入口无脚本异常、本站资源失败或横向溢出"
- resource: "conversation://codex/01a1fe30-9d3b-73e1-a195-9ec93cee42f8"
  title: "本人反馈代码块、Mermaid、右侧Markdown和HTML文件、表格样式与流式显示异常，要求对照旧版并排查同类问题"
- resource: "https://github.com/Krual-T/codex-yard/commit/b5dff5efbf24249ff5acfbe578ad268e7f9d093d"
  title: "统一富内容渲染，接入Office与PDF预览和交互可视化，修复WSL连接关闭测试"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rendering-parity-20261121/summary.json"
  title: "原版样式对照、干净源码及无App环境中的真实CLI和SSH图片路由验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rich-previews-20261121/deployment/validation-summary.json"
  title: "干净源码在App不可用时完成484项测试，文件预览及可视化浏览器验收通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rich-previews-20261121/deployment/deployment-result.json"
  title: "本机空闲切换79df572b，保留daemon、通知和端口转发，HTTP与HTTPS资源验证通过"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/rich-previews-20261121/deployment-result.json"
  title: "星曜更新8fb99402，源码树与公开版一致，保留8765及隐藏常驻入口"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-followup-20261122/result.json"
  title: "11月22日隔离浏览器复验当前组件，上标HTML及caret原样显示，frontmatter被普通Markdown解析"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-followup-20261122/reference-result.json"
  title: "固定旧版文件预览有独立Metadata区，HTML和caret上标同样按字面显示"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/44920873391"
  title: "Yard 对话与文件的 Markdown 渲染回归 · CI"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/44930129266"
  title: "CI已通过"
---

# Yard 对话与文件的 Markdown 渲染回归

### 在 Markdown 正文里使用交互图解

少坤希望已有文档和我写的文档都能像插图一样嵌入 HTML，打开右栏即可操作。写作时按理解需要主动配图，把可编辑 HTML 随文档放在稳定的资源目录，用 `![图解说明](./图解.html)` 引用，也支持引用式图片。交付前要在实际预览中操作一遍。其他阅读器可能把 HTML 当成加载失败的图片，跨阅读器交付时另配静态图或 Mermaid 图和 HTML 链接。这套用法已写入 `presentation-style`。

Yard 按文档所在目录和所属主机解析路径。右栏需要主对话上下文才能读取文件、恢复状态。HTML 图解复用 `Visualization` 沙箱，按主机、会话和文件保存控件状态，切源码、展开及重开后可继续操作。向主对话提问和打开外链需确认。嵌入上限为 5 MB，独立 HTML 预览为 64 MiB。本机 `2b85b3a5` 通过 546 项测试和正式入口 12 项检查，含 402px 触控模拟。远端路由用 SSH 文件运输夹具验证，未在实体远端主机实测。

### 排查内容缺失时先看渲染入口

React 迁移后，简化的语法判断会把省略首尾竖线的合法表格等内容当成纯文本。统一解析后，表格随数据行到达而更新，Mermaid 等围栏闭合再绘制。文件顶部完整的 YAML 单列在 Metadata 区，无效或不完整时保留原文。对话和文件都支持 `<sup>2</sup>`、`^2^`，代码、转义和公式保留各自语义。

少坤在 Pad 上遇到选中预览仍显示源码。`:3`、`#L11-L13` 等位置参数应只决定首次打开源码时的定位，之后由用户选择模式，切回源码仍保留行范围。

Word 成稿入口消失源于正文和 Outputs 都漏解了 `:codex-file-citation{…}`。统一解析后，Office 和 PDF 可预览、定位及下载，原 Word 的 3 张图片正常，下载与 321,403 字节原件一致。蓝藻会话的四张原图则因位于 `/tmp` 被项目目录规则过滤。显式引用应按所属主机打开，自动收集产物才限定项目目录。四张 4032×3024 原图均已逐张复验。

[仓库记录《按理解需要主动为Markdown配图，使用相对HTML图片引用并随文档交付和验证》](git://lifekernel/2b85b3a5/.agents/skills/writing-pack/presentation-style/SKILL.md) · [对话与文件支持HTML和caret上标，Markdown文件恢复独立Metadata区并保留源码](https://github.com/Krual-T/codex-yard/commit/86e9a205acdc3e88ede6578a39057ac0c8ab576d)

延伸阅读　[星曜 Yard 部署与兼容性排查](/semantic/entities/infrastructure/dcf-xingyao-yard.md)

[《Yard 对话与文件的 Markdown 渲染回归》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/markdown-rendering.md)
