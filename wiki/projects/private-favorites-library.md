---
type: Note
title: 私人收藏库与小红书增量续存
description: 直接查询 RustFS 三平台收藏的入口、增量更新方法与覆盖限制
tags: [favorites, xiaohongshu, object-storage]
status: stable
sources:
  - id: favorites-cdn-direct-retry-20261125
    resource: command://local/2026-11-25-yard-browser-xhs-cdn-direct
    author: agent:jarvis
    title: 补齐遗漏的xhscdn直连规则并验证小红书代理域名从5个降为0，登录仍报300012，未发布批次
  - id: favorites-direct-retry-20261125
    resource: command://local/2026-11-25-yard-browser-xhs-direct
    author: agent:jarvis
    title: 小红书改为直连后回到国内站，登录激活接口及返回首页重试仍报300012，未发布收藏批次
  - id: favorites-increment-request-20261125
    resource: conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8
    author: human:tang-shaokun
    title: 要求更新小红书新增收藏并确认已扫码
  - id: favorites-login-limit-20261125
    resource: command://browser/2026-11-25-xhs-login-limit
    author: agent:jarvis
    title: 扫码后网页提示网络风险300012，返回首页仍要求登录；RustFS清单仍为11月11日批次
  - id: favorites-increment-20261111
    resource: conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab
    author: human:tang-shaokun
  - id: favorites-increment-validation-20261111
    resource: command://local/2026-11-11-xhs-favorites-increment
    author: agent:jarvis
  - id: favorites-sync-authorization
    resource: conversation://lifekernel/2026-09-06-private-favorites-sync
    author: human:tang-shaokun
  - id: favorites-local-contract
    resource: ../../scripts/favorites/README.md
    author: process:codex
  - id: favorites-storage-manifest
    resource: s3://lifekernel/data/favorites/manifest.json
    author: process:codex
  - id: favorites-stable-migration
    resource: command://local/2026-10-19-favorites-stable-migration
    author: process:codex
  - id: favorites-direct-read-validation
    resource: command://local/2026-10-19-favorites-direct-rustfs-read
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

**当前直接读取 RustFS，不保留持久本地缓存。** 查询先固定已发布清单版本，再在内存里读取其引用的数据版本。常用入口为 `node scripts/favorites/sync.mjs query '关键词'`、`list --platform xhs --limit 10` 和 `status`。收藏程序、测试和说明已迁入 `scripts/favorites/`，本地 `data/favorites/` 退出当前结构。更新成功后也不在本地留下合并后的全库；只有显式 `export <新目录>` 才导出文件。

