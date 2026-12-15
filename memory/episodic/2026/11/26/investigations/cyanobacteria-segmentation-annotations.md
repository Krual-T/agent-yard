---
type: Investigation Record
title: 五级分割v1.4的216张可信人标合并与发布
description: 五级分割v1.4合并v1.3的202张和v1.2独有的14张人标，发布时216张已标注、984张待复核。下午核查发现按任务归属筛选漏掉了qirz实际保存的3张，随后在v1.5补回。
tags:
- cyanobacteria
- segmentation
- annotation
- data-audit
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md
  title: 五级分割v1.4的216张可信人标合并与发布（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "要求排除杜来源并统计最新人标，随后确认合并后命名1.4"
---

# 五级分割v1.4的216张可信人标合并与发布

少坤补充了一批蓝藻分割标注，要求排除杜的标注，统计能用于训练的最新人标。助手在R740盘点当时在用的五级版本，按图片编号去重。遇到导入记录时，比较原始人工保存时间，避免把一次导入误当成重新标注。

v1.2有308份人工保存，按当时规则排除杜名下123份，余185份。v1.3有202份，其中171张与前者重合，重合图全部采用v1.3，另保留v1.2独有的14张。杜名下有8张图后来由少坤在v1.3重标，合并时采用少坤的新结果。弃用的v1.2.1中唯一额外的#1与当时模型初稿相同，留在旧版。

合并后覆盖19个采集日期，共216张，占1,200张原图的18%。上一批185张全部保留，新增31张。另有10张旧图重新保存，其中7张改了等级，合计24,656,074个原尺寸像素发生变化。按任务归属统计，少坤115张，kongxingyu 101张。

少坤确认版本名为v1.4，00:36在正式7860工作台上线。216张继承原尺寸掩膜、区域、修订号及人工保存时间，另984张沿用v1.3的DeepLab初稿待复核。训练导出为1024×768，水面等级0—4、背景5、忽略255。984张是完整未标池，分折训练还要排除验证日期。

下午复查发现，#19、#22、#25的任务虽挂在杜名下，最后实际保存者是qirz。v1.5改按最新可信实际保存者合并，补回三张并转到少坤名下，加上后续保存的41张，发布时达到260张人标、940张待复核。此前v1.4实验仍沿用216张冻结快照。

[对话《要求排除杜来源并统计最新人标，随后确认合并后命名1.4》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[五级分割v1.5的260张人标与跨账号任务核查](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md) · [185张五级分割的三组损失与日期留出验证](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md) · [蓝藻标注版本的弃用标识与来源说明](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)

[《五级分割v1.4的216张可信人标合并与发布》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md)
