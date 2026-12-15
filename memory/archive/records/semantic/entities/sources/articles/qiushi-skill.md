---
type: Reading Note
title: 求是 Skill：总原则、九种方法与工作流
description: 实读官方入口与九种方法，解释证据纪律、方法选择、验证循环和阶段交接，记录对 LifeKernel 的适用判断
status: draft
tags: [agents, methodology, skills, verification]
sources:
  - id: repository
    resource: https://github.com/HughYau/qiushi-skill
    author: HughYau
  - id: kernel
    resource: https://github.com/HughYau/qiushi-skill/blob/main/skills/arming-thought/SKILL.md
    author: HughYau
  - id: workflows
    resource: https://github.com/HughYau/qiushi-skill/blob/main/skills/workflows/SKILL.md
    author: HughYau
  - id: discovery
    resource: https://www.xiaohongshu.com/explore/6afdbdbf0000000018028bbc
  - id: caption-excerpt
    resource: s3://lifekernel/data/wiki/frontend-ui/2026-11-25/xhs-caption-excerpts.json?versionId=1a1e8f98-a2db-4be2-b851-e92058611a85
---

# 求是 Skill：总原则、九种方法与工作流

2026-11-25，按本人询问，从小红书收藏追到 [HughYau/qiushi-skill](https://github.com/HughYau/qiushi-skill)。已读 README、总入口、九种方法各自的 SKILL.md 和 workflows；原著附录、各方法配套清单、安装脚本与跨宿主 Hook 尚未逐项审查，也未安装或做行为效果实验。

## 它怎样约束 Agent 工作

项目把《实践论》《矛盾论》等著作中的方法整理为可供 Agent 阅读的提示和工作规程，以“实事求是”为总原则。具体载体是入口路由、九种方法及工作流组合；仓库还提供命令、会话 Hook 和调查、审查子 Agent 定义。

[总入口 arming-thought](https://github.com/HughYau/qiushi-skill/blob/main/skills/arming-thought/SKILL.md)提出四项纪律：判断附依据；分清事实、推断、未知；声明完成前验证；受阻先诊断。任务明确、改法已定时直接执行；需要分析时一次选一种主要方法，再按结果交接。宿主已有等价流程时在原流程中吸收，避免重复模板。

## 九种方法分别解决什么问题

| 方法与原文 | 触发的问题 | 主要产出 |
| --- | --- | --- |
| [调查研究](https://github.com/HughYau/qiushi-skill/blob/main/skills/investigation-first/SKILL.md) | 判断所需的事实不完整 | 第一手材料支持的事实、推断、未知及调查结论 |
| [矛盾分析](https://github.com/HughYau/qiushi-skill/blob/main/skills/contradiction-analysis/SKILL.md) | 多个问题牵制，根因或重点不清 | 当前主要矛盾、主导因素、下一步突破方式 |
| [实践认识论](https://github.com/HughYau/qiushi-skill/blob/main/skills/practice-cognition/SKILL.md) | 已有假说或方案，需要检验 | 可证伪假说、预期、实验观察、修正及终止条件 |
| [群众路线](https://github.com/HughYau/qiushi-skill/blob/main/skills/mass-line/SKILL.md) | 多方反馈零散或互相冲突 | 综合多源后的判断，带回真实使用者或系统检验 |
| [批评与自我批评](https://github.com/HughYau/qiushi-skill/blob/main/skills/criticism-self-criticism/SKILL.md) | 成果验收、收到批评、同类错误反复出现 | 对制品本身的具体问题、根因和可执行改进 |
| [持久战略](https://github.com/HughYau/qiushi-skill/blob/main/skills/protracted-strategy/SKILL.md) | 任务跨多轮、资源暂时不足 | 当前阶段、局部可推进目标、阶段转换条件 |
| [集中兵力](https://github.com/HughYau/qiushi-skill/blob/main/skills/concentrate-forces/SKILL.md) | 多任务争抢同一份时间和资源 | 一个主攻目标、完成信号、暂缓事项；独立且无资源竞争的任务可并行 |
| [星火燎原](https://github.com/HughYau/qiushi-skill/blob/main/skills/spark-prairie-fire/SKILL.md) | 从零起步，缺少稳固基础 | 可验证、可复用的最小切入口及三步扩展路线 |
| [统筹兼顾](https://github.com/HughYau/qiushi-skill/blob/main/skills/overall-planning/SKILL.md) | 优化一个目标会损害其他目标 | 当前侧重、其他目标底线、系统影响和失衡信号 |

这些方法都有适用和跳过条件。实践认识论先写可观察的完成条件与最多轮数，再实验；调查研究要求有目的和范围；群众路线要求至少两个独立来源，并按证据处理分歧；集中兵力适用于真实存在资源竞争的任务。

## 多种方法怎样衔接

[workflows](https://github.com/HughYau/qiushi-skill/blob/main/skills/workflows/SKILL.md)列出新项目启动、复杂问题攻坚、方案迭代、阶段复盘四种组合，给每步定义交接物和停止条件。复杂问题的示例顺序是：调查现象和条件 → 找主要问题及可检验假说 → 集中验证 → 根据观察修正 → 审查成果。信息不足时补调查，假说被推翻时回到问题分析。

阅读判断：交接物是这部分最实用的设计。下一步需要引用上一步的具体发现，能减少流程名字齐全、实际证据没有传下去的情况。循环的停止条件也有价值，可以防止反复尝试同一路径而没有新增认识。

例如“侧栏收起时会跳一下”：先记录触发方式、实现和运行现象；提出可检验的原因假说；用最小改动做前后比较；在原触发条件下复验，再检查连续反向操作。这里是说明方法的假设案例，并非本轮已复现的故障。

## 对 LifeKernel 的判断

Jarvis 现有要求已覆盖第一性原理、因果追查、实测、验证和记忆维护，直接整体叠加会增加重复入口。值得优先借鉴的是明确的实验终止条件，以及方法之间的交接产物；在已有 research、开发协作和复盘流程的对应位置按需使用即可。本轮先保留为方法论参考。

若以后实际试用，需要核对两处现成文本：入口写出的“用户指示高于宿主系统规则”须按宿主指令层级修正；自我批评篇把交给用户称为跨会话唯一可靠跟进方式，LifeKernel 已有 Wiki 持久记录，应沿用本地记忆机制。军事阶段隐喻也要落回具体项目状态、资源和里程碑来判断。

本页只记录阅读结论。本轮 UI 材料及摘录留存方式见[前端与 UI 参考](/semantic/concepts/engineering/frontend-ui-guidance.md)。后续如要接入，再审查 Hook、安装脚本和方法附录，并以具体任务验证行为变化。
