---
type: Diagnostic
title: Yard 对话与文件的 Markdown 渲染回归
description: 11月21日恢复流式表格、富内容、Office与PDF预览及交互可视化，已部署本机和星曜并同步GitHub
tags: [codex-yard, markdown, rendering, regression]
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-21T23:49:00+08:00'
sources:
  - id: user-feedback
    resource: conversation://codex/01a1fe30-9d3b-73e1-a195-9ec93cee42f8
    author: human:tang-shaokun
    title: 本人反馈代码块、Mermaid、右侧Markdown和HTML文件、表格样式与流式显示异常，要求对照旧版并排查同类问题
  - id: implementation
    resource: https://github.com/Krual-T/codex-yard/commit/b5dff5efbf24249ff5acfbe578ad268e7f9d093d
    author: agent:jarvis
    title: 统一富内容渲染，接入Office与PDF预览和交互可视化，修复WSL连接关闭测试
  - id: validation
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rendering-parity-20261121/summary.json
    author: agent:jarvis
    title: 原版样式对照、干净源码及无App环境中的真实CLI和SSH图片路由验收
  - id: rich-previews-validation
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rich-previews-20261121/deployment/validation-summary.json
    author: agent:jarvis
    title: 干净源码在App不可用时完成484项测试，文件预览及可视化浏览器验收通过
  - id: local-deployment
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rich-previews-20261121/deployment/deployment-result.json
    author: agent:jarvis
    title: 本机空闲切换79df572b，保留daemon、通知和端口转发，HTTP与HTTPS资源验证通过
  - id: xingyao-deployment
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/rich-previews-20261121/deployment-result.json
    author: agent:jarvis
    title: 星曜更新8fb99402，源码树与公开版一致，保留8765及隐藏常驻入口
---

2026年11月21日，汤少坤反馈对话和文件区的多种内容退回源码或显示不完整，要求按旧版行为检查，并主动寻找同类遗漏。随后明确要求接入发现的剩余能力，重新部署本机、同步GitHub并更新星曜。全部已完成：本机运行`79df572b`，GitHub `main`为`b5dff5ef`，星曜保留本地历史并合入至`8fb99402`；三者的Yard源码树一致。

根因集中在React迁移后的渲染入口：消息先经简化规则判断是否使用Markdown，省略首尾竖线的合法表格、部分标题、实体与转义会落入纯文本分支；代码块缺少Mermaid和HTML/SVG预览；文件预览把Markdown一律显示为源码；自有表格样式覆盖了原版字号、间距和列对齐。旧版和原先新版都能逐行显示带首尾竖线的标准表格，问题范围应按具体语法与入口判断。

修复后，对话和Markdown文件共用解析与渲染组件。表格随表头和数据行到达而更新；Mermaid在围栏闭合后绘制，跟随明暗主题变化。文件和代码预览可切换源码，已打开的HTML页面保留交互状态。扩展排查同时修复了数学公式及本地字体、任务复选框、实体与换行、SVG附件和Markdown图片的文档目录及主机路由。实现与复验命令见项目[文件预览说明](../../../projects/codex-yard/README.md#file-previews)和[贡献指南](../../../projects/codex-yard/CONTRIBUTING.md)。

扩展排查发现的Office/PDF和特殊可视化引用也已接入React工作区。附件、产物链接和文件浏览器统一打开`.docx`、`.xlsx`、`.pptx`和PDF只读预览，并保留下载入口；PDF支持页码、缩放和文本选择，Word页面在窄栏按原版版式缩放。Excel与幻灯片复用仓库内固定版本的原版面板，Word与PDF复用同一批原版文档引擎。它们随源码独立运行。

`visualize…`引用现在可直接显示交互HTML。内容在独立沙箱运行，控件状态按主机、会话和文件持久化，展开与关闭沿用同一页面；后续提问和外部链接经确认后执行。HTML代码预览共用沙箱运输层。格式错误、文件缺失和未完成引用仍保留可读反馈。

固定对照UI为`26.1013.40934`。屏蔽`/usr/lib/chatgpt`后，干净源码通过类型检查及484项测试；真实CLI `0.169.1`使用临时Codex目录和本机脚本提供方。文件预览10项、402px SSH运输夹具7项、交互可视化12项通过，覆盖大Word原始字节下载、PDF翻页与缩放、PPT目录、Markdown图片的主机路由、刷新后状态、暗色展开、取消与确认提问和沙箱隔离。桌面与窄屏Markdown回归确认表格在输出结束前出现，Mermaid、代码高亮、公式和文件预览正常。

星曜原有TCP停止测试会在WSL收到`ECONNRESET`时失败；本次修正测试夹具，接受预期的连接重置并继续等待连接关闭，保留对其他错误的失败判断。改动后本机和星曜均完整通过484项测试，渲染实现保持此前验收版本。

23:44本机、23:46星曜完成正式切换，均先确认任务空闲并持有部署锁。本机CLI仍为`0.169.1`，星曜仍为`0.171.0`，两个共享daemon均保留原进程；通知、定时任务、主机配置和本机原有端口转发保留。公开仓库只同步Yard项目源码，发布前核对提交历史边界。星曜继续使用内外`8765`和隐藏后台启动，详情见[部署记录](../../infrastructure/dcf-xingyao-yard.md)。

部署后通过两个正式HTTPS入口复查1440px和402px页面，输入框正常、页面无横向溢出，未出现页面脚本异常或本站资源加载失败。GitHub该提交的[CI](https://github.com/Krual-T/codex-yard/actions/runs/44920873391)已通过。
