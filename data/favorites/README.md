# LifeKernel 私人收藏库

这里保存小红书、抖音和 B 站收藏的只读快照、统一索引及派生视图。

## 目录

- `snapshots/YYYY-MM-DD/`：当次盘点的数据快照和覆盖清单，生成后不手工改写。
- `index/current.jsonl`：跨平台统一检索入口，可由快照重新生成。
- `index/manifest.json`：派生索引统计、各平台最近一次覆盖信息及所有来源快照的采集口径。
- `views/platform-summaries/`：各平台的人类可读清单。
- `views/overview.md`：当前三平台覆盖和精度限制。
- `queues/`：与具体目标绑定的短期阅读、试验或决策队列。

## 数据与 Git 边界

- `snapshots/`、`queues/`、本说明和生成器进入 LifeKernel 私有 Git：它们体积小、不可从当前平台状态可靠重建，并且需要跨设备恢复与审计。
- `index/` 和 `views/` 由快照确定性生成，保持 Git 忽略。
- 不保存 Cookie、token、签名参数、头像、封面、媒体地址或原始页面附件。
- 列表分类只用于筛选，不代表正文级判断，也不代表用户认可收藏内容。
- 只有经过核实并符合 Wiki 来源规则的结论，才进入正式 Wiki；收藏快照本身不是长期知识结论。

## 重建当前索引

在 LifeKernel 根目录运行：

```bash
node data/favorites/build-index.mjs
```

先完成当日采集，再运行生成器。脚本只读取所有 `snapshots/YYYY-MM-DD/` 下已有平台的 `items.jsonl` 和日期根下的 `manifest.json`，按日期升序合并。不再读取 Markdown 重建数据，也不改写任何来源快照（包括 `2026-08-24`）。只生成以下四个派生文件：

- `index/current.jsonl`
- `index/manifest.json`
- `views/overview.md`
- `views/platform-summaries/xiaohongshu-current.md`

## 日期增量采集约定

同日再次采集使用 `snapshots/YYYY-MM-DD--002/`，后续依次为 `--003`、`--004`。不带后缀的日期目录是首批，按目录名顺序合并，保留各批原快照；`snapshot_date` 仍是纯日期，派生 manifest 用 `snapshot_batch` 标识具体批次。可读清单按批次倒序排列。

例如当日小红书数据写入 `snapshots/2026-09-06/xiaohongshu/items.jsonl`，沿用旧 schema：`sequence, note_id, title, author, author_id, content_type, likes, category`。未知字段写 `null`；`note_id` 必须是非空字符串。

日期根下的 `manifest.json` 由采集方填写，示例中的未知计数在采集完成后替换：

```json
{
  "snapshot_date": "2026-09-06",
  "mode": "incremental",
  "platform_coverage": {
    "xiaohongshu": {
      "page_displayed": 536,
      "observed_records": null,
      "new_records": null,
      "boundary_note_id": null,
      "precision_limit": "仅采集本次观察范围；未观察旧项未核验，不代表当前全量"
    }
  }
}
```

- 小红书按 `note_id`、抖音按 `work_id`、B 站按 `bvid` 去重；新日期记录整条覆盖旧日期同 ID 记录，包括 `null`，未再次观察到的旧项继续保留。增量中缺席不表示取消收藏或失效。
- B 站同日期的多个收藏夹记录先沿用原规则合并 `source_sequences` 和 `collections`，再参与跨日期合并。抖音和 B 站的归一化字段规则不变。
- 统一索引每条 `snapshot_date` 来自该条实际来源目录日期，不批量改成最新日期。小红书没有显式 `availability` 时为 `null`，不根据列表出现推断详情可用；其他平台历史可用性也不代表当前核验。
- 索引 manifest 的 `snapshot_date` 仅表示最新输入日期；`platform_coverage` 是各平台最近一次采集元数据，不与旧覆盖字段混合。`source_snapshots` 保留各次覆盖信息，`indexed_by_platform` 才是累计去重数量。缺少历史 manifest 或 mode 时不推断全量，mode 标为 `unspecified`。
- 页面显示数、观察数、新增数互不等同；不要用显示总数减累计索引数来推断失效数量。
- 测试时把生成器和 fixture 复制到临时目录运行；采集未完成时不要在本目录运行生成器。
