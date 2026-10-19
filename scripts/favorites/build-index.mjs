import path from "node:path";
import { fileURLToPath } from "node:url";
import { coverageFrom, validateLibrary } from "./library.mjs";

// Build a queryable view in memory. Reading never publishes an index or local cache.
export function buildIndex(state) {
  validateLibrary(state);
  const { platformCoverage, sourceSnapshots } = coverageFrom(state.manifest);
  const xiaohongshuItems = [...state.files["xhs/items.jsonl"]]
    .sort((a, b) => b.snapshot_batch.localeCompare(a.snapshot_batch)
      || (a.sequence ?? Infinity) - (b.sequence ?? Infinity));
  const douyinItems = state.files["douyin/items.jsonl"];
  const bilibiliWorks = state.files["bilibili/items.jsonl"];
  const records = [
    ...xiaohongshuItems.map((item) => ({
      id: `xiaohongshu:${item.note_id}`,
      platform: "xiaohongshu",
      snapshot_date: item.snapshot_date,
      source_sequence: item.sequence ?? null,
      platform_item_id: item.note_id,
      title: item.title ?? null,
      description: null,
      author: item.author ?? null,
      author_id: item.author_id ?? null,
      content_type: item.content_type ?? null,
      category: item.category ?? null,
      availability: item.availability ?? null,
      published_date: null,
      favorited_date: null,
      metrics: { likes: item.likes ?? null, ...(item.likes_display != null ? { likes_display: item.likes_display } : {}) },
      collection: null,
    })),
    ...douyinItems.map((item) => ({
      id: `douyin:${item.work_id}`,
      platform: "douyin",
      snapshot_date: item.snapshot_date,
      source_sequence: item.sequence,
      platform_item_id: item.work_id,
      title: item.description || "（无描述）",
      description: item.description || null,
      author: item.author,
      author_id: item.author_id,
      content_type: item.content_type,
      category: item.category,
      availability: "available",
      published_date: item.published_date,
      favorited_date: null,
      metrics: { likes: item.likes, collects: item.collects, comments: item.comments, shares: item.shares },
      collection: null,
    })),
    ...bilibiliWorks.map((item) => ({
      id: `bilibili:${item.bvid}`,
      platform: "bilibili",
      snapshot_date: item.snapshot_date,
      source_sequence: item.sequence,
      source_sequences: item.source_sequences,
      platform_item_id: item.bvid,
      title: item.title,
      description: item.intro || null,
      author: item.author || null,
      author_id: item.author_id,
      content_type: item.content_type,
      category: item.category,
      availability: item.details_available === false ? "unavailable" : item.invalid ? "invalid" : "available",
      published_date: item.published_date,
      favorited_date: item.favorited_date,
      metrics: { plays: item.plays, collects: item.collects, danmaku: item.danmaku },
      collection: item.collections,
    })),
  ];
  if (new Set(records.map((record) => record.id)).size !== records.length) {
    throw new Error("统一索引中存在重复的平台项目 ID");
  }
  const availability = records.reduce((counts, item) => {
    const status = item.availability ?? "unknown";
    counts[status] = (counts[status] ?? 0) + 1;
    return counts;
  }, {});
  return { records, manifest: {
    library: "lifekernel-private-favorites",
    snapshot_date: state.manifest.batches.at(-1).snapshot_date,
    mode: "incremental-merge",
    indexed_records: records.length,
    availability,
    availability_scope: "各条来源日期的记录状态；不是当前全量可用性核验，未提供状态记为 unknown",
    merge_policy: "按日期升序、同平台 ID 新记录整条覆盖旧记录（包括 null）；未观察旧项保留，不推断删除或失效",
    platform_coverage: platformCoverage,
    source_snapshots: sourceSnapshots,
    indexed_by_platform: {
      xiaohongshu: xiaohongshuItems.length,
      douyin: douyinItems.length,
      bilibili: bilibiliWorks.length,
    },
  } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stderr.write("收藏已改为直接查询 RustFS：node scripts/favorites/sync.mjs list | query <关键词> | status\n");
  process.exitCode = 2;
}
