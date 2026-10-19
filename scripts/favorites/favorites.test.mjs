import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";
import { buildIndex } from "./build-index.mjs";
import { coverageFrom, loadLibrary, mergeBatch, migrateSnapshots, writeJson, writeJsonl } from "./library.mjs";
import { main, publishState, query, readState, status, sync } from "./sync.mjs";

const manifestKey = "data/favorites/manifest.json";
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "favorites-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const snapshots = path.join(root, "snapshots");
  const tempRoot = path.join(root, "temporary");
  fs.mkdirSync(tempRoot);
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
      { bvid: "BV1", sequence: 1, folder: "默认", title: "PDF 解析" },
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
  return { root, snapshots, batch, tempRoot, lock: path.join(root, "machine.lock") };
}

function fakeStore() {
  const objects = new Map();
  const latest = new Map();
  const calls = [];
  let number = 0;
  const store = (args) => {
    calls.push(args);
    const [command, first, second] = args;
    if (command === "put") {
      if (args.includes("--immutable") && latest.has(second)) throw new Error("immutable object already exists");
      const body = fs.readFileSync(first, "utf8");
      const version = String(++number);
      const uri = `s3://lifekernel/${second}?versionId=${version}`;
      objects.set(uri, body);
      latest.set(second, uri);
      return { key: second, uri, version_id: version };
    }
    const uri = first.startsWith("s3://") ? first : latest.get(first);
    if (!objects.has(uri)) throw new Error(`missing object ${first}`);
    if (command === "read") return objects.get(uri);
    if (command === "stat") return { key: first, bytes: Buffer.byteLength(objects.get(uri)),
      version_id: new URL(uri).searchParams.get("versionId") };
    throw new Error(`unexpected command ${command}`);
  };
  return { store, objects, latest, calls };
}

function bootstrap(f) {
  const remote = fakeStore();
  const state = migrateSnapshots(f.snapshots);
  const staging = fs.mkdtempSync(path.join(f.tempRoot, "bootstrap-"));
  publishState(state, staging, remote.store, { bootstrap: true });
  fs.rmSync(staging, { recursive: true });
  return remote;
}

function withoutWrites(action) {
  const methods = ["mkdirSync", "mkdtempSync", "writeFileSync", "openSync", "renameSync", "unlinkSync", "rmSync"];
  const original = Object.fromEntries(methods.map((name) => [name, fs[name]]));
  for (const name of methods) fs[name] = () => { throw new Error(`read attempted disk write: ${name}`); };
  try { return action(); }
  finally { for (const name of methods) fs[name] = original[name]; }
}

test("历史增量保留整条覆盖、null、旧项、同批收藏夹及独有附表", (t) => {
  const f = fixture(t);
  const state = migrateSnapshots(f.snapshots);
  const items = state.files["xhs/items.jsonl"];
  assert.deepEqual(items.map((item) => item.note_id), ["keep", "replace", "new"]);
  assert.deepEqual(items[1], { note_id: "replace", sequence: 1, title: null, likes: null,
    snapshot_date: "2026-09-06", snapshot_batch: "2026-09-06--002" });
  assert.equal(items[0].snapshot_batch, "2026-09-06");
  assert.equal(state.files["bilibili/items.jsonl"][0].title, "PDF 解析");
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
  const originalItems = structuredClone(items);
  assert.equal(buildIndex(state).records.length, 5);
  assert.deepEqual(items, originalItems, "内存索引不应改变原数据次序");
});

test("list/query/status 固定清单版本直读，查询与内存索引完全不写磁盘", (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  remote.calls.length = 0;
  withoutWrites(() => {
    const listed = main(["list", "--platform", "xhs", "--limit", "2"], { store: remote.store });
    assert.equal(listed.matched, 3);
    assert.equal(listed.returned, 2);
    assert.deepEqual(listed.items.map((item) => item.platform_item_id), ["replace", "new"]);
    const found = main(["query", "pdf 学习"], { store: remote.store });
    assert.equal(found.matched, 1);
    assert.equal(found.items[0].id, "bilibili:BV1");
    assert.equal(main(["query", "keep"], { store: remote.store }).items[0].title, "保留旧项");
    assert.equal(main(["status"], { store: remote.store }).latest_batch, "2026-09-06--002");
  });
  assert.ok(remote.calls.every(([command]) => ["stat", "read"].includes(command)));
  assert.ok(remote.calls.filter(([command]) => command === "read").every(([, uri]) => uri.includes("?versionId=")));
  assert.deepEqual(fs.readdirSync(f.tempRoot), []);
  assert.equal(fs.existsSync(f.lock), false);
  assert.throws(() => main(["list", "--platform", "unknown"], { store: remote.store }), /未知平台/);
  assert.throws(() => main(["list", "--limit", "0"], { store: remote.store }), /正整数/);
  assert.throws(() => main(["pull"], { store: remote.store }), /用法/);
});

