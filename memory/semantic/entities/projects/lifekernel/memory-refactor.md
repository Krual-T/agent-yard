---
type: Note
title: Mneme 记忆系统重构方案
description: 从开发实例选错的案例出发，定义无页面 ID 的 OKF 0.3 存储、检索、跨会话接续与分批切换。
status: draft
tags: [lifekernel, memory]
---

# Mneme 记忆系统重构方案

2026-12-15 · v0.5.1 · 检索与维护可在独立样例里试用。检索实现基线为 ThinkPad 的 `/home/Shaokun.Tang/Projects/LifeKernel`，提交 f16d65cf6。详见[认知设计与业务场景](/semantic/entities/projects/lifekernel/memory-architecture.md)。

**第一项交付是让“继续开发 DATGS 后端”稳定找到默认开发副本。** 先在隔离目录验证，再接入会话。现有 Wiki 继续服务，切换前不搬动原件，不改开发授权，不做全库自动分类。

## 从开发任务验证整体设计

过去检索“DATGS 开发机 仓库”时，[南网独立环境](/semantic/entities/projects/datgs/nanwang/worktree.md)排在第一。[开发记录](/semantic/entities/projects/datgs/writing-ui-design.md)还表明前后端各自有仓库。工作区目录、Git 根目录和开发副本必须分开判断。

1. Jarvis 从项目入口读默认开发、客户开发和部署的链接。用户明确说“南网”才选南网。只说“继续”且会话已绑定具体任务时沿用该任务。会话与本次指令冲突或存在多个匹配目标时，列出差异并确认，不按搜索排名执行。
2. 工作环境页说明每个组件用哪个仓库副本、执行入口、目标分支与规则页。仓库页维护远端和副本位置，设备页维护访问入口。挂载是副本的访问方式。部署页单列运行位置与发布版本，可以没有 Git 副本。
3. 选择后按现行项目规则核对主机、仓库根、远端归属、工作树和当前分支。预期与实测冲突时暂停写入，报告具体差异。只有确认路由变更后才修订当前认识，保留历史依据。

首版保留 AGENTS.md 的操作约束和 mounts.tsv 的挂载登记。切换前逐项比对，发现冲突就阻断该目标。首版由 Jarvis 读显式链接和正文，工具只校验可解析性。自然语言无法消歧时返回候选，禁止把历史首条结果当默认值。

## 页面与链接

`memory/index.md` 声明 `okf_version: "0.3"`。Episodic 按获知时间展开，Semantic 下暂采用 entities、concepts、methods。项目下按需展开 workspaces 与 deployments。领域分类是导航建议。递归入口采用同名页加目录，例如 `datgs.md` 与 `datgs/workspaces/default.md`。

普通页只要求 type、title、description。type 用 Person、Device、Repository、Meeting 等具体名称，允许新类型。来源和核验按需用 sources、generated、verified、stale_after。正文脚注可引用页内来源键，键只标识来源。取消永久页面 ID、创建和修改时间字段。实质修改才更新已有 generated.at，格式修复保留原值。保留未知字段。

