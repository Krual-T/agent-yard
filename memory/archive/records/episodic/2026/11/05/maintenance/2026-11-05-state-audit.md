---
type: Research Report
title: LifeKernel 现状盘点与整理顺序（2026-11-05）
description: 核对记忆、复盘、工作树与本地资料的实际状态，识别旧结论、失效引用和交付后的整理积压
tags: [lifekernel, maintenance, wiki, audit]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: local-audit
    resource: command://codex/lifekernel-state-audit/2026-11-05
    author: agent:jarvis
  - id: positioning
    resource: /semantic/entities/projects/lifekernel.md
  - id: memory-model
    resource: /semantic/methods/decisions/lifekernel-memory-model.md
  - id: placement
    resource: /semantic/methods/decisions/lifekernel-data-placement.md
  - id: review-state
    resource: /semantic/entities/projects/lifekernel-periodic-review-v2.md
  - id: git-worktree
    resource: https://git-scm.com/docs/git-worktree
  - id: eliminating-toil
    resource: https://sre.google/workbook/eliminating-toil/
  - id: documentation-compass
    resource: https://diataxis.fr/compass/
  - id: scheduled-tasks
    resource: https://learn.chatgpt.com/docs/automations?surface=app
---

# LifeKernel 现状盘点与整理顺序

截至 2026-11-05，LifeKernel 持续积累了可检索的知识和实际工具，内容归并、交付后回收及运行收尾已经落后于增长。优先整理会影响后续判断的旧状态、复盘运行与待交付现场，再处理目录和磁盘占用。

这份报告保存本轮诊断；处理顺序与根因判断由 Jarvis 提出，尚未经过本人审阅。本文没有授权或执行批量清理、自动化调整、Skill 合并或 Prompt 改写。

## 后续处理

2026-11-06，本人授权执行文末四项整理，实际结果见[整理回执](/episodic/2026/11/06/maintenance/2026-11-06-maintenance-closeout.md)。下文保留 11 月 5 日的采样与原判断。执行中进一步核对确认：技能地图原有 Kimi 退役说明已标明历史日期，整理重点是提升现行入口的可见性；两处 DARPA 原站点入口不可达，已接回既有答复与引用快照并保留文档 ID。

## 范围与口径

本轮在 `Shaokun.Tang-ThinkPad` 检查 LifeKernel 主工作区、其登记的任务工作树、本机已有自动化元数据和 RustFS 健康入口。主要依据为现有 Markdown、Git 状态、目录占用及只读 SQLite 查询。未读取整批原始证据或其他项目的完整对话，没有追加信源。

主工作区盘点期间从 `f812fd09` 更新到 `b4bb0195`，其他对话仍在写入。下面的数字是本轮采样快照，排除本报告自身和为写报告创建的工作树；整理执行前需重新读取受影响对象。大小采用 `du -h` 的显示口径。

| 对象 | 本轮观察 | 含义 |
| --- | --- | --- |
| Wiki 正文 | 530 篇 OKF 页面，其中 stable 314、draft 216 | 草稿包含合法的待聊复盘和研究记录，不能按比例认定积压 |
| Wiki 导航 | 190 份 `index.md`；另有保留文件和模块规则 | 正文与生成导航分别计数 |
| 内容分布 | 项目 90 篇、研究 198 篇；日志目录另有 228 份非导航 Markdown | 当前主要保存工作、研究与工具活动；日志也包含本人补充 |
| 项目顶层 | 28 篇，其中 `lifekernel*` 10 篇、`fayu*` 7 篇 | 仍存在可按主题归组的同类页面 |
| 登记工作树 | 主工作区之外 16 个 | 需要区分可回收现场与未交付工作 |
| 临时材料 | `tmp/` 约 1.9 GB、顶层 161 个目录 | 包含活跃任务、旧快照、截图和未完成复盘材料 |
| 仓库所在目录 | 合计约 31 GB，其中 `projects/` 约 27 GB | 外部项目与运行数据贡献了大部分占用，不能全部计为 LifeKernel 源码 |

## 基础能力仍可使用

`wiki-index check` 通过；`wiki-retrieval validate --wiki-root wiki --format json` 返回 530 篇文档、0 错误、0 警告。按既有用法检索“LifeKernel 整理 清理 维护 目录 积压”，能够找到定位、记忆规则、技能地图、数据策略及上次盘点。

RustFS 用户服务处于 running，`http://127.0.0.1:9000/health` 返回 HTTP 200。Wiki 正文、程序和证据存储的分工已有明确约定，原始证据也已有 S3 直读入口。服务健康检查覆盖本次可达性；恢复能力与独立备份需要按各自依据判断。

