---
type: Engineering Note
title: Yard 原生对齐修复 Items
description: 原44项中43项已验收上线，TeX编译待补；Item45于11月25日21:31补齐原版图标、蓝色开关和路径栏，并修复桌面文件区宽度为399px时误判为窄屏的问题，已部署8765
tags: [codex-yard, implementation, ui, parity, items]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
sources:
  - id: implementation-request-20261123
    resource: conversation://codex/01a20442-0e33-7c43-b9bb-8e033dc84b7e
    author: human:tang-shaokun
    title: 本人要求全部记为item并开始持续推进
  - id: local-deployment-20261123
    resource: ../../../projects/codex-yard/.local/ui-parity-items/deployment/deployment-result.json
    author: agent:jarvis
    title: 本人要求更新后，本机8765上线3ffcfd1a，正式入口、共享后端和业务数据复验通过
  - id: parity-audit-20261123
    resource: /semantic/entities/projects/codex-yard/ui-parity-audit-20261123.md
    author: agent:jarvis
    title: 对话、侧栏、文件审查结论与隔离复现
  - id: file-tree-followup-20261125
    resource: conversation://codex/01a211b1-e81e-7031-9db2-d5f220128ed4
    author: human:tang-shaokun
    title: 更正参考为Codex App，指出右侧树与左侧文件正文缺失，要求排查原版复刻和字体细节
  - id: native-file-tree-fix-20261125
    resource: ../../../projects/codex-yard/.local/native-file-browser-20261125/report.md
    author: agent:jarvis
    title: 原版文件树修复c1d6d2a7及main集成c72634bd，桌面窄屏、546项测试和无App真实CLI验收通过
  - id: native-file-tree-deployment-20261125
    resource: ../../../projects/codex-yard/.local/native-file-browser-20261125/deployment/report.md
    author: agent:jarvis
    title: 本人要求部署后，正式8765更新c1d6d2a7；HTTP桌面、HTTPS窄屏和后台业务保留复验通过
  - id: file-browser-parity-followup-20261125
    resource: ../../../projects/codex-yard/.local/file-browser-parity-20261125/report.md
    author: agent:jarvis
    title: 本人截图追问后，原版运行对照确认箭头、蓝色按钮和路径遗漏；修复399px桌面布局，560项测试及线上三种布局通过，21:31部署49f0f2fb
---
2026-12-14 本人明确约定，Yard 讨论中的“原版”始终指 Codex App。对照时注明具体 App 版本，历史 Yard 版本只用于回归比较。


本页是本轮修复的唯一任务清单，诊断依据保留在[审查记录](/semantic/entities/projects/codex-yard/ui-parity-audit-20261123.md)及其详细报告。2026年11月23日，汤少坤要求全部记录为 item 并开始持续推进。Changes/change 继续排除。已存在的实现先验收再补缺口；观察项先核实触发条件。实现、验收、合入、上线分别记录，代码合入不代表正式服务已更新。

工作位置：ThinkPad，`worktrees/codex-yard/ui-parity-items`；分支 `user/tangshaokun/yard-ui-parity-items`，起点 `main@bee6635a`。原生参考固定 `26.1013.40934`，真实CLI为 `0.169.1`。本页首次登记43项，随后新增第44项；本批合入 `main@3ffcfd1a`，11月23日12:26上线本机8765。任务工作树已回收，分支保留。

