---
type: Note
title: 2026-11-13 复盘准备：重新核对分类标注与专报体裁
description: 11月13日，少坤把蓝藻分类改为五级水华程度，并将分类重标注与分割审核放进同一工作台。专报改按周湘智论文的六种体裁整理，保留原文供查阅，当时业务代码仍沿用四体裁。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/13/days/review.md
  title: 2026-11-13 复盘准备：重新核对分类标注与专报体裁（重写前全文）
- resource: "/episodic/2026/11/12/days/review.md"
  title: "2026-11-12 复盘准备：分类低收益的原因与运行优化的边界"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/concepts/computer-vision/bloom-classification-methods.md"
  title: "蓝藻分类论文深读与方法适配"
- resource: "/semantic/entities/projects/zhuanbao-writing-agent-team.md"
  title: "专报系列撰写智能体 Team"
- resource: "/semantic/concepts/writing/%E5%85%AD%E7%B1%BB%E4%B8%93%E6%8A%A5%E5%86%99%E4%BD%9C%E4%B8%8E%E7%BB%B4%E5%BA%A6%E8%B7%AF%E7%94%B1.md"
  title: "六类专报的写作要求与维度路由"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md"
  title: "蓝藻项目背景与阶段记录（2026年8—11月）"
- resource: "conversation://codex/01a1d588-0472-7320-8b5a-3da2dce6222c"
  title: "2026-11-13 复盘准备：重新核对分类标注与专报体裁 · preparation-conversation"
---

# 2026-11-13 复盘准备：重新核对分类标注与专报体裁

### 从模型错例回到人工判图

前一晚排查分类过拟合时，少坤指出一些航拍图可能标错了，又提出反光、绳索和颗粒误标为带状的线索。次日的局部干预里，一张无藻图替换岸边绿植后，颗粒分数从70.92%降到50.73%，改动反光区影响很小。这个例子提醒我，复核时要把岸边背景和水面藻体分开看。

少坤要求把分类重标注网页与分割审核合到7860端口，今后分类统一讨论 **0无水华、1无明显水华、2轻度、3中度、4重度**。我完成旧编号换算，保留旧库、原决定、预测和修改历史。迁移时已有492张分类图的人工复核决定，之后的操作次数包含重复修改。分割有22张异常恢复为人工待处理，后续保存记录显示1,200张均已采纳。

工作台补上参考图、操作回看、刷新续标和放大后缩放。少坤此前希望减少每张图的耗时，这次还缺操作、等待和返工的对比数据。我想从一张实际复核图接着聊，弄清他怎样区分无水华与无明显水华，时间主要花在判定还是操作上。旧形态实验成绩与新五级标签要分开理解。

### 论文模型能否接入现有任务

少坤要求评估两篇 HAB 工作能否直接推理、用现有数据训练，或借用其中的改进。RGB 视觉等级、细胞浓度等级和遥感指数风险图各有不同的标签含义，还要核对输入通道、可用权重和已有实现。晚间按他的要求启动 MBAUNet 的 V1 RGB 迁移实验，沿用二值标签、日期隔离和896评测入口。未找到作者代码，编码器版本与部分接线由我补定。当晚23:07训练已启动，尚无与 E0 的完整对照，第二工作点的独立贡献也未定案。

### 专报保留作者的选用依据

少坤决定采用周湘智论文的政策建议、调查研究、形势研判、经验借鉴、事件回应、会议综述六种体裁，按基本结构等七个维度组织。他认为作者已经写得很好，要求原文保留。我撤下自拟的简化条件，保存第2至4节的结构模式、适用说明和案例，用六体裁和七维度做索引。当时业务代码仍用旧四体裁，产品怎样选用还没确定。

### Yard 把远端服务转到客户端

按少坤要求，我将菜单换成“端口转发管理”并更新正式服务。真实 Pad6 已通过自己的回环端口访问临时来源服务。私钥留在 Yard 主机，接收端需要 SSH 服务和登录授权，断线或 Yard 重启后需手动恢复。当日没有配置长期转发规则。

延伸阅读　[MBAUNet 的 V1 RGB 迁移实验](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md) · [蓝藻分类 E0 失败场景与过拟合分析](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md) · [蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

[《2026-11-13 复盘准备：重新核对分类标注与专报体裁》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/13/days/review.md)
