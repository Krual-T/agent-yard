---
type: Research Record
title: "DARPA 交付包接入知识库：开发记录"
description: "研究记录：DARPA 交付包接入知识库：开发记录；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-knowledge-ingestion-implementation.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# DARPA 交付包接入知识库：开发记录

2026-10-08，按汤少坤“开始帮我开发，在开发机上开发”的要求，在开发机完成命令行入口和后端接入。数据准备人员尚未交付正式材料；当前验收对象是协议处理行为及真实依赖链路，实际材料兼容性和召回质量留待正式包验收。

## 代码位置

- 开发机：`fayu-dev-tsk`，用户 `tsk`。
- 独立工作树：`/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/darpa-delivery-ingestion`。
- 分支：`codex/darpa-delivery-ingestion`，基线 `71f1416`。
- 初次实现提交：`6ed7d3772d8cb8f610eb7df13c7e857d7f3e3463`；完整包一次性导入改造提交：`4b3aa033444ef8af18fc0fe9055a052b6e1987b7`，已验证并在开发机本地提交，未推送。
- 统一默认配置、父子分段修复与0048迁移提交：`1998a7bc7c1b6621d848a21cbf909e6572ab90d9`，开发机工作树干净，未推送或部署。
- 创建时复制、整库共用配置提交：`edc2b7b98d7eb39aca85ee82971bb2bd258519f6`（2026-10-09），后端工作树干净，未推送或部署。
- 操作说明：上述工作树内 `docs/darpa-delivery-ingestion.md`。
- 原交付协议：[准备模板 README](s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa)、[后端接入约定](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)，此次没有改变准备方协议。

工作树共用原项目 `.venv`。其 editable `app` 映射应保持指向原后端。在新工作树使用 `uv run --no-sync`；包含再次调用 uv 的测试还需 `UV_NO_SYNC=1`，使子进程沿用相同环境。临时文件使用工作树 `.test-impact/tmp`。

## 已实现的行为

CLI 的 `check / plan / import / process / status` 覆盖 ZIP 或目录校验、目标知识库差异预演、确认接收、逐材料处理及重试。直接复用现有解析、切分、embedding、Elasticsearch 索引和后处理服务，无需另外启动 Celery worker。

接收时保留交付 UUID 和原件，文档及 chunk 携带 `document_type / program_nids / notice_ids`。项目 ID 保持十进制文本；公告 ID 保留 `sam:`、`sbir_topic:` 完整前缀。归属只取材料直接关系，不把公告的全部项目扩散给每份附件。现有搜索接口和 Agent 工具支持项目、公告范围，在召回前过滤，同时指定时取交集，显式空数组不返回命中。

一次性导入使用已有资源、文档、chunk 和审计表。完整交付包中的清单、关系原表和问题记录由压缩包保留；文档 metadata 保存导入名称、来源和直接归属，处理时读取所属知识库保存的配置。同一知识库和导入名称的重复提交要求 UUID 集合、原件、标题、文件名、来源及归属一致，符合条件时复用已有材料，冲突拒绝覆盖。每次提供全部原件，空包与缺失原件拒收。

同日只读检查原后端 `.env` 指向的业务库：`knowledge_delivery_imports` 不存在，Alembic 为 `20260923_0047`。该表的模型、注册和未应用迁移已从开发分支移除，未对业务库执行 DROP，也没有删除业务数据。提交历史保留了被移除代码。

同一知识库的导入、处理使用数据库锁串行。单份失败记录原因后继续其余材料，可指定 UUID 重试。上传失败或事务明确被拒绝时，清理本次未绑定的原件；进程中断或提交结果未知时保留对象供后续核查，避免误删已提交原件。完整增量采集、自动更新和网页入口未纳入本次实现。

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

`check` 离线执行；后续命令需要已有知识库数据库结构、永久文档知识库和有效超级管理员，目标库 Wiki 关闭。全局 `--env-file` 应放在子命令前。非交互导入使用 `--yes`；`--accept-only` 可先接收后处理。使用同一 `--name` 查询和重试，失败后运行 `process`，可重复传 `--document-id` 指定材料。模型和存储凭据只从既有配置加载，不写入命令参数或清单。

## 统一默认配置与前端改造

