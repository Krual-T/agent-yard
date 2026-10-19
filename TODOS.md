# LifeKernel 待办

- [ ] **Wiki 更新后的索引同步 Hook**（2026-10-19 记录）

  仅使用 `PostToolUse`，在 LifeKernel 工作树的 `apply_patch`、`Bash` 工具完成后检查实际 Wiki 状态，需要时直接同步导航、校验格式并更新检索索引。复用现有 `wiki-index`、`wiki-retrieval` 能力；已有 `add` / `remove` 的导航结果按实际内容复用。无需其他生命周期 Hook 或待同步标记。

  已实现并合入 `main`：`wiki-index ensure`、项目 Hook 和操作规则替换；40 项测试通过，配置已由 Codex 确认为启用且受信任。覆盖并发修改、无变化不重写、有限重试及失败反馈；Hook 不执行 commit。本轮已打开的 App 会话未加载新 Hook，尚待重新加载会话后完成真实工具事件验收，因此暂不勾选完成，当前会话使用显式 `ensure`。

  背景：[Codex Hooks 调研](wiki/research/codex-hooks/2026-10-18/调研报告.md)；[本次讨论](conversation://codex/01a14e53-0ae2-7dd2-a1c7-f6150f53e4de)。

  2026-10-19 按本人要求将[触发、模型反馈与规则迁移设计](wiki/research/codex-hooks/wiki-index-sync-design.md)收敛为单一 `PostToolUse` 并实现；当前部署状态见 [Wiki 运行层记录](wiki/projects/lifekernel-wiki-retrieval-runtime.md)。

- [ ] **Wiki 记忆归并与对象存储接入**（2026-10-19 记录）

  目标分工已明确：飞书正式日志、复盘、人物知识和研究正文归并到 Wiki；有用的采集原文、被采用的提取稿和附件、研究原始资料及实验数据，以及 `data/` 业务数据进入 S3 兼容对象存储。旧周报证据放在 `data/legacy/weekly_log/`，研究依据由 Wiki 引用并按 `data/wiki/<主题>/` 组织。收藏按平台组织，不加日期层；现有增量先合并。按实际用途筛选 `improvements/`、回补与中间材料，剔除可重建展示和无独有价值的重复内容。活跃代码、账号配置、轻量运行清单、复盘进度和通知回执继续由所属模块维护，保持知识正文只有一份。

  已选择并在个人 ThinkPad 部署 RustFS 1.0.3，管理与 S3 接口仅监听本机，独立备份设备尚待落实。Wiki 的重要事实与判断保留可追溯来源，区分本人陈述、工具证据和助手推断。

  采用的日报证据复用现有 `run_id` 和采集来源信息，Wiki 正文与来源统一用 S3 URI，原件直接读取，不保留常驻缓存。采集完整度与归档结果分别记录，选定材料全部上传成功后再发布归档清单并释放核验过的工作原件；失败时保留本地材料。本人复盘补充归 Wiki，同步调整原 review 引用与发布校验，保持此前采集批次不变。

  已用 2026-10-17 的真实 run 完成上传、空缓存恢复、完整原清单核验及来源定位，并验证服务重启、历史版本与失败恢复。正式报告的生成、聚合、引用、校验和自动化入口已同步迁移。

  背景：[数据放置与 Git 策略](wiki/decisions/lifekernel-data-placement.md)；[MinIO 官方仓库](https://github.com/minio/minio)；[本次讨论与本地待办要求](conversation://codex/01a14fec-38ae-7a52-b97c-f9382b450ae6)。

  2026-10-19 已完成研究正文 126 篇（包含两篇带原有修改的蓝藻文稿）、正式报告及 16 篇个人复盘归 Wiki；5 批收藏合并为 708 条。有效日证据与 legacy 旧周报进入 RustFS，日报与收藏已改为直接读取对象，收藏索引在内存构建。已核对并清理归档原件及重复副本，历史副本进入回收站；本地 `data/` 约 25 MiB，保留轻量清单、状态和未归档材料。尚余研究原件和人物知识的归并、历史实验材料筛选，以及独立设备备份，因此总待办继续保持未完成。[续存入口](wiki/projects/lifekernel-evidence-storage.md)