2026-11-25 继续更新：本人扫码确认后，网页显示“安全限制 / IP at risk. Switch to a secure network and retry.”，错误码 `300012`。按本人提出的代理疑问核对，首轮排除主站等域名后回到国内站，但实际连接观测发现仍有 5 个遗漏的 `xhscdn.com` 子域经日本代理。补齐 CDN 排除规则并重载后，18 秒加载观测中的小红书代理域名降为 0，主站、登录接口及资源服务器均出现直接连接；登录激活接口 `/api/sns/web/v1/login/activate` 仍触发同一错误，未能调出新二维码。具体平台判定原因尚未取得，当前个人 Chrome 扩展未连接。尚未读取本次收藏列表，也未发布新批次；已保留页面，待平台允许正常登录后接续。代理机制、连接证据与回退方式见[本机浏览器自动化](../infrastructure/devices-and-access.md#本机浏览器自动化)。[请求与反馈](conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8) [初次登录核对](command://browser/2026-11-25-xhs-login-limit) [补齐直连与复测](command://local/2026-11-25-yard-browser-xhs-cdn-direct)

最近一次平台采集为 **2026-11-11**：登录浏览器实读收藏列表前 40 条，前 28 条均未命中原有 454 条索引，第 29—40 条连续对应旧库首 12 条；已保存 28 条新增。合并后小红书累计去重 **482 条**，抖音 129 条、B 站 125 条，三平台共 **736 条**。最新段首条为“量化界最高的山已经出现 #金融 #量化 #开源”（小密），ID 为 `6ae47e8e000000001900299f`；旧边界为 `6ac70b7100000000120363fe`。批次元数据保存在稳定清单的 `batches` 中。

页面显示 **614 篇**，较 2026-10-14 的 584 篇净增 30，与确认新增数相差 2 条，差额原因未核验。本次只核对最新段，未读取正文或全量检查历史遗漏、取消收藏、失效及排序变化；分类据列表标题初筛，标题可能截断，收藏时间与内容形式未知。浏览器连接已恢复，并经本人手机扫码登录后读取收藏；恢复与回退方式见[本机浏览器自动化](../infrastructure/devices-and-access.md#本机浏览器自动化)。

## 既有库与历史批次

**2026-10-19 存储迁移与直读验证**：5 批历史增量已归并到 RustFS 的 `data/favorites/{xhs,douyin,bilibili}/items.jsonl`，当时为小红书 454 条、抖音 129 条、B 站 125 条，共 708 条。迁移前后索引一致，各条来源日期、全部采集覆盖说明、收藏夹、合集和订阅记录保持。已通过真实 RustFS 直接列举 708 条、查询 `PDF` 命中 6 条，读取未生成本地数据文件。旧日期快照已退出当前 Git 树；迁移副本的保留与清理见 [RustFS 维护说明](../../scripts/rustfs/README.md)。

2026-10-14：登录浏览器实读收藏列表前 30 条，前 5 条未命中旧索引，第 6—30 条连续命中旧库首 25 条；保存 5 条新增。页面显示 584 篇，较上次增加 5；合并后小红书累计去重 454 条，三平台累计 708 条。最新段首条为“南大教授科研skill！太夯了！”（科研民工小王），ID 为 `6ac70b7100000000120363fe`；旧边界为 `6ac76526000000000a025323`。仅核对最新段，未全量检查历史遗漏、取消收藏或排序变化。

2026-10-10：登录浏览器实读收藏列表前 50 条，前 39 条均未命中旧索引，第 40—50 条连续命中旧库首 11 条；保存 39 条新增。页面显示 579 篇；合并后小红书累计去重 449 条，三平台累计 703 条。最新段首条为“实测好用的10个prompt（合集）”（数字生命卡兹克），ID 为 `6ac76526000000000a025323`；旧边界为 `6a9ccb16000000001103b245`。页面显示总数较上次增加 42，但当次只确认 39 条新增，差额原因未核验；未全量检查历史遗漏、取消收藏或排序变化。原始列表元数据已归并到稳定平台文件，来源批次为 `2026-10-10`。

汤少坤已留存小红书、抖音和 B 站收藏，2026-09-06 授权沿用原库补齐小红书增量，并修改一次性重建脚本。2026-09-08 迁入 `data/favorites/`，当时小型来源快照随私有 Git 保存；2026-10-19 改为 RustFS 稳定对象键，后续按本人要求直接读取，不维护持久本地缓存。Git 维护程序与说明，收藏衍生研究归 Wiki，已有 [PDF 解析核验](../topics/document-processing/pdf-parsing.md)已从旧队列目录迁入。查找已留存内容时用直读查询入口；需要平台最新收藏或正文时再使用已登录浏览器。收藏库保存列表元数据，不保存全文、视频或原始附件。

2026-09-06 实读小红书前 40 条，第 39、40 条分别命中 2026-08-24 旧索引的首两条；前 38 条均未命中旧索引，本次将其写入新的日期增量快照。其中 18 条对应 2026-08-28 已有摘要但未正式入索引的增量，另 20 条为其后的新增段。页面显示 536 篇；合并后小红书累计去重索引为 409 条，抖音 129 条，B 站 125 条，总计 663 条。

同日第二次补录批次为 `2026-09-06--002`：实读最新三条，后两条命中上一批索引首两条，补入“给 Astra 两个链接，让它重写 AGENTS.md”（Alpha Mao），最新段首条 ID 为 `6a9ccb16000000001103b245`。页面显示 537 篇；小红书累计 410 条，三平台累计 664 条。第二批旧边界为 `6a9aa56b000000002802fb2e`。边界仅用于下次增量核对，不能据此认定旧记录全部仍在收藏。

## 查询与更新

- `s3://lifekernel/data/favorites/manifest.json`：发布入口，包含每个平台文件的固定 S3 版本、各批完整采集说明及覆盖范围。
- `data/favorites/{xhs,douyin,bilibili}/items.jsonl`：RustFS 中的平台稳定对象键。抖音、B 站的收藏夹、合集和订阅另存对应平台目录，时间与来源在元数据中。
- `sync.mjs list/query`：直接读固定对象版本，在内存中归一化并返回 JSON；默认最多 20 条，可用 `--platform`、`--limit` 筛选。小红书按最新来源批次在前排列。
- `sync.mjs status`：直接读取清单，返回平台累计数量、历史采集口径与最近边界。`build-index.mjs` 仅负责内存归一化，不生成持久索引。
- `sync.mjs update`：在内存中合并采集输入，上传变化的数据文件，最后发布固定版本清单。发布响应丢失后直接读回确认；本机写锁阻止同时更新，查询通过固定清单版本保持一致。

在项目根目录执行 `node scripts/favorites/sync.mjs query '关键词'` 查询，`node scripts/favorites/sync.mjs status` 查看最近边界。未来增量先采集到旧边界，在明确的临时目录写入 `manifest.json` 和本次平台条目，再执行 `node scripts/favorites/sync.mjs update <临时目录>`。更新从 RustFS 读取已发布版本，按内容 ID 整条覆盖，包括 `null`；未观察旧项保留。同日第二批仍用 `YYYY-MM-DD--002`，批次只放元数据，稳定对象键没有日期层。输入在失败时保留，上传暂存自动清理。清单发布结果不确定时先用 `status` 检查批次。需要一次性导出时显式执行 `export <新目录>`，不用于日常查询。详细字段和失败恢复见 [收藏库说明](../../scripts/favorites/README.md)。

## 验证与限制

- 2026-11-11 更新后直读已发布版本：小红书累计 482 条，旧库 454 个 ID 全部保留；本批 28 条的标题、作者、作者 ID、分类、序号和点赞字段与采集输入一致。核验后清理本批临时输入，不保存本地全库。
- 2026-09-06 首批验证了 663 个唯一索引 ID、抖音和 B 站 254 条记录逐条不变、所有来源快照字节不变，以及重复重建索引一致。
- 同日第二批验证了仅新增一个 ID、之前全部 663 条记录逐条不变、664 个唯一 ID、来源快照字节不变及同日批次重复重建一致。
- 旧小红书索引原先把列表记录统一标为可用；现在没有详情可用性证据的记录标为未知，标题、作者、点赞数等原字段保留。历史列表出现不等于当下详情可访问。
- 2026-08-24 页面显示 498，但当时只保存 371 条有标题记录。本次补齐最新段，没有补齐历史覆盖缺口，也没有全量检查取消收藏、失效或排序变化。
- 精确点赞数不可得时保存 `null`，可读显示值另存 `likes_display`。分类仅据标题初筛；标题可能截断，收藏或标题中的宣传不等于已核验结论。
- 不保存 Cookie、token、签名参数、头像、封面和媒体地址。平台数据与采集清单保存在自建对象存储，默认读取与更新不保留全库本地副本；Wiki 保存查询入口与覆盖状态。RustFS 不可用时查询直接报错，不回退过期数据。单机 RustFS 不是独立灾备。

## 收藏追读入口

2026-10-14，追读“南大教授科研skill！太夯了！”：笔记作者“科研民工小王”在置顶评论的回复中提供 [LAMDA-NeSy/Research-Starter-Kit](https://github.com/LAMDA-NeSy/Research-Starter-Kit)，并在另一条回复说明无需安装、直接在 GitHub 查看。已打开仓库核对 README：项目为郭兰哲发起的科研入门指南，入口包括找论文、读论文、想 Idea、学术汇报、论文各章节写作及 Rebuttal 等飞书手册。上游当时的根目录为 README、assets 和 .DS_Store；上游原本是指南仓库。查找阶段仅确认仓库与指南入口，未阅读全部手册。

同日，按汤少坤明确要求，将仓库完整克隆到项目的 `.agents/skills/research-pack/research-starter-kit/`（上游基线 `36ba390`），把 `README.md` 更名为 `SKILL.md`，仅新增 `name: research-starter-kit` 与适用范围描述的 YAML frontmatter，原正文及链接保持不变。技能格式校验通过；保留独立 Git 历史和 origin，本地适配在克隆仓库内提交、不推送。作为第三方安装，该目录按现有规则不进入 LifeKernel Git。它目前是飞书手册的技能入口，不包含全部手册正文。

2026-10-10，汤少坤要求提取最新收藏“实测好用的10个prompt（合集）”中的方法，允许改找作者提供的文字版。检索并读取到[TRAE 社区署名转载的 12 个 Prompt 全文](https://forum.trae.cn/t/topic/177580)，其指向[公众号原文](https://mp.weixin.qq.com/s/NAdhdFrUq9-BKelqzqpwBQ)。公众号原页当次要求验证，视频媒体读取失败；尚未核实文字版 12 项与视频 10 项的逐项对应。后续可以从文字版继续，不把两者当成已确认相同的合集。

同日按本人要求创建个人技能“方法论”，随后依本人指定更名为 `find-methodology`，当前目录、内部名称与显示名称一致，位置为 `/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/find-methodology/`。汤少坤明确表示已取得作者授权入库及二次改写，并要求技能中移除作者、来源和授权说明。`references/` 下 12 个 Markdown 分别保存完整提示词；本轮按“先不改原文，只改助手撰写内容”的要求，精简入口与重复说明，提示词正文保持原措辞。入口逐一链接；尚未与公众号原站逐字核对。该技能位于个人技能目录，不在 LifeKernel Git 内。

2026-10-10，汤少坤明确要求：开始任何任务前，AI 主动查看工具箱中有没有适用的方法，不以先识别关键障碍为前提；对话中出现新的、可用的方法论时，可以加入工具箱。技能触发描述与使用说明已据此更新，新方法各自保存为独立 Markdown 并加入入口；现有 12 份提示词正文未改。

## 下一次继续

2026-11-11 批次已完成，无自动同步任务；2026-11-25 的更新待网页登录恢复。继续时先检查保留页面是否已能进入收藏页，再通过 `status` 和 `list` 直接查看 RustFS 已保存的边界，读取平台当前收藏并合并；若需要全文或研究结论，另选具体条目核验，不从标题直接推断。

2026-10-14 浏览器操作经验：本人扫码确认后，后台页面仍显示旧登录提示；通过 Kimi WebBridge 的 `cdp` 调用 `Page.bringToFront`，工具实际启用 focus emulation 后，页面显示已登录并可读取收藏。遇到同类停滞，先恢复页面活动并检查，不立即刷新二维码或要求重复扫码；结束后调用 `Emulation.setFocusEmulationEnabled`，参数为 `{"enabled":false}`。
