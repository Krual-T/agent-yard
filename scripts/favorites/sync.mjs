#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { buildIndex } from "./build-index.mjs";
import { acquireLock, coverageFrom, libraryFromObjects, loadLibrary, mergeBatch, migrateSnapshots,
  platforms, validateManifest, writeJson, writeJsonl, writeLibrary } from "./library.mjs";

const moduleRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(moduleRoot, "../..");
const manifestKey = "data/favorites/manifest.json";
const machineLock = path.join(os.homedir(), ".local/state/lifekernel/favorites-sync.lock");

export function objectStore(args) {
  const result = spawnSync("uv", ["run", path.join(repositoryRoot, "scripts/object_store.py"), ...args],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`对象存储 ${args[0]} 失败：${result.stderr.trim()}`);
  return args[0] === "read" ? result.stdout : JSON.parse(result.stdout);
}

export function readManifest(store = objectStore) {
  const info = store(["stat", manifestKey]);
  if (!info.version_id || info.version_id === "null") throw new Error("收藏发布清单没有固定对象版本");
  const manifest_uri = `s3://lifekernel/${manifestKey}?versionId=${encodeURIComponent(info.version_id)}`;
  const manifest = JSON.parse(store(["read", manifest_uri]));
  validateManifest(manifest, true);
  return { manifest, manifest_uri };
}

export function readState(store = objectStore) {
  const { manifest, manifest_uri } = readManifest(store);
  return { ...libraryFromObjects(manifest, (uri) => store(["read", uri])), manifest_uri };
}

export function publishState(state, directory, store = objectStore, { bootstrap = false } = {}) {
  for (const [file, info] of Object.entries(state.manifest.files)) {
    if (info.uri) continue;
    const source = path.join(directory, file);
    writeJsonl(source, state.files[file]);
    info.uri = store(["put", source, `data/favorites/${file}`]).uri;
  }
  state.manifest.published_at = new Date().toISOString();
  validateManifest(state.manifest, true);
  writeJson(path.join(directory, "manifest.json"), state.manifest);
  // Fixed file versions become visible together when this single manifest is committed.
  const args = ["put", path.join(directory, "manifest.json"), manifestKey];
  if (bootstrap) args.push("--immutable");
  try {
    const publication = store(args);
    state.manifest_uri = publication.uri;
    return publication;
  } catch (publicationError) {
    try {
      const confirmed = readState(store);
      function content(value) {
        const manifest = structuredClone(value.manifest);
        delete manifest.published_at;
        for (const info of Object.values(manifest.files)) delete info.uri;
        return { manifest, files: value.files };
      }
      if (!isDeepStrictEqual(content(state), content(confirmed))) throw new Error("远端仍未反映本批内容");
      Object.assign(state, confirmed);
      return { key: manifestKey, uri: confirmed.manifest_uri, confirmed_after_error: true };
    } catch (confirmationError) {
      throw new Error(`清单发布结果未确认；保留采集输入，运行 sync.mjs status 检查批次后再重试。${confirmationError.message}`,
        { cause: publicationError });
    }
  }
}

export function status(store = objectStore) {
  const { manifest, manifest_uri } = readManifest(store);
  const { platformCoverage, sourceSnapshots } = coverageFrom(manifest);
  return {
    manifest_uri, published_at: manifest.published_at,
    latest_batch: manifest.batches.at(-1).snapshot_batch,
    batches: manifest.batches.map((entry) => entry.snapshot_batch),
    indexed_by_platform: Object.fromEntries(platforms.map(({ name, directory }) =>
      [name, manifest.files[`${directory}/items.jsonl`].records])),
    platform_coverage: platformCoverage, source_snapshots: sourceSnapshots,
  };
}

