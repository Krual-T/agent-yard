---
type: Note
title: 私人收藏库与小红书增量续存
description: 恢复三平台收藏的 RustFS 稳定路径、本地缓存、增量更新入口与覆盖限制
tags: [favorites, xiaohongshu, local-library]
status: stable
sources:
  - id: favorites-sync-authorization
    resource: conversation://lifekernel/2026-09-06-private-favorites-sync
    author: human:tang-shaokun
  - id: favorites-local-contract
    resource: ../../data/favorites/README.md
    author: process:codex
  - id: favorites-storage-manifest
    resource: s3://lifekernel/data/favorites/manifest.json
    author: process:codex
  - id: favorites-stable-migration
    resource: command://local/2026-10-19-favorites-stable-migration
    author: process:codex
  - id: khazix-prompt-text-reprint
    resource: https://forum.trae.cn/t/topic/177580
  - id: research-starter-xhs
    resource: https://www.xiaohongshu.com/explore/6ac70b7100000000120363fe
  - id: research-starter-repository
    resource: https://github.com/LAMDA-NeSy/Research-Starter-Kit
---

# 私人收藏库与小红书增量续存

## 当前状态

**2026-10-19 存储迁移**：5 批历史增量已归并为 `data/favorites/{xhs,douyin,bilibili}/items.jsonl` 并发布到 RustFS，累计仍为小红书 454 条、抖音 129 条、B 站 125 条，共 708 条。迁移前后统一索引逐字节一致，各条来源日期、全部采集覆盖说明、收藏夹、合集和订阅记录保持。已从 RustFS 恢复到空目录，重建索引与原索引逐字节一致；更新入口验证了并发互斥、部分上传失败、发布响应丢失后的确认与首次发布重试。旧日期快照退出当前 Git 树，原始副本保存在本机迁移备份及 Git 历史。

最近一次平台采集仍为 **2026-10-14**：登录浏览器实读收藏列表前 30 条，前 5 条未命中旧索引，第 6—30 条连续命中旧库首 25 条；保存 5 条新增。页面显示 584 篇，较上次增加 5；合并后小红书累计去重 454 条，三平台累计 708 条。最新段首条为“南大教授科研skill！太夯了！”（科研民工小王），ID 为 `6ac70b7100000000120363fe`；旧边界为 `6ac76526000000000a025323`。仅核对最新段，未全量检查历史遗漏、取消收藏或排序变化。批次元数据保存在稳定清单的 `batches` 中。

## 既有库与历史批次

2026-10-10：登录浏览器实读收藏列表前 50 条，前 39 条均未命中旧索引，第 40—50 条连续命中旧库首 11 条；保存 39 条新增。页面显示 579 篇；合并后小红书累计去重 449 条，三平台累计 703 条。最新段首条为“实测好用的10个prompt（合集）”（数字生命卡兹克），ID 为 `6ac76526000000000a025323`；旧边界为 `6a9ccb16000000001103b245`。页面显示总数较上次增加 42，但当次只确认 39 条新增，差额原因未核验；未全量检查历史遗漏、取消收藏或排序变化。原始列表元数据已归并到稳定平台文件，来源批次为 `2026-10-10`。

汤少坤已留存小红书、抖音和 B 站收藏，2026-09-06 授权沿用原库补齐小红书增量，并修改一次性重建脚本。2026-09-08 迁入 `data/favorites/`，当时小型来源快照随私有 Git 保存；2026-10-19 改为稳定平台文件与 RustFS，Git 维护程序与说明，收藏衍生研究归 Wiki，已有 [PDF 解析核验](../research/favorites/pdf-parsing.md)已从旧队列目录迁入。查找已留存内容时先读本地统一索引；需要最新收藏或正文时再使用已登录浏览器。收藏库保存列表元数据，不保存全文、视频或原始附件。

2026-09-06 实读小红书前 40 条，第 39、40 条分别命中 2026-08-24 旧索引的首两条；前 38 条均未命中旧索引，本次将其写入新的日期增量快照。其中 18 条对应 2026-08-28 已有摘要但未正式入索引的增量，另 20 条为其后的新增段。页面显示 536 篇；合并后小红书累计去重索引为 409 条，抖音 129 条，B 站 125 条，总计 663 条。

同日第二次补录批次为 `2026-09-06--002`：实读最新三条，后两条命中上一批索引首两条，补入“给 Astra 两个链接，让它重写 AGENTS.md”（Alpha Mao），最新段首条 ID 为 `6a9ccb16000000001103b245`。页面显示 537 篇；小红书累计 410 条，三平台累计 664 条。第二批旧边界为 `6a9aa56b000000002802fb2e`。边界仅用于下次增量核对，不能据此认定旧记录全部仍在收藏。

## 保存与重建

- `s3://lifekernel/data/favorites/manifest.json`：发布入口，包含每个平台文件的固定 S3 版本、各批完整采集说明及覆盖范围。
- `data/favorites/{xhs,douyin,bilibili}/items.jsonl`：稳定对象键对应的本地工作缓存。抖音与 B 站的收藏夹、合集和订阅另存对应平台目录，时间与来源在元数据中。
- `index/current.jsonl`：跨平台检索入口；`index/manifest.json` 保存合并统计与各次采集口径。
- `views/platform-summaries/xiaohongshu-current.md`：小红书可读合并清单，最新来源日期在前。
- `build-index.mjs`：读取完整稳定缓存，重建派生索引和视图，可离线运行。
- `sync.mjs`：通过统一对象存储 CLI 拉取、归并和发布。数据文件先上传，最后用单一清单发布固定版本；清单提交前中断保持旧版，提交响应丢失后读回内容确认结果。索引生成与缓存替换持同一本地锁，避免读写交叉。

