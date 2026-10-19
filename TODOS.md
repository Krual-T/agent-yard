# LifeKernel 待办

- [ ] **Wiki 更新后的索引同步 Hook**（2026-10-19 记录）

  仅使用 `PostToolUse`，在 LifeKernel 工作树的 `apply_patch`、`Bash` 工具完成后检查实际 Wiki 状态，需要时直接同步导航、校验格式并更新检索索引。复用现有 `wiki-index`、`wiki-retrieval` 能力；已有 `add` / `remove` 的导航结果按实际内容复用。无需其他生命周期 Hook 或待同步标记。

  已实现并合入 `main`：`wiki-index ensure`、项目 Hook 和操作规则替换；40 项测试通过，配置已由 Codex 确认为启用且受信任。覆盖并发修改、无变化不重写、有限重试及失败反馈；Hook 不执行 commit。本轮已打开的 App 会话未加载新 Hook，尚待重新加载会话后完成真实工具事件验收，因此暂不勾选完成，当前会话使用显式 `ensure`。

  背景：[Codex Hooks 调研](wiki/research/codex-hooks/2026-10-18/调研报告.md)；[本次讨论](conversation://codex/01a14e53-0ae2-7dd2-a1c7-f6150f53e4de)。

  2026-10-19 按本人要求将[触发、模型反馈与规则迁移设计](wiki/research/codex-hooks/wiki-index-sync-design.md)收敛为单一 `PostToolUse` 并实现；当前部署状态见 [Wiki 运行层记录](wiki/projects/lifekernel-wiki-retrieval-runtime.md)。

- [ ] **Wiki 记忆归并与对象存储接入**（2026-10-19 记录）

  目标分工已明确：飞书正式日志、复盘、人物知识和研究正文归并到 Wiki；有用的采集原文、被采用的提取稿和附件、研究原始资料及实验数据，以及 `data/` 业务数据进入 S3 兼容对象存储。旧周报证据放在 `data/legacy/weekly_log/`，研究依据由 Wiki 引用并按 `data/wiki/<主题>/` 组织。收藏按平台组织，不加日期层；现有增量先合并。按实际用途筛选 `improvements/`、回补与中间材料，剔除可重建展示和无独有价值的重复内容。活跃代码、账号配置、轻量运行清单、复盘进度和通知回执继续由所属模块维护，保持知识正文只有一份。

  先完成存储产品、部署位置、私有访问与独立备份方案的选择。讨论中的 MinIO 需要重新选型：社区仓库已归档且声明不再维护，不能直接作为新增长期存储的默认选择。Wiki 的重要事实与判断保留可追溯来源，区分本人陈述、工具证据和助手推断。

  采用的日报证据复用现有 `run_id` 和采集来源信息，引用固定对象路径或版本；临时签名链接按访问需要生成。采集完整度与归档结果分别记录，选定材料全部上传成功后再发布归档清单；失败时保留本地材料。本人复盘补充归 Wiki，同步调整原 review 引用与发布校验，保持此前采集批次不变。

  先选一个已收尾日期，验证“上传 → 从空缓存取回 → 沿 Wiki 引用定位材料 → 恢复当日事实依据”，以及上传失败后的恢复。走通后再迁移历史证据，并同步调整生成、聚合、引用和校验入口。当前状态：已完成首轮选型与目录盘点，本人已选定先试用 RustFS，正分析纳入内容，尚未实施小样验证。

  背景：[数据放置与 Git 策略](wiki/decisions/lifekernel-data-placement.md)；[MinIO 官方仓库](https://github.com/minio/minio)；[本次讨论与本地待办要求](conversation://codex/01a14fec-38ae-7a52-b97c-f9382b450ae6)。

  2026-10-19 已完成[首轮技术选型与目录盘点](wiki/research/lifekernel-object-storage/2026-10-19/调研报告.md)，并按本人授权将 124 篇研究正文迁入 Wiki、旧周报证据移入 `data/legacy/weekly_log/`，同步引用与后续研究落盘规则。两篇已有未提交修改的蓝藻文稿暂留原处。正式日志与复盘归并、收藏合并及 RustFS 接入仍未实施；下一步对象存储小样仍建议已收尾的 2026-10-17。SeaweedFS 保留为备选，独立备份设备尚待落实。[续存入口](wiki/projects/lifekernel-evidence-storage.md)