export function query({ text = "", platform, limit = 20 } = {}, store = objectStore) {
  const selected = platform ? platforms.find((item) => item.name === platform || item.directory === platform) : null;
  if (platform && !selected) throw new Error(`未知平台：${platform}`);
  if (!Number.isInteger(limit) || limit < 1) throw new Error("--limit 必须为正整数");
  const state = readState(store);
  const terms = text.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const records = buildIndex(state).records.filter((item) => {
    if (selected && item.platform !== selected.name) return false;
    const searchable = [item.id, item.title, item.description, item.author, item.author_id,
      item.category, ...(item.collection ?? [])].join(" ").toLocaleLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  return { manifest_uri: state.manifest_uri, latest_batch: state.manifest.batches.at(-1).snapshot_batch,
    matched: records.length, returned: Math.min(limit, records.length), items: records.slice(0, limit) };
}

function exportState(state, destination) {
  const resolved = path.resolve(destination);
  if (fs.existsSync(resolved)) throw new Error("导出目录已存在；请使用新的临时目录，避免覆盖已有输入");
  writeLibrary(resolved, state);
  const index = buildIndex(state);
  writeJsonl(path.join(resolved, "index/current.jsonl"), index.records);
  writeJson(path.join(resolved, "index/manifest.json"), index.manifest);
  return { destination: resolved, manifest_uri: state.manifest_uri, indexed_records: index.records.length };
}

export function sync(command, { input, output, store = objectStore, lock = machineLock, tempRoot = os.tmpdir() } = {}) {
  if (command === "export") {
    if (!output) throw new Error("export 需要明确的导出目录");
    return exportState(readState(store), output);
  }
  if (command === "migrate") {
    if (!input || !output) throw new Error("migrate 需要旧快照目录和明确的导出目录");
    return exportState(migrateSnapshots(input), output);
  }
  if (!["update", "publish"].includes(command)) throw new Error("默认不保留本地缓存；请使用 list、query、status、update 或显式 export");
  if (!input) throw new Error(`${command} 需要指定输入目录`);
  acquireLock(lock, path.resolve(input));
  let temporary;
  try {
    let state;
    if (command === "publish") {
      state = loadLibrary(input);
      if (Object.values(state.manifest.files).some((info) => info.uri)) {
        throw new Error("publish 仅用于首次迁移；后续采集请使用 update");
      }
    } else {
      state = readState(store);
      const metadata = JSON.parse(fs.readFileSync(path.join(input, "manifest.json"), "utf8"));
      if (!metadata.snapshot_batch) throw new Error("新采集清单必须填写 snapshot_batch");
      mergeBatch(state, input, metadata.snapshot_batch, metadata);
    }
    temporary = fs.mkdtempSync(path.join(tempRoot, "lifekernel-favorites-upload-"));
    const publication = publishState(state, temporary, store, { bootstrap: command === "publish" });
    return { command, latest_batch: state.manifest.batches.at(-1).snapshot_batch, publication,
      indexed_by_platform: buildIndex(state).manifest.indexed_by_platform };
  } finally {
    try { if (temporary) fs.rmSync(temporary, { recursive: true, force: true }); }
    finally { fs.unlinkSync(lock); }
  }
}

export function main(args, { store = objectStore, lock = machineLock, tempRoot = os.tmpdir() } = {}) {
  const [command, ...rest] = args;
  if (command === "list" || command === "query") {
    const options = {};
    if (command === "query") {
      options.text = rest.shift();
      if (!options.text || options.text.startsWith("--")) throw new Error("query 需要关键词或内容 ID");
    }
    while (rest.length) {
      const flag = rest.shift();
      const value = rest.shift();
      if (!value || !["--platform", "--limit"].includes(flag)) throw new Error("支持 --platform <平台> 和 --limit <正整数>");
      if (flag === "--platform") options.platform = value;
      else options.limit = Number(value);
    }
    return query(options, store);
  }
  if (command === "status" && !rest.length) return status(store);
  if (["update", "publish"].includes(command) && rest.length === 1) return sync(command, { input: rest[0], store, lock, tempRoot });
  if (command === "export" && rest.length === 1) return sync(command, { output: rest[0], store });
  if (command === "migrate" && rest.length === 2) return sync(command, { input: rest[0], output: rest[1], store });
  throw new Error("用法：sync.mjs list [--platform xhs|douyin|bilibili] [--limit N] | query <关键词> [选项] | status | update <采集目录> | export <新目录> | migrate <旧快照目录> <新目录> | publish <迁移目录>");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.stdout.write(`${JSON.stringify(main(process.argv.slice(2)), null, 2)}\n`); }
  catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
