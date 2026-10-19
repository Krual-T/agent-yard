import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { coverageFrom, loadLibrary, migrateSnapshots, writeJson, writeJsonl, writeLibrary } from "./library.mjs";
import { sync } from "./sync.mjs";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "build-index.mjs");
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "favorites-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const snapshots = path.join(root, "snapshots");
  function batch(name, files, coverage = {}) {
    const directory = path.join(snapshots, name);
    writeJson(path.join(directory, "manifest.json"), {
      snapshot_date: name.slice(0, 10), snapshot_batch: name, mode: "incremental", platform_coverage: coverage,
    });
    for (const [file, rows] of Object.entries(files)) writeJsonl(path.join(directory, file), rows);
    return directory;
  }
  batch("2026-09-06", {
    "xiaohongshu/items.jsonl": [
      { note_id: "keep", sequence: 2, title: "保留旧项", author: "甲" },
      { note_id: "replace", sequence: 1, title: "旧标题", author: "乙", likes: 8 },
    ],
    "douyin/items.jsonl": [{ work_id: "dy", sequence: 1, description: "抖音旧项" }],
    "douyin/folders.jsonl": [{ folder_id: "f", name: "摄影" }],
    "douyin/mixes.jsonl": [{ mix_id: "m", name: "合集" }],
    "bilibili/items.jsonl": [
      { bvid: "BV1", sequence: 1, folder: "默认", title: "原标题" },
      { bvid: "BV1", sequence: 3, folder: "学习", title: "次标题" },
      { bvid: "BV1", sequence: 4, folder: "学习", title: "第三标题" },
    ],
    "bilibili/folders.jsonl": [{ folder_id: 1, name: "默认" }],
    "bilibili/subscriptions.jsonl": [{ collection_id: 1, title: "订阅" }],
  }, { xiaohongshu: { page_displayed: 10, observed_records: 4 } });
  batch("2026-09-06--002", {
    "xhs/items.jsonl": [
      { note_id: "replace", sequence: 1, title: null, likes: null },
      { note_id: "new", sequence: 2, title: "新增" },
    ],
  }, { xiaohongshu: { page_displayed: 11, observed_records: 3, boundary_note_id: "keep" } });
  return { root, snapshots, batch, cache: path.join(root, "cache"), lock: path.join(root, "machine.lock") };
}

function fakeStore() {
  const objects = new Map();
  const latest = new Map();
  let number = 0;
  const store = (args) => {
    const [command, first, second] = args;
    if (command === "put") {
      const body = fs.readFileSync(first);
      if (args.includes("--immutable") && latest.has(second)) throw new Error("immutable object already exists");
      const version = String(++number);
      const uri = `s3://lifekernel/${second}?versionId=${version}`;
      objects.set(uri, body);
      latest.set(second, uri);
      return { key: second, uri, version_id: version };
    }
    if (command === "get") {
      const uri = first.startsWith("s3://") ? first : latest.get(first);
      if (!objects.has(uri)) throw new Error(`missing object ${first}`);
      fs.mkdirSync(path.dirname(second), { recursive: true });
      fs.writeFileSync(second, objects.get(uri));
      return { key: first };
    }
    throw new Error("unexpected command");
  };
  return { store, objects, latest };
}

test("多批次全条覆盖、null、未观察旧项及同批 B 站收藏夹合并", (t) => {
  const f = fixture(t);
  const state = migrateSnapshots(f.snapshots);
  const items = state.files["xhs/items.jsonl"];
  assert.deepEqual(items.map((item) => item.note_id), ["keep", "replace", "new"]);
  assert.deepEqual(items[1], { note_id: "replace", sequence: 1, title: null, likes: null,
    snapshot_date: "2026-09-06", snapshot_batch: "2026-09-06--002" });
  assert.equal(items[0].snapshot_batch, "2026-09-06");
  assert.equal(state.files["bilibili/items.jsonl"][0].title, "原标题");
  assert.deepEqual(state.files["bilibili/items.jsonl"][0].collections, ["默认", "学习"]);
  assert.deepEqual(state.files["bilibili/items.jsonl"][0].source_sequences, [1, 3, 4]);
  assert.equal(state.files["douyin/folders.jsonl"][0].name, "摄影");
  assert.equal(state.files["douyin/mixes.jsonl"][0].name, "合集");
  assert.equal(state.files["bilibili/subscriptions.jsonl"][0].title, "订阅");
  const coverage = coverageFrom(state.manifest);
  assert.equal(coverage.platformCoverage.xiaohongshu.page_displayed, 11);
  assert.equal(coverage.sourceSnapshots[0].observed_records, 4);
  assert.equal(coverage.sourceSnapshots[1].stored_records, 2);
  assert.equal(coverage.sourceSnapshots[1].platform_coverage.boundary_note_id, "keep");
  assert.deepEqual(state.manifest.batches[0].metadata,
    JSON.parse(fs.readFileSync(path.join(f.snapshots, "2026-09-06/manifest.json"))));
});

