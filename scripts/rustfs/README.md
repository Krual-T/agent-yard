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

已归档原件和收藏直接通过 S3 读取，默认不在仓库保留副本或磁盘索引。`data/` 保留程序、轻量清单、活动状态及上传前的工作材料；RustFS 的持久卷在上方固定目录。S3 对象 key 的 `data/...` 是存储命名，与本地是否存在同名文件无关。

Wiki 正文和 `sources[].resource` 对同一原件使用相同的 `s3://lifekernel/<key>`；需要固定历史版本时保留 `?versionId=...`。路径中的空格、`#`、`?` 等用 URI 编码，工具返回的地址可以直接复用。Wiki 页面之间继续使用相对链接。凭据与 endpoint 从本机配置读取，Wiki 不保存密码或短期签名链接，也不依赖额外的本机网页入口。

| 用途 | 读取 | 更新 |
| --- | --- | --- |
| 收藏检索 | `node data/favorites/sync.mjs query '关键词'`；`list` 列举、`status` 查看覆盖，均在内存处理已发布版本 | `node data/favorites/sync.mjs update <增量目录>`；平台文件先上传、版本清单最后发布 |
| 个人日复盘 | `uv run .agents/skills/periodic-review/scripts/daily_review.py show --date YYYY-MM-DD` 返回来源 URI；按 URI 读取所需对象 | 采集、seal 后运行 `uv run scripts/archive_daily.py YYYY-MM-DD`；持久化回执并核验归档后释放工作原件 |
| Wiki 引用的日证据、旧周报原件 | `uv run scripts/object_store.py read 's3://lifekernel/<key>'`，直接输出对象字节 | sealed 日证据和 legacy 原件按不可变 key 保存；补采另建 run |
| 研究原件 | 已归档对象用 `read`；尚未迁移的材料按 Wiki 的实际位置读取 | 筛选后上传 `data/wiki/<主题>/`，保存返回的版本 URI；当前配套材料尚未全量迁移 |

收藏查询不访问平台采集新收藏；读取固定清单版本所引用的平台版本，避免混入未完成发布的数据。`show` 需要已有 review 状态，早期无 review 的日报可直接按 Wiki 的 S3 来源读取。日证据里的相对链接以当前对象 URI 为基准解析，例如 draft 的 `../raw/file.json` 指向同 run 内的对象。

存储不可用、对象不存在或读取失败时明确报错，不回退到旧缓存、不把失败认定为空来源，也不重新采集历史证据。Wiki 检索只搜索正文，原件按来源 URI 定点读取。

## 上传与取回

```bash
uv run scripts/object_store.py put /absolute/path/file data/wiki/topic/file
uv run scripts/object_store.py read 's3://lifekernel/data/wiki/topic/file?versionId=具体版本'
uv run scripts/object_store.py stat 's3://lifekernel/data/wiki/topic/file?versionId=具体版本'
uv run scripts/object_store.py get 's3://lifekernel/data/wiki/topic/file?versionId=具体版本' /absolute/path/recovered
uv run scripts/object_store.py upload-tree /absolute/path/legacy-week data/legacy/weekly_log/2026-W21 --immutable
uv run scripts/object_store.py restore data/legacy/weekly_log/2026-W21 /absolute/path/recovered-week
uv run scripts/archive_daily.py 2026-10-17
node data/favorites/sync.mjs query 'PDF'
```

`put` 返回版本 URI；`--immutable` 只接受新对象或与现存对象字节一致的重试。`read` 直接输出、不创建文件；`stat` 检查指定对象或版本的大小。只有用户需要本地文件，或 PDF/Office 工具必须接受文件路径时才使用 `get`，临时转换结束后清理该文件。`get` 下载成功后替换目标，失败保留原文件；`restore` 是显式导出整批对象的工具，不用于日常读取。完整 run 导出须额外按原 sealed manifest 核验。

日证据只上传 facts、review 或 latest 实际引用的 sealed run，未完成 `.incomplete` 与没有消费者的重复实验不整包归档。正文及个人复盘在 `wiki/logs/`，原始内容在 `data/daily_log/`。收藏的版本发布、离线使用与故障恢复见[收藏说明](../../data/favorites/README.md)。

## 本地工作材料与清理

清理以具体文件及其归档状态为单位，不能删除整棵 `data/`，也不能把 Git 忽略等同于已经上传。

| 本地内容 | 处理方式 |
| --- | --- |
| 程序、README、Git 管理的 run manifest、latest、review 状态和 archive 回执 | 保留，程序据此定位证据和恢复复盘 |
| 已成功归档的历史 raw、drafts、附件及 legacy 原件副本 | 核对归档与使用关系后移除；读取时直接访问 S3 |
| 收藏平台副本、检索索引和视图 | 默认不保存；查询在内存处理，用户显式要求导出时才写文件 |
| 未成功归档的文件、未结束的 `.incomplete`、待聊提要及尚未发布的收藏增量 | 保留；结束或归档后再判断，目录名和文件年龄不作为删除依据 |
| 旧目录及本机迁移备份 | 已核对的重复内容按迁移收尾处理；未归档原件保留，独立备份另行安排 |

日证据的清理范围须匹配 `archive.json` 中实际成功的 run 和 supplements，并确认可读取；未列入回执的批次单独判断。`archive_daily.py` 在回执持久化后核对原 manifest、对象清单及本地原件，再释放已归档文件；重试也会清理已有成功回执对应的残留文件。变更过的文件、上传失败的输入及 `--source-root` 历史迁移原件保留。归档在成稿后重试成功时，运行 `uv run scripts/migrate_s3_references.py --apply` 将已有正文和来源一并切换到 S3，再执行日志校验和 `wiki-index ensure`。收藏以发布清单中的固定版本为准。旧 evidence 还保存冻结事务，保持原路径直到正常 seal；不能整目录清空。不要直接操作 RustFS 内部卷来清理对象。

## 运维与恢复边界

`systemctl --user status lifekernel-rustfs.service` 查看进程。`verify_local.py` 默认只验证历史版本、immutable 写入和失败下载，不操作 systemd；可用 `--config <配置路径>` 选择 S3 服务。需要验证本机重启后的持久性时，先确认没有同步、采集或上传任务，再显式传入 `--restart-local-service`；脚本会核对当前用户的固定服务、loopback endpoint、监听地址和凭据文件，拒绝对外部 S3 配置触发本机重启。验证对象使用独立随机前缀，结束时清理其自身版本。

暂停服务可执行 `systemctl --user disable --now lifekernel-rustfs.service`，数据和凭据保留。Git 保存正式正文与轻元数据，RustFS 保存原件；独立设备备份尚未落实，同盘副本不能应对硬盘损坏。