在项目根目录执行 `node data/favorites/sync.mjs pull` 取回并重建；缓存已有时用 `node data/favorites/build-index.mjs` 离线重建。未来增量先采集到旧边界，在临时目录写入 `manifest.json` 和本次平台条目，再执行 `node data/favorites/sync.mjs update <临时目录>`。更新先取回最新发布版本，按内容 ID 整条覆盖，包括 `null`；未观察旧项保留。同日第二批仍用 `YYYY-MM-DD--002`，但批次只放在元数据中，稳定对象键没有日期层。详细字段和失败恢复见 [收藏库说明](../../data/favorites/README.md)。

## 验证与限制

- 本次验证了 663 个唯一索引 ID、抖音和 B 站 254 条记录逐条不变、所有来源快照字节不变，以及重复重建索引一致。
- 第二批验证了仅新增一个 ID、之前全部 663 条记录逐条不变、664 个唯一 ID、来源快照字节不变及同日批次重复重建一致。
- 旧小红书索引原先把列表记录统一标为可用；现在没有详情可用性证据的记录标为未知，标题、作者、点赞数等原字段保留。历史列表出现不等于当下详情可访问。
- 2026-08-24 页面显示 498，但当时只保存 371 条有标题记录。本次补齐最新段，没有补齐历史覆盖缺口，也没有全量检查取消收藏、失效或排序变化。
- 精确点赞数不可得时保存 `null`，可读显示值另存 `likes_display`。分类仅据标题初筛；标题可能截断，收藏或标题中的宣传不等于已核验结论。
- 不保存 Cookie、token、签名参数、头像、封面和媒体地址。平台数据与采集清单保存在自建对象存储，本地副本是 Git 忽略的缓存；Wiki 保存恢复入口与覆盖状态，不镜像收藏清单。本机 RustFS 与本地缓存不是独立灾备，迁移原件在独立备份落实前保留。

## 收藏追读入口

2026-10-14，追读“南大教授科研skill！太夯了！”：笔记作者“科研民工小王”在置顶评论的回复中提供 [LAMDA-NeSy/Research-Starter-Kit](https://github.com/LAMDA-NeSy/Research-Starter-Kit)，并在另一条回复说明无需安装、直接在 GitHub 查看。已打开仓库核对 README：项目为郭兰哲发起的科研入门指南，入口包括找论文、读论文、想 Idea、学术汇报、论文各章节写作及 Rebuttal 等飞书手册。上游当时的根目录为 README、assets 和 .DS_Store；上游原本是指南仓库。查找阶段仅确认仓库与指南入口，未阅读全部手册。

同日，按汤少坤明确要求，将仓库完整克隆到项目的 `.agents/skills/research-starter-kit/`（上游基线 `36ba390`），把 `README.md` 更名为 `SKILL.md`，仅新增 `name: research-starter-kit` 与适用范围描述的 YAML frontmatter，原正文及链接保持不变。技能格式校验通过；保留独立 Git 历史和 origin，本地适配在克隆仓库内提交、不推送。作为第三方安装，该目录按现有规则不进入 LifeKernel Git。它目前是飞书手册的技能入口，不包含全部手册正文。

2026-10-10，汤少坤要求提取最新收藏“实测好用的10个prompt（合集）”中的方法，允许改找作者提供的文字版。检索并读取到[TRAE 社区署名转载的 12 个 Prompt 全文](https://forum.trae.cn/t/topic/177580)，其指向[公众号原文](https://mp.weixin.qq.com/s/NAdhdFrUq9-BKelqzqpwBQ)。公众号原页当次要求验证，视频媒体读取失败；尚未核实文字版 12 项与视频 10 项的逐项对应。后续可以从文字版继续，不把两者当成已确认相同的合集。

同日按本人要求创建个人技能“方法论”，随后依本人指定更名为 `find-methodology`，当前目录、内部名称与显示名称一致，位置为 `/home/Shaokun.Tang/.codex/skills/find-methodology/`。汤少坤明确表示已取得作者授权入库及二次改写，并要求技能中移除作者、来源和授权说明。`references/` 下 12 个 Markdown 分别保存完整提示词；本轮按“先不改原文，只改助手撰写内容”的要求，精简入口与重复说明，提示词正文保持原措辞。入口逐一链接；尚未与公众号原站逐字核对。该技能位于个人技能目录，不在 LifeKernel Git 内。

2026-10-10，汤少坤明确要求：开始任何任务前，AI 主动查看工具箱中有没有适用的方法，不以先识别关键障碍为前提；对话中出现新的、可用的方法论时，可以加入工具箱。技能触发描述与使用说明已据此更新，新方法各自保存为独立 Markdown 并加入入口；现有 12 份提示词正文未改。

## 下一次继续

增量入库已完成，无自动同步任务。下次按需从本地索引恢复边界、读取当前收藏再合并；若需要全文或研究结论，另选具体条目核验，不从标题直接推断。

2026-10-14 浏览器操作经验：本人扫码确认后，后台页面仍显示旧登录提示；通过 Kimi WebBridge 的 `cdp` 调用 `Page.bringToFront`，工具实际启用 focus emulation 后，页面显示已登录并可读取收藏。遇到同类停滞，先恢复页面活动并检查，不立即刷新二维码或要求重复扫码；结束后调用 `Emulation.setFocusEmulationEnabled`，参数为 `{"enabled":false}`。
