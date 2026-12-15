---
type: Note
title: 蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）
description: 蓝藻 V1 两组工作台固定旧藻区范围，允许人工或审核 Luna 把部分区域暂存为 T，再对其余像素重新聚类，最终所有前景仍须分轻重。少坤最看重每张图实际少花多少时间，工作台因此把交互预览、保存决定和原尺寸导出分开。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md
  title: 蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）（重写前全文）
- resource: "git://lifekernel/b0ee6b84/wiki/research/cyanobacteria-scene-augmentation/LUNA_ANNOTATION_PREPARATION_20261102.md"
  title: "整理前的完整记录与原始来源"
- resource: "http://localhost:7860/"
  title: "新版全量人工复核页"
- resource: "conversation://codex/01a1c59c-0b62-7d52-b842-4b414530e119"
  title: "本人要求及授权"
- resource: "conversation://codex/01a1c09a-9e72-73e1-921b-05494984170d"
  title: "本人要求"
- resource: "conversation://codex/01a1c438-5cfd-7ca3-b9ca-ff83d2836c4b"
  title: "本人补充"
- resource: "conversation://codex/01a1a437-19b1-72b3-8ec5-bed0b551d488"
  title: "本人要求与纠正"
- resource: "conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a"
  title: "本人反馈"
- resource: "https://www.anthropic.com/research/building-effective-agents"
  title: "Agent 工具反馈循环"
- resource: "https://langfuse.com/docs/evaluation/experiments/datasets"
  title: "基于实际输入和预期结果评估"
---

# 蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）

## 保住原藻区，再判断轻重

旧三组流程允许把原藻区判回背景，1200张机器审核中有910张存疑。有一张少坤判重度的 C 区，Luna 把卡片中人为压暗的排除区域看成暗水。改用浅灰隔离后，两名 Luna 都找到了藻体，却一致判轻。改善定位后，轻重判断仍需人工复核。

少坤提出把旧二值前景 M 固定下来，范围外为0，范围内按 Lab `a*b*` 聚成 A/B，各选轻度1或重度2，允许同级。两个 Luna 共看已采纳的 #14 参考图及各组明度、绿度，结合原图判断局部浓重感。17张打回图试跑通过12张、存疑5张，少坤认可后用于 V1 全量。该批1200张中178张空范围自动提议背景，首轮机器审核通过834张、存疑362张，4张因存疑理由缺失报错。

## T 让人和模型都能调整分组

人工圈选 E 后取 `T = E ∩ M`，也可将当前 A 或 B 整组并入 T，只在 `M−T` 内重新聚类。A/B/T 互斥且并集始终等于 M。新组清空旧等级，T 最终也分轻重。连续操作能逐步分离区域，但所有 T 共用一个等级，合并前要检查浓淡是否一致。

审核 Luna 每图最多调用两次重聚类工具，看新图后重判全部组。重审849张未采纳图时，168张自动检查背景，681张安排模型重审。#284 自主把 A 转 T，重聚类约7.1秒，仍对 T 的等级存疑。#357 没有调整分组，强反光被判重，深色藻块留在轻度组。

## 用实际逐图时间评价改进

3090 上的 Gradio 工作台把高亮、套用方案、改级和保存放在同一工作区。已采纳图可按稳定编号回看，恢复精确分组和等级，改后按新修订导出。预览由浏览器即时着色，保存只写决定和快照。原尺寸导出曾耗时8.33秒，拆开后服务器保存并准备下一张约0.13秒。#260 重聚类从13.56秒降至4.57秒，原尺寸分组逐像素一致。少坤认可按看图、操作、实际等待和返工合计评估省时，真人逐图收益尚未测出。

延伸阅读　[蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](/semantic/entities/projects/cyanobacteria/engineering.md)

[《蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md)
