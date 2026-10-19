# LifeKernel 私人收藏库

这里是小红书、抖音和 B 站收藏列表数据的本地工作缓存。权威数据保存在自建 RustFS 的 `lifekernel` 桶，统一索引和可读视图由平台文件重建。收藏数据不包含正文、视频或原始页面附件。

## 目录与存储边界

对象键与本地缓存保持同一结构，日期留在记录和清单中：

```text
data/favorites/
├── manifest.json              # 发布清单：对象版本、采集批次、覆盖限制
├── xhs/
│   └── items.jsonl            # note_id 去重后的已知收藏
├── douyin/
│   ├── items.jsonl            # work_id 去重后的已知收藏
│   ├── folders.jsonl
│   └── mixes.jsonl
├── bilibili/
│   ├── items.jsonl            # bvid 去重，保留同批收藏夹与序号
│   ├── folders.jsonl
│   └── subscriptions.jsonl
├── index/                    # 可重建的跨平台检索缓存
└── views/                    # 可重建的人类可读清单
```

- RustFS 保存平台数据和 `manifest.json`。本地这些文件及 `incoming/`、`index/`、`views/` 均被 Git 忽略。
- 本说明、生成器、同步程序和测试进入私有 Git。收藏衍生的研究分析进入 Wiki，已有的 [PDF 解析核验](../../wiki/research/favorites/pdf-parsing.md)已从旧 `queues/` 迁入。
- 旧日期快照在迁移验收后退出当前 Git；原始副本按迁移记录保全。历史每批的完整采集 manifest 保存在新清单的 `batches[].metadata`，每条收藏保留其实际来源日期与批次。
- 不保存 Cookie、token、签名参数、头像、封面或媒体地址。分类用于标题筛选；收藏不代表本人认可其中主张。

## 读取与恢复

在 LifeKernel 根目录运行：

```bash
# 从 RustFS 已发布清单取回平台文件，同时重建索引和视图
node data/favorites/sync.mjs pull

# 已有完整缓存时可离线重建
node data/favorites/build-index.mjs

# 验证另一缓存目录能够独立恢复
node data/favorites/sync.mjs pull --root /absolute/path/to/empty-cache
```

查已留存内容先用 `index/current.jsonl`；`index/manifest.json` 保存累计去重统计、各平台最近覆盖和全部历史采集口径。可读清单在 `views/overview.md` 与 `views/platform-summaries/xiaohongshu-current.md`。本地缓存代表上次成功同步的版本；需要最新收藏时，仍须按授权从平台实读增量。

同步调用统一的 `scripts/object_store.py`，配置位置为 `~/.config/lifekernel/object-storage.json`，凭据在 Git 外。不要用通用 `restore data/favorites/` 代替 `sync.mjs pull`：上传中断时，部分数据 key 的最新版本可能尚未发布，读取必须遵循清单记录的 `versionId`。

## 增量更新

先在 `incoming/` 或其他临时目录完成一批采集，写好 `manifest.json` 以及本次出现的平台 `items.jsonl`。目录名不要求日期。小红书使用 `xhs/`，字段中的平台名称仍为 `xiaohongshu`。

```text
incoming/
├── manifest.json
└── xhs/items.jsonl
```

采集清单示例（计数按实读结果填写）：

```json
{
  "snapshot_date": "2026-10-20",
  "snapshot_batch": "2026-10-20",
  "mode": "incremental",
  "platform_coverage": {
    "xiaohongshu": {
      "page_displayed": null,
      "observed_records": 3,
      "new_records": 1,
      "boundary_note_id": "实际核对到的旧边界ID",
      "precision_limit": "仅实读最新段，未重新核对历史全量"
    }
  }
}
```

小红书条目沿用 `sequence, note_id, title, author, author_id, content_type, likes, category`；未知字段写 `null`，`note_id` 必须为非空字符串。点赞只有显示值时另存 `likes_display`。抖音、B 站沿用原采集字段。同日后续批次使用 `YYYY-MM-DD--002`、`--003`，批次必须晚于已发布批次。

```bash
node data/favorites/sync.mjs update data/favorites/incoming
```

更新会先从 RustFS 取回完整的已发布版本，再合并输入、上传变化的平台文件，最后发布清单并替换本地缓存。成功后可清理该临时输入。数据上传阶段失败时保留输入并重试；清单提交响应丢失时，程序会读回清单及其固定版本，确认批次和内容一致后认定成功。无法读回或内容不相符时，程序明确返回“发布结果未确认”：保留输入，恢复连接后先 `pull` 检查批次。新批次已发布就无须重复采集；仍是旧批次时再重试 `update`。首次 `publish` 重试也会识别已成功提交的相同内容。

## 合并与发布规则

- 小红书按 `note_id`、抖音按 `work_id`、B 站按 `bvid` 合并。新批次记录整条覆盖同 ID 旧项，包括 `null`；未再次观察的旧项继续保留。缺席不代表取消收藏或失效。
- B 站同批次多收藏夹先合并 `source_sequences`、`collections`，再覆盖历史同 ID 记录。新批次不把旧收藏夹当作本次实读结果。
- `folders.jsonl`、`mixes.jsonl`、`subscriptions.jsonl` 是各自的完整观察列表；更新时只在完成对应列表采集后提供，未提供的文件沿用已发布版本。
- `snapshot_date` 和 `snapshot_batch` 属于每条记录的真实采集来源；`batches` 保留历史覆盖说明。累计数量、页面显示数量、实际观察数量互不等同，不能据其差值推断失效。
- 文件使用稳定对象 key，清单固定引用各自的 S3 `versionId`。在清单提交前，数据上传失败不会改变已发布版本；清单提交后的结果以读回内容为准。首次 `publish` 以不可覆盖方式创建清单；后续更新只用 `update`。
- 本机共享锁阻止多个工作树同时同步；索引生成与缓存替换实际持有同一把本地锁，覆盖完整的读取、生成和写入过程。进程崩溃后 `pull` 会确认旧进程已退出，再恢复缓存。当前按单设备写入使用，不支持多设备同时采集更新。
- 本地离线缓存和同机 RustFS 不构成独立灾备；保全的迁移原件在独立备份落实前继续保留。

## 一次性历史迁移与验证

以下迁移已在本轮工作树执行；正式稳定缓存存在时，程序会拒绝再次覆盖：

```bash
node data/favorites/sync.mjs migrate data/favorites/snapshots
node data/favorites/sync.mjs publish
node --test data/favorites/favorites.test.mjs
```

迁移先按旧日期目录顺序合并全部增量，再写稳定平台文件；不会删除原快照。2026-10-19 已完成本地归并和首次 RustFS 发布：小红书 454 条、抖音 129 条、B 站 125 条，共 708 条；迁移前后统一索引逐字节一致，历史覆盖信息及收藏夹、合集、订阅记录一致。8 组自动测试覆盖正常归并、离线重建、上传与下载中断、响应丢失、首次发布重试及真实进程读写互斥。真实 RustFS 空缓存取回已通过，恢复后重建的统一索引与迁移前逐字节一致。
