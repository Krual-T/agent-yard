#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { acquireLock, loadLibrary, mergeBatch, migrateSnapshots, validateManifest, writeJson, writeLibrary } from "./library.mjs";

const moduleRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(moduleRoot, "../..");
const manifestKey = "data/favorites/manifest.json";
const machineLock = path.join(os.homedir(), ".local/state/lifekernel/favorites-sync.lock");

export function objectStore(args) {
  const result = spawnSync("uv", ["run", path.join(repositoryRoot, "scripts/object_store.py"), ...args],
    { encoding: "utf8", maxBuffer: 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`对象存储 ${args[0]} 失败：${result.stderr.trim()}`);
  return JSON.parse(result.stdout);
}

export function downloadState(directory, store = objectStore) {
  store(["get", manifestKey, path.join(directory, "manifest.json")]);
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.json"), "utf8"));
  validateManifest(manifest, true);
  for (const [file, info] of Object.entries(manifest.files)) {
    store(["get", info.uri, path.join(directory, file)]);
  }
  return loadLibrary(directory);
}

export function publishState(state, directory, store = objectStore, { bootstrap = false } = {}) {
  writeLibrary(directory, state);
  for (const [file, info] of Object.entries(state.manifest.files)) {
    if (info.uri) continue; // Unchanged objects keep their already published version.
    const uploaded = store(["put", path.join(directory, file), `data/favorites/${file}`]);
    info.uri = uploaded.uri;
  }
  state.manifest.published_at = new Date().toISOString();
  validateManifest(state.manifest, true);
  writeJson(path.join(directory, "manifest.json"), state.manifest);
  // Readers follow this single commit point, never the latest uncommitted data versions.
  const args = ["put", path.join(directory, "manifest.json"), manifestKey];
  if (bootstrap) args.push("--immutable");
  try { return store(args); }
  catch (publicationError) {
    try {
      const confirmed = downloadState(path.join(directory, ".confirmed"), store);
      function content(value) {
        const manifest = structuredClone(value.manifest);
        delete manifest.published_at;
        for (const info of Object.values(manifest.files)) delete info.uri;
        return { manifest, files: value.files };
      }
      // A retry can have different timestamps and object versions but the same intended data.
      if (!isDeepStrictEqual(content(state), content(confirmed))) throw new Error("远端仍未反映本批内容");
      state.manifest = confirmed.manifest;
      state.files = confirmed.files;
      return { key: manifestKey, confirmed_after_error: true };
    } catch (confirmationError) {
      throw new Error(`清单发布结果未确认；保留采集输入，运行 sync.mjs pull 检查批次后再重试。${confirmationError.message}`,
        { cause: publicationError });
    }
  }
}

function installCache(root, state) {
  try { writeLibrary(root, state); }
  catch (error) {
    error.cacheIncomplete = true;
    throw error;
  }
}

export function sync(command, { root = moduleRoot, input, store = objectStore, lock = machineLock } = {}) {
  root = path.resolve(root);
  const localLock = path.join(root, ".sync.lock");
  const recover = command === "pull";
  acquireLock(lock, root, recover);
  let localLocked = false;
  let incomplete = false;
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "lifekernel-favorites-"));
  try {
    acquireLock(localLock, root, recover);
    localLocked = true;
    let state;
    let result;
    if (command === "migrate") {
      if (fs.existsSync(path.join(root, "manifest.json"))) throw new Error("已有稳定缓存；迁移不会覆盖它");
      state = migrateSnapshots(input ?? path.join(root, "snapshots"));
    } else if (command === "publish") {
      state = loadLibrary(root, { ignoreLock: true });
      if (Object.values(state.manifest.files).some((info) => info.uri)) {
        throw new Error("publish 仅用于首次迁移；后续采集请使用 update");
      }
      result = publishState(state, temporary, store, { bootstrap: true });
    } else if (command === "pull" || command === "update") {
      state = downloadState(temporary, store);
      if (command === "update") {
        if (!input) throw new Error("update 需要指定采集批次目录");
        const metadata = JSON.parse(fs.readFileSync(path.join(input, "manifest.json"), "utf8"));
        if (!metadata.snapshot_batch) throw new Error("新采集清单必须填写 snapshot_batch");
        mergeBatch(state, input, metadata.snapshot_batch, metadata);
        result = publishState(state, temporary, store);
      }
    } else {
      throw new Error("用法：sync.mjs migrate [旧快照目录] | publish | pull | update <新批次目录> [--root <缓存目录>]");
    }
    installCache(root, state);
    return { command, root, batches: state.manifest.batches.length,
      files: Object.fromEntries(Object.entries(state.manifest.files).map(([file, info]) => [file, info.records])),
      ...(result ? { publication: result } : {}) };
  } catch (error) {
    incomplete = error.cacheIncomplete ?? false;
    throw error;
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
    if (!incomplete) {
      if (localLocked) fs.unlinkSync(localLock);
      fs.unlinkSync(lock);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const rootIndex = args.indexOf("--root");
    let root;
    if (rootIndex !== -1) {
      root = args[rootIndex + 1];
      if (!root) throw new Error("--root 需要缓存目录");
      args.splice(rootIndex, 2);
    }
    if (args.length > 2) throw new Error("参数过多");
    const result = sync(args[0], { root, input: args[1] ? path.resolve(args[1]) : undefined });
    const indexed = spawnSync(process.execPath, [path.join(moduleRoot, "build-index.mjs"), "--root", result.root], { encoding: "utf8" });
    if (indexed.status !== 0) throw new Error(`数据已保存，索引重建失败：${indexed.stderr}`);
    result.index = JSON.parse(indexed.stdout);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