| Item | 状态 | 工作与完成条件 |
| --- | --- | --- |
| 01 | 已验收并上线 | 首条消息从首页交接到新会话，空items/延迟规范事件期间持续可见；正式回执去重，失败保留重试草稿。 |
| 02 | 已验收并上线 | Outputs按会话归集，翻历史、跨turn、关Summary和刷新后仍能找回旧成稿。 |
| 03 | 已验收并上线 | Sources补全会话历史，保留上传/Web/MCP来源语义，分页不丢已发现来源。 |
| 04 | 已验收并上线 | 原生文件及代码引用；当前main已合入755f7317，核对点击、主机路由及Outputs。 |
| 05 | 已验收并上线 | 原生inline visualization引用，核对加载、交互和不可用状态。 |
| 06 | 已验收并上线 | artifact-template卡片与操作，核对原生语义和草稿。 |
| 07 | 已验收并上线 | task-stub卡片与任务入口。 |
| 08 | 已验收并上线 | page-preview卡片及回退链接。 |
| 09 | 已验收并上线 | github-details折叠详情。 |
| 10 | 已验收并上线 | 应用、插件、会话、页面及文件特殊链接动作。 |
| 11 | 已验收并上线 | 13种控制指令隐藏，流式不泄漏内部标记。 |
| 12 | 已验收并上线 | 空侧聊保留为草稿，首次发送才持久化；取消不留空记录，首发失败/重试/切父对话不丢输入。 |
| 13 | 已验收并上线 | 主对话与文件/侧聊统一full/split切换，保留主对话返回入口、正确输入目标和焦点。 |
| 14 | 已验收并上线 | 右栏及主区宽度协调过渡；快速反向切换、卸载、减少动效与窄屏行为正确。 |
| 15 | 已验收并上线 | 文件区、Sources、附件与tab共用文件类型图标，Office/PDF/代码等可辨认。 |
| 16 | 已验收并上线 | 编辑器Office/PDF附件缩略图，覆盖loading/ready/fallback、取消及宿主路由。 |
| 17 | 已验收并上线 | 已发送附件主点击打开预览，下载独立为动作。 |
| 18 | 已验收并上线 | turn/plan/updated步骤与进度实时展示。 |
| 19 | 已验收并上线 | 已完成Plan独立卡、索引及实施/反馈入口，复用发送与模式更新。 |
| 20 | 已验收并上线 | 上下文压缩开始/完成提示。 |
| 21 | 已验收并上线 | 命令与网络审批策略修订，保留后端对象型决策和回包契约。 |
| 22 | 已验收并上线 | Hook运行结果、阻止和反馈展示；验证真实CLI触发。 |
| 23 | 已验收并上线 | 原生指定reason的模型改路提示，保留原生显示条件。 |
| 24 | 已验收并上线 | automaticApprovalReview功能开关和有效触发条件；核实后接入适用展示。 |
| 25 | 已验收并上线 | 左栏systemError与最新turn错误投影、红色状态和说明。 |
| 26 | 已验收并上线 | 阻塞等待输入停止Working转圈，非阻塞异步问题仍可显示计算状态。 |
| 27 | 已验收并上线 | 未读、运行、等待和错误统一行尾状态槽，长标题不挤坏布局。 |
| 28 | 已验收并上线 | 原生section中的聊天成员及混合成员完整显示。 |
| 29 | 已验收并上线 | 项目、Projects、Recents与自定义分组折叠持久化。 |
| 30 | 已验收并上线 | 左栏手动已读/未读，复用后端带revision更新。 |
| 31 | 已验收并上线 | 聊天移动到项目/分组，复用既有服务。 |
| 32 | 已验收并上线 | 永久删除入口与原生确认/错误语义，验证仅用可丢弃会话。 |
| 33 | 已验收并上线 | 排序和组织视图选择，保留原生偏好语义。 |
| 34 | 已验收并上线 | 手动拖拽重排与排序持久化，保留键盘可操作入口。 |
| 35 | 已验收并上线 | 分组编辑、移除、全读等菜单。 |
| 36 | 已验收并上线 | 聊天hovercard和长标题读取/滚动，尊重减少动效。 |
| 37 | 已验收并上线 | 归档即时Undo；已有Settings恢复保持可用。 |
| 38 | 已验收并上线 | Outputs超过16条可增量查看，扫描预算不静默截断。 |
| 39 | 已验收并上线 | 结构化imageGeneration产物发现，普通Markdown图片继续有效。 |
| 40 | 已验收并上线 | Outputs加载、部分失败和重试，临时网络错误保留成功条目，折叠不清空。 |
| 41 | 部分完成 | CSV/TSV/XLSM/IPYNB与可搜索TeX源码已验收；原生TeX转PDF依赖宿主编译服务，Yard尚未接入，当前明确提示并回退源码。 |
| 42 | 已验收并上线 | 通用代码/文本查看、高亮、文件内查找、行定位和代码引用跳转。 |
| 43 | 已验收并上线 | XLSX/PPTX显式编辑保存、版本冲突和失败恢复；工作簿/演示导出PDF；Word选区、页码与评论进入草稿。已核实该原生路径无Word正文编辑/DOCX导出接口。 |
| 44 | 已验收并上线 | 已修复稀疏摘要清掉旧回复、恢复顺序、partial_answer分类和冷历史Work漏旧final；真实CLI同turn双回复六组及无App最终验收通过。 |
| 45 | 补查修复并上线 | 原版文件树核心及12px箭头、蓝色选中开关、可选文件的路径栏和文件名标签；399px桌面文件区保留左正文右目录，手机用浮层，默认渲染；21:31部署49f0f2fb。 |

## Item 45：文件树、正文布局与视觉细节

