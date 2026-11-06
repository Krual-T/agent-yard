---
type: Technical Reference
title: LifeKernel 方法正文归并候选
description: 依据13项方法实读形成的去重、Prompt精简与版本维护候选，保留10月22日入口合并方案的历史依据
tags: [lifekernel, methodology, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-06T17:10:51+08:00
sources:
  - id: organization-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
  - id: current-inventory-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md
    author: project:lifekernel
---

# LifeKernel 方法正文归并候选

现有方法、工作流及其使用场景统一见[使用地图](skills-map.md)。本页只保存尚未执行的正文与安装改动，供后续决定范围；2026-11-06 已完成的是 Wiki 导航与内容梳理。

## 当前建议与依据

Jarvis 建议先处理重复正文、Prompt 中的机械要求，以及自有方法库缺少版本维护的问题，继续保留现有任务 Skill 入口。10 月 22 日的五项入口合并方案范围较大，本轮建议缩小到以下已核实对象。

| 实读发现 | 建议动作 |
| --- | --- |
| 事实核查、横纵分析、双层解释分别与调研或解释工作流重叠 | 按下方去向合并正文，方法库维护触发场景和链接 |
| 前 12 项主要是完整 Prompt，夹有固定问答、案例数量和长篇幅要求 | 改成可按需使用的方法说明，保留有用的示例 Prompt |
| “经典问题的变体”已进入常驻指令，跨领域借解仍固定要求多个远距领域 | 在跨领域借解中先匹配经典问题与解法前提，再按缺口扩展案例 |
| 自有 `find-methodology` 是本机 `~/.codex/skills/` 下的普通目录，当前正文未进入 LifeKernel Git | 经批准后迁入仓库维护，核对宿主发现方式，保留同一实现的全局访问 |
| 产品入口已有按需路由及 77 项参考；科研依赖外部手册；技术设计有独立审阅约定 | 保留这些入口及其材料、来源、调用契约 |

本轮未做迁移后的真实路由比较；暂以当前可用入口作为基线。若实际调用持续选错入口、重复加载或漏掉方法，再根据对应失败案例调整入口结构。

## 重复正文的具体去向

| 当前材料 | 建议去向 | 原位置如何处理 |
| --- | --- | --- |
| `find-methodology/references/05-fact-checking.md` | 合入 [research/references/fact-check.md](../../../.agents/skills/research/references/fact-check.md)，保留事实与推断区分、因果和替代解释的核查 | 入口直接指向唯一正文；迁完已有引用后移除重复文件 |
| `find-methodology/references/04-horizontal-vertical-analysis.md` | `research/references/horizontal-vertical-analysis.md`，作为系统调研的可选参考 | 方法索引和系统调研入口按需链接同一份正文 |
| `find-methodology/references/02-two-layer-explanation.md` | `output-style/references/two-layer-explanation.md`，衔接现有文本表达规则 | 方法索引与解释入口共享正文 |
| 其余 10 项方法 | 继续放在 `find-methodology/references/`，按实际缺口修订 | 保留现有名称和关键词；本体工程沿用已有完整说明 |

对照通用方法与任务工作流时，保留各自承担的实际职责。例如钢人论证支持方案比较，最小实验支持验证假设，完整调研仍由 `research` 组织；它们可以按任务组合。

## Prompt 正文怎样精简

每个方法说明适用场景、核心动作、产物与必要边界；已有实例和示例 Prompt 按阅读需要保留。具体修订包括：

- 苏格拉底式提问、双向钢人论证：复用已有信息，围绕会影响判断的缺口追问；信息足够即可给出判断。
- 横纵分析、天赋探索、人生设计：输出深度按当前问题与材料决定，去掉固定万字要求和凑足轮次的要求。
- 跨领域借解、专家会诊、最小实验：按当前分歧选择案例、互补视角或关键假设，保留方法的实际机制。
- 个人探索：保留具体经历、偏好、投入感和原型反馈；对心理标签与因果解释注明假设性质，修订“失败免疫”等过度承诺。
- 双层解释：按受众选择通俗与专业层次，保留术语映射、边界与误解核查。

## 版本维护与调用者

自有方法拟迁入 LifeKernel 的 `.agents/skills/find-methodology/`，使用 Git 保存正文和资源；全局路径沿用同一实现的链接。切换前核对当前内容、全局同名入口和实际宿主发现结果。任务项目的数据位置、来源与权限继续由其自身规则决定。

实施前搜索旧文件名、路径与显式调用，修正仍在使用的消费者。现有技术设计和复盘对 `ai-writing-rules` 的调用可以继续沿用；本轮候选保留该入口。产品隐藏参考、科研独立仓库、官方或插件技能维持原维护方式。

主工作区的 `output-style/references/level-1-text.md` 与提问判断记录在本轮开始时已有其他修改，正文迁移须在最新版本上适配并保留其归属。

## 验证与恢复

实施后用实际任务检查选法与必要行为：

| 请求 | 预期结果 |
| --- | --- |
| “这条说法可靠吗？” | 进入事实查证，核对来源与推理，给直接答复 |
| “研究它的演变，并比较当前同类方案” | 进入系统调研，按需读取横纵分析 |
| “把这个概念讲给新手，再给专业解释” | 使用双层解释，保留术语与适用边界 |
| “两个方案都说得通，现在如何选？” | 比较最强理由，判断是否需要补证或最小实验 |
| “梳理这些概念和关系” | 用本体工程，复用定义并通过实例检查 |
| “根据访谈写 PRD”或“准备 Rebuttal” | 继续进入产品或科研工作流，按需读取实际材料 |

另检查全局与项目技能发现、唯一正文、引用和资源可达。文档与安装验证通过后，才能报告迁移完成；不把方案文本当作已运行结果。

迁移前用独立 Git 提交保存受跟踪内容，另保存全局原目录与链接状态。失败时恢复对应目录和调用引用，只撤回本次改动，保留同期其他内容。此处的证据、验证与恢复范围在实施前供本人审阅；活动迁移尚未执行。

## 2026-10-22 的历史候选

当时本人希望把较多方法内化到 `find-methodology`；Jarvis 提出将 `research`、`ai-writing-rules`、`output-style`、`product-management`、`research-starter-kit` 收入统一入口，并保留 `write-technical-design` 与实际操作技能。该候选包含产品 77 项隐藏库、科研仓库、旧名称调用者、资源与许可的迁移，始终未实施。

原范围、八项路由验收与回退设计保存在[原始记录](git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md)及本页修改前的 Git 历史；安装和整理的时间线见[技能历史](skills-history.md)。本轮只修订 Jarvis 的建议，未将新的归并范围记为本人已批准。
