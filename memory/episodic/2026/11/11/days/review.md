---
type: Note
title: 2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件
description: 工作台逐条入库和写作 Prompt 原地审阅让少坤能直接检查真实值、来源和代码差异。11 月 12 日续聊时，他进一步要求我动手前先简短讲清计划和做法。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/11/days/review.md
  title: 2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件（重写前全文）
- resource: "/episodic/2026/11/10/days/review.md"
  title: "2026-11-10 复盘准备：人的介入位置与方法的实际收益"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/projects/datgs/writing-agent-prompts.md"
  title: "DATGS 写作 Assistant 统一 Agent Runtime 重构"
- resource: "/semantic/entities/projects/datgs/development-workflow.md"
  title: "DATGS 开发分支与交付约定"
- resource: "/semantic/entities/projects/datgs/writing-ui-design.md"
  title: "白山智能撰写 UI 设计参考"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/episodic/2026/11/11/readings/favorites.md"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具"
- resource: "/semantic/entities/projects/private-favorites-library.md"
  title: "私人收藏库与小红书增量续存"
- resource: "/semantic/methods/review.md"
  title: "周期复盘体验与分析反馈"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md"
  title: "蓝藻分类 MAE v2 上限与低收益诊断"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "conversation://codex/01a1cb3b-5194-7fb0-bba8-e1fd15b2c6ca"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件 · preparation-conversation"
- resource: "conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件 · writing-review-conversation"
- resource: "https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件 · human-ai-guidelines"
---

# 2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件

### 少坤需要在写入前看到什么

Fayu Service Hub 最初只需把“系统”拆成前端、后端，环境改作标签。我扩大了改动范围，后来给出的清单又缺少真实设备名、IP 和字段来源，少坤两次纠正了清单粒度。清空旧目录获授权后，他又追问项目、仓库、共享资源和 Celery 依赖各指什么。

新版 20:09 上线，业务值可以和字段来源一起保存。按少坤逐条确认的要求，我先写入人工信源，再写入 ECS 元数据接口信源。当天其余业务表仍空，“法雨开发机”待单独确认。

写作 Prompt 则按少坤要求在开发机原目录修改，方便他用 VS Code 检查。他说“取消提交 我要检查”，又要求恢复仍在使用的 Skill。我将 Chat 仍消费的专报 Skill 迁回 Chat，Write 保留皮书 Skill，修改留作未提交差异。查清哪些模块还在使用这些资源，本应由我提前完成。

11 月 12 日少坤看完复盘概述说“听不懂”。我改用具体字段和原目录差异解释，他认可这个理解，并要求我**动手前先讲清准备做什么、怎么做**。下次要让他能直接判断方向和范围。

### 分类路由的监督信号

固定旧 medium 专家和冻结的 ResNet18 特征，三场景验证 Macro-F1 从原路由 75.59% 升到独立正确性 BCE 的 76.40%。第一阶段再纳入两个专家答对的样本后达到 77.73%，同版 pooled 为 75.82%。错选从 111 降至 103，暗光却从 77.51% 降至 73.63%。BCE、移除 beta 和课程调整共同影响了结果。

少坤从分割 IoU 追问分类能否细化 0／1 监督，最后选定共同 E0、三档场景专家、SigLIP2、正确性 BCE 加 TCP 辅助，暂停 margin 对照及旧版 43／44 路由和统一测试。20:02 时 E0 早停，选中第 18 轮，362 张原图验证为 81.95%，三专家仍在训练。12 日续聊才看到 v2 统一测试相对固定单专家收益很小，少坤对路线的看法还没谈完。

当天四体裁已接入 Team 并部署，比较分析样例仍有蓝图语义和引用问题。AI4SS 客户构建恢复到 5000，核对了环境、标题和实际产物。

延伸阅读　[Fayu Service Hub](/semantic/entities/projects/company-dashboard.md) · [AI4SS 对话、搜索与运行问题](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md) · [专报系列撰写智能体 Team](/semantic/entities/projects/zhuanbao-writing-agent-team.md) · [法雨设备与服务盘点](/semantic/entities/projects/fayu-service-hub-inventory.md)

[《2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/11/days/review.md)