本人已批准[完整配置](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md)，知识库名称为“DARPA 项目与公告知识库”，不做Agent绑定。2026-10-09进一步明确创建时复制默认配置，暂不提供处理配置修改API或单文档覆盖。后端采用已有Pydantic配置类型和 `management/knowledgebase_config.py` 默认实例，创建时深复制、填入应用模型角色并校验；文档摘要由保存的 `indexing_strategy.summary_enabled` 控制。前端处理配置只读，名称和说明可以编辑。

2026-10-09实现：创建请求为名称／类型／说明，更新请求为名称／说明；文档创建、上传、CLI、处理函数和任务payload仅传材料标识及业务所需信息。解析器按库中格式规则选择，后处理读取库中摘要开关。`summary_enabled` 使用既有JSON配置，未新增表或列、未修改数据库。前端提交 `bc5d9db4748211f6bbdf4205a521b7cf64898215` 与文案提交 `b0e207f`，TypeScript通过，目标ESLint无错误、5条原有警告。后端提交 `edc2b7b98d7eb39aca85ee82971bb2bd258519f6`，提交门禁735 passed、3 skipped、6 deselected；日志 `.test-impact/simple-config-gate.log`。

本次完整回归接续完成：首批277 passed、26 skipped，在Wiki恢复测试的PostgreSQL连接准备阶段超时，未执行业务断言；从该项继续执行，672 passed、1 skipped、303 deselected，耗时113秒，该项重试通过且未改代码。两批按收集顺序覆盖976个用例，最终949 passed、27 skipped；日志 `.test-impact/simple-config-full.log`、`.test-impact/simple-config-resume.log`。跳过原因包括可选解析依赖、Paddle/VLM/embedding/rerank及Wiki外部配置未加载，不计为通过；完整包真实embedding和CLI集成用例在首批执行通过。真实PNG→Paddle→关键词检索与PDF→Paddle→摘要开关专项另有2 passed，耗时127.79秒，日志 `.test-impact/simple-config-live.log`。专项与全套有重叠，不累加为独立用例总数；正式材料质量尚未验收。

已修复父子分段预览与正式处理不一致、显式零重叠失效、父段预算受普通分段或子段token预算影响、公开解析器允许名单与实际registry不一致。视觉模型唯一来源为 `image_processing_config.model_id`；0048迁移仅移除旧的 `vlm_config.model_id`，回退可从唯一来源恢复，未改已应用的0047历史。图片增强与Paddle重复OCR保持。

前端工作树 `/home/tsk/projects/darpa-kb-config-frontend`、分支 `codex/knowledgebase-config`：配置界面与请求类型提交 `06a4b95919301e955ca8e8af04ac24a39a9555da`；现有预算反演页面的非法共享导出阻断Next构建，已将Phase/PHASE_ORDER移到既有数据模块，独立提交 `5b9c9873e7659c1de91287142575b4aa12f172f9`。TypeScript通过，ESLint零错误、5条原有警告，完整生产build退出0并生成56/56页面。未推送、未部署。

后端本轮最终提交门禁：733 passed、3 skipped、6 deselected，日志 `.test-impact/config-commit-gate-final.log`；governance由该门禁执行。完整回归首次在禁止字段错误的顺序断言失败，API实际返回422且拒绝变更，修正断言后从配置拒绝测试组续跑。真实PNG→Paddle→关键词检索及VLM图片文字/描述测试通过；摘要测试发现其配置读取仍依赖旧环境变量，已改用正式 `load_settings()` 配置，并保留测试ES隔离。

完整回归范围已接续完成：首批196 passed、13 skipped，日志 `.test-impact/config-full-tests.log`；修正断言后续跑85 passed、13 skipped，包含配置API、0045升级与0048回退/再升级、检索、任务与Wiki相关集成，日志 `.test-impact/config-full-resume.log`。该批次最后一项worker子进程已打印配置断言成功，但退出超时30秒；未改业务或测试代码，单独续跑该项及剩余系统测试10 passed，日志 `.test-impact/config-full-final.log`（worker复跑7.03秒，整批26.55秒）。其余unit/contract由最终提交门禁覆盖，不重复运行。跳过项包含缺少真实rerank、embedding、Wiki等配置；已单独验证的真实embedding/Paddle/VLM/摘要见各专项记录。批次有重叠，不将数量相加声称独立测试总数。

