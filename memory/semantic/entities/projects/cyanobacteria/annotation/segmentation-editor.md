---
type: Project
title: 蓝藻五级分割区域编辑器
description: 蓝藻五级分割编辑器按分区编号进行整区操作，局部改级要用圈选或画笔限定范围。v1.3另有按原尺寸类别像素量冻结的浏览队列，后续改标不会打乱顺序。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md
  title: 蓝藻五级分割区域编辑器（重写前全文）
- resource: "/episodic/2026/11/14/cyanobacteria-segmentation-editor-20261114-21.md"
  title: "蓝藻五级分割编辑器开发与上线历史（11月14—21日）"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md"
  title: "蓝藻分割操作与判级参照设计"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md"
  title: "蓝藻自动五类分割试点"
- resource: "conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7"
  title: "要求仅在v1.3按出现类别筛选，各类别按像素量一次性排序，后续改标不动态排序"
---

# 蓝藻五级分割区域编辑器

## 先判断要改一个位置还是整个分区

v1.2.1的DeepLab初稿把同级像素归到一个分区，五级水面加背景最多六区。因此，点中眼前一块水面后，其他不相连的部分也可能共享同一编号。整区改级用分区行的下拉框，局部修订用自由圈选、多边形或画笔。人工编辑可以产生独立新区，E0候选确认后也保留各自分区。该版工作台已移除SAM3辅助选项。

只改一小块时选源区、启用“只改所选”，再刷目标等级。先圈后刷能把画笔限制在圈内。画笔模式按数字键只切换目标等级，圈选闭合后按数字键会直接赋级。多边形用Enter或双击闭合。

跨多个水面等级修改时用“水面内重画”，修岸线或互换背景时用“含背景重画”。清水赋0级，删除会归入背景5。显隐和透明度只影响观察，保护正确区域要锁定整行或圈选范围。跨级合并默认归0级，最好先统一等级。撤销、重做可修正误操作，从原图重标会清空未锁定部分。离开前等到“标签已保存”，保存成功才计入人工进度。

## v1.3怎样集中复核某一级

少坤要求按某级水面或背景出现的像素量从多到少浏览，改完一张后队列保持原位。`a42f5b4`上线时将每类名次写入`metadata.grade_pixel_snapshot`。有人工保存就取最新标签，其余取模型初稿，合计同级全部分区的原尺寸像素，排除忽略和未定级区域，同量按图片编号排序。

当次1,200张快照中，0—4级及背景分别出现于530、801、1,138、947、299、1,198张图，一图可入多组。类别可叠加归属和标注状态筛选。切换前保存，切换后从首张开始，刷新恢复位置，重启继续使用冻结顺序。“全部”恢复编号顺序。该功能当时仅在v1.3启用。

[对话《要求仅在v1.3按出现类别筛选，各类别按像素量一次性排序，后续改标不动态排序》](conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7)

延伸阅读　[DeepLab水面五级有序分割与v1.2.1](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) · [DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) · [蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [蓝藻标注工作台：多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)

[《蓝藻五级分割区域编辑器》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)
