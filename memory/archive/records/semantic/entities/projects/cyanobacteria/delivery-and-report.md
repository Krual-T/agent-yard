---
type: Note
title: "蓝藻项目交付与导师汇报"
description: "本人与导师录音中的二值验收口径、面积算法与API优先顺序；连接开题待办和历史汇报"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - resource: /semantic/entities/projects/cyanobacteria/platform.md
    title: 12月3日接收历史交付，并在3090跑通MAE分割、面积、存储和结果消息
  - id: advisor-proposal-delivery-recording-ingested-20261203
    resource: /semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md
    title: 12月2日本人与导师的一对一开题及项目交付交流，12月3日本人确认日期并接收录音与纪要
  - id: teacher-biweekly-plan-requirement
    resource: conversation://lifekernel/2026-08-27-teacher-biweekly-plan
    author: human:tang-shaokun
  - id: cyanobacteria-current-full-responsibility
    resource: conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility
    author: human:tang-shaokun
  - resource: git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md
    author: process:codex
  - id: advisor-report-tone-20261015
    resource: conversation://codex/01a13e2f-001a-76e2-88a1-141b9cce634d
    author: human:tang-shaokun
---

# 蓝藻项目交付与导师汇报

## 导师录音：待推进的交付事项

2026年12月3日接收[12月2日汤少坤与导师的开题及项目交付对话](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)。本人确认双方身份及会议日期。完整纪要、行动项、待核事项和原录音固定版本统一由该页维护，尚待本人逐条审阅。

录音中，老师说明原合同的80%指标针对二值分割，新增五级加背景的六类分割单独展示；正式验收前需核对合同原文、评价数据与是否含背景。开发先向相关师兄取得面积算法和平台接口规范，再封装分割及面积计算API，供对方平台和自己的简版演示系统复用，之后推进Docker部署。少坤先挑选未参与训练的好案例与问题案例，给项目对接人反馈实际效果。

会上仍按此前12月底交付的目标推进，少坤估计完整部署可能到次年1月，具体节点、接口鉴权及部署位置待项目方确认。项目接入进展见下文；开题题目、方法表述和签字安排沿[学业与开题规划](/semantic/entities/projects/hhu-masters-research-planning.md)继续处理。

12月3日随后已收到本人提供的师兄历史交付和 ExifTool，解压到3090新业务工程的 `reference/` 目录，并找到面积算法。本人确认已有 MAE 模型和代码，业务工程复用研究成果；随后指定 MinIO 对象默认保留 7 天。业务流程、文件位置、既有实施方案交付章节及接入状态见[蓝藻业务平台](/semantic/entities/projects/cyanobacteria/platform.md)；随后本人授权先跑通 worker：3090 上独立 Docker 后端已完成两次真实图片的 MAE → 分割 → 面积 → MinIO → Redis 结果消费/ACK，CPU 首张含模型加载耗时 39–43 秒，7 项自动检查通过，MinIO 七天生命周期已写入并读回。本人追问耗时后，已补充 CPU/GPU 分段对照，预热后的 GPU 完整处理 9.6 秒，主要耗时转为面积和 PNG 后处理；本人随后要求加速，已优化后处理并上线常驻 GPU worker，同图真实 API 处理降至 3.58 秒，20 项检查通过，详见业务平台页。全图推理精度与现场面积标定、前端和真实平台对接仍待推进。

## 导师汇报

2026-10-09 的正式排版 PDF 已完成，共 12 页、8 张图，按本人要求去掉“草稿”和整理日期说明。源文稿为[导师进度汇报](/archive/records/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md)，导出位于同目录的 `export/蓝藻项目进度汇报-20261009.pdf`。早期“草稿待本人审阅”已被本次成稿替代；材料认可不等于项目验收。

前三节按本人确认的“整体工作与阶段成果”“场景划分与数据构建”“专家选择方法与优化过程”组织，先概览场景、数据、训练、路由与 mIoU，再展开调研、样图和方法变化。删除内部实验记录链接，保留论文引用；不恢复本人删除的专家合并分析段。样图来自低学习率诊断版本，不冒充最终 MAE 预测。

本人认可总体和三场景横向点图、专家选择热力图、窄柱总体收益图，mIoU 轴从 75% 起；增强样图与原图按单列对照，直接使用真实样本和完整标注。正式字体、缩进、三线表与导出脚本由 [Markdown 转 PDF Skill](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/markdown-to-pdf/SKILL.md)维护，字体附件按既有策略保存在本地，不进入 Git。

2026-10-15，本人明确 V2 原图分析材料是给老师看的，并要求沿用 10 月 9 日 PDF 的语气。后续导师材料以这份 PDF 为语气参照：第一人称、平实描述做了什么、结果如何和看图后的判断，解释影响结论的限制，避免内部对话与操作记录。[本人要求](conversation://codex/01a13e2f-001a-76e2-88a1-141b9cce634d)

本次 [MAE 在 V2 原图上的分割效果与标注复核](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md)沿用上述语气。本人随后明确，这份导师材料重点展示已有识别效果与标注疑点，去掉具体指标，并移出原第七个样本；展示稿据此保留其余样本的完整原图与五联对照并重新编号，[PDF](../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/MAE在V2原图上的测试与标注复核.pdf)同步更新。该取舍仅针对本次展示材料，原始全量评测、样本和成绩保留在[完整测试记录](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md)，不把展示样本外推为整体泛化结论；修改后的新稿尚未经过本人审阅。

## 项目排期与下一阶段

10 月 9 日本人提出下一步考虑蓝藻分类，并要求对照实施方案与时间轴。已核对项目目录[实施方案](../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/文档/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)第 4 章及图 4.2-1；Documents 同名旧稿仍有占位内容，不能据其判断没有排期。

原计划为 2026 年 6—12 月：分类约 7 月至 9 月上旬，基础分割约 7 月至 9 月中旬，面积约 7 月至 10 月上旬，专家约 8 月至 10 月中下旬，MAE 约 10 月至 11 月中旬，11—12 月集成验收。原图没有逐日日期，重绘使用近似窗口；这是原计划，不代表各项已按期完成。

汇报第 4 节区分分割研发完成、分类／面积基础待完善、成果待接入验收。分类建议先核对 4241／4161 数量差异和标签、恢复已有 ConvNeXtV2 流程再评测；截至该次汇报未启动分类训练或服务器复查。之后实验与项目最新状态以[蓝藻项目页](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)为准。

老师 8 月 27 日曾要求两周粒度、对应实施方案章节的计划表，原规划尚无明确提交结果或截止日期，恢复该事项时需确认。本人承担实施方案 3.2—3.5 全部后续工作，其中包括接收、复现、补充验证和集成黄志文已有的面积测算成果。[计划要求](conversation://lifekernel/2026-08-27-teacher-biweekly-plan) [职责确认](conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility)

## 过程材料入口

分割阶段说明、路线与失败实验汇总保存在 [research 项目目录](/semantic/entities/projects/cyanobacteria/index.md)。本人曾指出阶段卡片“没看到啥有价值的信息”，后续汇报应从交付需求、实际结论与证据组织。HTML 阅读版为可重建预览，正式源稿与报告才是恢复入口。
