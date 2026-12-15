---
type: Diagnostic
title: Yard 对话与文件的 Markdown 渲染回归
description: Markdown图片引用可嵌入交互HTML，11月25日已部署本机，编写文档的主动配图规则已补入presentation-style；含Markdown行号切换及既有渲染修复
tags: [codex-yard, markdown, rendering, regression]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:30:43+08:00"
sources:
  - id: markdown-html-embed-request-20261125
    resource: conversation://codex/01a210ed-4fb2-70c0-b81f-9ed883a5a2fa
    author: human:tang-shaokun
    title: 本人澄清希望Markdown文档像图片一样引用HTML组成的内容，在文件预览正文内呈现
  - id: markdown-html-embed-implementation-20261125
    resource: git://lifekernel/be9071e3/projects/codex-yard/src/workspace/message-markdown.tsx
    author: agent:jarvis
    title: HTML图片引用复用可视化组件，补齐右栏对话上下文，隐藏引用定义并保留源码和交互状态
  - id: markdown-html-embed-validation-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-html-embeds-20261125/summary.json
    author: agent:jarvis
    title: 546项测试、17项可视化、桌面和窄屏Markdown及真实CLI本机和SSH运输夹具通过
  - id: markdown-html-embed-skill-20261125
    resource: git://lifekernel/2b85b3a5/.agents/skills/writing-pack/presentation-style/SKILL.md
    author: agent:jarvis
    title: 按理解需要主动为Markdown配图，使用相对HTML图片引用并随文档交付和验证
  - id: markdown-html-embed-deployment-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-html-embeds-20261125/deployment/deployment-result.json
    author: agent:jarvis
    title: 本机8765部署2b85b3a5，保留共享daemon、业务数据、通知与转发配置
  - id: markdown-html-embed-live-validation-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-html-embeds-20261125/deployment/live-smoke.json
    author: agent:jarvis
    title: 正式HTTP与HTTPS实测Markdown相对HTML引用、交互、源码切换、展开、重新打开及402px布局共12项通过
  - id: markdown-line-link-implementation-20261125
    resource: git://lifekernel/df99f91c/projects/codex-yard/src/workspace/output-preview.tsx
    author: agent:jarvis
    title: 移除Markdown预览对行号的持续限制，现有验收增加单行和行范围的模式往返用例
  - id: markdown-line-link-validation-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-fix-20261125/validation.json
    author: agent:jarvis
    title: 类型检查、546项测试、桌面及窄屏各16项Markdown检查、真实CLI及SSH文件运输夹具13项检查通过
  - id: markdown-line-link-deployment-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-fix-20261125/deployment/deployment-result.json
    author: agent:jarvis
    title: 本人要求修复并部署后，10:01本机8765切换efa7e9dc，保留共享daemon、定时任务和通知配置
  - id: markdown-line-link-live-smoke-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-fix-20261125/deployment/live-smoke.json
    author: agent:jarvis
    title: 正式HTTP桌面与HTTPS触控模拟中点击原文件第3行链接，渲染20条列表和21处加粗，源码定位往返正常
  - id: markdown-line-link-feedback-20261125
    resource: conversation://codex/01a21054-c040-7ea1-a008-9b2cced5991b
    author: human:tang-shaokun
    title: Pad截图中level-1-text.md选择预览后仍显示行号与Markdown源码，要求排查
  - id: markdown-line-link-diagnosis-20261125
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-markdown-diagnosis-20261125/result.json
    author: agent:jarvis
    title: 正式3335d31c构建资源的隔离触控及桌面复现，普通链接正常，带行号及行范围链接切预览失败
  - id: native-reply-feedback-20261123
    resource: conversation://codex/01a20415-8917-76c3-8a09-52ded964d421
    author: human:tang-shaokun
    title: 截图反馈Word成稿文件入口未显示，要求排查、接齐同类缺口并对齐样式
  - id: native-reply-implementation-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/src/workspace/message-native-content.tsx
    author: agent:jarvis
    title: 755f7317接入原生回复组件、特殊链接、文件位置导航和原版静态图标
  - id: native-reply-validation-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/summary.json
    author: agent:jarvis
    title: 原版明暗样式对照、独立构建、502项测试与CLI及SSH运输夹具验收
  - id: native-reply-deployment-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/deployment/deployment-result.json
    author: agent:jarvis
    title: 本人授权更新后，本机8765切换bee6635a，保留共享CLI、通知与原端口转发
  - id: native-reply-live-smoke-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/deployment/live-smoke.json
    author: agent:jarvis
    title: 正式HTTP桌面明色与HTTPS窄屏暗色复验原会话Word引用、三张嵌入图片和原字节下载
  - id: native-reply-business-state-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/native-replies-20261123/deployment/business-state-check.json
    author: agent:jarvis
    title: 4项定时任务定义、21条运行历史和另一Yard实例均保留
  - id: native-reply-audit-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/rich-reply-audit-20261123/report.md
    author: agent:jarvis
    title: 正式8a7e25e8资源的隔离浏览器复现、原版19个指令注册与特殊链接分派对照
  - id: temporary-image-feedback-20261122
    resource: conversation://codex/01a20147-adef-7070-8bff-2fab61d69122
    author: human:tang-shaokun
    title: 本人反馈四张蓝藻原图未显示，要求对照原版行为、修复并重新部署
  - id: temporary-image-validation-20261122
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tool-image-links-20261122/deployment/validation-summary.json
    author: agent:jarvis
    title: 固定原版对照、489项测试、无App干净构建、桌面与窄屏验收及正式入口四图复验通过
  - id: temporary-image-deployment-20261122
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tool-image-links-20261122/deployment/deployment-result.json
    author: agent:jarvis
    title: 本机部署85614932，保留共享daemon、通知、定时任务和原端口转发
  - id: sup-frontmatter-implementation-20261122
    resource: https://github.com/Krual-T/codex-yard/commit/86e9a205acdc3e88ede6578a39057ac0c8ab576d
    author: agent:jarvis
    title: 对话与文件支持HTML和caret上标，Markdown文件恢复独立Metadata区并保留源码
  - id: sup-frontmatter-validation-20261122
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-metadata-20261122/deployment/validation-summary.json
    author: agent:jarvis
    title: 488项测试、屏蔽App的干净构建、桌面与窄屏、真实CLI及SSH文件预览通过
  - id: sup-frontmatter-local-deployment-20261122
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-metadata-20261122/deployment/deployment-result.json
    author: agent:jarvis
    title: 本机01:26部署c7455a0f，保留共享daemon、通知与原端口转发
  - id: sup-frontmatter-live-smoke-20261122
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-metadata-20261122/deployment/live-smoke.json
    author: agent:jarvis
    title: 本机1440px与星曜402px正式HTTPS入口无脚本异常、本站资源失败或横向溢出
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
  - id: sup-frontmatter-followup
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-followup-20261122/result.json
    author: agent:jarvis
    title: 11月22日隔离浏览器复验当前组件，上标HTML及caret原样显示，frontmatter被普通Markdown解析
  - id: sup-frontmatter-reference
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-followup-20261122/reference-result.json
    author: agent:jarvis
    title: 固定旧版文件预览有独立Metadata区，HTML和caret上标同样按字面显示