## 需要优先处理的问题

### 1. 当前结论出现了落后于实际配置的记录

[Jarvis 演进页](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)的“当前状态”和“下一步”仍写 v23，并声称激活链接指向 `jarvis-v23.instructions.md`。实际 `latest.instructions.md` 指向 `jarvis-v24.instructions.md`，Git 中已有 v24 发布提交 `3b55a90d`。从该页恢复助手当前行为时，会得到旧版本说明。

这类问题需要核对活动配置后重写当前结论，再把仍有回顾价值的旧决定留作历史。页面日期早、状态为 draft、文件较长本身，都不构成删除依据。

### 2. 页面迁移留下了实际失效的引用

排除代码块、行内代码、占位示例和本机无法核验的绝对路径后，发现 4 篇研究页共有 26 处相对路径无法在当前仓库解析：

- [蓝藻原图测试](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md)：1 处 Wiki 页引用。
- [蓝藻视觉复核](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md)：18 处图片引用。
- [DARPA 已发布说明审计](/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md)：5 处 Wiki 页引用。
- [DARPA 呈现复核](/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md)：2 处旧站内路由。

其中前 24 处出现了 `../../logs/home/Shaokun.Tang/...` 一类路径拼接；另 2 处需要恢复原站点的访问地址。这个数量来自静态候选扫描和原文核对，范围是当前相对路径；S3、外部 URL、远程主机路径及锚点没有做全量可达性验证。

格式与导航检查已经通过，这批引用仍然失效，说明本次修复需要直接验收引用目标。

### 3. 复盘的实际使用、产物和调度记录需要一起收束

[复盘主题页](/semantic/entities/projects/lifekernel-periodic-review-v2.md)今天已经保存本人反馈：复盘停下多天，消耗和耗时过大；10 月 26 日还记录了交流缺少意义、回应空间有限的反馈。恢复时应先确定值得持续投入的阅读与分析范围。

本地 Wiki 最新日事实和日分析为 10 月 20 日，最新本人补充为 10 月 21 日；周事实和分析到 W39，月事实和分析到 9 月。10 月 20 日本人明确暂停补旧日报；自动周月流程依赖完整下级报告，已有 W40 起受覆盖阻塞的记录。后续整理应遵守这项暂停决定。

本机 `~/.codex/automations/` 和 `~/.codex/sqlite/codex-dev.db` 仍登记四个 ACTIVE 自动任务。SQLite 中日报最后运行时间为 10 月 29 日，周任务为 10 月 24 日，月任务为 10 月 1 日；对应 next_run_at 分别仍停在 10 月 30 日、10 月 31 日和 11 月 1 日。最近多条执行记录为 `PENDING_REVIEW`。这些是本机宿主保存的状态，尚需确认当前实际使用的 App 是否继续消费这些登记；本轮没有重新调度。

