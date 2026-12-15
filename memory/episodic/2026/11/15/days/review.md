---
type: Note
title: 2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用
description: 少坤确定了蓝藻分类和分割的版本规则，标注工作台完成数据隔离与中断恢复改造。旧浏览器页面和Yard原会话里的大文件又暴露了两处发布验收遗漏。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/15/days/review.md
  title: 2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用（重写前全文）
- resource: "/episodic/2026/11/14/days/review.md"
  title: "2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线"
- resource: "/episodic/2026/11/13/days/review.md"
  title: "2026-11-13 复盘准备：重新核对分类标注与专报体裁"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/weeks/2026/2026-W46/review.md"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md"
  title: "蓝藻五级分割区域编辑器"
- resource: "/episodic/2026/11/09/fayu-weekly.md"
  title: "Fayu 周报：2026-11-09 当周"
- resource: "conversation://codex/01a1dfd4-c161-7661-b7b9-9e735c370ef7"
  title: "2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用 · preparation-conversation"
- resource: "git://lifekernel/9376d94da270147968f3a25cb5f3b06566615156/wiki/projects/cyanobacteria/classification-review.md"
  title: "2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用 · annotation-workspace-at-reading"
- resource: "https://www.sqlite.org/backup.html"
  title: "2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用 · sqlite-backup-reference"
---

# 2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用

## 同一张图在不同版本里各自算进度

少坤把分割划为v1.0原始二值、v1.1三类、v1.2五类，分类划为v1.0原始和v1.1重标。原始版只读，三类旧1200张保留采纳历史，全部重新待审。导出同时登记数据集和标注版本。20:22切换时，分类已复核2365／4161张，2631条事件全部保留，三类新一轮完成2张，五类完成17张。

少坤关心重启后还能否接着标。完成决定和已保存草稿原先就在SQLite，待审队列可从全集扣除完成记录重建。真正容易丢失的是浏览器未确认的修改，外部分区图和旧运行目录变化还会改变基线或导致读取失败。

改造后原图和标签从独立数据集读取，浏览器恢复编辑时核对图片、版本和修订。聚类、推理、导出先登记任务，重启后排队任务继续，执行中任务标记中断供重试。保存响应丢失时先查服务器。回迁演练特意在副本里新增审核，验证回滚也能带回新增决定和事件。

同机抽查5张图，元数据请求中位耗时从995.69降至6.56毫秒，首屏资源减少85.15%。少坤说绿色水面上难辨区域，配色随之禁用绿色系。完整逐图人工用时仍缺对照。

## 用已有页面和原文件验收

旧缓存页面加载新版脚本后，五类选择器消失，刷新也读不到图。首次发布漏测了这条路径，修复后补验版本往返、空队列和刷新恢复。

Yard打不开约14MB的Word，原因是宿主读取上限10MiB，查看器收到空内容。改走HTTP二进制传输后，正式HTTPS原会话成功显示正文和10张内嵌图片，打开时仍需下载全文件。首次部署因检查路径写错回退，修正后切换成功。HTML也支持预览和源码切换。

## 公司周报

经少坤授权，AI4SS、DATGS、Langfuse和Service Hub的16项工作与5项下周计划写入周报，revision 141回读核对了16个PR链接。后端PR1078当时仍有冲突，六类专报处于方案阶段，Langfuse约95%的降幅来自合成长历史OTLP对照，生产存储效果尚待观察。

延伸阅读　[Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) · [蓝藻标注工作台上线与分类复核历史（11月13—22日）](/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md) · [河海硕士学业与蓝藻项目规划](/semantic/entities/projects/hhu-masters-research-planning.md) · [蓝藻五级分割编辑器开发与上线历史（11月14—21日）](/episodic/2026/11/14/cyanobacteria-segmentation-editor-20261114-21.md)

[《2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/15/days/review.md)
