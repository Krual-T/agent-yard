---
type: Work Plan
title: AI4SS 开发同步计划
description: 2026-10-27 明确复制 DARPA 的通用 Agent 会话实现，DATGS 各应用复用；AI4SS 独立建设产品 UI，DARPA 独立维护
tags: [work, datgs, ai4ss, darpa, planning]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a17d26-829d-7963-ad5a-447ffb75889e
    author: human:tang-shaokun
    title: 2026-10-27 讨论开工顺序，确认 DATGS 内复用 DARPA 原代码，进一步明确通用 Agent 会话与 AI4SS 整体 UI 的独立边界
  - resource: conversation://codex/01a17873-0f4c-7972-a740-f805e902871a
    author: human:tang-shaokun
    title: 2026-10-26 开发方向及 10-27 调研、10-28 开工安排
  - resource: conversation://codex/01a17b42-b401-7250-91d5-d4c46cc775ec
    author: human:tang-shaokun
    title: 2026-10-27 调度要求、配置和异步边界；随后明确新页面、中文目录、无 OSS 交付、首批三个只读工具及暂缓架构讨论，并纠正目录命名引用的产品范围
  - resource: conversation://codex/01a17b47-d51c-70e2-b6f0-ef0daaf86e16
    title: AI4SS 现状、共享 Sandbox 与新页面 API 盘点
  - resource: conversation://codex/01a17b49-1365-78d3-9383-759e251a1c35
    title: DARPA 增量、无 OSS 交付与异步模型核查
  - resource: conversation://codex/01a17b49-3156-71c0-806e-452460e5b35b
    title: Codex 工具全景及首批三个工具的调用契约
  - resource: conversation://codex/01a17b49-fed4-7d30-8cb6-70f1285845fa
    title: 架构基线与配置准备；按最新要求暂缓架构讨论
  - resource: frontend-architecture-and-variants.md
    title: DATGS 前端架构与历史复用建议
  - resource: ../../research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    title: Codex 跨对话与子智能体工具全景及调用契约
  - resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=10918
    title: DATGS 通用 Sandbox 历史讨论；2026-10-27 本人指出其不属于 AI4SS 命名资料
  - resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1373
    title: 杨泊宁 2026-10-22 红白色 AI4SS 页面参考
  - resource: https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb
    title: AI4SS 任务交互与字段设计；2026-10-27 读取 revision 1745
---

# AI4SS 开发同步计划

