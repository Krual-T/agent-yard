---
type: Project
title: Research Platform 的 Harness 与内容处理改造
description: 从应用扩展、上下文增量到统一解析和知识领域拆分的执行与验收计划
status: active
tags: [research-platform, agent, harness]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
---

# Research Platform 的 Harness 与内容处理改造

2026-12-15 · 设计基线为 fayu-dev-tsk 上 /home/tsk/projects/research_platform/research_backend 的 develop@13ba2873b014b220ded7b99d0e08ba83087b6140。需求来自本轮对话。已完成分支改造与隔离验收，未合并或部署。远端工作树为 /home/tsk/projects/research_platform/worktrees/research_backend/harness-refactor，分支 user/tangshaokun/harness-refactor。日志位于工作树 tmp/，对照版本为 13ba2873。

## 评审版本

[云效 PR #19](https://codeup.aliyun.com/650e8d2192108620057189c1/research_platform/research_backend/change/19) 已推送至 20c114cc，共 15 个提交，目标 develop。用户决定聊天暂不支持录音，已删除试验配置和 WAV 入口，知识信源沿用既有转写流程。线程类 DeepAgentsThreadModel 改名为 AgentThreadModel，文件 agent_thread_model.py，表 agent_sessions_thread 保持原样。tmp/prfollow.log 的 107 项测试全部通过，包括聊天拒绝 WAV，以及 TXT、PDF 上传后的编辑回放。下文 WAV 成功用例属于早期试验，当前版本以本段为准。

## 要交付的用户体验

在 AI4SS 上传笔记 A 和论文 B，消息记录只绑定 A、B。解析成功后模型拿到可读路径和来源位置，研究助手能在授权范围内检索、委派分析、生成报告。分两条路径验收。路径一正常续聊，沿用有效历史，拒绝编辑非最新轮次。路径二在首轮仍为最新轮时将输入改成只引用 C，新修订的模型输入中不再出现 A、B 的旧消息、隐藏提示或工具结果。旧版本按原有权限和接口保存，编辑不删除物理文件，也不撤销已执行的外部写入。Chat 和 Write 使用同一套输入、解析与执行机制，保留各自的工具和确认流程。

保持现有 HTTP、助手 ID、工具名、Cell、事件顺序及旧检查点可读。采用现有 LangGraph 循环和数据库，不引入插件发现机制、平行消息库或新任务系统。

## 谁决定、谁保存、谁执行

| 位置 | 责任与边界 |
| --- | --- |
| applications/{chat,write,ai4ss} | 产品拥有助手定义、业务权限、提示词和工具。AI4SS 保留项目收藏与写入范围，Write 保留阶段事务。bootstrap.py 显式绑定扩展，Harness 不导入产品或 Sessions。 |
| sessions | Thread 标识对话，Turn 和 Revision 保存用户看到的轮次及版本，Run 表示一次执行。Service 校验用户和资源，Coordinator 控制并发、取消、恢复，事件存储与分发负责回放。 |
| harness/assistants、skills、tools、subagents | Definition 声明上限，Manager 每次解析 Bundle。技能提供材料，工具执行授权动作。子角色从自身上限和父级委派授权取交集，历史、挂载和事件继承先保持基线，锁定为测试。 |
| harness/context、middleware | 前者选择本次图输入、采集环境、计算变化并渲染，后者选择调用时机。模型请求沿用 LangChain 转换。 |
| orchestrator、checkpointer、interrupts、presentation | 编排器协调一次运行、计费和图执行。检查点持有可恢复消息和环境快照。EventProjector 唯一负责转为公开事件。 |
| agent/sandbox | 管容器、挂载、路径映射与产物。Environment 描述环境，working_directory 对应 /assistant/workspace，cwd 只影响单次命令。沿用 sandbox_id 和目录，容器重建复用持久文件。 |
| core/content、modules/resources、modules/knowledge | 分别管理内容转换、原件身份及引用、长期信源与索引。存储客户端只做物理读写。 |

## 改造顺序与验收台账

按编号交付，每行可分多次提交。下次从首个未通过项开始，先核实记录与 Git、测试结果一致。每次暂停回填该行的分支、提交、验证命令、结果及证据路径、遗留问题、下一步。测试受阻时记录具体依赖，继续可独立验证的工作。开发验证、PR、合并和部署分开记录。

| 阶段 | 实施内容 | 通过条件 | 状态与证据 |
| --- | --- | --- | --- |
| S0 | 从最新 origin/develop 建隔离基线，保存三应用消息轨迹、工具清单、解析样本和旧检查点 | 原有测试结果可复现，已知失败单列，固定模型替身可重放 | 部分验证。13ba2873，s0clean.log 并行退出前 2744 通过、55 失败、13 跳过，按模块补跑。 |
| S1 | 收窄应用扩展，删除无差异的转发和死参数 | 三应用能力、权限、子角色、流事件和计费与 S0 一致 | cd6eff6c，测试夹具修正后以 s4.log 为准 |
| S2 | 合并首轮及后续环境同步逻辑 | 通过时间、附件、缓存前缀、压缩与恢复用例 | 9600202e，s2red.log 三项复现，s2c.log 69 通过。待真实缓存数据 |
| S3 | 统一 Turn 输入、编辑和 Mailbox | 七种入口通过，无遗留旧附件、重复消息或跨线程误注入 | 56de77fe 仓储及附件 s3repo.log 53 通过，e15e3e6c 消息输入，s34.log 140 通过 |
| S4 | 精简编排器和控制路径 | 状态查询零工作目录初始化、零附件读取，取消恢复不重复扣费 | e15e3e6c，s4.log 141 通过，含查询无文件准备 |
| S5 | 统一 Content 解析 | 两入口相同策略下结构和坐标一致，原有格式和失败状态可回归 | 634b67d7，6db5be67，8a27dc43。s5final.log 154 通过、16 跳过。s8audio.log 58 通过 |
| S6 | 收回 Sandbox 文件操作，拆分附件职责和资源身份 | 老链接、重试、回收、容器重建、授权及撤销测试通过 | 25c5b332，e516ccbc。s6.log 276 通过、4 跳过，s6copy.log 2 通过，s8resources.log 69 通过 |
| S7 | 独立 Knowledge | 无反向产品依赖，检索、引用、VFS、后台任务及跨项目拒绝通过 | f1fcd5d4。s7final.log 759 通过、18 项基线失败、4 跳过。850 秒续租另见 s7b.log |
| S8 | 联调、清理和交付 | 完成开篇场景、三应用回归、旧版本恢复和回滚演练，交付证据齐全 | e37076c1，6b306ea0，029758b4。s8input.log 145 通过，s8project2.log 47 通过，回退见 s8-head.log |

## S0–S1　收窄运行时扩展

遵循[通用开发约定](/semantic/entities/projects/development.md)和目标模块规则。主目录当前是另一个主题分支且领先一次提交，保留现场。先核对远端分支、工作树、项目规则及差异。用 uv run pytest --collect-only -q tests/harness tests/shared/attachments 确认当前入口，再跑相关套件，包括 tests/harness/unit/test_orchestrator_billing_lifecycle.py 与 tests/shared/attachments/integration/test_attachment_runtime.py。另按实际目录补 Sessions、Write、AI4SS 和数据库集成用例。只使用隔离资源，证据存目标仓库 tmp/ 下，记录相对路径和 SHA，脱敏且不入库。

保留 applications/ 产品目录。将 harness/application.py 的 RuntimeApplication 收敛为 harness/extensions.py 的 RuntimeExtension（按现有 assistant_id 显式映射，Chat 复用默认实现）。保留默认实例和现有后备行为，通用执行交还调用方，扩展只保留确有产品差异的部分。已核对 applications/{ai4ss,write}/runtime.py，实施时先查所有注册、替身及动态覆盖。

- enabled_skill_ids、enabled_subagent_ids 交给 Bundle 解析时使用。Write 的 main_middlewares、configure_agent 和子角色准备、完成、异常恢复保留业务行为。AI4SS 保留任务能力和子角色准备。
- AI4SS 的挂载、读授权、分析前后处理、写反馈和目录初始化由产品提供，Sandbox 在实际访问时调用授权逻辑。S6 迁出通用路径与挂载操作，保留业务授权。无产品覆盖的流转发、spawn、invoke、投影、bundle_override、runtime_fields 等归回原调用模块，存在真实覆盖则保留相应扩展并记录消费者。
- 清除 _prepare_agent 已丢弃的 claim_stage_run。每个子角色只决议一次最终工具集，保留 send_message 和现有动态授权。禁止跨请求保存 Bundle 或用户状态。内部导入一次迁完，检查序列化旧路径与任务名后再删除兼容入口。

## S2–S4　一次输入、增量环境和恢复

1. 保留 Graph State 的 model_context 键，语义是已写入有效消息历史的上下文。共用 collect_environment、compute_context_updates、render_context_updates。首次在用户消息前写完整环境，ContextUpdateMiddleware.abefore_model 仅追加变化。初始和后续调用共用同一函数。同步返回消息和合并后的快照，空变化不写。保留旧标签与时区，缺键或损坏时间补发。挂载变化继续执行真实权限校验，旧 available_resources 退役标记只清一次。
2. 时间沿用相差满 3600 秒。14:00 同步，14:50 仅换附件，15:10 必须补报时间且不重复目录。固定系统词、工具顺序与模型，比较实际发给模型的稳定前缀、追加 Token 和供应商 cached_tokens。无实测值单列，压缩、编辑、模型切换单列。压缩或历史回退后按保留的环境消息还原快照，缺失就补发。
3. 现有 API 在 Session 边界归一为文本和有序资源引用，先复用附件 ID。新聊用空历史，续聊追加，编辑按 edited_from_message_id 替换最新 Turn 当前版本中指定的用户消息，保留前缀并排除后缀，未传 ID 时仅接受唯一用户消息，失败重试仅接受最新失败轮且版本匹配，以新消息 ID 重发首条并按原顺序补发追加输入，Resume 只提交中断答案，Continue 使用原状态，Mailbox 在安全步骤追加一次。普通和追加消息按同一布局渲染，显式空列表表示本次无新增引用。历史资源随消息保留，已有授权文件仍能按需访问。显式选择失败按现有错误协议返回，保留处理中或失败状态，禁止无声丢弃。
4. 在同一仓储事务中替换 revision 并对启用 Mailbox 的线程复用 rebind_revision 的消息重绑逻辑，注入重绑失败时版本和队列一起回滚，提交后再发布。Context 纯计算消息增删计划，检查点操作统一提交。用现有运行所有权和 revision 校验拒绝过期写，重复消息 ID 不重复追加。编辑要清理随消息生成的隐藏项，含旧版无稳定关联 ID 的历史，无法可靠定位时从目标之前可验证的检查点恢复并重建环境，禁止猜删或重放外部工具。跨存储失败时按已保存的 revision 和执行状态核对再继续，无法确认时阻止再次执行并报告。
5. Coordinator 负责调度，编排器复用一次准备流程，Start、Resume、Continue 保留各自图输入。查询和丢弃优先读 Checkpoint，必须使用图时只装最小定义。验证等待、双击恢复、取消竞态、进程退出恢复和子 Agent 事件隔离。

## S5–S7　内容、资源与知识

- 先用 core/document/parsing 原有 ParserRegistry 和 ParsedDocument 接管 attachment_runtime/providers，再迁至 core/content。先迁 DOCX、PPTX 并删除 knowledge/parsing_service.py 的反向适配，再迁其他格式。保留 Markdown、结构、页码、资产、告警、质量和版本。上传与信源各自管理任务、重试、进度和存储。URL 与录音复用已有安全下载和 ASR，合成样本覆盖超限、失败、空内容和超时。新客户端入口、视频解析和新模型供应商另立需求。
- 复用 resources、resource_bindings 管原件，旧附件表保留上传状态、原名、消息引用及旧链接。先核验资源表能否表达临时文件和所有者。上传、绑定留 Sessions，物理文件沿用原目录。原件按需晋升为长期资源时写持久副本，校验后建立引用，提交前不删除临时文件。重复绑定复用已有引用，失败遗留按现有清理机制核查。最后移除 attachment_runtime 内重复业务实现，保留必要旧模型和任务导入路径。
- Knowledge 的模型、仓储、信源、Wiki、VFS、索引和 Celery 实现迁到 modules/knowledge，保持表名、HTTP、队列、任务名、租约与 Beat 补捞。AI4SS 解析 ResearchActor、项目收藏、写入范围和业务异常，后台重新核验项目状态。知识服务在操作时执行范围校验，移动同时验证原子树和目标，项目只能写 /wiki/projects/<project_id>/。留在事务内的域锁和写保护不得提前释放。验证项目删除、跨域、旧任务重试和索引重建。

## S8　交付与回退

回放开篇任务，再跑 Write 阶段确认、Chat 文件续聊和 AI4SS 项目共享目录。对比 S0 的消息序列、可见工具、历史恢复、解析内容、引用定位、费用和缓存指标。检查运行时代码依赖、旧 Worker 消息、旧检查点和 API 快照。任一越权、数据丢失、重复执行或公开协议破坏均阻断交付。

优先做代码级迁移，每批可独立回退，旧数据可读后才切新写入。若需表变更，单列增量迁移并验证 PostgreSQL 升降重升、alembic check 和达梦迁移链。保留旧读路径直到回滚演练通过。破坏性清理、共享服务变更和合并按授权执行。交付时分别给出提交、测试证据、PR、部署版本和未验证项。


## 2026-12-15 隔离验收记录

开发主机 fayu-dev-tsk，工作树 /home/tsk/projects/research_platform/worktrees/research_backend/harness-refactor，分支 user/tangshaokun/harness-refactor。日志以工作树 tmp/ 为起点。命令通过 uv run --frozen --offline pytest 执行，使用临时 PostgreSQL、Redis 和隔离容器。各组有交集，不相加。没有改动共享环境、数据库表结构、迁移版本或 Celery 任务名。

- Sessions 判定可见文件，普通输入与 Mailbox 共用按请求传入的读取函数。Harness 保留消息和工作目录语义。环境信息按变化追加，时间阈值为 3600 秒。模型缓存按输入前缀验证，未请求线上计费模型，真实命中率与费用变化未知。
- 编辑会清除被替换轮的附件提示、后续工具结果和原上传会话 ID。保留旧消息版本和物理原件。遇到归属不明的旧提示或没有 ID 的历史后缀时拒绝编辑，未自动恢复到更早检查点。s8turn.log 与 s8input.log 各 145 通过。
- 解析核心放在 core/content/parsing。默认 DOCX 和 PPTX 复用上传实现，其余格式可通过 fast_local 显式选择本地策略。知识库保留原有 PDF、OCR 和表格策略。sessions/uploads 负责上传与下载，sandbox 负责路径、文件和运行操作。modules/resources 保存原件和绑定，原有附件 ID 不变。长期副本写入后回读核对 SHA-256，失败保留有过期时间的临时记录。额外的存储读取消耗还没做负载压测。
- AI4SS 保留 HTTP、CLI、项目权限和装配。modules/knowledge 通过部署时注入的作用域访问空间、项目、收藏和写锁，SQL 仍在原事务内执行。s7b.log 初次 747 通过，28 失败，3 错误，4 跳过。修复遗漏导入后 s7fixed.log 13 项全过。s7final.log 复测 781 项，另 1 项 850 秒 Paddle 等待与 Worker 续租已在 s7b.log 通过。资源抽取后另跑 s8resources.log。
- s8a.log 涵盖 Chat、Write、Harness、会话与历史恢复，1272 通过，文件编辑 13 失败。s7final.log 的 18 项失败涉及知识用量字段、Wiki 重试、旧迁移、达梦驱动和 Rscript。base7source.log、base7more.log、base7other.log 在 13ba2873 复现相同用例，逐名对比见 s8compare-final.log。Calibre、CAJ 样本、AI4SS_P1_ACCEPTANCE_PDF、达梦驱动缺失造成跳过。S0 全套并发跑曾因工作进程中断，本轮按模块验收。
- s8audio.log 使用生成的 WAV、PDF 和模型替身，含关闭配置、损坏、超限、空结果、超时和可读路径。s8media.log 使用本地协议服务检查语音转写与 URL 规则。已撤回的试验配置 DEEPAGENTS_UPLOAD_ASR_MODEL_ID 当时默认空，留空维持原上传类型。配置已有 provider/name 后允许 WAV，取上传上限与 11 MiB 较小值，给 16 MiB 请求留出编码空间。s8settings.log 验证 PLATFORM=datgs、ENV=test 下的配置加载。没有配置共享服务或新增客户端。
- s8-head.log 用三个进程依次运行旧版、新版、旧版，交替读取并写回相同会话配置、人类消息和环境快照。三个进程均得到 454 字节的 msgpack。169 条 API 路径的 OpenAPI 快照 SHA-256 均为 fad5f88608dee4520418989fe1856b71e4f20dac748b309fb95ccd73c46924f0。旧版和新版都收到 AgentSessionConfig 未来需要显式列入 msgpack 白名单的提示。回退方式为恢复基线二进制及原配置，未操作共享服务，未演练生产数据库降级。
- 阶段提交 ddc1a744，分支相对 13ba2873 共 14 个提交。s8replay.log 26 项通过。用实际 PostgreSQL 附件 ID、WAV 和 PDF 文件、受控模型回复串联上传、路径解析和 LangGraph 消息合并。续聊保留前缀，编辑后仅 C 提示和新消息，旧文件在原沙箱仍可读取，跨沙箱请求被拒绝。工具结果和报告采用构造的消息，检索、真实子角色授权和目录行为由专项测试分别验证。没有在线模型端到端报告。
