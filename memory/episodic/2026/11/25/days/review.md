---
type: Note
title: 2026-11-25 复盘准备：五折结果、交付理解与内存故障
description: 11月25日，重度区域复制增强提高了蓝藻重度召回，却降低了五级平均分割质量。少坤进一步说清了开发交付需要哪些解释，ThinkPad反复断连也追到了内存耗尽和旧验证实例持续订阅的问题。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/25/days/review.md
  title: 2026-11-25 复盘准备：五折结果、交付理解与内存故障（重写前全文）
- resource: "/episodic/2026/11/24/days/review.md"
  title: "2026-11-24 复盘准备：明确评价取舍，接手知识构建"
- resource: "/episodic/2026/11/24/days/daily-weekly-catch-up.md"
  title: "截至11月24日的日周合看：最近做了什么，哪几道坎反复出现"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md"
  title: "185张五级分割的日期分组五折测试"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md"
  title: "蓝藻标注版本的弃用标识与来源说明"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/concepts/agents/human-collaboration/development-handoffs.md"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/episodic/2026/11/25/ai4ss-wiki.md"
  title: "AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md"
  title: "DARPA 解析流程迁入 DATGS 的技术设计"
- resource: "/semantic/concepts/ideas/remote-agent-local-execution.md"
  title: "远程 Agent 与本机执行"
- resource: "/semantic/entities/projects/codex-yard/ui-parity-items.md"
  title: "Yard 原生对齐修复 Items"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md"
  title: "LifeKernel Jarvis 个人助手演进"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "conversation://codex/01a21354-77a5-7f31-b5f2-c003107c2184"
  title: "2026-11-25 复盘准备：五折结果、交付理解与内存故障 · preparation-conversation"
- resource: "git://lifekernel/0e58c8a5754c99428174ca60ab1e4bff8501f6c0/wiki/"
  title: "2026-11-25 复盘准备：五折结果、交付理解与内存故障 · notes-location-snapshot"
---

# 2026-11-25 复盘准备：五折结果、交付理解与内存故障

## 重度找得更多，其他等级改得更多吗

凌晨完成的185张日期五折中，SORD训练与外层测试mIoU均值为67.77%和30.06%，相差37.71个百分点。少坤提出把重度区域复制到其他图。助手沿用五折，只从本折其他训练日期取样，在单张A100上用物理batch 32跑完五组40轮。重度召回折均值从40.03%升至51.26%，五级mIoU从30.06%降至28.92%，合并后0、2级IoU分别掉了5.47、2.58个百分点。逐图修订总耗时还没测到。

分类另查了少坤指定忽略的五张图，均不在710张验证来源里。固定预测按v1.1.3重评，原图NIMA的Macro-F1为92.2613%，同组退化图上探针直连与G3改选只差约0.01个百分点。晚间上线v1.1.4，继承383张本轮人工保存，沿用v1.1.2训练的第19轮预测，旧版保留入口并标明弃用。

## 少坤接手开发时需要知道什么

少坤说大部分概念能懂，术语名称难记，自造词和连续指代尤其费解。他希望用具体示例数据和流程图讲清每处改动解决什么、实际怎样运行，连训练batch也要主动交代。实验示例得到认可，开发示例仍在讨论，两类案例已写入表达风格Skill。

当天DATGS开题PDF已解析，Wiki第3批却连续三次校验失败。程序存下了出错字段，重试时读错属性，模型没收到反馈，部分完成的任务也无人自动接续。少坤手动重试后复用成功批次和摘要恢复。助手补了严格JSON Schema、字段反馈和最多三轮恢复。两个PR已合入develop，21:19开发服务尚未更新，自动恢复仍待实测。

## 为什么关掉旧实例才释放会话

ThinkPad约7.4 GiB内存和2 GiB交换空间在构建高峰耗尽，SSH与业务共用资源组，跟着停启。一次构建还导致桌面退出。Yard上线空闲回收后仍加载42个会话。少坤追问，助手查到8766旧验证实例仍订阅正式后端。按少坤要求关闭后，会话降至4个，38个空闲子会话全部释放，磁盘历史保留。把Agent移到小新的小试已跑通跨机命令和历史恢复，正式调度未切换，节省多少内存仍待测。

延伸阅读　[ThinkPad Yard 与 SSH 间歇连接失败](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [重度区域Copy-Paste的日期五折对照](/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md) · [忽略五张图后的NIMA分类与场景探针路由重评分](/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md)

[《2026-11-25 复盘准备：五折结果、交付理解与内存故障》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/25/days/review.md)
