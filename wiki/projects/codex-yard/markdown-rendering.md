---
type: Diagnostic
title: Yard 对话与文件的 Markdown 渲染回归
description: 11月23日定位原生文件引用漏渲染，固定Codex回复组件确认8类适配缺口，诊断已复现，修复待实施；保留此前Markdown与图片修复
tags: [codex-yard, markdown, rendering, regression]
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-23T00:38:27+08:00'
sources:
  - id: native-reply-feedback-20261123
    resource: conversation://codex/01a20415-8917-76c3-8a09-52ded964d421
    author: human:tang-shaokun
    title: 截图反馈Word成稿回复中的文件入口未显示，要求排查并盘点同类应用接入缺口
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

## 原生文件引用与回复组件漏接（2026-11-23，待修复）

本人截图中的Word交付回复已保存，但`:codex-file-citation{…}`被当作普通文字显示，文件卡片缺失。成稿存在，321,403字节，正式文件接口HEAD返回200。接入的Word、PDF、表格Skill要求使用这种原生引用，幻灯片Skill在宿主支持时也使用它；四类制品共用同一处渲染缺口。

原因位于React迁移后的消息解析和展示：`output-files.ts`仅扩展可视化、公式与上标，`message-markdown.tsx`没有原生冒号指令分派；Outputs另用普通Markdown链接扫描，也漏掉原生引用。原版的指令注册表没有完整迁入，现有Markdown验收未覆盖这些输入。

以固定UI`26.1013.40934`的Codex对话注册表和特殊链接分派为范围，按用户可见能力确认8类缺口，含本次文件引用，另外还有7类：

| 缺口 | 格式与当前后果 |
| --- | --- |
| 文件及代码位置引用 | `codex-file-citation`及旧式行号引用露出原文，Outputs不收录；普通代码文件链接也可能退化成文字 |
| 原生可视化引用 | `codex-inline-vis`露出原文；已有`visualize…`格式正常 |
| 制品模板卡片 | `artifact-template`没有模板展示和操作 |
| 建议任务卡片 | `task-stub`没有任务入口 |
| 页面预览卡片 | `page-preview`没有卡片或原版回退链接 |
| 折叠详情 | `github-details`没有折叠控件 |
| 特殊链接 | 应用、插件、会话和页面链接保留文字，丢失点击动作 |
| 控制标记隐藏 | 原版应隐藏的13种指令在正文中露出原文 |

原版Codex基础注册与条件可视化注册共19种名称：6种有可见组件，13种返回空。另一个分派处理特殊链接。这是当前Codex对话展示的定向盘点，整个App及ChatGPT业务能力另有范围。

用正式部署`8a7e25e8`的构建资源、一次性协议夹具和隔离Chromium复现：7个样例覆盖6种组件及旧式代码引用，均露出原文；13种隐藏指令均可见；应用、插件、会话、页面和代码文件链接均没有link/button。原生引用的Outputs为空，普通Markdown引用可被识别；普通文件预览和已接入的可视化按钮交互通过，页面脚本异常为0。本轮完成诊断，产品代码与正式服务未变更。后续优先统一原生指令解析、正文展示与Outputs发现，再接回组件和特殊链接。详细注册清单、结果和截图见[诊断材料](../../../projects/codex-yard/.local/rich-reply-audit-20261123/report.md)。

## 此前Markdown与图片修复

2026年11月22日，本机图片显示修复已部署`85614932`。此前上标与文件frontmatter的公开版为`86e9a205`，星曜运行版本见[星曜部署记录](../../infrastructure/dcf-xingyao-yard.md)。

本次反馈来自蓝藻会话中的`#612`、`#2405`、`#2757`、`#2758`四个原图链接。文件均位于`/tmp`且接口返回正常；React迁移时，显式文件链接复用了自动收集项目产物的目录限制，被渲染成普通文字。正文Markdown图片另缺少点击放大入口。

同一夹具运行固定原版UI `26.1013.40934`，确认临时原图链接可打开文件预览，正文图片可打开图片查看弹窗，`imageView`工具记录收在工作区。修复后，显式链接按当前主机解析临时文件，自动产物列表继续按项目目录收集；正文图片复用已有缩放与下载弹窗，链接内的缩略图跟随外层原图链接打开。

类型检查与489项测试通过。干净源码屏蔽`/usr/lib/chatgpt`和`/opt`后，构建、类型检查、1440px桌面及390px暗色Markdown浏览器验收通过。正式8765切换保留CLI `0.169.1`的共享daemon、通知、定时任务与原有转发；本机HTTP桌面及HTTPS手机尺寸逐张打开四图，均为4032×3024，原图下载字节一致，页面无脚本异常、本站资源失败或横向溢出。本次部署范围为本机。

此前11月21日，汤少坤反馈对话和文件区的多种内容退回源码或显示不完整，要求按旧版行为检查，并主动寻找同类遗漏。随后明确要求接入发现的剩余能力，重新部署本机、同步GitHub并更新星曜；当晚富内容、文档与可视化修复已交付。

