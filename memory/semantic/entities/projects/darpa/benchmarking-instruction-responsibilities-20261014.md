---
type: Research Record
title: Benchmarking 主 Prompt、Skill 与应用上下文职责
description: Benchmarking 的主 Prompt 规定业务责任和答复要求，应用专属 Skill 教助手怎样发现项目、核实证据和比较，应用上下文介绍 DARPA 知识库及资料关系。少坤选定了静态知识库说明和按任务组合研究方法的方案，整体会话效果还未验证。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md
  title: Benchmarking 主 Prompt、Skill 与应用上下文职责（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-instruction-responsibilities-20261014.md"
  title: "Benchmarking 主 Prompt、Skill 与应用上下文职责 · original-research-record"
---

# Benchmarking 主 Prompt、Skill 与应用上下文职责

## 一条规则放在哪里

给 Benchmarking 写指令时，我会先问这条规则解决什么问题。模型收到的 system message 还拼入了共享规则、应用上下文和能力清单，靠消息角色或拼接顺序很难消除重复。每条具体规则应有一个维护位置。

主 Prompt 写助手对用户承担的责任。面对模糊需求或己方材料，要把握分析尺度，只追问会改变研究方向的信息，不虚构己方条件，不把目标写成成果。关键事实随结论给出可追溯来源，答复遵守用户要求的格式。这些要求在助手读取 Skill 前就应生效。

少坤决定暂缓引入 `evidence-research`，先做应用专属的 `technology-project-analysis`（科技项目发现与对标分析）。入口讲共同的证据判断方法，按任务选读或组合 `reference/project-discovery.md` 和 `reference/comparative-analysis.md`。例如用户只说小设备跑 AI 太耗电，助手可以从可能的能耗来源寻找候选，再读原文核对项目作用位置、负载、指标条件和实际成果。发现一个相关项目后，用户设备的耗电原因仍待确认。最低交付要求也不足以判断技术成熟度。

应用固定提供三个知识库工具。少坤确认 `knowledge.md` 用静态正文，外层只留 `darpa_knowledge_base`，写明“DARPA 项目与公告知识库”、三个工具各自的一句话用途，以及文档、项目、公告的关系和资料分布。查询参数、定位和来源链接操作交给工具说明，权限由执行层校验。

Harness 负责 Skill 的发现与读取、环境和通用交付规则。正式交付者把报告和图片放在 `../交付区/`，回复中的链接相对工作区，文内图片相对文件目录。`builtin/writer` 按任务交接中间草稿。

这套分工通过了独立设计审阅，当时只改了确认过的知识库正文，工具说明和各部分尚未统一。完整验收要看助手能否自主发现候选、核实原文、正确引用，并在用户要求“项目名＋描述”时真正重排答案。固定材料的两轮表达试验还覆盖不到这些能力。

延伸阅读　[Benchmarking 内容组织与表达评审](/semantic/concepts/writing/research-presentation-rubric.md) · [三段真实对话的内容组织与表达审阅](/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md) · [S01 评审样板：未知项目下的低功耗AI路线调研](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)

[《Benchmarking 主 Prompt、Skill 与应用上下文职责》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md)
