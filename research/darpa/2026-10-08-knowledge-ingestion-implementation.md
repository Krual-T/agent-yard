# DARPA 交付包接入知识库：开发记录

2026-10-08，按汤少坤“开始帮我开发，在开发机上开发”的要求，在开发机完成命令行入口和后端接入。数据准备人员尚未交付正式材料；当前验收对象是协议处理行为及真实依赖链路，实际材料兼容性和召回质量留待正式包验收。

## 代码位置

- 开发机：`fayu-dev-tsk`，用户 `tsk`。
- 独立工作树：`/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/darpa-delivery-ingestion`。
- 分支：`codex/darpa-delivery-ingestion`，基线 `71f1416`。
- 本地提交：`6ed7d3772d8cb8f610eb7df13c7e857d7f3e3463`（`feat(knowledge): ingest DARPA delivery packages into knowledge base`），24 个文件，未推送。
- 操作说明：上述工作树内 `docs/darpa-delivery-ingestion.md`。
- 原交付协议：[准备模板 README](delivery-contract-v1/template/README.md)、[后端接入约定](2026-09-30-delivery-spec.md)，此次没有改变准备方协议。

工作树共用原项目 `.venv`。测试结束后已用离线 editable 安装恢复其 `app` 映射到原后端，确认两处 Git 工作树均干净，且新工作树中的 CLI `--help` 正常。后续在新工作树使用 `uv run --no-sync`，避免自动同步改动共享环境的包路径。

## 已实现的行为

CLI 的 `check / plan / import / process / status` 覆盖 ZIP 或目录校验、目标知识库差异预演、确认接收、逐材料处理及重试。直接复用现有解析、切分、embedding、Elasticsearch 索引和后处理服务，无需另外启动 Celery worker。

接收时保留交付 UUID 和原件，文档及 chunk 携带 `document_type / program_nids / notice_ids`。项目 ID 保持十进制文本；公告 ID 保留 `sam:`、`sbir_topic:` 完整前缀。归属只取材料直接关系，不把公告的全部项目扩散给每份附件。现有搜索接口和 Agent 工具支持项目、公告范围，在召回前过滤，同时指定时取交集，显式空数组不返回命中。

新增 `knowledge_delivery_imports` 表保存目标知识库、接收任务、版本和累计清单，迁移为 `20261008_0048`。同一任务重复提交可复用原件；同 UUID 内容变化拒绝覆盖。三张关系表按当前完整集合同步，预演给出增删，主记录和原件不因缺行删除。关系更正会更新索引，纯关系变化不重新 embedding；必需归属撤回后禁用检索。保留历史问题，不把清单省略误判为已解决。

同一知识库的导入、处理使用数据库锁串行。单份失败记录原因后继续其余材料，可指定 UUID 重试。上传失败和明确事务拒绝清理本次未绑定原件；进程中断或提交结果未知时保留对象供后续核查，避免误删已提交原件。完整增量采集、自动更新和网页入口未纳入本次实现。

## 使用入口

在开发机工作树执行：

```bash
uv run --no-sync python -m app.modules.knowledge.ingestion --help
uv run --no-sync python -m app.modules.knowledge.ingestion check /absolute/path/delivery.zip
uv run --no-sync python -m app.modules.knowledge.ingestion plan /absolute/path/delivery.zip \
  --knowledge-base-id <UUID> --name darpa-materials --actor-user-id <ID>
uv run --no-sync python -m app.modules.knowledge.ingestion import /absolute/path/delivery.zip \
  --knowledge-base-id <UUID> --name darpa-materials --actor-user-id <ID>
```

`check` 离线执行；后续命令需要已迁移数据库、永久文档知识库和有效超级管理员。全局 `--env-file` 应放在子命令前。非交互导入要求 `--yes --expected-revision <plan返回值>`；`--accept-only` 可先接收后处理。使用同一 `--name` 续交，失败后运行 `process`，可重复传 `--document-id` 指定材料。模型和存储凭据只从既有配置加载，不写入命令参数或清单。

## 验证证据

测试使用实际文件、testcontainers PostgreSQL/Elasticsearch 和真实模型调用，没有 mock/fake。已完成独立代码审阅并修复单文件失败中断、上传失败清理、软删除历史引用和最终来源 URL 长度检查。

- 包校验：73 项通过，含 10,001 个附件。
- 范围检索：29 项新测试，另有直接消费者回归。
- PostgreSQL 接收：18 项，覆盖权限、事务、重复提交、关系变化、缺行保护和失败恢复等。
- 外部端到端：2 项通过，111.48 秒；包含真实 embedding、材料失败后恢复重试以及 CLI 的 plan/import/process/status。
- 最终提交门禁 `quality_gate.py commit --staged`：治理自测 14 项通过；unit/contract 为 705 passed、3 skipped、6 deselected，耗时 300.18 秒。日志为工作树 `.test-impact/commit-gate-final.log`。
- 全套非 external 回归按失败位置修复续跑：首批失败前 153 passed、2 skipped；第二批失败前 65 passed；最后一批 72 passed，耗时 522.57 秒，日志为 `.test-impact/final-pytest.log`。首个失败是关系撤回测试输入不满足正式材料归属要求，改为历史保护边界输入后通过；第二个失败是旧表清单预期，已同步并将新表纳入字段、约束、索引与 ORM 一致性校验。尚未执行的 unit/contract 由最终提交门禁覆盖，所需非 external 范围已完成。

各批次有重叠，不将数量直接相加当作独立测试总数。全套回归按失败位置修复并续跑；历史保护测试的空主清单用于边界验证，不改变正式交付的累计主清单要求。

## 正式接收前仍需完成

代码未推送、未部署，业务数据库未执行迁移，也未导入正式材料。正式包到达后，确认目标知识库和配置，部署本次代码及迁移，运行预演并确认关系差异，再完成全量处理和实际检索验收。材料完整性、全部格式兼容性及实际召回质量不能由当前测试外推。