---

## Markdown 中嵌入交互 HTML（2026-11-25，已部署本机）

本人要求在 Markdown 文档里像引用图片一样引用 HTML 图解，打开右侧文件预览就能在正文里看到并操作；该要求适用于已有文档和 Jarvis 编写的文档。

实现采用 `![图解说明](./图解.html)`，也支持引用式图片写法。HTML 路径相对 Markdown 所在目录解析，保留文档的主机归属（本机或已登记 SSH 主机）。图解复用对话区的 `Visualization` 组件，提供相同样式、控件、展开、widgetState 保存及经确认的继续提问、外链操作。源码切换保留已挂载的页面；代码中的引用保持原样。嵌入沿用可视化的 5 MB 上限，独立 HTML 文件预览继续使用原有 64 MiB 上限。这是 Yard 的 Markdown 扩展，其他阅读器可能显示说明或图片加载失败。

此前图片组件一律生成 `img`，HTML 引用无法显示；右栏工具面板另缺少主对话上下文，使文档中的可视化无法读取文件及恢复所属状态。提交 `be9071e3` 补齐 HTML 分派和右栏上下文，把含图解的段落分成文本与独立可视化块，同时隐藏引用定义。提交 `3c0d9de9` 中的验收脚本等待移动端侧栏几何位置稳定后再截图。

在屏蔽 `/usr/lib/chatgpt` 的环境中，提交后的干净源码离线安装、构建、类型检查及 546 项测试通过。17 项可视化验收覆盖嵌入、引用式写法、相对文档目录、交互、源码切换、展开、重新打开、文件浏览器、确认后向当前主对话提问、沙箱隔离和 402px 布局。1440px 明色与 390px 暗色的既有 Markdown 回归各 16 项通过；真实 CLI `0.169.1` 的本机检查 6 项、402px SSH 文件运输夹具 7 项通过，并以不同的本机／远端 HTML 内容确认主机归属。上述界面检查的页面异常均为 0，CLI 与 Markdown 回归的控制台错误也为 0。SSH 使用文件运输夹具，未以该结果代替实体 SSH 主机验收。