根因集中在React迁移后的渲染入口：消息先经简化规则判断是否使用Markdown，省略首尾竖线的合法表格、部分标题、实体与转义会落入纯文本分支；代码块缺少Mermaid和HTML/SVG预览；文件预览把Markdown一律显示为源码；自有表格样式覆盖了原版字号、间距和列对齐。旧版和原先新版都能逐行显示带首尾竖线的标准表格，问题范围应按具体语法与入口判断。

修复后，对话和Markdown文件共用解析与渲染组件。表格随表头和数据行到达而更新；Mermaid在围栏闭合后绘制，跟随明暗主题变化。文件和代码预览可切换源码，已打开的HTML页面保留交互状态。扩展排查同时修复了数学公式及本地字体、任务复选框、实体与换行、SVG附件和Markdown图片的文档目录及主机路由。实现与复验命令见项目[文件预览说明](../../../projects/codex-yard/README.md#file-previews)和[贡献指南](../../../projects/codex-yard/CONTRIBUTING.md)。

扩展排查发现的Office/PDF和特殊可视化引用也已接入React工作区。附件、产物链接和文件浏览器统一打开`.docx`、`.xlsx`、`.pptx`和PDF只读预览，并保留下载入口；PDF支持页码、缩放和文本选择，Word页面在窄栏按原版版式缩放。Excel与幻灯片复用仓库内固定版本的原版面板，Word与PDF复用同一批原版文档引擎。它们随源码独立运行。

`visualize…`引用现在可直接显示交互HTML。内容在独立沙箱运行，控件状态按主机、会话和文件持久化，展开与关闭沿用同一页面；后续提问和外部链接经确认后执行。HTML代码预览共用沙箱运输层。格式错误、文件缺失和未完成引用仍保留可读反馈。

固定对照UI为`26.1013.40934`。屏蔽`/usr/lib/chatgpt`后，干净源码通过类型检查及484项测试；真实CLI `0.169.1`使用临时Codex目录和本机脚本提供方。文件预览10项、402px SSH运输夹具7项、交互可视化12项通过，覆盖大Word原始字节下载、PDF翻页与缩放、PPT目录、Markdown图片的主机路由、刷新后状态、暗色展开、取消与确认提问和沙箱隔离。桌面与窄屏Markdown回归确认表格在输出结束前出现，Mermaid、代码高亮、公式和文件预览正常。

星曜原有TCP停止测试会在WSL收到`ECONNRESET`时失败；本次修正测试夹具，接受预期的连接重置并继续等待连接关闭，保留对其他错误的失败判断。改动后本机和星曜均完整通过484项测试，渲染实现保持此前验收版本。

23:44本机、23:46星曜完成正式切换，均先确认任务空闲并持有部署锁。本机CLI仍为`0.169.1`，星曜仍为`0.171.0`，两个共享daemon均保留原进程；通知、定时任务、主机配置和本机原有端口转发保留。公开仓库只同步Yard项目源码，发布前核对提交历史边界。星曜继续使用内外`8765`和隐藏后台启动，详情见[部署记录](../../infrastructure/dcf-xingyao-yard.md)。

部署后通过两个正式HTTPS入口复查1440px和402px页面，输入框正常、页面无横向溢出，未出现页面脚本异常或本站资源加载失败。GitHub该提交的[CI](https://github.com/Krual-T/codex-yard/actions/runs/44920873391)已通过。

11月22日，本人追问上标和frontmatter支持情况。对更新前部署源码`79df572b`补做隔离浏览器检查，确认`X<sup>2</sup>`和`X^2^`在对话及Markdown文件预览中均按字面显示；公式`$x^{2}$`能生成KaTeX上标。文件顶部YAML frontmatter尚未单独解析，开头`---`成为分隔线，字段与结尾`---`组合成二级标题，正文仍可正常渲染。

同一夹具对照固定旧版`26.1013.40934`：Markdown文件的frontmatter会进入独立的Metadata区，展示`title`和`tags`，正文正常显示；普通HTML和caret上标仍按字面显示。frontmatter是已确认的文件预览迁移遗漏，上标需另外补充支持。这两项在前一轮排查中遗漏；该追问首先触发核查与补记，随后本人明确要求修复并部署。

补充修复后，对话和Markdown文件均支持`<sup>2</sup>`及`^2^`，上标使用原生`sup`元素，嵌套行内格式正常；行内代码、围栏代码、转义字符和数学公式保留各自语义。文件顶部完整的YAML frontmatter进入独立Metadata区，列表、嵌套对象、多行字符串均可读，正文不再出现额外分隔线和字段标题。无效YAML保留原文并继续显示正文；不完整头部保留全部内容，源码模式保留原文件。YAML解析仅随文件预览按需加载，对话中的普通分隔线照常处理。

本机和星曜分别通过类型检查与488项测试。干净源码屏蔽Codex App安装后，桌面及390px暗色Markdown验收通过；真实CLI文件预览和402px SSH文件夹具确认元数据、上标、源码及图片主机路由正确，Office/PDF与HTML回归通过。01:26本机、01:32星曜完成切换，两个正式HTTPS入口复验正常。GitHub公开版`86e9a205`的[CI已通过](https://github.com/Krual-T/codex-yard/actions/runs/44930129266)，发布历史只包含Yard项目。
