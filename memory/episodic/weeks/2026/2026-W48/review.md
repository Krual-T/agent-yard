---
type: Note
title: 2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对
description: 这一周，少坤把蓝藻研究中值得继续投入的条件说得更具体了，也接手了 DATGS 社科知识构建。实验对照帮助厘清了模型与标注各自的影响，但执行助手两次遗漏训练预算，仍需少坤亲自纠正。
tags:
- weekly-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/weeks/2026/2026-W48/review.md
  title: 2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对（重写前全文）
- resource: "/episodic/weeks/2026/2026-W46/review.md"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前"
- resource: "/episodic/2026/11/24/days/daily-weekly-catch-up.md"
  title: "截至11月24日的日周合看：最近做了什么，哪几道坎反复出现"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/21/days/review.md"
  title: "2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线"
- resource: "/episodic/2026/11/22/days/review.md"
  title: "2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次"
- resource: "/episodic/2026/11/23/days/review.md"
  title: "2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断"
- resource: "/episodic/2026/11/24/days/review.md"
  title: "2026-11-24 复盘准备：明确评价取舍，接手知识构建"
- resource: "/episodic/2026/11/25/days/review.md"
  title: "2026-11-25 复盘准备：五折结果、交付理解与内存故障"
- resource: "/episodic/2026/11/26/days/review.md"
  title: "2026-11-26 复盘准备：实验比较、区域判级与协作边界"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/episodic/2026/11/27/days/review.md"
  title: "2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md"
  title: "185张五级分割的日期分组五折测试"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md"
  title: "v1.5 Fold0前景六分类与双头半监督对照"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md"
  title: "重度区域Copy-Paste的日期五折对照"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/episodic/2026/11/25/ai4ss-wiki.md"
  title: "AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md"
  title: "DATGS Wiki 的生成链路、并发与冲突"
- resource: "/semantic/concepts/agents/human-collaboration/development-handoffs.md"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手"
- resource: "/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md"
  title: "ThinkPad Yard 与 SSH 间歇连接失败"
- resource: "/semantic/entities/sources/papers/hinton-2015-distilling.md"
  title: "Hinton 等（2015）：Distilling the Knowledge in a Neural Network"
- resource: "/semantic/entities/sources/articles/qiushi-skill.md"
  title: "求是 Skill：总原则、九种方法与工作流"
- resource: "/semantic/concepts/ml/pytorch-engineering.md"
  title: "PyTorch 训练工程：社区实践与 Skill 选型"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "conversation://codex/01a21fe1-808f-7391-ae46-520d7e9556d7"
  title: "本次周复盘准备与续聊入口"
- resource: "git://lifekernel/354703cf0029033b954f6e34d885fd1232a6aa28/wiki/"
  title: "本次阅读定位快照，事件日期另按正文核对"
- resource: "conversation://codex/01a21da0-c621-7173-8fc8-5a847db189d1"
  title: "2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对 · preparation-conversation"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-27/old-vs-A-diagnosis.json?versionId=9a930dd7-d136-49d2-b740-10d2a4a5d7cd"
  title: "2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对 · old-versus-a-diagnosis"
- resource: "git://lifekernel/155fd0c979f69f490b2babfe36f990c6c731a14a/wiki/"
  title: "2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对 · notes-location-snapshot"
---

# 2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对

## 11月21—27日，哪些实验值得继续

少坤决定固定同一组三位正式专家，单独比较按场景直接选用和允许改选。两套日期折外小试使用相同的6,390个开发变体，直连的 Macro-F1 为79.49%，两套改选分别为79.50%和79.49%，重度召回相同。改选大多沿用默认选择，两次都没达到启动五折的门槛，测试集保持封存。

分割实验中，185张人标按整日期分五折，每张各做一次外层测试。SORD 的训练集与跨日期 mIoU 分别为67.77%和30.06%。复制重度区域后，重度召回折均值从40.03%升至51.26%，整体 mIoU 却降至28.92%。两种错误的代价值得分开讨论。

少坤解释，实际标注会把一片区域整体判为某个等级。v1.6 的260张人标中有46张改级。固定旧双头权重、43张验证图和四向翻转推理，单换评分标签，含背景六类 mIoU 就从60.54%升至65.33%，3级 IoU 从24.86%升至47.87%。复核时看过预测，Fold0 也多次用于选模，仍缺典型改级理由和独立日期验证。

另一次纯监督双头对照用217张训练、43张验证，各完成400次更新。加入过曝模拟后，Teacher 四向翻转的严格五级 mIoU 从56.77%升至60.52%，五张强光图中四张改善，#275 退步。旧权重平均错级幅度更低，人工修订总用时尚未测量。

## 开题与工作交接

开题已有五章和图示。少坤拿出自己改过的 Word，要求独立评估实验设计是否过简，并让陌生评审者也能核对数据版本、权重和条件。两项贡献尚缺导师反馈。

少坤与陈泽分工，前者优先负责社科知识抽取、摘要、格式和构建流程，后者负责检索、推理及索引进度。执行助手补齐了迁移遗漏的 OCR，排查出校验反馈未传入重试、部分完成的任务无人续领。手动重试复用了成功批次，有限续跑修复当晚已合入、未部署。我建议用真实长文检查尾章论断的适用条件、多重定义和争鸣是否保留下来。

## 哪些核对应由助手承担

少坤说，概念大多能理解，术语难记，自造词和连续指代尤其费解。解释物理 batch 的差异有助于理解实验，但原定800步，一次只跑了360步，另一次被旧配置覆盖成40轮，都靠他指出。后者纠正后从共同初值重跑，两组各完成800次成功更新。我建议执行者启动前核对最终配置，交付时说明实际预算和最佳权重。反复核对占用了少坤多少注意力，这次还没聊完。

延伸阅读　[v1.6 Fold 0 水面太阳过曝模拟对照](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md) · [v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) · [蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) · [分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)

[《2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/weeks/2026/2026-W48/review.md)

11月27日对照显示，按8像素半径划分，85.09%的水面错分发生在单一等级内部，放宽交界判错条件后严格五级mIoU从51.72%降至51.61%，而过曝组相较旧权重的0级召回也从85.60%降至66.80%。 [2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/episodic/2026/11/27/days/review.md)