本人随后要求补上使用规则并重新部署。提交 `2b85b3a5` 在已有 [`presentation-style`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md) 中明确：编写 Markdown 也按理解需要主动加入静态或交互图解，使用相对路径 HTML 图片引用，把可编辑 HTML 保存在稳定的文档资源目录，并在实际预览中验证。片段、样式与沙箱资源规范复用 `visualize`；跨阅读器交付提供静态图或 Mermaid 图及 HTML 链接。Skill 的 `quick_validate.py` 校验通过；正式 Yard 的 `skills/list` 强制刷新后，确认已启用仓库内这份 Skill，描述包含新增 Markdown 场景，见[运行时发现结果](../../../projects/codex-yard/.local/markdown-html-embeds-20261125/deployment/skill-discovery.json)。

14:17（UTC+8），本机正式 `8765` 从 `efa7e9dc` 切换至固定发布版本 `2b85b3a5`，网页 PID 为 `1301628`。发布源码从已提交的 `main` 导出，离线安装依赖，并在屏蔽 App 安装目录的环境中构建。共享 daemon `2220244`、CLI `0.169.1`、原数据目录、4 项定时任务、23 条历史、通知密钥与 2 台设备设置保留；3 条端口转发定义保留，切换前均未运行。HTTP、Tailscale HTTPS 首页及两侧共 10 个发布资源返回 200，资源与本次构建逐字节一致。

正式 HTTP 明色桌面和 HTTPS 暗色触控模拟均从 Files 打开真实 Markdown 文件，完成相对 HTML 引用、按钮与滑杆、源码往返、展开关闭、重新打开后状态恢复及 402px 无横向溢出检查，共 12 项通过，页面异常、控制台错误和本站资源失败均为 0。交互值从默认 `20` 经按钮变为 `30`，滑杆设为 `7` 后显示 `70`，切换和重开后保留 `70`，窄屏再次操作变为 `80`。本次验收使用隔离浏览器，未发送模型请求；首次测试因文件浏览器隐藏 `.local` 而停在目录选择，已将夹具移至可见的 `tmp` 目录完成验收。发布首次尝试在停服前因健康请求连接关闭而退出，补充有限重试后完成切换。

本轮已交付到 LifeKernel 本地 `main` 并部署本机。用法见[项目说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.zh-CN.md)，截图、原触发条件复现、验收日志、发布及回退来源见[交付目录](../../../projects/codex-yard/.local/markdown-html-embeds-20261125/)；正式页面验证见[线上结果](../../../projects/codex-yard/.local/markdown-html-embeds-20261125/deployment/live-smoke.json)。

## 带行号的 Markdown 链接切预览仍显示源码（2026-11-25，已部署本机）

本人提供Pad截图，`level-1-text.md`的“预览”按钮已选中，正文仍显示源码，第3行被选中，Go to line为3。使用本机正式部署`3335d31c`的固定源码与构建资源、同一文档内容及一次性协议夹具，在1440×900触控模拟（DPR 2）和桌面浏览器中均复现这一状态；本轮未直接控制Pad。

原因位于`src/workspace/output-preview.tsx`：外层`FilePreview`根据链接行号首次打开源码，点击“预览”后把`source`切为false；内层`InlineFile`却额外要求`!file.line`才渲染Markdown。链接中的行号始终保留，内层继续返回`TextFileViewer`，使按钮状态与正文显示不一致。`fileFromLink`支持的`:3`与`#L7-L9`都会触发。相同文件使用无行号链接时，标题、加粗和列表正常，源码与预览可以往返切换；从失败状态重新打开无行号链接也能恢复，页面脚本异常为0。

本人随后要求“修复并部署”。提交`df99f91c`移除`InlineFile`渲染条件中的`!file.line`，让后续模式切换由`source`控制，保留按行号首次定位源码的行为。现有Markdown验收增加`:3`及`#L11-L13`两种入口，检查首次源码定位、预览渲染和切回源码后的行范围；窄屏按正常操作先关闭文件标签再打开下一个链接。修复已合入LifeKernel本地`main`。

