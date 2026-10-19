import fs from "node:fs";
import path from "node:path";

export const platforms = [
  { name: "xiaohongshu", directory: "xhs", id: "note_id", extras: [] },
  { name: "douyin", directory: "douyin", id: "work_id", extras: ["folders", "mixes"] },
  { name: "bilibili", directory: "bilibili", id: "bvid", extras: ["folders", "subscriptions"] },
];
export const dataFiles = platforms.flatMap(({ directory, extras }) =>
  ["items", ...extras].map((name) => `${directory}/${name}.jsonl`));
const batchPattern = /^\d{4}-\d{2}-\d{2}(?:--\d{3})?$/;

export function acquireLock(file, input) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file)) {
    let active = true;
    try {
      const lock = JSON.parse(fs.readFileSync(file, "utf8"));
      if (!Number.isInteger(lock.pid) || lock.pid <= 0) throw new Error("锁记录损坏");
      try { process.kill(lock.pid, 0); }
      catch (error) { if (error.code === "ESRCH") active = false; else throw error; }
    } catch (error) { throw new Error(`无法确认锁状态：${file} (${error.message})`); }
    if (active) throw new Error(`另一收藏写入进程仍在运行：${file}`);
    throw new Error(`上次收藏写入已中断；status 可查询已发布批次。确认原进程退出后移除锁文件再重试：${file}`);
  }
  const descriptor = fs.openSync(file, "wx", 0o600);
  fs.writeFileSync(descriptor, JSON.stringify({ pid: process.pid, input }));
  fs.closeSync(descriptor);
}

export function parseJsonl(text, source) {
  return text.toString().split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error(`${source}:${index + 1}: ${error.message}`); }
  });
}

export function readJsonl(file) {
  return parseJsonl(fs.readFileSync(file), file);
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

export function writeJsonl(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.length ? `${rows.map((row) => JSON.stringify(row)).join("\n")}\n` : "");
}

function mergeBilibiliFolders(rows) {
  const works = new Map();
  for (const item of rows) {
    const existing = works.get(item.bvid);
    if (!existing) {
      works.set(item.bvid, { ...item, source_sequences: [item.sequence], collections: [item.folder] });
    } else {
      existing.source_sequences.push(item.sequence);
      if (!existing.collections.includes(item.folder)) existing.collections.push(item.folder);
    }
  }
  return [...works.values()];
}

function validateItems(rows, platform, file, stable = false) {
  const seen = new Set();
  for (const item of rows) {
    if (typeof item[platform.id] !== "string" || !item[platform.id].trim()) {
      throw new Error(`${file}: 缺少有效 ${platform.id}`);
    }
    if (stable) {
      if (seen.has(item[platform.id])) throw new Error(`${file}: 重复 ${platform.id}`);
      if (!batchPattern.test(item.snapshot_batch) || item.snapshot_date !== item.snapshot_batch.slice(0, 10)) {
        throw new Error(`${file}: 缺少真实来源日期或批次`);
      }
    }
    seen.add(item[platform.id]);
  }
}

export function emptyLibrary() {
  const manifest = {
    schema_version: 1,
    library: "lifekernel-private-favorites",
    batches: [],
    files: Object.fromEntries(platforms.map(({ directory }) => [`${directory}/items.jsonl`, { records: 0 }])),
  };
  return { manifest, files: Object.fromEntries(Object.keys(manifest.files).map((file) => [file, []])) };
}

export function mergeBatch(state, root, batch, metadata) {
  if (!batchPattern.test(batch) || (metadata.snapshot_date && metadata.snapshot_date !== batch.slice(0, 10))
      || (metadata.snapshot_batch && metadata.snapshot_batch !== batch)) {
    throw new Error("采集清单的 snapshot_date / snapshot_batch 必须与批次一致");
  }
  if (state.manifest.batches.some((entry) => entry.snapshot_batch >= batch)) {
    throw new Error(`批次 ${batch} 已存在或早于已归并批次；请使用新的采集批次`);
  }
  const stored = {};
  const sourceFiles = {};
  for (const platform of platforms) {
    const stableDirectory = path.join(root, platform.directory);
    const sourceDirectory = fs.existsSync(stableDirectory) ? stableDirectory : path.join(root, platform.name);
    const source = path.join(sourceDirectory, "items.jsonl");
    if (fs.existsSync(source)) {
      const rows = readJsonl(source);
      validateItems(rows, platform, source);
      const items = platform.name === "bilibili" ? mergeBilibiliFolders(rows) : rows;
      const relative = `${platform.directory}/items.jsonl`;
      const merged = new Map(state.files[relative].map((item) => [item[platform.id], item]));
      for (const item of items) merged.set(item[platform.id], {
        ...item, snapshot_date: batch.slice(0, 10), snapshot_batch: batch,
      });
      state.files[relative] = [...merged.values()];
      state.manifest.files[relative] = { records: merged.size };
      stored[platform.name] = rows.length;
      sourceFiles[relative] = rows.length;
    }
    for (const extra of platform.extras) {
      const source = path.join(sourceDirectory, `${extra}.jsonl`);
      if (!fs.existsSync(source)) continue;
      const relative = `${platform.directory}/${extra}.jsonl`;
      const rows = readJsonl(source);
      // These are whole observed folder/collection lists, never item deltas.
      state.files[relative] = rows;
      state.manifest.files[relative] = {
        records: rows.length, snapshot_date: batch.slice(0, 10), snapshot_batch: batch,
      };
      sourceFiles[relative] = rows.length;
    }
  }
  if (!Object.keys(sourceFiles).length) throw new Error(`${root}: 没有可归并的平台数据`);
  state.manifest.batches.push({
    snapshot_date: batch.slice(0, 10), snapshot_batch: batch,
    stored_records: stored, files: sourceFiles, metadata,
  });
  return state;
}

