---
type: Note
title: 2026-11-29 复盘准备：追到系统结果，再用对照解释差距
description: 少坤追问六类分割的完整系统成绩，又指出两种社科知识构建样例都没能关联三个文件。分割诊断发现简单的场景选择已经能超过混合基线，少坤随后授权了按日期生成折外监督的新实验。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/29/days/review.md
  title: 2026-11-29 复盘准备：追到系统结果，再用对照解释差距（重写前全文）
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md"
  title: "类别不平衡的蓝藻有序分割评价指标"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md"
  title: "DATGS 知识库 v2：11月设计讨论与判断依据"
- resource: "/episodic/2026/11/23/fayu-weekly.md"
  title: "Fayu 周报：2026-11-23 当周"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "conversation://codex/01a227ed-94fb-77f1-9615-9fac92d2aaf1"
  title: "本次每日复盘准备与后续接续入口"
- resource: "conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24"
  title: "E0核对、混合集评测要求、21:55诊断任务及23:11三折修复版要求"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850"
  title: "本窗口与陈泽的44条私聊文字及图片占位，未读取四张截图"
- resource: "conversation://codex/01a22792-231e-7093-b28d-20475dccb96e"
  title: "周报提纲与本人22:17授权写入，含已确认的下周计划"
- resource: "git://lifekernel/67b35e2cdfd27bc9ea3eba9aa4b9711da1339464/wiki/"
  title: "本轮阅读定位快照，事件日期按正文及原始消息确定"
---

# 2026-11-29 复盘准备：追到系统结果，再用对照解释差距

### 专家有优势，自动选择却丢了分

少坤提醒执行助手核对旧二值实验的训练顺序。那次先在原图上训练通才E0，再分出四组，28日的DINOv2则直接从预训练骨干和新双头起步。旧E0训练来源包含这次43张验证图中的33张，少坤同意只用当前217张训练原图重训六类DeepLab E0，再从同一权重训练三位专家和混合基线。五组各完成800步。

经少坤提醒，助手补齐了387张混合变体的六类mIoU对照，43张原图另报。DeepLab自动路由53.33%，混合基线54.29%。前一天的DINOv2按相同口径重算为59.64%和64.01%。我当时仍首选DINOv2混合基线。两轮同时改了架构、E0和物理批量，尚难分清各项贡献。

DeepLab暗光专家在主场领先基线3.23个百分点，路由却把129张暗光图中的79张交给低对比专家。21:55少坤要求冻结分割模型排查。助手复用已有预测，单训场景分类头就取得55.30%，还发现去掉缺失等级的额外零分后，近两成课程样本跌出筛选门槛。

23:11少坤授权按日期将217张分成75／72／70张三折，生成折外监督，关闭919张未标图的半监督。E0固定320步，各分支240步，取末步EMA，场景微调混入25%原图，改用指标A，并与同批专家的场景探针比较。到23:30尚无结果。我想继续和少坤讨论，质量路由要比简单选择多带来多少收益才值得投入。

### 社科构建要看三个文件能否互相解释

少坤和陈泽比较Agent与MapReduce样例时，指出两者都没建立三个文件之间的联系，提出让Agent读取当时的全局Wiki。陈泽认为分段独立抽取容易产生琐碎内容，也谈到缓存成本。四张截图和实际成本尚未核对。

少坤确认的下周计划是用同组长文比较关联、尾章论断、证据和成本，再定抽取规则及摘要分工，随后检查测试环境、入库回归、失败续跑和CSV／Excel样例。两种方法如何取舍仍待试验。

### Yard首发后切走

少坤反馈新建对话首发后立即切走，偶尔找不到对话。创建回执返回时程序再次检查当前页面，因页面已切换而跳过发送，空对话又被侧栏隐藏。修复已合入本地main并通过浏览器和真实CLI回归，当时正式8765尚未更新。

[对话《E0核对、混合集评测要求、21:55诊断任务及23:11三折修复版要求》](conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24) · [对话《周报提纲与本人22:17授权写入，含已确认的下周计划》](conversation://codex/01a22792-231e-7093-b28d-20475dccb96e)

延伸阅读　[六类 DeepLab MAE 失败归因与三折日期数据摸底](/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md) · [Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) · [2026-11-28 复盘准备：专家收益、路由错选与界面独立](/episodic/2026/11/28/days/review.md) · [2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对](/episodic/weeks/2026/2026-W48/review.md)

[《2026-11-29 复盘准备：追到系统结果，再用对照解释差距》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/29/days/review.md)
