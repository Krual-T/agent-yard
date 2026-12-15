---
type: Note
title: "DARPA Agent 评测与 Langfuse 平台"
description: "DARPA 单项目评测；保留两套题集（共 24 题）与 Codex 复核，清除额外裁判和测试残留，按概览、逐题结果、复核依据阅读"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:39:11+08:00"
sources:
  - id: evaluation-cleanup-readability-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-evaluation-cleanup-readability
    author: process:codex
  - id: langfuse-usage-audit-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-evaluation-usage-audit
    author: process:codex
  - id: langfuse-browser-audit-20261021
    resource: command://local/chrome/darpa-evaluation-20261021
    author: process:codex
  - id: langfuse-evaluation-docs
    resource: https://langfuse.com/docs/evaluation/overview
    author: organization:langfuse
  - id: langfuse-score-analytics-docs
    resource: https://langfuse.com/docs/evaluation/scores/score-analytics
    author: organization:langfuse
  - id: unified-project-eval-environment-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-darpa-eval-environment
    author: process:codex
  - id: execution-flow-inspection-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-evaluation-execution-flow
    author: process:codex
  - id: validation-project-removal-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-langfuse-validation-project-removal
    author: process:codex
  - id: migration-validation-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-langfuse-evaluation-migration
    author: process:codex
  - id: browser-observation-20261020
    resource: command://local/chrome/darpa-evaluation-20261020
    author: process:codex
  - id: owner-evaluation-optimization-20261020
    resource: conversation://codex/01a1582a-83dc-7783-bc07-fa26a73bc02a
    author: human:tang-shaokun
  - id: owner-quality-reflection-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: owner-evaluation-ui-20261017
    resource: conversation://codex/01a14a33-53dc-7de2-9c15-6c0d2546252a
    author: human:tang-shaokun
  - id: evaluation-ui-prototype-20261017
    resource: /episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md
    author: system:jarvis
  - id: evaluation-ui-implementation-20261017
    resource: /episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md
    author: system:jarvis
  - id: external-evaluation-advice-review-20261017
    resource: /semantic/concepts/agents/evaluation-advice.md
    author: system:jarvis
  - id: benchmark-dataset-release-20261017
    resource: /episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md
    author: system:jarvis
  - id: owner-live-benchmark-corpus-20261016
    resource: conversation://codex/01a14418-2416-7782-a6a4-892e2d16f264
    author: human:tang-shaokun
  - id: owner-standalone-agent-evaluation-20261016
    resource: conversation://codex/01a1427e-484f-72d2-b1f5-8377ee18391e
    author: human:tang-shaokun
  - id: benchmarking-evaluation-implementation-20261016
    resource: /episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md
    author: system:jarvis
  - id: owner-agent-evaluation-boundary-20261016
    resource: conversation://codex/01a1427e-484f-72d2-b1f5-8377ee18391e
    author: human:tang-shaokun
  - id: owner-benchmark-metric-boundaries-20261016
    resource: conversation://codex/01a1427e-484f-72d2-b1f5-8377ee18391e
    author: human:tang-shaokun
  - id: benchmarking-s01-real-run-20261016
    resource: /episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md
    author: system:jarvis
  - id: owner-first-principles-benchmark-20261016
    resource: conversation://lifekernel/2026-10-16-benchmarking-first-principles
    author: human:tang-shaokun
  - id: benchmark-first-principles-research-20261016
    resource: /semantic/concepts/agents/evaluation-benchmarks.md
    author: system:jarvis
  - id: benchmarking-presentation-review-20261014
    resource: /episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md
    author: system:jarvis
  - id: benchmarking-s01-judging-trial-20261014
    resource: /episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md
    author: system:jarvis
  - id: benchmarking-eval-draft-20261014
    resource: /semantic/entities/projects/darpa/benchmarking-eval/README.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA Agent 评测与 Langfuse 平台

## 当前使用与清理（2026-10-21）

汤少坤明确要求去掉 DeepSeek 裁判、多余题集和残留实验，并指出 Langfuse 界面复杂、不知道应该看什么。当前使用同一 DARPA 项目；外部 Codex 主持执行，独立 Codex 复核并提交，人工可追加正式裁决。

阅读顺序为“整体表现 → 逐题结果 → 复核依据”：

1. [评测基准概览](http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/dashboards/cmvhjkbm90005ml30d3wymm7p?dateRange=1792108800000-1792281600000)固定展示 2026-10-17 已完整复核的主场景和辅助诊断。主场景为 2 题完成、4 题部分完成，辅助诊断为 9 题通过、9 题未通过；这些是历史基准，不能代表后续 Agent 版本成绩。
2. [实验结果](http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/experiments?dateRange=90d&viewId=cmvhkgy1t000fml309j0tmltq)显示题集、运行时间与尝试次数，已保存简洁的“评测结果”视图。打开批次看逐题表现，比较时选择相同题集和规则。
3. 打开一道题，在左侧展开分数，点击 `delegated.review` 旁的气泡图标，阅读完整复核。单题分数的 `comment` 显示原复核理由，完整说明包含任务检查、问题原句、位置、证据和纠正事实。完整结构继续保存在 `metadata.review`，分项增加 `metadata.run_id` 供概览限定批次。

DARPA 的 `/agent/evaluation` 提供上述阅读顺序和入口。题目、参考、答卷和评分由 Langfuse 原生对象保存，主场景按完成程度、事实和引用分别解释。