按 [OKF 0.3 §6](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md#6-links-and-paths) 读两种内部链接。写入统一采用 `/semantic/entities/projects/datgs.md`，斜杠从 memory 根解析。文件相对链接从源页目录解析。统一处理正文、引用式链接和规范路径字段。分离片段、按 URI 规则解码并归一化，再检查根边界，拒绝越界及符号链接。保留片段，空格编码，外部 URI 只记录引用。索引键去掉开头斜杠，保留大小写。检索和回链展示时补回斜杠。

改名或合并后，旧路径永久保留短页，含原类型、标题、摘要、status 为 deprecated、superseded_by 指向唯一新页。禁止复用旧名。再次移动时压平替代链。拆页保留入口，涉及已移动章节时同步改锚点。无法判定锚点、出现循环、目标缺失或同名冲突时列出路径，停止发布。日常召回排除弃用页，直接访问旧路径提示去向，历史查询可读旧页及 Git 版本。归档与废弃分开，首版用 archive/ 子树保存退出现用范围的页面，普通搜索显式限于 semantic 与 episodic。

## 推进与验收

| 阶段 | 交付 | 怎样判定可以推进 |
| --- | --- | --- |
| 1 检索底层与数据规范 | 在现有检索库上实现 OKF 0.3、统一路径和反向链接。通过 MCP 向 Agent 提供工具 | 真实客户端可读写，改名后引用仍指向原意，重建索引结果一致。并发修改无静默覆盖，中断可恢复。递归移动还要检查同名子树、片段和所有受影响的入口 |
| 2 真实领域样例 | 以设备、仓库副本、项目实例、实际操作目标贯穿四组开发任务。用这批问题建立关键词检索基线 | 普通开发和客户环境都能选对，同名、歧义或实测冲突时先停下核对，误操作次数为零。先验证读，再考虑写 |
| 3 记忆管理 | 独立试用 using-mneme。Jarvis 选择写什么、怎样综合知识、整理、学习规则和修订画像。[周期复盘](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/SKILL.md)负责按周期收集材料、重访判断、给出整理清单 | 回放[维护案例](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/tests/acceptance.md)，更正会改变下一次选择，个人判断有具体依据，历史与原件可找回。另测复盘调度和待确认项 |
| 4 接入 Agent 运行环境 | 实测 Codex 新会话、已打开会话的下一轮输入、自动召回和多会话共享 | 记录宿主实际提供给模型的内容和调用时间。身份与核心约定能接续，近期摘要能更新，隐私范围互不串用。显式调用和输入前自动注入分开验收 |
| 5 现有 Wiki 迁移 | 少量影子验证，逐页审校，再按确认范围分批切换 | 原文、历史、来源、RustFS 版本均可回查。关键问答无退化，表达审校全覆盖，演练回退成功 |

### 第一批环境题

资料随时间变化，以下问题用于检查判断过程。设备页负责访问入口，仓库页绑定远端和各副本，实例页把任务、组件与副本或运行位置连起来。反向从任务开始找实例，正向从设备查受影响的实例。

| 问题 | 应得结论与反例 |
| --- | --- |
| 继续开发 DATGS 后端，改成前端呢？ | [开发约定](/semantic/entities/projects/datgs/development-workflow.md)区分同一工作区下的 datgs-backend 与 datgs-frontend。目标分支 develop 和实际操作分支分开核对 |
| 改南网后端，能直接重启吗？ | [南网记录](/semantic/entities/projects/datgs/nanwang/worktree.md)提供独立工作树。检出源码时尚未配好运行环境，实时部署与重启权限要另查 |
| 做蓝藻训练，改蓝藻业务平台呢？ | 按[工作区路由](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/AGENTS.md)分别找 cyanobacteria_mae 和 cyanobacteria_platform。相同设备不能决定组件，挂载路径也不能充当远端工作目录 |
| 只改 Agent Yard，Git 根在哪里？ | [项目规则](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/AGENTS.md)和本次工作树共同确定范围。核对 Git 根是 LifeKernel，操作目录为 projects/agent-yard。不同子项目可共享同一副本 |

## 模块与接口

一个已获准访问的包对应一个本地 [MCP](https://modelcontextprotocol.io/docs/develop/build-server) 服务进程。MCP 是 Agent 调用工具的协议。服务通过标准输入输出与宿主通信。启动者指定包的绝对路径，调用者只传包内路径。整个包必须适合当前会话读取，目录筛选只控制召回。私人资料与共享任务按实际授权分别提供可读范围。

[服务入口](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/mcp_server.py)和命令行共用[检索核心](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py)。Markdown 保存事实，SQLite 全文索引和回链可以重建。旧 Wiki 仍走 0.2。Agent 优先用下面的工具，命令行供本地校验、重建和排查。[试用步骤](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/README.md)包含启动与测试方法。

| 工具 | 何时使用 | 返回与边界 |
| --- | --- | --- |
| `mneme_search` | 用词语找候选，默认取 3 条，可指定 semantic 或 episodic | 现用范围只召回 stable 且未过期的页面。结果含路径、摘要、核验情况和匹配原因。查重时可加 `include_draft=true`。显式查 archive 可找回历史材料 |
| `mneme_read_page` | 沿路径查原文，默认读完整页 | 返回原文与内容摘要值 revision，保留未知字段。旧页照原文返回，由 Jarvis 沿 superseded_by 核实去向 |
| `mneme_backlinks` | 更正、拆分或改名前找依赖 | 返回引用页、正文块位置或来源字段、片段和上下文。包含历史引用。导航页、保留日志、外部入口另查 |
| `mneme_save_pages` | 只在启动者明确启用可写模式时，提交整批已核对的页面 | 每页提交路径、完整正文和读入版本。新页指定空版本。返回已保存路径和索引状态。不能删除原件、重启服务或替用户做决定 |

[路径与可信度](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/okf03.py)按 [OKF 0.3](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md) 处理。未声明类型的说明文件略过。只有上次实质修改后或同一时刻的核验才适用于当前内容。只有日期时按 UTC 当天零点比较。无法解析的复核期限按过期处理。新包先验证 Mneme 实际使用的字段和关系，独立核对标题锚点及引文语义。

### 什么时候加 embedding

先记下关键词检索漏掉的问题。例如，问“上次客户单独开的那份代码在哪”，原文可能只写了“南网工作树”。用阶段 2 的同一批问题和标准答案，对照纯关键词与加入 embedding 后的结果。embedding 是用向量表示一段文字的意思，用来补充措辞不同的候选。

保持 `mneme_search` 对外调用方式不变。试验时从标题和正文小节生成向量，记录包内路径、章节、内容摘要值和模型版本。改写后重算变化的段落，移动或删除时清掉失效记录。先按相同的授权、范围和时效筛选，再按两组候选的排名合并，同一页只出现一次。向量缺失、不可用或版本不符时继续用关键词。原文读取、链接和设备选择都沿用确定的路径。

记录正确依据进入前三条的比例、错误实例数、查询耗时和索引开销。改写问法的召回确有改善，且精确路径、分支名、权限与历史排除均无回退时再启用。现阶段沿用全文检索，暂不安装模型、另建向量库或向外部发送私人内容。

## 批量写入与恢复

改名、合并或拆页时，由维护者先暂停该包其他写入，重新查回链，在独立副本预演。提交后复查回链和实际片段，再开放写入。这样能防止查完回链后又有人引用旧章节。Jarvis 准备新页、旧入口和入链修订，保护示例代码与历史引文，比较新旧链接实际目标与片段。已有缺页单列。普通改名的提交可以用同一批保存，递归改名还需验证子树、导航、同名冲突与替代链。当前工具保存明确给出的改稿，改名方案和完整性核对由维护者负责。

[批量保存](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/changes.py)与查询、直读、回链和同步共用本地包锁，默认最多等 10 秒。锁内再次核对每页的 SHA-256，冲突时重读并合并。先把原文和拟写入内容的摘要值保存到包根 `.mneme-pending.json`，再逐页原子替换。同步索引成功后删除清单。重复提交同样的内容不增加副本。索引同步失败时尝试恢复整批原文。

中断后，读者遇到未完成清单就停下。可写服务重启或再次提交时先逐页核实。文件仍是原稿就保留，确为本批写入才还原。出现第三种内容则先保留现场，列出冲突路径。恢复后重建索引，重试原批次。恢复清单含私人原文，与索引和临时文件一起排除在 Git 之外。停服后才清理派生索引，保留恢复清单。协作保证限于使用同一把锁的进程。直接编辑、外部同步和断电恢复需要单独验证。

## 运行环境怎样验收

在隔离的 Codex 配置里注册服务。先记录能否发现和调用工具。再用新的测试会话核对会话启动时提供了什么。给现有会话发送新消息，对照宿主事件和实际输入，核查能否在模型回答前注入近期变化及相关页面。写后同步钩子只负责更新索引。缺少输入前调用能力时继续显式检索，保留自动召回为待验证项。

2026-12-15 在本机 Codex CLI 0.177.3 做了隔离实验。临时配置仅指向本地模拟模型和样例 MCP 服务。按 [Codex Hooks 文档](https://developers.openai.com/codex/hooks/) 接入 `SessionStart` 和 `UserPromptSubmit`，后者用输入检索样例包。首轮请求里能看到工具声明、会话标记和周三的摘要。更改样例后恢复同一线程，再问一次，模型请求里保留旧摘要，同时收到了周五的新摘要。两种钩子在恢复时都再次触发。正式接入时每条动态摘要要附上来源路径和版本，明确最新值替代哪条旧记录。涉及行动时重读原文。随后用 [Codex App Server](https://developers.openai.com/codex/app-server/) 在同一条线程连续发送两轮消息。会话启动钩子触发一次，输入钩子触发两次，第二轮同时收到新旧摘要。桌面端、正式配置和模型在真实对话中能否选对最新版本仍待验证。

用两个独立会话回放[导师汇报改期](/semantic/entities/projects/lifekernel/memory-architecture.md#并行会话共享近期认知)。甲改为周五，乙下轮应采用新日期。乙更新另一项进度，甲应能读到两条变化。另测同时修改同一页、会话私有任务隔离和换模型接续。

## 首轮验收记录

2026-12-15，ThinkPad 本机，检索代码 `63816111f`，MCP Python SDK 1.30.0。现有 Wiki 继续使用 OKF 0.2。新包只用于隔离测试。

### 工具与并发

[自动化用例](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_mneme.py)与原有测试合跑，通过 39 项测试和 55 个子用例。两台 MCP 服务读取同一包，甲修改答辩日期后，乙的下一次搜索读到周五。两个写者持相同旧版本并行修改同一页，一个成功，一个收到冲突。批量保存中断后读者暂停，发现第三方改动时保留现场。清除冲突后恢复原稿，重试成功。一次普通改名测试由维护者提供新旧页和修订后的入链，保留标题片段与代码示例。

另在独占副本里移动 DATGS 入口与三个实例页。先用已经存在的项目名测试冲突，整批拒绝。换用空闲名称后，维护者准备四个新页、四个旧入口和一个引用页。整批保存后重试没有新增改动。重建索引前后，23 处内部引用的目标、片段和反向链接都通过核对。完整规范测试、保留导航页和长期多会话运行仍待验收。

### 开发环境关键词基线

从工作区路由、DATGS 两份开发记录和本机 Git 根构造 17 页样例，按项目、设备、仓库和实例建立链接。用反向链接逐段核对了 6 个实例的关系。检索默认取前三条。表中排名只统计实例页，未在远端执行开发或部署操作。

| 输入 | 应找的实例 | 排名 |
| --- | --- | --- |
| 继续开发 DATGS 后端 | 普通后端 | 2，第一条是 DATGS 项目入口 |
| 改 DATGS 前端 | 普通前端 | 2，第一条是 DATGS 项目入口 |
| 南网后端开发 | 南网工作树 | 1 |
| 蓝藻训练 | cyanobacteria_mae | 1 |
| 蓝藻业务平台 | cyanobacteria_platform | 1 |
| Agent Yard 开发 | LifeKernel 下的 projects/agent-yard | 1 |
| 上次客户单独开的那份代码在哪 | 可考虑南网，需核对客户身份 | 未召回 |

最后一题用来测试措辞不同的候选召回。即使找到了南网工作树，仍要根据上下文确认客户。下一组应该加上同一设备上的第二个客户和已经停用的副本，检查是否会误选。

### 中文审校和影子检索

小样本共两页。保留原有 stable 和 draft 状态，三版均显式包含草稿。以“蓝藻严重程度研究启动实施了吗”“RGB 能否直接判断密度”“步数实验为什么停止”“manifest 显示 running 是否仍在训练”四个问题检索。A、B、C 三版共 12 次查询，第一条均命中对应依据。另核对了原文的来源地址、正文数字和行内代码。样本中没有 RustFS 原件，也未测全库问答。

- [严重程度研究](/semantic/entities/projects/cyanobacteria/severity-research.md)的摘要写“未启动的实施”。“未启动”限制的是项目实施，调研已经发生。按第一课“四类词怎样组合”和第六课“完整读取限定”，改成“汤少坤提出结合覆盖面积与局部密集程度评估水华严重程度。他不主张按 RGB 深浅直接推断密度。项目尚未启动实施。”保留判断者和实施范围。
- [步数实验停止记录](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/MATCHED_RUN_STOPPED.md)写“SIGTERM 没有回写训练器 manifest”。信号在原句里成了执行写入的主体。改成“发送 SIGTERM 后，训练器 manifest 没有更新。其中的 `running` 是停止前的状态，不能据此判断实验仍在运行。”保留进程退出的独立核验，不推断内部故障原因。

## 阶段 3 交付与切换

[using-mneme](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/SKILL.md) 独立定义 Jarvis 怎样形成、运用与修正认识。[少坤在设计讨论中的要求](conversation://codex/01a271eb-9831-72c1-87e2-5710d4b382d8)是从零设计维护办法，同时共用检索底层。旧 using-wiki 继续服务正式资料。它的维护步骤、导航脚本、近期入口数量和宿主钩子均不构成 Mneme 的运行前提。

### 从一次更正看到下一次选择

假设少坤说“昨天陈老师说后端在新机上能跑了，我下周答辩先用旧机。上次我说要换，其实指的是演示数据”。这个例子里有三件事，各自需要不同的后续动作。

1. 将新机的消息记为转述，保留来源和时间。查明是哪位陈老师。日常默认是否迁移仍待核对。
2. 记录答辩这次选用的机器，并在准备答辩时核实数据版本。答辩结束后，这次选择退出近期事项。
3. 修正先前把“换数据”理解为“换机器”的地方，回查由此产生的建议和计划。下一次分别问答辩怎么准备、日常开发去哪里、当初为什么以为要迁机，应该能给出三个各有依据的回答。

重要经历本身也值得保留。例如少坤希望记得和家人散步的一晚，留下经历就够了。是否写入、是否影响行动、是否在聊天时主动提起，各有自己的判断条件。

### 从任务进入细则

| 需要回答的问题 | 判断依据 |
| --- | --- |
| 即使只说早上好，也该知道什么？什么时候淡忘？ | [接续与回顾](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/continuity.md) |
| 这次是现实发生变化、原记录有误，还是只改变了看法？ | [认识如何改变](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/revision.md) |
| 如何提出独立建议，如何确认双方真的有所进步？ | [理解人与自我修正](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/growth.md) |
| 一份材料怎样形成知识、方法或执行能力？ | [从材料和实践中学习](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/learning.md) |
| 此刻适用哪条约定，实际要用哪个实例？ | [行动前的判断](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/choice.md) |
| 这些认识怎样随时间展开，还能回到原话？ | [表达与组织](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/writing.md) |
| 如何在当前工具条件下读取、预演、校验与恢复？ | [本地存取](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/references/local.md) |

### 如何验证独立性

独立验收使用未继承 LifeKernel 工作区指令和项目钩子的全新会话。只切换工作目录仍可能触发本工作区的自动同步。评审者保留起始材料，给测试会话提供技能入口、对应细则、唯一可写的独占样例包和绑定到该包的 MCP 服务。同一案例逐轮沿用同一份包。评审者另存[行为验收题](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-mneme/tests/acceptance.md)，分轮给消息。核对实际读取记录、文件变化、下一次回答和相近反例。宿主自动注入、并发发布与跨会话可见性分别在具备条件时实测。单机样例不依赖这些能力。

试用只显式调用。正式切换前核对工作区入口、运行权限、定时复盘、自动触发和共享读写能力。旧入口保留到其最后一批资料完成切换，任何一批在同一时刻仅有一个可写来源。

## 迁移时逐页审校

先做三份可比的样本。A 是带版本记录的旧 Wiki，B 只改目录、元数据和链接，C 在 B 的基础上审校中文。用相同问题分别询问 A、B、C。A 到 B 的差异帮助定位搬迁或检索问题，B 到 C 的差异帮助查出改写对原意和召回的影响。留存输入、正确依据、实际命中、误选、耗时及注入字数。正式写入仍走旧入口。

每个原路径在同一份迁移清单中记录旧版本、目标路径或暂留原因。拆分时每个目标都追溯到原段落，合并时保留各自来源。每一页都交给 [chinese-pos-expression-audit](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/chinese-pos-expression-audit/SKILL.md) 审读，覆盖中文标题、摘要、正文、表格和图注。读完整页再改。先还原谁在什么条件下做了什么，再核对指代、否定、程度、时间、因果与结论强度。表达清楚的保留。

原话、逐字转写、代码、数字、分支、路径、来源键和 RustFS 版本地址逐项核对。结构性路径修复在 B 完成。C 改标题时同步修复对应锚点。原话需要解释时在引文外另写。实质改写更新生成记录，原有核验留作历史，重新核实后再写新的核验。不能把润色当成事实核验。

例如[南网原页](/semantic/entities/projects/datgs/nanwang/worktree.md)写“本轮准备了源码检出”，后句说明配置未完成。按第一课“四类词怎样组合”和第六课“完整读取限定”，把动作和当时的范围写清楚，建议改成“当时已检出源码。新工作树的 `.env`、依赖和运行服务尚未配置。”不能据此推断今天的服务状态。

对每个目标页记录“已改、保留或待核实”、关键改动和对应依据。出现两种解释时保留原句，列出缺少的条件。有遗漏、未解决的实质歧义、丢失的限定或新增错误链接时，暂留该范围。审校覆盖率按已审目标页数除以应审目标页数计算，切换批次要求 100%，无需为了凑改动数重写每页。

## 切换和回退

在实施切换前另行确认范围。旧 journal 中的经历按日期进入 episodic，项目和设备进入实体，跨项目原理和做法分别进入概念与方法。混合页面先保留入口、按独立阅读需求拆分。每个原路径在迁移清单中标明目标或暂留原因。核对外部引用、近期入口、宿主规则、定时任务、导出与 RustFS 指针。保留原始 Git 历史，不重传原件。[旧迁移脚本](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/migrate_wiki_layout.py)依赖旧目录前缀，只借鉴预演和逆向清单。

跨批引用在清单里记录两端。历史证据可以指向 `git://lifekernel/<提交>/<原路径>`。影响当前决策的依赖仍查现行入口，目标迁入同一包后再改成包内链接。每批切换时暂停该范围写入，备份原文和配置，补齐影子期增量。新增页和变化页按最终版本重做中文审校，补到迁移与回退清单，再校验链接、索引和关键问答。每一批只允许一个可写来源。失败则恢复原入口与调度，保留新包和清单。切换后已有新写入时先按清单反向合并并复核冲突，再恢复旧包写入。未完成的批次仍用旧入口。
