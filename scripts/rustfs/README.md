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

本机 RustFS 保存个人记忆快照、收藏，以及 Wiki 正文直接引用的少数精读原件与核心证据。远端项目资产留在对应服务器或业务存储；一次性截图、诊断 JSON 和临时文件验收后清理。新的个人日快照归档优先按日聚合或打包。数据准入见[数据放置与 Git 策略](../../wiki/decisions/lifekernel-data-placement.md#rustfs-与任务暂存)。

已归档原件、运行记录和收藏直接通过 S3 读取，默认不在仓库保留副本或磁盘索引。收藏程序位于 `scripts/favorites/`。本地已撤销 `data/daily_log/` 与 `data/favorites/`。RustFS 的持久卷在上方固定目录。S3 对象 key 的 `data/...` 是存储命名，与本地是否存在同名文件无关。

新周期只写 `data/daily_log/YYYY/MM/DD/summary.md`（日摘要）及 `data/weekly_review/YYYY/YYYY-Www/`（周简报和通知回执）。日采集材料只在私有临时目录使用，运行结束清理，不上传零散原件。正式周复盘本人收尾后写 Wiki。见[周复盘流程](../../.agents/skills/memory-pack/periodic-review/references/instance-automation.md)。

Wiki 正文和 `sources[].resource` 对同一原件使用相同的 `s3://lifekernel/<key>`；需要固定历史版本时保留 `?versionId=...`。路径中的空格、`#`、`?` 等用 URI 编码，工具返回的地址可以直接复用。Wiki 页面之间继续使用相对链接。凭据与 endpoint 从本机配置读取，Wiki 不保存密码或短期签名链接，也不依赖额外的本机网页入口。

| 用途 | 读取 | 更新 |
| --- | --- | --- |
| 收藏检索 | `node scripts/favorites/sync.mjs query '关键词'`；`list` 列举、`status` 查看覆盖，均在内存处理已发布版本 | `node scripts/favorites/sync.mjs update <增量目录>`；平台文件先上传、版本清单最后发布 |
| 个人日复盘 | `uv run .agents/skills/memory-pack/periodic-review/scripts/daily_review.py plan` 查看最近闭合日；`show --date YYYY-MM-DD` 返回 Wiki 文档或历史证据入口 | 新复盘用 `ready --date D --document PATH` 保存 Wiki 草稿指针，正文在 Git；历史证据仍先 seal、archive，再用不带 document 的 ready 上传 brief |
| Wiki 引用的日证据、旧周报原件 | `uv run scripts/object_store.py read 's3://lifekernel/<key>'`，直接输出对象字节 | sealed 日证据和 legacy 原件按不可变 key 保存；补采另建 run |
| 精读原件与核心证据 | 已归档对象用 `read`；其余材料按 Wiki 记录的位置读取 | 为 Wiki 正文直接引用所需的少数原件和证据上传到 `data/wiki/<主题>/`，保存返回的版本 URI |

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
node scripts/favorites/sync.mjs query 'PDF'
```

原件接收按 [Using Wiki ingest](../../.agents/skills/memory-pack/using-wiki/SKILL.md#接收材料ingest) 查重与分流，暂存使用 `tmp/ingest/<材料>/`。上传时添加 `--immutable`，按返回版本 `get` 到另一个临时文件后用 `cmp` 与原件核对；正文和导航验证、提交成功后再清理这次暂存。失败保留原件、草稿和回执。

`put` 返回版本 URI；`--immutable` 只接受新对象或与现存对象字节一致的重试。`read` 直接输出、不创建文件；`stat` 检查指定对象或版本的大小。只有用户需要本地文件，或 PDF/Office 工具必须接受文件路径时才使用 `get`，临时转换结束后清理该文件。`get` 下载成功后替换目标，失败保留原文件；`restore` 是显式导出整批对象的工具，不用于日常读取。完整 run 导出须额外按原 sealed manifest 核验。

周期复盘按实例需要使用这些存取命令；来源已有可读入口时可直接引用，无需先归档。保留原件时，核实远端内容可回读后再按实例规则清理临时副本，上传命令成功不代表整个工作目录都可删除。存储失败需如实报告，不作为空来源或重采历史的依据。

以下归档契约仅用于回查既有封存报告，不是新的定时日摘要流程。旧流程只上传 facts、review 或 latest 实际引用的 sealed run；此前一次性迁移补存了 11 个旧 sealed run，范围见[实施记录](../../wiki/projects/lifekernel/evidence-storage.md#本地副本与后续使用)。旧正文和 S3 对象地址保留原样。收藏的版本发布、离线使用与故障恢复见[收藏说明](../favorites/README.md)。

## 本地工作材料与清理

新的 Wiki 复盘直接在 `wiki/journal/.../review.md` 保存来源、分析与本人补充。`ready --document PATH` 仅将文档指针、阅读范围和待聊状态写入既有 S3 review manifest；无需原始证据 run 或临时 brief。明确收尾后 finish、整理同页并 publish；正文继续保留于 Wiki 与 Git，不作为临时稿清理。下方 seal、archive 和 brief 生命周期用于历史封存报告。

日证据使用以下位置。运行清单和状态均不进入 Git，也不留常驻本地副本。

```text
本地工作树/
├── wiki/journal/days/YYYY/MM/DD/
│   ├── facts.md
│   ├── analysis.md
│   ├── reflection.md             # 历史封存报告的本人补充
│   └── review.md                 # 新 Wiki 复盘：草稿、分析和本人补充在同页接续
└── tmp/periodic-review/daily_log/YYYY/MM/DD/
    ├── runs/                    # 采集、提取与上传前暂存
    ├── supplements/             # 新增补充原件暂存
    └── review/brief.md           # ready 上传成功后清理

主工作区/tmp/periodic-review/locks/  # 本机跨工作树共用的日锁

s3://lifekernel/data/daily_log/YYYY/MM/DD/
├── runs/<run_id>/               # 原件、提取稿及不可变 manifest.json
├── supplements/                # 日根补充原件
├── latest.json
├── archive.json
└── review/
    ├── manifest.json            # 可更新状态、Wiki文档或历史证据指针、通知回执
    └── brief.md                 # 历史待聊提要，completed 后删除当前版本
```

流程按 `seal → archive → 重新取得 S3 runtime → 写 tmp brief → ready → notify` 执行。`archive_daily.py` 上传被引用的 sealed run、清单和归档回执，核验回执与远端对象后，连同本地 manifest 一并清理已成功上传的工作文件。`collect_day.py --date D --resume-only` 再返回可用的 S3 来源；不要继续使用归档前已失效的本地路径。正式 `wiki/journal/` 的 `ready` 要求证据 run 已归档，未归档时报错，调用者先完成 `archive_daily.py D`，不能把 `ready` 当作自动归档入口。

`ready` 上传提要、持久化 review 状态并清理本地临时稿，之后才允许 `notify`。本人给出实质补充即更新 Wiki 中的 draft `reflection.md`；只有本人明确收尾才调用 `finish`，生成 facts/analysis 并 finalize。完成状态写入 S3 后清除远端 brief 的当前版本及其状态指针；桶的历史版本不在此步骤批量清除。跨对话用 `plan/show` 读 S3 状态和 Wiki reflection，无须本地 `dialogue.md`。

日状态更新使用主工作区 `tmp/periodic-review/locks/` 下的日锁，同机工作树共用；此锁不提供多设备并发协调。上传、核验或状态持久化失败时保留 `tmp` 现场并报告，不能将失败标记成成功或提前清理。

周、月、年聚合输入暂存 `tmp/periodic-review/aggregation/<period>/<period_id>/<run_id>/inputs.json`，不归档到 S3、不维护聚合 latest 指针。finalize 使用 `--inputs <runtime.manifest>` 指定本次 prepare 返回的准确文件；校验成功后只清理本次 inputs 和空目录，保留其他准备结果。

清理以具体文件及其归档状态为单位，不能删除整棵 `data/`，也不能把 Git 忽略等同于已经上传。

| 本地内容 | 处理方式 |
| --- | --- |
| 程序、README、Wiki review/facts/analysis/reflection | 保留并按各自规则进入 Git |
| run manifest、latest、review 状态和 archive 回执 | 持久化到 S3；核验成功后删除本地暂存，不进入 Git |
| 已成功归档的 raw、drafts、附件、补充材料及 legacy 原件副本 | 核对归档与使用关系后移除；读取时直接访问 S3 |
| 收藏平台副本、检索索引和视图 | 默认不保存；查询在内存处理，用户显式要求导出时才写文件 |
| 待聊提要 | `ready` 上传到 S3 并清本地 tmp；`completed` 后删除远端当前版本 |
| 未成功归档的文件、未结束的 `.incomplete` 及尚未发布的收藏增量 | 在 tmp 保留现场；成功后再清理，目录名和文件年龄不作为删除依据 |
| 旧目录及本机迁移备份 | 已核对的重复内容按迁移收尾处理；未归档原件保留，独立备份另行安排 |

日证据的清理范围须匹配 S3 `archive.json` 中实际成功的 run 和 supplements，并确认可读取；未列入回执的批次单独判断。重试也会清理已有成功回执对应的残留文件。变更过的文件、上传失败的输入及 `--source-root` 历史迁移原件保留。归档在成稿后重试成功时，运行 `uv run scripts/migrate_s3_references.py --apply` 将已有正文和来源一并切换到 S3，再执行日志校验和 `wiki-index ensure`。收藏以发布清单中的固定版本为准。

旧 prepared 迁入 tmp 时，保留一次性原路径链接，使冻结原文、路径和字节预算仍可正常恢复；不得为了搬家改写已冻结计划或 sealed manifest。正常 seal 后清除迁移链接，再按上面的归档流程处理。不要直接操作 RustFS 内部卷来清理对象。

Codex 排除名单现在由复盘 Skill 的 `sources/codex/excluded-threads.json` 维护。`feishu/logs/evidence/excluded-threads.json` 保留为迁移副本，`feishu/logs/` 还可能有指向 tmp 的旧 prepared 和 backfills 恢复链接；正式报告在 `wiki/journal/`。旧网页与已确认的副本已移入回收站，具体恢复位置见[实施记录](../../wiki/projects/lifekernel/evidence-storage.md#本地副本与后续使用)。不要直接整目录删除尚有用途的副本和恢复链接。

## 运维与恢复边界

`systemctl --user status lifekernel-rustfs.service` 查看进程。`verify_local.py` 默认只验证历史版本、immutable 写入和失败下载，不操作 systemd；可用 `--config <配置路径>` 选择 S3 服务。需要验证本机重启后的持久性时，先确认没有同步、采集或上传任务，再显式传入 `--restart-local-service`；脚本会核对当前用户的固定服务、loopback endpoint、监听地址和凭据文件，拒绝对外部 S3 配置触发本机重启。验证对象使用独立随机前缀，结束时清理其自身版本。

暂停服务可执行 `systemctl --user disable --now lifekernel-rustfs.service`，数据和凭据保留。Git 保存 Wiki 正文、程序与配置，RustFS 保存原件和运行记录；独立设备备份尚未落实，同盘副本不能应对硬盘损坏。
