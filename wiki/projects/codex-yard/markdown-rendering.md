---
type: Diagnostic
title: Yard 对话与文件的 Markdown 渲染回归
description: 11月21日修复流式表格、Mermaid、公式和Markdown文件预览，隔离验收通过，正式服务待更新
tags: [codex-yard, markdown, rendering, regression]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: user-feedback
    resource: conversation://codex/01a1fe30-9d3b-73e1-a195-9ec93cee42f8
    author: human:tang-shaokun
    title: 本人反馈代码块、Mermaid、右侧Markdown和HTML文件、表格样式与流式显示异常，要求对照旧版并排查同类问题
  - id: implementation
    resource: git://lifekernel/777d0dc9/projects/codex-yard
    author: agent:jarvis
    title: 统一Markdown解析，恢复富内容及文件预览，修复公式字体和任务复选框
  - id: validation
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rendering-parity-20261121/summary.json
    author: agent:jarvis
    title: 原版样式对照、干净源码及无App环境中的真实CLI和SSH图片路由验收
---

2026年11月21日，汤少坤反馈对话和文件区的多种内容退回源码或显示不完整，要求按旧版行为检查，并主动寻找同类遗漏。本轮在本机独立工作树修复，代码和隔离验收已完成；正式运行服务尚未更新。

根因集中在React迁移后的渲染入口：消息先经简化规则判断是否使用Markdown，省略首尾竖线的合法表格、部分标题、实体与转义会落入纯文本分支；代码块缺少Mermaid和HTML/SVG预览；文件预览把Markdown一律显示为源码；自有表格样式覆盖了原版字号、间距和列对齐。旧版和原先新版都能逐行显示带首尾竖线的标准表格，问题范围应按具体语法与入口判断。

修复后，对话和Markdown文件共用解析与渲染组件。表格随表头和数据行到达而更新；Mermaid在围栏闭合后绘制，跟随明暗主题变化。文件和代码预览可切换源码，已打开的HTML页面保留交互状态。扩展排查同时修复了数学公式及本地字体、任务复选框、实体与换行、SVG附件和Markdown图片的文档目录及主机路由。实现与复验命令见项目[文件预览说明](../../../projects/codex-yard/README.md#file-previews)和[贡献指南](../../../projects/codex-yard/CONTRIBUTING.md)。

固定对照UI为`26.1013.40934`，真实CLI为`0.169.1`。屏蔽`/usr/lib/chatgpt`后，干净源码的类型检查及483项测试通过；桌面和390px暗色界面覆盖流式表格、Mermaid、公式、文件浏览器和HTML交互。真实CLI使用临时Codex目录和本机脚本提供方，验证HTML、Markdown、CSV和下载原始字节；SSH运输夹具使用不同尺寸的远端图片，确认没有误读本机文件。原版可视化的交互、持久状态、展开、确认和错误回退10项检查也通过。未操作个人会话或重启共享服务。

另查到两项现存迁移缺口：React文件区对Office/PDF仍只提供下载，项目[迁移说明](../../../projects/codex-yard/docs/workspace-startup.md)已有登记；原版`visualize…`特殊引用尚未接入React消息渲染。这两项与本轮已恢复的Markdown、Mermaid和HTML代码预览分别跟进。