整理应把“已准备材料、本人是否收尾、报告是否发布、宿主是否仍在调度”放回各自真实状态。自动任务的 `ACTIVE` 标签与已经发布的报告需要分别核对。OpenAI 官方[定时任务说明](https://learn.chatgpt.com/docs/automations?surface=app)也把任务状态和近期运行记录作为管理入口。

### 4. 已交付工作树存在明确的回收候选

16 个任务工作树中，14 个的 HEAD 已被本地 main 包含；其中 11 个在 Git 层面没有未提交文件，可以优先核查运行占用、忽略文件和配置的保留需要。示例包括 `agents-interactive-visuals`、`datgs-react-review`、`ai4ss-api-contract`。Git 干净且已合入是回收候选条件，实际删除仍须满足[开发协作规则](git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md#工作树回收)。

另 3 个已合入工作树仍有未提交内容：`ai4ss-naming-source` 有未跟踪草稿目录；`agents-workbench/codex-parity` 有多处源码与文档修改；`yard-ci-memory` 有未提交项目记录。其余 2 个工作树相对 main 分别还有 10 个、2 个独有提交，需要按来源和交付情况判断。它们均应保留现场。

主工作区也有其他任务和用户的进行中修改，而且盘点期间继续变化。本轮没有代为提交、覆盖或清理这些内容。

### 5. 最大的占用集中在旧工作台的试验现场

`projects/agents-workbench/` 约 20 GB，主要在 `.local/`；其中 `.local/workspaces/chat-mD5SDx/` 约 18 GB，包含多份 600 MB 至 1.4 GB 的运行试验与快照。`tmp/` 另有约 1.9 GB，内部包含 11 月仍使用的研究源码和复盘未完成材料。

旧工作台 [README](git://lifekernel/0e8ed4599044f4035d4ade2a9d0f90ae366d988c/projects/agents-workbench/README.md)明确：开发入口已迁至 `projects/codex-yard/`，运行数据和 Chrome 配置仍留在旧目录。清理时应先定位可重建快照及其消费者，逐项处理；历史目录名和体积不能代替数据归属判断。

[RustFS 运维说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md#运维与恢复边界)及总待办仍将独立设备备份列为未落实。后续核对备份时，应确认实际目标设备、最近成功记录和可恢复对象；本轮只核验了本机服务健康。

### 6. 旧整理建议尚有尾项，页面也在重新变长

[10 月 19 日目录复查](/semantic/methods/decisions/lifekernel-memory-model.md#目录整理复查)已经指出分组覆盖不足、后续写入没有持续落实，当时项目顶层为 21 篇。本轮看到 28 篇，LifeKernel 与 Fayu 仍集中平铺。把这两组内容归到自然主题目录，可以减少查找与共同维护的成本。

部分入口重新承载了大量过程与资料：[跨对话工具报告](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)约 9,056 行，[提问前判断记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md)约 1,095 行，[AI4SS 开发 Checklist](/semantic/entities/projects/datgs/ai4ss-development-plan.md)约 933 行。长度用于定位审阅对象；整理时应按“当前结论、历史决定、操作参考、原始样本”的实际用途判断哪些内容需要独立回看。提问前判断记录的位置由活动 Prompt 明确要求，其组织方式调整需要连同消费者一起讨论。

[总待办](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/TODOS.md)中的存储迁移和 Hook 条目，仍把已实现成果、剩余迁移与真实验收悬项放在同一未完成条目中，后续恢复时需要重新读长段过程才能定位剩余工作。[技能地图](/semantic/entities/projects/lifekernel/skills-map.md)也保留了 10 月 22 日的方法入口归并建议，具体迁移尚未获批。它们适合逐主题收尾，不应在这次盘点中直接扩成新改造。

## 根因判断

本轮看到三个相互关联的原因：

1. **写入偏重追加。** 新进展不断进入主题页，旧的“当前状态”及结论没有在同一次写入中全部归并，造成版本说明落后和大页积累。
2. **交付后的收尾存在积压。** 已合入工作树、试验快照、迁移余项没有全部完成归属确认和回收，恢复旧任务时需要重新判断。
3. **运行成本和实际使用价值出现了偏差。** 复盘完整性、跨期依赖和材料准备带来持续投入，本人的耗时、消耗及交流体验反馈需要优先进入流程取舍。

这与此前主动整理规则、存储分工和工具能力已经存在的事实相符。后续应把这些既有约定落实到具体旧结论、现场与运行入口。[旧演进 Skill](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)已按本人反馈退役；本报告建议直接处理已查明的问题。

## 建议顺序

1. **先收束复盘。** 确认本机任务登记与当前 App 的关系，结合本人最新反馈确定保留的准备范围和运行方式；历史补证继续遵守暂停决定。
2. **修复会误导回忆的内容。** 更新 Jarvis 当前版本说明，修复上述 4 页引用，整理直接相关主题的现行结论与历史。
3. **处理交付现场和恢复保障。** 先核查 11 个工作树候选的占用与本地数据；确认未提交、未合入成果的归属；核实独立备份的真实状态。
4. **归并主题，再筛选占用。** 补齐 LifeKernel、Fayu 分组，按用途处理大页；最后逐项筛选工作台快照和 tmp 材料，保留仍有消费者及独有价值的内容。

具体做法可复用 Git 的[工作树移除流程](https://git-scm.com/docs/git-worktree)、Diátaxis [按读者用途区分文档](https://diataxis.fr/compass/)的方法，以及 Google SRE [从来源减少重复维护负担](https://sre.google/workbook/eliminating-toil/)的原则。下一轮应以已识别对象为范围，每项完成时同步修正文档、引用和交付状态。

## 本轮验证与边界

- 运行现有 Wiki 导航检查和 OKF 校验，实际执行记忆检索。
- 对登记的 16 个任务工作树逐一读取 Git 状态、相对 main 的提交差异及最后提交。
- 对目录占用进行分层读取，对失效引用回看原文，对自动化仅查询既有配置与 SQLite 元数据。
- 未运行应用回归、重启服务、发送消息、变更定时任务或删除数据。本文及其生成导航是本轮分析的新增交付物。