真实服务专项最终通过：VLM图片文字/描述与PNG上传解析检索2项通过；PDF→Paddle→摘要开关与摘要/问题索引2项通过，后两项日志 `.test-impact/config-live-summary-final.log`，耗时108.96秒。第一次摘要执行因旧配置入口跳过，之后一次执行遇到测试配置SecretStr构造错误，修正并重新校验配置后2项通过；这些中间跳过和失败不计为成功。专项验证不代表正式材料质量验收。

开发业务库已明确检查environment=development、原revision=0047，执行0048后回读revision一致。通过正式知识库创建服务创建永久document库：名称“DARPA 项目与公告知识库”，UUID `3b310c70-d348-4d11-ad19-830b988f7004`，创建者开发管理员id=1，说明“收录 DARPA 项目介绍、公告正文及关联附件，支持按项目和公告范围检索。”回读全部知识库配置并通过Pydantic验证，父4096/子1024、父重叠200、三组解析规则、向量/关键词/图片增强开启、英文描述及关闭项均与批准值一致。摘要默认开启。未绑定Agent、未导入材料；代码尚未推送或部署，数据库创建与代码发布是不同状态。

## 一次性导入改造验证

已完成独立源码审阅，确认身份隔离、包完整性校验、失败恢复与检索范围过滤仍存在，当前未发现可确认的新增缺陷。表移除、CLI 帮助、文档和行为登记已核对。

- 导入专项：76 passed，含真实 PostgreSQL、Elasticsearch、embedding 和 CLI 流程；日志 `.test-impact/once-ingestion-final.log`。
- 提交门禁：治理自测 14 passed；unit/contract 为 704 passed、3 skipped、6 deselected；日志 `.test-impact/once-commit-gate.log`。
- 全套首批：274 passed、24 skipped，随后 Wiki 集成测试在建立 PostgreSQL 连接时超时，尚未进入业务断言；日志 `.test-impact/once-full-tests.log`。该失败项未改业务代码，单独重跑 1 passed；日志 `.test-impact/once-wiki-retry.log`。
- 收集顺序中剩余全部非 unit/contract 用例续跑：12 passed、2 skipped；日志 `.test-impact/once-full-remaining.log`。unit/contract 由上述门禁覆盖。续跑时有两项因缺少完整 Wiki 模型配置而跳过，对应真实 Wiki 行为未验证；其他既有 external 跳过和排除同样不算通过。各批次与专项、门禁存在重叠，不累加成独立测试总数。

## 初次实现的验证证据

测试使用实际文件、testcontainers PostgreSQL/Elasticsearch 和真实模型调用，没有 mock/fake。已完成独立代码审阅并修复单文件失败中断、上传失败清理、软删除历史引用和最终来源 URL 长度检查。

- 包校验：73 项通过，含 10,001 个附件。
- 范围检索：29 项新测试，另有直接消费者回归。
- PostgreSQL 接收：18 项，覆盖权限、事务、重复提交、关系变化、缺行保护和失败恢复等。
- 外部端到端：2 项通过，111.48 秒；包含真实 embedding、材料失败后恢复重试以及 CLI 的 plan/import/process/status。
- 最终提交门禁 `quality_gate.py commit --staged`：治理自测 14 项通过；unit/contract 为 705 passed、3 skipped、6 deselected，耗时 300.18 秒。日志为工作树 `.test-impact/commit-gate-final.log`。
- 全套非 external 回归按失败位置修复续跑：首批失败前 153 passed、2 skipped；第二批失败前 65 passed；最后一批 72 passed，耗时 522.57 秒，日志为 `.test-impact/final-pytest.log`。首个失败是关系撤回测试输入不满足正式材料归属要求，改为历史保护边界输入后通过；第二个失败是旧表清单预期，已同步并将新表纳入字段、约束、索引与 ORM 一致性校验。尚未执行的 unit/contract 由最终提交门禁覆盖，所需非 external 范围已完成。

这些数量对应初次实现，各批次有重叠，不相加当作独立测试总数；不能代替一次性导入改造后的验证结果。

## 正式接收前仍需完成

代码未推送、未部署，也未导入正式材料。用户已批准统一配置和创建知识库，决定记录见[配置说明](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md)。正式包到达后，在已配置的目标环境运行完整包预演，完成全量处理和实际检索验收。材料完整性、全部格式兼容性及实际召回质量不能由当前测试外推。