当前状态（2026年11月25日21:31）：实现提交 `ae4a2f5b` 已集成到本地 `main@49f0f2fb` 并部署正式8765。直接复用固定 Codex App `26.1013.40934` 的文件树核心、原版12px目录箭头与按钮图形；右侧目录、左侧正文，统一顶部工具栏提供可点击路径与源码切换，标签显示当前文件名。固定原版的选中树开关为蓝色，Markdown类型图标为绿色。Yard保留下载、文档网络入口与已有文件渲染器；完成范围为本项文件区及下述已验证条件。

本人最初反馈 Codex App 右侧树会保留，点击文件后在左侧直接显示文档，并追问原版字体和实现是否复用。初查时 Yard 是自有一级目录列表，点文件会隐藏列表，且多出整行“预览／源码”选项。初步修复 `c1d6d2a7` 接入原版 `qvt`/`Jvt` 核心，改为左右布局；13px、字重400、行高28px、间距5px替换此前13px、字重430、行高30px、间距8px。546项测试及宽桌面、手机模拟通过，于19:58部署。该轮原版运行截图未成功取得，验收遗漏了桌面文件面板收窄的条件，先前“完整对齐”的判断需要更正。历史证据保留在[初次修复报告](../../../projects/codex-yard/.local/native-file-browser-20261125/report.md)和[初次部署记录](../../../projects/codex-yard/.local/native-file-browser-20261125/deployment/report.md)。

本人随后发正式页面截图，指出图标、蓝色与路径仍有差异。补查取得了固定原版运行截图及DOM证据，确认漏了 `BaseFileTree` 对核心默认箭头的重映射、选中开关颜色、跨两栏的工具栏、路径选择与文件名标签。另在1280px桌面把文件区压到399px，复现旧实现按面板宽度小于520px进入手机模式：打开前正文隐藏，打开后目录隐藏。现按整个窗口小于768px判断手机布局，桌面文件区宽度为399px时保留左右两栏；手机选中文件后自动收起的目录也会在恢复桌面宽度时自动展开。原版与当前树均为system-ui、13px/400、28px行高与5px间距，此次未引入新字体。

560项测试、类型检查通过；1440×1000浅色、1280×1000浅色且文件区399px、390×844深色夹具各20项通过。干净导出并屏蔽桌面App安装和个人Codex目录后，离线安装、构建、类型检查、启动和399px界面交互通过。正式HTTP两种桌面布局及HTTPS深色窄屏复验通过，路径可选文件、文件标签更新、目录展开保留、原版蓝色与12px箭头、Markdown默认渲染、源码切换及原件下载均正常；页面异常、本站资源失败及会话变更RPC为0。

正式Web从 `f25442fb` 更新到 `49f0f2fb`，保留原有空闲订阅策略，共享daemon PID 2220244、版本0.169.1保持。4项定时任务、23条历史、2台通知设备配置及密钥保持。线上截图、旧版399px复现、固定原版对照、无App验证及回退目录见[本次补查与部署报告](../../../projects/codex-yard/.local/file-browser-parity-20261125/report.md)。该记录不扩展为整个App逐像素、最新版App、手机真机或全部远端文件格式的验收结论。

## 实施与验收记录

实现提交：`fc51b05b`（对话、Summary、侧聊/全宽布局、文件、状态和左栏），`8dafc183`（多回复保留与冷历史Work）。补充夹具提交 `d114c28a` 将阻塞等待与实际工作计数分开。同步最新main后以普通merge交付到 `main@3ffcfd1a`，产品树与干净验收版本一致。43项已验收并上线本机，Item 41的TeX PDF编译部分未完成；未推送，未操作真实会话的归档/删除或真实文件写回。

- 首条输入跨首页/新会话保持一份，规范回执按clientId确认；发送等待期间继续输入的下一份草稿保留。
- 空侧聊直到首次发送才创建。首发失败、关后重开、切父会话、刷新、发送结果未知及创建结果未知均有恢复与防重复验证；全宽标签、焦点和输入目标保持正确。
- Summary按host/thread独立收集全会话产物与来源；12轮旧文件、超过16条产物、部分失败重试、生成图片均覆盖。
- 文件类型图标、Office/PDF缩略图与回退、附件预览/独立下载、代码查找/行跳转和Notebook静态输出已验收。Office/PDF的20组浏览器场景验证了保存后ZIP内的实际XML及导出PDF的文字与页数；一次CSV初始化超时原因未定，单场景及整套复跑通过，保留失败材料。
- Plan、压缩、审批对象型决策、Hook反馈、模型改路和自动审阅事件接线完成。桌面与窄屏深色各11组通过；真实CLI验证Stop反馈与阻止提示，自动审阅仍受后端功能开关和实际事件约束。
- 左栏状态、分组、持久折叠、排序/重排、手动已读/未读、移动、永久删除与归档Undo完成20项模型及10组浏览器验收；均使用可丢弃数据。
- 原生回复组件桌面和390px暗色各11组通过。侧聊真实CLI验证10组通过，包含重载、后台运行和临时实例重启；开发验收使用隔离实例。
- 从已提交源码干净导出，屏蔽桌面App安装目录和个人Codex配置后，离线安装、构建、类型检查与535项测试通过；最终产品提交的无App浏览器与CLI验收通过，包含多段回复、侧聊/布局、文件/Office、侧栏开合、手势、状态可见性及真实CLI历史。当前平台为Linux；手机真机、Windows及全格式远端矩阵未作完整声明。

