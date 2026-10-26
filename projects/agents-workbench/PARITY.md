# Codex App 对齐

产品负责人：Jarvis。2026-10-23，汤少坤明确：基础对话已完成，首要目标改为持续对齐 Codex App 的页面、功能和操作体验；UI 直接复刻 Codex App。此前任务分发 dashboard 的构想暂不优先实施。

目标来源：2026-10-22的[最初需求](codex://threads/01a16172-42b5-7640-b643-e34ac114ad54)包括查看Agent工作、生产者消费者任务分发、协助理清与分配需求三个界面；随后本人明确先复刻基本对话体验，再考虑dashboard。[持续开发对话](codex://threads/01a16952-044b-7ca2-b29e-f5858a9dfde0)进一步确定按Codex App页面、功能和操作复刻，2026-10-26的[本次续作](codex://threads/01a175a5-e4af-7961-8466-cb0c0705c7ce)再次确认以本文件的主要任务为主线。需求演变与原始来源见[项目记忆](../../wiki/projects/agent-task-workbench.md)。

“集中管理与验收、减少切换负担”是Jarvis从使用回顾归纳的产品判断；本人明确的阶段范围和验收以[本阶段范围](#本阶段范围)、[当前顺序](#当前顺序)和[手机基准](#手机验收基准)为准。

## 本阶段范围

2026-10-24，汤少坤进一步明确：优先补齐消息发送与控制体验，包括中断、继续、引导、完成后发送、编辑和“钢琴键”消息导航。交互、布局及实现逻辑以本机 Codex App 为准，优先复用已有实现。

以下三项**暂时不实现，属于本阶段非目标，不计入剩余对齐工作量**：

- Git：分支与工作树管理、提交、合并、推送、PR 及 Git 变更写入；新工作树分叉也暂不实现。
- 自动化：定时任务、自动触发和自动化管理页面。
- 远程能力：远程主机、多宿主管理、远程执行及跨设备任务同步。

已有只读文件与差异预览保留交付记录，当前不再扩展 Git 能力。手机通过 Tailscale 打开本机工作台，按现有 Web 入口的部署问题处理。

2026-10-25，汤少坤要求持续按主要目标调整优先级，每次上下文压缩后检查是否陷入功能细节。下一轮回到完整的日常消息流程：新建与发送、运行中引导和排队、中断与继续、编辑和长历史定位，以及手机上的连续操作。权限偏好、自动审查策略和零散装饰细节后置；出现影响主要流程的实际问题时随流程处理。

同日，汤少坤再次强调：**重点对齐 Codex App 对话界面的渲染逻辑和 UI**。当前优先核实整轮对话如何组织用户问题、中途说明、思考摘要、工具活动、最终回答与操作栏，并覆盖流式、结束、停止、等待输入、刷新及长历史状态。

2026-10-26，汤少坤再次确认前端使用 **React + TypeScript**。此前原生 JavaScript 前端偏离了这项要求，先迁移现有界面与对话渲染，再推进新增功能；不以添加依赖或更换文件扩展名视为完成。后续每次压缩恢复时，重新读取本节目标与技术栈约束。cwd 已由本人确认修复，本轮不再调查或修改。

同日本人提出直接复制Codex App界面的实现路线，并明确“侧边聊天”为**右侧打开另一段可输入的对话，主对话留在原位**。原版编译后的React前端已通过隔离运行验证；当前工程优先级转为复用原版前端、用TypeScript接通Web宿主。原始TS/TSX未随安装包提供，已验证范围与后续验收见[原版前端直接复用](#原版前端直接复用)。

## 基准与交付方式

- 以本机 Codex `26.1013.40934` 的实际安装包为界面基准，结合 [官方功能说明](https://learn.chatgpt.com/docs/features) 和 [Projects and chats](https://learn.chatgpt.com/docs/projects-and-chats) 核实操作语义。
- 功能对齐必须使用 [reverse-engineer-anything](/home/Shaokun.Tang/.codex/skills/reverse-engineer-anything/SKILL.md)：先定位原版入口、组件、状态变化、数据/RPC、回执与失败恢复，再实现工作台对应体验；UI 和交互沿用原版，不自行设计替代流程。
- 优先复用 Codex 已有协议、状态与实现逻辑。Web 宿主需要适配时，记录原版位置、复用部分和具体差异；Follow-up、Steer、排队、继续等动作逐项追踪，按实际链路确定含义。
- 执行能力复用运行中的 Codex；以本机协议 schema 和真实往返确定接口。用户已有对话、目录与配置继续沿用。
- 每批完成操作、加载、空状态、失败恢复、持久化和桌面/手机验证，再提交到 LifeKernel `main`。共享服务更新另按开发规则执行。
- 分别记录静态拆解、原版运行观察和工作台验收；接口已经接通的功能，仍需完成交互对照后才能标为体验已对齐。尚未提供的入口随对应功能一起交付。

## 手机验收基准

2026-10-25，汤少坤确认日常使用 iPhone 17 和 iPhone 15，系统为 iOS 27；通过 Safari“添加到主屏幕”后以独立 Web App 模式启动，无 Safari 地址栏和底部工具栏。两台真机的主屏幕模式为手机主要验收环境，Safari 普通标签页作为兼容场景。

- 布局与安全区：按主屏幕模式的实际可见视口布局，不为 Safari 底部工具栏预留固定空白；顶部状态区、灵动岛和底部 Home 手势区保留安全区，输入框、发送按钮、菜单和弹窗保持可见、可触达。
- 真实键盘：覆盖中文组合输入与候选栏、键盘反复弹出和收起；输入框及发送按钮随可见视口调整，页面无异常跳动、残留空白或滚动锁死。
- 滚动与历史：手势向上滚动自动加载更早历史，加载后保持阅读位置；查看旧消息期间收到新消息仍保留当前阅读位置。
- 恢复：锁屏、切后台再返回后连接和消息状态正常恢复，草稿和阅读位置保留；发送结果未知时先核对，避免重复发送。
- 验收记录：分别注明实际机型、iOS 具体版本、运行模式、实际可见视口及结果，按机型记录通过项与待解决问题。

既有 390×844、320×380 等 Chromium 检查保留为布局验证记录；iPhone 17、iPhone 15 的 iOS 27 主屏幕模式及真实软键盘仍待真机验收，完成后按实际结果更新。

## 当前运行状态

2026-10-26，原版前端直接复用实验已跑通主页、`/`命令候选、`$`技能说明与键盘选择，以及用户气泡、Markdown回答和代码高亮；七项隔离浏览器检查通过。可复现入口为`scripts/native-ui-probe.ts`，本机演示为`http://127.0.0.1:8766/`，使用独立fixture，没有接入真实Codex、凭据或用户对话。正式工作台未切换；当前优先接通原版宿主协议，再按主要消息流程验收，详见[实验记录](#原版前端直接复用)。工作树中上一批Markdown迁移仍未提交，本次不包含该批交付。

2026-10-26，第八十三批将队列行、编辑状态、审批和结构化提问迁入React + TypeScript，复用原有协议与动作控制器；修复连续键盘排序失焦，以及回答结果未知时跨会话返回丢失答案和提交锁的问题。代码`4823d2cf`普通合入本地main的`a46015b5`，严格类型检查、生产构建与最终1,701项全量检查通过。桌面及iPhone17/15参考布局覆盖排序、取回/撤销/刷新、中文回答、权限范围、失败重试及未知回执恢复；手机操作44px，页面error与warn为空。原正式网页已退出，本次用原数据目录恢复为PID861367，两入口18个响应通过，12个静态响应与main逐字节相同，Codex连接、8模型和项目/历史读取正常；daemon与桌面App保持。下一步处理专用viewer与协议控制器，详见[队列、审批与提问](#队列审批与提问)。

2026-10-26，第八十二批将长用户消息的折叠、测量、展开和打印状态及行内编辑表单迁入React + TypeScript，修复刷新恢复编辑时自动滚到底部、编辑框离开视口的问题。代码`52904b3a`普通合入main的`15c96ad2`并静态上线。全量1,696项检查、严格类型检查与构建通过，24条浏览器观察覆盖桌面、iPhone17/15参考布局及短内容区；中文草稿、焦点与选区、刷新恢复、失败重试和长文展开通过。HTTP/HTTPS共16响应通过，14个静态响应逐字节等于main，连接及8模型正常，正式四进程生命周期保持。下一步迁移队列、审批和提问，范围与证据见[长消息与行内编辑](#长消息与行内编辑)。

2026-10-26，第八十一批将用户消息、助手回答和计划卡片内部结构及复制、编辑入口、更多操作和计划控件迁入React + TypeScript，代码`9ba11d9c`普通合入main的`f2ef738f`并静态上线。全量1,695项检查、严格类型检查及构建通过；桌面、iPhone17/15参考布局完成编辑取消、刷新恢复、长消息、计划全文和流式到结束验收。向上阅读时外层110px、代码横纵120/80px保持，单条回答完成仍隐藏操作栏，整轮结束才显示。两入口16响应核对通过，14个静态响应逐字节等于main，连接及8模型正常，正式四进程启动时间保持。剩余工作集中在[当前差距](#当前差距)，本批范围见[消息控件与计划卡片](#消息控件与计划卡片)。

2026-10-26，第八十批按本人要求将主界面、输入控件与每轮对话布局迁入React + TypeScript，暂停新增Agent交互。代码`2594174b`、`fb8a92bb`普通合入main的`627a7d09`并静态上线；严格类型检查、生产构建、1,692项全量检查及最后修订后的79项相关检查通过。桌面与iPhone17/15参考尺寸完成历史懒加载、草稿恢复、流式到结束、发送、排队和停止验收，全新页面无error或warn。HTTP/HTTPS共16响应核对通过，14个静态响应逐字节等于main，两入口连接及8模型正常；正式Node、daemon、桌面和工具宿主生命周期保持。范围、旧JS迁移边界及真机待验收项见[React与TypeScript迁移](#react与typescript迁移)。

2026-10-26，第七十九批将Agent预览接入文件、计划和目标共用的右侧标签，切换保留正文、展开选择、外层及代码块阅读位置，刷新恢复Agent与固定文件的顺序和选中项。关闭最后一个Agent返回主对话，恢复时重新验证关系，失效入口移除、临时失败可重试。代码`18cf720f`普通合入main的`0a5c95dd`并静态上线；[最终1,689项检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round79-agent-tabs-L4jTs7/final-tests.log)通过，33条浏览器观察包含早期问题及修复后复验，详见[Agent共享标签与恢复](#agent共享标签与恢复)。HTTP/HTTPS共14响应核对通过，12个静态响应逐字节等于main、MIME与no-store正确，连接及8模型正常，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round79-agent-tabs-L4jTs7/service-verification.json)。正式Node PID796889继续运行，后端仍为`735be13c`；daemon、桌面与工具宿主保持运行。Agent输入交互继续补齐，Safari真机与主屏幕白带仍待复验。

2026-10-26，第七十八批输入栏、手机视口与桌面补充修复已普通合入本地main。权限移入输入框，模型右置，去掉可见的两行页脚；手机固定应用容器并稳定文档高度，键盘及输入区缩放时跟随最新回答、保留历史阅读位置。`59119569`、`0acf1a9f`、`f2c2abe2`及`bf5def38`已静态上线，最新静态来源为`deb8ce31`。cwd修复已更新到正式网页后端`735be13c`，Node为PID796889；仅重启网页连接，桌面、daemon、工具宿主及当前回合保持，登记文件逐字节不变。两入口22个响应与8模型核对通过，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round78-composer-GIVxY2/service-verification.json)。用户再次反馈的主屏幕白带改用default状态栏配置处理，旧图标可能缓存安装配置，需保存草稿后重新添加；真机效果仍待确认。

2026-10-25，第七十七批普通计划渲染以`aea892b1`提交，普通合入本地main的`f02afb10`并静态上线。每轮最后一份计划放在回答后，200px卡片打开侧栏全文；侧栏开关与预览收起联动，停止与失败保留部分计划阅读。1,677项全量检查及44组桌面、iPhone17/15参考布局记录通过，详见[普通计划与侧栏全文](#普通计划与侧栏全文)。HTTP/HTTPS共16个响应核对通过，14个静态响应逐字节等于main，MIME与no-store正确；两入口Codex连接及8模型正常，四个正式进程生命周期和cwd保持，后端仍为8d57edfd，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/service-verification.json)。

2026-10-25，第七十六批普通气泡、整轮间距与滚动折叠修复以`030272f9`提交，普通合入本地main的`fee900d1`并静态上线。1,673项全量检查及36组桌面、iPhone17/15参考布局记录通过，详见[普通气泡与对话间距](#普通气泡与对话间距)。HTTP/HTTPS共12个响应核对通过，10个静态响应逐字节等于main，MIME与no-store正确；两入口Codex连接和8模型正常，网页、daemon、桌面及常驻工具宿主四个正式进程生命周期和cwd保持，后端仍为8d57edfd，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round76-layout-BTuX15/service-verification.json)。隔离服务、数据和验收页已回收，任务工作树因daemon占用保留，未推送。

2026-10-25，第七十五批用户消息富文本以`8b4f3633`和`b41b42c3`提交，普通合入本地main的`bc17b287`并静态上线。1,670项全量检查、53组原版tokenizer对照及桌面、iPhone17/15参考布局通过，详见[用户消息富文本](#用户消息富文本)；最后的纯CSS触控复制尺寸修正由两款手机浏览器复验覆盖。HTTP/HTTPS共12个响应核对通过，10个静态响应逐字节等于main、MIME与no-store正确；两入口Codex连接和8模型正常，网页、daemon、桌面与常驻工具宿主四个正式进程生命周期和cwd保持，后端仍为8d57edfd，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round75-user-rich-text-RYJp9A/service-verification.json)。未推送，工作树继续被daemon占用而保留。

2026-10-25，第七十三批文字淡入与稳定分段以`30f2d8c2`提交，普通合入本地main的`0e8b298f`并静态上线。1,659项全量检查、106组原版函数对照及桌面、iPhone17/15参考布局通过，详见[文字淡入与稳定分段](#文字淡入与稳定分段)。HTTP/HTTPS共12个响应核对通过，10个静态响应逐字节等于main、MIME与no-store正确，两入口Codex连接与8模型正常；网页、daemon、桌面与常驻工具宿主四个正式进程启动时间和cwd保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round73-text-segments-ueTW8l/service-verification.json)。未推送，工作树继续被daemon占用而保留。

2026-10-25，第七十二批自适应文字缓冲以`a95167c6`提交，普通合入本地main的`f0cad8bf`并静态上线。1,652项全量检查、178组原版控制器时序对照及桌面、iPhone17/15参考布局通过，详见[流式文字缓冲](#流式文字缓冲)。HTTP/HTTPS共8个响应核对通过，6个静态响应逐字节等于main、MIME与no-store正确，两入口Codex连接与8模型正常；网页、daemon、桌面与常驻工具宿主四个正式进程启动时间和cwd保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round72-text-stream-pGUpFe/service-verification.json)。未推送，工作树继续被daemon占用而保留。

2026-10-25，第七十一批聊天代码高亮以`ad687409`提交，普通合入本地main的`3cbca1ee`并静态上线。1,644项全量检查、128个原版语言别名、30组原函数状态与分类对照及桌面、iPhone 17/15参考布局通过，详见[代码语法高亮](#代码语法高亮)。HTTP/HTTPS共84个响应核对通过，82个静态响应覆盖全部36个生成模块，内容逐字节等于main、MIME及no-store正确，两入口Codex连接与8模型正常；四个正式进程生命周期和cwd保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round71-code-rendering-CiveBW/service-verification.json)。未推送，工作树继续被daemon占用而保留。

2026-10-25，第七十批流式Markdown节点保留以`348d7760`提交，普通合入本地main的`38fdca99`并静态上线。1,636项全量检查与桌面、iPhone 17/15参考布局通过，详见[流式Markdown连续阅读](#流式markdown连续阅读)。HTTP/HTTPS共8个响应核对通过，6个静态响应逐字节等于main，MIME及no-store正确，两入口Codex连接和8模型正常；网页PID588313、daemon PID109775、桌面PID2998及常驻工具宿主PID410286启动时间和工作目录保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round70-streaming-YoIBI0/service-verification.json)。未推送，工作树仍被daemon占用而保留。

2026-10-25，第六十九批上下文压缩渲染与状态扫光裁剪以`f39a5d3e`、`d1f639cb`提交，普通合入本地main的`27961f39`并静态上线。1,634项全量检查、48组原版状态对照及桌面、iPhone 17/15参考布局通过，详见[上下文压缩状态](#上下文压缩状态)。正式HTTP/HTTPS共18个响应核对通过，16个静态响应逐字节等于main，MIME及no-store正确，两入口Codex连接及8模型正常；网页PID588313、daemon PID109775、桌面PID2998与常驻工具宿主PID410286启动时间和工作目录保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round69-transcript-JX17Wr/service-verification.json)。未推送，工作树仍被daemon占用而保留。

2026-10-25，第六十八批子Agent身份、只读预览与长回合开头问题以`df6cbe05`提交，普通合入main的`8d57edfd`。1,629项全量检查、桌面及iPhone 17/15参考布局通过，详见[子Agent预览与长回合问题](#子agent预览与长回合问题)。正式网页Node在既有restart.lock内更新为PID588313，agentPreviewSupported已启用；更新前无连接、待处理请求、网页子进程或原生已加载任务。daemon PID109775、桌面PID2998与常驻code-mode host PID410286生命周期保持，三个登记文件逐字节不变，见[服务更新](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round68-agent-preview-5jl5OA/service-update.json)。HTTP/HTTPS共16个响应核对通过，14个静态响应逐字节等于main，MIME与no-store正确，两入口Codex连接及8模型正常，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round68-agent-preview-5jl5OA/service-verification.json)。隔离服务、临时数据和浏览器现场已清理，工作树仍被daemon占用而保留，未推送。

2026-10-25，第六十七批Agent协作活动渲染以`90d26749`提交，普通合入本地main的`945ee001`并静态上线。1,621项全量测试、8组原版路径及3组接收者对照，以及桌面、iPhone 17/15参考布局检查通过，详见[Agent协作活动](#agent协作活动)。HTTP/HTTPS共12个响应核对通过，其中10个静态响应逐字节等于main，MIME与no-store正确，两入口Codex连接和8模型正常；网页PID490577、daemon PID109775及桌面PID2998的启动时间与工作目录保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round67-agent-activities-2zLX4E/service-verification.json)。隔离服务、临时数据及浏览器现场已回收；任务工作树仍被daemon使用，继续保留，未推送。

2026-10-25，第六十六批命令执行渲染以`210aa06d`提交，普通合入本地main的`29df9ec4`并静态上线。1,613项全量测试、8组原版shell解包与18组终端文本对照，以及桌面、iPhone 17/15参考布局检查通过，详见[命令执行与输出渲染](#命令执行与输出渲染)。HTTP/HTTPS共14个响应核对通过，其中12个静态响应逐字节等于main，MIME与no-store正确，两入口Codex连接及8模型正常；网页PID490577、daemon PID109775和桌面PID2998保持运行，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round66-command-rendering-q9rDlj/service-verification.json)。隔离服务、临时数据及浏览器现场已回收；任务工作树仍被daemon占用而保留，未推送。

2026-10-25，第六十五批文件修改渲染以`c36738bd`提交，普通合入本地main的`d5584c84`并静态上线。1,607项全量测试、原版19组补丁构造对照及桌面、iPhone17/15参考布局检查通过，详见[对话中的文件修改](#对话中的文件修改)。HTTP/HTTPS共12个静态响应逐字节等于main，MIME与no-store正确，两入口连接和8模型正常；网页PID490577、daemon PID109775及桌面PID2998保持运行，无需重启。两组隔离服务与临时数据已回收，工作树仍被daemon占用而保留，未推送，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round65-file-activity-Em0xcW/service-verification.json)。

2026-10-25，第六十四批网页搜索渲染以`6068f886`提交、普通合入本地main的`89d131c5`并静态上线。1,597项全量测试与桌面、iPhone 17/15参考布局检查通过，详见[网页搜索活动](#网页搜索活动)。HTTP/HTTPS共10个静态响应内容逐字节等于main，MIME与no-store正确；两入口Codex连接及8模型正常。网页PID490577、daemon PID109775和桌面PID2998保持运行，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round64-web-search-WE9pC2/service-verification.json)。隔离服务、数据和浏览器现场已回收；任务工作树仍被daemon使用，继续保留，未推送。

2026-10-25，第六十三批按原版分类展示普通MCP工具结果，代码`16290421`普通合入本地main的`f708cfb5`。1,593项全量测试通过；正式网页Node已在既有restart.lock内安全更新为PID490577，音频CSP生效。更新前网页无连接、待处理请求或子进程，原生唯一已加载会话为idle，daemon下只有三个已核实的常驻工具宿主。更新后该会话保持idle，daemon PID109775、桌面PID2998及三个宿主生命周期不变，三个登记文件逐字节保持，见[服务更新](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round63-tool-rendering-6gQNel/service-update.json)。HTTP/HTTPS共12个静态响应200，MIME、no-store、媒体策略和内容与main逐字节核对通过，两入口Codex连接及8个模型正常，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round63-tool-rendering-6gQNel/service-verification.json)。范围及手机参考布局见[MCP工具结果](#mcp工具结果)，任务工作树继续保留，未推送。

第六十一批的原生命令活动摘要已随`5008e3a8`普通合入main的`6a66ea01`并静态上线，1,584项当批全量测试及HTTP/HTTPS共8个响应核对通过，正式进程保持运行；后续组状态由第六十二批继续调整，见[原生命令活动摘要](#原生命令活动摘要)。

2026-10-25，第五十九、六十批静态前端已交付到本地main。队列编辑图片恢复提交为`b1663f19`，对话渲染提交为`ab47155b`，导航、开头问题保留与回答更多菜单修订为`eeede49f`，首批普通合入`f15f1df4`；后续完整工具组计数修订为`4657345b`，随本记录一并交付。同步最新主线后1,581项全量测试通过；HTTP与HTTPS首页及十个改动资源共22个响应200，MIME、no-store及逐字节内容核对通过，两入口Codex连接正常。网页Node PID370970、daemon PID109775和桌面PID2998启动与工作目录保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round60-message-rendering-yHpvX2/service-verification.json)。验收范围及剩余差距见[对话渲染](#对话分组与回答渲染)和[队列编辑图片恢复](#队列编辑图片草稿恢复)。

2026-10-25，第五十八批手机底部留白修复以`298e857d`提交、普通合入本地main的`46abf891`并静态上线。HTTP与HTTPS首页、viewport.mjs及viewport.css共6个响应200，MIME、no-store和逐字节内容核对通过，Codex连接正常；网页Node PID370970、daemon PID109775及桌面PID2998生命周期保持，无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round58-iphone-bottom-0rU5r7/service-verification.json)。1,547项全量测试通过，受控复现、两机参考布局和真机待验收范围见[手机底部留白](#手机底部留白)。

2026-10-25，第五十七批图片草稿恢复以`123aff67`提交，普通合入本地main的`9dad25fd`并静态上线。HTTP和HTTPS首页及attachments.mjs共4个响应200，MIME、no-store及逐字节内容核对通过，两入口Codex连接正常。网页Node现为PID370970，已包含另一项已交付的桌面对话兼容修复；本批未重启网页、daemon PID109775或桌面PID2998，启动时间与工作目录保持，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round57-image-drafts-RqXXnW/service-verification.json)。同步最新main后1,545项全量测试通过；两款iPhone参考尺寸检查及实际范围见[图片草稿刷新恢复](#图片草稿刷新恢复)。

2026-10-25，第五十六批代码以`5019bc4d`提交、`199f760d`普通合入本地main，手机紧凑输入栏已静态上线。HTTP和HTTPS首页及四个改动资源共10个响应200，MIME和no-store正确、内容逐字节等于main；两入口Codex连接正常。网页Node PID339520、daemon PID109775及桌面PID2998的启动时间与工作目录保持，本批无需重启，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round56-message-flow-h5EX9M/service-verification.json)。1,526项全量测试与消息完整流程检查通过，手机基线已改为iPhone 17和15；本批完成参考尺寸的Chromium布局检查，真机结果继续按[手机验收基准](#手机验收基准)记录。

2026-10-25，第五十五批代码以`d74cd939`提交、`02909686`普通合入本地main，正式网页Node更新为PID339520，Ultra受限继续已上线。更新前确认仅当前任务活跃，网页无连接、子进程和待处理请求；managed daemon仅有本批两条空闲ephemeral实验记录，逐一核对ID、目录与状态。无rollout记录的原生归档被拒绝，实验残留node_repl进程按精确归属清理；两条空记录仍在daemon内存。复用restart.lock、原环境及固定数据目录，三个登记文件逐字节保持，daemon PID109775及桌面PID2998生命周期不变，见[更新记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round55-permission-flow-i9MwTx/service-update.json)。HTTP与HTTPS首页及三个前端资源共8个响应200，MIME和no-store正确、逐字节等于main；八个模型、权限接口及新的受限候选字段正常，正式核验零写入，见[服务验证](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round55-permission-flow-i9MwTx/service-verification.json)。本批1,518项全量测试通过，范围见[Ultra与受限权限继续](#ultra-与受限权限继续)。

2026-10-25，第五十四批代码以`adbd9807`提交、`e9a350d1`普通合入本地main，正式Node更新为PID321304，权限选择与额外授权已上线。首次预检因daemon短暂子进程中止，原服务继续运行；子进程退出后重新确认无其他活跃任务、后端连接、loaded会话、子进程和待处理请求，再复用restart.lock更新。原环境、固定数据及三个登记文件逐字节保持，daemon PID109775和桌面PID2998生命周期不变，见[更新说明](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round54-permissions-KF7yii/deployment-notes.md)。HTTP与HTTPS的首页及四个前端资源共10个响应200，MIME、no-store正确且逐字节等于main；两入口连接正常、八个模型可用、权限能力启用，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round54-permissions-KF7yii/service-verification.json)。1,503项全量测试与桌面、390×844、320×380 Chromium实操通过，范围见[权限选择与额外授权](#权限选择与额外授权)。

2026-10-25，第五十三批代码以`7d12376a`提交、`11398a32`普通合入本地main，对话改名的应用Undo/Redo与手机改名弹窗已静态上线。未重启正式网页Node PID281683、daemon PID109775或桌面app-server PID2998，三个进程的启动时间与工作目录保持。HTTP与HTTPS的首页、navigation.mjs、app.mjs和styles.css共8个响应200，MIME及no-store正确，内容逐字节等于main；两入口Codex连接正常、八个模型可用，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round53-undo-LZLIEm/service-verification.json)。1,478项全量测试及桌面、390×844、320×380 Chromium实操通过，范围见[会话改名的应用撤销](#会话改名的应用撤销)。

2026-10-25，第五十二批从已验收并合入main的`42f60d03`更新正式网页Node为PID281683，思考即时折叠、完成时间快照与动画已上线。更新前通过任务工具确认仅当前任务活跃，原生loaded列表为空，网页后端无客户端连接、子进程和待处理请求，复用既有restart.lock；Tailscale前端的空闲TLS连接独立于Node。原环境、固定数据和三个登记文件保持原样，daemon PID109775及桌面PID2998的进程生命周期未变，见[更新证据](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/service-update.json)。本机及HTTPS状态均连接正常、八个模型可用；首页、app.mjs、state.mjs和styles.css共8个响应200，MIME与no-store正确且内容逐字节等于main，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/service-verification.json)。1,470项全量测试及桌面、390×844、320×380 Chromium实操通过，范围见[思考完成与恢复](#思考完成与恢复)。

2026-10-25，第五十一批的历史预取及阅读位置修复已合入main的`99493ae4`并作为静态前端上线。网页Node PID246992、managed daemon PID109775、桌面app-server PID2998的PID、启动时间及工作目录均保持；未重启服务。本机与HTTPS的首页和app.mjs共4个响应200，MIME及no-store正确，内容逐字节等于main；两入口Codex连接正常、八个模型可用，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round51-history-ilyyO1/service-verification.json)。1,466项全量测试及桌面、390×844、320×380 Chromium实操通过，范围见[历史预取与阅读位置](#历史预取与阅读位置)。

2026-10-25，第五十批从已验收并合入main的`29f47c10`更新正式Node为PID246992，新旧对话共用模型菜单、后续回合模型设置、力度滑条和失败恢复已上线。更新前通过任务工具、原生loaded列表、连接、子进程和待处理请求确认无占用，复用既有restart.lock及原环境。固定数据目录和三个登记文件逐字节保持，daemon PID109775与桌面app-server PID2998的进程生命周期未变化。HTTPS状态、八个模型、原生已读和threadModelSettingsSupported均正常；本机及HTTPS共46个静态响应的MIME正确、内容与main文件逐字节相等，包含新菜单、manifest、favicon和Apple图标。1,454项全量测试及桌面、390×844、320×380 Chromium实操通过，见[模型与思考力度](#模型与思考力度)。

2026-10-25，第四十九批补齐输入框应用候选，从已验收并合入main的`345b7ebb`更新正式Node为PID224839。更新前通过任务工具、原生loaded列表、连接、子进程及待处理请求确认无占用，复用既有restart.lock；原环境、固定数据目录和三个登记文件保持原样，daemon PID109775及桌面app-server PID2998继续运行。HTTPS状态与应用接口均200，appsSupported为true，当前已安装应用为空；本机及HTTPS共18个静态资源响应200，与main文件逐字节相等。1,443项全量测试、289项相关检查及桌面、390×844、320×380 Chromium实操通过，范围与证据见[输入框应用选择](#输入框应用选择)。

2026-10-25，第四十八批补齐输入框技能选择、五分钟缓存与变更刷新、技能引用的撤销恢复和手机短屏候选。静态前端随main更新，刷新取得；正式Node PID183410继续运行。当前完整验收见[输入框技能选择](#输入框技能选择)。

2026-10-25，第四十七批从已验收并合入 main 的 `8dfa75f8` 更新网页 Node，PID183410，独立于当前终端运行。含运行中补充要求的已结束回合可编辑开头消息；重试成功后立即同步历史。HTTPS 首页、八个模型、原生已读与 steeredMessageEditingSupported 验证正常，正式响应的三个相关前端文件与 main 源码逐字节一致。更新前确认无网页连接、子进程、已加载会话和待处理请求，复用既有 restart.lock；固定数据目录及三个登记文件保持原样，managed daemon PID109775和桌面app-server PID2998继续运行。

正式入口为 [Tailscale HTTPS :8765](https://shaokun.taildeb999.ts.net:8765/)，需要手机加入同一Tailscale网络并保留端口。第五十六批的1,526项全量测试与消息完整流程检查通过，见[手机输入栏与连续操作](#手机输入栏与连续操作)，后续批次见本节顶部；第五十二批的思考完成时间快照已在正式Node启用。此前的消息编辑、发送键、短屏编辑、导航焦点和 Stop 清理继续有效。未配置开机自启动；iPhone 17和15的iOS 27主屏幕模式、Safari真机和实际软键盘仍待验收。

2026-10-25，第四十三批从 main 的 `f8376b97` 更新网页 Node，PID127363，Stop 的 Node REPL 清理已生效。更新前通过任务工具、原生 loaded 列表、进程与连接检查确认无执行占用，并复用既有 restart.lock；沿用原环境和固定数据目录。managed daemon 仍为 `0.163.0`、PID109775，桌面 app-server 仍为 PID2998；三个登记文件、项目置顶和配置保持原样。HTTPS 首页、历史列表、八个模型及原生已读状态正常。未配置开机自启动，Safari 真机、主屏幕与软键盘仍待验收。

第四十一批更新网页前确认无网页连接、待处理请求、终端与同实例任务占用；沿用原环境及固定数据目录，`sidebarHistorySupported` 已启用。当时 daemon 为 PID57194，第四十二批已替换；网页与桌面进程保持运行。

2026-10-25，系统重启后网页 Node 与原控制 daemon 停止，Tailscale HTTPS `:8765` 转发仍在。已从固定目录的已提交源码 `d1f426c9` 恢复网页，并通过原生daemon start恢复控制入口；运行daemon为`0.162.1`、CLI为`0.163.0`，桌面App的原进程未重启。HTTPS首页、连接、模型、原项目与会话列表验证通过。手机入口及指定来源配置见[README](README.md#手机访问tailscale-https)，未新增开机自启动配置。下方各批次“旧服务尚未重启”保留为当时的交付状态；历史`/tmp`证据随重启清理，第三十九批已重建保留在任务工作树的忽略目录中。手机Safari真机、主屏幕与软键盘仍待验收。

第三十九批合入main后，确认网页无连接、无子进程及待处理请求，从`40ea5bbd`更新Node，运行PID66851，独立于当前终端。queueEditHistorySupported与queueUndoSupported已返回true；HTTPS首页、原有历史、项目、模型、manifest、favicon和实际声明的Apple图标地址验证通过。首次检查根目录`/apple-touch-icon.png`得到404，页面实际引用`/icons/apple-touch-icon.png`，后者为200。

第二十二批新增思考摘要、自动历史加载、项目整组置顶、图标和 iPhone 布局修复；本次未重启共享 Node。静态前端随本地 `main` 更新，刷新可取得，包括过滤旧服务误发布的内部宿主工具待办；新增项目置顶接口与 PNG/manifest 响应需要服务更新后生效。主屏幕安装与真机 Safari 操作尚待确认。

第二十三批新增每段对话的待确认提交保护、成功回执校验及只读核对接口；本次同样未重启共享 Node。前端可从已收到的原生用户消息确认结果，新分页核对接口及后端回执校验需要服务更新。旧服务缺少该能力时，核对按钮明确禁用，待确认状态继续保留。

第二十四批保存运行中发送方式偏好，并补齐明确 inactive 后的新回合准备和压缩期间回队；本次未重启共享 Node。发送方式偏好随静态前端刷新取得，自动恢复需服务更新。两种 Resume、消息编辑及 active-ID 变化后的重定向继续补齐。

第二十五批补齐空输入“继续任务”和暂停队列的“继续”，保留草稿并共用待确认保护；本次未重启共享 Node。新入口按 resumeSupported 能力禁用旧服务，服务更新后可用。空继续的成功回执仅保存在 Node 内存，重启丢失或原生结果未知时保留待确认。消息编辑、队列取回/撤销与拖动重排、active-ID 重定向继续对齐。

第二十六批将队列编辑移入主输入框，补齐取回、撤销、附件恢复和重新排队后的原位置恢复；本次未重启共享 Node。旧服务缺少 queueEditingSupported 时禁用编辑。已发消息编辑、拖动重排和 active-ID 重定向继续对齐。

第二十七批补齐活动回合 ID 变化后的单次 Steer 重定向，覆盖主输入框和排队项，并同步当前对话；超时和错关联回执继续保留待确认。1,128 项全量测试、隔离原生验证及桌面/390px/320px Chromium 流程通过。共享 Node 未重启，新增重定向逻辑需服务更新后生效；已发消息编辑和拖动重排继续对齐。

第二十八批补齐最近独立用户消息的原位编辑：取消、带原附件重新发送、失败后的保留与只读核对；历史回退后清理旧回答与导航，主输入框草稿独立保留。1,157 项全量测试、隔离原生实验及桌面/390px/320px Chromium 实操通过。共享 Node 未重启，入口按 messageEditingSupported 禁用旧服务；含 Steer 的多用户输入回合、富文本/批注、纯图片无 text 输入及旧历史格式仍用原生 App 编辑。

第二十九批补齐队列把手拖动、边缘滚动和取消，保留键盘/上下按钮；已展开的队列分页在排序和刷新后保留。1,175 项全量测试与桌面/390px/320px Chromium 实操通过。复用已有 reorder 接口，前端随本地 main 更新；共享 Node 保持运行。Safari 真机和截图视觉签收仍待完成。

第三十批补齐两次 Esc 停止、边界优先、每会话停止在途状态及未知结果只读核对；手机停止按钮为 44×44。成功回执精确更新目标回合，保留已完成状态、新回合、草稿与队列。1,184 项全量测试通过，桌面/390px/320px Chromium 覆盖停止与恢复；最后一项旧错误提示清理由回归测试覆盖。复用现有 interrupt 后端，静态前端随本地 main 更新，共享 Node 保持运行。耐久任务、任务目标与后代/REPL 停止链路继续补齐。

第三十一批扩展本机用户 Stop：先尝试暂停活动目标，再中断父回合，并在后台清理后代；两回合间的活动目标也可停止。目标暂停失败仍停止回合，目标读取失败保留只读核对入口，草稿和队列继续保留。1,208 项全量测试及桌面/390px/320px Chromium 实操通过。新增 stop 接口、目标快照和后代清理当时需要 Node 更新；后续目标管理与 Node REPL 清理分别由第三十二至三十四批、第四十三批补齐，耐久远程宿主属于本阶段非目标。

第三十二批在输入框上方显示已有目标的状态、正文和 tokens，提供暂停与继续。暂停让当前回合继续完成，恢复由 Codex 原生自动执行；未知回执可刷新恢复并只读核对，草稿和队列保留。1,226 项全量测试、隔离原生实验及桌面/390px/320px Chromium 实操通过。共享 Node 保持运行，新入口按 goalControlSupported 禁用旧服务；目标创建、编辑、清除及原版恢复确认弹窗继续补齐。

第三十三批补齐文字目标创建、替换确认、右侧页签编辑与直接清除，长正文按原版附件文件协议保存。草稿、队列、刷新后的未知结果和跨会话回执继续隔离；手机编辑操作与面板关闭达到 44px。1,247 项全量测试、隔离原生实验及桌面/390px/320px/紧凑高度 Chromium 实操通过。共享 Node 保持运行，新增管理入口按 goalManagementSupported 禁用旧服务；目标附件、原版合成消息、编辑页签恢复及恢复确认继续对齐。

第三十四批接入图片和项目文件目标，支持纯附件；图片与长正文复用原版附件目录协议，成功后显示独立的本页 `/goal` 消息。1,253 项全量测试及桌面/390px/320px/紧凑高度 Chromium 实操通过，核对成功立即重绘消息，后来草稿和原队列保留。已核实原版目标页签缺少 durableRoute，刷新关闭符合原版，编辑稿仍可重新打开。共享 Node 保持运行，附件入口按 goalContextSupported 禁用旧服务；粘贴长文附件、富文本与恢复确认继续补齐。

第三十五批补齐长文粘贴附件、完整预览、放回输入框、队列取回/撤销及普通消息、立即补充和目标协议。刷新与未知结果仅清已提交附件，后来草稿保留；紧凑窗口输入框可独立滚动，文件菜单限制在可见范围，手机发送按钮为 44×44。1,270 项全量测试及桌面/390px/320px/紧凑高度 Chromium 实操通过。原版日常打开会话明确关闭目标恢复确认，因此该流程保持直接打开。共享 Node 保持运行，长文附件按 pastedTextSupported 门禁，完整富文本及磁盘回收仍有差异。

第三十六批补齐文件树右键、触屏行菜单与已打开文件的“加入对话”，复用原文件草稿、发送与队列，目录别名按 canonical cwd 去重。手机加入后返回输入框，菜单操作为 44px，缩窄时按可见视口重新定位。1,277 项全量测试及桌面、390px、320×380 Chromium 实操通过；迟到回执保留后来草稿，缺失文件发送失败后保留引用。共享 Node 保持运行，本批无需新增接口；选区与富文本继续补齐。

第三十七批补齐源码选中文字上下文、聚合预览、草稿刷新恢复，以及普通/排队/Steer/目标和编辑链路。1,300项全量测试及桌面、390×844、320×380 Chromium 实操通过；短拖选浮层改为松开后显示，迟到回执保留新增选区与正文。隔离资源已回收，共享 Node 保持运行，旧服务按 selectedTextSupported 禁用新增与携选区发送。一般富文本、批注与触屏选区手柄继续对齐。

第三十八批接通待发消息删除的应用 Undo/Redo：60秒内恢复完整输入及位置，每次确认后重新计时；跨会话导航、命令面板和输入框外快捷键保留独立草稿。1,332项全量测试及桌面、390×844、320×380 Chromium 实操通过，原生未知结果核对没有重复写入。共享Node保持运行，新入口依赖queueUndoSupported，旧服务继续普通删除。其他应用动作与队列编辑的全局撤销继续对齐。

第三十九批将队列编辑接入30分钟应用Undo/Redo，保留显式撤销编辑的持续恢复能力；修复未知状态的顶部核对禁用和迟到Redo补偿后的失效提示。1,347项全量测试通过，重建桌面、390×844和320×380验收，紧凑视口下整个输入区可滚动。新增能力按queueEditHistorySupported启用，详见[编辑动作的应用撤销](#编辑动作的应用撤销)。

第四十批接通主输入框的文字Undo/Redo与应用历史：有文字先处理当前对话的文字历史，耗尽后处理应用动作；空白Undo有应用动作时直接执行，Redo仍先恢复文字。隔离搜索框及其他会话，发送失败和后来草稿保留文字历史。1,368项全量测试及桌面、390×844、320×380 Chromium实操通过，页面error日志为空；纯静态前端随main更新，无需重启Node。原版依据、Web适配和限制见[输入框文字与应用撤销](#输入框文字与应用撤销)。

第四十一批将项目及对话的置顶、取消置顶接入60秒应用Undo/Redo，恢复原相邻位置、跨对话导航和独立草稿；未知回执通过侧栏只读核对恢复历史。1,379项全量测试通过，桌面及390×844、320×380 Chromium实操通过；项目/会话菜单、导航收起和顶部按钮扩大到44px。sidebarHistorySupported已随正式Node更新启用，见[项目与对话置顶的应用撤销](#项目与对话置顶的应用撤销)。

第四十三批补齐 Stop 的 Node REPL 执行清理，沿用原版记录协议、进程归属确认和十秒取消预算。1,400 项全量测试及桌面、390×844、320×380 Chromium 实操通过；自建目标内核与子进程结束，宿主、无关执行、草稿和队列保留。正式 Node 已更新，详见 [Node REPL 执行清理](#node-repl-执行清理)。

## 当前顺序

当前优先复用安装包中的原版React前端，新增Web宿主适配使用TypeScript。先用隔离对话接通真实历史、发送与事件，再验收图片、计时、动态状态、可输入的右侧对话和恢复；原版资源复用及宿主契约按固定版本维护。现有工作台继续可用，已有React迁移成果保留；手工扩展viewer暂缓。cwd已由本人确认解决，不纳入后续工作。

| 顺序 | 使用流程 | 验收条件 | 状态 |
| --- | --- | --- | --- |
| 1 | 对话渲染与消息控制 | 用户问题、活动与回答分层，流式及结束状态一致；中断、继续、引导、编辑与消息导航沿用原版链路 | 已补普通对话分组、工作过程折叠、活动与思考统一标题、MCP分类结果、网页搜索、文件修改历史diff、命令输出卡片、Agent协作与只读预览、压缩状态、回答操作栏、流式Markdown节点保留、按需代码高亮、自适应文字缓冲、分词淡入、稳定segment key、长用户消息折叠、普通用户富文本、普通气泡与16px逻辑块间距；滚动不再自动展开工作过程。其余特殊活动、子Agent交互与多标签和timeline继续对齐 |
| 2 | 查找和整理会话 | 搜索可找到未加载的历史；菜单改名写回 Codex；置顶刷新后保留；归档后移出侧栏，可在归档页恢复；跨项目草稿保留 | 已验收 |
| 3 | 导航与偏好 | 项目可折叠；会话排序；侧栏可收起；设置页提供外观与快捷键；手机完整操作菜单；统一命令面板 | 基础导航、原生已读同步和完整活动视图已验收 |
| 4 | 查看执行产物 | 点击文件查看内容；长输出、图片和 Markdown 链接可打开；保持会话阅读位置 | 基础查看及已有只读差异已验收，文件上下文操作继续补齐 |
| 5 | 组织复杂工作 | 计划模式、附件与上下文、原项目分叉/侧聊、任务目标；逐项核实运行版能力 | 已补计划、图片、文件引用、源码选区、长文粘贴、原项目分叉及目标创建/编辑/清除/控制、附件目标与本页消息；日常目标恢复入口已核实，富文本和复杂上下文继续补齐 |
| 6 | 管理本机运行环境 | 项目、终端、插件/技能、配置和连接；优先复用 Codex 已有对象 | 底部内置终端、已安装技能、插件管理、目录浏览及会话权限选择已验收；权限偏好与模型联动继续补齐 |
| 7 | 运行状态与通知 | 审批、提问和轮次完成提醒；沿用原版状态与通知语义 | 已验收；后续随相关流程回归 |

## 当前差距

截至2026-10-26，原版前端隔离运行后按下列实际边界推进；已有工作台功能、原版运行和参考尺寸检查分别保留验证条件。

| 优先顺序 | 当前差距 | 当前依据与已交付范围 | 下一步 |
| --- | --- | --- | --- |
| 1 | 原版前端尚未接入真实Web宿主 | [原版复用实验](#原版前端直接复用)已跑通主页、候选、mention及Markdown/代码；真实历史、发送和流式事件仍待接入。现有工作台的[React迁移](#react与typescript迁移)已覆盖主要界面，专用viewer和协议控制器仍有旧JS | 使用TypeScript适配原版宿主与现有Codex协议，在独立测试对话验收发送、引导、排队、中断、继续、编辑和刷新恢复 |
| 2 | iPhone真机键盘、安全区、主屏幕白带及后台恢复仍未完成复验 | [手机基准](#手机验收基准)明确iPhone17/15、iOS27、主屏幕模式；当前浏览器证据为Chromium参考布局及受控视口 | 有真机反馈或可用真机连接时验证实际键盘、锁屏和前后台恢复，按复现修复；同时推进可独立完成的界面迁移 |
| 3 | 图片、目标计时、动态运行状态及动画仍待原版真实数据验收 | 原版普通文字与代码已隔离运行；现有工作台的[对话分组](#对话分组与回答渲染)、[MCP结果](#mcp工具结果)及[用户富文本](#用户消息富文本)保留原有交付。本人反馈图片未显示、字体模糊、运行圈不动和动画不流畅 | 在原版前端接通真实数据后检查图片路径、目标时间和动态状态，实际观察字体与动画；特殊活动随可达流程验收 |
| 4 | 可输入的右侧对话尚未完成 | 本人明确要求右侧另一段可输入对话、主对话留在原位；已有[Agent共享标签](#agent共享标签与恢复)提供只读切换及恢复，[普通计划](#普通计划与侧栏全文)可打开全文 | 接通原版侧聊的创建、输入、独立状态与关闭恢复，再验收标签及计划/目标路由恢复 |
| 5 | 文件上下文操作、权限偏好与模型联动仍有差距 | [文件预览](#文件与变更)、[模型](#模型与思考力度)和[权限](#权限选择与额外授权)已有基础操作及失败恢复 | 随日常查找、阅读产物和消息发送流程补齐；装饰性偏好后置 |

Git、自动化和远程能力继续按本阶段非目标处理。cwd已解决，不再列入差距。各批测试与浏览器记录用于证明相应范围，完整功能与UI对齐继续以上述剩余项推进。

## 原版前端直接复用

2026-10-26，本人追问能否直接复制React + TypeScript界面。Jarvis的工程判断：**优先直接复用原版编译后的React前端，新增工作集中在TypeScript宿主适配。** 该路线已取得运行证据，真实后端接入和日常使用验收继续推进。

本机`/usr/lib/chatgpt/resources/app.asar`为`openai-codex-electron`、版本`26.1013.40934`。`webview/`有20,359个条目，没有`.map`或TS/TSX/JSX源码；可直接使用的产物为编译后的JS、CSS、字体及其他资源。实验按请求从本机安装包读取，没有解压或提交整包，没有改动原版React模块。首页仅插入同源的fixture宿主脚本，所有外部网络由CSP隔离；人工演示与自动验收共用该入口。

原版启动入口为`webview/index.html` → `assets/index-acf264e41d60.js`。宿主通过`electronBridge`传递状态、fetch与MCP消息；`connect-app-host`使用MessagePort连接应用服务。实验直接复用`app-shared-61271c39e3c5.js`的`kot` RPC引擎及`Eot` RpcTarget，提供`appInfo`与最小应用服务；这些导出别名与当前版本绑定。下一版本需要重新核实宿主契约。

七项自动检查全部通过：原版主页、`/`命令候选、`$`技能说明、方向键加Enter生成原版技能mention、完整用户/助手对话与代码、402px布局无整页横溢，以及无未捕获页面异常。实际截图已核看用户气泡、Markdown、TypeScript高亮和复制按钮；复制写入本轮未实测。console仍有被隔离的外部请求及未实现fixture接口的告警，不将此记录为完整App无错误。402×874检查属于Chromium布局观察，iPhone真机键盘、安全区与后台恢复继续按[手机基准](#手机验收基准)验收。

实验数据是固定的一轮对话、模型和技能；`0.142.0-alpha.6`是fixture声明值，未用它描述真实daemon版本。本轮没有请求真实模型、读取用户历史或写入已有对话。真实接入还需完成RPC/事件、图片与文件URL、设置和草稿持久化、可输入侧聊及恢复；原版打开历史时会调用`thread/resume`，下一步先用独立测试对话核实其副作用与现有后端兼容性。

运行脚本为[`scripts/native-ui-probe.ts`](scripts/native-ui-probe.ts)，要求Node 24及已有的`@electron/asar`；验证模式另用已有的Playwright与Chromium，不新增产品依赖。从项目目录启动本机演示：

```bash
node scripts/native-ui-probe.ts --serve --port 8766 \
  --asar-module /home/Shaokun.Tang/.npm/_npx/4b0e2640fe917ac8/node_modules/@electron/asar/lib/asar.js
```

浏览器打开`http://127.0.0.1:8766/`，在输入框键入`/`或`$`，点击`Native UI verification`查看对话。退出启动进程即可停止。去掉`--serve`并传入`--playwright-module <ESM入口>`、`--browser <Chromium可执行文件>`、`--output <证据目录>`运行自动验证；任一检查失败返回非零退出码。演示只绑定回环地址。

静态REA记录分析了11个原样抽取片段/模块，Evidence为`ev_2d3cc6b7317314de73c86d3ed92dca2d36358110bb89ef207d20f9e301ac4583`、confidence为`derived`，原包位置见`source-spans.json`。浏览器运行证据另存[实验目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round85-conversation-Bcur20/)的`final/verification.json`、`final/native-interactions.json`及截图；手动入口另经主页、技能候选和对话正文复验。正式工作台继续使用原入口，本轮未切换或重启共享服务。

## React与TypeScript迁移

2026-10-26，本人纠正技术栈偏差，本批先迁移已有界面。`src/Workbench.tsx`负责应用结构，`src/controls.tsx`负责有类型的控件状态及受控输入框，`src/Turn.tsx`负责用户问题、工作过程、工具分组、回答、计划、思考与结果提示的排列和展开。主对话与Agent只读预览共用同一轮次渲染；React接管这些区域的DOM，原控制器传递状态与动作。

既有协议状态、Markdown、命令、diff、文件与终端等JavaScript模块继续复用，专用viewer只管理React预留slot内的节点。保留正文节点与原消息标识，避免流式更新丢失选区、代码滚动、展开选择和外层阅读锚点；slot使用独立`data-item-slot`，消息导航定位到有实际尺寸的内容节点。受控输入框覆盖中文composition、光标与程序化草稿恢复，无关控件更新不重写输入值。欢迎页能力初始化时的Agent预览空值错误已修复。

构建使用React/ReactDOM 19.3.1、TypeScript 5.9.3及esbuild，严格检查新增TSX；旧JS边界仍使用`allowJs`且未开启`checkJs`，本批未完成整个前端的TypeScript迁移。`npm start`先构建，直接运行`node server.mjs`前需执行`npm run build`。入口改为`/assets/app.js`，当前引用另外两个ESM chunk，现有`/vendor/*`按需加载路径保留；生成产物不进入Git。DOMPurify同步升级至3.4.17。

验收使用隔离fake Codex，未请求真实模型或修改用户会话。全量1,692项检查通过后，消息slot标识修订另有79项相关检查通过；`npm run typecheck`和生产构建通过。浏览器覆盖桌面、iPhone17的402×874与iPhone15的393×852参考布局，以及393×659内容高度下的发送、排队和停止：发送按钮44×44px，无整页横向溢出，停止后队列暂停且正文保留。55轮历史向上滚动从`history-31`自动加载到`history-11`，无常驻加载按钮；独立中文草稿切换及刷新恢复。最终回答开始时操作栏隐藏，整轮结束才出现，读者手动展开的工作过程保持。全新欢迎页和对话页无error或warn，两张手机截图已查看。

证据保存在[第八十批目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round80-react-PY0uxa/)：`tests.log`、`navigation-tests.log`、`browser-verification.json`与`native-call-audit.json`。Chromium参考尺寸用于验证本批迁移后的布局和交互；iOS27 Safari真机键盘、主屏幕安全区及白带仍待复验，本批不据此标为全部体验已对齐。

本批以`627a7d09`普通合入本地main。更新首页前先放置完整构建资源，再安装离线依赖并在正式目录重建；本机HTTP和手机HTTPS的首页、三个JS资源、样式、DOMPurify与高亮入口均为200，14个静态响应逐字节等于main，MIME和no-store正确，两入口连接及8模型正常，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round80-react-PY0uxa/service-verification.json)。正式Node PID796889保持运行，后端仍为`735be13c`，daemon PID109775、桌面PID2998及工具宿主PID410286启动时间保持。隔离服务、临时数据与验收页已回收；工作树仍被daemon及工具宿主使用，继续保留，未推送。

### 消息控件与计划卡片

2026-10-26，第八十一批以`src/Message.tsx`接管消息正文容器及复制、编辑入口、更多操作、计划预览/全文/下载和实现入口。每条消息保留稳定article，React管理其内部结构，Markdown和附件继续写入明确的空content节点；编辑控制器将原表单接入专用slot。主对话与只读Agent预览共用组件，只读消息保留复制入口。长文折叠、行内表单、专用viewer及协议控制器仍有JavaScript，后续按当前差距继续迁移。

复制状态从既有DOM渲染器提取为共用控制逻辑，React消息与命令、diff、代码等viewer沿用同一套成功回执、防重复、过期和失败重试规则；内容变化或销毁清理等待反馈。原版行为依据沿用第六十批整轮操作栏、第七十四至七十六批用户消息和第七十七批普通计划的REA证据，本批未新增原版行为假设，也未运行完整原版App。

[全量1,695项检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round81-message-react-11GUwv/tests.log)、严格类型检查与构建通过。新增React集成检查使用真实消息组件和编辑控制器，验证编辑草稿、焦点及选区保持，以及待确认复制与代码阅读节点保留。[15条浏览器观察](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round81-message-react-11GUwv/browser-verification.json)覆盖桌面1280×800、iPhone17参考402×874、iPhone15参考393×852及393×659内容区：编辑取消、中文草稿刷新恢复、独立主草稿、长消息展开与收起、复制成功和计划全文正常；编辑操作高度44px，无整页横向溢出。iPhone15流式追加、单项完成和整轮结束期间，外层110px、代码横纵120/80px及code top306.296875px保持；操作栏等整轮结束后出现。两款手机的编辑和计划截图已查看，最终页面无error或warn。

浏览器初次短视口操作命中了已恢复的计划面板背后的主消息，面板关闭后按可见操作路径通过；记录保留该次观察。所有数据来自隔离fake Codex，[原生调用审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round81-message-react-11GUwv/native-call-audit.json)中模型执行及会话写入为0。Safari真机与主屏幕体验继续按手机基准复验。

代码`9ba11d9c`普通合入本地main的`f2ef738f`，预先放置新构建chunk后在正式目录构建激活。HTTP/HTTPS共16响应通过，14个静态响应逐字节等于main、MIME与no-store正确，连接及8模型正常，见[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round81-message-react-11GUwv/service-verification.json)。网页Node PID796889、daemon PID109775、桌面PID2998及工具宿主PID410286启动时间保持，后端仍为`735be13c`，未重启。隔离服务、临时数据和验收页已回收；工作树仍被daemon及工具宿主使用，继续保留，未推送。

### 长消息与行内编辑

2026-10-26，第八十二批以`src/UserMessage.tsx`管理长用户消息的实际换行测量、20行折叠、10,240字符预览、与确切正文绑定的展开选择及打印状态。Markdown仍只管理明确的空body节点；相同可见正文不会重建，代码块跨折叠边界时完整保留，隐藏链接和控件的inert及aria属性随展开恢复。主对话、只读Agent预览及本页目标消息复用该组件，旧`public/user-message.mjs`已删除。

`src/MessageEditor.tsx`以受控textarea及TSX渲染编辑正文、状态、取消、核对和发送操作，并管理中文composition及按键边界。稳定挂载节点在原消息与恢复区间移动，既有JavaScript控制器继续管理编辑资格、持久化、原生回退、发送、未知回执及重试。本批沿用第四十五至四十七批编辑和第七十四至七十五批用户消息的原版REA依据；未新增原版行为假设，也未运行完整原版App。组件身份和受控输入的迁移参考[React状态保留](https://react.dev/learn/preserving-and-resetting-state)与[textarea文档](https://react.dev/reference/react-dom/components/textarea)。

实际浏览器发现刷新恢复的编辑草稿被后续自动滚底带出视口。现于历史加载完成后执行待处理定位，需要滚动时先暂停自动跟随；普通状态更新不反复把读者拉回编辑框。iPhone15参考393×390内容区中，修复前表单为y=-704至-542，修复后为63至225，完整位于63至267的对话可见区；恢复草稿和独立主草稿均保留。页面刷新不主动弹出键盘。

[最终全量1,696项检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round82-user-editor-react-yKmUqq/tests.log)、严格类型检查与构建通过；旧DOM假对象测试已改为真实React组件和jsdom事件。新增恢复定位回归验证加载期间不滚动、加载结束再定位，并在后续普通更新中保留阅读选择。[24条浏览器观察](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round82-user-editor-react-yKmUqq/browser-verification.json)包含初次缺陷和修复复验：桌面1280×800、iPhone17参考402×874、iPhone15参考393×852及393×659/390内容区，覆盖长文展开、隐藏链接恢复、编辑取消、中文输入、选区、刷新和失败重试。超长正文由10,240字符预览展开为16,804字符；手机操作高度44px，无整页横向溢出，失败后的两颗操作按钮实际命中未被遮挡。

流式追加时位于底部的页面正常跟随，用户展开选择和代码横纵80/151px保持；随后手动向上阅读，整轮完成前后外层2278px、代码横纵80/151px及code top509.03125px保持。初次操作栏选择器读到了已隐藏的commentary，记录中已标明对象；完成后使用最终回答自己的直接操作栏核对为可见，停止按钮隐藏。整轮完成前的门禁由既有渲染回归覆盖。[最终手机截图](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round82-user-editor-react-yKmUqq/iphone17-edit.png)及iPhone15截图已查看，[页面error与warn日志](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round82-user-editor-react-yKmUqq/browser-console.json)为空。Safari真机、iOS27主屏幕、实际键盘及安全区仍待复验。

[隔离RPC审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round82-user-editor-react-yKmUqq/native-call-audit.json)仅有1次回退和2次编辑启动：首次明确拒绝，手动重试接受，正文与clientUserMessageId相同；无真实模型调用或用户会话变更。代码`52904b3a`普通合入本地main的`15c96ad2`，预先放置新chunk再在正式目录构建激活。[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round82-user-editor-react-yKmUqq/service-verification.json)中HTTP/HTTPS共16响应通过，14个静态响应逐字节等于main，MIME与no-store正确，连接及8模型正常。正式Node PID796889、daemon PID109775、桌面PID2998与工具宿主PID410286启动时间保持，后端仍为`735be13c`，无需重启。隔离服务、数据与验收页已回收；任务工作树仍被daemon及工具宿主使用，继续保留，未推送。

### 队列、审批与提问

2026-10-26，第八十三批以`src/Queue.tsx`管理队列行及操作，`src/Requests.tsx`管理命令、文件、额外权限审批和结构化提问，队列外框、编辑状态及排序播报接入有类型的React控件。已有JavaScript控制器继续处理原生队列、排序、取回编辑、撤销和回答协议；本批迁移已有能力，原版依据沿用[队列拖动排序](#队列拖动排序)、[队列主输入框编辑](#队列主输入框编辑)及[权限选择与额外授权](#权限选择与额外授权)等既有REA记录，未新增原版行为假设。

队列使用稳定消息标识保留行和排序把手，读回后恢复同一把手焦点，后续用户点击或另行聚焦会取消恢复；卸载时清理指针与键盘绑定。提问采用受控答案和中文composition边界，无关请求更新保留焦点与选区。实际浏览器发现回答结果未知后切换对话会丢失答案和提交锁，现按会话及请求保存页面内状态，只在同步快照确认请求消失后清理；加载中的空视图不会清理。迟到回执只更新原请求，明确拒绝保留答案可重试。状态归属参考[React组件卸载后的状态保留](https://react.dev/learn/preserving-and-resetting-state#preserving-state-for-removed-components)。提问草稿与回执的跨页面刷新持久化未在本批验证。

[最终全量1,701项检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round83-queue-requests-react-bQK1zo/tests-after-navigation-fix.log)、严格类型检查及构建通过，队列和请求回归改用真实React组件与jsdom事件。新增跨会话回归先复现答案丢失，再验证修复、迟到回执隔离和已解决请求的清理。[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round83-queue-requests-react-bQK1zo/browser-verification-resumed.json)保留10条场景观察及修复前后结论，覆盖桌面1280×800、iPhone17参考402×874、iPhone15参考393×659、连续键盘排序、取回/撤销/刷新、独立中文主草稿、回答选区、新审批到达、失败重试及未知回执跨会话恢复。两款手机无整页横溢，队列操作44×44px，审批与回答按钮至少44px高；稳定视口的两张最终截图已查看，页面error与warn为空。早期尺寸切换后的即时截图已由稳定布局复验覆盖；iOS27 Safari主屏幕、真实软键盘和安全区仍待真机验收。

[隔离RPC审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round83-queue-requests-react-bQK1zo/native-call-audit-resumed.json)确认权限按原范围返回`session`，命令拒绝返回`decline`；明确拒绝后的两次回答正文相同，修复前后两次独立未知回执实验各提交一次，切换会话未增加回答写入。队列4次排序、1次取回删除与1次撤销恢复；没有启动、引导或中断真实模型，没有修改用户真实对话或真实权限。

代码`4823d2cf`普通合入本地main的`a46015b5`，正式目录生产构建后恢复网页服务。首次后台启动没有保留进程，核对无残留后改为独立进程组启动，最终Node为PID861367，使用原`.local/`和既有HTTPS来源配置；未配置开机自启动。[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round83-queue-requests-react-bQK1zo/service-verification.json)中HTTP/HTTPS共18响应200，12个首页、构建资源和改动样式与main逐字节一致，MIME及no-store正确；两入口连接、8模型、1项目及原生历史读取正常。daemon PID847336、桌面app-server PID847170和工具宿主PID847944保持运行。

## 模型与思考力度

第五十批将目录与模型入口分开。新草稿和已有对话共用紧凑菜单，先显示当前模型与思考力度滑条，再进入带选中状态的模型列表。力度来自当前模型的原生声明，支持Max、Ultra等值；切模型保留可用的当前力度，否则回退到目标默认力度。新草稿只保存本段覆盖值；已有对话使用`POST /api/threads/:id/model`，后端校验原生目录并调用`thread/settings/update {threadId, model, effort}`，保留目录、权限、全局默认和plan/default状态。

运行中可以修改后续回合设置，当前回合继续完成。保存与其他同会话写操作互斥，前端暂停该会话发送，其他草稿继续可用。按会话、设置版本和连接代次隔离回执，较新通知优先，A→B→A的迟到回执以只读重取核对。明确失败保留设置和草稿，可重新选择；结果未知保留限制，通过“重新读取设置”只读核对，不重放写入。另复现并修复模型写入在途时操作锁抑制当前回合完成通知的问题；原失败记录保留在本批目录。

完全访问下首次切Ultra先确认。冷历史的只读元数据缺少实际权限，服务先续接取得原设置，再返回确认要求；用户取消时保持原模型与力度。工作台提供“取消 / 使用完全访问”；原版的“改为受限权限后继续”、guardian/auto-review专属模型策略、全局默认配置选择及完整模型可用性筛选继续补齐。

原版依据为本机`26.1013.40934`的initial与primary成员中14个原样函数：`rG/l8e/n8e`的菜单与滑条，`Ntr`的力度保留及默认回退，`ayo/odn`的后续回合写入和串行，`eS/Xen`的模式保持，`sL/qJe`的Ultra确认。REA Evidence为`ev_1e563c7c0296e6e87348d2552de2b87cc54fca05b20ed0c76abec6f1891ac5f3`；原函数VM覆盖22个力度组合、串行及较新状态保护，owner路由和状态应用依赖为stub。真实control daemon的隔离ephemeral实验确认空回执与通知保留plan，没有启动回合或请求模型，临时会话取消订阅并回收目录。静态拆解、受控函数执行与真实协议实验分别见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round50-model-settings-SMAHd4/app-contract.md)。

[最终全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round50-model-settings-SMAHd4/full-final.log)1,454/1,454通过，覆盖plan与权限保持、运行中切换、空回执、通知覆盖、互斥与完成提醒、Ultra冷历史确认、非法参数、归档和子会话、未知结果只读核对及草稿/跨会话迟到结果。Chromium实操完成桌面、390×844、320×380，手机菜单可滚到最后一项，返回当前模型后滚动归零；关闭按钮44×44，页面无横向溢出。最终页面error日志为空，三张最终截图已查看，初轮错误和修正保留在[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round50-model-settings-SMAHd4/browser-checks.md)。

[隔离审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round50-model-settings-SMAHd4/browser-audit.json)确认11次模型设置写（含一次明确拒绝后的重试），新草稿各一次thread/start与turn/start；interrupt、turn/settings/update、全局配置写、goal/set和rollback均为零。浏览器验收使用fake native，真实协议实验不执行模型，用户已有会话保持原样。验收页、视口、fixture进程和临时目录已回收。Safari/WebKit真机、真实触屏、VoiceOver、主屏幕安装与实际软键盘仍待验收。

本批后端已从main的`29f47c10`更新正式Node为PID246992，threadModelSettingsSupported已启用。既有restart.lock、原环境、固定数据与三个登记文件保持原样，daemon和桌面进程生命周期未变化；[服务更新记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round50-model-settings-SMAHd4/service-update.json)及[本机与HTTPS验证](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round50-model-settings-SMAHd4/service-verification.json)保留结果。两入口均取得八个模型、一个项目和50条历史首屏，23种静态资源共46个响应200、MIME正确且逐字节等于main；正式验收仅调用只读接口。

## 权限选择与额外授权

第五十四批把输入框下方的权限说明改为菜单，新草稿与已有对话均可选择请求审批、自动审查、完全访问和原生自定义profile。完全访问先确认，取消不提交。目录配置、profile.allowed和管理员要求决定可用项；后端提交前重新核实，权限变更保留模型、力度、计划模式及当前回合，影响后续操作。新草稿只在明确改选时覆盖创建参数。

`GET /api/permissions`读取目录候选，`GET/POST /api/threads/:id/permissions`读取和设置已有对话。原生`thread/settings/update`空回执有效，以设置通知为准，无通知再读取完整设置；较新通知优先，未知结果只读核对，不重放写入。相同已确认profile直接返回，避免空会话缺少rollout的重复读取失败。保存与核对期间暂停该会话发送和模型选择，其他会话与独立草稿继续使用。完整config、native参数和sandbox根目录留在服务端。

接入`item/permissions/requestApproval`，显示网络、文件读写/glob/特殊路径、原因和权限详情，提供拒绝、允许本轮、允许本对话。服务端从原生请求复制精确授权，拒绝返回空permissions；客户端不能追加范围。沿用既有审批版本、去重及未知回执处理。

原版19个片段的REA Evidence为`ev_c21a92a984377a4ecfb6384c76fe11cd33dced12ed8ae04459b33e31f59b3517`，63,259字节、17,753 AST节点、0解析失败；目录graph complete、semantic unknown、关系族partial，外部依赖未全部纳入，未执行目标。受控原函数VM核实五权限模式、profile筛选及请求描述，常量依赖为显式stub。独立ephemeral真实协议实验确认空回执、通知及`guardian_subagent`规范为`auto_review`，0模型回合、0真实用户会话变更。范围见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round54-permissions-KF7yii/app-contract.md)。

[最终全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round54-permissions-KF7yii/full-tests-final.log)1,503/1,503通过。Chromium桌面、390×844和320×380实操覆盖确认取消、失败重试、未知核对、跨会话迟到回执、新草稿首发及三种额外授权范围；25次DOM观察，页面error为空，浅深色和短屏截图已查看，手机按钮至少44px，无横向溢出。fake审计为6次权限写、3次审批响应、各1次创建与首发；未知核对及过期限制拒绝均无新增原生写，配置写入和中断为零，见[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round54-permissions-KF7yii/browser-checks.md)。临时服务、数据、页面与视口已回收。

原版Statsig自动审查启用策略尚未移植，当前按目录配置、实际reviewer或管理员模型要求启用；host/cwd权限偏好和刷新后未知权限操作恢复仍待补齐。Ultra受限继续由下一批交付，见下节。完整原版UI动态验收、Safari真机、主屏幕、VoiceOver与真实软键盘仍待完成。本批后端已从main的`e9a350d1`更新正式Node为PID321304，threadPermissionsSupported已启用；[服务更新](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round54-permissions-KF7yii/service-update.json)保留原环境和数据核验结果，旧服务禁用权限入口。

## Ultra 与受限权限继续

第五十五批补齐完全访问下首次切到Ultra的两个操作：保留完全访问，或切到可用的受限权限后继续。取消与Escape保留原设置和草稿；没有受限模式时禁用“继续”。原生自定义profile及已经使用Ultra的对话沿用原版免重复确认规则。

已有对话由服务端读取实际权限后准备确认；受限继续提交前按目标模型重新校验目录profile和管理限制，再通过一次`thread/settings/update`同时保存模型、力度和权限，保留计划模式和当前回合。原生空回执有效，缺少通知时读取完整设置；未知结果核对实际模型与权限，读取不完整继续保留待确认。新对话只改草稿，首次发送才创建原生对话。当前受限候选优先可用的自动审查，否则请求审批；宿主偏好规则继续后置。

原版基准为`26.1013.40934`的primary `sL/qJe`和initial `oSo/Hxo/qxo/Vxo`六个片段。REA Evidence为`ev_c25e92553fcefc7f5f0ecb348600bde794f3644ce0c47c710ce386af1c36cca2`，15,083字节、4,473 AST节点、0解析失败；目录graph complete、semantic unknown、824项外部或动态unknown，关系族partial，未执行完整App。受控`sL`实验覆盖受限、完全访问、取消、无fallback、自定义profile及已Ultra六种情况，React/hooks、fallback提供者和设置入口为显式stub。独立ephemeral真实协议实验确认model/effort可与profile或sandboxPolicy联合更新并保留plan，0模型回合、0真实用户对话修改。首次探针读取了前一条设置通知，修正为等待匹配通知后通过，见[原版与协议记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round55-permission-flow-i9MwTx/app-contract.md)。

[最终全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round55-permission-flow-i9MwTx/full-tests-final.log)1,518/1,518通过。初轮一项使用40ms RPC超时的既有队列测试在后续列表读取时失败，单项复查与最终全量均通过，现场日志保留。Chromium桌面、390×844和320×380实操确认冷历史、两种继续、取消、未知核对、自定义profile、新草稿及首发；13次DOM观察，页面error为空，三张截图已查看。手机操作按钮至少44px，无横向溢出。fake审计5次设置写，其中2次联合降权，各1次创建与首发；未知核对无重复写，配置写入和中断为零，见[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round55-permission-flow-i9MwTx/browser-checks.md)。Safari真机、主屏幕和实际软键盘仍待验收。本批后端已从main的`02909686`更新正式网页Node为PID339520，正式受限候选读取和前端资源验证通过。

## 对话分组与回答渲染

2026-10-25，第六十批处理“正常对话未结束就出现回答操作栏”。原实现把单个`agentMessage`完成当作回答完成，中途说明结束后也暴露复制入口。现在以整轮状态选择普通主回答，用户问题、工作过程、计划、主回答和后置消息分别渲染；历史分页根据完整的已加载回合选主回答，旧窗口里的说明不再获得最终回答操作栏。

原版普通对话实际传入`commentaryDisplay: all`，保留全部中途说明；最终回答开始后，将此前活动折叠为可展开的工作过程。工作台沿用这一层次，连续工具合并成可展开分组，仍能查看单项输出；标题使用原生时长，缺少时长时显示“工作过程”。分组数量按已加载的完整工具组计算，详情沿用60项阅读窗口，开头已加载的用户问题单独保留。展开停止自动跟随并恢复历史预取，消息导航先展开隐藏内容再定位。中断时保持工作过程展开，运行中的工具保持可见。

普通主回答的复制与更多操作等整轮结束后显示，单条final完成仍保留运行态；独立异步消息按自己的完成状态处理。分叉移入回答“⋯”菜单，复用原有按指定回合分叉流程。代码块继续允许流式期间复制已经闭合的围栏。去掉重复的Codex角色标题，收紧正文与活动间距；手机工作过程、工具及回答操作至少44px。思考摘要在第六十二批进一步接入[统一活动标题](#当前活动与思考标题)；等待审批或输入时不残留通用“思考中”，停止后不依赖晚到的工具完成事件清理运行标记。

依据为本机26.1013.40934安装包中的`local-conversation-thread`默认all入口、`local-conversation-turn`的`Fc/Ps`、`split-items-into-render-groups`的`p/m`，以及活动分组、`Rk/Lk`折叠和`zx/Jx/Ax`回答操作链路。[原版位置与Web适配](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round60-message-rendering-yHpvX2/app-contract.md)保留UTF-16范围；[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round60-message-rendering-yHpvX2/rea-evidence.json)为`ev_660d00a8baa6cea01cb7b4e143a64a854ed4dce13c601b21682978cd246b42ce`，confidence为derived。该证据为静态分析，外部或动态依赖仍可能未解析，没有运行完整原版App。

[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round60-message-rendering-yHpvX2/full-tests-release.log)1,581/1,581通过，覆盖真实渲染函数、流式到整轮结束、恢复、中断、等待输入、分页及折叠导航。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round60-message-rendering-yHpvX2/browser-checks.md)按iPhone 17的402×874、iPhone 15的393×852和桌面1280×800检查；中途完成及final片段完成时主回答工具栏均隐藏，整轮结束后出现，刷新保留相同结构。95条工具记录能自动读到较早窗口并返回最新回答，暗色及菜单检查无横向溢出，最终页面error日志为空。fake审计仅一次明确的续接和一次启动，其余为读取；分叉菜单验收到确认弹窗后取消，没有分叉写入，未请求真实模型或修改真实用户会话。

命令解析后的活动摘要由第六十一批继续补齐，见下节；MCP富卡、特殊消息与完整timeline，以及折叠偏好的刷新保存继续对齐。当前普通对话层次和操作时机已调整；Safari真机、iOS 27主屏幕、真实触屏与键盘仍按手机基准验收。

## 原生命令活动摘要

2026-10-25，第六十一批将工具摘要接到原生`commandActions`：读取文件、搜索、列目录和普通命令分别展示，复合命令中的动作全部参与统计，重复读取的同一路径按cwd归一化后计一次。运行组显示当前未结束的活动，完成后显示汇总；未解析的命令保留原文。单项标题随运行、完成、停止和拒绝状态更新，展开仍保留完整命令、cwd与输出，流式追加不会关闭已打开的详情。

原版依据为`app-initial`的`Dpn/U1n/_2n`、`inline-followup-markdown`的`R/Fe/Pe/Se/we/Xe`，以及`sites-end-resource`的`ak/EC/NC/RC`和活动标签函数。工作台沿用原生item标识，一个复合命令在同一详情列出各动作；原版可将它拆成多个exec项。窄屏摘要截断并保留完整可访问名称，详情高度沿用原版max-h-56对应的224px，手机点击区44px。thinking状态由第六十二批补齐，技能读取标签和特殊工具继续完善，见[原版位置与Web适配](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round61-command-activity-OjHA60/app-contract.md)。[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round61-command-activity-OjHA60/rea-evidence.json)为`ev_0d829d6e99afbe8d6ecb5656e594115abc748a1ebdbbbfb6b836f6fbfed727b9`，confidence为derived；静态分析没有执行完整原版App，动态与外部关系的未知项保留。

[全量1,584项测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round61-command-activity-OjHA60/full-tests.log)和30项渲染检查通过。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round61-command-activity-OjHA60/browser-checks.md)覆盖桌面1280×800、iPhone 17参考402×874、iPhone 15参考393×852、暗色、刷新、独立草稿、失败和停止。90条活动在较早及最新窗口均显示30个文件、30次搜索和30个目录，详情保持有界；长标题无横向溢出，主回答操作按钮44×44，最终页面error为空。仅使用隔离fake读取与控制事件，真实模型及用户会话未改动。Safari真机、iOS 27主屏幕、触屏与实际键盘仍待验收。

代码`5008e3a8`已普通合入main的`6a66ea01`并静态上线。HTTP/HTTPS共8个首页与资源响应200、MIME和no-store正确、内容逐字节等于main，Codex连接正常；网页、daemon及桌面App进程保持运行，无需重启。隔离验收服务及目录已回收，任务工作树继续保留，未推送。

普通命令卡片、探索活动行、输出滚动与单项工具呈现已由第六十六批继续调整，见下节。

## 命令执行与输出渲染

2026-10-25，第六十六批按原版区分探索活动与普通命令。读取文件、搜索和列目录使用简洁活动行，已完成读取的文件名打开源码；复合命令保留一个原生item标识，分别展示各动作。普通命令默认折叠，展开显示Shell卡片、两行命令预览和独立的命令/输出复制，运行时长、成功、退出码、停止及后台终端状态随实际执行更新。单个已结束工具沿用原版standalone规则，结束后的工作过程自动折叠。

输出在144px内部区域从尾部开始显示。流式追加复用文字节点，尾部继续跟随；向上阅读时保持原行，关闭单项、工具组或整个工作过程后重新展开仍恢复阅读位置。ANSI颜色、回车覆盖与退格以文字span渲染。历史可能同时带合成`_complete`和原生`inProgress`，命令优先使用原生执行状态：整轮停止显示“已停止”，整轮结束但命令未结束时显示“已启动后台终端”。手机点击与复制区域至少44px，深色日志同步适配。

依据为本机26.1013.40934安装包的`sites-end-resource.xC/CC/WC`、`user-message-attachments.Qt/sn/cn/tn`、`ansi-block.s/c/g/f/x`及`inline-followup-markdown.Ye/Q`，21个原样片段及位置见[原版链路与Web边界](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round66-command-rendering-q9rDlj/app-contract.md)。[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round66-command-rendering-q9rDlj/rea-evidence.json)为`ev_e566c809f7ee5d147c78c61266199bd3eb09cd59183d867089249f47cbe81c2a`，confidence为derived；静态分析未执行完整原版App，纯函数VM中的8组shell解包、18组终端输出与Web结果相等。

[全量1,613项测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round66-command-rendering-q9rDlj/full-tests-final.log)通过。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round66-command-rendering-q9rDlj/browser-checks.md)覆盖桌面1280×800、iPhone 17参考402×874、iPhone 15参考393×852、深色、刷新、完整输出、复制和停止恢复。桌面与iPhone 17阅读第68行时追加20行，scrollTop由-126调整为-526，原行保持；final开始时回答操作隐藏，整轮结束后出现。原始20次观察保留修复前停止状态和一次无对话的设置观察，最终结论按修正后结果记录；最终页面error为空。

代码`210aa06d`已普通合入main的`29df9ec4`并静态上线，服务核验与清理见[当前运行状态](#当前运行状态)。输出预览仍保留末尾20,000字符，超限通过已有完整输出入口读取；复制输出使用当前持有的原始文本。技能脚本及日期时间等特定命令标签、自动审查说明、折叠动画和偏好持久化继续待对齐。Safari/WebKit、两款iPhone真机主屏幕与实际键盘仍按[手机验收基准](#手机验收基准)待验收。

## Agent协作活动

2026-10-25，第六十七批将Agent创建、发送、等待、恢复和关闭从通用详情框改为原版的折叠动作摘要。按实际接收者去重计数，已知Agent分别显示名称、角色、指令与结果说明；子Agent的开始、完成、停止及消息通知改为简洁行。等待动作进行中时抑制额外的通用“思考中”，收到结果后恢复后续思考；停止及刷新保持“已中断”。原生inProgress优先于历史合成完成标记。

动作、指令按钮和展开选择保留到结果、新通知及最终回答。工作过程自动收起后重新展开仍恢复指令选择，回答操作栏继续等待整轮结束。手机摘要与指令按钮至少44px，原版悬停查看长指令在Web适配为点击展开/收起全文；指令里的HTML按文字呈现。整页刷新恢复原生内容与独立草稿，展开偏好仍只保存在内存。

依据为本机26.1013.40934安装包的`app-initial.Wen/_2n/t0n/O2n`、`sites-end-resource.nT/sT/aT/WE/FE`、`agent-activity-item.dr`、`inline-followup-markdown.J`和`local-conversation-turn.Ps`，24个原样函数与位置见[原版链路及Web边界](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round67-agent-activities-2zLX4E/app-contract.md)。[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round67-agent-activities-2zLX4E/rea-evidence.json)为`ev_379ae722db8ef5d04ca4dae47c3f1876fe760c330796c87756c82871f1ecda71`，confidence为derived；静态分析未运行完整原版App，原样纯函数VM中的8组名称路径和3组接收者对照通过。

[全量1,621项测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round67-agent-activities-2zLX4E/full-tests-final.log)通过。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round67-agent-activities-2zLX4E/browser-checks.md)覆盖桌面1280×800、iPhone 17参考402×874及iPhone 15参考393×852的等待、结果、长指令、深色、停止与刷新。桌面和iPhone 17均核实final开始、重新展开及整轮结束的操作栏时机，手机长指令保留最后一行，无整页横向溢出；最终页面error为空。两次验收选择器定位超时及修正保留在记录中。仅使用隔离fake native，初始化resume和interrupt各一次，模型执行为零。

代码`90d26749`普通合入main的`945ee001`并静态上线，服务核验和清理见[当前运行状态](#当前运行状态)。当批使用已收到的路径及已有身份，缺少名字时显示通用动作行，保留计数与输入；身份补读和独立预览由第六十八批继续补齐。

### 子Agent预览与长回合问题

2026-10-25，第六十八批按原版最多两个并发补读Agent昵称与角色，名称及非interacted状态行可点击，在右侧独立读取子Agent对话，手机使用全屏预览。主对话与预览共用消息分层、思考、工具分组、最终回答及复制时机；向上自动补历史和活动，保留展开选择，回到底部后恢复最终回答自动折叠。关闭恢复主阅读锚点、草稿和焦点；打开文件面板时正常显示文件。

截图发现较长的已完成回合可能缺开头问题。主对话与预览现共用按需补读：最新五项之外，只在仍有旧页时复用既有openingUserMessage读取开头，每次最多两项；其余旧活动继续懒加载。后续分页保持问题在工作过程之前，避免补入旧活动时打乱顺序。

元数据读取不订阅正文；显式打开历史后才转发子Agent的item、turn及状态通知，不接管RPC请求，不resume/start或修改已读。校验父子关系，无ancestry时核实父回合实际spawn/started引用。桌面持有的notLoaded子Agent沿用已有只读owner和历史状态读取，防止进行中的对话被合成interrupted误导。原版允许自己spawn的Agent交互，本批统一为只读。

原版11个声明、字符位置、REA Evidence及差异见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round68-agent-preview-5jl5OA/app-contract.md)。依据包括hydrateCollabThreads、upsertHydratedCollabReceiverConversation、dT/WE、open-target、kA、右侧background-agent打开函数及JWs注册；本批为静态拆解，未运行完整原版App。[全量1,629项检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round68-agent-preview-5jl5OA/full-tests-final.log)和[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round68-agent-preview-5jl5OA/browser-checks.md)通过。桌面锚点打开前后误差0.25px、关闭后精确恢复；两机参考尺寸按钮44×44，无整页横溢，浅深色完成截图已查看。final开始与整轮结束分别核对操作栏时机，读取失败可重试，最终页面error为空。

代码`df6cbe05`已合入并上线，见[当前运行状态](#当前运行状态)。右侧Agent多标签和刷新恢复由第七十九批补齐，具体范围见下节；子Agent交互输入、后台Agent聚合、原版头像、模型提示及动画继续待对齐。Safari/WebKit、iOS 27真机主屏幕和实际键盘仍按[手机基准](#手机验收基准)待验收。

### Agent共享标签与恢复

2026-10-26，第七十九批复用现有文件面板，Agent、文件、计划和目标在同一标签栏切换。每个Agent保留独立的消息视图、工作过程展开、外层阅读位置以及代码和工具输出内部滚动；隐藏时取消读取和轮询，关闭标签才释放视图。读取和输出动作绑定原父子对话，迟到响应不会串到另一个Agent。Agent内容继续复用主对话渲染，当前统一只读。

当前浏览器保存Agent与固定文件的顺序、选中项和面板开关，存储沿用既有threadId+cwd范围，仅含导航元数据。刷新重新读取真实关系与消息，失效Agent入口移除；临时失败保留重试。计划和目标仍沿用此前的页面内存范围。切换保留阅读视图，整页刷新后重新读取正文。

手机实操发现并修复恢复Agent时文件树遮住正文，以及正文移出DOM后代码块滚动归零；Agent视图收起文件目录标题行，避免重复的三层顶部区域。关闭面板保留标签并返回主对话，关闭最后一个Agent标签直接返回；菜单和关闭按钮至少44×44px，安全区统一由外层面板处理。

原版依据为本机26.1013.40934的`JWs/YWs`持久路由与空headerRows、`yqi`键盘关闭与邻项聚焦、background-agent打开入口、`restoration.f`关系复核、`verify-descendant.s`以及共享对话组件`UA`。8个原样声明和位置见[源位置](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round79-agent-tabs-L4jTs7/source-spans.json)，[REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round79-agent-tabs-L4jTs7/rea-evidence.json)为`ev_4edd864fe6542c86904cb7ee6552950816825191c213885ee9d009180d230159`，confidence为derived。属于静态拆解，本批未运行完整原版App。

最终1,689项全量检查与91项定向检查通过。[33条Chromium观察](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round79-agent-tabs-L4jTs7/browser-checks.json)覆盖1280×720桌面，iPhone17的402×874及402×681，iPhone15的393×852及393×659，保留早期复现与修复后结果。最终Agent切换保留外层位置，iPhone17代码横纵110/90px、iPhone15的85/55px保持；收到新内容时外层2087px及代码100/65px保持。文件520px位置、父对话草稿隔离、刷新选中、404清理、失败重试和关闭后不复活均经实操，浅深色截图已查看，无整页横溢，最终页面error为空。全部使用隔离fake native，模型、resume、steer与已读写入均为零；Safari真机、安全区和实际软键盘继续待验收。

剩余范围为原版允许的子Agent输入交互、后台Agent聚合、标签拖动排序、完整计划与目标路由恢复，以及头像和模型提示。下一批优先复用现有消息交互机制补齐子Agent输入。

## 上下文压缩状态

2026-10-25，第六十九批将contextCompaction从通用JSON折叠改为原版专用状态行，沿用图标、中文与10秒延迟说明。进行中占据当前状态，清理重复思考提示；完成区分自动/手动，停止显示“压缩已中断”。缺少显式完成字段的历史沿用原版完成默认值，已有completedAtMs也视为完成。单独一条压缩记录直接呈现，其他工具仍按原规则收起，回答操作栏继续等待整轮结束。主对话与Agent预览共用组件，切会话、移除回合和关闭预览清理定时器。

手机截图发现扫光动画在部分帧撑宽对话区，底部出现横向滚动条。共享reasoning-label现裁剪动画并保持文字对齐；iPhone15参考视口覆盖完整动画周期的45次采样，内层横向溢出始终0，浅深色截图已查看。另核对压缩完成后的阅读锚点，scrollTop=0、用户消息top=87px保持，切回与刷新保留草稿。

原版Uen、_2n、LS/RS/US、Rk、J/Pe、HYe/FYe/RYe和XJn的13份声明、位置、REA Evidence及Web适配见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round69-transcript-JX17Wr/app-contract.md)。本批为静态拆解、原始纯函数对照及工作台实操，未运行完整原版界面。[48组状态对照](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round69-transcript-JX17Wr/native-comparison.json)、[1,634项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round69-transcript-JX17Wr/full-tests-final.log)及[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round69-transcript-JX17Wr/browser-checks.json)通过，覆盖桌面1280×800、iPhone17参考402×874、iPhone15参考393×852、浅深色、停止、历史、预览及最终回答操作时机，页面error为空。Safari/WebKit、iOS27真机主屏幕、安全区与实际键盘仍按[手机基准](#手机验收基准)待验收。

## 流式Markdown连续阅读

2026-10-25，第七十批修复每次流式更新都重建整段Markdown的问题。主对话、计划和Agent预览继续完整解析并清理正文，再局部更新已有DOM；保持未变文字、代码块与表格节点，文字增长只修改共同前缀后的部分。代码复制按钮留在原位，保留焦点和反馈；临时定位属性避开用户原始HTML，防止同名代码头干扰。后到链接定义及正文重写继续正确重解析。

原版Kdd/Jdd/$dd、Idd/Sdd/Odd、Rod及streaming-text.o的8份声明、字符位置与REA Evidence见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round70-streaming-YoIBI0/app-contract.md)。原版按streamId缓冲并复用segment key，本批采用现有marked和DOMPurify后的DOM更新适配。基础语法高亮由第七十一批补齐，自适应文字缓冲由第七十二批补齐，分词淡入及跨位置segment key由第七十三批补齐核心算法；完整原版token cache与其他Markdown装饰继续对齐。本批未运行完整原版App界面。

[1,636项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round70-streaming-YoIBI0/full-tests.log)及[17次Chromium观察](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round70-streaming-YoIBI0/browser-checks.json)通过，页面error为空。桌面真实拖选的文字在delta后仍保留蓝色选区，代码纵横滚动与复制按钮焦点保持；iPhone17参考402×874的表格横向位置369及外层591保持。iPhone15参考393×852深色下，位于底部时正常跟随，离底部160px后外层479、表格258及草稿保持，无整页横溢。未闭合围栏闭合后开放代码复制，主回答操作继续等待整轮结束；不安全HTML与链接清理通过，最终截图已查看。仅使用隔离fake Codex，真实模型及用户会话未改动。Safari/WebKit、iOS27真机主屏幕、安全区与真实键盘按[手机基准](#手机验收基准)继续验收。

## 代码语法高亮

2026-10-25，第七十一批沿用原版聊天代码块的CodeMirror/Lezer解析与tag分类，按语言懒加载。新代码立即显示，流式后缀每500ms补高亮；完成、停止、语言变化及非前缀改写立即补齐。代码超过65,536个UTF-16单元、片段超过10,000时保留纯文本，未知语言与加载失败继续显示原文。8类浅深色及注释字体沿用原版，语言标签和128个别名逐项对照。手机代码复制点击区补到44×44px，未闭合围栏保留代码头高度，按钮出现时不跳高。

原版14份声明、字符位置、REA Evidence与Web适配见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round71-code-rendering-CiveBW/app-contract.md)。[30组原函数对照](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round71-code-rendering-CiveBW/native-comparison.json)执行未改的原版控制器与分类映射，双方使用同一套本次安装的解析器；没有核对原版解析器包版本完全一致，也未运行完整原版App。构建提交36个分包模块与依赖许可证，正式服务使用静态资源，无需新增运行依赖或重启。

[1,644项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round71-code-rendering-CiveBW/full-tests.log)和[16次Chromium观察](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round71-code-rendering-CiveBW/browser-checks.json)通过，覆盖桌面1280×800、iPhone17参考402×874及iPhone15参考393×852、浅深色、刷新、完成、停止、改写与计划。高亮补齐后选区、代码纵横滚动、复制焦点和草稿保留；iPhone15稳定对照的外层位置212、代码纵横位置各40保持，无整页横溢。整轮结束才出现主回答操作，停止后未闭合代码可复制；语言切换及移除代码后旧结果不回画，页面error为空，最终截图已查看。隔离fake Codex验收未请求真实模型或修改用户会话；Safari真机、iOS27主屏幕、安全区与实际键盘继续待验收。

## 流式文字缓冲

2026-10-25，第七十二批沿用原版自适应文字缓冲：初始已有正文立即显示，后续前缀追加按到达速度逐步呈现；单条回答结束、整轮完成、停止或失败立即补齐已收到的全文。正文改写、切流及重新开始重置缓冲，清理旧timer、rAF和订阅。commentary、plan及减少动态效果直接显示；主对话与只读Agent预览分别维护streamId。原始state、复制原文和回答操作时机保持实时，操作栏继续等待整轮结束。

原版`vdd/Kdd/Jdd/$dd/zx`的5份声明、字符位置、REA Evidence与Web生命周期适配见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round72-text-stream-pGUpFe/app-contract.md)。[178组时序对照](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round72-text-stream-pGUpFe/native-comparison.json)执行未改原版vdd类，共用相同确定性时钟，覆盖两个arrivalIntervalFloor、不规则追加、后台帧暂停、改写、终态、恢复和销毁；未执行完整原版App UI。沿用原版UTF-16长度及切片，默认floor为10；分词淡入与segment key核心由第七十三批继续补齐。

[1,652项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round72-text-stream-pGUpFe/full-tests.log)通过。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round72-text-stream-pGUpFe/browser-checks.json)覆盖桌面1280×800、iPhone17参考402×874浅色及iPhone15参考393×852深色。正文长度逐步增长，桌面选区与代码横纵40px保留；iPhone15外层212px和代码横纵40px保留，底部跟随、草稿切换及刷新恢复正常。单条回答完成时闭合代码与高亮补齐，整轮结束后开放回答操作；停止、失败和改写没有旧帧回画。两款手机无整页横溢、复制按钮44×44px，页面error为空，截图已查看。首个隔离fixture正常退出后重新启动，一次手机设置选择器超时已修正；未请求真实模型或修改用户会话。减少动态效果和后台暂停由确定性测试覆盖，Safari真机、iOS27主屏幕、安全区及实际键盘继续待验收。

## 文字淡入与稳定分段

2026-10-25，第七十三批沿用原版文字分词、key分配与淡入时间线。普通流式回答采用700ms淡入，中途说明和计划采用150ms，无额外逐词延迟；已有片段、前缀增长和移动后的同内容片段复用key，重复内容各自保持独立key。已有文字不重复淡入，重挂载沿用原始起点。完成、停止、失败及减少动态效果关闭动画，已结束的历史直接显示。

Web在marked和DOMPurify清理、实体解码后创建分段，内部key保存在WeakMap，临时标记避开原文已有属性。Markdown更新按key复用和移动节点，保留文字选区、复制焦点及代码滚动；完成后保留节点结构。原始state、正文复制、自适应缓冲和整轮回答操作时机保持实际item/turn语义，移除item时释放监听器及时间线状态。

原版14份声明、3份CSS片段、字符位置、REA Evidence和Web适配见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round73-text-segments-ueTW8l/app-contract.md)。[106组原函数对照](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round73-text-segments-ueTW8l/native-comparison.json)包含36组分词、38组key分配及32组时间线、重挂载和延迟上限，双方使用相同宿主Intl.Segmenter。未执行完整原版App UI；完整token cache、其余Markdown装饰及列表marker、图片和块级动画继续对齐，特殊reveal的16ms逐段延迟与96ms上限仅纳入函数对照。

[1,659项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round73-text-segments-ueTW8l/full-tests.log)及49项定向测试通过。[34组浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round73-text-segments-ueTW8l/browser-checks.json)覆盖桌面1280×800、iPhone17参考402×874浅色及iPhone15参考393×852深色。桌面新增片段淡入时旧文字保持可见，真实选区和代码横纵40px保留；iPhone15收到追加内容时外层381px和代码横纵40px保持。手机底部跟随、结束补齐、44px代码复制、独立草稿切换与刷新正常，历史完成快照不重播动画，无整页横溢，最终页面error为空，三张手机截图已查看。刷新恢复正文与草稿，跨刷新阅读位置不在本批验收范围。

首个隔离服务退出后重建，旧网络错误页曾触发Browser URL限制，关闭后完成剩余验收；一次代码滚动定位因手机导航仍打开而超时，使用可见收起按钮后通过。phone17的itemfinish再finish使fixture追加两次完成示例，页面按原始数据呈现。隔离fake Codex未请求真实模型或修改用户会话。Safari真机、iOS27主屏幕、安全区和实际键盘仍待验收。

## 长用户消息

2026-10-25，第七十四批沿用原版普通用户消息的20行阈值，按实际排版高度和1px容差决定是否收起。折叠显示19行正文和独立省略号，点击“展开更多”读取全文，再点“收起”恢复。超过10,240个UTF-16字符时先渲染等长预览；原始消息、完整复制和编辑不受截断影响。窗口变化会重新判断，当前消息的展开选择按确切正文保留；打印展开全文并在打印后恢复。主对话、Agent只读预览和本页目标消息共用组件，移除时清理监听。

普通对话Fc → SO → Rt → yt → C的实际调用、11份原样声明、测量hook及REA边界见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round74-user-messages-4KlAJC/app-contract.md)。Evidence为`ev_ef26830a44c858c840d61e1dd004a28a8c31cf7bfc76ec5d5a84c026a37f7679`：10份声明解析complete、C为partial，inventory为partial、semantic为unknown；未执行完整原版App UI。第七十四批当时适配纯文本正文；用户Markdown、跨截断代码块及隐藏交互节点已由[第七十五批](#用户消息富文本)补齐，普通70%气泡及Aeon模式选择由[第七十六批](#普通气泡与对话间距)核实；全文搜索reveal和Aeon紧凑布局继续补齐。

[1,663项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round74-user-messages-4KlAJC/full-tests-final.log)、47项相关测试及45项Markdown/整轮UI夹具通过。[25组浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round74-user-messages-4KlAJC/browser-checks.json)覆盖桌面1280×800、iPhone17参考402×874浅色和iPhone15参考393×852浅深色。36行全文编辑、12,362字符超长消息、响应式入口、附件、Agent预览、776字符本页目标消息、复制成功及刷新草稿通过；手机操作至少44×44px，无整页或对话区横溢，最终页面error为空，两款手机截图已查看。回答更新时页面已在底部，随新增内容跟随38px，展开状态保持；该记录不覆盖上方阅读锚点。打印恢复仅由自动测试覆盖。

首次全量的3个失败为UI夹具未注入新组件，已修正；首个隔离服务缺少goal/set回执模拟，补齐并重建后通过。一次测量闭包引用已关闭页面，重新绑定现有页面后完成深色和刷新验收。两组隔离服务、临时数据和验收页面已回收，浏览器尺寸恢复；未请求真实模型或修改用户会话。Safari真机、iOS27主屏幕、安全区与实际软键盘仍待验收。

## 用户消息富文本

2026-10-25，第七十五批沿用原版普通用户消息的Markdown和composer链接规则，支持段落、标题、强调、列表、表格、行内代码及代码卡片。用户Markdown图片显示感叹号与带链接的说明，HTML原样显示并保留独立br换行。相邻普通段落20px、列表缩进24px，文字、inline-code和表格边线随主题。主对话、Agent只读预览和本页目标消息共用实现，完整原文复制、编辑与独立附件保留。

收起位置落在代码块内时延长到该卡片下沿；超长10,240字符预览沿用原版不延长。隐藏链接、按钮与浏览器可聚焦pre设inert，展开、打印和销毁恢复；挂载后的超长预览也会执行保护。相同正文不重建节点，代码高亮、复制状态及滚动在回答更新和整轮结束时保持。手机用户复制补到44×44px。

原版Rt/yt → Y3e → fdd/mdd/KE、XH tokenizer、jLo HTML处理、C折叠与CSS的24个定位片段见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round75-user-rich-text-RYJp9A/app-contract.md)。REA Evidence为`ev_837af77add9da2e003aa8806f8eb7e6229d0ef68975828b8fc1d9f3c0f5e2e13`：20份JavaScript、31,238bytes、11,188AST节点、0解析失败，inventory为partial、semantic为unknown。53组提取原版tokenizer与工作台对照一致，双方共用Marked17.0.1；完整原版App及完整后处理未执行。普通气泡由[第七十六批](#普通气泡与对话间距)补齐；serialized paragraphs、Sites/数学和其他特殊装饰、Aeon紧凑布局及全文搜索reveal继续对齐。

[1,670项全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round75-user-rich-text-RYJp9A/full-tests-final.log)与56项定向测试通过。[34组浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round75-user-rich-text-RYJp9A/browser-checks.json)覆盖桌面1280×900、iPhone17参考402×874、iPhone15参考393×852、浅深色、原文编辑、复制、项目文件、附件、预览、目标和刷新草稿；14,871字符编辑精确匹配。iPhone17上方阅读时收到回答更新，scrollTop=0、正文top=96px、代码scrollLeft=350px保持；隐藏代码与链接跳过Tab焦点，展开恢复。两款手机展开、复制与编辑至少44×44px，页面及对话区横向溢出均为0，最终页面error为空，最终截图已查看。全量之后发现的用户复制28px问题只改CSS，并由两款手机重载、测量和点击复验覆盖。

初期测试夹具缺少新依赖与组合selector，修正后通过；一次独立解析探针的Renderer参数错误及手机设置按钮名称不匹配保留在契约中。两组隔离服务、临时数据和验收页已回收，浏览器尺寸恢复；仅fake目标写一次与设置写一次，turn/start、Steer及真实模型请求为0。Safari真机、iOS27主屏幕、安全区和实际键盘仍待验收。

## 普通气泡与对话间距

2026-10-25，第七十六批将正文最大宽度设为原版48rem=768px，桌面外框808px、左右20px，composer沿用同一外框。普通用户气泡最大70%，短消息自然缩小，内边距10×16px、圆角22px。文件、图片与粘贴文本位于正文气泡外，按8px间隔靠右排布；纯附件消息保留独立预览，编辑继续保留附件。整轮、展开活动、计划与纯思考的逻辑块使用16px间隔，清除旧纵向margin叠加。手机正文内边距16px，文件及localImage引用入口补到至少44×44px。

浏览器同时复现向上阅读时工作过程自动展开：分页冻结会设置itemLatest=false，原折叠表达式读取该字段，下个delta把代码向下顶开101.5px。修复后折叠只读取用户的显式展开选择；实际加载更早活动及消息导航继续显式展开。运行中final片段、单条消息完成与整轮完成的既有操作栏时机保持。

原版Fc → SO、Rt、HG和Zk → conversation-gap.r的7份声明与8份CSS片段见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round76-layout-BTuX15/app-contract.md)。REA Evidence为`ev_8d0e9edfa9d5615fb4b233bbbfafda9b09d436aafe04def2c9e970ea1149375b`，7份JavaScript共66,744bytes、22,497AST节点、0解析失败，confidence为derived；inventory complete仅针对抽取目录，semantic graph为unknown、关系族partial，完整原版App UI未执行。普通布局采用70%；HG确认只有显式override或Aeon线程的compact选择才进入其他气泡模式，紧凑456px、leading和4px grouped变体随对应入口继续实现。

[1,673项最终全量检查](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round76-layout-BTuX15/full-tests-final.log)与176项定向测试通过。[36组浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round76-layout-BTuX15/browser-checks.json)由[断言脚本](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round76-layout-BTuX15/verify-browser.mjs)核验，覆盖桌面1280×900、iPhone17参考402×874浅色、iPhone15参考393×852浅深色。修复后流式续写保持scrollTop=128、用户top=-41、代码top=596.5和scrollLeft=350，工作过程仍收起；单条完成后仍执行，整轮完成才显示回答操作栏。短长气泡、原文编辑取消、长文展开收起、附件预览和纯附件编辑、Agent只读预览、计划、90命令历史及刷新草稿通过；页面与对话区横溢均为0，最终error日志为空，最终截图已查看。刷新只验证草稿与正文恢复，未声称恢复代码横向滚动。

原始自动展开记录、修复前失败与旧历史导航夹具修订、刷新后过早测量失败均保留说明。三组隔离服务、临时数据与验收页已回收，视口已复位；模型执行、turn/start、Steer和真实用户会话修改均为0，详见[契约与审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round76-layout-BTuX15/app-contract.md)。代码030272f9普通合入main的fee900d1并静态上线，两个正式入口共12响应与四个进程保持正常，无需重启。普通计划由下一批继续对齐，Aeon时间线按独立入口处理；Safari真机、iOS27主屏幕、安全区与实际键盘仍待验收。

## 普通计划与侧栏全文

2026-10-25，第七十七批将普通对话计划移到主回答和post项之后，每轮只显示最后一份，旧计划不混入工作过程。计划独立于60项活动窗口，浏览长工具历史时继续保留。卡片最大200px、正文预览最大160px，完成且非空后可复制、下载PLAN.md或在侧栏阅读全文；侧栏打开时收起预览，再次点击关闭对应计划页签。原有实现入口放在卡片下方，停止、失败和Agent只读计划保留全文阅读并隐藏实现入口。

全文复用文件面板和Markdown，使用计划owner的cwd处理相对链接，完整item修订更新已有内容并保留阅读位置。计划不作为文件路径、不发文件读取，不写入最近文件、关闭重开历史或文件页签持久化；刷新后从对话重新打开。手机操作至少44×44px，页签栏显式隐藏纵向溢出。原版侧栏编辑及计划路由跨刷新恢复仍有差距。

原版依据为本机26.1013.40934的app-initial._2n、split-items-into-render-groups.p/m、local-conversation-turn.Fc、sites-end-resource.BO和plan-summary-item-content.Y/Ue/X/Q，见[源码范围与契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/app-contract.md)。[REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/rea-evidence.json)为`ev_d2b9ab111fb7079afc888dcaf84ed1de936246196604d35e76a49906fac681fa`，confidence为derived。9份声明只作静态分析，动态及外部关系保留未知，完整原版App未执行。普通对话走Fc及split，Aeon/转写的时间线属于独立入口。

[最终全量1,677项](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/full-tests-final.log)通过；默认并发曾触发既有队列40ms超时，单项及限并发全量通过。44组[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/browser-checks.json)由[断言脚本](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/verify-browser.mjs)核验，覆盖桌面1280×900、iPhone17参考402×874、iPhone15参考393×852和深色。计划流式更新时位置与高度保持；item完成后主回答操作栏仍隐藏，整轮完成后才显示。停止、失败、空计划、90条活动、Agent只读预览、相对文件链接及刷新草稿通过。有效完整item修订后全文增加且scrollTop保持249；iPhone15关闭重开全文保持410px和草稿，手机操作至少44×44px，页面横溢为0、最终error为空，四张最终截图已查看。

下载原文、尾部空白和长Markdown由VM测试覆盖。一次late delta被忽略，随后通过完整item/completed核实有效修订；原始定位、夹具修订和截图异常保留在契约。验收仅使用隔离fake，真实模型和用户会话未改动，RPC写入为0。隔离服务、临时数据和验收页已回收，视口复原，见[回收记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round77-timeline-Aua67M/cleanup.json)。任务工作树仍为daemon的cwd，继续保留，未推送。Safari/WebKit、iOS27主屏幕、安全区与真实软键盘仍待真机验收。

## 当前活动与思考标题

2026-10-25，第六十二批纠正普通对话中思考正文卡与工具分组的结构差异。原版all入口会过滤普通reasoning，再将工具分组；当前思考摘要作为状态标题使用。工作台沿用这一逻辑：思考不会拆断工具组，工具共用分组入口；普通工具完成后的间隙在原位显示思考标题，读取、搜索和列目录的探索间隙保留当前探索标签。有新工具时同组切换标题，已打开的原始命令、cwd和输出继续保留。单个已结束工具的standalone规则由第六十六批继续完善，见[命令执行与输出渲染](#命令执行与输出渲染)。

最新开放组使用active/thinking状态，先前组与已关闭活动使用summary；最终回答、等待输入、停止及失败清理运行效果。没有工具承载时显示一行思考标题，summary及原始item仍保留在状态中，raw content不参与显示。尚未完成工具的阻塞汇总使用中性计数。标题共用已有扫光，窄屏截断且保留完整title与可访问名称；手机summary44px，展开详情最高224px。工具详情内的滚动和翻页保持外层历史窗口。

依据为`agent-activity-item.dr`、`inline-followup-markdown.Ke/F/Xe/Ze/Pe/Fe`、`local-conversation-turn.Fc/cl`、`app-initial.dZa/vZa`和`sites-end-resource.nk/ak/sk`，见[入口、源码位置与Web差异](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round62-activity-state-pkcTm4/app-contract.md)。[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round62-activity-state-pkcTm4/rea-evidence.json)为`ev_9b000d24b54ea247b984b896c272dbdc8e4bfb3c68a67392bedc200a99380de1`，confidence为derived；19个原样片段按惰性文本解析，原版bootstrap未执行，外部与动态依赖的未知项保留。完整原版App未在本批运行。

[1,585项全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round62-activity-state-pkcTm4/full-tests-final.log)通过，31项渲染检查覆盖连续状态与恢复。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round62-activity-state-pkcTm4/browser-checks.md)记录桌面1280×800、iPhone 17参考402×874及iPhone 15参考393×852，共29次DOM观察；运行、工具间隙、后续工具、final片段完成和整轮结束均按同一状态切换。长标题无横向溢出，刷新恢复当前活动与独立草稿，深色及六张截图已查看。90工具穿插90思考仍为一组，从long-0返回long-89及最新回答时计数保持90；内部PageDown滚动196px且外层窗口不变。最终页面error为空，隔离审计仅初始化与读取，真实模型和用户会话未改动。

代码`3c771232`普通合入main的`d2fe2698`并静态上线，HTTP/HTTPS共8个首页与资源响应内容等于main，两入口Codex连接正常，三个正式进程保持运行，无需重启。隔离验收页面、视口、fixture服务及临时数据目录已回收，证据与仍被daemon使用的任务工作树保留，未推送。原版分组过渡、MCP富卡、特殊reasoning和完整timeline继续对齐；折叠选择仍在内存中。Safari/WebKit真机、iOS 27主屏幕、实际触屏与键盘按[手机验收基准](#手机验收基准)继续验收。

## MCP工具结果

2026-10-25，第六十三批将普通`mcpToolCall`展开详情按内容分类。普通文字以plaintext保留原文，图片复用已有预览，音频使用原生控件且预加载metadata；资源链接显示名称，嵌入资源保留URI、MIME、注释和正文，未知内容显示JSON。单条无注释JSON文本格式化，与相同structuredContent去重；带注释、多块或不同结构化结果仍分别展示。协议错误和工具失败显示真实原因，空结果与等待结果分开。

详情在原有活动组内按需创建。等价快照、后续工具、最终回答及整轮结束复用相同媒体和正文节点，保留展开、播放与阅读位置。原始调用在原位展开完整JSON，关闭释放正文；普通文字继续保留20,000字符显示上限，并提示从原始调用查看全文。文字/JSON最高192px内部滚动，活动组最高224px，手机原始调用、图片与预览关闭/下载区域至少44px。工具与整轮状态共同决定是否结束：未收到工具完成事件时，停止、失败或整轮结束也清除“等待结果”，关闭后重开同样刷新状态。

依据为本机26.1013.40934安装包的`app-initial.g2n/RS/Cpn`、`mcp-tool-item-content.va/Ea/Ta/Sa/Da/Oa/ka/Aa`及`app-initial.mad`，16个原样片段和UTF-16位置保存在[本批契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round63-tool-rendering-6gQNel/app-contract.md)。[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round63-tool-rendering-6gQNel/rea-evidence.json)为`ev_2af22fffc45aec6e14b8c53d4a2798482bd12b1b24214a7606d70d61daa49fbd`，confidence为derived；静态惰性解析未运行原版React/bootstrap，外部与动态依赖的未知项保留。纯函数VM执行核对JSON格式化、去重和注释。Web沿用现有PNG/JPEG/GIF/WebP预览，其余格式保留原始调用；音频直接使用内联数据，原版先转Blob URL再清理。响应CSP增加`media-src 'self' data: blob:`，其余策略沿用。

[1,593项全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round63-tool-rendering-6gQNel/full-tests-final-review.log)通过，覆盖分类、错误、等待/结束、媒体复用、原始调用全文及关闭释放。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round63-tool-rendering-6gQNel/browser-checks.md)记录20次DOM观察，覆盖桌面1280×800、iPhone 17参考402×874与iPhone 15参考393×852、暗色和刷新。有效音频经原生播放控件播放到结束，无效音频显示失败提示；24,503字符结果的普通正文保留20,000字符，原始调用完整保留首尾，内部键盘滚动195px且外层位置不变。JSON只显示一次，HTML保持字面文本，独立草稿跨会话与刷新保留，两机无横向溢出。最终页面error日志为空，隔离RPC审计仅初始化及读取，未请求真实模型或修改真实用户会话。

代码`16290421`普通合入main的`f708cfb5`，正式Node和响应头已更新，运行状态见[当前运行状态](#当前运行状态)。临时fixture、数据目录已回收，验收页面已离开且视口复位；证据与仍被daemon使用的任务工作树保留。MCP App HTML/widget、自定义动态工具renderer、特殊活动、分组过渡和完整timeline继续对齐。Safari/WebKit真机、iOS 27主屏幕、真实触屏及键盘仍按[手机验收基准](#手机验收基准)验收。

## 网页搜索活动

2026-10-25，第六十四批将`webSearch`从通用JSON详情改为普通文字行，使用原版地球图标、查询描述、截断和运行扫光。搜索关键词按action.query、queries首个非空值及原始query回退；site域名提取去重，多queries保留省略号，openPage和findInPage显示URL及查找词。空白query占位隐藏，原始状态保留。行内没有额外展开或URL点击，完整文字保存在title中。

搜索完成按整轮最新有效活动判断，排除用户及Steer记录。最后有效项为搜索且整轮运行时保持搜索中，单项完成回执不提前结束；后续思考、工具或回答到达后清理旧搜索，停止、失败及整轮结束同样清理。派生副本保存搜索完成标记，原始item保持原样。组摘要统一为“已搜索网页”；运行扫光限制在当前行及组标题，旧搜索行不会继承外层组的运行效果。

原版依据为`app-initial._2n/zfn`、`agent-activity-item.dr`、`sites-end-resource.tO/nO/rO/iO/aO/cO/lO/SO/sk/wv`和`inline-followup-markdown.ye/Q`，15个原样片段和来源位置见[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round64-web-search-WE9pC2/app-contract.md)。[完整REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round64-web-search-WE9pC2/rea-evidence.json)为`ev_68f19e3f25111ad8567387c0a33d77cf916ae760c7fc980b675e1de35479e256`，confidence为derived；惰性解析未执行React/bootstrap，外部与动态关系未知项保留。原样纯函数的隔离VM执行核对15个label输入及4个位置规则案例，完整App动态UI仍待对照。

[1,597项全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round64-web-search-WE9pC2/full-tests-final.log)通过。[Chromium验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round64-web-search-WE9pC2/browser-checks.md)包含24次DOM观察，覆盖桌面、iPhone 17参考402×874、iPhone 15参考393×852、深色、刷新、独立草稿和混合命令。搜索转思考时旧行扫光关闭，final开始至整轮结束的操作栏时机正确；停止后刷新保持结束状态，长URL无横向溢出。三张截图已查看，最终页面error为空；fake审计仅初始化与读取，真实模型及用户会话未改动。

代码和上线状态见[当前运行状态](#当前运行状态)。验收资源已回收，证据和运行占用的工作树保留。特殊活动、动态工具renderer、分组过渡及完整timeline继续对齐；Safari真机、iOS 27主屏幕、实际触屏与键盘仍按[手机基准](#手机验收基准)验收。

## 对话中的文件修改

2026-10-25，第六十五批将fileChange改为每文件独立折叠的创建、编辑或删除行，显示增删统计和各自状态。展开读取当次调用保存的完整历史补丁，保留真实行号和完整复制；文件名另打开当前源码，rename跳转目标路径，删除操作保留历史预览。文件统计按path与操作种类去重，停止创建单列，已结束的单文件patch独立呈现。

原版依据为`_2n/Opn/M1n/L1n`、`PT/IT/BT/VT/HT/UT`、统计`r/i`及分组`Ce/Ve/ke/Ye`，16个原样函数的REA证据为`ev_59afc6f710a0e87cbcfae47a88940efbbe32a51f14d9ae8d7c1a12abb91da262`；另在隔离VM执行M1n/L1n的19组对照。add/delete按文件原文生成补丁，update补齐缺失头部，沿用1MiB预览边界。Web复用现有diff解析及复制组件，240px预览内只渲染长文件可见行，审批预览100px，未解析原文回退160px。

浏览器发现工作过程自动收起会清零隐藏diff的滚动位置，已保存并在重新展开时恢复。桌面与iPhone17/15参考布局验证了第8000行、应用完成、审批、拒绝、停止、单文件、混合组、空内容、超大差异、深色和刷新；24次DOM观察无整页横向溢出，最终页面error日志为空。另修复深色审批卡片的标题、说明和文件路径对比度。手机文件summary至少44px，复制44×44，独立草稿保留。

最终1,607项全量测试通过。两组fake native的模型启动为0，停止RPC为1且仅作用于隔离会话，临时服务、数据和浏览器现场已回收；未修改用户真实对话。代码`c36738bd`普通合入main的`d5584c84`，静态资源已上线。原版富可视化文件、自动审查说明和折叠动画继续待移植；Safari/WebKit、真机主屏幕与实际键盘继续待验收。

证据：[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round65-file-activity-Em0xcW/app-contract.md)、[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round65-file-activity-Em0xcW/browser-checks.md)、[服务核验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round65-file-activity-Em0xcW/service-verification.json)。

## 手机输入栏与连续操作

2026-10-26，第七十八批按本机原版输入栏将权限入口移到输入框内、加号之后，模型位于右侧；发送提示与状态改为辅助文本及按钮提示，不再占用两行页脚。加号在桌面也可用，模式、附件、目标、目录与运行中发送方式复用原有动作，手机主要按钮保持44px。原版p9e、y_d、blr等9个原样函数的REA证据为`ev_2a40afe95159d32ef042cd61f53368266b7004de0f9c222047e89e7938a89fbb`，未运行完整原版UI；图标仍有本项目SVG适配。验证与边界见[本批记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round78-composer-GIVxY2/browser-checks.md)。

2026-10-25，第五十六批在完整消息流程中复现手机队列挤没对话区：390×380时对话区为0px，工具栏占136px三行。现将手机图片、文件引用、目标、对话模式和运行中发送方式收进“＋”菜单，保留单行模型、发送和停止；活动计划/目标显示可退出标签，目录沿用顶栏，权限与状态共用页脚。原有动作、草稿、附件和禁用规则继续复用。修复菜单选择计划后的即时反馈，以及打开文件选择后被同一次点击关闭的问题。

原版依据为26.1013.40934的p9e、a9e、CV、Ydt、g9e及footer容器规则。REA Evidence为`ev_f4c7300ed1013eb4b65dfbf938545b260dbddbdc291a5e200c9f5b99c391b8d4`，5个JS文件、25,133字节、9,265 AST节点、0解析失败；目录graph complete、semantic unknown、关系族partial。菜单分组和手机布局为Web适配，原版iPhone界面未实测，见[原版与机型基线](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round56-message-flow-h5EX9M/app-contract.md)。

[最终全量](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round56-message-flow-h5EX9M/full-tests-final.log)1,526/1,526通过。隔离浏览器走通新建发送、排队、立即补充、停止、两种继续、含Steer回合编辑重发和主草稿保留；桌面长历史由第80条跳到第1条并返回，手机上滑自动加载。用户调整基线后检查iPhone 17和15的逻辑屏幕及浏览器参考内容视口，发送/停止44px、无横向溢出，文件菜单添加/移除保留草稿。23次DOM观察与两份RPC审计保留，零真实模型请求、零真实用户会话修改，见[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round56-message-flow-h5EX9M/browser-checks.md)。本批通过Chromium参考尺寸布局检查；Safari真机、安全区、横屏、主屏幕和实际软键盘仍待验收。

## 手机底部留白

2026-10-26，第七十八批根据iPhone17真机截图和输入框跳位反馈，正常窗口改用实际window.innerHeight，软键盘打开时使用VisualViewport高度与偏移；html/body保持100%稳定高度，手机shell固定定位。对话区缩小时，最新回答继续跟随末尾，历史阅读位置保留。iPhone17/15的安全区、键盘、多行、收起恢复和Safari内容视口模拟通过；随后258项相关回归通过，此前全量为1,680项。

用户再次提供截图后确认底部白带仍在，上一版根背景覆盖未解决真机表现。WebKit的[301994](https://bugs.webkit.org/show_bug.cgi?id=301994)已确认iOS27复现，记录874/812/62px系统保留区域及背景缓存；[313800](https://www2.webkit.org/show_bug.cgi?id=313800)记录同类主屏幕问题。本批将apple-mobile-web-app-status-bar-style改为default，避免透明状态栏覆盖文档的路径；iOS可能缓存安装配置，需保存未发送草稿后移除旧主屏幕图标并从Safari重新添加。[状态栏配置](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html)及[安装配置问题](https://bugs.webkit.org/show_bug.cgi?id=316008)为依据，重新添加后的真机白带和软键盘效果待确认。Chromium不运行iOS系统合成层，模拟截图不计作真机通过，详见[本批验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round78-composer-GIVxY2/browser-checks.md)。

2026-10-25，第五十八批曾处理权限页脚下的大块空白，截图未标明具体机型。旧版无条件使用visualViewport高度和顶部偏移；无键盘时的安全区缩短、失焦后的迟到视口更新都会留下空白。当时改用普通标签页100dvh、主屏幕100vh，仅在编辑控件聚焦且可见高度明显缩小时跟随键盘；第七十八批已用上述实际窗口与固定容器方案替代。

Web适配参考[WebKit 254868](https://bugs.webkit.org/show_bug.cgi?id=254868)的standalone高度问题与100vh建议，复用第五十六批已核实的原版输入栏结构。新增两条回归在旧代码上失败，修正后视口8项及[全量1,547项](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round58-iphone-bottom-0rU5r7/full-tests.log)通过。Chromium按iPhone 17的402×874、iPhone 15的393×852注入安全区与迟到键盘高度，旧版分别复现332px、59px额外空白，修正后均为0px；保留底部34px安全区、草稿和44px发送按钮。另查两机浏览器参考视口402×681、393×659及桌面1280×900，11次DOM观察无横向溢出，三张截图已查看。

本批隔离fake服务审计仅有36次初始化和读取，零模型回合、队列写入或真实用户会话修改，详见[复现、浏览器与来源](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round58-iphone-bottom-0rU5r7/browser-checks.md)。安全区与键盘数值为夹具输入；实际iOS 27主屏幕、Safari安全区、软键盘及后台返回仍待真机刷新验收，具体以[手机验收基准](#手机验收基准)记录。

## 图片草稿刷新恢复

2026-10-25，第五十七批为当前输入框的就绪图片补齐浏览器本地保存，按标签页、项目与会话隔离。刷新恢复图片标识、名称、预览和发送内容；保存随变更立即开始，以IndexedDB事务完成为准。迟到读取保留新的显式回填，确认提交后按图片id精确清理，后来添加的图片继续保留。读取中、保存中、清理中及存储失败继续离开保护，存储失败保留内存图片并提示，发送仍可用。

原版26.1013.40934的initial成员中，`sJ/Yq`管理图片viewState和首页图片状态，`MAa`迁移首次创建的上下文，`eja/oZr`管理文字草稿，`PAa`清理输入。REA静态解析六个函数、8,848字节、零解析失败，保留完整Evidence与来源位置；外部和动态依赖仍有unknown，原版App恢复未运行实测。Web适配沿用现有scope、snapshot、carry与clear，增加IndexedDB保存，sessionStorage仅放标签页标识，见[原版及存储契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round57-image-drafts-RqXXnW/app-contract.md)。

同步已交付的桌面对话兼容修复后，[最终全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round57-image-drafts-RqXXnW/full-tests-final.log)1,545/1,545通过，其中新增十项覆盖读图和解码、移除、配额失败、迟到恢复、精确清理、首发迁移和连续保存。Chromium按iPhone 17的402×874、iPhone 15的393×852及各自浏览器参考内容视口402×681、393×659检查，走通附图取回、刷新、预览、跨会话隔离、失败后刷新重试、成功后清空及手动移除。手机发送44×44、无横向溢出，两张截图已查看，桌面1280×900检查通过。fake审计零turn/start、turn/steer及interrupt，未请求真实模型或修改真实用户会话，见[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round57-image-drafts-RqXXnW/browser-checks.md)。

恢复范围是当前标签页刷新。清除站点数据或丢失标签页会话标识后不恢复；队列编辑暂存的此前草稿图片已由[第五十九批](#队列编辑图片草稿恢复)补齐。未知发送结果继续只读核对，刷新后的当前图片保留，不自动重发。Safari真机、iOS 27主屏幕、安全区、中文软键盘和系统回收仍按[手机验收基准](#手机验收基准)待测。

## 队列编辑图片草稿恢复

第五十九批将编辑链的原草稿、撤销草稿和待提交草稿图片接入已有IndexedDB存储，按编辑项和字段使用临时scope；sessionStorage只保存图片存储键和数量。刷新等图片读取完成后再开放编辑核对与提交，保留文字、文件及原图片；精确提交确认先到时，等草稿恢复后再收尾。退出编辑只释放对应备份，覆盖无图草稿时清理原备份；读取中、保存失败及未落盘图片继续离开保护。

43项相关检查及当批1,556项全量测试通过，最新集成结果见[当前运行状态](#当前运行状态)。[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round59-desktop-queue-vcbDrU/browser-checks.md)在两款iPhone参考尺寸走通嵌套取回A/B、刷新、撤销恢复原稿图片/文字/文件、重新排队及跨会话隔离；桌面1280×800截图已查看。发送和撤销至少44px，无横向溢出，页面error为空；隔离RPC为5次删除、4次添加和2次排序，执行写入为零，未请求真实模型或修改真实用户会话。

同批另以两个隔离app-server及本地SSE模型核实暂停队列的执行归属：观察连接调用`thread/queue/start`明确返回`-32600 resume the thread before starting a queued message`，原执行连接成功，2次请求均到本地夹具。原版Xjn直接调用queue/start，M7t的follower命令未包含该方法；[原版与原生实验记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round59-desktop-queue-vcbDrU/app-contract.md)分别保留静态证据与往返结果。后续[外部队列同步](#外部会话的队列同步)已补列表更新；跨执行后台的队列启动仍需继续对齐，不采用复制发送再删除的补偿方式。

## 消息发送与控制体验

本节是当前重点。已有基础接口和单项验收继续有效，以下完整体验需要逐项参照原版补齐。

| 场景 | 原版对照与验收要求 | 当前状态 |
| --- | --- | --- |
| 普通发送 | 输入框、按钮、快捷键与中文输入法；发送回执、草稿和附件恢复；运行态切换 | 已补每会话防重、刷新恢复及按 clientUserMessageId 只读核对；第二十四批补明确 inactive 与压缩恢复 |
| 中断 | 停止入口、键盘边界、请求在途及结束状态；中断后队列与草稿的保留 | 第三十批补键盘与恢复，第三十一批补活动目标暂停和后台后代清理，第四十三批补 Node REPL 清理，详见下文 |
| 继续 | 中断后继续任务与恢复暂停队列各自的入口、状态和执行语义 | 第二十五批补齐空输入 Resume 与暂停队列 Resume；第三十二批补已有目标的独立暂停/继续，见下文 |
| 引导 / Steer | 运行中补充要求的入口、按钮文案、发送时机、回执及历史呈现 | 已保存发送方式，补齐明确结束后的重新准备及 active-ID 变化后的单次重定向；覆盖主输入框和排队项，见下文 |
| 完成后发送 / Follow-up | 原生排队、行内立即补充及本轮结束时的投递行为 | 默认 Queue、全局发送偏好与压缩恢复已补；第二十五批补暂停头和首项 Resume |
| 消息编辑 | 待发与已发消息分别核实；主输入框取回、撤销、附件和原有草稿、重新发送后的历史变化；队列拖动排序 | 已补齐队列取回/撤销、附件与位置恢复、已发开头消息原位编辑及队列拖动；第四十五、四十六批补发送快捷键和短屏布局，第四十七批支持含Steer回合的开头消息编辑及重试成功后的历史同步。队列删除与编辑接入应用Undo/Redo，主输入框文字历史已衔接；已发编辑沿用原版回退再提交，后续撤销范围按原版入口证据确定，见[会话改名的应用撤销](#会话改名的应用撤销) |
| “钢琴键”用户消息导航 | 位置和样式、悬停预览、点击跳转、当前可见消息标记、指针和键盘交互；与长历史加载及滚动定位协同 | 第二十一批已验收，包含连续历史窗口、拖动与快捷键，见下文 |

本机包内的 `queued-message-list-73c57013ab0d.js`、`thread-user-message-navigation-rail-437a40862d27.js` 及其 app 适配组件是当前对照来源。队列组件包含中断暂停、Resume、失败恢复、编辑与重排回调；`Submit without interrupting the model` 是排队项 Steer 的提示，运行中调用 turn/steer，空闲时启动该排队项。导航组件通过 `IntersectionObserver` 跟踪可见消息，位置索引、预览、连续历史窗口和键盘定位的链路已核实。原版依据为安装包静态代码及只读协议探针，工作台的实际验收按批次分别记录。

2026-10-24 已使用现有 REA CLI `6.7.0` 对 `/usr/lib/chatgpt/resources/app.asar` 中的队列、导航、导航 app 适配与书签导航四个文件做定点静态分析，4 个文件均解析成功。Evidence ID 为 `ev_93061887530ebd3cab4a19c9d0805816d84833c4ac6f4554971085063580be98`，[完整临时 Evidence](/tmp/agents-message-parity-eeG3Jy/evidence.json) 保留供后续查阅。其余 16,350 个文件未纳入本次源码分析，跨文件完整调用链和运行行为仍待核实；此次分析未执行目标代码。

## 第一批的界面约束

灰色左侧栏、白色主对话区、原生系统字体、紧凑会话行，选中态用浅灰底；置顶与项目分区，行尾菜单承载整理操作。搜索采用浮层，设置采用左导航与右内容区；桌面用快捷键，手机保留可触达按钮。暗色与系统主题共享同一套语义色变量。

第一批不改动模型执行链路，继续保持已有发送、补充、停止和恢复的行为。重点回归归档与发送互斥、搜索响应乱序、刷新后的分页、跨标签页更新和归档恢复后的原始会话身份。

2026-10-24：165 项自动回归通过；14 个隔离 Chrome 流程验证桌面与手机、搜索防乱序和失败重试、深链接切换刷新、置顶共享、归档恢复、重开已归档会话、发送偏好和慢请求交互。真实 Codex 的普通列表、归档列表、searchTerm 只读往返通过。本批尚未更新共享服务。

已知差距：置顶为工作台偏好，原生运行版本没有置顶 RPC；活动归档需要先停止，尚未合成“停止并归档”。原生已读已在第十五批接通。共享服务仍使用更新前代码，代码集成与服务更新分别记录。

## 文件与变更

2026-10-24：文件面板提供左预览、右文件树，Changed files / All files 分组和目录懒加载；代码、Markdown、图片、二进制及截断状态；内容与差异切换；行号链接、相对图片和活动项可点开。工作区总差异明确比较 HEAD 到磁盘，覆盖已暂存、未暂存、新增、重命名、删除与无 HEAD 仓库。关闭重开、切 cwd、读取失败重试与迟到回执已经验收。

182 项自动测试通过，含真实文件/Git 集成与离线 HTTP；15 个隔离 Chrome 文件流程覆盖桌面、手机、最大侧栏宽度、Markdown 相对链接、2x 屏幕替代图片源、流式图片节点复用、大文件分页和图片损坏重试。原有 14 个导航流程再次通过。未发送真实模型请求、未修改用户已有会话。

剩余差距：文件编辑与完整文件读取。分支范围比较和 Git 变更操作本阶段暂不实现。临时/保留页签和文件快开已在第五批补齐，分栏 diff 已在第六批补齐，树宽度见第七批。文本/diff 上限 512 KiB、光栅图片 10 MiB，低于桌面 App 的预览上限。文件高级操作沿日常使用影响继续补齐。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 计划、队列与分叉

2026-10-24：输入区可选择计划/默认/沿用模式，支持 `/plan`；计划按正文流式呈现，完成后可切到默认模式执行，保留已有草稿。原生队列位于输入框上方，运行中默认排队，可改为立即补充；支持编辑、排序、删除、Steer 和停止后的继续。分叉入口提供完整历史或保留到选中完整回合，沿用原目录与配置，创建后进入新会话，不自动续跑目标。

202 项自动测试通过，19 个隔离 Chrome 流程覆盖桌面/手机、模式失败恢复、计划执行、附件保持、队列顺序、暂停继续、写结果未知、迟到响应和分叉；原有 14 个导航与 15 个文件流程通过。独立审查修复了模式选择恢复、后台快照覆盖新事件、空模型冷历史及队列订阅标记等问题。真实实例只读接受模式发现和队列查询；本批未发送真实模型请求或修改用户已有会话。

第二十六批已将队列编辑改为取回主输入框并支持逐项撤销；排序当前为上下移动，尚无拖动。第二十五批新增明确的队列 Resume，可续接冷会话并消费核对过的首项；原有逐项启动契约保留。原生队列 update/delete/start 无版本比较字段，其他客户端在最后读取后同时修改仍受上游并发语义约束。文件上下文、计划确认完整交互、侧聊与任务目标继续补齐；新工作树分叉本阶段暂不实现。共享服务更新状态见本文开头。

## 图片附件

2026-10-24：输入框加号、粘贴、拖放支持 PNG/JPEG/GIF/WebP，可单独发送图片或附带文字，普通消息、排队与立即补充共用原生图片输入。附件提供缩略图、预览、下载与移除；草稿按项目/会话隔离，迟到读图回到原草稿。失败保留附件，成功只清当次快照，发送中新增的图片和文字继续保留。历史 data 图片可预览，旧 localImage 使用文件面板的 cwd 边界，远程引用显示附件标记。

223 项自动测试通过；14 个隔离 Chrome 图片流程与原有 14 个导航、15 个文件、19 个计划/队列/分叉流程通过。真实自建回合识别红色方块，断开并重建工作台连接后恢复含图片的历史，测试会话已归档。独立后端审查复现并修复多条大图超出 WebSocket 单帧的问题：原生队列、历史项与工具输出扫描每页最多 5 项，保留游标；8 条各 10 MiB 队列和同轮历史跨页后连接正常。另修复 CSP 拦截 blob 缩略图的问题。

当前工作台限制为每条最多 8 张、单张 5 MiB、总计 10 MiB，尚未核实与原版上限一致。当前图片草稿的本地保存与刷新恢复已在[第五十七批](#图片草稿刷新恢复)补齐，非图片文件上下文随对应流程完善。最初图片兼容修复通过39项相关自动测试及14个图片Chrome流程；当时的旧服务门禁已随服务更新启用，实际部署见[当前运行状态](#当前运行状态)。

## 命令面板、文件快开与页签

2026-10-24：Ctrl/⌘+K 或 Ctrl/⌘+Shift+P 打开统一命令面板，Ctrl/⌘+P 查找当前项目文件。面板展示最近 7 段对话和分组操作，支持名称、说明和关键词模糊匹配、远程名称/preview 搜索、首尾与方向键、跨分组 Tab；复用现有会话、项目、设置及面板操作。文件搜索直接复用原生 fuzzyFileSearch，每请求独立取消，最多检查前 50 个候选，过滤失效及越界文件；空查询提供最近 10 个文件。

文件单击为临时页签、双击保留，同路径复用；更多与右键菜单提供关闭当前/其他/右侧及重开。各页签分别保留 source/diff、Markdown、行号、分页和滚动，按 threadId+cwd 隔离，迟到请求不覆盖当前文件。浏览器页签快捷键保持原行为。

288 项自动测试通过，77 个隔离 Chrome 流程通过，其中新增 15 个覆盖命令面板与文件页签。独立审查和实际浏览器复现后修复搜索目录回退、旧错误泄漏、快捷键提示和首次树显示。大图测试在并行负载下暴露收流夹具反复扫描的耗时，改为仅扫描新分片后全量通过，生产事件预算保持 45 MiB。桌面、手机和暗色截图已查看，本批未请求真实模型或修改用户已有会话。

剩余差距：命令面板尚无正文内容搜索；文件搜索暂限当前 cwd，不支持原版的任意绝对路径或 `~/`。固定页签的刷新恢复见第十二批；最近文件和关闭历史保留在当前页面内存。结构化行号、分栏 diff 与软换行见第六批。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 结构化差异阅读

2026-10-24：差异提供真实旧/新行号、统一/分栏/自动布局、增删统计，以及源码与差异的软换行。自动布局与本机原版一致，在内容宽度至少 800px 且同一文件同时增删时分栏，纯增或纯删保持统一。左右栏独立横向滚动，换行后行高对齐；补丁完整配对后再分页。点击新侧行号跳到规范化后的当前源码并保留页签，超出截断预览时提示目标行未加载。

独立审查和真实 Chrome 复现了布局切换跳行、长行挤出另一栏及临界宽度反复切换，已分别以源码锚点、双栏滚动及稳定滚动条槽修复。文件被目录替换时仅返回该文件的删除补丁，重命名旧路径被重建时排除其他文件的补丁；符号链接与二进制补丁不提供误导性的源码跳转。Git 用户配置隐藏空上下文前缀的情况也已覆盖。

327 项全量自动测试通过；12 个差异阅读 Chrome 流程及 5 个独立边界流程通过，原有 15 个命令面板和 15 个文件流程回归通过。已查看桌面、手机和暗色截图。本批未请求真实模型或修改用户已有会话。旧后端缺少 `sourceAvailable` 时保留行号并禁用源码跳转。

剩余差距：逐段展开上下文与完整文件加载；分支范围比较和 Git 变更操作本阶段暂不实现。隐藏空白与树宽度见第七批。当前仍按 512 KiB 预览及每页 1,000 个显示行限制读取与挂载。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 空白过滤与文件树宽度

2026-10-24：差异页头选项菜单提供“隐藏空白变化”，默认关闭，全局保存并同步其他工作台标签页。后端按原版在两类 Git diff 中使用 `--ignore-all-space`，纯空白返回成功空态，统计与真实行号一起更新；新增空行、NBSP 和实际内容变更继续显示。失败保留偏好并可重试，迟到回执继续受文件与目录隔离。旧 Node 后端没有筛选回显时禁用选项。

右侧文件树默认 250px，拖左边界调宽，夹在 200px 和父容器六成之间；目标小于 100px 时折叠，重新展开保留宽度。指针捕获、最终放开坐标及取消清理已接线，Web 提供键盘调宽与 Esc，宽度在浏览器保存；窗口缩小保留偏好，手机继续树与预览切换。

原版证据：`review-source-dropdown-84b7bac8cc03.js` 的选项、`app-initial-a68277f60b93.js` 的 `hideDiffWhitespace` 全局持久偏好、`worker.js` 的 `BDe/w4` Git 参数，以及 `review-file-tree-side-pane-63b296001e8b.js` 的 `Gr` 拖宽限制。Git 空白语义另以 15 例隔离实测核实。

350 项全量自动测试通过；独立浏览器发现并修复拖动中进入手机宽度仍占用指针的问题，修复后 55 项文件面板测试及原失败流程通过。第七批 12 个独立 Chrome 流程全部完成，原有 12 个差异阅读流程回归通过，桌面与手机暗色截图已查看。未请求真实模型或修改用户已有会话。

输入框文件引用见第八批。逐段展开上下文和完整文件加载仍待补齐；Git 变更操作本阶段暂不实现。共享8765的Node后端仍为当前运行状态，本批未重启。

## 文件引用与输入上下文

2026-10-24：输入 `@文件名` 或点击 `@` 打开项目文件搜索，方向键选择、Enter 或 Tab 添加，Esc 关闭；复用原生文件搜索。选中引用显示为正文上方可打开、移除的条目，可单独发送，或与文字、图片一起普通发送、排队和立即补充。文件草稿按项目/会话保存到当前标签页的 sessionStorage，刷新恢复；首发迁移、失败保留、发送期间新增与移除后重添均保留对应草稿。

原版普通文件按 `addedFiles` 生成文本上下文，含文件路径、附文与用户请求标题；纯文件也保留空请求标题。证据来自本机 `app-initial-a68277f60b93.js` 的 `ecn`、`Vsn` 与 `Kcn`。后端在实际会话 cwd 内重新校验普通文件与符号链接，不预读正文；每条最多 32 个文件。历史严格匹配原版完整模板后显示文件条目与正文，其他文本保持原样；队列编辑正文时保留原始文件前缀，允许纯文件空正文。旧后端缺少明确能力字段时禁用添加与携文件发送，已有草稿保留并可移除。

第三十六批增加文件树的“打开文件 / 加入对话 / 复制路径”菜单，支持右键、ContextMenu / Shift+F10 和每行 `⋯`，已打开文件的页签菜单也提供加入入口。复用既有引用条目和 sessionStorage，正文与光标保留，重复文件不新增；搜索和文件面板共享 32 项上限。树、预览和目录别名使用服务端 canonical cwd 生成相同引用。切换会话或刷新树后关闭旧菜单，旧动作不能加到新会话。手机加入后关闭文件面板并聚焦原输入框，桌面保留面板。

原版证据来自本机 `base-file-tree-36e421a48107.js` 的 `ke/Ne/Me`：`add-to-chat` 触发 `add-context-file`，只向具有 hostId 的非目录目标提供入口。工作台复用现有普通文件协议及发送时校验，不新增正文预读或后台执行。触屏菜单入口为 Web 适配；按钮和菜单项至少 44px，按 visualViewport 定位并随 resize/scroll 更新。原版文本编辑器的 `Qr` 和 `ecn` 已核实选区是单独附件，包含正文、文件和行范围；第三十七批接通，见下节。

本批 1,277 项全量自动测试通过，Chromium 连续验收完成桌面、390×844 和 320×380 的 12 项交互检查，页面 error 日志为空。核对了纯文件发送、文字与文件排队、刷新、移除重添、别名去重、缺失文件失败保留，以及迟到回执只清本次文件；修正发送失败提示的重复句号后再次复验。最后的行菜单切换到页签菜单修订由 110 项相关回归覆盖。fake 只执行两次明确 `turn/start` 和一次 `thread/queue/add`，不存在额外执行；未修改真实会话或请求真实模型。临时服务、工作区及 Alias 已清理，验收页已离开；未做截图视觉签收或 Safari 真机、主屏幕、真实软键盘实操。

本批证据保存在 `/tmp/agents-round36-file-context-ilGs0x`。REA 对三个小成员或原样函数片段读取 38,784 bytes、8,545 AST nodes，parse failures 0；Evidence ID 为 `ev_c3b767abaf6ddcbe9a39ef2b404587a8cdbe0d9a8eea14aac6696741c481e52e`。导入依赖、动态关联及图覆盖仍有未知，并报告 primitive string-byte budget 限制；不据此声称运行过原版。提取偏移、原版契约、浏览器定位与即时视口采样修订，以及完整日志均保留在该目录。

第八批的验收结果为 404 项全量自动测试通过、16 个独立 Chrome 目标通过，以及原有 14 个图片和 19 个计划/队列/分叉流程通过。当时的独立浏览器验收发现文件搜索框的中文输入确认键会隐式提交消息，已将搜索浮层移出发送表单并复验；桌面、手机及暗色截图已查看，无横向溢出。另修复首发生成的临时标题被空原生元数据覆盖的问题，原生真实标题、预览及明确清空事件仍正常接替。未请求真实模型或修改用户已有会话。

剩余差距：原版 `@` 为原位富文本节点，当前使用正文上方条目；目录和跨 cwd 完整文件附件继续补齐。图片草稿刷新恢复见[第五十七批](#图片草稿刷新恢复)，固定文件页签恢复见第十二批。共享服务保持运行，实际版本见当前运行状态。

## 选中文字上下文

第三十七批在文件源码视图提供“加入对话”浮层，捕获精确原文和零基 line/character 范围，排除行号与空行占位符。多段聚合预览、整体移除，按文件、完整范围和原文去重；草稿按项目/会话保存并在当前标签页刷新后恢复。普通发送、排队、Steer、目标、队列取回/Undo、原位编辑、消息导航和历史预览共用协议。成功只清对应附件标识，发送期间新选区、正文与其他会话草稿保留。

原版依据为本机 `app-initial-a68277f60b93.js` 的 `ecn/KAa/s_a/u_a/X0n`、`app-primary-f5ea123a0407.js` 的 `PB/FB`，以及 `text-file-editor-tab-content.electron-acce0f7941f1.js` 的 `Qr/gi`。原版保存 text 与 file source（hostId、path、range），显示起行 start.line+1、终行 end.line+(end.character===0?0:1)，通过 `# Selected text:` 和逐段 `## Selection N:` 发送精确正文。后端校验规范路径、有效范围、最多32段和合成消息64,000字符；选区是捕获快照，发送时不重新读取来源文件。

Web 沿用自身附件草稿刷新恢复的约定；原版 durable 层只保留 PR/PR-action 选区。历史协议只有行号，取回后使用可重新序列化的行范围，不声称恢复原列偏移；原文空白完整保留。若 My request 标题歧义影响拆分，整段作为原始文本保留并禁用原位编辑。当前入口仅源码视图，渲染 Markdown、diff 批注、回答/网页选区及一般富文本继续对齐。旧 Node 缺少 selectedTextSupported 时禁止新增与携选区发送，保存已有草稿。

REA 定点片段为7个 JS、14,530 bytes、4,472 AST nodes、0 parse failures；Evidence ID `ev_68d6527ea9b526053fee7634e333fe4dbcc6ea38838292be62b14f0b74bdeaa9`。未执行 App/bootstrap，依赖与动态关联保持未知。[提取位置与契约](/tmp/agents-round37-selections-153z0j/app-contract.md)及[完整证据](/tmp/agents-round37-selections-153z0j/evidence.json)保留原始范围。

1,300/1,300项[最终全量测试](/tmp/agents-round37-selections-153z0j/full-tests-release.log)通过，覆盖精确空白、Unicode列、无效输入、来源移动、能力门禁、失败/未知、迟到结果、队列刷新/Undo、纯选区目标、列位置去重和存储失败离页保护。浏览器复现短拖选过程中浮层遮挡下一行，改为指针松开后显示；同路径复验通过，并新增相关时序回归。

[Chromium实操](/tmp/agents-round37-selections-153z0j/browser-checks.md)覆盖桌面纯选区、混合发送、刷新、队列取回/撤销及迟到成功保留后来草稿。390×844浮层按钮80×44，加入后返回原输入框；320×380聚合预览x17–303、底部316，无横向溢出。页面error日志为空。隔离审计为三次明确turn/start、两次queue/add及一次取回delete，Undo后的队列仍有一项；没有额外执行或真实模型请求。验收页已离开、视口复位，fixture及临时工作目录均已清理。[RPC审计](/tmp/agents-round37-selections-153z0j/rpc-audit.json)及[清理结果](/tmp/agents-round37-selections-153z0j/cleanup.json)保留可核对结果。

本批无截图视觉签收，截图接口超时；浏览器未实操选区目标及Steer，相关链路由自动测试覆盖。Safari/WebKit真机、主屏幕、触屏长按手柄与真实软键盘仍待验收。共享Node未更新，新增选区发送需服务更新。

## 消息正文复制

用户消息下方右对齐，助手主回答下方左对齐提供复制图标；普通主回答等待整轮结束，独立异步消息按自己的完成状态显示。第六十批修正了最初按单条助手消息完成就显示入口的问题，具体分组见[对话渲染](#对话分组与回答渲染)。桌面悬停或键盘聚焦显示，触屏常显。用户复制可见正文并保留原始空白，图片与文件引用元数据不混入；助手复制选中主回答trim后的Markdown原文，空正文不提供复制，commentary与final不拼接。浏览器确认写入后显示勾号，用户保留1.5秒、助手2秒；提交中防重复，失败可重试，新复制清除旧成功态。

原版证据来自 `user-message-58a6f09045c4.js` 的 Copy message、hover/focus 与触屏可见规则，`local-conversation-turn-981410324fed.js` 的完成态，`sites-end-resource-b11586198b69.js` 的单条回答操作，以及 `app-shared-61271c39e3c5.js` 的通用 CopyButton。当前提供纯文本剪贴板；原版可选 HTML 富文本继续补齐，代码块与计划复制见下文。

411 项全量自动测试通过，11 个独立 Chrome 验收目标全部通过。覆盖引用和图片混合正文、Markdown、流式最后增量、回合结束时的按钮更新、拒绝重试、防重复、键盘、触屏与成功时长；桌面和手机暗色截图已查看，无横向溢出。剪贴板全程使用隔离 mock，未请求真实模型或修改用户已有会话。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 内置终端

2026-10-24：页头、Control+反引号和命令面板打开底部终端，默认复用当前终端，加号另建页签。面板可拖高并支持键盘调整；终端支持中文、粘贴和 Shell 控制键。隐藏、切会话和刷新保留运行进程，关闭页签才终止对应进程；自然退出保留输出与退出状态。项目草稿首发后将原终端关联到新会话，进程与已有屏幕继续使用。

原版证据来自本机 `app-initial-a68277f60b93.js` 的会话终端管理、默认复用、实际工作树目录和 Control+反引号入口，`terminal-panel-6a10b9d8aaa5.js` 的卸载保留会话，以及 `.vite/build/src-DsLVGakC.js` 的 process 协议。工作台复用当前 Codex 连接的 PTY 进程接口，固定服务端登录 Shell；线程目录取原生真实记录，草稿目录限已有项目与历史。只消费本工作台登记的进程句柄，SSE 仅传变化提示，HTTP 用序号拉取最多 2 MiB 原字节尾部。xterm 首次打开才加载，截断后重置回放并提示，失败和断线均不自动重放命令。

434 项全量自动测试通过。隔离的真实工作台到 Codex 进程验收通过工作目录、中文、增量读取、132×37 尺寸、Ctrl+C、退出码 17、显式关闭与连接断开清理；三个临时 Shell 及临时数据已清理。独立 Chrome 的 15 个终端流程、6 个真实符号链接目录流程，以及原有 14 个导航和 15 个命令面板流程通过。修复了 xterm 6 额外尺寸字段导致更新被拒绝、目录别名与 canonical 归属不匹配，以及别名目录刷新后丢失选中页签的问题；已查看桌面、手机及缩小视口暗色截图。测试未请求真实模型或修改用户已有会话。

当前终端记录和输出位于 Node 内存；浏览器刷新可恢复，Node 重启或与 Codex 的连接断开会结束该连接的进程。右侧布局与终端上下文继续补齐；远程主机本阶段暂不实现。旧服务缺少终端支持字段时禁用入口并提示。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 代码块与计划复制

2026-10-24：回答和计划的代码块在标题栏常显复制按钮，复制解析后的纯代码，保留缩进、Unicode、尾部空白和正文空行；闭合空代码块可复制空字符串。流式输出中，先闭合的代码块可复制，最后一个尚未闭合的围栏在消息结束后提供入口。计划完成且有正文时，标题栏提供完整 Markdown 复制；空白计划不显示复制和实现入口。文件 Markdown 继续沿用文件预览交互。

原版证据来自本机 `app-initial-a68277f60b93.js` 的围栏、流式 Markdown 与代码块渲染，`app-shared-61271c39e3c5.js` 的代码文本和复制状态，以及 `plan-summary-item-content-2aa3d4d7df5a.js` 的计划操作。工作台等待剪贴板成功后显示勾号 2 秒，pending 和成功期间防重复，失败可重试；未变代码的反馈在后续正文流入时保留。内容修订和视图卸载后，旧回执不再修改当前反馈。

446 项全量自动测试通过，空白计划显示条件收紧后 49 项相关回归通过。16 个独立 Chrome 流程覆盖多块和嵌套代码、精确空白、流式围栏、重复点击、迟到回执、计划完成和现有正文复制；四空格与 Tab 伪围栏已用真实解析结果和浏览器验证。桌面及手机暗色截图已查看；未请求真实模型或修改用户已有会话，剪贴板使用隔离 mock。

固定文件页签恢复见第十二批。HTML 富文本复制、原位提及与更完整的上下文操作继续补齐。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 固定文件页签恢复

2026-10-24：当前浏览器保存固定文件页签、顺序、选中项、明确导航的行号和文件面板开关，按 threadId 与 cwd 隔离；临时预览不落盘。刷新后恢复导航并只读取活动文件，其他页签按需读取最新内容。源码/差异、Markdown、分页、滚动、最近和关闭历史仍保留在当前页面内存。明确行号首次读取后定位，恢复不抢输入框焦点。

原版证据来自本机 `app-initial-a68277f60b93.js` 的 `thread-tab-routes-v1`、preview 过滤及 workspace-file/text-file-editor 序列化，保存范围为页签路由与导航，不含正文和阅读视图。工作台沿用该范围，localStorage 只写路径与最小导航信息。草稿首发按返回的真实 cwd 迁移，绝对与相对路径合并；创建期间切走时复制到新会话并保留当前选择及源草稿。失效文件保留页签、错误、重试和关闭入口；损坏或禁用存储时继续在内存操作。普通恢复与旧窗口的迟到读取不回写页签记录。

463 项全量自动测试通过；12 个独立 Chrome 流程覆盖刷新、按需读取、明确行号、焦点、关闭面板、会话与目录隔离、坏存储、缺失文件、旧窗口晚到读取、首发迁移、创建中切走和真实符号链接目录。桌面及手机暗色截图已查看，0 页面错误；全部首发使用隔离 fake 协议，未请求真实模型或修改用户已有会话。

后台审批与提问提醒见第十三批；完成提醒见第十四批。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 后台审批与提问提醒

2026-10-24：设置提供独立审批、提问开关和浏览器授权入口；只在点击按钮时申请权限。后台新请求显示系统通知，点击打开原会话；聚焦查看该会话时抑制，查看或请求解决后撤回。多标签页使用浏览器原生 Web Locks 共享投递权与可见状态，BroadcastChannel 传递撤回信号并重新核对当前可见性；同一待处理请求只投递一次。刷新和重连仅恢复基线，不补发历史提醒。

侧栏复用原版绿色“等待批准”、蓝色“需要用户输入”和执行转圈；选中行保留审批提示，隐藏输入提示。待处理会话在列表分页之外时也能从侧栏进入。全局摘要复用后端请求表，只传请求 ID、会话 ID、类型和独立递增版本；正文仍按会话读取。请求版本阻止旧快照复活卡片，连接代次阻止重连后迟到的离线 HTTP 覆盖当前状态。409 和结果未知均重新核对权威状态，结果未知期间禁重复提交。

原版证据来自本机 `app-initial-a68277f60b93.js` 的通知抑制、撤回、待处理选择和会话行，`notifications-settings-ccf8e20eaab9.js` 的设置，以及主进程的通知显示和点击导航。Web 通知仅含类型与会话名，不包含命令、问题和文件正文；浏览器权限、非安全上下文、缺少 Web Locks/通知能力或手机构造失败时，设置显示实际不可用状态，侧栏继续工作。没有新增 Service Worker、请求历史仓库或持久去重表。

514 项全量自动测试通过；18 个独立 Chrome 流程覆盖权限与旧服务、双页真实锁去重和撤回、点击导航与草稿、刷新和重连静默、旧 HTTP/SSE 竞态、409/结果未知、结构化回答及桌面/手机布局，0 页面脚本错误。桌面及手机暗色截图已查看。通知与审批仅使用隔离 fake 协议及 mock Notification，未请求真实模型或修改用户已有会话。

覆盖范围为桥接连接实际收到的请求；未打开的原生历史不自动续接获取请求。完成提醒见第十四批，完整活动视图见第十六批，系统原生通知 actions 尚未提供。共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 轮次完成通知

2026-10-24：按原版提供“从不 / 仅在未聚焦时 / 始终”，默认 `unfocused`。默认模式在任何工作台页面聚焦时保持安静，包括其他会话和设置；“始终”允许前台新通知。通知以会话名为标题、固定结束文案为正文，不传消息正文；点击返回原会话并保留草稿。导航到对应会话、重新聚焦或出现新活动后撤回，普通重绘保留前台新通知。多标签页复用 Web Locks 与 BroadcastChannel 共用一次提醒，刷新和重连保持静默。

后端仅从本连接已观察运行的本地普通 `appServer` 根会话派生新鲜完成事件。终止时只读核实最新轮次、队列、目标、完整后代、未确认提交与待处理请求；延迟期间出现新活动就取消，不自动重试。`completed` 和 `failed` 遇非空队列跳过，`completed` 遇活动目标跳过；`interrupted` 保留原版对队列与目标的例外。全文静默标记与 heartbeat decision 按安装包语义处理，未知或读取失败跳过。

原版证据来自本机 `notifications-settings-ccf8e20eaab9.js` 设置与 `app-initial-a68277f60b93.js` 的 `Pru/Iru/Gru` 投递、静默及撤回，以及 pending continuation 判定。`notLoaded` 按原版视为非活动，归档或卸载的旧后代不阻止新提醒；本连接实际观察到的活动证据继续保留。覆盖本地创建或已打开的会话；纯列表发现的未打开历史、自动化和特殊来源继续保留边界。

641 项全量自动测试通过；17 个独立 Chrome 流程及 10 个卸载状态定点检查通过，0 页面脚本错误。覆盖三档偏好、双页去重与撤回、连续快照接入、快速回执、队列/目标/后代抑制、隐私与失败恢复；桌面、手机浅深主题截图已查看。卸载补验首轮一处夹具错误修正后单项复验通过，原始记录保留。全部使用隔离 fake 协议和 mock Notification，未请求真实模型或修改用户已有会话；临时服务及数据已清理。

共享服务更新授权仍待回答，8765 的旧 Node 后端尚未重启。

## 原生已读同步

2026-10-24：通过运行实例 `0.163.0` 的只读 `thread/list`、`thread/read` 核实 `readStates/readState`，按本机协议接入 `thread/readState/update` 和 `thread/readState/changed`。列表行、搜索、置顶与选中会话共享原生状态；字段缺失、显式 `null`、有效 receipt 分开保留，旧浏览器时间戳偏好不再决定未读或迁移写入 Codex。真实实例探针未调用已读更新、续接或模型。

自动标读需要正文读取成功、事件重放完成及真实 DOM 提交，且窗口聚焦、无遮挡并处于最新内容。轮次未读需要相应终止轮次实际显示；对话起始未读只由新的明确查看动作消费。手动标未读或写入失败后，本次查看保持阻断，普通重读、原生通知、重新聚焦与重连均不解除；重新点击同一段对话可以开始新的查看。

菜单捕获打开时看到的 revision 和操作，CAS 仅使用该 opaque revision，一次只提交一项更新。冲突或结果未知只读对账，保留原生错误，不自动重发。read-state receipt 使用独立 response dispatch cursor，与轮次分页 cursor 分开排序；旧 HTTP、旧视图和旧连接回执不会覆盖新状态。原生更新不续接会话、不占执行锁、不写入登记文件，也不影响完成提醒。

709 项全量自动测试和 32 个独立 Chrome 场景通过，0 页面脚本错误。覆盖正文提交及遮挡、双页同步、手动未读、冲突和结果未知、旧连接与旧 HTTP、分页外搜索元数据、置顶广播及能力缺失；桌面、手机浅深主题截图已查看。完整浏览器复验一处手机关闭按钮定位修正后定点通过，原始记录保留。验收使用隔离 fake native，执行类 RPC 均为 0，62 组临时服务与目录已确认回收。共享服务尚未更新。

## 后台版本与原生已读状态

2026-10-25，第四十二批排查正式历史列表的 `readStatesAvailable=false`。managed daemon 实际运行 `0.162.1`，CLI 和桌面 app-server 为 `0.163.0`；分别从两个实际二进制导出 experimental schema，确认旧版缺少 `ThreadListResponse.readStates`、`ThreadReadResponse.readState` 和 `thread/readState/update`。短命 `0.163.0` stdio 进程只执行初始化和读取，返回真实 receipt 后正常退出。沿用第十五批的原生状态处理，本批更新运行包与恢复文档。

更新前用任务工具核实同项目活跃任务，后台 `thread/loaded/list` 为空，后台和网页没有子进程、网页客户端或待处理请求，安装锁空闲。使用官方 `codex app-server daemon update --from-cli --yes` 固定本机已有的 `0.163.0` 包，旧 PID57194 替换为 PID109775。网页 PID102913 通过既有重连逻辑接回，桌面 PID2998 及启动时间保持原样。直接比较 `projects.json`、`threads.json`、`sidebar.json` 和 `config.toml` 内容，均保持原样；项目、置顶顺序、HTTPS 200、八个模型和原生列表 receipt 验收通过。[官方管理说明](https://learn.chatgpt.com/docs/developer-commands#manage-the-background-server-with-daemon)与[版本化协议说明](https://learn.chatgpt.com/docs/app-server#protocol)。

自建空会话验证真实 HTTP 标未读、旧 revision 拒绝、标已读及原生读回，旧 revision 返回 `502 / -32600 / read state changed`，有效回执继续成功。正式网页只打开该会话，实操“标为未读”和“标为已读”，菜单随原生状态切换；原生读回确认最终已读。首轮探针在空会话尚未进入列表时没有取得 receipt，改用该会话的元数据读取后完成验收。没有启动回合或调用模型，用户已有会话的已读状态未写入；自建会话已归档，临时工作目录和浏览器页已清理。Safari 真机验收沿用原未完成状态。

更新保留旧 release，可在确认无业务占用后用旧包的 `bin/codex app-server daemon update --from-cli --yes` 恢复；本次未执行回退。所选 CLI 包固定状态和旧包绝对路径、schema、探针、服务更新前后结果见[本批证据目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round42-runtime-fZuuM0/)。

## 活动视图

2026-10-24：侧栏“查看活动”切换到 Priority、可选 Pinned 和按本地日期分组的 Recent，打开对话保留模式与草稿。初始优先项按等待、未读、执行排序，同类按原生活动时间倒序；后续候选追加，查看或请求解决后保留原槽位。“清除已读聊天”移除空闲槽位，保留有效成员顺序与待处理请求。活动中新增的真实会话前置，清除后保持已整理状态。

本次进入时的近七个本地自然日组成 Recent 窗口，跨午夜更新日期标签；显示 Priority 时冻结 Recent 排序，关闭时按实时活动时间合入优先项，包括较早未读。独立 Pinned 按当前置顶顺序去重；活动中给非空闲优先项新置顶，按原版保留原槽位，空闲后再进入独立置顶区。初始十项，各区共用预算，每次增加十项；分区偏好在浏览器保存并跨标签页更新。

原版依据为本机 `app-initial-a68277f60b93.js` 的 `FLa/ILa/WLa/ZLa`、活动入口与选项。公开 `thread/list` 没有 unread 过滤，工作台复用全局分页顺序检查旧历史；查完前保留检查状态，页面或侧栏不可见时暂停。失败后等待明确重试；中间页原生 read map 不可用时，重试从首边界重新检查。新进入、连接代次变化和显式刷新重采首屏边界，保留已经加载的行。后台状态仅转发已发现主会话的最小元数据，原生 `recencyAt` 和逐页 read map 可用性经现有接口传递。

745 项全量自动测试及菜单修订后的 79 项相关回归通过，33 个独立 Chrome 场景最终完整通过，0 页面脚本错误；桌面、手机浅深主题截图已查看。首轮断线重连场景出现一次菜单关闭超时，后续四次原样定点及最终完整复核均通过，原因未定位，原始失败证据保留。70 组临时服务与目录已确认回收，执行类 RPC 均为 0，未请求真实模型或修改用户已有会话。Scheduled、跨主机及批量已读/归档继续列为差距。共享服务尚未更新。

## 已安装技能

2026-10-24：侧栏和命令面板打开独立技能页，汇总默认目录与全部已登记项目 roots。先按 path 去重，再按 name 选择 repo、user、system、admin 的优先版本，排除插件拥有的技能；来源使用个人、系统、最长匹配项目目录或管理员安装。已安装总览和来源目录在九项起先显示六项，可一次展开全部。搜索覆盖名称、显示名与原版短描述，支持键盘选择和 Ctrl/Cmd+F。

详情提供本地图标、说明、完整 Markdown 复制、原生启停和“立即试用”。预览按原版移除顶部 YAML 与正文开头的一级标题，复制保留原始内容；空正文显示明确提示。“立即试用”沿用当前项目，替换新对话文字草稿并聚焦，等待用户发送；原会话草稿、运行中的对话、文件页签和终端均保留。技能页内的后台正文保持未读，刷新页面恢复技能视图。

后端复用 `skills/list`、`skills/config/write` 和 `skills/changed`；多 cwd 一次读取，失效目录单独报错。详情、图标和启停各自重新核对原生清单，浏览器只取得白名单元数据。正文仅支持已列绝对本地 `SKILL.md`、512 KiB 完整 UTF-8；图标仅支持技能目录内已声明的 PNG/JPEG/GIF/WebP、上限 10 MiB。文件通过 canonical 路径、普通文件及 Linux `/proc` 实际 fd 核验；Markdown 图片显示替代文字，相对文件链接保留文字，HTTP(S) 链接可明确打开。

启停采用原生 `effectiveEnabled`；每次写结束后只读刷新，结果未知期间保留操作锁。跨页面失效仅广播空提示，正在读取时合并一次后续刷新并丢弃失效回执；说明和复制内容也随之更新。推荐安装、独立技能卸载、更多图标格式及桌面文件管理器动作继续补齐。

原版证据来自本机 `skills-page`、`plugins-page-selectors`、`skill-card` 与 `app-initial` 的技能预览链路；0.163.0 真实只读探针取得 35 项技能，扫描错误为零。795 项全量自动测试通过。41 个独立 Chrome 功能流程完整通过，预览修订后的 14 项定向复验通过，0 页面脚本错误；已查看桌面、手机浅深主题的页面及最终详情截图。验收脚本的 HTTP 状态、URL、文件搜索及启动正文 gate 修正后通过，原始结果保留。138 组临时服务与目录已独立确认回收；执行类 RPC 为零，技能启停和终端均使用隔离 fake native，未修改真实技能配置或用户已有会话。共享服务尚未更新。

## 输入框技能选择

第四十八批在主输入框补齐`$`技能选择。按当前对话实际cwd或新对话项目目录读取原有`/api/skills`接口；先按路径去重，再保留已启用技能，插件技能与同名不同路径分别显示。选择只替换光标处的查询，保留前后正文，插入带`SKILL.md`路径的引用；普通发送、排队、Steer、目标输入和草稿继续使用现有链路。

原版`kKu/Tsi/Esi`确立了目录范围、五分钟缓存、按路径去重与插件技能范围，`iq`将技能节点序列化为文字和路径，`Vsn/Kcn/Uon`将它送入普通text输入。23个原样片段经REA静态分析，受控VM另验证`Esi/iq`；完整原版App运行与工作台浏览器验收分别保留边界。源位置、Evidence、stub与差异见[本批契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round48-skill-input-PAFxpe/app-contract.md)。

方向键选择、Enter/Tab加入、Esc关闭，焦点保留在输入框；组合输入确认键不选入或发送。选入作为一次文字替换接入已有Undo/Redo，刷新恢复普通文字草稿。读取按目录和连接代次缓存五分钟，技能变更失效；部分错误仍显示可用项，明确重试强制重扫。切目录、会话或断线后的旧响应丢弃，查询和光标变化继续使用同一目录读取；候选DOM在无关控件更新时保持。文件与技能补全互斥，并只清理各自拥有的ARIA状态。键盘和焦点参照[W3C输入补全规则](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)。

手机短屏将候选限制在输入框上方，紧凑显示完整候选及44px关闭按钮；尺寸变化后等页面视口布局提交再定位。带空格的路径使用Markdown尖括号目标，技能页“立即试用”也共用此修复。最终1,426项全量测试通过，258项相关检查通过；桌面、390×844、320×380 Chromium实操覆盖选择、撤销重做、项目隔离、草稿恢复、失败重试、文件混合发送及运行中的Queue/Steer。页面error日志为空；[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round48-skill-input-PAFxpe/browser-checks.md)保留短屏遮挡、尺寸更新时序、夹具修订与RPC审计。

Web触发正则与匹配评分仍是适配：普通词只搜索名称、显示名及最后一个`/skills/`后的目录，路径查询可匹配完整路径；评分复用现有命令搜索。富文本技能节点及原版宿主/模型可用性筛选继续补齐；当前按本机技能接口的enabled展示。同一列表中的应用候选由第四十九批补齐，见下节。Safari真机、真实触屏、主屏幕安装及实际软键盘仍待验收。第四十八批只更新静态前端，正式Node当时保持运行。

## 输入框应用选择

第四十九批将当前宿主的可用应用加入主输入框`$`列表，与目录技能分别展示。同名技能和应用各自保留，应用按id去重，仅显示`isAccessible && isEnabled`。应用名称按原版ASCII slug生成标签，例如`[$google-drive](app://drive-id)`；纯中文名称使用`$app`标签，候选仍显示原名称。选择接入已有文字Undo/Redo、普通发送、Queue、Steer、目标输入与草稿恢复。

后端新增`GET /api/apps[?forceRefetch=1]`，优先原生`app/installed`与每100项的`app/read`，以runtime的enabled/callable确定可用性；缺少方法时回退每页1000项的`app/list`，旧链路失败从头重读一次。只返回候选所需元数据。应用变化只发布`workbench/apps-changed`失效事件，原始列表不广播；读取期间连接或版本变化返回明确重试。旧后台没有appsSupported时，前端保留技能选择。

原版`kKu/NKu`确定混合与筛选，`F_r/M_r/K_r`确定宿主范围及五分钟缓存，`Cgr/Dgr`确定新旧读取契约；`Hdn/Rdn/hdn/Yen/iq`确定appMention及文字序列化。24个原样片段经REA静态分析，受控VM执行所列核心函数；完整原版App未运行。原始位置、Evidence、stub与差异见[本批契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round49-app-input-zx5B4d/app-contract.md)。真实只读app/installed返回空列表，已验证接口可用；浏览器用隔离fake native展示和提交应用引用。

技能与应用独立读取、五分钟缓存及失效；一方失败仍可选另一方，重试强制刷新。应用按连接代次共享，技能按cwd和连接代次隔离。第二来源后到时保留已有候选DOM与高亮路径。最终1,443项全量测试、289项相关检查通过；浏览器覆盖混合发送、失败保留及重试、Queue/Steer、目标选入、草稿刷新和项目隔离、禁用与空列表通知、两来源部分失败、文件选择互斥及Esc。桌面、390×844和运行中的320×380布局已查看，候选和输入框均可点击，关闭按钮44×44，无横向溢出，页面error日志为空；见[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round49-app-input-zx5B4d/browser-checks.md)。

当前引用仍为Markdown文字，原版富文本appMention节点、远端logo及已知应用图标覆盖尚未迁移；Web沿用现有匹配评分，并按方法支持情况选择新旧协议。Safari/WebKit真机、真实触屏、主屏幕及软键盘仍待验收。没有调用真实模型、修改真实应用配置或提交目标。

本批后端已由main的`345b7ebb`更新正式Node，运行PID224839，appsSupported与真实空应用列表验证正常；更新记录见[service-update.json](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round49-app-input-zx5B4d/service-update.json)，本机及HTTPS的18个资源逐字节核对见[service-static.json](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round49-app-input-zx5B4d/service-static.json)。

## 已安装插件

2026-10-24：侧栏与命令面板提供独立插件页，参考原版设置的紧凑单列列表。汇总默认目录和全部已登记项目，按原版 canonical identity 去重、优先保留带界面信息的表示，隐藏两个内部 bundled 插件，按安装时间倒序。搜索覆盖 name、displayName 和 keywords，采用原版 ASCII 归一化；市场筛选使用 name 与 path/null 的完整身份。

页内详情展示介绍和非空能力区块：技能名称、短描述及启停状态，应用名称、描述与分类，MCP 服务器名称，Hook key/eventName，定时任务名称与时间。Scheduled prompt、任意配置、Hook 命令、来源 URL 和未知对象不进入浏览器。返回列表保留搜索、市场和滚动；深浅主题使用对应本地图标。与技能页互斥，保留原对话、草稿、文件页签、终端及未读，URL 的 `view=plugins` 可刷新恢复。

后端固定调用 `plugin/list({cwds,forceRefetch:false})` 并筛选 installed；详情、图标和启停每次从新清单按完整 selector 重新选项。专用 `plugin/installed` 在真实实例分别等待 12 秒和 30 秒后超时，当前不将它作为读取入口。普通 local/git/npm 插件启停使用最后一个 user config layer 的 file/version，一次 `config/batchWrite` 仅修改原生插件 id 的 enabled，带 expectedVersion 并热加载；随后强制刷新技能、重新读回有效插件状态，最后广播空的插件与技能失效提示。浏览器在 HTTP 回执之后再发起只读核对，迟到回执或写入前的列表不解锁操作，结果未知时不自动重写。

管理员、远端、官方宿主同步和无法保持单段 keyPath 的插件提供明确不可写原因。图标复用技能页的受限文件读取核心，限插件根内声明的本地 PNG/JPEG/GIF/WebP；原技能 HTTP 契约保持不变。插件内技能正文与独立操作见下节；目录搜索、安装/卸载、授权及应用和 MCP 深度管理继续补齐。

855 项全量自动测试与 15 个独立 Chrome 场景通过，0 页面脚本错误；桌面、手机浅深主题的列表与详情共 8 张截图已查看。审查修复空的限制说明误禁用普通插件，管理员与远端管理限制继续保留。浏览器覆盖完整 selector、搜索筛选、local/git/npm 启停、有效值覆盖、技能刷新失败、写结果未知、跨页同步、迟到详情与 URL/未读；15 组临时服务和目录已逐一回收，模型执行、终端进程和外部请求均为零。启停使用隔离 fake native，未修改真实插件配置。

隔离工作台连接真实 Codex 后，4 个市场的 8 个已展示插件详情全部 HTTP 200，身份及 enabled 与清单一致；调用仅含初始化和只读发现，配置写与模型执行均为零，临时服务和数据已回收。共享服务尚未更新。

## 插件内技能

2026-10-24：插件详情中匹配到已安装技能的行支持正文预览、完整 Markdown 复制、单技能启停和立即试用。两页复用现有技能详情组件、正文与图标端点；Try 沿用当前项目的新对话文字预填，保留离开的原会话草稿、文件和图片，不自动发送。Escape 逐层返回，恢复刷新后的触发按钮、插件详情与列表滚动，并保留筛选。

原版插件声明使用源包路径，已安装技能使用缓存路径。服务端按原版 path、完整 name、唯一 comparable name 顺序匹配，跨目录合并相同安装 path，排除外插件拥有者与歧义；浏览器仅取得安装技能的白名单元数据。部分扫描失败进入 skillsErrors，技能清单整体失败仍可查看插件元数据。未匹配行明确提示正文未加载，不开放源路径读取。

单技能开关复用原生 namespace name/path 选择器，一次写入。只有 HTTP 回执之后的强制技能刷新和新的插件详情合并读取均确认该技能，才解除操作锁；早到通知和旧详情不能提前确认，失败或结果未知提供只读刷新。关闭弹窗、离页或范围变化不自动重写。插件的管理员禁用与实际不可用继续限制技能操作；admin 安装来源本身不禁用，官方宿主或远端的父插件启停限制也不直接套用到单技能。

插件页未变上下文不再重建列表和图标节点，canTry 变化仍及时更新按钮。稳定 DOM 回归已确认该变化，未测量总体性能收益。

原版依据为本机 app-initial 的 C_r/T_r/E_r 合并、skills 的插件内 SkillCard，以及 skill-card 的原生写选择器与 Try。884 项全量自动测试通过；独立 Chrome 的 11 个主题均有通过证据，0 页面脚本错误，桌面、手机浅深主题共 8 张截图已查看。首轮 10/11，pending 离页夹具误等刻意持住的 POST；只修导航等待后定向补验通过，原始记录保留。共享详情在普通上下文更新时保留只读刷新按钮和键盘焦点，已加回归。

非零列表与详情滚动另行定向验证通过，13 组浏览器临时服务与目录均已独立确认回收。隔离工作台连接真实 Codex 后，8 个已展示插件中的 9 个声明技能全部匹配，9 份安装正文均 HTTP 200；仅只读发现与正文读取，真实配置写入和模型执行均为零，临时服务与数据已回收。浏览器启停使用隔离 fake native，未修改真实技能配置或用户已有会话。

未匹配技能的源正文预览、安装/卸载与授权继续补齐。共享服务尚未更新。

## 插件目录

第二十批全量 906 项自动测试通过，独立 Chrome 验收的 9 个主题均有通过证据。侧栏及命令面板进入浏览页，按本机原版提供页头、当前目录查找、已安装图标条与管理入口、推荐和目录网格；管理页通过“浏览目录”返回。来源筛选使用实际 marketplace 的 name 与 path/null，Public、Teams、Personal 和分类服务继续按真实后端能力接入。

目录读取复用 `plugin/list({cwds,forceRefetch:false})`，按原生首次位置保序；同 canonical identity 的已安装代表与现有库存一致，采用其状态、来源和操作 selector。推荐只引用清单实际条目，安装策略和 installed 独立读取。未安装详情通过新的只读入口从 fresh 清单精确选项，再验证 `plugin/read` 的身份及安装态；仅返回介绍、技能、应用、MCP、Hooks 和定时任务元数据。源路径和本地 artwork 保留在服务端，未安装声明不开放技能正文、图标、启停或 Try。已安装详情继续沿用原有路径及第十九批技能操作。

浏览与管理各自保留搜索、来源和滚动，当前视图和筛选进入 URL；旧 `view=plugins` 继续恢复已安装管理。完整成功读取后才确认来源移除，部分读取失败保留所选来源。普通刷新失败保留同范围旧目录，详情错误可单独重试。插件、技能在途写入继续一次执行，目录状态不能替代技能强制刷新与 joined 详情核对。

真实只读 HTTP 验证取得 4 个市场、190 个目录条目，其中 8 个已安装、182 个未安装，目录错误为零；已安装状态及完整 selector 与原库存一致。抽查 chrome、latex、linear 三个未安装详情均 HTTP 200，仅取得元数据。首次自设 10 秒探针超时，保留原始记录；采用服务默认的 30 秒期限后通过，生产期限未改。两次隔离服务和临时数据均已回收，真实配置写入、`skills/list` 调用及模型执行均为零。

原生远端搜索、完整账户目录与分类、远端 artwork、安装/卸载和应用授权继续补齐。共享服务尚未更新。

独立验收覆盖桌面、手机浅深主题的浏览及未安装详情，8 张目标图已逐张查看。非零滚动与焦点恢复、中文查找、迟到响应、重连、安装态变化及单次技能写入的跨视图核对均通过；16 组临时服务与目录已独立确认回收。原始 7 条夹具失败和截图保留，调整预期或等待后补验，生产代码保持冻结。隔离技能写 1 次，模型、其他写 RPC、外部请求及页面异常均为零。[完整报告](/tmp/agents-round20-independent-YJlFj1/final-report.md) 保留覆盖边界及请求归因。手机“10 更多”按钮内换行仍有排版改进空间。

为避开同树的手机访问修复，第20批移入独立交付树 `plugin-catalog`，保留原树的工作区与暂存内容。新树串行全量复验 906/906 通过；首次并发复验中的大图队列超时和通知分页等待失败原样保留，没有扩大生产超时或修改这些测试。

## 用户消息导航

第二十一批在对话左侧加入原版“钢琴键”导航：同轮已知的每条用户消息各占一项，当前可见范围保持标记，悬停预读与预览分别延迟 150 / 250 ms。短线、邻项波形、点击定位、已加载消息拖动扫选及 Alt ↑ / Alt ↓ 沿用原版交互；键盘定位保留输入草稿。至少四项、历史索引完整且左侧留白达到 48 CSS px 时显示导航条，窄屏仍可使用快捷键。

位置索引只读最多十页、每页一百个 notLoaded 回合。未加载回合按需读取尾部最多三十项和开头用户消息，HTTP 只返回文字摘要与附件说明；中间 Steer 在实际加载后进入导航。点击远处消息恢复目标周围最多九个连续回合，并沿目标回合小页读取到确切用户项，保留两端游标。较早窗口可双向翻页或返回最新；最新状态独立接收实时消息，跨未读活动的长回合保留原阅读范围，提供查看最新入口。

历史窗口保持已补齐的目标和活动顺序，快照只重放自身覆盖回合的实时事件；切会话、断线、逆序回执和过期游标会取消或隔离旧定位。阅读早期窗口保持最新内容未读。导航入口均为只读，不续接或执行目标会话。

本机原版依据为 [导航 UI 契约](/tmp/agents-message-rail-contract-xoFsOk/report.md) 和 [历史读取与消息控制链路](/tmp/agents-message-control-next-HgFbcC/handoff.md)。959 项全量自动测试通过，独立 Chrome 的七个主题均有通过证据，0 页面脚本错误；已查看桌面、手机浅深布局及最终桌面预览。浏览器发现的外框随定位滚动、静止悬停时预览换目标均已修复：定位只滚动对话容器，悬停或聚焦期间保留导航条位置，同时更新当前消息标记。

验收覆盖 132 轮、1,000 轮索引边界、同轮多次 Steer、超过六十项的目标、双向翻页、迟到回执、切会话和重连，另补验阈值、150 / 250 ms、受限 Markdown 与带草稿的 Alt 定位。47 px 留白夹具缺少实际 resize 通知，修正通知后定向通过，生产代码保持冻结。首轮失败和诊断保留；16 组临时服务与目录、30 个浏览器 context、两个 Chromium 主进程均已独立确认回收。

真实只读 HTTP 验证取得四轮位置索引、文字预览和四轮连续窗口，确切用户目标匹配成功。长回合定位按小页读取到目标，探针未记录消息正文；首次筛选把 notLoaded 状态排除，修正探针条件后通过，原始结果保留。两次隔离服务及临时数据已回收，resume、已读写入、模型执行和其他写 RPC 均为零。[探针结果](/tmp/agents-round21-native-HxsigK/result-2.json)。共享服务尚未更新。

## 思考、历史加载与 iPhone

第二十二批按汤少坤的实际反馈调整日常对话：重新设计 favicon，支持 Safari 添加到主屏幕；修正思考过程展示，去掉对话中的常驻“加载更早”按钮；侧栏移除自动“默认目录”，补齐项目整组置顶。

思考按原版分别合并 indexed summary/content，完成快照接管增量，界面只读摘要。运行卡展示去首标题后的正文，最长140px并跟随尾部；摘要完成、后续工具或助手输出开始或回合结束时收起。完成卡默认折叠，展开同样去首标题并限制140px，只有标题时无展开入口，没有摘要时隐藏。当前挂载经历运行到完成的卡片显示本次观察用时。第五十二批补齐完成事件即时折叠、完成时间恢复、动画与边缘渐隐，见[思考完成与恢复](#思考完成与恢复)。

历史在距离视口800px时预取远端数据，已缓存内容在64px边界切换显示窗口，具体改进见[历史预取与阅读位置](#历史预取与阅读位置)。顶部滚轮、触摸及键盘也可触发；优先读取本轮未加载活动和已缓存的隐藏项，再读取更早回合。短首屏自动补到可滚动范围，同一时间只保留一个加载；没有高度增长时暂停，用户滚动可恢复。快照与补页显式保留阅读锚点，切会话、返回最新和连接变化隔离旧响应。早期窗口支持向下连续阅读，失败停止自动重试并提供按钮；正常阅读没有加载按钮。最新状态和历史窗口继续分别接收和展示数据，每屏最多二十四轮、单轮六十项，长回合仍可“查看本轮最新活动”。

侧栏只将主动登记的目录作为项目；默认工作目录的既有会话进入“最近对话”，原会话目录和草稿继续保留。项目“⋯”及右键菜单提供置顶和取消，整组按置顶顺序进入顶部区域，普通项目区不再重复。偏好复用 `sidebar.json` 的串行原子保存及现有广播，跨页面与服务重启后保留；离线可用，失效目录可取消置顶，保存失败保留原值。原版的撤销与拖动排序继续列为差距。

品牌采用钴蓝渐变底和折面 A，提供 SVG favicon、32px PNG、180px Apple Touch Icon 及 192/512px manifest 图标。Safari 主屏幕以独立窗口打开，页面沿安全区和 VisualViewport 调整高度及位置，缩放时保留用户视图；桌面清除手机布局变量。触屏 Enter 换行，点击 ↑ 或 Ctrl/⌘ + Enter 发送；窄屏输入至少 16px，发送按钮 40×40，横屏及键盘弹出时侧栏可整页滚动。浏览器发现的输入聚焦滚走页头、紧凑高度下项目菜单不可达已修复。

同批修复“暂未支持的请求”：共享服务只读核实两条为 `codex_app.read_thread` / `list_threads` 的 `item/tool/call`，原生 activeFlags 为空，工作台此前误将内部宿主操作列入人工待办。服务端保留已有标题处理，其余宿主工具交还执行客户端，不创建审批；前端兼容过滤旧服务事件及快照，继续推进请求版本，防止旧快照覆盖真实审批。测试覆盖内部调用与真实审批/提问混合、迟到快照和不重复执行工具。

原版依据为本机 ASAR 的[思考与历史契约](/tmp/agents-reasoning-history-contract-HoO0gq/report.md)及[项目置顶追踪](/tmp/agents-project-pinning-XKVRSl/handoff.md)，第二十二批为普通只读追踪，未新增 REA Evidence。第五十一批已用REA重新核实并移植800px预取；第五十二批重新追踪思考组件与恢复条件。工作台复用原版摘要、折叠、140px内容上限、300ms动画及滚动渐隐；原版canonical岛屿与多缺口最近边界调度继续保留差异。原版resumeState正文门禁与Web只读恢复的对应关系见[思考完成与恢复](#思考完成与恢复)。手机适配参考 [Apple Web App 配置](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html)和 [WebKit 安全区说明](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)。历史采用显式锚点补偿并禁用浏览器滚动锚定，避免双重位移，参照 [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-anchor)。

990 项全量自动测试通过；首次全量中的十二项项目 UI 失败来自 VM 夹具缺少新历史状态，补齐夹具后通过，原始日志保留。内置 Chromium 实操通过思考运行/完成和长正文、项目置顶刷新恢复、四十六轮历史的锚点分页与失败单次重试、八十八项长回合多次越过挂载窗口、短首屏自动补页，以及 320×568 输入、390×380 侧栏/设置/文件和 1440×900 桌面暗色布局。原始观察和最终断言见 [浏览器记录](/tmp/agents-round22-mobile-3E0IJH/browser-checks.json)，全量结果见 [测试日志](/tmp/agents-round22-mobile-3E0IJH/full-tests-with-host-fix.log)。截图接口两次超时，本批无截图视觉签收；真实 Safari/WebKit、主屏幕安装、iPhone 软键盘及横屏触屏仍待真机确认。验收使用 fake Codex，未执行模型或修改真实会话，临时服务和数据已清理，浏览器视口已复原并关闭验收页。本次未更新共享 Node，运行边界见本页“当前运行状态”。

## 历史预取与阅读位置

第五十一批复现并修复四种异步分页的阅读回跳：请求等待期间继续滑动，旧实现会恢复请求开始时的位置。尾部历史、历史窗口双向分页及单轮活动均改为在回执后、变更DOM前捕获当前锚点。另修复真实浏览器发现的快速失败回底部：滚轮触发读取时，scroll事件可能尚未更新“跟随最新消息”，现在也按实时滚动距离确认是否离开底部。

远端记录在距离视口800px时提前读取，响应先进入现有状态缓存并保留挂载窗口；已缓存内容仍在64px边界切换，避免提前移除正在阅读的内容。等待期间已到边界则直接显示，仍在底部时保留跟随最新输出。单轮缺口按完整视口区间计算距离，支持视口上下800px；历史窗口向下也能预取更新记录。渲染和尺寸变化尝试预取，短首屏继续自动填充；没有可见高度增长时停止，用户继续滚动可恢复。单请求、失败暂停、游标前进及旧回执隔离继续有效，正常阅读没有加载按钮。

原版依据为 `local-conversation-thread-a5549d2fbc3c.js` 的aO/oO/sO/cO/uO/dO及历史加载组件，见[契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round51-history-ilyyO1/app-contract.md)。[REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round51-history-ilyyO1/native-evidence.json)为`ev_b23b39181907390a2960ad0fb4050ba2bd59339fd347644c3b54507ce49e27ed`：7份原样片段/成员，0解析失败，语义图coverage unknown、关系族partial；[原函数VM](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round51-history-ilyyO1/native-vm.json)单独验证距离、最近边界、单请求和手势门禁，失败排除以受控回调模拟，未运行原版React或RPC。工作台保留原有turn/items cursor和24轮/60项挂载，canonical岛屿与多缺口最近边界调度仍有差异。

1,466项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round51-history-ilyyO1/full-final.log)及98项历史定向测试通过。[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round51-history-ilyyO1/browser-checks.md)覆盖桌面、390×844和320×380：桌面、手机及长回合的受控延迟回执均保持原消息和0px偏移，缓存自动显示、失败单次重试、草稿及跨会话迟到页均确认。三张截图已查看，页面error为空；短屏导航与模型按钮高44px，输入框可见，无横向溢出。初轮快速失败发现的问题已修复并补验；长活动首次夹具持住超过30秒RPC时限，显式重试恢复，第二轮受控预取完整通过，原始观察保留。

浏览器仅连接fake native，执行、续接及配置写入均为零，临时服务、目录与页面已回收，视口已复位。本批静态前端已随main的`99493ae4`上线，本机与HTTPS返回的首页和app.mjs均与main逐字节一致；网页、daemon与桌面进程保持。Safari/WebKit、真机触屏、主屏幕、VoiceOver及实际软键盘仍待验收。

## 思考完成与恢复

此节保留第五十二批可展开思考正文组件的研究与交付历史；第六十二批已按普通all入口将思考改为[当前活动标题](#当前活动与思考标题)，原生完成时间和快照恢复处理继续复用。

第五十二批先复现两个错误：收到item/completed后，活动回合最后一项仍被当作运行思考；历史快照丢弃ThreadItemEntry.completedAtMs，刷新活动回合时将已完成摘要再次展开。前后端现保留并消费原生完成时间，包括有效值0，完成事件立即显示“已思考”并折叠；完成后空摘要立即隐藏。生产者未记录完成时间时沿用已有活动推断，后续摘要与迟到增量的保护继续有效。

原版依据为本机26.1013.40934的sites-end-resource-b11586198b69.js：pE（239947–243169）、_E、vE、gE及QT；import分别追至resumeState selector wk、去标题uZa、300ms过渡Cfn和扫光入口aZl，见[源码位置](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/source-spans.json)。[REA静态证据](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/native-evidence-complete.json)为ev_60bf1d9a535ede4dcd30df41755f1e263cfb6813dceb3c9c6596e87db0ce1672，10个原样片段、27,606字节，全部解析成功；片段依赖未完整绑定，语义coverage为unknown。[受控原函数实验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/native-vm.json)执行pE及正文助手，确认四种resume状态的运行正文条件、完成展开独立于resume状态，以及标题去除与未闭合标题隐藏。React hooks、JSX和布局测量受控，未操作原App运行界面。

原版运行正文在resumeState为空或resumed时可见，needs_resume/resuming时暂隐。Web打开历史采用完整只读快照及事件重放后再渲染，不因查看思考调用thread/resume；现有_recovering只用于抑制重复增量。本批修复这个流程中确实丢失的完成信息，保留Web只读恢复方式。

正文补齐300ms cubic-bezier(.19,1,.22,1)展开与淡入，折叠时同时使用aria-hidden和inert。运行标题采用600ms延迟、4秒周期的CSS扫光；原版还按视口与页面可见性调度计时，这部分尚未移植。原版滚动渐隐及扫光节奏由ASAR直接读取核实，未单独纳入上述10个REA片段。支持scroll timeline时按位置渐隐16px边缘，顶端与尾端分别保持可读；其他浏览器保留普通滚动。手机与触屏摘要按钮至少44px。减少动态效果时关闭过渡和扫光，本批仅核对CSS规则，未模拟该系统偏好。Safari26的滚动动画支持见[WebKit说明](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)，真机效果待验收。

1,470项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/full.log)通过，修复前失败日志保留。[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round52-reasoning-j02Hbh/browser-checks.md)覆盖1280×720、390×844、320×380，确认即时折叠、展开、滚动首尾渐隐、停止、历史空摘要和刷新已完成思考；切会话保留草稿。17次DOM观察无横向溢出与原始content，页面error日志为空，桌面、手机运行/完成及短屏深色截图已查看。fixture的实时complete事件未写回其历史源，手机切回后的思考状态不作为持久恢复证据；完成时间恢复由独立restored历史及刷新验证。审计确认执行、续接及配置写RPC为零，临时实例、目录与页面已回收，视口复位。正式Node已从main的42f60d03更新为PID281683，新增快照字段和静态前端均已上线；Safari/WebKit真机、主屏幕、VoiceOver与软键盘仍待验收。

## 手机导航焦点

第四十四批修复实际复现的两个问题：390×844 下，导航关闭后 Tab 会进入屏幕外 x=-63 的关闭按钮；导航打开后焦点留在主页面，Tab 会进入遮罩后的终端按钮。

手机导航关闭时使用 visibility 与 inert 移出键盘及辅助交互范围；打开时聚焦关闭按钮，背景内容设为 inert，Tab 和 Shift+Tab 在导航内循环。关闭按钮、遮罩、Escape 和 Ctrl/⌘+B 都恢复原入口焦点，草稿保留。项目、会话及活动的 popover 挂载到当前导航弹层中；嵌套原生设置对话框先处理自身 Escape，返回后继续使用导航。技能页的导航入口、关闭后的页面状态及尺寸切换沿用已有断点，切到桌面时清除手机弹层状态。短屏幕内允许焦点自动滚入可见区域。

原版依据为 `app-shared-61271c39e3c5.js` 的 `Mx` FocusScope 与 `AS` DialogContent：循环 Tab、打开聚焦、关闭恢复及暂停下层焦点约束。完整 [REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round44-navigation-RPfYo5/original-evidence.json) 为 `ev_64291ef1d67f9e3c5f942d058ba69668130723bc1b4f5b9f855b4320b2ff500b`；两份原样片段、0 解析失败，inventory graph 完整，semantic graph unknown/各族 partial。未执行原版代码，未验证原版 iPhone 运行；工作台按 [W3C 模态弹层规范](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)将上述语义适配到现有手机导航节点。

1,400 项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round44-navigation-RPfYo5/full-tests-after.log)通过。首次全量为1,399通过、1项既有进程测试失败：读取刚退出进程的 `/proc/PID/stat` 返回 ESRCH。测试辅助函数已按进程不存在处理，定向验证通过并单独提交。桌面、390×844、320×380 Chromium 实操覆盖正反 Tab 边界、关闭方式、项目/会话/活动菜单、嵌套设置 Escape、技能页导航与返回、文件面板、尺寸切换及草稿；短屏幕的重连按钮位于340–368px，关闭按钮位于21–65px，均在380px视口内，无横向溢出。两张稳定截图已查看，页面error日志为空；协议审计的回合启动、Steer、interrupt 和 resume 均为零。

首次文件面板关闭定位同时匹配遮罩和关闭按钮，收窄到文件面板后通过。尺寸切换后的首次即时读取发生在重绘前，稳定后重新核实；首次短屏截图同样滞后，已补稳定截图，保留原始观察。[证据目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round44-navigation-RPfYo5/)保存在主题工作树的忽略目录中。静态前端随 main 交付，网页 Node 保持运行；Safari/WebKit 真机、VoiceOver、主屏幕安装和真实软键盘仍待验证。

## 发送结果待确认

第二十三批处理回执丢失后的重复提交：普通发送、Steer、Queue 和执行计划共用每会话待确认状态。请求在途或结果未知时，暂停该对话的新发送、执行计划及队列立即发送；停止、其他对话和队列编辑删除继续可用。合法成功回执、同会话精确匹配的原生 `userMessage.clientId` 或排队项 `clientUserMessageId` 可以确认提交。空历史、回合完成和空队列均保留待确认。页面不自动重发写请求。

sessionStorage 仅保存会话与消息标识、发送路径及 Steer 的预期回合，不另存正文、图片或文件路径。刷新把在途请求恢复为待确认；确认后只清理原页面捕获的那份草稿和附件。刷新恢复的记录没有旧页面清理回调，当前草稿与附件继续保留。原生消息先于 HTTP 回执到达时立即确认，迟到的失败回执不会恢复旧限制。

`GET /api/threads/:id/submission` 验证交互式主会话后，按每页五项只读遍历全会话原生记录，只返回消息标识、确认状态、匹配标识和游标。归档历史也可核对，连接变化使当前读取失效；未 materialize 的历史保持待确认。Queue 先核对排队项，未命中再查历史。每次最多六页，可手动继续；读到末尾或读取失败后，下次从最新记录重新查找。新接口不续接会话、不标记已读、不请求模型。

后端校验新回合的 `turn.id`、Steer 的预期 `turnId` 及 Queue 的标识和输入回执。原生已接受后的本地回执处理失败也返回结果未知；排队项 Steer 回执不完整时保留排队项。原版依据为本机 App 的 `J3t/Y3t/Z3t/X3t` 提交与核对链路，详见[消息控制交接](/tmp/agents-message-control-next-HgFbcC/handoff.md)和[输入框回执契约](/tmp/agents-composer-receipt-contract-leS94J/report.md)，关联已有 REA Evidence `ev_93061887530ebd3cab4a19c9d0805816d84833c4ac6f4554971085063580be98`。本批复用既有拆解证据并补充只读片段追踪，未新增 REA Evidence。关联标识用于查找已接受记录，原生协议未承诺相同 ID 重试去重。

1,019 项全量自动测试通过，覆盖三个发送入口、回执缺失及错回合、原生先确认、旧连接迟到、长历史续查、归档与只读边界、计划绕过和草稿归属。首次 UI 范围运行的十一项失败来自 VM 夹具未接提交跟踪器及不完整的成功回执，补齐后 149/149 通过；新增断连测试的预期改为接口实际的连接变化 409，十四项后端定向测试通过，原始日志保留。

内置 Chromium 实操覆盖桌面待确认、队列/计划禁用、空记录保持限制、其他会话发送、九页历史核对、原生先确认，以及 390×844 下刷新恢复与新草稿保留。提示和输入框保持在视口内，无横向溢出。文件引用新增的人工流程遇到隔离夹具缺少 `fuzzyFileSearch`，本批附件归属由既有快照测试及刷新恢复测试覆盖，未标为浏览器通过。手机核对初次点击被文件面板覆盖，关闭后按两次有界读取确认成功。截图和真机 Safari/WebKit 未验收。

真实 Codex 的隔离只读验证同时取得 unknown 和 accepted，九页精确匹配原生用户记录，未记录正文；审计方法仅包含初始化及只读查询。证据见[测试日志](/tmp/agents-round23-send-2lxh1p/full-tests.log)、[浏览器记录](/tmp/agents-round23-send-2lxh1p/browser-checks.json)和[真实只读探针](/tmp/agents-round23-send-2lxh1p/native-probe.json)。验收没有请求真实模型或修改真实会话；临时服务与数据已回收，浏览器视口复原、验收页关闭。后续发送方式和明确拒绝恢复见下一节。

## 发送方式偏好与明确拒绝后的恢复

第二十四批将“排队 / 立即补充”接入既有浏览器偏好。初始值为 queue，旧 interrupt 值迁移为 steer；切会话、空闲后再次运行、刷新和其他工作台标签页保持选择。

普通补充和排队项的行内立即发送共用明确拒绝恢复：只有原生 -32600 的精确 no-active 文案或 `data.codexErrorInfo.activeTurnNotSteerable.turnKind='compact'` 进入对应分支。inactive 后重新核实归档、运行态及最新回合，保持原连接并最多启动一次；原文字、图片、文件上下文、消息标识及会话模式沿用原发送。已有队列项先核对输入和标识仍与原快照相同，再用原生 queue/start 消费原项。

压缩中的新消息回到原生队列，页面显示“正在压缩上下文，消息已排队”；已有排队项保留并显示说明，暂停队列继续遵循原生状态。超时、断连、不完整回执及其他明确错误保持原有失败或待确认流程。补充的 HTTP 回执丢失时先查队列，再查已执行历史，覆盖转排队和转新回合两种结果；刷新恢复仍只保存关联标识。内部 RPC data 用于精确分类，HTTP 错误继续只返回已允许字段。

原版依据为本机 App 的 followUpQueueMode、SteerTurnInactiveError、wun 和 Ldn 链路，见[已有消息控制证据](/tmp/agents-message-control-next-HgFbcC/handoff.md)。本批复用既有 REA Evidence `ev_93061887530ebd3cab4a19c9d0805816d84833c4ac6f4554971085063580be98` 与已注明来源的只读 ASAR 片段，未生成新 REA Evidence。

1,042 项全量自动测试通过。原有 321 项相关回归及新增后的 89 项定向测试均通过，覆盖附件和模式保持、归档与活动通知、外部队列编辑、连接中断、错回合与畸形回执、内部 data 隔离，以及待确认恢复。内置 Chromium 的九个主题覆盖桌面发送、切会话、跨标签页、刷新、390×844 下压缩排队及丢失回执、新草稿保留和 320×640 输入布局。9 次隔离写 RPC 均按原标识或原队列项完成，禁止的额外写为零，未请求真实模型或修改真实会话。

截图接口再次超时，本批没有截图视觉验收，真机 Safari/WebKit、主屏幕安装和软键盘仍待确认。首次在视口复原后立即点击目标会话时进入了另一会话，随后依据新 DOM 重新定位并完成目标流程；该次偏移原因未确认，原观察保留。[全量日志](/tmp/agents-round24-send-ENgRmy/full-tests.log)、[浏览器记录](/tmp/agents-round24-send-ENgRmy/browser-checks.json)及[隔离资源回收](/tmp/agents-round24-send-ENgRmy/cleanup.json)保留范围和证据。共享 Node 尚未更新；两种 Resume、消息编辑、队列暂停呈现及 active-ID 重定向继续对齐。

## 中断任务与暂停队列的继续

第二十五批补齐两个原版入口。最新回合 interrupted 或原版规定的临时 transport/model 失败、会话空闲且输入区为空时，同一发送位显示 Play“继续任务”；quota、billing 等失败沿用原版资格排除。有文字、图片或文件草稿时继续发送新消息，空 Enter 不会续跑。原生 turn/start 使用 input:[] 与 turnTrigger=resume_interrupted_task，保留模式、模型、推理强度和已有宿主上下文；请求期间新草稿、附件、切会话及刷新均保留。

最新回合 interrupted 且队列非空时显示“因你中断，队列已暂停 / 继续”，手机按钮至少高 44px。暂停从最新回合推导，未增加原生 paused 字段。继续取显示的首项与完整原输入，续接 transport 前后重新核实空闲状态和同一首项快照，再调用 thread/queue/start 消费原项。外部编辑、重排、替换或开始运行时拒绝，并刷新显示队列；其余排队项和独立 composer 草稿保留。

原版来源包括 primary 成员的 a6e/S9e、footer、Udt，以及 initial 成员的 JTn/pln 和 queue resume 链路；本批复用既有 REA Evidence 并补普通只读 ASAR 追踪，未生成新 REA Evidence。[来源说明](/tmp/agents-round25-resume-OrubXQ/app-contract.md)及[精确片段](/tmp/agents-round25-resume-OrubXQ/app-source-excerpts.json)记录成员、偏移和适配。

原生二进制 0.163.0-alpha.10.2 在隔离 CODEX_HOME、工作目录和本地模拟 Responses provider 下实测：empty turn/start 成功返回 turn ID，传 clientUserMessageId 也不产生 userMessage；thread/items/list 只包含最初非空输入。因此空继续不套用普通用户消息确认，Web 在 Node 内存按 thread/client ID 保存已校验的成功 turn ID，复用只读 submission?kind=resume 核对 HTTP 丢失回执。不同标签页的成功记录并存。原生超时、断连或畸形回执没有成功凭证，以及 Node 重启丢失内存回执时，继续保持待确认并暂停新发送；不会以出现任意新回合解除限制。队列继续仍通过原生用户消息 client ID 确认。[原生实验](/tmp/agents-round25-resume-OrubXQ/native-probe.json)。

1,064 项全量自动测试通过，覆盖回合和归档变化、冷会话复核、首项输入和顺序变化、不同 client 的回执保留、并发锁、错误资格、未知结果、刷新和草稿。内置 Chromium 实操覆盖桌面空 Resume、空 Enter、plan 模式、明确拒绝、HTTP 丢失回执只读确认，以及实际 390px 的未知结果刷新、跨会话隔离、暂停队列、外部队列编辑拒绝、继续在途新草稿和有效回执跨刷新确认。实际 320×640 稳定后无横向溢出，队列与输入区位于屏幕内，两页页面脚本错误均为空。9 次隔离执行写按每次测试动作各写一次，禁止的额外写为空；外部编辑场景没有 queue/start，两个成功队列均保留第二项。

原始验收修正保留：跨 realm 数组比较改为内容比较；新 tab 首次“390px”实际为 1280，后续显式确认实际 390；900ms 夹具在放行前已原生超时，45s 夹具补验有效回执；320px 首次组合断言未记录当时边界，稳定后复验通过，首次原因未确定。[全量测试](/tmp/agents-round25-resume-OrubXQ/full-tests.log)、[浏览器记录](/tmp/agents-round25-resume-OrubXQ/browser-checks.json)及[RPC 审计](/tmp/agents-round25-resume-OrubXQ/rpc-audit.json)保留细节。截图接口超时，本批无截图视觉签收；真机 Safari/WebKit、主屏幕安装及软键盘仍待确认。两套隔离服务与数据已回收，浏览器视口复原、验收页关闭；未请求真实模型、未修改真实用户会话，未更新共享 Node。

## 外部会话的队列同步

2026-10-25，补齐电脑端修改队列后网页没有更新的问题。原版 App 26.1013.40934 的 `.vite/build/src-DsLVGakC.js` 通过版本 2 的 `thread-queued-followups-changed` 广播队列变化，`main-CLu1A25j.js` 添加 `hostId`；Webview 的 `app-initial-a68277f60b93.js` 监听 `thread/queue/changed`，将读取期间的后续通知合并，完成后再读一次。

工作台将本机桌面广播转为同名 SSE 通知，仅转发已登记或打开会话的 ID，随后读取原生共享队列。桌面广播中的序列化 composer 内容不进入网页。回合开始、结束也触发队列读取；会话快照加载期间收到的通知延后处理，切会话取消旧读取并忽略迟到结果。刷新保留已展开的分页范围。

外部会话缺少本连接的实时事件，复用现有 2.5 秒定时器核对队列。运行中继续读取历史，空闲时只读队列；页面隐藏、归档、断线或打开管理页时暂停定时器。草稿与原有“待核对”流程保持。

1,553 项全量测试通过，覆盖真实隔离 IPC socket 到 SSE 再读队列、并发通知合并、加载期间通知、外部空闲核对、分页与跨会话迟到结果。Browser 隔离页面在 1280×720 和 390×844 验证外部增删、清空及空闲时新增均能自动更新，输入草稿保留，无横向溢出，页面 error 日志为空。[手机尺寸截图](/tmp/agents-queue-sync-verified.png)已查看；fake RPC 审计仅有读取和初始化，没有发送、续接或队列写入。测试页面、视口及隔离服务已回收。

原版依据为安装包定点源码。大 bundle 的 REA 分析遇到 worker 内存限制，图不完整；本次没有运行原版桌面操作，也没有在 iPhone Safari 真机验收。正式网页 Node PID370970 本次未重启：刷新即可取得前端核对与通知处理，新增桌面广播桥接在后续更新网页 Node 后启用。

## 队列主输入框编辑

第二十六批移除旧编辑弹窗，按原版将待发消息从队列取回主输入框。保留此前文字、图片和文件草稿；Undo 恢复原生完整输入及原队列位置，再恢复此前草稿。连续取回形成可逐项撤销的编辑记录，发送后回到前一条编辑，正文相同的消息也保留正确草稿。运行中编辑强制 Queue，完成后恢复全局 Queue / Steer 偏好；不透明原生上下文原样保留，只有这些上下文的消息也可提交。复杂或多段富文本仍需在 Codex App 中编辑。

取回时核对原消息 ID、client ID 和完整输入，读取全部分页保存相邻项与索引；原生 delete 成功后才回填。取回期间输入或会话变化时补偿恢复队列并保留新草稿；撤销在途的新输入不会被迟到回执覆盖。恢复只调用 queue/add，不续接会话，避免启动冷会话已有队列；按 next / previous / index 恢复顺序，失败只报告顺序未确认，不重复 add。图片 detail 等原生字段和 Web 不能编辑的上下文沿用原值。

每会话编辑关联ID与原输入保存在Node内存，终态释放原输入。页面刷新保存草稿文字、文件和关联元数据，当前输入框图片按[图片草稿刷新恢复](#图片草稿刷新恢复)保存；编辑链暂存的此前图片已由[第五十九批](#队列编辑图片草稿恢复)接入同一存储。刷新先恢复图片，再只读核对编辑资格；网络失败或错标识回执继续禁用发送，并保留手动核对入口。未知恢复和提交可按精确client ID查询原生队列或逐页用户历史；未知删除、未出现的记录及Node重启丢失回执继续保持限制。编辑提交同时关联现有submissions，刷新后精确确认仍能清理对应编辑，其他消息不会解除限制。

原版来自 `app-primary` 的 alt / olt（UTF-16 1212160 起）与 composer 强制 Queue 分支（1390500 起），以及 `app-initial` 的 remove / restore / editPosition（3155000 起）和 CQs beginEdit / restoreEdit（8998700 起）。本批实际运行 REA 6.7.0，两个选中成员分析成功，Evidence ID `ev_8d137c4ca9a6d007e034d7dbb32649ce8f763b804cde679c93144458e3ef3078`；过滤输出未保留完整 Evidence 和图，不能作为全包分析。其余 16,352 个文件未分析，未执行原版代码；另以普通 ASAR 读取保存[定点片段](/tmp/agents-round26-queue-edit-3DzDkx/app-source-excerpts.json)和[契约说明](/tmp/agents-round26-queue-edit-3DzDkx/app-contract.md)。原版全局 Undo / Redo、30 分钟过期与动画未移植，当前为每会话编辑链的显式撤销。

1,093 项[全量测试](/tmp/agents-round26-queue-edit-3DzDkx/full-tests-release.log)通过，覆盖原位置和外部插入、完整上下文、分页历史确认、不确定回执、刷新、嵌套编辑、同文草稿、跨会话及旧服务门禁；另一页面完成撤销时保留本页的新草稿。内置 Chromium 实操覆盖主输入框附件回填、逐项撤销、发送后位置与偏好恢复、HTTP 发送及撤销回执丢失、原生未知取回、新输入补偿、实际 390px 与 320px 布局及刷新恢复；三页脚本错误为空。[原始浏览器记录](/tmp/agents-round26-queue-edit-3DzDkx/browser-checks-final.json)保留不存在的测试选择器错误、截图超时及同文脚本过早输入触发补偿后的分步复验，未将这些初次观察算作通过。两套 fake 协议验收未请求真实模型或修改真实会话，原始 RPC 与资源回收记录在同目录；共享 Node 未更新。

后续第二十八批补独立已发消息编辑，第二十九批补队列拖动，第三十八批接通队列删除的应用撤销，第三十九批接通编辑的30分钟全局Undo/Redo。原生条件写之外的并发窗口保留。活动回合ID重定向见下节；Safari/WebKit、主屏幕安装及真实软键盘尚未验收。

## 队列删除与应用撤销

第三十八批删除待发消息后显示撤销入口，恢复后可重做；每次确认转换重新计算60秒。多次删除形成操作顺序，新操作使旧Redo分支失效，必要时先返回原会话。命令面板提供撤销/重做，输入框外支持Ctrl/⌘+Z、Ctrl/⌘+Shift+Z及Windows/Linux的Ctrl+Y。浏览器输入框与终端保留自身编辑历史，手机操作按钮为44×44。

服务端复用原生queue list/delete/add/reorder和已有位置恢复，保存完整input、client ID、原位置及相邻项。快照只留在内存，60秒到期和Node关闭时释放；回执不含正文。原生不透明上下文和多段富文本可原样恢复，主输入框草稿始终独立。操作标识和revision防止迟到重放；Redo重新核对恢复后的原生ID和完整输入，已被发送、替换或更改的消息保留当前状态。

未知删除不依据队列缺项推断成功，提供只读核对；未知恢复通过精确client ID和input的队列证据或已接受历史确认。恢复成功后的排序失败单独报告，重复请求不再添加。未确认的新操作暂缓Redo，超时后使旧Redo分支失效；明确拒绝则保留旧分支。底层协议仍没有把内容比较与delete合为条件写，保留已有原生并发窗口。

原版依据见[契约](/tmp/agents-round38-queue-undo-95YlTt/app-contract.md)、[提取位置](/tmp/agents-round38-queue-undo-95YlTt/extraction.json)及[完整REA Evidence](/tmp/agents-round38-queue-undo-95YlTt/evidence.json)。`app-initial`的rwt/cwt/yh、composer路由及命令定义，和`app-primary`的olt共6个原样JS片段，12,939bytes、3,693AST节点、0解析失败。Evidence为`ev_e84154e85333ef9ee095acd2b739ccf49e29ddbc8c503edb8b9879faf8644142`；只做静态片段分析，未运行原版App。

1,332项[最终全量测试](/tmp/agents-round38-queue-undo-95YlTt/full-tests-final.log)通过，最后加强一项纯测试后33项[控制器回归](/tmp/agents-round38-queue-undo-95YlTt/controller-regressions-final.log)通过；去掉重复同步和未使用参数后，202项[相关回归](/tmp/agents-round38-queue-undo-95YlTt/final-sync-regressions.log)通过。[浏览器记录](/tmp/agents-round38-queue-undo-95YlTt/browser-checks.md)覆盖桌面Undo/Redo、Ctrl+Z/Ctrl+Y、命令面板、跨会话草稿、迟到HTTP回执、未知原生回执，以及390×844和320×380触控布局；页面错误为空。审计为9次delete、5次add及4次恢复排序，额外turn/start与turn/steer为零。仅使用fake原生服务，验收页面、视口、进程及临时工作目录已回收；原日志保留一次既有后代停止测试超时及成功复验。

本批交付时共享Node未更新，缺少queueUndoSupported时继续普通删除；刷新页面清空前端操作历史，Node重启释放快照。编辑动作已由第三十九批接入，输入框文字与应用历史衔接见第四十批，其他应用操作继续补齐。本批无截图视觉签收，Safari/WebKit真机、主屏幕与软键盘仍待验收。

## 编辑动作的应用撤销

第三十九批复用现有queueEdits与应用操作历史，将取回编辑、显式撤销和全局Undo/Redo关联到同一动作。原版`app-primary`的olt使用`expiresAfterMs:dlt`，`dlt=18e5`；`app-initial`的cwt/mwt在每次转换后重新计时。工作台对应保留30分钟，Undo恢复原生完整input、相邻位置和取回前草稿，Redo核对恢复后的队列ID、client ID和完整input后再次取回。连续编辑、跨会话导航、命令面板与输入框外快捷键复用已有入口，文字输入自身的撤销保持原行为。

每次确认递增revision，过期动作停止全局转换；仍在进行的编辑保留原输入，可继续使用显式“撤销编辑”。30分钟后仅释放已恢复、等待Redo的快照，提交与Node关闭释放对应原输入。取回在途先登记pending，明确失败恢复旧Redo分支；成功的新动作使旧分支失效。未知原生删除只读核对，不从队列缺项推断成功；顶部核对在编辑pending时可用，发送继续禁用。等待Redo期间输入或会话变化时补偿恢复原项，并从全局历史移除失效动作，保留后来的草稿。

原版四段代码已重新提取并做REA静态分析：4/4解析成功、6,668bytes、1,747AST节点、0解析失败。Evidence ID为`ev_418ccaa4e165e1f64e66ee99838cca59834de974f738103403c2a70b0894dcb8`，来源位置与完整结果位于[本批证据目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round39-4y1564)。本次只分析选定片段，原版bootstrap未执行，跨bundle引用按已定位代码解释。

1,347/1,347项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round39-4y1564/full-tests-final.log)通过，覆盖到期、revision、外部替换、原生/HTTP未知结果、嵌套编辑、跨会话及草稿隔离。前两次全量均在既有大量子任务停止用例因50ms测试预算失败；恢复该用例常规1秒预算后，18项停止回归和默认并行全量通过，单个故意丢失回执仍保留。

重启前已完成桌面取回/恢复、Ctrl+Y、跨会话Undo、命令面板、文字Ctrl+Z、显式Undo及手机交互；原临时日志已清理。重启后[重新验收记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round39-4y1564/browser-checks.md)确认HTTP迟到Redo补偿、两个会话草稿及失效按钮清理，390×844顶部只读核对和发送保护，以及320×380整块输入区滚动后输入框与44px发送按钮同时完整可见、root宽320。原先短屏composer可被压到24px，现保留输入区本体高度并滚动整个容器。审计为4次delete、3次add及3次reorder，核对未产生额外写入，turn/start与turn/steer为零。390px截图已查看，页面error日志为空；首次同名核对按钮选择器歧义已改为定位顶部按钮后复验。

本批需要queueEditHistorySupported，旧服务保留既有显式编辑恢复。前端全局历史保存在页面内存，刷新清空；活动编辑的关联ID与非图片草稿继续沿用原刷新恢复链。输入框的文字与应用撤销已在第四十批衔接；原生条件写、其他应用动作及Safari真机、主屏幕与真实软键盘继续对齐。

## 会话改名的应用撤销

第五十三批复用现有标题接口和应用操作历史，将有原名且名称变化的改名接入Undo/Redo。顶部提示、命令面板、输入框外快捷键及文字历史耗尽后的路由共用原入口；每次确认后重新计时60秒。连续改名逐项恢复，跨对话Undo返回操作发生位置并保留两份草稿。无原名或同名确认仍写入标题，沿用原版的不登记历史规则。

原版为本机26.1013.40934的`webview/assets/app-initial-a68277f60b93.js`：I$o为UTF-16 7879629–7882513、min为2560194–2562740、yh为1622713–1623215、rwt为1617154–1617785，均为end-exclusive；默认kwt=6e4。I$o普通改名分支以`thread-title:local:<conversationId>`串行登记perform/undo/redo，每次`setThreadTitle`要求`requireAcknowledgement:true`并刷新metadata。静态片段及位置见[本批证据目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round53-undo-LZLIEm)。

REA Evidence为`ev_3032944b42f40073de0c66df5aa343b0a363d989d197f9219f28104b43af5ce0`，四个JS片段、6,563bytes、1,954 AST节点、0解析失败，图中435项未知，覆盖为partial/unknown；[摘要](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round53-undo-LZLIEm/native-summary.json)与完整结果分开保存。另以受控VM执行原样I$o，确认一次登记、perform/undo/redo三次带确认写入、同名与无原名不增加登记，见[native-vm.json](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round53-undo-LZLIEm/native-vm.json)。VM依赖以stub替代，原App界面与真实标题RPC未执行。原版的profile特殊分支未覆盖。

本批同时核实已发编辑min的直接回退再提交链路；选定入口未发现应用Undo登记，因此修正此前把“已发消息全局撤销”列成确定待办的表述。此结论限于所追踪链路，其他入口继续按原版证据决定。命令栈复用现有actionHistory，新增成功动作使旧Redo失效、失败保留旧分支的行为参考[Qt QUndoStack](https://doc.qt.io/qt-6/qundostack.html)。

初次提交先登记pending，明确失败移除动作并保留弹窗与旧Redo。HTTP丢失或不完整回执转unknown，暂禁同一会话重复改名；核对仅GET现有会话快照，标题匹配后启用对应Undo/Redo。再次写入使用原标题接口，运行中仍可改名。历史存当前页面内存，刷新清空；实际标题与原有草稿继续持久保存。没有新增后台API或数据文件。

1,478项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round53-undo-LZLIEm/tests.log)通过，覆盖连续改名、失败分支、pending、防重、未知回执及60秒重新计时。[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round53-undo-LZLIEm/browser-checks.md)覆盖1280×720、390×844、320×380，确认跨对话草稿、命令面板、快捷键、文字优先及改名/置顶/队列混合顺序；21次DOM观察，页面error为空。发现手机改名按钮36px后改为至少44px，输入框高44px、字号16px，短屏完整可操作，无横向溢出；最终四张截图已查看。

隔离审计为23次改名HTTP（一次明确拒绝）、22次原生标题写入、两次队列删除和两次恢复；Undo核对期间新增两次GET、原生写入增量为零。执行、立即补充、续接及配置写均为零，未修改真实会话或请求模型。fixture、数据和页面已回收，视口复位。仅修改静态前端，正式Node继续运行；Safari真机、主屏幕及真实软键盘仍待验收。

## 输入框文字与应用撤销

第四十批沿用原版composer与应用历史的路由顺序：有文字时先尝试编辑器Undo，耗尽后尝试应用Undo；空白时有应用动作就直接撤销。Redo先尝试文字历史，即使输入框为空，耗尽后才处理应用Redo。主输入框支持Ctrl/⌘+Z、Ctrl/⌘+Shift+Z及Windows/Linux的Ctrl+Y；命令面板和直接操作按钮继续处理应用动作。

文字历史按draftId隔离，连续相邻同类输入500ms内合组，保留100组及对应选区、方向和滚动位置。粘贴、替换、剪切、换行分别成组，中文composition保留为一个动作。成功发送、队列取回/恢复和技能预填建立新基线；明确发送失败及迟到成功期间的新草稿保留本地历史。草稿仍按已有机制刷新恢复，文字Undo/Redo仅保存在当前页面内存。

原版来源为`app-initial-a68277f60b93.js`：oVi/sVi/cVi路由UTF-16 5350089–5350384、vlo/ylo应用路由7112679–7112965、HYt焦点分类2070798–2071041，hasText的trim规则13136336–13136547，均为end-exclusive。REA 6.7.0对三个原样JS片段分析完成，Evidence ID为`ev_7179a00dc2144388491d097040225dc4a3ad1947684abefb433fc4179bec4e52`，完整结果及片段保存在[本批证据目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round40-Kd5BMy/original-evidence.json)；hasText另存为txt，未纳入三个JS分析。此次为定点静态分析，未执行原版。

工作台继续使用textarea，以纯文字历史适配原版编辑器路由。[MDN execCommand](https://developer.mozilla.org/en-US/docs/Web/API/Document/execCommand)与[ProseMirror history实现](https://github.com/ProseMirror/prosemirror-history/blob/master/src/history.ts)作为浏览器行为及编辑历史的参考。浏览器实测发现原生Undo可跨textarea，搜索框历史耗尽还会反向命中composer，因此主输入框自行保存历史并拦截来自其他焦点的原生history事件。不可取消事件由浏览器完成后重建基线。完整富文本、批注及原生编辑器其余历史语义仍有差异。

1,368项[最终全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round40-Kd5BMy/full-tests-verified.log)通过；旧通知用例改为等待实际thread/items/list请求后再检查静默，已单独提交。覆盖文字分组、选区、中文组合事件、发送成功/失败及迟到回执、跨会话、程序基线和浏览器焦点边界。[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round40-Kd5BMy/browser-checks.md)覆盖文字与队列的Undo/Redo顺序、完整上下文、跨对话和搜索隔离；390×844及320×380无横向溢出，短屏输入框与44×44发送按钮同时完整显示。手机截图已查看，页面error日志为空。审计为6次队列删除、5次恢复添加、5次恢复排序，turn/start与turn/steer为零，仅操作fake Codex。

本批仅修改前端，静态文件随main更新，原网页PID66851保持运行。验收页、视口、fixture进程和临时数据目录已回收，任务工作树保留以继续开发。Safari/WebKit真机、主屏幕和真实软键盘仍待验收；其他应用动作的Undo/Redo继续补齐。

## 项目与对话置顶的应用撤销

第四十一批复用原有置顶存储与应用操作历史。项目及对话置顶、取消置顶均支持Undo/Redo、命令面板和现有快捷键，每次确认后重新计时60秒。撤销取消置顶恢复此前相邻位置，原相邻项已移除时放到末尾；串行原子写保留其他对象的新置顶，并继续广播和持久保存。跨会话操作返回原导航位置，两个会话的草稿各自保留。

原版来源为`app-initial-a68277f60b93.js`：项目h3的UTF-16位置10719056–10719506、对话YZ为7875037–7875676、生命周期yh为1622713–1623215、自定义section恢复RXi为5540513–5540754，均为end-exclusive；默认kwt=6e4。四个原样片段的REA分析完成，Evidence为`ev_13eda5de49b16447cdae941423479e23478ccc82bfe2483b12d52acc48105364`，完整结果见[原始证据](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round41-sidebar-QbvZfr/original-evidence.json)与[来源位置](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round41-sidebar-QbvZfr/source-spans.json)。仅做定点静态分析，未执行原版。

原版项目Undo写回整个此前的项目置顶数组；Web保存相邻项来恢复位置，保留其他浏览器刚新增的置顶。对话沿用原版next-thread位置语义。工作台尚无自定义section对象，本批没有新增。置顶仍为工作台偏好，未写入原生App置顶配置。

初次请求先登记pending，明确失败移除动作并保留旧Redo；成功的新动作清除旧Redo。回执丢失或不完整时显示“核对结果”，暂时禁用同一对象的菜单；核对只读取侧栏，不重新提交pin。明确写入成功但侧栏刷新失败时保留已确认历史。Codex离线时已有本地侧栏操作仍可用。前端历史仅存当前页面，刷新清空，置顶数据继续保留；旧服务缺少sidebarHistorySupported时保留普通置顶。

1,379项[最终全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round41-sidebar-QbvZfr/full-tests-final.log)通过，包含原位置、并发持久写、重启、离线、失败保留Redo、混合动作、跨会话和60秒重新计时。首次全量12项旧VM依赖失败已补齐后复验。[浏览器验收](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round41-sidebar-QbvZfr/browser-checks.md)确认项目原顺序、跨会话草稿、文字及队列混合撤销顺序、未知结果只读恢复、跨页广播和刷新持久化。390×844及320×380无横向溢出，项目/对话菜单、导航收起与顶部按钮扩大到44px；两张手机截图已查看，页面error日志为空。最终全量后的改动仅为这些CSS，已按实际视口复验。

第一组有20次pin HTTP（含直接断socket后浏览器的一次透明重试）、3次队列删除与3次恢复；第二组用502模拟未知结果，3次pin之外无原生写入，核对未重复提交。两组turn/start与turn/steer均为零，未请求真实模型或修改用户会话。验收页、视口、两个fixture进程及临时数据已回收；证据保存在任务工作树。Safari/WebKit真机、主屏幕安装和真实软键盘仍待验收。

## 活动回合切换后的补充

2026-10-26，第七十八批修复桌面会话立即补充时的`Cannot read properties of undefined (reading 'cwd')`：原版Dun在发送原生请求前读取restoreMessage.cwd和context.workspaceRoots，工作台此前漏传该恢复对象。现补齐消息标识、正文、cwd、prompt、workspaceRoots与图片恢复信息，原生UserInput保持原样。原版Dun预发送段的隔离VM精确复现旧错误，补齐参数后返回活动回合；传输与会话使用替身，未运行真实模型。REA证据`ev_e5262e47d5dad03f62b5cdf2bd68df86b70ff6865011b1cd68b7923b25aca16b`和测试见[本批记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round78-composer-GIVxY2/browser-checks.md)。代码已加载到正式后端735be13c；保留原队列和待核对状态，未替用户重发。

第二十七批沿用原版 A9t / Dun：原生明确拒绝并给出当前活动回合 ID 后，使用原消息标识、正文、文件和图片重定向一次；主输入框和排队项共用此链路。原版支持两种 mismatch 文案，本机隔离原生验证确认实际错误码为 -32600。第二次 mismatch 作为明确失败保留草稿，第二次 no-active 或 compact 沿用既有恢复；超时、断连和不完整回执继续保留待确认。

浏览器只接受关联原回合及精确 clientUserMessageId 的重定向回执，确认后保留发送期间的新草稿，并读取所选对话的现有快照。切走后保留当前会话。原队列项重定向前及确认删除前均核对完整输入和标识，其他客户端编辑或移除时停止后续写；结果未知时保留原项。本批 Stop 沿用指定目标；第三十一批另为用户 Stop 补齐原版单次重定向，原 interrupt 接口继续保留指定目标语义。

原版来源为本机 initial 成员的 A9t（UTF-16 2444830 起）、Dun（2707214–2710896）及 kun（2711009–2711184），[精确片段](/tmp/agents-round27-steer-e2SSyg/app-source-excerpts.json)与[契约](/tmp/agents-round27-steer-e2SSyg/app-contract.md)保留来源和适配。完整 ASAR 的选中成员分析耗尽 REA worker heap，[原始 Evidence](/tmp/agents-round27-steer-e2SSyg/rea-evidence.json)保留该限制；随后原样提取三个函数做 REA 定点分析，1 个文件、1,021 个 AST 节点、0 解析失败，[片段 Evidence](/tmp/agents-round27-steer-e2SSyg/rea-fragments.json)为 `ev_77f3e4132e96fd27b05a1ffb00dd6cd574bebe269f1ac7a4abc8752747684016`。片段分析与普通只读提取分别记录，跨成员调用和原版运行行为仍未验证。[原生隔离实验](/tmp/agents-round27-steer-e2SSyg/native-probe.json)使用独立目录及本地模拟 Responses provider，确认同一消息标识只出现一条原生用户消息；未请求真实模型或修改真实用户会话。

1,128 项[全量测试](/tmp/agents-round27-steer-e2SSyg/full-tests.log)通过。Chromium 实操覆盖桌面带文件补充、新草稿、连续 mismatch、回执丢失与刷新、错关联回执、原队列完整上下文及实际 390px / 320px；[RPC 审计](/tmp/agents-round27-steer-e2SSyg/rpc-audit-final.json)核实 15 次 Steer 调用、消息标识和原输入保持、每次最多重定向一次，以及队列确认后的单次删除。手机后续发送直接使用刷新后的当前 ID。

[浏览器记录](/tmp/agents-round27-steer-e2SSyg/browser-checks.json)保留两次断言修订：刷新后的待确认文案与初次不同；模拟服务未推送新 item 通知，后续消息通过刷新及原生审计确认。初始 fixture 缺少文件搜索，修正重启后完成文件流程；1200ms 延迟 fixture 覆盖了未知回执下的新草稿保护。首次断言未列为通过。本批未做截图，Safari/WebKit、主屏幕安装及真实软键盘仍待验收；隔离进程和数据已回收，页面已关闭、视口已复原，共享 Node 未更新。

## 已发送消息的原位编辑

第二十八批：最近一条独立发送的用户消息提供编辑图标，正文在原气泡中替换为编辑器，附件继续显示；取消或 Escape 恢复原消息。主输入框草稿独立保存。运行中关闭编辑入口，提交前在原生历史中重新核实目标、最新用户消息、归档和运行态，冷会话续接后再核实一次。

提交沿用原版 `thread/revert` 与 `edit_user_message`，先回退目标回合及其后的空继续，再用新正文和原生完整 UserInput 启动回合。只替换第一个 text，保留工作台文件引用包装、图片 detail/fileId 和其他上下文。回退只改变对话历史；磁盘文件沿用原生语义。历史变化通知与快照中的进程代次/回退序号清理旧回合、阅读窗口和导航，空历史同样处理；普通读取继续合并历史。

明确的启动拒绝保留原输入和 client ID，只提供启动重试，不再回退；新前缀出现时阻止重试。可明确结束编辑并保留回退结果。超时、断连、内部错误和畸形回执仅只读核对，刷新保存编辑正文与关联标识，原始完整输入只保留在 Node 内存。Node 重启后只有精确原生用户消息记录能确认提交，未确认时继续暂停该对话的新发送。切走和迟到回执保留当前选择及新草稿。

原版依据为 `user-message` 的 Ct、`local-conversation-turn` 的最近用户回合门禁与 `app-initial` 的 min。普通 ASAR 提取、[REA Evidence](/tmp/agents-round28-message-edit-5fAkRx/rea-user-message.json)和[契约](/tmp/agents-round28-message-edit-5fAkRx/app-contract.md)分别记录；Evidence 为 `ev_a8ebee58e671dc4df96e609c62235776dc7c210b5883f093a68eaab9254b436d`，1 个成员、9,587 AST 节点、136 findings、0 解析失败，其他成员和 App 运行行为不在该 Evidence 范围。[隔离原生实验](/tmp/agents-round28-message-edit-5fAkRx/native-probe.json)使用本地模拟 provider，核实空前缀、完整图片输入、回退通知及 edit trigger。原生 revert 会中断活动回合，因此 App/工作台执行前的运行态检查必须保留。首次原生实验的错误预期和图片正规化断言修订均保留。

1,157 项[全量测试](/tmp/agents-round28-message-edit-5fAkRx/full-tests-release.log)通过。Chromium 实操覆盖桌面取消、完整附件、旧回答移除、主草稿、HTTP 回执丢失、失败刷新/重试、跨会话迟到回执，以及实际 390px/320px。手机首次缩窄后发送按钮被固定输入区覆盖，已补挂载与视口变化后的滚动定位，并避免未变重绘移动表单；修复后首次点击和连续编辑通过。[浏览器记录](/tmp/agents-round28-message-edit-5fAkRx/browser-checks.md)保留发现、过渡帧读数及截图超时；[RPC 审计](/tmp/agents-round28-message-edit-5fAkRx/rpc-audit-final.json)核实 7 次回退、8 次启动，额外启动为同标识明确失败重试。临时服务、数据和页面已回收，未请求真实模型或修改真实会话，共享 Node 未更新。

第二十八批当时仅覆盖有 text 输入的最近独立用户消息；含 Steer 回合的开头消息编辑已由[第四十七批](#含补充回合的消息编辑)补齐。富文本/批注、纯图片无 text 输入及旧历史格式继续使用原生编辑。原版完整权限/附加上下文准备及 Safari/WebKit 真机、主屏幕和软键盘仍待对齐；已发编辑的应用撤销范围由[第五十三批](#会话改名的应用撤销)重新按入口证据界定。第二十八批没有截图视觉签收。队列拖动见[对应章节](#队列拖动排序)。

## 消息编辑发送规则与短屏布局

第四十五批复用主输入框的发送策略，编辑消息遵循 Enter、Ctrl/⌘+Enter 和智能多行偏好，编辑器打开后的设置变化立即生效；智能模式读取编辑正文。触屏 Enter 换行，中文组合输入和已消费的按键事件不会触发提交。独立主草稿保留，原有回退、附件、回执与失败恢复流程继续沿用。

手机短屏编辑时，原先独立 composer 挤占对话高度，发送按钮实际被覆盖。现为活动编辑保留高度，整个表单放得下时滚入表单，放不下时定位操作行；输入后重新定位。沿用已有 flex 滚动区与 scrollIntoView，参考 [MDN 滚动定位](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView)。

原版 `user-message-58a6f09045c4.js` 的 Ct 读取 composerEnterBehavior，传给编辑器并在 layout effect 更新 enterBehavior；app-initial 的 min、U3t 同时保留供后续核实多用户输入回合。普通 ASAR 原样提取与 REA 静态分析分别保留在[契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round45-edit-enter-pnmX56/app-contract.md)。[Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round45-edit-enter-pnmX56/original-evidence.json) 为 `ev_fc52b092abe89a5c7c4e0d632635397018da9e3e986dc6ae34e804a90590dc56`，3个片段、3,646 AST节点、0解析失败、0 findings；graph coverage partial、semantic graph unknown。外部依赖未完整包含，未执行原版或观察原版手机运行。Steer 编辑资格保持原限制。

1,402项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round45-edit-enter-pnmX56/full-tests-release.log)通过。Chromium 实操覆盖偏好即时切换、智能模式正文隔离、换行/取消/发送及刷新恢复；390×844、320×380和320×300下编辑正文与44px按钮均可见。最终用直接坐标点击发送，DOM与[RPC审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round45-edit-enter-pnmX56/browser-audit-final.json)确认7次回退、7次编辑启动，主草稿保留；另1次Stop用于复现短屏。错误日志为空，最终截图已查看。

[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round45-edit-enter-pnmX56/browser-checks.md)保留首次坐标未发现遮挡、只定位按钮导致正文裁切、导航因排序变化选错会话及最终修正。隔离服务、临时根和验收页已清理，视口已恢复；没有调用真实模型或修改真实会话。本批仅更新静态前端，无需重启正式 Node。Safari真机、VoiceOver、主屏幕安装和实际软键盘仍待验收。

## 发送快捷键与触屏判断

第四十六批修复默认“Enter发送”时Ctrl/⌘+Enter被忽略的问题。主输入框和消息编辑器共用的策略现在在三种发送偏好下都接受明确的Ctrl/⌘+Enter，Shift、Alt和组合输入边界保留。触屏判断沿用原版：非Windows粗指针设备Enter换行，Windows沿用发送偏好；响应式尺寸规则保持原样。

原版app-initial的nUu包含Mod-Enter处理器，rUu判断触屏，aVu处理默认模式中的富文本代码块退出。普通ASAR原样抽取与[REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round46-steer-edit-XL2k1X/keyboard-evidence.json)分别记录。Evidence `ev_3b61030b3dd80d49d84867a7e1d376fe86fec0dce9ff3145b13e25de59079dce`覆盖3个片段、4,304 AST节点、0解析失败和0 findings；graph coverage partial、semantic graph unknown，依赖未完整包含。另用实际原样按键回调及rUu做受控隔离实验，8组普通文本偏好/指针组合各提交一次，7组平台/指针输入符合原版判断。[契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round46-steer-edit-XL2k1X/app-contract.md)区分静态分析、隔离函数执行及其环境限制；没有运行原版App或原生键盘分发。

最终1,403项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round46-steer-edit-XL2k1X/full-tests-final.log)通过。Chromium实操覆盖默认偏好下两种输入框的Ctrl/Meta提交、Shift/Alt边界、多行正文和独立草稿；390×844及最终320×380无横向溢出，编辑正文和44px按钮可见。最终错误日志为空，[RPC审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round46-steer-edit-XL2k1X/browser-audit.json)确认2次普通发送、4次编辑回退及启动，没有停止、Steer、排队或重复提交。

[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round46-steer-edit-XL2k1X/browser-checks.md)保留首次读页超时后复用同一页面的恢复过程。隔离服务、目录及验收页已回收，视口已恢复。本批未调用真实模型或修改真实用户会话；静态前端随main更新，正式Node保持运行。Safari、Windows触屏硬件、真实触屏、VoiceOver、主屏幕及软键盘仍待验收，本批无新截图。

第四十六批当时保留含Steer回合的编辑门禁；不同呈现分支及其回调绑定的[调查记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round46-steer-edit-XL2k1X/steer-investigation.md)继续保留。开头输入与呈现分支的对应已由下述第四十七批补足。

## 含补充回合的消息编辑

第四十七批扩展最近一个含用户输入的已结束回合：即使中途有多条Steer，也可编辑开头用户消息。开头由最早的非contextCompaction项确定，必须是userMessage；Steer消息本身以及没有开头输入的Resume回合不提供入口。后端跨页检查完整回合，后续已有新用户输入时拒绝回退，续接后仍重新核实。

重新发送沿用整轮回退语义：移除该轮的旧回答和补充消息，再以修改后的开头正文及其原始完整UserInput启动。Steer附件不混入开头输入，原开头图片、skill等上下文保持，主输入框独立草稿保留。新增steeredMessageEditingSupported能力字段，旧后台仍按原独立消息范围提供编辑。明确失败重试复用同输入与同消息标识，仅再次启动；结果未知继续只读核对。

原版 `app-initial` 的U3t从最早非contextCompaction用户项建立turn.params.input，min替换首个text并执行thread/revert及edit_user_message启动。普通时间线Fc将编辑回调传给开头userItems；统一时间线CD区分开头与中途输入，pD在开头块保留input和回调，在具体补充item上清空input并去掉编辑回调。eD、YE、XE与cA记录呈现分支，Aeon/transcript分支保持原范围。[原版契约](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/app-contract.md)保留来源及限制。

[REA Evidence](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/native-evidence.json)为 `ev_497852b691cb1a622ce5350aca5ad06c2c4cf1e46ac7d076a1a5eae74e5b64e9`，14个原样片段、67,435字节、20,828 AST节点、0解析失败。graph coverage complete仅针对抽取目录；外部依赖不完整，semantic graph unknown，关系族均为partial。一个低置信finding把enable_mcp_apps配置读取识别为网络endpoint候选，接收者的网络语义未建立。REA未执行目标。另用原样U3t、TD、CD、pD和min做[受控VM实验](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/native-probe.json)，显式替换权限、时间、文本处理、呈现及请求接收器等依赖，验证原输入保持、Steer分离及整轮回退；原版App完整运行和原生UI不在该实验范围。

最终1,409/1,409项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/full-tests-final.log)通过。定向35项覆盖多条补充、跨页开头、原附件与Steer附件隔离、Resume边界、新用户输入、明确失败重试、旧服务门禁及重试后同步。浏览器实操发现第一次启动明确失败、重试成功后页面未立即显示新消息；编辑控制器现于accepted结果再次同步历史，修复后重新完成全量验证。

[Chromium实操](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/browser-checks.md)覆盖桌面、390×844和320×380，确认开头原图及独立草稿保持、旧补充和回答整轮移除、失败后只读正文与同输入重试、无开头Resume没有编辑按钮。短屏textarea高82px，发送按钮高44px且中心命中自身，无横向溢出，最终error日志为空。两组[首轮审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/browser-audit-first.json)及[最终审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/browser-audit-final.json)合计5次回退、7次启动，其中2次为明确拒绝后的重试，没有Steer、interrupt或queue写入。全部使用fake native，未调用真实模型或修改真实用户对话；临时服务、目录及验收页已回收，视口已复位。

代码以5c119839提交、8dfa75f8合入本地main；[正式服务更新](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round47-steer-edit-Fees7e/service-update.json)完成，Node PID183410，新能力已启用。富文本/批注、纯图片无正文、完整权限上下文继续对齐；已发编辑的应用撤销范围由[第五十三批](#会话改名的应用撤销)重新按入口证据界定。Safari真机、真实触屏、主屏幕和实际软键盘仍待验收。

## 队列拖动排序

第二十九批沿用原版行首把手与 6px 启动距离，以垂直 transform 预览位置，松手后提交完整原生消息 ID 顺序；正文和附件不进入排序请求。整组已加载、至少两条且均为可排队状态时启用。分页不完整、读取失败、发送待确认或操作在途时暂停整组排序。保留上下按钮，把手支持方向键，并通过状态区播报位置。手机把手为 44×44，只有可用把手拦截触摸平移，其余区域及禁用把手保留纵向滚动。

队列刷新、切换对话、连接/执行条件变化、Escape、失焦、视口变化或 pointercancel 均取消捕获和预览；收到外部队列更新后不提交旧顺序。容器边缘自动滚动，取消和结束后停止。排序后读取原生状态；失败或结果未知保留错误和明确核对入口，独立 composer 草稿继续保留。手机实操发现刷新会缩回首屏五项，现按已展开页数重新读取，后续排序与原生更新保留已加载范围。

原版来源为 `queued-message-list` 的 ze、Ue、Ke。复用此前四成员 [REA Evidence](/tmp/agents-message-parity-eeG3Jy/evidence.json)，本批普通 ASAR 读取再次核实把手、整组资格和 arrayMove；[契约](/tmp/agents-round29-queue-drag-SXBUVq/app-contract.md)区分了静态分析和原版运行观察。触屏取消与捕获参考 [MDN Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)。

1,175 项[全量测试](/tmp/agents-round29-queue-drag-SXBUVq/full-tests-final.log)通过，115 项定向测试包含手势阈值、取消、边缘滚动、完整分页、失败恢复和附件保留。Chromium 实操覆盖桌面拖动/键盘、390×844 长队列、320×640 失败及丢失回执、独立草稿、外部更新取消；无横向溢出，两次 error logs 为空。[浏览器记录](/tmp/agents-round29-queue-drag-SXBUVq/browser-checks.md)保留分页问题、夹具修订与截图超时。

[RPC 审计](/tmp/agents-round29-queue-drag-SXBUVq/rpc-audit-final.json)共八次 reorder，丢失 HTTP 回执场景有两次相同顺序请求。最小页面一次 fetch 同样收到两次 POST，定位为应用调用之下的传输重放；完整顺序替换保持幂等，页面不自动重试写入，队列项及上下文均保留。原生接口没有条件版本，跨客户端并发窗口继续保留。执行、添加、删除及编辑 RPC 为零；隔离服务、数据和页面已回收，未请求真实模型或修改真实会话。共享 Node 未更新，Safari/WebKit、主屏幕与软键盘仍待验收，本批无截图视觉签收。

## 停止当前任务

第三十批沿用原版两次 Esc：首次确认保留两秒，第二次停止，长按不触发；点击停止按钮直接提交。审批、终端、消息编辑、提及菜单、文件面板及其他 Escape 边界先处理自身操作；切换会话/项目、失焦和隐藏页面撤销确认。停止位使用方形图标，确认显示 Esc，在途显示 spinner，手机为 44×44。

停止在途按会话限制该会话的新发送、继续、队列操作、审批回答与消息编辑，其他会话可继续发送。成功回执可以先于原生终止事件到达，页面立即将指定的仍运行回合标为 interrupted；已经终止的回合和新活动回合保留原状态。切走再返回同一会话时也更新重新加载的目标视图。草稿、文件图片与原生队列保留，队列重新显示暂停头。

停止结果未知时只读核对所选会话；读取失败后保留“核对停止结果”，核对成功后按实际状态恢复入口。目标仍运行时可明确再次停止，页面不自动重复写入；明确拒绝只刷新相应会话。其他会话不接收迟到停止错误或自动读取。停止待确认记录保存在当前页面内存，未新增刷新恢复能力。

基准为本机 `/usr/lib/chatgpt/resources/app.asar` 的 `app-primary-f5ea123a0407.js` 与 `app-initial-a68277f60b93.js`，包括 r$e/a$e、nut/rut/sut、p9e、M9t/N9t 和更广停止链路入口。[普通原样提取](/tmp/agents-round30-stop-xXNlcW/extraction.json)、[契约](/tmp/agents-round30-stop-xXNlcW/app-contract.md)与 [REA Evidence](/tmp/agents-round30-stop-xXNlcW/evidence.json)分别保留；Evidence 为 `ev_e81fd886953ef651f4d46cd35e5736013f2818be9db76443e19b76b52b1d5bd7`。REA 只分析两组原样函数片段，外部依赖与完整应用在范围之外，未运行原版桌面 UI。

[原生隔离实验](/tmp/agents-round30-stop-xXNlcW/native-probe.json)使用独立 CODEX_HOME、目录和本机模拟 Responses provider，二进制为 `0.163.0-alpha.10.2`。中断成功回执先于 idle/interrupted 通知；对已停回合重复中断在七秒探针截止内未回执；新回合运行时发送旧 turnId 得到明确 mismatch，随后读取新回合仍在运行。两个有效回合均已中断，独立进程与目录已清理。

1,184 项[全量测试](/tmp/agents-round30-stop-xXNlcW/full-tests-final.log)通过。Chromium 实操覆盖桌面两次 Esc、停止在途跨会话、明确拒绝、迟到回执、390px 文件面板边界与 44px 按钮、320px 未知结果及失败后只读核对，保留草稿和队列且无横向溢出。浏览器发现并修复队列提示覆盖 Esc 及 SVG 隐藏问题；最后发现的旧同步失败 notice 已修复并由新增回归覆盖，未再跑浏览器。

[浏览器记录](/tmp/agents-round30-stop-xXNlcW/browser-checks.md)保留首次未知结果夹具仍返回 HTTP 200 的错误及第二组 502 修订。两组审计共六次指定目标 turn/interrupt，核对前后均无新增执行或队列修改 RPC，见 [第一组](/tmp/agents-round30-stop-xXNlcW/rpc-audit.json)与[第二组](/tmp/agents-round30-stop-xXNlcW/rpc-audit-second.json)。未请求真实模型或修改真实用户会话，隔离服务、数据及页面已回收，视口已复原。共享 Node 保持运行。

第三十批继续使用指定回合的 turn/interrupt；下批扩展的活动目标暂停及后代清理见下一节。截图此前超时，本批无截图视觉签收；Safari/WebKit 真机、主屏幕和真实软键盘仍待验收。

## 活动目标与后台子任务的停止

第三十一批把用户 Stop 与精确回合 interrupt 分开。支持 taskStopSupported 的服务使用新 stop 接口：读取活动目标并尝试暂停，等待预算沿用原版 500ms；即使暂停失败也继续中断父回合，回执保留未确认说明。读取最新回合后，已经结束时清理后台终端并保留完成状态。原生明确 active-ID mismatch 最多重定向一次，未知结果不重发；原 interrupt 接口仍只操作指定回合。

父请求成功或失败后，均在原连接后台清理后代。同根在途清理去重，先处理已知活动后代，再按 ancestorThreadId 翻页发现各层未归档及归档后代。已知后代中断后暂停活动目标，两回合之间则清理终端并暂停目标；新发现后代仅中断其当前回合，沿用原版链路。单个失败不拦其他后代，尝试写入后不因未知回执重复写，不续接子任务。

目标快照和通知使用独立 cursor，避免回合分页覆盖新目标。两回合间目标 active 时仍显示 Stop、支持两次 Esc，隐藏 Resume。草稿、附件和队列保留。未知结果同时核对回合与目标；目标读取失败保留核对入口与提交限制。成功中断后目标仍未确认时也保留该入口；确认目标仍 active 后可明确再次停止，核对本身不重复写入。待确认记录仍只在当前页面内存。

原版依据是 app-initial 的 interruptConversation / interruptConversationSelf、R9t / z9t 和 Pun。[原样提取说明](/tmp/agents-round31-task-stop-AXTe37/extraction.json)、[契约](/tmp/agents-round31-task-stop-AXTe37/app-contract.md)及 [REA Evidence](/tmp/agents-round31-task-stop-AXTe37/evidence.json)分别记录。Evidence 为 `ev_97688c90ea7333c0cde788c0f1b96d023532345badb2f559191617b7944b4a00`，三组片段、1,269 AST 节点、0 解析失败；manager 仅加惰性 class 外壳，方法正文不变。外部依赖、完整 App 和原版桌面 UI 未执行。

[隔离原生实验](/tmp/agents-round31-task-stop-AXTe37/native-probe.json)使用独立 CODEX_HOME、工作目录及本机模拟 provider，确认目标暂停后回合仍 inProgress，中断后为 interrupted 且目标保持 paused，空闲后台终端清理成功。本机 thread/stop 返回 -32600 unknown variant。没有创建原生子 Agent；后代行为以 fake 协议与工作台实操覆盖，未请求真实模型或修改用户会话。

1,208 项[最终全量测试](/tmp/agents-round31-task-stop-AXTe37/full-tests-final-review.log)通过。Chromium 覆盖桌面父/子/孙停止及无关回合保留、390px 两回合间目标与部分失败、320px 回执未知和目标读取失败后的只读恢复，草稿与队列保持、无横向溢出，Stop 实测 44×44。审查补出的“成功中断后目标读取失败丢失核对入口”先由测试复现，再修复并在第二组 320px 页面验收；最终已知子任务目标暂停补充由定向和全量覆盖，未再执行浏览器。

[浏览器记录](/tmp/agents-round31-task-stop-AXTe37/browser-checks.md)保留工具视口操作修正、验证范围和回收结果。两组 RPC 审计合计五次目标暂停尝试、六次回合中断、一次后台终端清理；其中两次目标暂停明确拒绝，核对没有新增停止写入。隔离服务、目录与页面均已回收，视口已恢复，页面错误日志为空。共享 Node 当时未重启；后续 Node REPL 清理和目标管理见下文；耐久远程宿主属于本阶段非目标。本批无截图视觉签收，Safari/WebKit 真机、主屏幕安装及真实软键盘仍待验收。

## Node REPL 执行清理

第四十三批沿用原版宿主的 `node_repl/active_execs` 协议。用户 Stop 在原生中断前启动该回合的清理，明确 active-ID mismatch 时也清理实际回合，父请求继续独立返回。精确 interrupt 及后代在原生请求结束后等待清理；明确 no-active 或 mismatch 时保留精确接口原有拒绝，不扩大停止目标。清理失败或十秒超时记服务日志，原中断回执保持原义。

只读取当前连接 initialize 提供的 `codexHome`，缺失时跳过。匹配 sessionId 与 turnId 后，先通过 Linux `ps` 确认 kernelPid 确实属于记录中的 nodeReplPid；确认后按深度清理内核子进程，最后清理内核，保留 REPL 宿主。失配、无效记录按原版移除 stale 文件，符号链接和其他回合的有效记录保留。进程枚举、发信号或删记录失败分别保留未确认状态，取消后停止后续信号。这段能力属于宿主文件与进程协议。

原版依据为安装包的 M9t、F9t 与 kQ/jQ/NQ，三组原样片段及偏移保存于[本批目录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round43-stop-suKkaQ/app-contract.md)。REA Evidence `ev_ab6a036955fb50d74f5c4af8bed404f153a87eac112cd7827d67c127a2d3ac31`：三份 JavaScript 解析成功，0 解析失败；inventory graph 完整，semantic graph 总体 unknown、各族 partial。分析未执行原版代码，完整跨模块调用及原版 UI 运行仍在范围之外。

1,400 项[全量测试](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round43-stop-suKkaQ/full-tests.log)通过，其中 39 项停止定向测试覆盖真实进程树、归属失配、精确回合、重定向、失败、取消和十秒预算。Chromium 页面在桌面、390×844、320×380 各点击一次 Stop；[原生 fake 审计](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round43-stop-suKkaQ/browser-audit.json)确认恰好三次中断，三个内核及子进程结束，REPL 宿主和第四组无关执行继续运行，四组队列保留。手机停止按钮实测 44×44，无横向溢出，跨会话草稿保持，页面错误日志为空。

[浏览器记录](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round43-stop-suKkaQ/browser-checks.md)保留首次离屏导航定位修订及截图重新获取的说明；最终手机截图已查看。隔离服务、目录和自建进程已回收，浏览器恢复默认尺寸并关闭测试页。验证没有请求真实模型或清理真实用户进程。Safari 真机、主屏幕安装与真实软键盘仍待验收。

正式网页已从 main 的 `f8376b97` 更新到 Node PID127363，使用既有 restart.lock。更新前 managed daemon 没有加载会话或子进程，网页没有待处理请求、子进程或后端连接；Tailscale 有一条本机 HTTPS 空闲连接，Node 后端无连接。原环境、三个登记文件、配置和置顶分别比较保持一致，HTTPS 首页200、八个模型及原生已读状态正常；daemon PID109775、桌面 PID2998 的进程生命周期保持。[更新结果](/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/plugin-catalog/tmp/agents-round43-stop-suKkaQ/runtime-update.json)记录实际运行来源和检查范围。

## 目标状态与暂停继续

第三十二批在 composer 上方显示已有目标的状态、正文和 tokens。active 提供暂停；paused、blocked、usageLimited 提供继续；budgetLimited 与 complete 展示状态。目标长正文省略并保留 title，手机隐藏用量，按钮为 44×44。

暂停通过原生 thread/goal/set 设置 paused，当前回合继续完成；继续沿用 thread/resume 准备原会话设置，再将原目标设为 active，由 Codex 自动继续执行。工作台没有额外发送用户输入、启动回合或消费队列。完整 Stop 保留上一批的目标暂停、回合中断与后代清理。

提交携带用户看到的目标 objective、createdAt 和 status，续接前后核对同一目标；正常用量更新不拦截，目标替换或状态冲突返回 409。已应用的状态只读返回，避免重复写入。回执与通知沿用独立目标 cursor；状态通知先到时，发送中文案仍保持原操作方向。

操作在途按会话暂缓新发送、Resume、计划执行、队列、消息编辑与审批回答；发送中暂缓 Stop，未知结果允许已有 Stop。待确认记录保存在当前标签页 sessionStorage，刷新恢复为 unknown。“核对目标状态”只读获取，读取失败保留限制、草稿与入口；迟到失败和回执留在原会话，旧核对成功或失败均保留之后开始的新目标提交。

原版依据为 app-initial 的 `_3t`、`atn` / `otn`、`KUi` 和 app-primary 的 `BQe`、`UQe` 等组件。[提取位置](/tmp/agents-round32-goals-RRP8eS/extraction.json)、[原版契约](/tmp/agents-round32-goals-RRP8eS/app-contract.md)及 [REA Evidence](/tmp/agents-round32-goals-RRP8eS/evidence.json)分别记录。Evidence 为 `ev_5cba04db62c5bd1e77400d59882c824ba8158edac8cc46248ad6e03075709acb`，六组原样片段共 13,601 bytes、4,445 AST 节点、0 解析失败；外部依赖、完整 App 和原版桌面 UI 未执行。

[隔离原生实验](/tmp/agents-round32-goals-RRP8eS/native-probe.json)使用独立 CODEX_HOME、工作目录和本机模拟 provider，确认暂停后当前回合仍 inProgress，中断后恢复 active 会由原生自动建立新回合。两次模型请求均由本机 mock 处理；实验已暂停目标、中断自己的回合并清理进程与目录。

1,226 项[最终全量测试](/tmp/agents-round32-goals-RRP8eS/full-tests-commit.log)通过。[浏览器验收](/tmp/agents-round32-goals-RRP8eS/browser-checks.md)覆盖桌面暂停/继续、390px 触控与长目标、320px 完成与预算状态、未知回执及刷新后的只读恢复、事件先到与跨会话迟到失败。七次目标写入，额外 turn/start、turn/interrupt 和队列写入均为零，八组队列保持。最后补出的审批表单提交限制与旧核对保留新操作均由 69 项定向及最终全量覆盖，未再操作浏览器。

隔离服务、目录和页面已回收，视口已恢复，页面错误日志为空。视口从 320px 恢复桌面后首次会话点击偏移，依据新 DOM 重新定位后完成流程，原观察保留。截图接口超时，Safari/WebKit 真机、主屏幕安装与软键盘仍待验收。共享 Node 未重启，新增接口需要更新服务，旧服务禁用目标操作。目标创建、正文编辑与清除见第三十三批；原版恢复确认弹窗和完整时间用量继续补齐。

## 目标创建、编辑与清除

第三十三批在 composer 增加目标模式与 `/goal`，已有目标替换使用紧凑确认。新对话先建立原生 thread，切默认模式并设置 active 目标，由 Codex 自动执行；工作台不额外发送普通消息或启动回合。点击目标行打开右侧目标页签，与真文件共用现有面板，普通消息和文件阅读位置保留。

编辑器提供更新时间、还原和保存；Enter 换行，Ctrl/⌘+S 保存，trim 非空且不同才提交，保存后设为 active。清除按钮直接移除目标，不续接、中断当前回合或消费队列。正文超过 4,000 Unicode code points 时写入原版 attachments/UUID/goal-objective.md，原生仅保存原版指引文本；打开编辑器时按需读取完整正文。读取复用已有本地资源限制，明确拒绝清理本次新文件，未知回执保留供原生使用。

结果未知按会话限制重复提交，sessionStorage 保存 pending 和编辑稿，刷新后只读核对。确认成功只清匹配的原始提交稿，保留后来输入与其他会话。外部目标变化保留本地稿并禁用旧保存，点击目标行仍保留未保存内容，需明确重新载入。原版会关闭被外部替换的目标页签；Web 当前保留冲突提示和重新载入入口。原生无目标 CAS，最后核对与写入之间仍遵循上游并发语义。

原版依据为 app-initial 的目标设置/文件处理、app-primary 的提交/确认/页签，以及 thread-goal-side-panel-content。[提取位置](/tmp/agents-round33-goals-a9cX3a/extraction.json)、[原版契约](/tmp/agents-round33-goals-a9cX3a/app-contract.md)和 [REA Evidence](/tmp/agents-round33-goals-a9cX3a/evidence.json)分别记录。Evidence 为 ev_74548a8a46f1f2954e9444b184ae8ddc57a2b2e0adccebcce7fa762e39308514，八组原样片段、27,319 bytes、8,329 AST 节点、0 解析失败；外部依赖、完整 App 与原版桌面 UI 未执行。

[隔离原生实验](/tmp/agents-round33-goals-a9cX3a/native-probe.json)使用独立 CODEX_HOME、目录和本机模拟 Responses provider，确认 thread/settings/update 接受 default mode、空 thread 目标自动开回合、编辑保持 createdAt、clear 保留当前回合、重复 clear 及 4,000 code point 边界。一次模型请求由本机 mock 处理，实验目标、回合、进程和目录已清理。

1,247 项[最终全量测试](/tmp/agents-round33-goals-a9cX3a/full-tests-final-review.log)通过。[浏览器验收](/tmp/agents-round33-goals-a9cX3a/browser-checks.md)覆盖创建、取消/确认替换、编辑/清除、真文件页签、完整长正文、未知回执刷新恢复、外部更新、明确拒绝、Revert 与跨会话迟到失败。320×640 和 390×380 无横向溢出，关闭/还原/保存均至少高 44px。最终长目标文件准备期间的冲突检查、资源读取复用、重开保留脏稿及完成态关闭由自动测试覆盖，未再运行浏览器。六组原生队列保留；七次 goal/set（含拒绝）、一次 clear 之外，turn/start、interrupt 和 queue 写入均为零。

隔离服务、目录和页面已回收，视口已恢复，页面 error 日志为空。附件搜索的可选浏览器补验遇到 fixture 未实现 fuzzyFileSearch，未选入附件或提交，附件门禁仅由 UI 单元测试覆盖。截图接口的既有超时仍保留，本批无截图视觉签收；Safari/WebKit 真机、主屏幕与软键盘尚未验收。共享 Node 未重启，新增接口需服务更新。第三十四批继续补目标附件与合成消息，并核实原版页签刷新行为；完整富文本及原版恢复确认入口继续补齐。

## 目标附件与本页消息

第三十四批目标模式复用现有图片和项目文件入口，支持纯图片、纯文件以及文字带附件。服务端沿用实际 thread cwd、图片字节/格式/数量校验及工作区文件引用检查。图片按原顺序写入原版 attachments/UUID/image-N.ext，并追加原版 Referenced image files 正文；最终超过 4,000 code points 时，在同目录写入 goal-objective.md。

每次附件目标使用独立 UUID，已有目录返回冲突并保留原文件。明确失败清理本次新目录，未知回执保留附件供原生读取。sessionStorage 保存待确认目标、UUID 和已提交项标识，输入区图片沿用[图片草稿刷新恢复](#图片草稿刷新恢复)，目标记录不重复保存Base64；刷新后只读核对完整正文、基础文字与同一图片目录。成功仅清已提交附件和匹配的文字，发送期间新增内容保留。旧服务缺少 goalContextSupported 时保留附件草稿并禁提交。

原版 g3t/y3t/v3t 与 gct 在目标提交后添加 `/goal ${objective}` 的本地 completed transcript，turnId 为 null，编辑时 appendTranscriptItem 为 false。工作台将这类消息放在原生回合之外，按提交时的最后真实回合定位，提供复制；编辑、分叉、原生分页和导航继续使用真实 ID。消息保留在当前页面，刷新后清空；未知提交经刷新核对成功时恢复本次消息。原版 SQe 目标页签没有 durableRoute，AR/jR/tvi/nvi/rvi 的持久化仅处理 durable route，因此刷新关闭符合原版；Web 编辑稿仍保存在 sessionStorage，可点目标行重开。

[提取位置](/tmp/agents-round34-goal-context-8IsNam/extraction.json)、[原版契约](/tmp/agents-round34-goal-context-8IsNam/app-contract.md)与 [REA Evidence](/tmp/agents-round34-goal-context-8IsNam/evidence.json)记录七组定点片段，class 赋值补独立 var 声明以供静态解析。Evidence 为 ev_0aa3441a07ded865bcfde6e9a2f471eba23f1b25d2bee0ef5f590f0a07c19f3a；14,163 bytes、3,863 AST 节点、0 解析失败。外部依赖、完整 App 与原版桌面 UI 未执行，本批未重复已确认的原生目标实验。

1,253 项[最终全量测试](/tmp/agents-round34-goal-context-8IsNam/full-tests-final.log)通过。[浏览器验收](/tmp/agents-round34-goal-context-8IsNam/browser-checks.md)覆盖桌面纯文件目标、新对话纯附件、390px 明确拒绝与未知回执刷新、发送期间的新文字及新文件保留，以及 320×640/390×380 编辑器。关闭、还原和保存均至少高 44px，无横向溢出。首次恢复成功后发现本页消息延迟重绘，已补接受后渲染，并完整复验替换、未知结果、刷新及只读核对，最终立即显示一条消息。

六次 goal/set（含一次明确拒绝、两次未知回执）、六次 settings/update、一次新 thread/start；turn/start、interrupt、goal/clear 与队列内容写入均为零，五组原队列保持。最初 fixture 补 native fuzzyFileSearch 的 match_type 后重新启动，尚未提交目标；最终实例、目录和页面均已回收，视口复位，页面 error 日志为空。

项目文件引用沿用现有工作台文本协议，图片后缀按 MIME 生成；第三十五批补独立 pasted-text 附件并核实日常目标恢复入口，HTTP 图片入口及完整富文本继续补齐。图片输入与文件保留由后端和控制器测试覆盖，浏览器图片选取尚未操作。截图接口既有超时未重试，本批无截图视觉签收；Safari/WebKit 真机、主屏幕与软键盘仍待验收。共享 8765 保持原进程，新增附件后端需服务更新。

## 长文粘贴附件

第三十五批沿用原版 5,000 UTF-16 code units 的纯文本粘贴阈值、80 字符预览，以及 5,000–25,000 的放回输入框范围。原文写入本地 attachments/UUID/pasted-text.txt，普通发送、原生排队和 Steer 复用 Files pasted by the user 协议；目标将原文复制到同次目录的 pasted-text-N.txt，随后追加图片引用，再判断是否需要长目标文件。支持纯附件和混合输入，历史及队列显示正文预览。

上传失败保留内存原文，可重试或放回输入框；上传中或失败时暂停提交，离开页面提示保留。就绪后 sessionStorage 保存标识、预览及路径等 metadata，刷新可恢复卡片。发送与目标的待确认记录保存本次 item IDs，只在成功或只读确认后清除对应项；切会话、草稿迁移、队列取回/撤销和迟到回执保留后来内容。预览通过纯文本展示，关闭或切换后忽略旧读取结果。源文件路径按固定 UUID 和 canonical path 校验。

本机原版 normal-resume-entry 明确传 showThreadGoalResumeConfirmation:false；resume-policy 仅在显式 true 且目标可恢复时生成确认。扫描未找到已确认的 true 入口，因此日常打开会话继续直接读取历史及目标，移除该流程的恢复弹窗待办。其他入口如出现实际触发证据，再按对应链路对齐。

[提取位置](/tmp/agents-round35-goal-resume-wbon14/extraction.json)、[原版契约](/tmp/agents-round35-goal-resume-wbon14/app-contract.md)及 [REA Evidence](/tmp/agents-round35-goal-resume-wbon14/evidence.json)记录 12 个定点片段，Evidence 为 ev_69a851eb4a8056ed19a4f2652c95e2fb48d0119c0ee5be1b34e5a014f58b2698，71,024 bytes、19,968 AST 节点、0 解析失败。完整 App 与外部依赖未执行，本批未请求真实模型或修改已有真实会话。

1,270 项[最终全量测试](/tmp/agents-round35-goal-resume-wbon14/final-tests.log)通过，覆盖精确 Unicode/CRLF/尾部空白、文件权限、纯/混合 send/queue/Steer、目标同目录复制、无效路径、未知回执、刷新、迟到结果及队列撤销。最终代码复核修复取回附件后立即刷新导致字数丢失、放回入口消失的问题，由控制器时序回归覆盖。[浏览器验收](/tmp/agents-round35-goal-resume-wbon14/browser-checks.md)覆盖桌面预览/还原/撤销、就绪卡片刷新、纯附件历史、发送期间新草稿、未知回执刷新和只读核对、运行中重新排队及 38,000 字符预览。原始换行落盘保持，textarea 还原后按浏览器规则规范化。

390px、320px 无横向溢出，附件操作与预览关闭至少高 44px。修复 390×380 输入区超出窗口及文件菜单上沿被截断：输入框单独滚动，外围位于 59–380px，菜单位于 12–143.5px；最终成功发送，手机发送按钮为 44×44。页面 error 日志为空。隔离审计为五次明确 turn/start、十次队列取回删除及五次撤销/重新排队添加；未知结果未重复发送，运行队列与超长队列各保留一项。临时进程和目录已清理，验收页已离开，视口复位。

工作台每条最多 32 项、上传 JSON 最多 15 MiB；这些是当前 Web 限制。移除卡片保留磁盘文件，以便历史、原生队列和未知结果继续读取；未改原版 registry，附件回收继续对齐。富文本转换、代码块语言、完整编辑撤销及云端附件仍有差异。浏览器真实 clipboard paste、目标及新对话长文粘贴尚未实操，初始事件与相关协议由自动测试覆盖；Safari/WebKit 真机、主屏幕与软键盘仍待验收，本批无截图视觉签收。共享 Node 未更新，旧服务按 pastedTextSupported 保留普通文本粘贴。

## 后续页面顺序

优先对齐对话渲染逻辑和UI，继续补齐工作过程、特殊工具、timeline、最终回答与长历史，并随消息发送和控制流程检查手机体验；随后补复杂上下文、原项目侧聊及本机插件/技能管理。实现先按reverse-engineer-anything追踪原版，再复用其逻辑落地；Git、自动化和远程能力本阶段暂不实现。
