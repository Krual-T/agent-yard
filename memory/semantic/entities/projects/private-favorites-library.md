---
type: Note
title: 私人收藏库与小红书增量续存
description: 少坤的三平台收藏库直接从 RustFS 已发布版本查询，日常不留本地全库。普通 Chrome 续存小红书 25 条后，三平台累计 761 条，历史收藏仍有缺口。
tags:
- favorites
- xiaohongshu
- object-storage
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/private-favorites-library.md
  title: 私人收藏库与小红书增量续存（重写前全文）
---

# 私人收藏库与小红书增量续存

## 查收藏和补增量

在 LifeKernel 根目录用 `node scripts/favorites/sync.mjs query '关键词'` 查已存条目。同一入口的 `status` 查看批次和数量，`list --platform xhs --limit 10` 查看小红书最近入库项。程序先固定 RustFS 的 `data/favorites/manifest.json` 版本，再按清单指定的版本读取各平台 `items.jsonl`，在内存中合并。存储不可用时查询报错。只有 `export <新目录>` 会导出全库。

少坤授权沿用旧库续存小红书，未设置自动同步。补录时优先用普通桌面 Chrome 的既有登录，从最新收藏分段往下读，保留重叠段，按内容 ID 与旧库核对，读到连续命中旧记录。Yard 独立浏览器曾在补齐 CDN 直连后仍报 `300012`，普通 Chrome 当次可直接读取。扫码后后台页若仍提示登录，先把页面切到前台检查。

把本批 `manifest.json` 和平台条目放入临时目录，执行 `node scripts/favorites/sync.mjs update <临时目录>`。同 ID 整条覆盖，`null` 也会覆盖旧值，未见的旧项保留。程序先上传变化文件，最后发布清单。响应不确定时先查 `status`，读回核对后再清理输入。

## 怎样理解库里的数量

普通 Chrome 那批实读前 50 条，前 25 条全新，第 26—50 条对应旧库第 1—9、11—26 条。旧第 10 条缺席原因未知，仍保留。发布后小红书 507 条、抖音 129 条、B 站 125 条，共 761 条。小红书最新入库 ID 为 `6b064c40000000002a00f78e`。页面从 614 增至 640 篇，比确认新增多 1 篇。早期页面已有 498 篇时只存下 371 条有标题记录，续存最新段没有补齐历史。

库里保存列表元数据，标题可能截断，详情可用性常为未知。查正文需另开原帖。追读收藏得到的 `research-starter-kit` 是飞书科研手册入口，`find-methodology` 收有转载文字版的 12 份提示词，与视频所称 10 项尚未逐项对应。少坤希望我开始任务前主动查看工具箱里是否有适用方法。

[对话《要求更新小红书新增收藏、排查代理并改用电脑直接打开普通Chrome》](conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8)

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md) · [PDF 解析收藏核验](/semantic/concepts/document-processing/pdf-parsing.md)

[《私人收藏库与小红书增量续存》的完整记录和引用](/archive/records/semantic/entities/projects/private-favorites-library.md)
