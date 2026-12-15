---
type: Research Record
title: "Wiki 索引同步 Hook：触发、反馈与规则迁移"
description: "研究记录：Wiki 索引同步 Hook：触发、反馈与规则迁移；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/codex-hooks/wiki-index-sync-design.md"
    author: project:lifekernel
  - id: sync-timeout-diagnosis-20261125
    resource: conversation://codex/01a211ac-b4d2-7d92-ae0c-9b595d12c00c
    author: agent:jarvis
    title: 当前 Wiki 规模下的同步耗时、并发超时复现与恢复
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
---

# Wiki 索引同步 Hook：触发、反馈与规则迁移

日期：2026-10-19，Asia/Shanghai。状态：已实现并合入 `main`，40 项测试通过，主工作区配置已启用且受信任；现有 App 会话待重新加载后验收真实工具事件。实际部署状态见 [Wiki 运行层记录](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)。

目标仓库：`Shaokun.Tang-ThinkPad:/home/Shaokun.Tang/Projects/LifeKernel`，`main`。实现核查基线为 `41878f9`；本次修订时主分支为 `1df35d1`，已有其他主题未提交内容保持原样。需求来源为[当前对话](conversation://codex/01a152a8-efcb-76e1-8df7-2dfe2ef8335d)：明确触发、模型反馈和手动规则；本人随后明确要求只使用 `PostToolUse`，移除其他生命周期触发。

## 结论

只配置一个同步执行的 `PostToolUse` Hook，在当前 LifeKernel 工作树的 `apply_patch`、`Bash` 工具完成后检查实际导航与检索状态，需要时直接同步。首版沿用本项目已有的文件编辑和 CLI 调用路径；不配置其他生命周期事件，不记录 dirty 标记或等待收尾。

自动同步只维护派生导航和检索数据库。模型继续负责记忆内容、来源、近期入口选择及 Git 提交归属。常规路径为先编辑、等待工具及其同步 Hook 完成，再审阅和提交本次正文与导航；模型不用重复执行三条同步命令。`wiki-index ensure` 是 Hook 和故障处理共用的入口。

无变化时保持安静。同步实际处理了 Wiki 变化、产生导航文件或遇到失败时，提供短而具体的结果。Hook 不替模型暂存、提交或判断记忆的真实性。

## 实施前基线与对应改动

| 仓库事实 | 本次处理 |
| --- | --- |
| [`wiki_index.py`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/scripts/wiki_index.py) 的 `plan_sync` 生成并校验导航计划，`check_state` 检查实际结果；`sync/add/remove` 共用导航生成逻辑 | 复用这些能力，在同一工具增加 `ensure`，直接生成计划并在结束时检查，统一手动入口和 Hook 调用 |
| `add/remove` 已同步导航；`apply_plan` 目前会重写计划里的全部输出，包括内容相同的文件 | 按实际内容跳过相同输出，使已经完成的同步自然复用，避免通过识别上一条 shell 命令判断是否需要再跑 |
| `wiki-index` 有规划前置条件、单文件原子替换和失败回退，但没有跨进程导航锁 | 为所有导航 CLI 写入口共用一把工作树内的锁；调整快照取得时点和并发检查，见后文 |
| [`core.py`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py) 的 `query_index` 会调用 `sync_index`；后者包含完整 OKF 校验、文件元数据比较、`.okf/build.lock` 和 SQLite 原子替换 | 直接复用。不在查询前额外加 `PreToolUse` Hook，不增加另一套检索新鲜度状态 |
| 检索 `status` 的 fresh 主要描述被索引的概念页，不覆盖全部保留文件的 OKF 校验 | `ensure` 调用现有 `wiki-retrieval sync`，直接消费其 `fresh` 结果；不以 `status=true` 取代校验 |
| 根 `AGENTS.md`、`using-wiki/SKILL.md`、Wiki 运行层说明都写有手动同步流程 | 已替换为自动与显式 `ensure` 两种条件流程；宿主事件验收完成前继续显式同步 |

2026-10-19 在当时 84 篇概念页的工作区实测：`wiki-index check` 约 0.38 秒，检索 `status` 约 0.27 秒，已新鲜时 `wiki-retrieval sync` 约 0.53 秒。这是一次本机样本，不能视为延迟上限。工具后检查比每轮检查更频繁；实现后测完整 Hook 在真实编辑流程中的耗时。首版用两个已知工具名称限定调用范围，不引入 shell 命令语义分析器、文件监听器、内容哈希、持久化扫描快照或后台服务。

## 什么时候触发

工具后统一调用同一个适配脚本，`matcher` 为 `^(apply_patch|Bash)$`，使用同步命令 Hook。执行顺序为：

1. 模型工具完成；核对执行根目录确实属于启用此配置的 LifeKernel 工作树，其他项目退出。
2. 对该工作树调用 `ensure`，检查 Wiki 页面、最近入口及检索配置对应的真实状态。Shell 是否包含“wiki”字样、是否成功退出，都不能代替文件检查；失败的命令也可能已经写入文件。
3. 内容已经一致时不重写输出；需要同步时当场完成，然后才将 Hook 结果交还模型。

每个匹配的工具调用都会检查，包括只读的 Bash 命令；这项明确开销换来较短且可靠的实现，不假装能从任意 shell 文本判断实际写入。`.okf/` 缓存及锁不作为正文输入，已有生成导航按输出比较。一次工具调用中可批量修改多篇页面，Hook 在这次调用后统一处理。

官方确认 `PostToolUse` 覆盖上述工具及 code mode 的嵌套调用，并可在 Bash 非零退出后触发；异步 exec 的完成事件及模型反馈仍需在当前 App 验收。[官方 Hooks](https://learn.chatgpt.com/docs/hooks#posttooluse)

模型收到并处理编辑工具的 Hook 反馈后，才能发起暂存和提交。单条 shell 命令内修改并提交时，事后 Hook 来不及补齐本次提交；同一个 code mode 脚本内连续调用编辑和提交工具时，附加上下文也不会让同步失败拒绝编辑工具的 Promise。普通流程应在收到编辑及同步结果后，再发起提交；上述批处理场景必须在暂存前显式执行 `ensure`，仅在其确认同步完成后继续。

外部编辑器直接写文件、中断导致工具事件没有完成、以及其他未接入的写入工具，不承诺即时自动同步。下一次受支持工具完成后会检查现状；也可显式 `ensure`。已有 `wiki-retrieval query` 继续自行同步搜索索引，但不负责 Wiki 导航。此边界无需增加其他 Hook。

## 模型需要知道什么

项目规则说明自动同步职责和适用宿主，不再配置启动时的能力声明。实际部署记录必须注明哪些宿主已验收并启用；尚未部署、明确关闭或出现故障的环境继续使用显式 `ensure`，不能将源码中的配置等同于所有环境都已生效。

反馈统一使用 `PostToolUse` 的 `hookSpecificOutput.additionalContext`，按三种结果处理：

1. **没有变化**：合法空成功结果，不占模型上下文。
2. **完成了实际同步**：给一句结果；若生成导航发生变化，附实际修改路径，最近入口变化时附新入口。模型据此审阅本次 Git 范围，日常用户回复无需重复播报同步成功。
3. **未完成**：给出失败阶段、文件、错误摘要以及是否已有导航输出。多步编辑的中间状态可能暂时不符合 OKF，模型完成或修正编辑后，由下一次工具后检查或显式 `ensure` 恢复；不能误报为已同步。

以上信息保留原工具结果；不返回 `decision:block`、`continue:false`，也不借退出码 2 把原工具结果替换为 Hook 失败。模型已经处于工具调用后的继续过程，无需增加结束时的再次唤起机制。工具后反馈和同步等待的真实行为以 App 验收为准。[官方输出协议](https://learn.chatgpt.com/docs/hooks#posttooluse)

## 同步入口、并发和完成条件

`ensure` 位于现有 `wiki-index` CLI，供 Hook 和显式故障处理共用。Hook 适配脚本只解析事件、定位当前工作树和映射输出，不另建索引服务。配置放进项目现有 `.codex/config.toml`，脚本归属于 `using-wiki`，避免同时维护两份 Hook 配置。会话工作树之外的绝对路径编辑需显式指定 `ensure --project-root`。

`ensure` 的顺序为：

1. 定位明确的 LifeKernel 工作树，获取其 `wiki/.okf/navigation.lock`。不同工作树各自同步；同一工作树的 `ensure/sync/add/remove` 写入串行。检索内部仍使用既有 `build.lock`，固定按导航锁、检索锁的顺序获取。
2. 取得规划前输入快照及文件集合，直接调用 `plan_sync` 生成导航计划，只应用内容不同的输出。已有 `add/remove` 的结果自然复用；不先运行一次重复渲染导航的 `check_state`。结构或来源错误原样返回，不能擅自删除页面、补造来源或改变近期入口排序来通过检查。
3. 调用 `wiki-retrieval sync`，复用完整校验和索引更新。不再追加独立 `validate/status`；检查返回的 `fresh`，不能把进程退出码 0 直接等同于数据新鲜。
4. 统一核对本次处理期间的源输入，并用 `check_state` 检查最终导航。成功返回当前工作树、导航实际变更路径及 `fresh=true`；失败区分导航、检索、并发变化和锁等待。后续阶段失败时，也保留并报告此前已经发生的导航变更。

同步过程使用现有文件快照能力对比输入，不增加哈希。导航规划的快照要在生成前取得，并覆盖文件集合；应用前核对，防止“输出已基于旧正文生成，却在最后才记录新正文快照”。最终核对包含本轮源页面变化和新增、删除、移动。生成的 `index.md`、数据库与锁不会被当作新的正文编辑；最近入口是由工具维护的独立输入与输出，比较时按本次预期结果处理。

发现并发变化时重新读取并补做一次；第二次仍变化则返回未完成，保留当前正文和可恢复的派生结果。锁等待和子进程共用 `ensure` 的 20 秒预算；适配器等待命令最多 25 秒，Hook 总超时 30 秒，为失败反馈保留时间。实际宿主耗时仍按部署验收记录。

导航锁只协调参与协议的工具，不能锁住外部编辑器或直接文件编辑。同一工作树中直接改写整个 `AGENTS.md` 与导航生成仍需遵守文件所有权和任务协作；首版不声称能对任意外部写者提供全文件事务。必要回归覆盖已有原子写入、前置条件与失败回退。`apply_plan` 的失败回退改为只处理本次实际写入、且当前内容仍等于本次输出的文件；检测到其他写者的变更时保留该文件并报告，不能按旧快照恢复全部计划输出。

导航与检索数据库不组成一个事务。导航成功后，检索校验或发布前失败会保留已生成导航及原数据库；数据库原子发布后仍可能返回不新鲜或状态读取错误，此时不能承诺原数据库未变。统一报告本次同步未完成，由后续 `ensure` 重新校验和同步。检索工具自身负责临时数据库及原子发布，Hook 不额外备份或回滚检索数据库。

## 现有规则怎么改

部署验收通过后，将根 `AGENTS.md` 中“更新 Wiki 后运行三条命令”的段落替换为以下语义；详细命令与失败说明放在 `using-wiki`：

> Wiki 正文更新、来源整理及近期入口选择由模型负责。已验收启用本项目 Hook 的宿主，在 apply_patch 和 Bash 工具完成后自动维护导航、执行 OKF 校验并同步搜索索引，普通编辑后无需重复调用同步命令。模型收到并处理编辑工具的同步结果后，再审阅、暂存和提交本次正文与生成导航。未启用的环境、不受覆盖的写入或同步失败时，显式运行 wiki-index ensure；单条 shell 命令或同一个 code mode 脚本内连续编辑并提交时，在暂存前显式执行该入口，仅在确认同步完成后继续。wiki-index add/remove 继续用于模型决定的近期入口调整。自动同步不改变来源、隐私和 Git 提交边界，也不执行自动 commit 或 push。

同步修改：

- [根 AGENTS.md](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/AGENTS.md)：保存职责和接管/回退规则。
- [using-wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md)：说明 `ensure`、`add/remove` 和自动场景；底层三条命令作为诊断入口保留，不再作为每轮强制仪式。
- [Wiki 运行层记录](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)：更新真实部署状态并引用统一说明，删除与新流程冲突的手动必跑表述。
- [TODOS.md](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/TODOS.md)：实施时按最终设计更新完成标准；验收通过后才勾选完成。

未启用 Hook 的其他宿主仍有显式入口。不要把 LifeKernel 的接管规则写进通用 `okf-retrieval` 或 DATGS 集成模板；它们没有同一套运行环境。

## 落地验证与回退

先在隔离临时工作区验证真实运行端的 `PostToolUse`：工具匹配、同步等待、额外上下文及原工具结果保留。CLI 开关与官方协议只支持设计依据，不能替代当前 Codex App 的行为验证。

验收场景直接对应本方案的承诺：

- 每次受支持工具完成后检查；一次调用批量修改多篇页面时统一同步。未变化时不重写导航或重建 SQLite。
- 新增、删除、移动、正文和标题修改均能被发现；已执行 `add/remove` 的导航自然复用。
- apply_patch、Bash、code mode 嵌套调用、先写文件后非零退出及长命令完成后的事件均按约定处理；外部修改由下一次受支持工具检查或显式 ensure 补齐。
- 两个会话同时维护导航、同步期间又有正文变化、工作树互相隔离；失败回退不覆盖其他写者。
- OKF 错误、缺少命令、锁占用、子进程失败、`fresh=false` 都返回具体状态，保留原工具输出；中间编辑状态允许通过下一次修改恢复。
- 数据库发布后源文件继续变化时报告未完成，保留实际发布结果，反馈不得声称数据库已经回滚；后续阶段失败仍报告此前的导航变更。
- 无变化静默、实际同步结果、最近入口变化与错误反馈分别验证；不能只验证 JSON 形状。测实际工具调用延迟。
- 模型先收到并处理编辑的 Hook 反馈，再提交本次正文与生成导航；单条 shell 命令或同一个 code mode 脚本内连续编辑并提交时，显式 ensure 未确认完成就不得继续暂存或提交。Hook 自身没有 Git 写操作。

2026-10-19 已完成：40 项 Using Wiki 测试、Skill 校验、主工作区真实同步及无变化 Hook 脚本计时（约 1.18 秒）。测试包含真实检索 CLI 和独立 Hook 进程，并发、错误恢复及返回协议；没有把合成事件当作真实 App 事件验收。项目配置已通过 Codex `/hooks` 信任，app-server 返回 `enabled=true`、`trustStatus=trusted`。

本轮既有 App 会话的临时页探针未触发自动同步；探针已清理并恢复 `fresh=true`。需重新加载会话后继续验证上述真实事件、同步等待与上下文送达，当前会话显式 `ensure`。回退时移除本项目新增的 Hook 配置，按未启用流程执行；正文、近期入口和既有检索工具继续使用。只产生派生索引和导航，无数据迁移及外部上传。

独立审阅：原方案已修正数据库发布后的失败语义、重复导航扫描及回退范围，并通过限定范围复审。2026-10-19 按本人要求改为单一 PostToolUse 入口；本次限定复审确认触发、反馈及规则迁移主线成立，并要求补齐同一个 code mode 脚本内连续编辑和提交的顺序约束，本文已补入规则及验收，修订后限定复审通过，无剩余修订项。同步核心沿用已审范围。实现的自动化测试位于 `using-wiki/tests/test_wiki_index.py` 与 `test_wiki_sync_hook.py`；设计审阅和脚本测试不代替真实 App Hook 验收。

## 2026年11月25日超时诊断

当前 Wiki 有1,090个 Markdown 文件，共约13.13 MB。正式主目录手动完整同步实测11.07秒并返回 `ok=true, fresh=true`；另一次分阶段测量总耗时12.444秒，其中导航规划3.772秒、检索同步4.901秒、最终导航检查3.486秒。原20秒预算同时承担等锁与完整流程，在并发修改触发第二轮时会耗尽；等待同一导航锁的其他 Hook 也会超时。诊断时两把锁均已释放，成功状态缓存与实际文件一致。

独立副本中，在首轮检索完成后修改一页，在20秒预算下，耗时20.612秒后返回未完成；60秒预算下两轮用36.916秒完成并返回 `fresh=true`。此前 Yard 输入区任务的正式主目录同步也曾耗时33.593秒，自动 Hook 先后报告 `lock`、`concurrency` 阶段超时。恢复可使用 `wiki-index ensure --project-root <实际工作树> --timeout 60`，并核对退出码、`ok` 与 `fresh`。本次未修改自动 Hook 的20秒设置，性能与并发处理仍需修复后验收。

同期另有命令定位错误：任务调用了不存在的 `.venv/bin/wiki-index`，退出码127；当前 ThinkPad 可用入口为 `~/.local/bin/wiki-index`，先用 `command -v wiki-index` 确认，不假定每个工作树都有该虚拟环境。
