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
- resource: /archive/records/semantic/entities/projects/codex-yard/markdown-rendering.md
  title: Yard 对话与文件的 Markdown 渲染回归（重写前全文）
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

[《Yard 对话与文件的 Markdown 渲染回归》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/markdown-rendering.md)
