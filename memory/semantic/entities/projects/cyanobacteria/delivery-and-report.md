---
type: Note
title: 蓝藻项目交付与导师汇报
description: 少坤负责蓝藻项目实施方案第3.2—3.5节的后续研发与集成。导师将原合同的二值分割验收与新增六类任务分开，交付优先打通分割、面积计算和平台接口。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery-and-report.md
  title: 蓝藻项目交付与导师汇报（重写前全文）
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/episodic/2026/10/09/cyanobacteria-advisor-report-20261009.md"
  title: "蓝藻分割项目进度汇报"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "conversation://lifekernel/2026-08-27-teacher-biweekly-plan"
  title: "蓝藻项目交付与导师汇报 · teacher-biweekly-plan-requirement"
- resource: "conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility"
  title: "蓝藻项目交付与导师汇报 · cyanobacteria-current-full-responsibility"
- resource: "git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md"
  title: "蓝藻项目交付与导师汇报"
- resource: "conversation://codex/01a13e2f-001a-76e2-88a1-141b9cce634d"
  title: "蓝藻项目交付与导师汇报 · advisor-report-tone-20261015"
---

# 蓝藻项目交付与导师汇报

## 交付范围与先后顺序

少坤接手了从数据构建、分类与分割、专家模型库和 MAE 到面积测算、系统集成的全部后续工作，包括复现、验证和接入黄志文已有的面积算法。

导师在开题交流中说明，原合同的80%指标针对二值分割，五个等级加背景的六类分割另行展示。准备验收材料时还要核对合同原文、评价数据、计算方法及背景是否计入。给项目对接人看效果时，从未参与训练的图片中同时挑选成功和失败案例。

实施方案第4章及图4.2-1安排在2026年6—12月完成项目，分类原定7月至9月上旬，基础分割至9月中旬，面积至10月上旬，专家模型至10月中下旬，MAE 至11月中旬，11—12月集成验收。导师还要求按实施方案章节列两周粒度的计划，提交情况和期限未明。12月交流时仍按月底交付推进，少坤估计完整部署可能到次年1月，项目方尚需确认节点、部署位置和鉴权。

## 从研究模型到业务服务

少坤提供了师兄的历史交付和 ExifTool，3090 上的新业务工程复用已有 MAE 和面积算法。独立 Docker 后端用真实图片两次跑通选模、分割、测面积、MinIO 存储及 Redis 结果消费与确认。MinIO 对象默认保留7天，配置已读回验证。

CPU 首张含模型加载耗时39—43秒，GPU 预热后全流程9.6秒，时间主要花在面积计算和 PNG 后处理。优化后处理并启用常驻 GPU worker 后，同图经真实 API 处理降至3.58秒，20项检查通过。该轮仍缺全图精度验证、现场面积标定、演示前端和真实平台联调。

## 给导师看的材料

少坤选定10月9日的12页、8图正式汇报为语气参照。我写这类材料时，用少坤的第一人称讲清做了什么、结果如何、图中看到了什么，以及哪些条件会影响判断。先给出交付进度和关键证据，再展开数据构建与选模方法。

V2 原图复核稿专门展示识别效果与标注疑点，按少坤要求移出原第七个样本和具体指标，保留其余完整原图与五联对照。全量成绩另存，展示稿修改后尚待少坤审阅。

延伸阅读　[接收历史交付，并在3090跑通MAE分割、面积、存储和结果消息](/semantic/entities/projects/cyanobacteria/platform.md) · [MAE 在 V2 原图上的分割效果与标注复核](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md) · [MAE 在 V2 原图测试集上的表现](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md) · [少坤与导师的一对一开题及项目交付交流，12月3日少坤确认日期并接收录音与纪要](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)

[《蓝藻项目交付与导师汇报》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery-and-report.md)