test("首次发布、空缓存恢复、离线重建与新批次更新", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const options = { root: f.cache, lock: f.lock, store: remote.store };
  sync("migrate", { ...options, input: f.snapshots });
  sync("publish", options);
  assert.throws(() => sync("publish", options), /首次迁移/);
  const recovered = path.join(f.root, "recovered");
  sync("pull", { ...options, root: recovered });
  assert.deepEqual(loadLibrary(recovered), loadLibrary(f.cache));
  const output = spawnSync(process.execPath, [script, "--root", recovered], { encoding: "utf8" });
  assert.equal(output.status, 0, output.stderr);
  assert.equal(JSON.parse(output.stdout).indexed_records, 5);
  const update = f.batch("2026-09-07", {
    "bilibili/items.jsonl": [{ bvid: "BV1", sequence: 2, folder: "新收藏夹", title: null }],
    "xhs/items.jsonl": [{ note_id: "later", sequence: 1, title: "新一天" }],
  });
  const priorDouyinVersion = loadLibrary(f.cache).manifest.files["douyin/items.jsonl"].uri;
  // A stale local cache must not overwrite data from the published library.
  fs.writeFileSync(path.join(f.cache, "xhs/items.jsonl"), "bad local cache\n");
  sync("update", { ...options, input: update });
  const state = loadLibrary(f.cache);
  assert.deepEqual(state.files["xhs/items.jsonl"].map((item) => item.note_id), ["keep", "replace", "new", "later"]);
  assert.deepEqual(state.files["bilibili/items.jsonl"][0].collections, ["新收藏夹"]);
  assert.equal(state.files["bilibili/items.jsonl"][0].title, null);
  assert.equal(state.manifest.files["douyin/items.jsonl"].uri, priorDouyinVersion);
  assert.throws(() => sync("update", { ...options, input: update }), /批次.*已存在/);
});

test("上传中断不发布半套数据，按旧清单可恢复并重试同批次", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const options = { root: f.cache, lock: f.lock, store: remote.store };
  sync("migrate", { ...options, input: f.snapshots });
  sync("publish", options);
  const before = loadLibrary(f.cache);
  const commit = remote.latest.get("data/favorites/manifest.json");
  const update = f.batch("2026-09-07", {
    "xhs/items.jsonl": [{ note_id: "newer", title: "待发布" }],
    "douyin/items.jsonl": [{ work_id: "dy2", description: "待发布抖音" }],
  });
  let puts = 0;
  const failing = (args) => {
    if (args[0] === "put" && ++puts === 2) throw new Error("offline during upload");
    return remote.store(args);
  };
  assert.throws(() => sync("update", { ...options, input: update, store: failing }), /offline/);
  assert.equal(remote.latest.get("data/favorites/manifest.json"), commit);
  assert.notEqual(remote.latest.get("data/favorites/xhs/items.jsonl"), before.manifest.files["xhs/items.jsonl"].uri);
  assert.deepEqual(loadLibrary(f.cache), before);
  sync("pull", { ...options, root: path.join(f.root, "after-failure") });
  assert.deepEqual(loadLibrary(path.join(f.root, "after-failure")), before);
  sync("update", { ...options, input: update });
  assert.equal(loadLibrary(f.cache).files["xhs/items.jsonl"].length, 4);
});

test("下载失败保留旧缓存；活跃锁拒绝并发；中断锁由 pull 恢复", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const options = { root: f.cache, lock: f.lock, store: remote.store };
  sync("migrate", { ...options, input: f.snapshots });
  sync("publish", options);
  const before = loadLibrary(f.cache);
  let gets = 0;
  assert.throws(() => sync("pull", { ...options, store: (args) => {
    if (args[0] === "get" && ++gets === 3) throw new Error("offline during download");
    return remote.store(args);
  } }), /offline/);
  assert.deepEqual(loadLibrary(f.cache), before);
  writeJson(f.lock, { pid: process.pid });
  assert.throws(() => sync("pull", options), /仍在运行/);
  fs.unlinkSync(f.lock);
  writeJson(path.join(f.cache, ".sync.lock"), { pid: 2147483647 });
  assert.throws(() => loadLibrary(f.cache), /同步中断/);
  assert.throws(() => sync("update", options), /先运行 sync.mjs pull/);
  sync("pull", options);
  assert.deepEqual(loadLibrary(f.cache), before);
});