### 已证实的调用与结果

- `eval` 是评测服务主动传入的观测环境标签，实际仍运行同一 DARPA 服务；它不进入模型输入。新评测、追问恢复、子 Agent、收卷和评分沿用该标签，支持筛选和保留策略。具体接口见下方“实际调用与轨迹归属”。
- 外部 Codex 主持启动与追问，独立 Codex 复核后显式提交；后端没有自动启动 Codex 的实现。`host_model`、`review_model` 记录运行条件。CLI 的 `prepare` 只准备，`run` 只读索引，逐题 `start` 才开始做题。
- Codex 提交 `POST /api/agent/benchmark-evaluation/items/{id}/reviews` 后，后端向 Langfuse `POST /api/public/scores` 发布。完整评审为 TEXT score `delegated.review`：`stringValue` 表示裁决，`metadata.review` 保存逐项理由、问题原句、证据位置、模型与独立性。`delegated.verdict`、`delegated.task_completion`、`delegated.factuality`、`delegated.traceability` 等分项供原生统计；诊断题另有 `delegated.required_coverage`、`delegated.critical_errors`。评分关联收卷实验根 observation，来源显示为 `API`。仅在聊天里给结论不会自动写入，需提交并确认 `publication.status=published`。
- 线上读取到 34 份 `delegated.review`。抽查 S06：score ID `5d7399e1-9dc6-48dd-b303-54894b0789e6`，评审模型记录为 `gpt-6-astra`，裁决 partial，包含 WEAR 功耗范围、L2M 与硬件 RFI 关系等具体问题及原文核查依据。[对应收卷 observation](http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/traces/c2fef7bf160249aab379aa1209c1e2f4?observation=b379aa1209c1e2f4)。

### DeepSeek 自动裁判与正式评审

7 个 `judge.*` evaluator、3 条自动评分规则和专用 `darpa-deepseek` 模型连接已删除。被测 DARPA Agent 的模型配置保持原样；独立 Codex 和人工复核继续使用。Langfuse 支持外部 API/SDK 评分，迁移不要求配置额外内置裁判。

此前额外裁判的验证证明了 Worker 执行和分数关联，缺少代表性人工／独立 Codex 标签的校准证据。Langfuse Skill 要求按目标选择评分方式，采用 LLM-as-a-judge 时先校准。本轮按本人要求保留 Codex 独立复核。

持久配置脚本只维护五个人工标注定义，入口为 `evaluation/benchmarking/configure_langfuse_annotations.py`；主持 Skill 与说明文档同步使用当前复核流程。

### 题集与测试残留

原生 Datasets 保留 **Benchmarking 主场景基准**（6 题，ID `cmvgpa3c3002nqa2z3vk95dke`）和 **Benchmarking 辅助诊断基准**（18 题，ID `cmvgpa48b002rqa2zn7i2o637`）。题集名称去掉 UUID，原 ID 保留。S01 验证题集 `cmvgpa3y7002pqa2zbbcan2cx` 已删除，S01 仍是正式主场景中的题目。

已删除 S01 实验 `2f4c799d-f91a-401d-99cf-bf878830344c:1` 和验收残留 `fafa07a3-dec3-4187-abd4-04670d009c67:1`，对应两份收卷 trace 和 14 条评分已从在线查询清除；S01 的后端控制记录一并清理。保留 5 次真实历史评测、54 条逐题记录、172 条评分，包括中断和取消历史，没有重新运行 Agent 或重新判分。

操作前备份在 `fayu-dev-tsk:/home/tsk/backups/darpa-eval-cleanup-20261021/`，包含 Langfuse PostgreSQL dump、题集、实验、完整答卷、评分、裁判配置与 DARPA 控制记录。dump 清单可读取，未做完整恢复演练。官方 trace 删除不保证清除所有独占 OTLP 原件，本轮没有声称备份和底层对象已物理擦除。

### 页面与原生分析能力

数据已经接入原生实验统计。主场景实验列表可显示三次实验、分项均值和趋势，并支持[逐题比较](http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/experiments/results?baseline=70fa1501-fbc0-4e87-a22c-21710f8bba68%3A1&c=10add42c-d8c8-472b-a82a-6c6f278c216b%3A1)；最新历史批次仍为完成 2 题、部分完成 4 题，事实质量均值 1/2、引用质量均值 0.5/2。这些是 2026-10-17 的成绩，均值不换算准确率。

阅读时仍需注意：

- 完整答卷仍是包含执行过程的快照，S06 的 root output 约 33.6 万字符。本轮补充可读复核说明，长报告正文与过程的进一步分离仍可改善。
- 时间范围必须覆盖所看批次。上方概览链接带固定日期范围，实验入口带 90 天范围；全项目跨批次分数不能当作一次正式评测的通过率。
- 实验成本显示 `not recorded`；收卷 root 没有 model usage/cost，真实执行 trace 与收卷 trace 分开，缺失成本不能解释为零成本。
- `human` 优先于 `delegated_agent` 的正式裁决仍在 DARPA 汇总逻辑内；原生图表不会自动执行业务优先级。本次固定概览只统计指定批次的 `delegated.*` 类别／数值分项。

题集和实验名称、评分说明、原生概览和阅读入口已完成整理。概览用条形图直接显示裁决与数量，质量分使用逐题表格，明确 0–2 的含义；浏览器已确认 S06 的完整复核能够打开。原生长说明仍在较窄弹层中阅读，跨题不足归纳、成本关联和长答卷的阅读仍可继续优化。