类型检查与546项自动测试通过；构建和测试在屏蔽App安装目录的环境中运行。桌面明色、390px暗色各16项Markdown验收通过，另用原文在1440×900触控模拟中确认单行及行范围切换。真实CLI`0.169.1`与SSH文件运输夹具的13项相关预览检查通过，覆盖Markdown、HTML、Word、Excel、PPT、PDF、文档网络及原始字节下载。额外全格式脚本的CSV分支仍等待旧源码视图，当前CSV已进入表格预览；本次未改该旧断言，相关七种文件格式使用脚本的既有筛选入口完整通过。

10:01（UTC+8），正式8765从`3335d31c`切换至固定发布目录`efa7e9dc`，网页PID为`1259653`，共享daemon PID`2220244`及CLI版本保留。4项定时任务、23条历史、通知密钥与2台设备设置核对一致，Tailscale入口与转发定义保留。切换前没有运行中的转发规则。正式HTTP桌面与HTTPS触控模拟均从当前对话点击原文件的`:3`链接：首次定位源码，点击预览后出现标题、20条列表及21处加粗，切回源码仍选中第3行；页面异常与本站资源失败均为0。本次部署范围为本机。

初次复现见[私人诊断目录](../../../projects/codex-yard/.local/pad-markdown-diagnosis-20261125/)；修复验证、发布、线上截图与回退来源见[交付目录](../../../projects/codex-yard/.local/pad-markdown-fix-20261125/)。

## 原生文件引用与回复组件接入（2026-11-23，已部署本机）

本人截图中的Word交付回复已保存，但`:codex-file-citation{…}`被当作普通文字显示，文件卡片缺失。成稿存在，321,403字节，正式文件接口HEAD返回200。接入的Word、PDF、表格Skill要求使用这种原生引用，幻灯片Skill在宿主支持时也使用它；四类制品共用同一处渲染缺口。

原因位于React迁移后的消息解析和展示：`output-files.ts`仅扩展可视化、公式与上标，`message-markdown.tsx`没有原生冒号指令分派；Outputs另用普通Markdown链接扫描，也漏掉原生引用。原版的指令注册表没有完整迁入，现有Markdown验收未覆盖这些输入。

以固定UI`26.1013.40934`的Codex对话注册表和特殊链接分派为范围，共确认8类缺口。本人随后要求全部接入并对齐样式，以下能力已实现：

| 能力 | 接入结果 |
| --- | --- |
| 文件及代码位置引用 | 原生与旧式引用可打开文件；保留代码行、文档页码、幻灯片和工作表位置。交付文件显示预览、下载卡片，并进入项目Outputs |
| 原生可视化引用 | `codex-inline-vis`复用已有可视化沙箱，两种引用格式均可交互 |
| 制品模板卡片 | 展示模板类型，打开详情及参照文件，使用或编辑模板时填入草稿 |
| 建议任务卡片 | `task-stub`新建可编辑草稿；不完整的流式内容保留禁用状态 |
| 页面预览卡片 | `page-preview`沿用原版未配置云端Pages时的Open page回退 |
| 折叠详情 | `github-details`可展开、折叠，并保留嵌套Markdown |
| 特殊链接 | 应用、插件、MCP资源读取当前主机详情；技能打开文件，会话可跳转，页面与浏览器引用保留入口，Sites保留原版标签展示 |
| 控制标记隐藏 | 原版应隐藏的13种指令隐藏；渲染过程不执行其Git或会话管理动作 |

原版Codex基础注册与条件可视化注册共19种名称：6种有可见组件，13种返回空。另一个分派处理特殊链接。这是当前Codex对话展示的定向盘点，整个App及ChatGPT业务能力另有范围。

诊断使用正式部署`8a7e25e8`的构建资源与隔离Chromium，复现7个组件样例露出原文、13种隐藏指令可见，以及特殊链接丢失动作。原生引用的Outputs为空，普通Markdown引用、文件预览和已有可视化交互正常。详细注册清单与截图见[诊断材料](../../../projects/codex-yard/.local/rich-reply-audit-20261123/report.md)。

实现提交`755f7317`将正文渲染、文件卡与Outputs统一到同一套引用解析，保留代码和转义语义、完整路径以及主机身份。临时文件可从显式引用打开，自动产物继续按项目目录收集；技能说明文件不再混入产物。应用与插件复用已有CLI接口，已安装插件可使用缓存摘要；MCP资源复用现有读取接口。

