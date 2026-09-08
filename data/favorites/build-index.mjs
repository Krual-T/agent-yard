import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const libraryRoot = path.dirname(fileURLToPath(import.meta.url));
const snapshotsRoot = path.join(libraryRoot, "snapshots");
const viewsRoot = path.join(libraryRoot, "views");
const xiaohongshuView = path.join(
  viewsRoot,
  "platform-summaries",
  "xiaohongshu-current.md",
);

function readJsonl(filePath) {
  return fs
    .readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch (error) {
        throw new Error(`${filePath}:${index + 1}: ${error.message}`);
      }
    });
}

function writeJsonl(filePath, records) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(
    filePath,
    `${records.map((record) => JSON.stringify(record)).join("\n")}\n`,
    "utf8",
  );
}

const snapshotDates = fs.readdirSync(snapshotsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && /^\d{4}-\d{2}-\d{2}(?:--\d{3})?$/.test(entry.name))
  .map((entry) => entry.name).sort();
if (!snapshotDates.length) throw new Error("没有日期快照可供合并");
const snapshotDate = snapshotDates.at(-1).slice(0, 10);
const platformCoverage = {};
const sourceSnapshots = [];

function mergePlatform(platform, idField) {
  const merged = new Map();
  for (const batch of snapshotDates) {
    const date = batch.slice(0, 10);
    const root = path.join(snapshotsRoot, batch);
    const file = path.join(root, platform, "items.jsonl");
    if (!fs.existsSync(file)) continue;
    const manifestFile = path.join(root, "manifest.json");
    const metadata = fs.existsSync(manifestFile)
      ? JSON.parse(fs.readFileSync(manifestFile, "utf8")) : {};
    const rows = readJsonl(file);
    for (const item of rows) {
      if (typeof item[idField] !== "string" || !item[idField].trim()) {
        throw new Error(`${file}: 缺少有效 ${idField}`);
      }
    }
    const items = platform === "bilibili" ? mergeBilibiliFolders(rows) : rows;
    for (const item of items) merged.set(item[idField], { ...item, snapshot_date: date, snapshot_batch: batch });
    const coverage = metadata.platform_coverage?.[platform] ?? {};
    platformCoverage[platform] = {
      ...coverage,
      snapshot_date: date,
      snapshot_batch: batch,
      mode: metadata.mode ?? "unspecified",
    };
    sourceSnapshots.push({
      snapshot_date: date, snapshot_batch: batch, platform, mode: metadata.mode ?? "unspecified",
      observed_records: coverage.observed_records ?? rows.length,
      stored_records: rows.length, platform_coverage: coverage,
    });
  }
  return [...merged.values()];
}

function mergeBilibiliFolders(items) {
  return [...items.reduce((works, item) => {
  const existing = works.get(item.bvid);
  if (!existing) {
    works.set(item.bvid, {
      ...item,
      source_sequences: [item.sequence],
      collections: [item.folder],
    });
    return works;
  }
  existing.source_sequences.push(item.sequence);
  if (!existing.collections.includes(item.folder)) {
    existing.collections.push(item.folder);
  }
  return works;
  }, new Map()).values()];
}

const xiaohongshuItems = mergePlatform("xiaohongshu", "note_id")
  .sort((a, b) => b.snapshot_batch.localeCompare(a.snapshot_batch)
    || (a.sequence ?? Infinity) - (b.sequence ?? Infinity));
const douyinItems = mergePlatform("douyin", "work_id");
const bilibiliWorks = mergePlatform("bilibili", "bvid");

const normalized = [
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
    metrics: {
      likes: item.likes,
      collects: item.collects,
      comments: item.comments,
      shares: item.shares,
    },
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
    availability:
      item.details_available === false
        ? "unavailable"
        : item.invalid
          ? "invalid"
          : "available",
    published_date: item.published_date,
    favorited_date: item.favorited_date,
    metrics: {
      plays: item.plays,
      collects: item.collects,
      danmaku: item.danmaku,
    },
    collection: item.collections,
  })),
];

if (new Set(normalized.map((record) => record.id)).size !== normalized.length) {
  throw new Error("统一索引中存在重复的平台项目 ID");
}

writeJsonl(path.join(libraryRoot, "index", "current.jsonl"), normalized);

const availabilityCounts = normalized.reduce((counts, item) => {
  const status = item.availability ?? "unknown";
  counts[status] = (counts[status] ?? 0) + 1;
  return counts;
}, {});

