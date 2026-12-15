---
type: Note
title: 2026-11-16 复盘准备：图片难定级后的探索与交付核对
description: 少坤提出用两半数据互换训练和预测，集中复核难定级的蓝藻图片。AI4SS Wiki按实际维护行为对照WeKnora后完成首轮实现，复审又找到了影响内容和任务状态的具体缺口。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/16/days/review.md
  title: 2026-11-16 复盘准备：图片难定级后的探索与交付核对（重写前全文）
- resource: "/episodic/2026/11/15/days/review.md"
  title: "2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/weeks/2026/2026-W46/review.md"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/data/image-clustering.md"
  title: "蓝藻分类原图聚类"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/agent-yard.md"
  title: "Agent Yard"
- resource: "/semantic/entities/infrastructure/wsl-network-and-performance.md"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "/semantic/entities/projects/datgs/incidents/ppt-upload-formats.md"
  title: "DATGS Agent 聊天 PPT 上传排查"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "conversation://codex/01a1e4fb-0365-7980-8918-da58c61a2898"
  title: "2026-11-16 复盘准备：图片难定级后的探索与交付核对 · preparation-conversation"
- resource: "conversation://codex/01a1e447-a5b6-7243-855e-bbd00d4f3395"
  title: "2026-11-16 复盘准备：图片难定级后的探索与交付核对 · classification-owner-observation"
- resource: "git://lifekernel/6af4e793b8d64a929fa96464cb5c5278472be38a/wiki/"
  title: "2026-11-16 复盘准备：图片难定级后的探索与交付核对 · notes-at-reading"
- resource: "https://docs.cleanlab.ai/stable/tutorials/pred_probs_cross_val.html"
  title: "2026-11-16 复盘准备：图片难定级后的探索与交付核对 · out-of-sample-reference"
---

# 2026-11-16 复盘准备：图片难定级后的探索与交付核对

## 聚类能呈现哪些差异

在A100上提取4161张蓝藻分类原图的DINOv2特征后，比较了K-Means和HDBSCAN。聚类没用人工标签，7至8簇便于看构图、水华聚集、反光和岸边植被的差异。默认HDBSCAN得到8簇，覆盖31.5%，另有2850张未归簇。视觉分组与五级严重程度是两种划分。

少坤说很多图片难定污染级别，提出一半训练、预测另一半，再交换两组，查看分歧集中在哪些等级和图片，人工复核后迭代。当天尚未按此训练。我建议利用样本外预测安排复核顺序。若近似图片反复卡在邻级之间，先校准判据，再区分零星误标和模型受光照、构图影响的错误。历史测试原图已参与聚类探索，后续评测需要交代独立数据范围。

## Wiki怎样吸收新资料

少坤要求比较AI4SS与WeKnora的实际内核，指出前一版把等价入口和命名也算进了差异。固定原文、旧页和变更事件后，区别清楚了。原AI4SS按资料分别生成再拼接，WeKnora先识别同一主题，再融合完整旧正文与新证据。

获授权后交付后端PR1098和前端PR1429，当晚尚未合并部署。181页只读投影得到172条同来源边。复审发现补链会让表格数值退出解析结果，索引耗尽重试后资料仍显示处理中，另有显式重建收尾、循环正文、提取粒度及分块停用传播问题，建议修后再合并。

## Yard与设备

少坤确认电脑和Pad的浏览器通知可用后，设置统一到“常规→通知”。正式原会话的Markdown已显示全部27张PNG。约22MB的聚类HTML跨设备访问还遇到回环地址指错设备、预览限5MB，修复上线后因Chrome关闭，最后一轮界面复验未完成。历史加载改为先显示最近三轮摘要，旧消息按需读，当时只通过隔离验收。

小新和DCF星曜修复代理与运行环境后，真实Codex请求均通过，小新还恢复自动DNS及常驻服务环境，应用卡顿仍缺具体复现场景。DATGS收到的`.ppt`实际是PPTX，两台后端均拒绝格式不符的文件，改按`.pptx`校验后又发现文件没有幻灯片。这次排查未改业务代码。

延伸阅读　[AI4SS 与 WeKnora：同一输入下的 Wiki 内核机制对照](/semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [DATGS 后端 PR1098：Wiki 内核对齐意图复审](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)

[《2026-11-16 复盘准备：图片难定级后的探索与交付核对》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/16/days/review.md)
