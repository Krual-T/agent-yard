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

## 日常读取与更新

`data/` 是本地工作目录，包含代码、轻元数据、活动状态和文件缓存；RustFS 的持久卷另在上方固定目录。对象 key 沿用 `data/...` 路径，文件通过程序显式上传与取回。当前没有文件系统挂载、目录自动双向同步或缓存自动清理。

在 LifeKernel 项目根目录运行以下入口。Agent 查 Wiki 时，正文直接读 Wiki；需要其引用的原文、附件或收藏数据时，按下表读取。发现本地文件缺失，先确认对应归档，再取回；无法访问 RustFS 时报告存储不可用，不能据此认定原文不存在或重新采集当天证据。

| 用途 | 读取 | 更新 |
| --- | --- | --- |
| 收藏检索 | 先读 `data/favorites/index/current.jsonl`；缓存缺失或需要同步已发布版本时运行 `node data/favorites/sync.mjs pull` | 完成平台增量采集后运行 `node data/favorites/sync.mjs update <增量目录>`；上传平台文件后最后发布版本清单 |
| 已准备的个人日复盘 | `uv run .agents/skills/periodic-review/scripts/daily_review.py show --date YYYY-MM-DD`；缺失的 run 会从对象存储恢复并按原清单核验 | 按周期复盘 Skill 采集、seal，再运行 `uv run scripts/archive_daily.py YYYY-MM-DD`；成功写入 `archive.json` 后才算归档 |
| Wiki 引用的单份日证据或旧周报原件 | 从引用确定准确的 `data/...` key，用下方 `get` 取回该文件；已有版本 URI 时使用其版本 | sealed 日证据和 legacy 历史原件保持不可变；补采另建 run，旧内容不覆盖 |
| 研究原件 | 先查 Wiki 页的实际引用与迁移状态；已迁入对象存储的用 `get`，其余继续读原位置 | 按引用筛选后上传 `data/wiki/<主题>/`，保存返回的版本 URI；当前研究配套材料尚未全量迁移 |

`pull` 同步的是 RustFS 中已发布的收藏数据，不会访问平台采集新收藏。`show` 需要该日已有 review 状态；早期无 review 的日报、普通 Markdown 附件链接、通用文件读取以及 `collect_day.py` 的 sealed 续跑都没有统一的缺失回源层。按需用通用 `get/restore` 恢复后再继续；`restore` 只完成逐对象传输，完整日 run 还须用原 manifest 的文件清单核验。Wiki 检索只检索正文，不直接搜索桶内原文。

读取单份历史资料的例子（将占位项换成引用中的真实路径）：

```bash
uv run scripts/object_store.py get \
  data/daily_log/YYYY/MM/DD/runs/RUN_ID/drafts/FILE.md \
  data/daily_log/YYYY/MM/DD/runs/RUN_ID/drafts/FILE.md
```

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

## 本地副本清理

清理以具体文件及其归档状态为单位，不能删除整棵 `data/`，也不能把 Git 忽略等同于已经上传。

| 本地内容 | 处理方式 |
| --- | --- |
| 程序、README、Git 管理的 run manifest、latest、review 状态和 archive 回执 | 保留，程序据此定位证据和恢复复盘 |
| 已成功归档的历史 raw、drafts、附件及 legacy 原件缓存 | 确认对应对象可恢复、没有任务使用后可回收工作缓存；读取时再取回 |
| 收藏稳定缓存、检索索引和视图 | 可恢复、可重建；当前约 1.2 MiB，保留可直接离线检索 |
| 未成功归档的文件、未结束的 `.incomplete`、待聊提要及尚未发布的收藏增量 | 保留；结束或归档后再判断，目录名和文件年龄不作为删除依据 |
| 旧目录及本机迁移备份 | 已核对相同的重复副本可减少；单机试用阶段保留一份原始迁移恢复材料，独立备份尚未落实 |

日证据的清理范围须匹配 `archive.json` 中实际成功的 run 和 supplements，并确认有恢复验证；未列入回执的批次单独判断。收藏以已发布 manifest 中的固定版本为准，不能仅以平台 key 存在认定发布完成。旧 `feishu/logs/evidence/daily/` 还保存冻结事务，继续按原路径恢复，不能整目录清空。删除工作缓存不会删除 RustFS 对象；清理内部卷则会直接破坏存储数据。

## 运维与恢复边界

`systemctl --user status lifekernel-rustfs.service` 查看进程；重启前核对本机同步/采集任务，避免打断上传。`verify_local.py` 会重启本实例并验证历史版本、immutable 写入和失败下载，只能在无相关任务运行时执行。验证对象使用独立随机前缀，结束时清理其自身版本。

暂停服务可执行 `systemctl --user disable --now lifekernel-rustfs.service`，数据和凭据保留。不要修改或移动 RustFS 内部卷文件来进行 S3 对象操作。原始资料保留本地迁移恢复副本，Git 保存正式正文与轻元数据；独立设备备份尚未落实，同盘副本不能应对硬盘损坏。