test("清单读取期间有新发布或未发布的对象版本，也不会混合版本", (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  const original = readState(remote.store);
  const oldManifestUri = original.manifest_uri;
  const update = f.batch("2026-09-07", {
    "xhs/items.jsonl": [{ note_id: "keep", title: "新版小红书" }],
    "douyin/items.jsonl": [{ work_id: "dy", description: "新版抖音" }],
  });
  sync("update", { input: update, store: remote.store, lock: f.lock, tempRoot: f.tempRoot });
  const newManifestUri = remote.latest.get(manifestKey);
  remote.latest.set(manifestKey, oldManifestUri);
  const race = (args) => {
    const result = remote.store(args);
    if (args[0] === "stat" && args[1] === manifestKey) remote.latest.set(manifestKey, newManifestUri);
    return result;
  };
  withoutWrites(() => {
    const during = readState(race);
    assert.deepEqual(during, original);
    const after = readState(remote.store);
    assert.equal(after.files["xhs/items.jsonl"].find((item) => item.note_id === "keep").title, "新版小红书");
    assert.equal(after.files["douyin/items.jsonl"][0].description, "新版抖音");
  });
});

test("更新只保留用户采集输入，上传暂存被清理，默认不写整套缓存", (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  const update = f.batch("2026-09-07", {
    "bilibili/items.jsonl": [{ bvid: "BV1", sequence: 2, folder: "新收藏夹", title: null }],
    "xhs/items.jsonl": [{ note_id: "later", sequence: 1, title: "新一天" }],
  });
  const inputBytes = fs.readFileSync(path.join(update, "manifest.json"), "utf8");
  const priorVersion = readState(remote.store).manifest.files["douyin/items.jsonl"].uri;
  const result = main(["update", update], { store: remote.store, lock: f.lock, tempRoot: f.tempRoot });
  assert.equal(result.indexed_by_platform.xiaohongshu, 4);
  const state = readState(remote.store);
  assert.deepEqual(state.files["bilibili/items.jsonl"][0].collections, ["新收藏夹"]);
  assert.equal(state.files["bilibili/items.jsonl"][0].title, null);
  assert.equal(state.manifest.files["douyin/items.jsonl"].uri, priorVersion);
  assert.equal(fs.readFileSync(path.join(update, "manifest.json"), "utf8"), inputBytes);
  assert.deepEqual(fs.readdirSync(f.tempRoot), []);
  assert.equal(fs.existsSync(f.lock), false);
  assert.deepEqual(fs.readdirSync(f.root).sort(), ["snapshots", "temporary"]);
  assert.throws(() => sync("update", { input: update, store: remote.store, lock: f.lock }), /批次.*已存在/);
});

test("上传中断不发布半套数据，保留输入可重试同批次", (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  const before = readState(remote.store);
  const update = f.batch("2026-09-07", {
    "xhs/items.jsonl": [{ note_id: "newer", title: "待发布" }],
    "douyin/items.jsonl": [{ work_id: "dy2", description: "待发布抖音" }],
  });
  const inputBefore = fs.readFileSync(path.join(update, "xhs/items.jsonl"), "utf8");
  let puts = 0;
  const failing = (args) => {
    if (args[0] === "put" && ++puts === 2) throw new Error("offline during upload");
    return remote.store(args);
  };
  assert.throws(() => sync("update", { input: update, store: failing, lock: f.lock, tempRoot: f.tempRoot }), /offline/);
  assert.notEqual(remote.latest.get("data/favorites/xhs/items.jsonl"), before.manifest.files["xhs/items.jsonl"].uri);
  assert.deepEqual(readState(remote.store), before);
  assert.equal(fs.readFileSync(path.join(update, "xhs/items.jsonl"), "utf8"), inputBefore);
  assert.deepEqual(fs.readdirSync(f.tempRoot), []);
  assert.equal(fs.existsSync(f.lock), false);
  sync("update", { input: update, store: remote.store, lock: f.lock, tempRoot: f.tempRoot });
  assert.equal(readState(remote.store).files["xhs/items.jsonl"].length, 4);
});

