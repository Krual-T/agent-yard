---
type: Research Record
title: DARPA 小图修复与 ZIP 数据准备
description: DARPA 历史小图通过请求副本补白后，真实 OCR 和图片描述均调用成功。新接收目录将 ZIP 成员整理为独立材料，共 13,922 份，预演通过，原 ZIP 集中归档和正式导入仍暂停。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-image-padding-and-zip-preparation.md
  title: DARPA 小图修复与 ZIP 数据准备（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-image-padding-and-zip-preparation.md"
  title: "DARPA 小图修复与 ZIP 数据准备 · original-research-record"
---

# DARPA 小图修复与 ZIP 数据准备

## 一张只有 9 像素高的图

历史失败 PPT 中的 `image-0.png` 为 168×9 像素，供应商要求宽高都大于 10。原来的 `prepare_vision_image()` 只处理透明背景。我把不足 11 像素的边补白，在请求副本左上角保留全部原像素，不缩放、不裁切。尺寸合格且没有透明信息的图片继续使用原字节。

这张图补到 168×11 后，真实 OCR 返回无文字，图片描述称其为白色横条，原对象字节未变。后端提交 `f993afc` 尚未推送，完整回归 1,091 项通过、14 项跳过。其他图片错误仍会传出，因为扫描文档可能把正文全部放在图片里。

## 把压缩包来源写进文档名

按少坤选定的方式，我从 `ready-20261010` 另建 `ready-flat-20261011`，移除 517 条 ZIP 归档记录，留下 825 份项目正文、4,712 份公告正文和 8,385 份附件。逐个核对成员字节、文件名、来源和公告后，沿用已有文档 UUID，补入 20 条从归档继承的公告关系。

1,989 个非空成员里有一个嵌套 ZIP，还有一份 PDF 同时出现在两个包里，最终给 1,987 份独立文档加了前缀，例如 `20030305155208(zip)_BAA03-17(PIP).doc`。嵌套包展开成 6 份文档，保留两层包名。重复 PDF 只登记一次，名称保留两个来源。两个零字节成员仍缺有效原件，IFM 仍缺模板。

新包校验零错误、4,164 条提醒，正式库预演为 13,922 份新增、零复用。4 份大文件仍需把导入上限调至 100 MiB。AnyDoc 抽读改名后的 DOC、XLS、PPT 均成功，特定旧 DOC 的文本框仍需另走转换流程。

少坤随后提出把原 ZIP 集中存放。当时原 ZIP 还在旧准备目录，进一步调整和导入均暂停，前端、API、Celery 已关闭。模型请求的限额共享、临时错误退避、全局故障暂停及分阶段进度展示还停留在讨论阶段。

延伸阅读　[DARPA 本地接收、附件来源和处理进度讨论稿](/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md)

[《DARPA 小图修复与 ZIP 数据准备》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-image-padding-and-zip-preparation.md)