汤少坤计划同时承担 AI4SS 前后端开发，原定 10 月 27 日调研、10 月 28 日开始开发。2026-10-27 听取调研并补查产品资料后，本人表示现在准备开始开发，明确复制 DARPA 原代码建设统一底层，并强调不要重写。随后说明 AI4SS 整体 UI 有较大差异，DARPA 提供其中与 Agent 对话过程的通用基础设施；该能力需要独立命名，与 AI4SS 产品解耦。统一范围为 DATGS 内各应用，DARPA 保持独立。命名建议及具体职责由[架构记录](frontend-architecture-and-variants.md#统一底层业务与界面边界2026-10-27)维护。当前讨论职责和迁入方式，尚未启动产品代码实施。

2026-10-27 已按本人要求创建[飞书开发准备文档](https://lawftech.feishu.cn/docx/Bp1bdfvDjolwYXxC8sFcsRrlnwd)。该文档用于转发给他人；本人明确接口细节过多、影响阅读，现按现有基础与待补能力、跨对话、DARPA 迁移、页面与命名、待确认事项五部分组织。正文保留必要工具名、关键机制及功能差距，移除 HTTP 路由、参数与返回表、源码版本号，以及 Codex 对话分工、模型权限、调度和内部纠错经过。详细合同继续保留在[新页面 API 清单](ai4ss-page-api-inventory.md)和[跨对话工具报告](../../research/codex/2026-10-27-cross-conversation-tools/调研报告.md)。文档采用纠正后的目录命名状态及最新白色 UI 资料，本页继续维护内部调度与后续范围变化。

## 当前开工方向（2026-10-27）

先确认共享运行、应用业务、界面展示三类职责，再按实际依赖迁入 DARPA 已有代码。详细边界、源码证据和运行依赖建议统一保存在[前端架构与复用边界](frontend-architecture-and-variants.md#统一底层业务与界面边界2026-10-27)。本人已确认统一范围和原代码复制要求；具体承载方式及以下实施顺序为 Jarvis 建议。

1. 形成复制清单与必要适配清单，标明源版本、目标文件、现有消费者和负责人。确定 DATGS 登录、Research 创建任务及公开事件接口怎样接入，保留 DATGS 的业务权限、研究关系和现有数据。
2. 前后端原代码迁入并行推进。DARPA 已有异步子智能体、消息恢复、历史分页、结构化工具引用、工具详情和文件读取随相关依赖共同承接；同项目文件共享与各会话独立的事件、历史分别保留。底座验收包含无 OSS 交付。新协议的 v2 隔离建议及兼容边界见[架构记录](frontend-architecture-and-variants.md#新协议的-v2-接口边界)，目前仍为待实施建议。
3. 会话组件与应用的边界确定后，AI4SS 产品页面、布局和配色可与通用会话迁入并行；消息、工具及文件展示按需组合现有组件。公共迁入与应用界面分别明确文件所有权；主题调整保持业务请求和运行行为一致。
4. 将通用会话能力接入 AI4SS 的空间、项目、任务和资源组织，并增加三个只读跨对话工具。首页输入归属、五类任务导航和文件树范围按已确认产品语义逐项完成；知识网络、候选采纳、批量处理和文稿编辑等专属能力另按实际接口补齐。

联合验收使用真实模型和文件：创建空间和项目 → 任务 A 上传材料、分析并交付 → 同项目任务 B 读取成果继续撰写 → 刷新后恢复历史、文件与交付记录，并验证跨项目及无关用户的访问边界。研究任务仍按需选择，此流程用于验收。

## 已确认范围与此前讨论顺序

| 事项 | 本人已明确的要求 |
| --- | --- |
| 新页面 | 建设全新 AI4SS 页面。先定义页面需要的模块和 API，盘点现有接口与开发缺口；旧前端用法、旧页面和旧链接适配退出当前任务 |
| 页面参考 | 查群里期望的大致样式，保留原始资料；具体样式稍后讨论 |
| 文件目录 | uploads、workspace、outputs 改成具体中文描述，先查群里是否已有名称 |
| DARPA 迁移 | 加入交付工具逻辑同步；DATGS 已有该工具，交付主要无需 OSS |
| 跨对话 | 首批接入 list_projects、list_threads、read_thread；其他工具统一标为待接入，首批工具的具体参数后续确定 |
| 异步子智能体 | 采用 DARPA 已设计的方案；在 DATGS 新增 message box、消息中间件与配套工具，兼容现有同步行为 |
| 子智能体与对话 | 本人直觉两者可以统一，并考虑用参数表达可见性；统一方式、可见性及控制语义仍需讨论确认 |
| 应用架构 | 已恢复讨论；复制 DARPA 的通用 Agent 会话实现供 DATGS 各应用复用，使用独立名称；AI4SS 自己组织整体 UI、业务流程和配色。DARPA 独立维护，具体运行承载与代码适配尚未实施 |

此前提出的跨对话“串行接力首版”保留为历史候选，发送、等待、接力及成果采纳均不在本次确定的三个首批工具范围内。异步子智能体迁移按自己的任务范围推进，与同级跨对话工具的接入优先级分别管理。

## 新页面资料与目录中文名

最新页面资料见[产品逻辑与白色 UI 使用导览](../../research/ai4ss/2026-10-27-product-logic/调研报告.md)：10 月 27 日群内已确认白色视觉方向，并有 10 月 26 日分享的 V2 原型。主控创建飞书汇总文档时重新读取了这两条群消息。以下 10 月 22 日的红白色三张图保留为历史参考。

| 资料 | 具体内容与用途 |
| --- | --- |
| [研究线索首页](https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1373) | 左侧资料树，中间热点、待办、推荐选题与领域动态，右侧最新项目和撰写成果，底部任务入口及输入框 |
| [项目任务页](https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1375) | 顶部任务/撰写切换，右侧任务分组与知识素材，中间交互区及底部输入框 |
| [知识网络首页](https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1377) | 项目、文件、数据、政策、人物/机构、概念的统计与关系图，选中对象详情 |
| [任务交互与字段设计](https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb) | 研究决策型、执行型、成果型三类交互；候选判断、结构化检索、批量处理、文稿编辑与审验问题清单。用于逐项映射 API，文档中的字段不自动代表后端已有实现 |

群消息说明三张历史图曾用于 PPT 介绍思路，任务页业务内容当时仍在补充。后续以白色 UI 方向和 V2 原型继续讨论各模块本期取舍及具体交互。更早的资料关系见[接手调研](../../research/ai4ss/2026-10-22-handover/调研报告.md)。

**AI4SS 的三个目录中文名称仍待确认。** 2026-10-27 本人纠正了来源适用范围：[2026-08-23 群消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=10918)讨论的是 DATGS 通用 Sandbox。此前将其用于 AI4SS 命名的结论已撤回，该消息中的“按语言版本使用实际目录”意见也不纳入 AI4SS 已确认要求。

重新核对 AI4SS 专属[任务交互与字段设计](https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb)，revision 1745 中的用语与含义如下：

| 文档用语 | 在 AI4SS 文档中的含义 |
| --- | --- |
| 项目共享材料 | 架构总览中研究项目下的材料；知识加工和实证分析可从中选择输入 |
| 项目成果 | 架构总览中研究项目下的成果 |
| 文件区 | 用户选择前置成果、已有文稿等文件的界面区域 |
| 工作区 | 持续展示执行状态、当前结果和需人工处理异常项的界面区域 |

上述段落尚未给出这些产品用语与 `uploads/workspace/outputs` 的逐一对应。本轮本人已确定改用具体中文描述；具体名称、页面展示与实际路径的改动范围仍待确认，尚未执行改名。

当前通用 Sandbox 的展示名称和英文路径协议另记于 [API 清单](ai4ss-page-api-inventory.md)，作为现有实现事实保留。

## 新页面 API 与真实能力

当前从新页面需求出发，按研究领域、项目、任务/会话、资源、运行与历史、文件、成果整理后端。清单需要给出 method/path、关键参数与返回、授权、分页和事件，并区分已有接口、已有基础需扩展、尚需开发。结构化任务交互、Todo、知识网络和编辑器能力逐项核查，不以助手能回答自然语言替代页面状态接口。

详细盘点见[新页面模块与 API 清单](ai4ss-page-api-inventory.md)。源码存在与个人运行环境验收分别记录。

共享 Sandbox 的实现已确认：研究任务和子智能体按 research_project_id 共享文件及可复用容器；checkpoint 按 thread_id 独立。跨进程通过 Redis 协调，释放容器后保留宿主文件。研究领域按 domain_id 串行顶层运行，暂停、等待输入及正常结束释放租约，续接时重新申请。异步迁移需要对齐这些现有业务约束。

后续可用一条实际流程验收：创建研究领域和项目 → 任务 A 上传 CSV、分析并落盘 → 同项目任务 B 读取成果继续撰写 → 刷新恢复历史及文件 → 验证跨项目和无关用户访问被拒绝。记录来源提交、构建和数据库 revision。

## DARPA 迁移与异步约束

此前已盘点历史按需加载、文件条件请求与 PDF Range、工具详情、引用原文件、工具异常反馈、上下文容量与整理展示、运行中消息和停止续接。新增交付工具迁移要求：同步 DARPA 的文件交付逻辑，使 DATGS 交付流程无需依赖 OSS。具体工具、文件身份、交付记录、预览与下载消费者由迁移对话核对；该决定不扩大为整个 DATGS 移除 OSS。

迁移对话已在固定源码版本确认：

| 对象 | 当前行为与迁移点 |
| --- | --- |
| DATGS publish_artifact(paths, display_name="", artifact_type="") | 从 workspace 或 outputs 发布，源文件保留原位置。成功计数和 registry_data 生成依赖 URL，artifact.url 要求非空；关闭 OSS 后可能 success=True 而 success_count=0、failed_count=1，需要同时调整成功条件、文件身份与记录 |
| DARPA 文件交付 | 公开引用带 content.type=file、file_id，outputs 文件带 delivery=True；工具摘要生成 files_preview，前端显示交付卡片 |
| DATGS 已有消费者 | SandboxExportToolCard、chatStreamArtifacts、conversationHydration 会跳过无 URL 结果，需支持本地文件身份、预览、下载和历史恢复；这属于交付链兼容范围 |
| DATGS finalize_academic_deliverable | 复制文件到 outputs 并写 manifest，返回 output_path/file_path/manifest_path，已有本地 Workspace 下载可复用。迁移保留现有学术交付和 publish_artifact 可发布 workspace 文件的语义 |

源码依据：DATGS backend 的 harness/tools/registrants/publish_artifact.py:300、378，sessions/models/artifact_model.py:21，applications/chat/tools/academic_deliverable.py:140；DARPA backend 的 sessions/workspace/service.py:145、harness/presentation/tool_details.py:305。路径均位于 app/modules/agent/，前端消费者及完整定位见迁移对话。

异步采用 DARPA 已有执行、消息仓库和中间件设计。保持以下已确认边界：

- DATGS 新增异步 message box、中间件与工具；现有同步工具的名称、参数、等待及返回行为保持兼容。
- 沿现有运行装配入口接入，保留写作、审验业务中间件及其顺序。
- 新工具按明确启用的助手装配。调查研究助手复用 AI4SS 公共白名单，需要核对关联消费者。
- 运行额度覆盖异步任务完整生命周期，消息进入 checkpoint 后的确认与恢复沿用 DARPA 设计核对。
- 子智能体和普通对话的统一模型尚未确认。会话存储、父子关系、列表展示、直接输入资格、权限和取消传播分别查明。

DARPA 的基础存储已经统一：普通与子 Thread 共用 agent_sessions_thread、Turn、公开 Cell、Redis Segment 和 Coordinator。子 Thread 有独立 thread_id，以 parent_thread_id 关联父级，另存 tool_call_id、subagent_type、subtask_description、runtime_config，并继承 sandbox_id。当前没有独立 visibility/allow_user_input 字段；普通列表按 parent_thread_id IS NULL 过滤，子树由 /threads/{thread_id}/agents 读取。

有 runtime_config 的现有子 Thread 可经 POST /threads/{thread_id}/messages 接收 sender_kind=user 的输入并启动队列，仍需通过访问与助手运行权限检查。完成/失败向父级发 system 消息，取消包含后代。状态查询仍有主子分支，前端是否支持直接给子 Thread 输入本轮未确认。依据 DARPA backend 的 sessions/models/agent_sessions_thread_model.py:34、repositories/agent_message_repository.py:120、repositories/agent_session_thread_repository.py:420、service.py:227、1339、agent_control.py:132、251、336。

Jarvis 的暂定建议是沿用同一 Thread 模型，把父子关系、列表展示和操作权限分别表达；已有存储统一可直接复用，具体参数和默认行为仍由后续讨论确定。

## 首批跨对话工具

完整调查已完成，覆盖 App、collaboration 和匹配本机版本的 App Server 协议，详见[工具与调用契约报告](../../research/codex/2026-10-27-cross-conversation-tools/调研报告.md)。本次选定三个首批工具：

| 工具 | Codex 现有入参 | 后续 AI4SS 需要确定 |
| --- | --- | --- |
| list_projects | 无参数 | 研究域和研究项目如何表达，发现范围及返回字段 |
| list_threads | 可选 limit；只限制非置顶项 | 项目范围、普通对话/子智能体过滤、可见性、分页和排序 |
| read_thread | 必填 threadId；可选 hostId、cursor、turnLimit、includeOutputs、maxOutputCharsPerItem | 授权、历史分页、公开内容粒度、截断和补读；宿主字段是否需要暴露 |

2026-10-27 主控实测 read_thread 的 maxOutputCharsPerItem=25000 被参数校验拒绝，20000 成功；上界已补入调研报告。该上界属于 Codex 当前入口，AI4SS 的输出预算另行确定。

Codex 的成果和界面工具具体处理任务附件、PR 关联以及文件/浏览器/终端/审查面板。attach_artifact/remove_artifact 当前接受 pull_request 和 URL，list_artifacts 读取当前任务保存的 PR/工作树等关联；open_in_codex 打开面板，read_thread_terminal 读取当前对话终端。AI4SS 研究报告等交付文件另按 DATGS/DARPA 的文件交付链实现。

## 已确定配置与架构讨论

本人已确定将 src/custom-config/aiforss.ts 更名为 ai4ss-mock.ts，保留原配置，从零新建 ai4ss.ts。当前没有实施。

此前调查已记录注册键、账号平台、Provider、框架和共享运行 Hook 等依赖，详见[前端架构记录](frontend-architecture-and-variants.md)。新的配置注册需有效构建字段，旧账号平台兼容需核对。本轮已按本人要求恢复统一底层和 UI 边界讨论，以 DARPA 原实现为迁入基础；源码复制、运行依赖、现有业务接入和主题范围按上方当前方向继续细化。

## 对话调度

四个工作对话继续统一使用 GPT-6.1 Sol、Max、Full Access。发送任务采用用户口吻，直接说明目标、上下文、范围及交付，不交代身份。

| 对话 | 当前任务 |
| --- | --- |
| 现状与共享 Sandbox | 改为新页面后端模块与 API 清单，标出已有、需扩展和缺失能力；结合群文档核对结构化交互 |
| DARPA 迁移盘点 | 补交付工具无需 OSS 的迁移差异，以及异步子智能体和普通对话的真实模型关系 |
| Codex 跨对话调研 | 抽出三个首批工具的完整合同；其余工具待接入，AI4SS 参数保留待决项 |
| AI4SS 架构准备 | 已收到暂缓指令，保留已有调查，不启动配置、框架和公共控制器实现 |
| 当前总调度 | 查群资料、解释工具、维护范围，收集接口与模型证据，组织下一轮讨论 |

源码调查在 Fayu 的 /home/tsk/projects/datgs 前后端仓库和 /home/tsk/projects/darpa_fullstack；Codex 调研与计划在 DT-Home 的 LifeKernel。当前均为只读调查与准备。进入产品开发后再依据已确认功能和实际目录确定文件所有权，避免共享文件并发修改。

## 证据基线与运行状态

DATGS 前端 origin/develop@a48ac77e21aa3d2aeb9e7d394f443ec15f6c063e、后端 origin/develop@17ecc5e66716cd468dabeeea8f411d7410626dd5；DARPA 前端 origin/main@ddc38db5adb785e8b4d42171e45855124cad599c、后端 origin/main@2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6。实际开工重新刷新目标引用。

10 月 27 日上午采样时个人预览未运行，看到的共享实例属于其他开发者。尚未完成个人实例的真实模型执行与跨任务成果复用验收。仓库 Alembic head 为 20261019_0001，研究重构迁移包含旧实验数据删除；数据库升级需核对目标 revision、数据与备份，本轮未执行迁移。
