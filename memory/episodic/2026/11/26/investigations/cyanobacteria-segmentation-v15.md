---
type: Investigation Record
title: 五级分割v1.5的260张人标与跨账号任务核查
description: 蓝藻五级分割v1.5上线时有260张人标、940张待复核。按实际保存账号追查后，确认少坤在原分给杜的任务上重标的25张已全部纳入，另补回qirz保存的3张，并把这3项任务转给少坤。
tags:
- cyanobacteria
- segmentation
- annotation
- data-audit
- collaboration
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
  title: 五级分割v1.5的260张人标与跨账号任务核查（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "要求整理新增分割标注为1.5，仔细核查本人是否标过杜的任务，并将漏掉任务转至tangshaokun"
---

# 五级分割v1.5的260张人标与跨账号任务核查

少坤让我把新增标注整理成v1.5，尤其想弄清自己有没有标过原来分给杜的图。工作台允许管理员跨成员改标，`work_assignments.user_id`记任务归属，`work_events.actor_id`记实际保存账号。按任务归属排除杜名下的图片，会连同别人改过的结果一起丢掉。

我沿v1.2至v1.4的保存和导入历史查到，少坤在v1.2没有直接保存记录，但他在后续版本保存的最新标注中，有25张原先分给杜，其中18张已有杜的旧标签。这25张都已归到tangshaokun名下，v1.5采用了少坤的新结果。

漏掉的是#19、#22、#25。v1.2原归杜且有保存的165张里，162张最后由杜保存，另外3张由qirz保存。按少坤的要求，我把这3项任务从账号2转给账号4（tangshaokun），v1.5也归账号4。掩膜、区域等级、标注修订号、原保存时间和保存者均保留。来源冻结早于任务转移，所以快照里仍能看到原归属2。

合并时保留qirz、kongxingyu和tangshaokun的标注，排除杜实际保存的记录。重复图片按原人工保存时间取较新结果，同一时间优先较新版本。跨版导入和添加背景类别引起的修订号变化都不算新的人工作业。

v1.4最初冻结216张，随后新增41张，再从v1.2补回3张，共260张，覆盖22个采集日期。按保存者分，qirz、kongxingyu、tangshaokun各有150、27、83张。按任务归属分，少坤已完成159张，另有940张沿用v1.4模型初稿待复核，kongxingyu的101张全部完成。

11月26日16:21，正式7860工作台上线v1.5，浏览器沿用旧选择时需手动切换。训练数据保留原尺寸标注，另将260张整图缩放至1024×768，等级掩膜用最近邻缩放。水面为0—4级，背景5，忽略255，原图无忽略像素。原有12个数据库逐表核对一致，v1.4的216张快照和Fold0实验仍沿用原口径。本次没有启动训练。

[对话《要求整理新增分割标注为1.5，仔细核查本人是否标过杜的任务，并将漏掉任务转至tangshaokun》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[五级分割v1.4的216张可信人标合并与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md) · [蓝藻标注工作台：多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)

[《五级分割v1.5的260张人标与跨账号任务核查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md)