样式使用仓库内固定原版的组件类和静态图标。1440px明色与390px暗色共166项属性对照通过，覆盖任务、模板、折叠详情、文件卡及按钮的颜色、边框、字号、间距和尺寸；任务按钮宽度随中英文文案变化。桌面和窄屏交互验收覆盖文件预览与下载、不同代码行跳转、模板详情、草稿填入和刷新恢复。真实CLI为`0.169.1`，SSH运输夹具验证选定主机的文件与图片路由；13项文件预览检查包含PDF引用在同一文件内直接切换页码。Markdown与可视化回归通过，页面脚本异常为0。

从`755f7317`导出全部已跟踪项目源码后，使用独立依赖目录离线安装，屏蔽`/usr/lib/chatgpt`，类型检查、构建及502项测试通过，桌面与窄屏各11项原生回复交互验收通过。截图中的原始回复可解析出对应Word交付文件；该文件321,403字节，真实CLI预览渲染出正文和3张嵌入图片，下载字节与原件一致。

本人随后明确要求更新。11月23日08:51，本机8765从`8a7e25e8`更新到本地`main`的`bee6635a`，其中Yard源码与已验证的实现`755f7317`一致。发布目录由已跟踪源码单独导出，离线安装、构建和类型检查通过；在既有重启锁下等待请求空档后切换Web进程，共享CLI `0.169.1`进程保持运行。4项定时任务定义、21条运行历史、2台通知设备的配置与密钥、原运行中的端口转发均保留，另一8766实例继续运行。

正式HTTP入口1440px明色和HTTPS入口390px暗色均从原会话复验：原生引用显示为可点击文件名，交付文件卡可见，Word正文及3张嵌入图片正常渲染，下载与321,403字节原件一致；页面脚本异常、本站资源失败和横向溢出均为0。HTTP与HTTPS的4项前端资源分别与发布文件逐字节一致。云端Pages、Sites账号服务与模板图库后台仍按现有项目边界处理。验收结果、独立构建及本机部署证据保存在[接入验收材料](../../../projects/codex-yard/.local/native-replies-20261123/summary.json)。

## 此前Markdown与图片修复

2026年11月22日，本机图片显示修复已部署`85614932`。此前上标与文件frontmatter的公开版为`86e9a205`，星曜运行版本见[星曜部署记录](/semantic/entities/infrastructure/dcf-xingyao-yard.md)。

本次反馈来自蓝藻会话中的`#612`、`#2405`、`#2757`、`#2758`四个原图链接。文件均位于`/tmp`且接口返回正常；React迁移时，显式文件链接复用了自动收集项目产物的目录限制，被渲染成普通文字。正文Markdown图片另缺少点击放大入口。

同一夹具运行固定原版UI `26.1013.40934`，确认临时原图链接可打开文件预览，正文图片可打开图片查看弹窗，`imageView`工具记录收在工作区。修复后，显式链接按当前主机解析临时文件，自动产物列表继续按项目目录收集；正文图片复用已有缩放与下载弹窗，链接内的缩略图跟随外层原图链接打开。

类型检查与489项测试通过。在屏蔽`/usr/lib/chatgpt`和`/opt`的环境中使用干净源码时，构建、类型检查、1440px桌面及390px暗色Markdown浏览器验收通过。正式8765切换保留CLI `0.169.1`的共享daemon、通知、定时任务与原有转发；本机HTTP桌面及HTTPS手机尺寸逐张打开四图，均为4032×3024，原图下载字节一致，页面无脚本异常、本站资源失败或横向溢出。本次部署范围为本机。

此前11月21日，汤少坤反馈对话和文件区的多种内容退回源码或显示不完整，要求按旧版行为检查，并主动寻找同类遗漏。随后明确要求接入发现的剩余能力，重新部署本机、同步GitHub并更新星曜；当晚富内容、文档与可视化修复已交付。

根因集中在React迁移后的渲染入口：消息先经简化规则判断是否使用Markdown，省略首尾竖线的合法表格、部分标题、实体与转义会落入纯文本分支；代码块缺少Mermaid和HTML/SVG预览；文件预览把Markdown一律显示为源码；自有表格样式覆盖了原版字号、间距和列对齐。旧版和原先新版都能逐行显示带首尾竖线的标准表格，问题范围应按具体语法与入口判断。