test("无版本对象不能成为发布入口；不完整缓存不能生成索引", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  sync("migrate", { root: f.cache, input: f.snapshots, lock: f.lock });
  assert.throws(() => sync("publish", { root: f.cache, lock: f.lock, store: (args) => {
    const result = remote.store(args);
    if (result.uri) result.uri = result.uri.split("?")[0];
    return result;
  } }), /固定对象版本/);
  assert.equal(remote.latest.has("data/favorites/manifest.json"), false);
  const state = loadLibrary(f.cache);
  state.files["xhs/items.jsonl"].pop();
  writeLibrary(f.cache, state);
  assert.throws(() => loadLibrary(f.cache), /缓存不完整/);
});

test("清单已写入但响应丢失时读回确认，不误报失败", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const options = { root: f.cache, lock: f.lock, store: remote.store };
  sync("migrate", { ...options, input: f.snapshots });
  const loseResponse = (args) => {
    const result = remote.store(args);
    if (args[0] === "put" && args[2] === "data/favorites/manifest.json") {
      throw new Error("response lost after successful PUT");
    }
    return result;
  };
  const publication = sync("publish", { ...options, store: loseResponse });
  assert.equal(publication.publication.confirmed_after_error, true);
  assert.ok(loadLibrary(f.cache).manifest.files["xhs/items.jsonl"].uri);
  const update = f.batch("2026-09-07", { "xhs/items.jsonl": [{ note_id: "later", title: "已提交" }] });
  const result = sync("update", { ...options, input: update, store: loseResponse });
  assert.equal(result.publication.confirmed_after_error, true);
  assert.equal(loadLibrary(f.cache).manifest.batches.at(-1).snapshot_batch, "2026-09-07");
});

test("首次发布结果未确认后可重试，并采用已有清单的确切版本", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const options = { root: f.cache, lock: f.lock, store: remote.store };
  sync("migrate", { ...options, input: f.snapshots });
  let committed = false;
  const disconnected = (args) => {
    if (committed) throw new Error("connection unavailable");
    const result = remote.store(args);
    if (args[0] === "put" && args[2] === "data/favorites/manifest.json") {
      committed = true;
      throw new Error("response lost after successful PUT");
    }
    return result;
  };
  assert.throws(() => sync("publish", { ...options, store: disconnected }), /结果未确认/);
  assert.equal(loadLibrary(f.cache).manifest.files["xhs/items.jsonl"].uri, undefined);
  const committedUri = remote.latest.get("data/favorites/manifest.json");
  const committedManifest = JSON.parse(remote.objects.get(committedUri));
  const retried = sync("publish", options);
  assert.equal(retried.publication.confirmed_after_error, true);
  assert.equal(remote.latest.get("data/favorites/manifest.json"), committedUri);
  assert.deepEqual(loadLibrary(f.cache).manifest, committedManifest);
});

test("索引持锁覆盖读取与写入，同记录数更新也不能并发混写", { timeout: 8000 }, async (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const options = { root: f.cache, lock: f.lock, store: remote.store };
  sync("migrate", { ...options, input: f.snapshots });
  sync("publish", options);
  const hook = path.join(f.root, "pause-index.mjs");
  fs.writeFileSync(hook, `import fs from 'node:fs';
const write = fs.writeFileSync;
let paused = false;
fs.writeFileSync = function(file, ...args) {
  if (!paused && String(file).endsWith('/index/current.jsonl')) {
    paused = true;
    process.send('index-ready');
    fs.readFileSync(0);
  }
  return write.call(this, file, ...args);
};
`);
  const child = spawn(process.execPath, ["--import", hook, script, "--root", f.cache],
    { stdio: ["pipe", "pipe", "pipe", "ipc"] });
  t.after(() => child.kill());
  let errors = "";
  child.stderr.on("data", (chunk) => { errors += chunk; });
  const exit = once(child, "exit");
  assert.deepEqual(await once(child, "message"), ["index-ready", undefined]);
  const update = f.batch("2026-09-07", { "xhs/items.jsonl": [{ note_id: "keep", title: "同数量新版本" }] });
  try {
    assert.throws(() => sync("update", { ...options, input: update }), /读写进程仍在运行/);
  } finally { child.stdin.end(); }
  assert.equal((await exit)[0], 0, errors);
  let rows = fs.readFileSync(path.join(f.cache, "index/current.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(rows.find((item) => item.platform_item_id === "keep").title, "保留旧项");
  sync("update", { ...options, input: update });
  const result = spawnSync(process.execPath, [script, "--root", f.cache], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  rows = fs.readFileSync(path.join(f.cache, "index/current.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(rows.length, 5);
  assert.equal(rows.find((item) => item.platform_item_id === "keep").title, "同数量新版本");
});