最终在线数据逐字段核对通过：54 条实验记录、172 条评分、两套题集与 24 道题的身份、版本、输入、参考答案、答卷、评分值、历史时间及原始评审保持不变。仅更改展示名称、复核 comment 和用于统计的 run_id；没有重新运行或判分。验证结果为 `preservation-verification.json`，归档于本轮备份目录。

开发服务已更新至 fullstack `develop@67f7beeb`、backend `develop@49092423`。后端提交门禁 225 passed、35 skipped、7 deselected；外部 Langfuse 读写由上述真实数据核对补充验证。前端 ESLint、TypeScript、生产构建及 63 个页面生成通过，前端 `/login`、后端 `/docs` 与 `/openapi.json` 均为 200；正常浏览器登录后确认新阅读入口及目标链接。未推送这些提交。

## 本轮接续（2026-10-20）

汤少坤表示准备开始优化 Agent 评测，希望接续此前关于 DARPA 的讨论，要求 Jarvis 实际截图、查看现有页面并提出想法；随后讨论 Langfuse 的题集、标注和评估接口，并明确要求全面迁移。此前确认的“概括各维度表现、看具体题目、分析不足”是本轮需求讨论的起点。既有成绩来自 2026-10-17，不能当作后续 Agent 版本的当前表现。

### 迁移前页面观察

2026-10-20，Jarvis 在正常 Chrome 中登录并实际查看主场景与辅助诊断总览、逐题列表、S01 回答／参考资料／查找过程、评测记录、两次主场景比较及已发布试卷。截图保存在本会话可视化目录，未修改应用代码、题集或正式评分，也未发起新评测。

页面显示最近主场景运行于 2026-10-17 00:23:07，仍为 2 次完成、4 次部分完成，6 次均存在非关键事实错误，来源完整的为 0 次；诊断为 9 次通过、9 次未通过。任务完成、事实和引用分别呈现，评分身份与历史保留，工具记录可以查看，现有结构提供了继续优化的基础。

本轮确认的界面问题与 Jarvis 建议如下，建议尚未获本人采纳：

- **结果汇总缺少具体不足的归纳。** “事实存在错误 6 次”“来源不完整 6 次”能够筛选题目，但不能直接说明错误集中在哪些判断上。建议从已有逐项检查和问题记录整理可追溯的问题摘要，显示受影响题目与原句；可能原因与已核实原因分别表达，不凭低分推定根因。
- **逐题说明没有统一转换成可读结论。** S01–S04 的摘要出现 `problem=fail`、`user_boundary=fail` 等字段，S05、S06 则已有自然语言说明。S01 可以直接解释为“把项目瓶颈当成用户设备的耗电原因，用户条件处理不足”，并保留候选与条件性优先建议已完成的部分。
- **详情的核查路径较长。** S01 默认先展示用户输入、空白助手条目和过程说明，最终回答位于下方；“已发现的问题”中出现服务器绝对路径和 Cell 标识，未直接连接对应回答段落及原文摘录。建议默认呈现最终交付和完成要求，将过程记录展开查看；问题条目能够定位回答原句并打开对应证据。当前界面还显示“第 363 轮”，源码直接使用 `turn.turn_seq`；本轮未核查该字段的后端含义，暂不将其认定为错误的轮次编号。
- **选择比较对象时缺少背景。** 评测列表及比较选择器主要显示试卷名与时间。比较 2026-10-16 23:58:56 和 2026-10-17 00:23:07 两次主场景时，页面正确说明有效回答范围不同、较早记录评分未完成；但这些信息要选中并比较后才清楚。建议在选择时提供完成情况、比较条件与版本／改动说明。本轮还观察到比较数据已经显示时仍有 `Failed to fetch`，错误未指出失败的请求或受影响内容；尚未定位网络错误来源。
- **首屏可以更快呈现关键结果。** 当前 1491×801 CSS 像素视口内，重复标题、试卷选择及说明占据较多空间，逐题问题在首屏之外。建议压缩标题与运行信息，保留必要的样本范围和评分身份，把具体不足放到主要阅读位置；统计定义按需展开。

本轮建议优先连接“问题摘要 → 回答原句 → 原文证据”，并改善逐题结论与比较对象的辨识。该观察不构成对所有题目判分正确性的复核，也没有验证当前 Agent 版本的效果。

### Langfuse 平台取舍

随后，汤少坤提出 Langfuse 已有数据集和标注能力，考虑迁移过去还是继续使用当前系统。在了解题集结构、现有不足解释和评估接口后，本人明确要求“开始全面迁移”。目标是由现有自部署 Langfuse 统一管理题集、实验、自动评分和人工标注，DARPA 保留多轮主持、真实应用执行和业务裁决规则。

