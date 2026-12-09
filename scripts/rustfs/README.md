# LifeKernel 本机对象存储

RustFS 是个人 ThinkPad 上的单机单盘 S3 服务，仅监听本机。桶 `lifekernel` 启用版本控制。

- S3：`http://127.0.0.1:9000`，path-style；控制台：`http://127.0.0.1:9001/rustfs/console/`；健康检查：`http://127.0.0.1:9000/health`。
- 数据卷：`~/.local/share/lifekernel/rustfs/volumes/`；客户端：`~/.config/lifekernel/object-storage.json`。
- 用户服务：`lifekernel-rustfs.service`；凭据：`~/.config/lifekernel/rustfs.env`（权限 600，不写入 Wiki、Git 或日志）。

## 存什么

| 用途 | 位置与入口 |
| --- | --- |
| 个人日摘要与易逝飞书材料 | `data/daily_log/YYYY/MM/DD/summary.md`；有易逝原件时同日仅加一个 `snapshot.tar.zst` |
| 周复盘准备 | `data/weekly_review/YYYY/YYYY-Www/` 中的 `brief.md` 与 `notified.json`；正式周复盘在 Wiki |
| Wiki 直接引用的精读原件、核心证据 | `data/wiki/<主题>/`；Wiki 保存已核验的版本地址 |
| 个人收藏 | `node scripts/favorites/sync.mjs query '关键词'` 直查已发布清单；见[收藏说明](../favorites/README.md) |

远端训练集、权重、业务原件等留在对应服务器或业务存储；一次性截图、诊断 JSON 和临时文件验收后清理。详见[数据放置与 Git 策略](../../wiki/decisions/lifekernel-data-placement.md#rustfs-与任务暂存)及[现行日、周流程](../../.agents/skills/memory-pack/periodic-review/AGENTS.md)。

## 上传与取回

```bash
uv run scripts/object_store.py put /absolute/path/file data/wiki/topic/file --immutable
uv run scripts/object_store.py read 's3://lifekernel/data/wiki/topic/file?versionId=具体版本'
uv run scripts/object_store.py stat 's3://lifekernel/data/wiki/topic/file?versionId=具体版本'
uv run scripts/object_store.py get 's3://lifekernel/data/wiki/topic/file?versionId=具体版本' /absolute/path/readback
uv run scripts/object_store.py list data/wiki/topic
```

`put --immutable` 只接受新 key 或字节一致的重试；使用返回的 URI 固定版本。原件上传后，用 `get` 回读该版本到新暂存文件，用 `cmp` 核对后再引用和清理。读正文用 `read` 直接输出，需交给本地工具时才用 `get`。工具返回的 URI 已编码路径和版本，可直接在 Wiki 正文和来源中复用。读取失败按失败报告，不视为空资料；默认不建本地缓存或索引。

## 运维与恢复边界

首次安装用 `python3 scripts/rustfs/setup_local.py <RustFS 发布包>`；然后启用用户服务，运行 `uv run scripts/object_store.py init` 初始化桶和版本控制。部署包版本以[本机安装脚本](setup_local.py)为准。

`systemctl --user status lifekernel-rustfs.service` 核对进程；`verify_local.py` 可验证版本、不可变写入和失败下载，使用独立测试前缀。只有确认无活跃同步、采集或上传任务才显式传 `--restart-local-service` 检查重启持久性。对象删除走 S3，不直接操作卷内文件。

独立设备备份工具已提供 `scripts/rustfs/backup.py`（支持按 `(key, version_id)` 增量同步全部历史版本与删除标记、SHA-256 全量核验，以及按 `s3://...?versionId=...` 或前缀恢复），待选定独立存储设备后执行首轮异机同步：

```bash
uv run scripts/rustfs/backup.py sync --dest /path/to/offsite-backup
uv run scripts/rustfs/backup.py verify --dest /path/to/offsite-backup
uv run scripts/rustfs/backup.py restore --dest /path/to/offsite-backup --out /tmp/restore-check --target 's3://lifekernel/data/wiki/topic/file?versionId=具体版本'
```