export function migrateSnapshots(snapshotsRoot) {
  const batches = fs.readdirSync(snapshotsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && batchPattern.test(entry.name))
    .map((entry) => entry.name).sort();
  if (!batches.length) throw new Error("没有日期快照可供迁移");
  const state = emptyLibrary();
  for (const batch of batches) {
    const root = path.join(snapshotsRoot, batch);
    const manifest = path.join(root, "manifest.json");
    mergeBatch(state, root, batch, fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : {});
  }
  return state;
}

export function validateManifest(manifest, published = false) {
  if (manifest.schema_version !== 1 || manifest.library !== "lifekernel-private-favorites"
      || !Array.isArray(manifest.batches) || !manifest.batches.length || !manifest.files) {
    throw new Error("收藏清单格式不完整");
  }
  for (const { directory } of platforms) {
    if (!manifest.files[`${directory}/items.jsonl`]) throw new Error(`收藏清单缺少 ${directory}/items.jsonl`);
  }
  for (const [file, info] of Object.entries(manifest.files)) {
    if (!dataFiles.includes(file) || !Number.isInteger(info.records) || info.records < 0) {
      throw new Error(`收藏清单含未知文件或无效记录数：${file}`);
    }
    if (published) {
      const uri = new URL(info.uri);
      if (uri.protocol !== "s3:" || uri.hostname !== "lifekernel"
          || uri.pathname !== `/data/favorites/${file}` || !uri.searchParams.get("versionId")
          || uri.searchParams.get("versionId") === "null") {
        throw new Error(`${file}: 发布清单必须引用固定对象版本`);
      }
    }
  }
}

export function validateLibrary(state) {
  const { manifest, files } = state;
  validateManifest(manifest);
  for (const [file, info] of Object.entries(manifest.files)) {
    if (!Array.isArray(files[file]) || files[file].length !== info.records) {
      throw new Error(`${file}: 数据与发布清单的记录数不符`);
    }
  }
  for (const platform of platforms) validateItems(files[`${platform.directory}/items.jsonl`], platform, platform.directory, true);
  return state;
}

// This loader is used only for an explicitly supplied migration/export directory.
export function loadLibrary(root) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  validateManifest(manifest);
  const files = {};
  for (const file of Object.keys(manifest.files)) files[file] = readJsonl(path.join(root, file));
  return validateLibrary({ manifest, files });
}

export function libraryFromObjects(manifest, read) {
  validateManifest(manifest, true);
  const files = {};
  for (const [file, info] of Object.entries(manifest.files)) files[file] = parseJsonl(read(info.uri), info.uri);
  validateLibrary({ manifest, files });
  return { manifest, files };
}

export function writeLibrary(root, state) {
  validateManifest(state.manifest);
  for (const [file, rows] of Object.entries(state.files)) writeJsonl(path.join(root, file), rows);
  writeJson(path.join(root, "manifest.json"), state.manifest);
}

export function coverageFrom(manifest) {
  const platformCoverage = {};
  const sourceSnapshots = [];
  for (const platform of platforms) {
    for (const batch of manifest.batches) {
      if (!(platform.name in batch.stored_records)) continue;
      const coverage = batch.metadata.platform_coverage?.[platform.name] ?? {};
      const source = { snapshot_date: batch.snapshot_date, snapshot_batch: batch.snapshot_batch,
        platform: platform.name, mode: batch.metadata.mode ?? "unspecified" };
      platformCoverage[platform.name] = { ...coverage, snapshot_date: source.snapshot_date,
        snapshot_batch: source.snapshot_batch, mode: source.mode };
      sourceSnapshots.push({ ...source, observed_records: coverage.observed_records ?? batch.stored_records[platform.name],
        stored_records: batch.stored_records[platform.name], platform_coverage: coverage });
    }
  }
  return { platformCoverage, sourceSnapshots };
}