修复后，对话和Markdown文件共用解析与渲染组件。表格随表头和数据行到达而更新；Mermaid在围栏闭合后绘制，跟随明暗主题变化。文件和代码预览可切换源码，已打开的HTML页面保留交互状态。扩展排查同时修复了数学公式及本地字体、任务复选框、实体与换行、SVG附件和Markdown图片的文档目录及主机路由。实现与复验命令见项目[文件预览说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.md#file-previews)和[贡献指南](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/CONTRIBUTING.md)。

扩展排查发现的Office/PDF和特殊可视化引用也已接入React工作区。附件、产物链接和文件浏览器统一打开`.docx`、`.xlsx`、`.pptx`和PDF只读预览，并保留下载入口；PDF支持页码、缩放和文本选择，Word页面在窄栏按原版版式缩放。Excel与幻灯片复用仓库内固定版本的原版面板，Word与PDF复用同一批原版文档引擎。它们随源码独立运行。

`visualize…`引用现在可直接显示交互HTML。内容在独立沙箱运行，控件状态按主机、会话和文件持久化，展开与关闭沿用同一页面；后续提问和外部链接经确认后执行。HTML代码预览共用沙箱运输层。格式错误、文件缺失和未完成引用仍保留可读反馈。

固定对照UI为`26.1013.40934`。屏蔽`/usr/lib/chatgpt`后，干净源码通过类型检查及484项测试；真实CLI `0.169.1`使用临时Codex目录和本机脚本提供方。文件预览10项、402px SSH运输夹具7项、交互可视化12项通过，覆盖大Word原始字节下载、PDF翻页与缩放、PPT目录、Markdown图片的主机路由、刷新后状态、暗色展开、取消与确认提问和沙箱隔离。桌面与窄屏Markdown回归确认表格在输出结束前出现，Mermaid、代码高亮、公式和文件预览正常。

星曜原有TCP停止测试会在WSL收到`ECONNRESET`时失败；本次修正测试夹具，接受预期的连接重置并继续等待连接关闭，保留对其他错误的失败判断。改动后本机和星曜均完整通过484项测试，渲染实现保持此前验收版本。

23:44本机、23:46星曜完成正式切换，均先确认任务空闲并持有部署锁。本机CLI仍为`0.169.1`，星曜仍为`0.171.0`，两个共享daemon均保留原进程；通知、定时任务、主机配置和本机原有端口转发保留。公开仓库只同步Yard项目源码，发布前核对提交历史边界。星曜继续使用内外`8765`和隐藏后台启动，详情见[部署记录](/semantic/entities/infrastructure/dcf-xingyao-yard.md)。

部署后通过两个正式HTTPS入口复查1440px和402px页面，输入框正常、页面无横向溢出，未出现页面脚本异常或本站资源加载失败。GitHub该提交的[CI](https://github.com/Krual-T/codex-yard/actions/runs/44920873391)已通过。

11月22日，本人追问上标和frontmatter支持情况。对更新前部署源码`79df572b`补做隔离浏览器检查，确认`X<sup>2</sup>`和`X^2^`在对话及Markdown文件预览中均按字面显示；公式`$x^{2}$`能生成KaTeX上标。文件顶部YAML frontmatter尚未单独解析，开头`---`成为分隔线，字段与结尾`---`组合成二级标题，正文仍可正常渲染。

同一夹具对照固定旧版`26.1013.40934`：Markdown文件的frontmatter会进入独立的Metadata区，展示`title`和`tags`，正文正常显示；普通HTML和caret上标仍按字面显示。frontmatter是已确认的文件预览迁移遗漏，上标需另外补充支持。这两项在前一轮排查中遗漏；该追问首先触发核查与补记，随后本人明确要求修复并部署。

补充修复后，对话和Markdown文件均支持`<sup>2</sup>`及`^2^`，上标使用原生`sup`元素，嵌套行内格式正常；行内代码、围栏代码、转义字符和数学公式保留各自语义。文件顶部完整的YAML frontmatter进入独立Metadata区，列表、嵌套对象、多行字符串均可读，正文不再出现额外分隔线和字段标题。无效YAML保留原文并继续显示正文；不完整头部保留全部内容，源码模式保留原文件。YAML解析仅随文件预览按需加载，对话中的普通分隔线照常处理。

本机和星曜分别通过类型检查与488项测试。在屏蔽Codex App安装目录的环境中使用干净源码时，桌面及390px暗色Markdown验收通过；真实CLI文件预览和402px SSH文件夹具确认元数据、上标、源码及图片主机路由正确，Office/PDF与HTML回归通过。01:26本机、01:32星曜完成切换，两个正式HTTPS入口复验正常。GitHub公开版`86e9a205`的[CI已通过](https://github.com/Krual-T/codex-yard/actions/runs/44930129266)，发布历史只包含Yard项目。
