# LifeKernel 私人收藏库

收藏列表直接从自建 RustFS 读取，在内存里查询和生成索引。默认读取和更新都不保存整套本地缓存；仓库维护程序、说明和测试。收藏数据包含列表元数据，不包含正文、视频或原始页面附件。

## 直接查询

在 LifeKernel 根目录运行：

```bash
# 查看各平台数量、最近采集批次、覆盖限制和旧边界
node scripts/favorites/sync.mjs status

# 列举小红书前 10 条，按最近采集批次排列
node scripts/favorites/sync.mjs list --platform xhs --limit 10

# 在标题、描述、作者、分类、收藏夹和内容 ID 中搜索
node scripts/favorites/sync.mjs query 'PDF'
node scripts/favorites/sync.mjs query '科研 skill' --platform xhs --limit 10

# 返回全部已知条目（当前共 708 条）
node scripts/favorites/sync.mjs list --limit 1000
```

`list` 和 `query` 默认最多返回 20 条，支持 `--platform xhs|douyin|bilibili` 和 `--limit <正整数>`。多个搜索词以空格分开，逐词匹配，不区分英文字母大小写。结果为 JSON，包含总命中数、实际返回数、条目及本次清单的固定版本 URI。`status` 读取发布清单，返回采集批次与覆盖统计；计数以该清单为准。

每次查询先固定当前清单的版本，再直接读取清单指向的各文件版本。新发布或上传中断不会让一次查询混入其他批次。查询不下载到文件，不生成 `index/`、`views/`，也不回退本地旧副本；RustFS 不可用时直接报错。`build-index.mjs` 现在是内存索引模块，日常入口统一为上面的命令。

收藏读取复用 `scripts/object_store.py read/stat`，配置位置为 `~/.config/lifekernel/object-storage.json`，凭据保存在 Git 外。需要平台最新收藏或具体正文时，仍按授权从平台实读。

## 对象存储布局

以下路径位于 RustFS 的 `lifekernel` 桶，不要求在本地保留同名目录。日期放在记录和清单中：

```text
s3://lifekernel/data/favorites/
├── manifest.json              # 发布清单：对象版本、采集批次、覆盖限制
├── xhs/
│   └── items.jsonl            # note_id 去重后的已知收藏
├── douyin/
│   ├── items.jsonl            # work_id 去重后的已知收藏
│   ├── folders.jsonl
│   └── mixes.jsonl
└── bilibili/
    ├── items.jsonl            # bvid 去重，保留同批收藏夹与序号
    ├── folders.jsonl
    └── subscriptions.jsonl
```

收藏衍生研究进入 Wiki，已有 [PDF 解析核验](../../wiki/research/favorites/pdf-parsing.md)。旧日期快照已退出当前 Git；完整历史采集 manifest 保存在发布清单的 `batches[].metadata`，每条收藏保留真实来源日期与批次。迁移原件的保留与清理按[对象存储维护说明](../../scripts/rustfs/README.md)执行。

不保存 Cookie、token、签名参数、头像、封面或媒体地址。分类用于标题筛选，收藏不代表本人认可其中主张。

## 增量更新

先在明确的临时目录完成一批采集。只写本次观察到的条目，并填写采集清单；目录名不要求日期。小红书目录使用 `xhs/`，元数据中的平台名仍为 `xiaohongshu`。

```text
<本批采集目录>/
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
node scripts/favorites/sync.mjs update /absolute/path/to/collection-batch
```

更新直接读 RustFS 已发布版本，在内存里合并；仅把变化的平台文件短暂写到系统临时目录用于上传，最后发布清单。临时上传文件在成功或异常返回时清理。程序保留采集输入原样，不在本地保存合并后的全库；确认发布成功后可以清理本批输入。

数据上传失败时保留输入并重试。清单提交响应丢失时，程序直接读回清单及固定版本，确认批次和内容一致后认定成功；无法确认时返回“发布结果未确认”。此时保留输入，恢复连接后运行 `status`：新批次已发布就无须重复采集，仍是旧批次时再重试 `update`。

## 合并与一致性

- 小红书按 `note_id`、抖音按 `work_id`、B 站按 `bvid` 合并。新记录整条覆盖同 ID 旧项，包括 `null`；未再次观察的旧项保留。缺席不代表取消收藏或失效。
- B 站同批多个收藏夹先合并 `source_sequences`、`collections`，再覆盖历史同 ID。新批次不会把旧收藏夹当作本次实读结果。
- `folders.jsonl`、`mixes.jsonl`、`subscriptions.jsonl` 是完整观察列表。只在完成对应列表采集后提供，未提供的文件沿用已发布版本。
- 各条 `snapshot_date`、`snapshot_batch` 和清单中的 `batches` 保留真实来源。累计数量、页面显示数量、观察数量互不等同，不能据其差值推断失效。
- 数据先上传，清单最后发布，并固定引用各文件的 S3 `versionId`。查询固定一次清单版本，不取数据 key 的未发布最新版本。
- 本机写锁 `~/.local/state/lifekernel/favorites-sync.lock` 阻止多个工作树同时更新。查询不需要写锁，可在更新期间读取完整旧版。进程崩溃遗留的锁不会阻止查询；确认锁中 PID 已退出后移除该锁，再检查 `status` 并重试。当前按单设备写入使用，不支持多设备同时更新。
- 单机 RustFS 不是独立灾备；独立备份状态见对象存储维护说明。

## 按需导出与迁移

只有明确要求导出时才落盘，目标必须是尚不存在的新目录：

```bash
node scripts/favorites/sync.mjs export /absolute/path/to/new-temporary-export
```

导出包含固定版本的平台数据、发布清单和可读的 JSONL 索引，供一次性处理或人工备份；后续查询仍直接读取 RustFS。程序不自动维护导出目录，用完后按用途清理。

历史日期快照的迁移已完成。需要对明确的历史副本重新做迁移验证时，可使用以下显式入口；首次发布不会覆盖已有远端清单：

```bash
node scripts/favorites/sync.mjs migrate /path/to/old-snapshots /path/to/new-migration-export
node scripts/favorites/sync.mjs publish /path/to/new-migration-export
node --test scripts/favorites/favorites.test.mjs
```

2026-10-19 的迁移保留小红书 454 条、抖音 129 条、B 站 125 条，共 708 条；索引、历史覆盖信息及附表记录均与迁移前一致。本轮已对真实 RustFS 验证直接列举与查询：708 条可读取，查询 `PDF` 命中 6 条，本地未生成数据文件。自动测试覆盖无磁盘写入的查询、发布期间版本一致、输入保全、暂存清理、失败不回退缓存、响应丢失确认及写锁。