## 本机上线（2026年11月23日12:26）

本人要求“更新”后，按既有发布入口将ThinkPad的8765从 `bee6635a` 更新到 `3ffcfd1a`。发布目录由已提交的main合入版本单独导出，与535项测试及无App真实CLI验收的产品树一致；离线安装、发布构建和类型检查通过。切换前核对活跃任务、业务请求、测试/构建进程与共享工作区，在两把既有服务锁下等待请求空档，仅切换Web进程，共享CLI `0.169.1`保持原进程。

正式HTTP桌面1440px及HTTPS窄屏390px暗色复验通过：原生文件引用与产物卡可见，Word正文和3张嵌入图片正常，321,403字节下载与原件一致；全宽文件及空侧聊可通过主对话标签返回，空侧聊打开再关闭未发送创建/发送RPC；右栏及主区宽度同步动画有14个中间位置。Summary关闭预览后仍保留文件；跨turn和12轮旧文件的完整覆盖见前述隔离验收。页面脚本异常、本站资源失败及横向溢出均为0。

HTTP与HTTPS的4项前端资源均与发布文件逐字节一致。4项定时任务定义、21条运行历史、2台通知设备的订阅/配置及密钥保持，原运行中的端口转发已恢复，8766独立实例继续运行。发布目录和旧版本均保留，可按既有流程回滚。本次更新范围为本机8765，Item 41的TeX宿主PDF编译服务仍待实现。

发布、正式页面及业务状态证据分别见[部署结果](../../../projects/codex-yard/.local/ui-parity-items/deployment/deployment-result.json)、[页面复验](../../../projects/codex-yard/.local/ui-parity-items/deployment/live-smoke.json)和[业务核对](../../../projects/codex-yard/.local/ui-parity-items/deployment/business-state-check.json)。

## Item 44：流式回复块消失

本人追加反馈：回复过程中偶发一段消息消失，其他段正常。隔离真实CLI `0.169.1` 已复现具体机制：一次Stop Hook反馈让同一turn产生两段 `final_answer`，但 `thread/turns/list(itemsView:summary)` 与 `turn/completed.items` 均只含最后一段，完整items含两段。正文已有的第一段随后被旧保留策略清掉。

| 位置 | 原生行为与此次处理 |
| --- | --- |
| 结束通知 | 原生只更新状态、错误与时间。Yard同步忽略完成通知的items，保留逐条事件收到的正文。 |
| 摘要/恢复 | 原生分页按ID合并。Yard保留摘要未包含的已观察消息、同ID已显示正文及原有锚顺序；规范回复可补断线遗漏的后缀，过期active快照不复活终态。 |
| phase | 固定原生仅把commentary按过程分组。Yard移除partial_answer误分类；这是源码核实的附加差异，未声称该CLI夹具发送了partial_answer。 |
| 冷历史Work | 原生先显示末段摘要，展开时懒读完整items；旧final作为持续正文保留，收起仅隐藏过程内容。Yard允许完整Work里未在顶层展示的旧回复进入顶层，并保持收起后可见、不重复。 |

真实浏览器六组覆盖提交、流式双段连续监测、active与terminal焦点恢复、规范完成、冷重进和整页刷新；两段各一次且按原顺序。冷历史首次不读取工具正文，展开后加载，后续开合复用结果。正文模块26项定点回归通过。

原生依据保留在[多块保留机制](../../../projects/codex-yard/.local/ui-parity-audit-20261123/conversation-multiblock-retention.md)与[冷摘要分组](../../../projects/codex-yard/.local/ui-parity-audit-20261123/conversation-cold-summary-finals.md)，均含固定产物函数的可复跑纯函数验证；实现与浏览器证据已保存到项目的[验收汇总](../../../projects/codex-yard/.local/ui-parity-items/result.json)。[真实CLI消息回归](../../../projects/codex-yard/.local/ui-parity-items/standalone/streamed-messages/result.json)保留规范事件、摘要/完整历史与连续DOM记录；其他模块材料在同目录的 `validation/`。工作树回收前已核对提交、材料与进程占用。
