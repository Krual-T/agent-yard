---
type: Engineering Note
title: Yard 输入区命令与加号菜单
description: 11月24日按原版重做Add分组和单行命令菜单并更新本机8765；浅深色样式对照、546项测试及无App真实CLI验收通过
tags: [codex-yard, composer, commands]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-24T11:43:56.486126+00:00
sources:
  - id: composer-feedback-20261124
    resource: conversation://codex/01a20cd8-dfa6-71e1-a47c-87fb88738c1f
    author: human:tang-shaokun
    title: 反馈输入区缺少斜杠命令与加号功能，要求开发完自动部署
  - id: composer-implementation-20261124
    resource: git://lifekernel/a05dd96efd6ae1e06a96b142cfd9cc8ea82ba506/projects/codex-yard/
    author: agent:jarvis
    title: 共享命令菜单、原生技能参数、文件夹上传、首发Plan与加载时序修复
  - id: composer-validation-20261124
    resource: ../../../projects/codex-yard/.local/composer-commands/final-deployment/validation.json
    author: agent:jarvis
    title: 屏蔽桌面App后的干净源码、546项测试与九组真实CLI界面验收
  - id: composer-deployment-20261124
    resource: ../../../projects/codex-yard/.local/composer-commands/final-deployment/deployment-result.json
    author: agent:jarvis
    title: 本机8765运行版本及后端、通知和转发保留结果
  - id: composer-live-20261124
    resource: ../../../projects/codex-yard/.local/composer-commands/final-deployment/live-smoke.json
    author: agent:jarvis
    title: 正式HTTP桌面与HTTPS窄屏的命令、真实技能及加号菜单复验
  - id: composer-style-implementation-20261124
    resource: git://lifekernel/3335d31cc1e729b49565c6af094abfe08cfbe784/projects/codex-yard/
    author: agent:jarvis
    title: 按原版拆分Add与斜杠菜单，复用图标和样式变量并改用键盘验收草稿
  - id: composer-style-reference-20261124
    resource: ../../../projects/codex-yard/.local/composer-style/visual/visual-parity.json
    author: agent:jarvis
    title: 原版与React菜单的浅深色计算样式及附件图标逐项对照
  - id: composer-style-validation-20261124
    resource: ../../../projects/codex-yard/.local/composer-style/deployment/validation.json
    author: agent:jarvis
    title: 当前提交的无App干净源码、546项测试与九组真实CLI交互
  - id: composer-style-deployment-20261124
    resource: ../../../projects/codex-yard/.local/composer-style/deployment/deployment-result.json
    author: agent:jarvis
    title: 样式修正版本的8765上线、共享后端和任务保留回执
  - id: composer-style-live-20261124
    resource: ../../../projects/codex-yard/.local/composer-style/deployment/live-smoke.json
    author: agent:jarvis
    title: 正式HTTP桌面及HTTPS窄屏的Add布局、斜杠操作和深色图标复验

---

2026年11月24日，汤少坤反馈 Yard 输入区没有 `/` 命令，加号也缺功能，并要求完成后自动部署。

原因为 React 输入区未连接命令和技能发现；加号原有一项 Files and folders，实际仅接普通文件选择。现已接入命令、技能和插件发现，复用已有模型、权限、MCP、用量与目标编辑入口。Plan/Chat切换协作模式；Compact调用真实后端压缩；Init先填入可编辑请求。加号分别支持多文件和文件夹内文件上传，沿用现有附件传输。

首版将斜杠和加号统一为带搜索框、上下两行文字及右侧分类标签的列表。汤少坤随后指出样式没有对齐原版。当前加号使用原版 Add 分组，显示附件、文件夹及可用的Goal入口，已安装插件另分组；斜杠使用图标、标题和灰色说明同行的命令列表，技能与插件使用分组标题。复用固定原版图标与颜色、间距变量，恢复菜单圆角、行高、留白、选中透明度与滚动渐隐；MCP图标适配深色。

技能和插件按当前主机、项目目录发现，独立返回并显示。技能以富文本引用插入，发送时携带原生 `skill` 参数，草稿和排队消息保留路径与语义。菜单支持上下选择、Enter/Tab确认和Escape关闭，处理输入法组合状态；运行中的压缩及草稿阶段尚不可用的设置会置灰。

真实后端验收还修复了两处时序问题：新对话预热尚无历史文件时，首条Plan消息直接复用创建返回的设置；初次项目设置返回改变目录时，只刷新技能目录，保留已经打开的菜单和输入。过期目录的回复不会进入当前列表。

原生界面参考固定为 `26.1013.40934`，真实CLI为 `0.169.1`。验证使用独立临时配置和本机Responses测试服务，屏蔽 `/usr/lib/chatgpt`、`/opt` 与个人 `.codex`，通过类型检查、546项测试和9组浏览器操作。覆盖实际文件/文件夹上传、中文及空格路径技能加载、首发Plan、原生压缩、任务中禁用、延迟设置回包及390px深色布局。验证平台为Linux；窄屏采用浏览器模拟，未声称手机真机验收。

功能首版来源为 `a05dd96e`；样式修正已合入 `main@3335d31c`，11月24日更新本机8765。原版与React的浅深色菜单字体、字重、行高、内边距、圆角、边框、背景、阴影及附件图标通过逐项对照。正式HTTP桌面与HTTPS的390px深色页面通过斜杠状态、实际启用技能、Add布局、键盘模型选择、深色MCP图标与草稿清理检查。保留共享Codex后端、4项定时任务及22条运行历史、通知订阅和原有转发；回滚来源见部署回执。两轮任务工作树均已回收，分支 `user/tangshaokun/yard-composer-commands` 与 `user/tangshaokun/yard-composer-style` 保留。

界面验收脚本使用全选、退格和键盘输入替换ProseMirror草稿。此前直接清空DOM曾在无App验收中留下 `/compact`，导致停止步骤失败。附件菜单另指定列表原生自动聚焦，并在弹出完成后确认焦点，处理窄屏连续按键选择。修正后的九组无App真实CLI回归连续两轮通过。