test("读失败直接报错，不返回残缺结果或本地旧副本", (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  writeJsonl(path.join(f.root, "index/current.jsonl"), [{ title: "过期本地索引" }]);
  const original = remote.latest.get(manifestKey);
  const failing = (args) => {
    if (args[0] === "read" && args[1].includes("/douyin/items.jsonl")) throw new Error("RustFS offline");
    return remote.store(args);
  };
  withoutWrites(() => assert.throws(() => query({}, failing), /RustFS offline/));
  assert.equal(remote.latest.get(manifestKey), original);
  const manifest = JSON.parse(remote.objects.get(original));
  manifest.files["xhs/items.jsonl"].records += 1;
  remote.objects.set(original, JSON.stringify(manifest));
  assert.throws(() => query({}, remote.store), /记录数不符/);
  manifest.files["xhs/items.jsonl"].uri = "s3://lifekernel/data/favorites/xhs/items.jsonl";
  remote.objects.set(original, JSON.stringify(manifest));
  assert.throws(() => readState(remote.store), /固定对象版本/);
});

test("清单已写入但响应丢失时，在内存读回确认成功", (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  const input = f.batch("2026-09-07", { "xhs/items.jsonl": [{ note_id: "later", title: "已提交" }] });
  const loseResponse = (args) => {
    const result = remote.store(args);
    if (args[0] === "put" && args[2] === manifestKey) throw new Error("response lost after successful PUT");
    return result;
  };
  const result = sync("update", { input, store: loseResponse, lock: f.lock, tempRoot: f.tempRoot });
  assert.equal(result.publication.confirmed_after_error, true);
  assert.equal(status(remote.store).latest_batch, "2026-09-07");
  assert.deepEqual(fs.readdirSync(f.tempRoot), []);
});

test("首次发布结果未知后可重试；迁移和导出只写显式目录", (t) => {
  const f = fixture(t);
  const remote = fakeStore();
  const input = path.join(f.root, "explicit-migration");
  main(["migrate", f.snapshots, input], { store: remote.store });
  let committed = false;
  const disconnected = (args) => {
    if (committed) throw new Error("connection unavailable");
    const result = remote.store(args);
    if (args[0] === "put" && args[2] === manifestKey) {
      committed = true;
      throw new Error("response lost after successful PUT");
    }
    return result;
  };
  assert.throws(() => sync("publish", { input, store: disconnected, lock: f.lock, tempRoot: f.tempRoot }), /结果未确认/);
  const committedUri = remote.latest.get(manifestKey);
  const retried = sync("publish", { input, store: remote.store, lock: f.lock, tempRoot: f.tempRoot });
  assert.equal(retried.publication.confirmed_after_error, true);
  assert.equal(remote.latest.get(manifestKey), committedUri);
  assert.equal(loadLibrary(input).manifest.files["xhs/items.jsonl"].uri, undefined, "发布不得改写显式输入");
  const output = path.join(f.root, "explicit-export");
  main(["export", output], { store: remote.store });
  assert.deepEqual(loadLibrary(output).manifest, readState(remote.store).manifest);
  assert.equal(fs.readFileSync(path.join(output, "index/current.jsonl"), "utf8").trim().split("\n").length, 5);
  assert.throws(() => main(["export", output], { store: remote.store }), /已存在/);
  assert.deepEqual(fs.readdirSync(f.tempRoot), []);
});

test("真实进程写锁阻止并发更新，读取固定版本不受写锁影响", { timeout: 8000 }, async (t) => {
  const f = fixture(t);
  const remote = bootstrap(f);
  const input = f.batch("2026-09-07", { "xhs/items.jsonl": [{ note_id: "keep", title: "同数量新版本" }] });
  const script = `import fs from 'node:fs';
import { acquireLock } from ${JSON.stringify(new URL("./library.mjs", import.meta.url).href)};
acquireLock(${JSON.stringify(f.lock)}, 'fixture-input');
process.send('locked');
fs.readFileSync(0);
fs.unlinkSync(${JSON.stringify(f.lock)});`;
  const child = spawn(process.execPath, ["--input-type=module", "-e", script], { stdio: ["pipe", "pipe", "pipe", "ipc"] });
  t.after(() => child.kill());
  let errors = "";
  child.stderr.on("data", (chunk) => { errors += chunk; });
  const exit = once(child, "exit");
  assert.deepEqual(await once(child, "message"), ["locked", undefined]);
  try {
    assert.throws(() => sync("update", { input, store: remote.store, lock: f.lock }), /写入进程仍在运行/);
    assert.equal(query({ text: "keep" }, remote.store).items[0].title, "保留旧项");
  } finally { child.stdin.end(); }
  assert.equal((await exit)[0], 0, errors);
  sync("update", { input, store: remote.store, lock: f.lock, tempRoot: f.tempRoot });
  assert.equal(query({ text: "keep" }, remote.store).items[0].title, "同数量新版本");
  writeJson(f.lock, { pid: 2147483647 });
  assert.throws(() => sync("update", { input, store: remote.store, lock: f.lock }), /写入已中断/);
  assert.equal(status(remote.store).latest_batch, "2026-09-07");
});
