---
type: Research Record
title: 2026-11-09 蓝藻原图样本导入与盘点
description: 少坤提供的蓝藻样本已在R740导入2,946张原图，全部解码正常，未附标注和分级规范。相邻画面采集密集，后续划分适合先隔离采集批次。
tags:
- cyanobacteria
- dataset
- inventory
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/data/sample-inventory-20261109.md
  title: 2026-11-09 蓝藻原图样本导入与盘点（重写前全文）
- resource: "conversation://lifekernel/2026-11-09-cyanobacteria-sample-download"
  title: "2026-11-09 蓝藻原图样本导入与盘点 · sample-request"
- resource: "git://lifekernel/0f725f7ebe934a8f1df76f10530dad93c56fcd60/wiki/projects/cyanobacteria-water-bloom-vision.md"
  title: "2026-11-09 蓝藻原图样本导入与盘点 · original-project-record"
---

# 2026-11-09 蓝藻原图样本导入与盘点

少坤提供了“蓝藻样本”网盘分享，随后决定用Windows上的`蓝藻样本.zip`替换未完成的下载。我通过校园网将原包传到R740，解压至`/data1/tsk/蓝藻样本/`。包内3,067张JPEG全部通过CRC检查，其中121张带副本后缀，与对应原图逐字节相同。原包保留副本，解压目录按分享清单保留2,946张，共14,023,610,368字节，逐张核对无缺失或大小差异。

全部图片完整解码正常，均为RGB并带GPS。DJI M3TD拍摄的4032×3024图片有2,734张，DJI M30T拍摄的4000×3000图片有212张。按文件名统计，采集覆盖2026年6月1日至7月20日的30个日期，6月2,495张，7月451张。分享中没有标签、轻重分级标准或训练划分。与旧蓝藻和水葫芦项目157,614个图像路径按`DJI_`起始的文件名匹配，未发现同名文件，跨库内容去重尚未做。

我按每天一张看过预览，能看到反光、零散藻带和连续聚积，多日重复出现相似岸线与拦网。同编号同日的2,916对相邻图片间隔中位数为7秒，96.84%不超过15秒。随机拆图容易把近似画面分到两组，建议先按采集批次隔离，再结合评估目标决定是否隔离地点。这批图单独作为待标原图保存，源清单、导入明细和逐图元数据在`_audit/`。

延伸阅读　[蓝藻项目背景与阶段记录（2026年8—11月）](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md)

[《2026-11-09 蓝藻原图样本导入与盘点》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/data/sample-inventory-20261109.md)
