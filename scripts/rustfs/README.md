# LifeKernel 本机对象存储

RustFS 1.0.3 部署于个人 ThinkPad，使用用户 systemd 服务 `lifekernel-rustfs.service`。持久数据在 `~/.local/share/lifekernel/rustfs/volumes/`，与 Git 工作区分离；当前是单机单盘试用。

- S3：`http://127.0.0.1:9000`，bucket `lifekernel`，path-style，已启用版本控制。
- 控制台：`http://127.0.0.1:9001/rustfs/console/`。
- 健康入口：`http://127.0.0.1:9000/health`。
- 客户端配置：`~/.config/lifekernel/object-storage.json`。
- 凭据与服务参数：`~/.config/lifekernel/rustfs.env`，权限 600；不要复制到 Wiki、提交或终端日志。

按[官方单盘安装说明](https://docs.rustfs.com/en/installation/linux/single-node-single-disk)部署，固定下载 [1.0.3 官方发布包](https://github.com/rustfs/rustfs/releases/tag/1.0.3)。`setup_local.py <下载的zip>` 安装二进制并首次生成凭据；已有配置保留，服务内容不同则停止。它不自动下载或重启。

```bash
python3 scripts/rustfs/setup_local.py /absolute/path/rustfs-linux-x86_64-gnu-v1.0.3.zip
systemctl --user daemon-reload
systemctl --user enable --now lifekernel-rustfs.service
uv run scripts/object_store.py init
```

SSH 会话若未继承用户 bus，给 `systemctl` 命令设置 `XDG_RUNTIME_DIR=/run/user/1000` 与 `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus`。本机已启用 linger，退出 SSH 后服务继续运行。

## 上传与取回

```bash
uv run scripts/object_store.py put /absolute/path/file data/wiki/topic/file
uv run scripts/object_store.py get 's3://lifekernel/data/wiki/topic/file?versionId=具体版本' /absolute/path/recovered
uv run scripts/object_store.py upload-tree /absolute/path/legacy-week data/legacy/weekly_log/2026-W21 --immutable
uv run scripts/object_store.py restore data/legacy/weekly_log/2026-W21 /absolute/path/recovered-week
uv run scripts/archive_daily.py 2026-10-17
node data/favorites/sync.mjs pull
```

`put` 返回版本 URI；`--immutable` 只接受新对象或与现存对象字节一致的重试。`get` 下载到临时文件后替换目标，失败保留原文件。树上传和恢复只提供逐对象传输；日证据归档与恢复另外校验 sealed manifest 的完整文件清单。归档回执与采集 complete/partial 分开。

日证据只上传 facts、review 或 latest 实际引用的 sealed run，未完成 `.incomplete` 与没有消费者的重复实验不整包归档。正文及个人复盘在 `wiki/logs/`，原始内容在 `data/daily_log/`。收藏的版本发布、离线使用与故障恢复见[收藏说明](../../data/favorites/README.md)。

## 运维与恢复边界

`systemctl --user status lifekernel-rustfs.service` 查看进程；重启前核对本机同步/采集任务，避免打断上传。`verify_local.py` 会重启本实例并验证历史版本、immutable 写入和失败下载，只能在无相关任务运行时执行。验证对象使用独立随机前缀，结束时清理其自身版本。

暂停服务可执行 `systemctl --user disable --now lifekernel-rustfs.service`，数据和凭据保留。不要修改或移动 RustFS 内部卷文件来进行 S3 对象操作。原始资料保留本地迁移恢复副本，Git 保存正式正文与轻元数据；独立设备备份尚未落实，同盘副本不能应对硬盘损坏。
