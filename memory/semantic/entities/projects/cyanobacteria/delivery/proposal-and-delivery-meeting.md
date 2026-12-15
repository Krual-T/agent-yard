---
type: Meeting Note
title: 汤少坤与导师的开题及蓝藻项目交付沟通
description: 少坤与导师讨论了如何把无人机 RGB 水华分类与分割研究组织成开题报告，并厘清蓝藻项目的合同验收任务。导师建议收窄题目，用对比和消融解释方法改进，交付先做分割与面积 API。
tags:
- cyanobacteria
- thesis
- advisor
- meeting
- delivery
- api
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md
  title: 汤少坤与导师的开题及蓝藻项目交付沟通（重写前全文）
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "conversation://codex/01a235f7-d165-7083-96f6-e66ebf85b948"
  title: "2026年12月3日本人确认录音是自己和老师的对话，并接续ingest"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/recording-20261202/original.m4a?versionId=af4faa14-9fe5-49ed-ad48-e95d0a5657f2"
  title: "2026年12月2日本人与导师的对话录音，New Recording 2.m4a，68分13秒"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/recording-20261202/transcript-reviewed.txt?versionId=be9ce79c-e1f0-4942-93ca-d1e6b99ffe7d"
  title: "Qwen3-ASR时间戳转写及少量校订，仍有姓名与缩写歧义"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/recording-20261202/asr-evidence.tar.gz?versionId=f1779389-1484-4f8d-889f-29b8157e6792"
  title: "原始识别输出、两模型抽查、校订记录、参数与校验资料"
---

# 汤少坤与导师的开题及蓝藻项目交付沟通

## 开题要回答的问题

2026年12月2日，导师建议少坤从无人机 RGB 可见光图像的实际监测场景落题，斟酌“遥感”“视觉感知”等宽泛用词，突出水华识别或分类与分割。分类判断整图等级，分割判断局部等级，怎样由局部结果形成整体评估仍未定。五级标准的版本和正式发布情况也需核实。

有序监督要体现误判距离，例如四级误判为零级应比误判为三级受到更大惩罚。少坤还试过双头分割，一头输出零至四级，一头分割水面。导师认为已有实验积累，开题 PPT 应从反光、过曝或等级交界模糊等问题引出框架，解释模型、损失和训练策略怎样适配任务，再用对比和消融检验各项改动。

## 当时的实验判断

二值数据约1,200张的小集包含在约3,200张的大集中，主要实验用了小集。多级标注口头报数为260多张，约200张训练、40多张验证，仍缺一致的清单。泛绿水体与轻度水华容易混淆，同一标注者也会前后不一致。

少坤汇报六类分割 mIoU 大致在50%左右，提到一版为56.35%。约一半训练图加入过曝增强后，据他观察提升约4个百分点，严重过曝处仍低估等级。具体版本和划分待核。异构专家表现出更多互补性，复杂二次改判开销高、收益小，当时倾向先判场景再选专家。

## 验收和部署

导师说合同的80%针对二值分割。少坤称计入背景约达80%，单看前景更低。正式材料需核对合同和评测脚本，写清数据、类别及汇总方式，新增五级加背景单列。先把未参与训练的好坏案例给对接人看，再取得面积算法和平台协议，封装共用 API。合同包含系统与模型，因此还要做简版演示系统和 Docker 联调。目标仍是12月底交付，少坤估计完整部署可能到次年1月，部署位置和鉴权待定。

## 开题手续

课题来源填单位项目，经费栏建议填30万元。表中要求填写11月25日13:00—17:00，实际开题时间另行通知。地点提到3307室，楼名待核。评议小组暂空，提交前需协调校外导师签字和单位签章。

[对话《2026年12月3日本人确认会议日期是昨天，即2026年12月2日》](conversation://codex/01a235f7-d165-7083-96f6-e66ebf85b948) · [存档《2026年12月2日本人与导师的对话录音，New Recording 2.m4a，68分13秒》](s3://lifekernel/data/wiki/cyanobacteria/recording-20261202/original.m4a?versionId=af4faa14-9fe5-49ed-ad48-e95d0a5657f2)

延伸阅读　[蓝藻数据、标签与版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md) · [蓝藻分类研究](/semantic/entities/projects/cyanobacteria/classification/overview.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md) · [蓝藻项目交付与导师汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md)

[《汤少坤与导师的开题及蓝藻项目交付沟通》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)