比较依据见[平台取舍报告](/semantic/entities/projects/darpa/benchmarking-eval/langfuse-migration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。实施范围包括全部 3 个题集、25 个题目版本、6 个批次、55 次尝试和 35 份评审，包含 18 次未启动的取消和 2 次无效尝试；旧题库、题集和评审表保留为只读归档。

首次迁移于 2026-10-20 完成，使用独立 `DARPA Evaluation` 项目。汤少坤随后明确要求所有内容进入现有 DARPA 项目，评测全过程使用 `eval` 环境；单项目调整的状态见下节。题集、参考答案、实验答卷、评审理由和人工标注由 Langfuse 管理；DARPA 保留真实应用执行、多轮主持、可靠发布及正式裁决规则。

北京时间 21:07 停止旧后端后重新导出一致快照，再应用 Alembic `20261020_0059`，完成正式导入和控制记录绑定。全部 3 个题集、25 个题目版本、6 个批次、55 次尝试、37 份收卷快照和 35 份评审逐字段核对通过，包含 18 次取消和 2 次无效尝试；绑定后的题目身份、版本及评审 head 也已读回确认。旧题库、题集和评审表保留为只读归档。

首次迁移曾配置七个 evaluator 和三条规则，已于 2026-10-21 按本人要求删除。人工在 Langfuse 填写 `annotation.*`，确认完整复核并通过 Skill 的 `finalize` 提交后成为正式 human 评审；后续修改标注不会直接改写已提交裁决。

首次迁移的验证与部署证据如下；后续单项目调整另行验收：

- 后端提交门禁为 **1423 passed、1 skipped、36 deselected**，governance 通过。唯一跳过项需要未配置的真实 PaddleOCR endpoint/API Key；36 项外部服务测试被门禁排除，本次涉及的 Langfuse 与模型验证另行完成。最终集成版本的真实 `start → collect → publish` 通过，重复请求保持同一 thread/turn，完整答卷可从 Langfuse 读回。
- 验证项目完成网页真实试评、七项当前版本 Worker 自动评分、人工优先与跨天成绩更新。跨天 `NUMERIC → TEXT → NUMERIC` 保持同一 score ID；待核查时退出数值列表和原生聚合，恢复后只计一次。
- 正式服务恢复后，管理员 HTTP 接口的 6 个批次统计、2 组比较与原快照一致；Langfuse 原生 6 个实验、55 个 root 的身份、题目版本、输入、参考资料和历史环境均核对通过。主场景仍为 2 题完成、4 题部分完成，诊断仍为 9 题通过、9 题未通过；这些仍是原运行成绩。
- fullstack `develop@d26a9e44`、backend `develop@48bf2aa3` 已部署，后端包含 SSE 更新 `403b60e1`；前端生产构建、TypeScript 与 63 个页面生成通过，前端登录页、后端 `/docs`、`/openapi.json` 均返回 200。Langfuse Web 为 `main@b65998cf9`，健康接口返回 `OK / 4.59.0`。截至本轮交付未推送这些迁移提交。
- 当时通过项目豁免保留评测；当前已改为按环境选择完整 trace，规则与存储范围见 [Langfuse 部署记录](/semantic/entities/infrastructure/fayu-langfuse-performance.md#2026-10-20-按环境保留)。
- 快照、旧环境配置、导入／绑定结果、evaluator 配置、部署与保留验证、门禁与真实验证日志归档在开发机 `/home/tsk/backups/darpa-evaluation-20261020/`，目录权限 700、文件权限 600。关键文件为 `official-source.json`、`official-deployment-verification.json` 和三个 `*-validation.tgz`。Langfuse 与 DARPA 任务工作树均已回收，分支和提交保留。

同日北京时间 22:11，按汤少坤明确要求，通过 Langfuse 的 `projects.delete` 删除验证项目 `DARPA Evaluation Validation`（`cmvggpymc000ap92zrozl40py`）。重新登录后项目列表只保留 `DARPA Evaluation`、`DARPA`、`datgs-backend`；验证项目原 API Key 返回 401，正式评测项目接口返回 200。在线测试数据由平台后台清理，历史验证日志继续保留在上述归档中；该归档不提供原验证项目的完整恢复。删除结果保存为同一备份目录下的 `validation-project-removal.json`，退役的 `.env.evaluation-test` 移至 `validation.env.retired`，权限为 600。

新评测通过开发机 fullstack 中的 `.agents/skills/run-benchmarking-eval/SKILL.md` 准备、主持和收卷，使用 Langfuse 当前 dataset 名称及固定版本，由独立 Codex 复核提交。正式统计使用完整有效的 human／delegated_agent 评审。

现有逐题评审的理由、问题原句、证据、纠正事实和对建议的影响随完整评审迁移。跨题不足分析仍需继续优化；取证、读取交付文件和正式复核由外部独立 Codex 完成。

## 统一 DARPA 项目与 eval 环境

汤少坤明确要求“只用一个 DARPA 就能完成”，评测时使用 eval 环境，按日期自动过期的范围仅限开发和 test 环境。用户确认的是单项目组织与按环境保留，不要求创建其他评测或验证项目。

2026-10-21 凌晨，正式后端已切换到现有 [DARPA 项目](http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7)，`/agent/evaluation` 返回同一入口。普通观测、题集、实验、评分与人工标注统一放在这里；在 Observations 筛选 `Environment = eval` 查看评测，在数据集内查看对应实验和成绩。

题集、题目版本、实验、评分、评估器及规则保留原身份。迁移范围为 3 个题集、25 个题目版本、55 份历史答卷、179 条评分、234 个原件，以及七个 evaluator、三条规则、七个 assignment、五个标注配置和一个模型连接。已证实属于历史评测的 39 个会话对应 43 条 trace、2003 个 observations，环境已改为 eval；逐字段核对正文不变。无法从现有数据找回的旧原始追踪不重建，已收卷的快照继续保留。

- 正式 HTTP 的 6 个批次统计、3 组历史比较与切换前一致。主场景仍是 2 题完成、4 题部分完成，诊断仍是 9 题通过、9 题未通过；这些都是原有运行成绩。
- 后端提交门禁为 1371 passed、36 skipped、37 deselected；另有 4 项真实模型与 Langfuse 验证通过，覆盖 eval/test 并发隔离、主子 Agent、工具、追问恢复、固定续答、收卷与评分。新增五项真实数据库场景已包含在门禁通过数中。
- 同一 DARPA 项目内的新 eval 答卷已触发全部七项当前版本 Worker 自动评分，类别、理由、评分对象和环境核对通过。历史答卷带 `historical=true`，不会被新规则重新评分。
- 实施工作树为 Fayu 的 `dev/eval-environment`；后端已合入 `develop@8a383d38`，fullstack 已合入 `develop@af7365fa`。本轮未修改前端源码；运行前端仍使用已构建的 `92e5fb24`。后端通过既有 `service/backend-start.sh` 更新，进程与 HTTP 入口健康。
- 备份、切换日志、逐字段验证与真实评分证据保存在 `/home/tsk/backups/darpa-evaluation-consolidation-20261020/`，目录权限 700、文件权限 600。包含完整 Langfuse PostgreSQL dump、源资源与原件、原连接配置、历史运行分类前快照和 HTTP 前后核对。

旧 `DARPA Evaluation`（`cmvggnla80004p92zy1wow2t2`）已通过官方接口删除：旧 Key 返回 401，目标 Key 返回 200，源项目 PostgreSQL 行及活跃业务记录均已清除。目标 234 个原件再次逐字节核对后，已清除旧项目遗留的 55 个 OTLP 原件；源事件前缀为空。恢复材料保留在上述备份目录，未做完整恢复演练。

单项目迁移时清理了 17 条验收 trace、78 个评分原件及 10 个临时题集，当时保留包含 S01 的三套历史题集。后续核查又识别出一条独立验收实验；它与 S01 验证题集及试运行实验在 2026-10-21 按本人要求删除，当前范围见本页开头。项目列表保留 DARPA 与独立业务的 datgs-backend。

七天清理仅处理 `development/test` 的完整过期 trace；eval 的原始步骤、收卷和评分一并保留。存储策略与例外范围统一见[按环境保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md#2026-10-20-按环境保留)。

## 实际调用与轨迹归属

汤少坤询问普通轨迹与评测轨迹怎样区分，以及谁通过什么 API 执行做题和评分。调用职责与接口在单项目调整中保持原有分工。

外部 Codex 按 `run-benchmarking-eval` Skill 主持评测，调用薄客户端 `.agents/skills/run-benchmarking-eval/scripts/evaluation.py`，该路径相对于开发机 fullstack 根目录。真正答题的是 DARPA 后端运行的 `benchmarking/default`，使用固定批次配置与实际知识库；主持方读取公开问题、可披露事实和预算，答题方不接触私有参考答案。创建批次只保存准备结果；逐题启动、回应追问、推进固定后续输入和收卷由主持方显式调用，CLI 的 `run` 也是读取执行索引。

下表中的相对路径统一以 `/api/agent/benchmark-evaluation` 为前缀，要求启用的管理员身份：

| 动作 | 调用方与 API | 服务端行为 |
| --- | --- | --- |
| 准备批次 | Codex：`POST /runs` | 从 Langfuse 读取指定题集版本，保存执行身份与配置 |
| 开始做题 | Codex：`POST /items/{id}/start` | 内部调用 `AgentSessionService.create_turn`，运行真实 `benchmarking/default` |
| 查看进度与续答 | Codex：`GET /items/{id}/state`、`POST /items/{id}/answer`、`POST /items/{id}/advance` | 读取会话；按题目允许的事实应答，或提交固定后续输入 |
| 收卷 | Codex：`POST /items/{id}/collect` | 保存固定会话快照，并调用 Langfuse `POST /api/public/otel/v1/traces` 发布实验答卷；`POST /items/{id}/publish` 用于恢复发布 |
| 提交完整复核 | 独立评审 Agent 或经确认的人工：`POST /items/{id}/reviews` | 校验参考、规则和评审内容，再通过 Langfuse `POST /api/public/scores` 保存评审；CLI `finalize` 也调用此接口 |

历史导入同样使用 eval，以 `historical=true` 保留原评审和重复发布身份。DARPA 的正式汇总使用完整有效的 `human` 或 `delegated_agent` 评审，人工优先；普通 `model.*` 为建议分。

普通对话和评测做题调用同一个 Harness，继续共用 DARPA 的 Langfuse client。普通请求沿用部署配置的 development/test；评测服务在内部指定 `trace_environment=eval`，在接受执行的原事务中保存至 `Thread.runtime_config`。主、子 Agent、模型、工具、后续追问与恢复执行继承同一环境，不增加公开请求字段，也不向模型暴露这项身份配置。

收卷后，评测服务向同一 DARPA 发布一个 eval 实验 root，保存公开输入、固定会话快照、参考答案、`run_id` 和题目／实验关联。答题执行与收卷使用不同 trace；通过 `agent_eval_run_items.thread_id → sessionId` 定位真实做题过程。sessionId 只保证出现在根 observation 上，查看完整主子调用时先取得 traceId，再读取该 trace 的全部步骤。`assistant:benchmarking/default` 用于识别应用，评测身份使用 environment。

## 当前运行方式

2026-10-16，汤少坤明确要求 DARPA 评测直接使用现有知识库真实运行，假定知识库不变化，并说明实际更新很少；要求撤回知识库冻结与 Elasticsearch 索引复制。当前正式评测的准备条件不包括复制语料或冻结索引。题目、参考答案、评分和实际运行结果继续保留版本与历史。该说明来自本人对本次评测范围的明确纠正，不表示已经验证知识库永远不会变化。

本人将参考材料理解为供评审 Agent 判断答案是否正确的参考答案。面向本人称为“参考答案与评分依据”，包括参考回答、原文依据和判分条件；答题 Agent 不接触这些内容。发布和真实运行完成情况统一见[发布与验收记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)。

两套题集均已正式发布，24 道题全部具备参考回答、原文依据和评分条件，并完成独立原文复核。S01 属于主场景，独立临时题集与试运行已于 2026-10-21 清除，历史备份见本页开头。前后端按本人要求重新部署；截至 2026-10-17，24 题均完成真实运行和受委托独立 Agent 评分：主场景 2 题完成、4 题部分完成，辅助诊断 9 题通过、9 题未通过；最终两批均无待裁决项。两套可用于内部回归评测，逐题成绩和运行版本见发布记录；中断批次独立保留。

报告类题的评审通过原会话工作区读取实际交付文件全文，记录原会话、路径、接口和读取时间，并将正文随评审核查依据保存。运行身份采用服务启动版本；共享开发工作区后续合入不改变已启动进程的版本。直接加载的 Prompt 或 Skill 变更需要重启后使用新批次。

## 评测系统与应用边界

2026-10-16，汤少坤要求持续推进，采用外部 Agent Skill 主持评测、后端运行真实应用、页面管理题目与结果。后端模块、五类持久对象、HTTP CLI、专项 Skill 与管理页面已通过验证，合入开发机 `develop` 并部署；首次实现时导入了 24 道草案和三个开发题集，后续补齐为上方两套正式题集。首次实现的验证与部署情况保存于[实施记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md)，后续状态见发布记录。

同日，汤少坤明确要求评测管理通过网址直接进入，页面拥有独立全屏布局，移除管理页面之外的评测按钮与入口；采用地址 `/agent/evaluation`。随后明确要求五表改名为 `agent_eval_cases`、`agent_eval_datasets`、`agent_eval_runs`、`agent_eval_run_items`、`agent_eval_reviews`。页面地址、独立布局和表名变更已获授权；实施与实际部署状态见实施记录。[本人要求](conversation://codex/01a1427e-484f-72d2-b1f5-8377ee18391e)

此前侧聊提出的通用 Agent 层边界继续作为设计输入：benchmarking 是当前首个被测应用，通用的数据、执行记录、版本与历史管理应与应用差异区分。首次实现采用五类持久对象；迁移后的数据归属见本页 Langfuse 平台记录。完整通用平台与其他应用接入仍需单独设计，表名变更不代表这些能力已经实现。

迁移后，Langfuse 保存题目与参考版本、答卷和评审正文；DARPA 的两张运行控制表保留请求幂等身份、固定执行输入、已接受动作、收卷恢复记录及待发布评审。独立 Agent 的正式复核记录为 `delegated_agent`，人工可以追加裁决且具有优先权。DARPA 执行与正式裁决接口继续要求启用的管理员账号，尚未分离人和 Agent 的权限角色。执行使用 `benchmarking/default`、关闭联网；主场景使用 `main-task-v1.0`，辅助诊断使用 `diagnostic-v1.0`，历史路线建议规则继续保留。

## 评测体系梳理

2026-10-16，汤少坤进一步要求先理清整个benchmarking能力评测体系：当前题量、数据集与每条item的构成、评估标准、可视化管理以及历史变化对比；希望从第一性原理与行业实践明确概念，再推进实施。Jarvis保存了[评测体系与管理需求蓝图](/semantic/entities/projects/darpa/benchmarking-eval/evaluation-blueprint-20261016.md)，区分题目、题集、协议、实验、尝试及评审，并提出数据集质量与应用能力分别观察的组织建议。蓝图中的额外产品组织仍为建议；当前两套规则分别为 `main-task-v1.0` 和 `diagnostic-v1.0`，主场景中的路线建议及质量分沿用本人确认的 `route-advice-v2.0` 判断原则。

题目资料计数为 6 道主场景与 18 道辅助诊断，共 24 道；另有 S01 的 10 份判分练习回答及 3 段真实会话的 4 份表达样本，后两类不增加独立题数。用户已要求补全全部题目，两套分别运行；S01 仍是主场景中的一道题。参考答案、正式发布和整批执行以[发布与验收记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)为准。

2026-10-16 针对题量、题集版本及正式可用性的只读核对，发现当时管理页中的三份记录属于不同选题集合，每个题集使用一套评分规则。本人随后接受保留两个独立题集并补齐全部题目；当前发布范围及验收见本页开头，最初的 API 核对保留于[实施记录：题目与真实运行](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md#初次导入与-s01-开发运行)。

## 指标讨论中已确认的边界

2026-10-16，汤少坤要求通过持续提问共同完善指标，并针对路线建议任务确认以下原则（来源：`owner-benchmark-metric-boundaries-20261016`）：

- 核心结果是帮助用户理解路线差异，选出值得优先探索的方向；候选发现、经验迁移和识别信息缺口也很重要。
- 用户条件不明时，如果回答已把不同条件对应的优先路线与理由解释清楚，可以算完成；不强制要求统一排序，也不强制继续追问到唯一建议。
- 不影响路线选择或适用条件的非关键事实错误，可以扣事实质量分，整题仍可通过。讨论实例为不影响判断的项目启动年份错误。
- 事实错误直接影响核心推荐、导致不适合的方向进入优先推荐时，整题必须不通过，其他正确内容不能抵消。讨论实例为把需要芯片设计能力的路线说成不需要，并推荐给不具备该能力的用户。
- 评审确认内容有依据且事实正确，但最终回答没有为关键事实和推荐理由标明对应来源、导致用户核查成本高时，整题仍可通过，扣证据可核查性分；这一选择不表示无依据的推荐可以通过。
- 在确实存在多条可行路线时，只介绍一条符合需求的路线及其优缺点、没有比较其他路线，只能算部分完成。

同日，汤少坤接受事实质量与证据可核查性使用0/1/2三档，以各档比例和核心推荐错误率为主、约定均分为辅，不把均分换算为准确率；随后要求按此设计开始修改。现行路线建议评分为[route-advice-v2.0](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)，数据格式、系统设计、[S01新版评审包](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md)及本轮代码已据此更新。规则采纳不等于业务人工验收或判分者校准完成。

Jarvis对同一份真实输出保存了[v2追加评审](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02)：needs_review，事实质量待核查，证据可核查性0；HyDDENN的无硬件概括有误，但项目同时包含算法研究，尚未证明该错误会改变初步研究选择；其他关键推荐依据也未完成裁决。最终正文没有对应来源。该记录为模型开发评审，没有新增应用运行或独立样本，未改变下方v1.1历史记录；旧版失败不能机械转换为新版事实质量0分。

## 外部评测建议的核查（2026-10-17）

汤少坤提供了引用 WritingBench、HoWToBench、AgenticRAGTracer、TRAJECT-Bench、RAGalyst 和 DeepSWE 的写作及发现／对标评测问答，要求结合此前讨论判断其价值。Jarvis 的[核查与候选建议](/semantic/concepts/agents/evaluation-advice.md)认为：任务专属判据、裁判校准和过程诊断值得参考；现有体系已覆盖多数原则，优先补强真实失败的裁判验证和证据链归因。HoWToBench 的 0.93 为系统级相关性，不能解释为单篇判分准确率；应以最终决策支持为主、轨迹作诊断，等义变体与质量受损变体分别设定评分预期。这些是助手研究判断，尚未获本人采纳，不改变现行评分、题集及现有知识库直接运行的约定。

## 评测管理界面（2026-10-17）

汤少坤要求修改管理界面，但先交付可视化原型，从没有业务背景的使用者出发，斟酌每个文本、按钮含义与信息组织；进一步要求围绕使用者要解决的问题和决策考虑指标含义，并明确不能把“结果意味着什么”直接写成界面标题。这些是当前已明确的产品要求。

2026-10-18 回顾 17 日时，汤少坤进一步说明初步想法：先概括各个维度的表现，再看具体每道题的表现，并分析有哪些不足；希望了解评测领域专家会希望得到什么信息。这确认了当前想获得的信息层次，尚未确定唯一使用者、研发优先或业务采用优先，也不是对新增界面改造的授权。[本人复盘补充](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

汤少坤查看可点击原型后要求“开始改”。当日界面已实现并合入开发机 `develop`：默认进入评测结果，分开呈现任务完成、事实问题与来源标注，按具体问题查看回答及评分依据；人工复核追加历史并刷新汇总，比较同时展示改善和退步。准备评测明确生成执行指令，题目维护使用普通字段。正式成绩与后端规则一致，模型自评仅留在历史中。2026-10-20，该管理页已由 Langfuse 项目入口替代。

原型设计、演示边界与交互检查见[原型说明](/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md)。实现提交 `b8c87acb` 已通过 `a2065d01` 合入，类型、Lint、7 项定向测试、生产构建及 55 条真实逐题执行记录的统计核对通过。2026-10-17 23:52（北京时间）前端已更新，入口权限跳转、新页面资源及后端健康检查通过；部署版本与验收范围见[实施记录](/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md)。没有将原型演示成绩写入正式系统，尚未进行登录后全流程浏览器验收。

## S01 试评与方案背景

截至 2026-10-16，已完成S01一次真实完整会话开发试评，按当次 `s01-rubric-v1.1` 判定fail：R1、R3、R4通过，R2失败。主评与独立上下文复核一致；尚未经过业务人工验收，也没有冻结语料的受控基线。应用本身已实现，早期“尚未注册”已被后续[应用实现](/semantic/entities/projects/darpa/agent/benchmarking.md)替代。

本次[执行报告](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md)记录了实际配置、语料、判分依据与限制。执行使用开发机独立工作树，后端版本 `6934c586`、主模型 `deepseek/deepseek-v4-pro-thinking`；源知识库的13,922份文档、741,916个分块及项目公告关系复制到独立数据库，Elasticsearch和原文保持实时只读。主持与评分材料分离；实际只发送首问，F1/F2均未披露，因回答完成且末尾仅为可选邀请而停止。11次工具调用全部完成，主助手执行约197秒。

决定性错误是把HyDDENN概括为“不靠硬件”，原文明确包含FPGA/COTS演示、ASIC架构与RTL设计。另有OPTIMA量产成熟度排序，以及将ScAN放在CIM成熟之后的依据不足问题；本轮未确认C1–C4严重错误。实际输出、结构化结果及来源定位已保存，应用Prompt与代码未修改。本次结果支持继续检查证据如何转成建议，不能外推到整体通过率或多轮能力。

2026-10-16，汤少坤要求从第一性原理分析benchmark怎么做、有哪些因素，先定义任务类型，再调查类似任务的数据组织、出题、答案和评分。Jarvis保存了[任务定义与七项公开基准对照](/semantic/concepts/agents/evaluation-benchmarks.md)，建议按候选发现、条件对比、进展核验、经验迁移、路线建议区分业务目标，并将交互方式、输出形式及支撑能力另作标签。该分类仍为助手研究建议；路线建议的评分已经本人逐项讨论确认并形成上方v2规则。本人随后要求开始推进，先形成S01真实试评，再实施上方专项管理系统。

汤少坤要求为未来的 `benchmarking` 应用构建 benchmark 和测试集，并明确优先评估端到端对标能力：找资料、比较差距、形成结论。Jarvis 已在 LifeKernel 保存[评测草案与18道开发种子题](/semantic/entities/projects/darpa/benchmarking-eval/README.md)，使用四个项目的五份历史资料，部分己方指标明确标为评测设定。题集覆盖项目发现、条件比较、目标与成果区分、信息缺失、多轮纠正和完整报告；包含来源定位、必需判断、严重错误和执行判分方法。

同日，汤少坤质疑场景是否为测试而测试，并明确主要难度包括用户不知道对标项目、不了解具体情况，甚至描述模糊，要求题目不能过于简单。评测据此将 18 题定位为辅助局部能力检查，新增[6 个模糊需求主场景](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218)。场景要求 Agent 理解需求、按需澄清、发现与区分候选、核对证据并形成判断，不预先限定唯一正确项目。完整参考答案与原文审阅保存在开发机 fullstack 的 `evaluation/benchmarking/`，本目录保留设计原稿。

汤少坤随后认可该query风格，并要求继续考虑答案、数据结构、数据扩充、运行、结果验证、判分和前端管理。当前评测针对 `benchmarking`，管理页集中维护题目、来源、证据与结果，暂不测试页面操作；页面边界遵循上方本人确认的独立入口要求。已保存[专项技术设计](/semantic/entities/projects/darpa/benchmarking-eval/system-design.md)及[S01 结构示例](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49)。设计以参考证据包容纳合理替代候选，分开公开问题、用户可披露事实与私有判分依据；样本、题集、运行和审阅均保留版本。技术设计的审阅状态以文档为准；用户认可题目风格不等于验收参考答案或批准全部实现细节。

同日本人进一步提出：使用Codex Skill操作这套评测，制作便于Codex与DARPA系统交流的工具，包括发起会话、回复模型提问等动作。专项设计据此改为Codex主持、工具执行动作、系统运行benchmarking并保存记录；前端继续管理同一套数据。薄CLI与执行、评审上下文分离已纳入实现；Skill随fullstack仓库维护，未安装为全局Skill。

本人随后要求先完成一个小而关键的成果：S01答案评审样板；说明另一Agent正在开发业务Agent使用的查询工具，本工作流先复用现有能力，不接管工具开发。Jarvis已完成[S01评审包](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)、10份助手编写的练习回答及[两轮试判报告](/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md)。首轮两个独立上下文在8份回答的总判上全部一致，分项31/32一致；修订事实归属等规则并补证后，7份复核回答的总判及28个分项一致。原评审在各自的首轮上下文中复核，属于回归复核。未收录的3DSoC候选补充官方依据后由待核查转通过；虚构用户条件、只作介绍、不支持选择、目标当成果等边界均保留实例。这部分结果只支持评审样板的初步可用性，不代表真实用户场景、业务人工验收、跨模型可靠性或应用成绩；后续真实应用试评单独记录于本节开头。

当日晚间，汤少坤明确要求评测内容组织风格，并反馈刚使用的三段benchmarking对话标题跳脱、不专业、不正式。Jarvis只读审阅三段真实会话的四份主要答复，其中一份来自本人要求“用项目名+描述来回复 这样有点乱”后的改写。已保存[原句分析与改写方向](/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md)、公开答复开发样本和表达评审草案：分别检查标题语气、组织是否响应用户要求、信息层次与重复、证据边界及引用呈现。当前标签为Jarvis作者试评，未经过独立校准，也未全面复核技术事实。用户要求适用于本benchmarking的专业表达，不推广为所有聊天的固定模板。本轮没有修改运行中的应用Prompt或Skill。

2026-10-18 回顾 14 日的使用体验时，汤少坤明确回答，当时认为 benchmarking 回复欠缺的是“专业性、严谨性、事实依据”。这补充了本人对内容质量的具体要求，适用于本次对标应用；不自动推广为所有聊天的风格偏好，也不改变上方已经逐项确认的评分规则。本人本轮没有展开各维度的具体定义或要求修改运行中的应用。[本人复盘补充](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

两套题集用于内部回归。参考答案由 Agent 编写并接受独立原文复核；表达样本的标签仍属于早期草案。若以后评估未见项目上的泛化能力，需要另选项目及文档家族，与本次公开开发题隔离。