const manifest = {
  library: "lifekernel-private-favorites",
  snapshot_date: snapshotDate,
  mode: "incremental-merge",
  generated_at: new Date().toISOString(),
  git_policy: "tracked-source-snapshots-ignored-derived-index",
  indexed_records: normalized.length,
  availability: availabilityCounts,
  availability_scope: "各条来源日期的记录状态；不是当前全量可用性核验，未提供状态记为 unknown",
  merge_policy: "按日期升序、同平台 ID 新记录整条覆盖旧记录（包括 null）；未观察旧项保留，不推断删除或失效",
  platform_coverage: platformCoverage,
  source_snapshots: sourceSnapshots,
  indexed_by_platform: {
    xiaohongshu: xiaohongshuItems.length,
    douyin: douyinItems.length,
    bilibili: bilibiliWorks.length,
  },
};
fs.writeFileSync(
  path.join(libraryRoot, "index", "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);

function cell(value) {
  return String(value ?? "未知").replace(/&/g, "&amp;")
    .replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\|/g, "&#124;").replace(/[\r\n]+/g, " ");
}

const overview = `# 三平台收藏库概览

- 最新输入快照日期：${snapshotDate}（各条记录保留自身来源日期）
- 统一索引：\`index/current.jsonl\`
- 索引记录：${normalized.length} 条
- 历史来源标记可用：${availabilityCounts.available ?? 0} 条
- 历史来源标记失效：${availabilityCounts.invalid ?? 0} 条
- 历史来源标记详情不可访问：${availabilityCounts.unavailable ?? 0} 条
- 可用性未知：${availabilityCounts.unknown ?? 0} 条
- 合并口径：新记录覆盖同 ID 旧记录，未观察旧项保留；不代表当前收藏全量或当前可用性核验
- 存储边界：来源快照进入 LifeKernel 私有 Git，派生索引保持忽略；不含 Cookie、token、封面或媒体地址

## 平台覆盖

| 平台 | 累计去重索引 | 最新来源日期 | 该次采集模式 | 该次精度限制 |
| --- | ---: | --- | --- | --- |
${Object.entries(manifest.indexed_by_platform).map(([platform, count]) => {
  const coverage = platformCoverage[platform] ?? {};
  return `| ${platform} | ${count} | ${cell(coverage.snapshot_date)} | ${cell(coverage.mode)} | ${cell(coverage.precision_limit)} |`;
}).join("\n")}

每次采集的页面显示数、观察数、新增数和边界 ID 见 \`index/manifest.json\` 的 \`source_snapshots\`；平台覆盖字段仅属于标注日期的那次采集，不是累计索引统计。

## 使用方式

1. 从 \`index/current.jsonl\` 按当前目标检索和跨平台聚合。
2. 在 \`views/platform-summaries/\` 阅读平台概览与完整可读清单。
3. 需要形成判断时，只少量读取高相关候选的正文或作品详情。
4. 把真正要阅读、试验或决策的少量内容写入 \`queues/\`，不要再建立无限增长的待读列表。
5. 经核实形成长期价值的结论，另行取得批准后再写入 Wiki；原始收藏不进入 Wiki。

## 精度限制

- 所有主题分类都基于标题或列表描述，只适合初筛。
- 收藏不等于认可，平台热度不等于可信度。
- 未重新观察的历史记录不能据此认定仍在收藏或仍可访问；未知字段保留 null。
`;
fs.mkdirSync(path.dirname(xiaohongshuView), { recursive: true });
fs.writeFileSync(path.join(viewsRoot, "overview.md"), overview, "utf8");
fs.writeFileSync(xiaohongshuView, `# 小红书收藏合并清单

- 累计去重记录：${xiaohongshuItems.length}
- 最新小红书来源日期：${platformCoverage.xiaohongshu?.snapshot_date ?? "未知"}
- 按 note_id 新覆盖旧，未观察旧项保留；不是当前全量收藏或可用性核验。
- 未知字段显示“未知”，分类仅用于列表初筛，不代表正文判断。

| 来源日期 | 原序号 | 标题 | 作者 | 作者 ID | 类型 | 点赞数 | 笔记 ID | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${xiaohongshuItems.map((item) => `| ${[
  item.snapshot_date, item.sequence, item.title, item.author, item.author_id,
  item.content_type, item.likes_display ?? item.likes, item.note_id, item.category,
].map(cell).join(" | ")} |`).join("\n")}
`, "utf8");

process.stdout.write(
  `${JSON.stringify({
    snapshot_date: snapshotDate,
    indexed_records: normalized.length,
    availability: availabilityCounts,
    platforms: {
      xiaohongshu: xiaohongshuItems.length,
      douyin: douyinItems.length,
      bilibili: bilibiliWorks.length,
    },
  })}\n`,
);
