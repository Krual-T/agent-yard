---
type: Research Record
title: "范浩良 DARPA 交付包检查"
description: "研究记录：范浩良 DARPA 交付包检查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-10-delivery-package-audit.md"
    author: project:lifekernel
  - id: local-archive-cleanup
    resource: conversation://codex/01a16375-6c58-7563-ac44-f7b5e501c994
    author: human:tang-shaokun
---

# 范浩良 DARPA 交付包检查

2026-10-10。检查对象为范浩良当天北京时间 01:02 发送的后一份 `DARPA实际数据交付_2026-10-09.7z`。开发机已完成解压、数据检查、CSV 兼容读取与 URL 规范化；补采后接收包共 14,439 份材料，正式导入进展见下一节。原包格式预检只有 1 份 IFM 缺少支持；517 ZIP 保留原件并跳过重复解析，其余 13,915 份有对应解析器。真实解析覆盖全部 27 XLS、6 RTF、1 DOCM，以及 DOC／DOCX／PPT／PPTX／XLSX 各 3 份，共 49 份 Office 材料，全部成功。来源覆盖仍有明确缺口，官网核查结果见下文。

## 正式整包导入（2026-10-10）

### 2026-10-11 11:05 清空 DARPA ES 和知识库数据

本人要求清空 DARPA 数据以释放共享 ES 容量，随后明确保留知识库本身及配置、优先清空 ES，并要求不做备份。本轮按该范围执行，未重新解析或恢复导入。

ES 删除前核对配置、物理索引名和所有文档的知识库归属：`darpa_knowledge_chunks` 共 157,851 条记录，正式库 `3b310c70-d348-4d11-ad19-830b988f7004` 占 156,989，测试库 `8cc68ae0-616a-4808-9ac8-fa985462b250` 占 862；归属缺失和其他知识库记录均为 0。使用精确索引名执行删除，返回 `acknowledged=true`，随后查询确认索引不存在。未创建空索引或调整收费配额。

删除前后 RAG 的 151 个 `algorag_*` 物理索引集合相同，ES 文档总数均为 2,681,887；RAG 索引的 `read_only_allow_delete=true` 数量前后均为 0。本轮未写入、删除或修改 RAG 索引，也未用业务写入做测试；未取得删除后的云端实际内存计量，不能据只读标记为 0 宣称共享应用容量拒写已经完全解决。

数据库清理限定为四个已核实的 DARPA 知识库 ID：上述正式库、测试库，以及历史已删除的 `Test Darpa`（`f4c31747-5fda-490c-9d9c-a69b61ddf8ff`）、`DARPA BAA`（`275ede31-df7d-49b3-bcc6-b9ae569c365b`）。处理前确认整包 CLI 已停止、Celery active/reserved 均为空、数据库待执行任务为 0。11:05:21 完成单事务删除并回读：

| 数据 | 删除条数 | 清理后 |
| --- | ---: | --- |
| 文档 `knowledges` | 14,463（正式 14,439、测试 16、历史 8） | 0 |
| 分段 `chunks` | 187,373 | 0 |
| 处理记录 `knowledge_processing_spans` | 62,411 | 随对应文档清理 |
| 资源绑定 `resource_bindings` | 26,258 | 对应文档／分段绑定清理 |
| 失败任务 `task_dead_letters` | 6,136 | 对应知识库任务清理 |

四条知识库定义及其原有可见性保留；事务内比较确认名称及配置未变。Wiki 内容和分段版本本来就是 0。操作写入已有 `audit_logs`。共享 `resources` 记录及对象文件未删除，原始交付包、补采正文和项目／公告业务表保留；未新建备份。已删除的解析状态没有本次恢复副本，后续需重新导入解析。

开发机证据在 `data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/`：`darpa-cleanup-preflight-20261011.json`、`darpa-es-clear-20261011.json`、`darpa-knowledge-clear-20261011.json`。这些文件记录范围、计数和操作结果，不是数据备份。此前各节的导入进度均为历史状态。

### 2026-10-11 10:05 向量容量与使用方式分析

随后按本人要求完成[RAG 占用专项排查](/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md)：共享应用中的 RAG 数据能关联到 767 个知识库，确认 PDF 分段配置覆盖问题、23,508 条已删除对象残留，以及仅 48 条非当前目标索引残留；未执行清理或修改。

按本人要求继续只读分析 3 GB 上限。全应用 153 个索引，2,839,761 条 ES 文档；根据字段存在性分批聚合确认 2,838,984 条向量，其中 DARPA 索引 `embedding` 为 157,851 条，其他索引 `q_1024_vec` 为 2,678,027 条、`q_1536_vec` 为 3,106 条。DARPA 占向量条数约 5.56%，其余约 94.44%。全部 152 个包含向量字段的索引均为 `int8_hnsw`、`m=16`，未发现未量化的向量字段。其余索引归属、是否过期或重复仍未核实，不能据名称删除。

DARPA 为 1024 维单向量字段，已在 `_source.excludes` 排除 `embedding`。按 [Elastic 8.17 内存估算](https://www.elastic.co/guide/en/elasticsearch/reference/8.17/tune-knn-search.html)的 int8 向量和 HNSW 图计算，`157851 × (1024 + 4 + 4 × 16) = 172373292` 字节，约 164 MiB／0.17 GB。这是主分片活跃向量的理论估算，不等于阿里云账单计量，也未包含副本、待合并删除项及其他服务开销。当前 3 GB 限制对应共享应用总量，DARPA 本身容量并非主要部分。

该索引包括正式库 156,989 条和测试库 862 条；按类型为正文 152,984、摘要 4,540、图片描述 189、图片 OCR 138。代码仅将正文／图片文字及后处理摘要建立向量，父级正文未重复建立向量；写入采用 `source_key` 作为 ES `_id`，整份替换会先删除该材料旧记录。当前检查未发现重复导入导致异常放大的证据，未对全部材料做内容去重审计。正式导入存在明确的异常处置缺陷：`_bulk` 未保存逐条错误，批次捕获单份失败后继续，因此应用级只读期间继续解析和 embedding，造成更多失败及模型消耗；应保留结构化根因，并在共享后端不可写时停止批次。

向量保存的是每段文字经 embedding 模型生成的数值表示，供语义相似度检索；内存用于快速访问量化向量及 HNSW 搜索结构。原 PDF／Word、数据库正文、ES 普通文字与 metadata 属于不同存储内容。文档越多、分段越多、向量维度越高，占用越大；本次从 1 并发改为 5 并发影响增长速度，不改变相同数据最终所需向量容量。

建议保留现有 1024 维 int8 配置，核实其他索引是否仍有业务用途；需要保留的数据按全部业务总量申请提高应用向量内存配额。控制台路径为应用详情 → 计费配额 → 向量数据内存占用配额，并核对服务配额 `default_app_dense_vector_mem_limit` 是否仍有限制；单分片另有 1 GB 限制。配额问题解决后确认只读解除再恢复。更强量化或降维需要检索质量评估及既有数据迁移，不能作为此次无验证的直接修改。DARPA 已排除 `_source` 向量，迁移时不能假定普通 `_reindex` 会自动带齐向量。

[阿里云配额说明](https://help.aliyun.com/zh/es/user-guide/adjust-service-quota)、[向量优化](https://help.aliyun.com/zh/es/user-guide/vector-optimization)及[计费说明](https://help.aliyun.com/zh/es/user-guide/billing-of-elasticsearch-serverless)于本次查阅：8.17 检索增强型超出免费额度的实际向量内存按 0.225 元／GB／小时计费，额外持续使用 1 GB、30 天约 162 元，尚未核实此账户固定 CU、免费额度与优惠。提高上限和实际使用该上限不同，不能据当前 3 GB 推断免费额度或固定 CU。本轮未修改配额、索引或处理状态，批次继续暂停。

只读证据为开发机 `inspection-20261010/es-capacity-audit-20261011.json`。全应用查询受单次 48 个分片限制，因此按实际主分片数分批聚合，成功响应均无分片失败或超时；未提高服务限制。

### 2026-10-11 10:00 按本人要求暂停

向已核对的导入 CLI 进程 `3828817` 发送 SIGINT，进程于北京时间 10:00:06 退出；回查没有运行中的整包导入 CLI。退出码为 1，取消收尾日志出现 advisory unlock 时数据库连接已关闭的 `InterfaceError`，不能描述为无异常退出。API、前端与 ES 未停止，已完成数据和原件保留。

10:00:47 数据库回读：4,522 completed、517 archived、6,128 failed、8 postprocess_failed、5 processing、3,259 unprocessed，共 14,439 份。5 个 processing 是停止后残留状态，实际导入进程已退出；本轮保留现场，未改状态或重试。除归档 ZIP 外仍有 9,400 份未完成。证据为 `production-status-20261011T020047Z.json` 及 `production-process-concurrency5.finished`／`.exit-code`／`.stderr.log`。

恢复前先解决 ES 应用向量内存配额并确认只读限制解除，再处理这 5 份中断状态并检查重试路径；获准恢复后沿用同一知识库、批次名及 `.test-impact/darpa-readiness-20261010/run_production_parallel.sh` 的配置（5 并发、100 MiB 上传限制、项目内 TMPDIR），不重新接收整包。本轮未扩容、解除保护或删除索引。

### 2026-10-11 09:55 ES 写入拒绝原因

本人要求查明 ES 拒绝写入的原因。通过开发机既有配置和凭据，只读查询阿里云 ES Serverless 8.17 的 `darpa_knowledge_chunks` 索引。索引 `_settings?flat_settings=true&include_defaults=true` 明确返回：

```text
index.blocks.read_only_allow_delete = true
index.blocks.read_only_allow_delete_reason = app dense vector mem usage exceed limit, will block indices use mem, current size: 3.00 GB limit size: 3GB
```

这是应用级向量内存总量达到 3 GB 配额后触发的只读限制。查询与索引健康接口仍可用，健康状态为 green；不能以 green 判断写入可用。目标索引另有单分片向量内存上限 1 GB、存储上限 20 GB，但这次服务端记录的触发原因明确为应用总量。开发机磁盘使用率 81%、剩余 55 GB，与云端的向量内存配额是不同资源。

同一应用当前可见 153 个索引，共 2,839,761 条 ES 文档；目标索引有 157,851 条、主分片存储 1,044,379,739 字节。这些是 ES 文档／分段统计，不能当作原始材料数；磁盘字节不能直接当作向量内存。应用里还存在其他 `algorag_*` 索引，因此不能把 3 GB 全部归于本批 DARPA 材料。本轮没有取得各索引的实际向量内存明细。Serverless `_nodes/stats` 返回带 `mock-node` 的兼容数据，不作为真实节点内存／磁盘证据；带 `filter_path` 的 settings 请求曾返回空对象，也不据此认定没有只读限制。

现有 `_bulk` 仅检查响应 `errors`，遇到逐条错误后丢弃 `items[].error`，统一报 `index.write_failed`，因此页面只显示 `Elasticsearch rejected one or more index writes.`。这是未展示具体原因的程序缺陷。本次直接读取只读原因已经证明当前写入阻碍，不需要向正式索引写测试数据，也未将之前隔离 ES 测试中的 HTTP 503 归因于本次云端配额。

09:56:28 正式批次为 4,522 completed、517 archived、6,094 failed、8 postprocess_failed、5 processing、3,293 unprocessed。相比 09:49，完成数未增加，失败增加 59 份。原进程仍运行，继续解析和 embedding 后遇到同一写入限制；建议暂停批次，处理应用级向量内存配额后确认只读限制解除，再恢复失败和未完成材料。提高配额可能涉及收费；本轮只诊断，没有暂停进程、调整配额、解除保护、删除数据或重试材料。

阿里云[配额说明](https://help.aliyun.com/zh/es/user-guide/adjust-service-quota)区分应用级 `default_app_dense_vector_mem_limit` 与单分片 `default_index_dense_vector_mem_limit`，调整入口在应用详情的计费配额／服务配额；实际配置以本次响应的 3 GB 为准，不套用文档默认值。[服务限制说明](https://help.aliyun.com/zh/es/user-guide/resource-quota-and-service-limits)说明向量内存超限可触发只读限制。

完整只读响应保留开发机 `inspection-20261010/es-readonly-diagnosis-20261011.json`；状态证据为 `production-status-20261011T015628Z.json`。诊断脚本位于后端 `.test-impact/darpa-readiness-20261010/diagnose_es_readonly.py`，凭据只在进程内使用，没有打印或保存。

18:15:47（北京时间）已切换为 **5 份材料并发**。原串行进程 `3740586` 收到 SIGINT 后完整退出，退出码 130；确认退出后，在同一库和批次执行 `process --concurrency 5`，没有重新接收材料。新 Python 进程 `3828817`，tmux 会话 `darpa-production-parallel-20261010`，socket 沿用后端 `.test-impact/darpa-readiness-20261010/import.tmux`。启动脚本为同目录 `run_production_parallel.sh`；日志和结束标记为 `inspection-20261010/production-process-concurrency5.*`，继续使用 100 MiB 上传限制及项目内 TMPDIR。

18:16:21 独立状态回读：**92 completed、3 processing、2 postprocess_pending、13,825 unprocessed、517 archived、0 失败**，证据 `production-status-20261010T101621Z.json`。5 个工作任务覆盖解析和后处理；每份材料依次执行各阶段，已完成材料跳过，单份异常记录后继续其他材料，整库导入互斥锁保留。PaddleOCR 阶段仍受原有最多 4 份限制，AnyDoc 最多 2 份，其他任务可同时执行分段、embedding、索引和摘要。

18:45:40 最新回读为 **357 completed、4 processing、1 postprocess_pending、1 postprocess_failed、13,559 unprocessed、517 archived**。唯一失败材料为 `01c3f3e1-7dda-4526-9849-343941e0b7dd`（`Baseline_Model-_Contract__Large_Business__Dec_2024.pdf`，公告 `sam:71bd4db4b49842cb95b7e1a346fd8f09`）；正文解析与索引已完成，原文摘要请求触发 `model.upstream_http_error`。现有异常摘要没有保存具体 HTTP 状态码，不能直接归因为限流。已保存数据库失败状态与 stderr；该项待后处理重试，当前批次继续其他材料。证据 `production-status-20261010T104540Z.json`。

后端提交 `cd8dfc1`（未 push）。并发专项 25 项通过，覆盖真实 PostgreSQL 锁等待的同时执行及上限、真实 ES 首次索引初始化、1／5 并发结果一致、单份文件失败隔离和非法并发数。新索引并发初始化曾在主分片未就绪时触发 HTTP 503，现调用 [Elasticsearch 索引级健康接口](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/cluster-health.html) 等待 yellow／green 后继续。正式 ES 使用现有凭据回读为 green，不修改访问权限。提交门禁为 784 passed、2 skipped、6 deselected；完整 `uv run python -m pytest -q tests` 为 **1,074 passed、14 skipped、17 warnings**，耗时 1,764.44 秒，退出码 0。CLI `--concurrency 0` 在访问数据库前返回参数错误、退出码 2。三份最终测试日志保存在检查目录 `concurrency-20261010/`。

17:45:33（北京时间）独立数据库回读确认正式库已登记全部 14,439 份材料，CLI 接收回执 `accepted=14439`；2 份 completed、1 份 processing、13,919 份 unprocessed、517 份 archived，目前失败为 0。`completed` 按导入状态服务包含后处理完成标记。后台任务仍运行，未完成整包处理及检索验收。证据为 `production-status-20261010T094533Z.json` 和第二次运行日志。

本人明确授权“开始整包导入解析”。目标为开发机永久文档库“DARPA 项目与公告知识库”，UUID `3b310c70-d348-4d11-ad19-830b988f7004`，执行账号 1，导入名称 `darpa-20261009`，材料目录 `ready-20261010/`。写前回读目标库为空，向量与关键词索引开启，Wiki／图谱关闭；正式库 CLI plan 退出码 0，14,439 新增／0 复用、零错误、4,164 提醒。

17:29:18（北京时间）在开发机启动持久 tmux 会话 `darpa-production-20261010`，调用现有 CLI `import ... --yes`，接收结束后自动继续逐份解析、分段、图片增强、embedding、索引及双语摘要，材料级并发保持 1。CLI 在自身进程执行，不投递 Celery 队列。517 ZIP 保存为归档，独立登记的成员文件分别处理；IFM 保留未支持问题，单份失败继续后续材料。

tmux socket 为后端 `.test-impact/darpa-readiness-20261010/import.tmux`，启动脚本为同目录 `run_production_import.sh`；TMPDIR 指向该目录的 `tmp/`。`inspection-20261010/production-plan.json` 保存正式库预演，`production-import.stdout.log`／`production-import.stderr.log` 保存运行日志；`production-import.started` 记录启动时间，进程结束后写入 `production-import.exit-code` 与 `production-import.finished`。带时间的 `production-status-*.json` 保存独立状态回读。后台启动不代表整包处理完成，后续按相同库 ID 和导入名称查询 `status`；仅在当前进程退出后才按需 `process` 继续未完成材料。

首次接收在保存原件时触发默认 50 MiB 单文件限制，数据库回读仍为 0 材料。实际有 4 份原件超过限制：两份 PCAS PDF 各 60,274,224 字节、HR001117S0056.pdf 为 53,113,597 字节、URSA PPTX 为 85,264,918 字节。现有 `plan` 不核对存储单文件上限。第二次运行在导入进程设置既有环境变量 `KNOWLEDGE_MAX_UPLOAD_BYTES=104857600`（100 MiB），已确认配置加载值正确；API／Celery 的环境和库处理配置保持原值。大文件后续通过 CLI 重试时需要沿用此环境变量。第二次日志及开始／结束／退出码文件使用 `production-import-attempt2.*`，首次证据保留。

## 材料页数量展示（2026-10-10）

### 2026-10-11 分页修复与 80 份失败的隔离诊断

本人要求修好分页、讨论 ZIP 方案、查明原 80 份失败原因。分页已部署到开发机正式 7000／7006 服务；独立的 5 并发导入进程继续运行。本轮诊断只读取原件及保存的解析结果，并调用模型复现失败阶段，没有重跑整包、更新正式材料状态或将问题标为 resolved。

**分页行为。** 新增 `GET /api/knowledge-bases/{id}/materials`，全部材料、项目、公告三种视图均按当前层分页，每页 30 项；展开节点再读取下一层。搜索在服务端覆盖全库，并返回 14,439 份材料、825 个项目、4,899 个公告的独立总数。前端取消连续获取 145 页及重叠刷新，文档页等待请求结束再隔 5 秒刷新、纯分组页间隔 30 秒，隐藏页面暂停请求。后端仍读取全库轻量目录列用于关系与排序，只获取当前页材料的完整信息；本次没有将目录计算改成纯 SQL 分页。

经正式前端 HTTP 验证连续翻页无重叠、项目首层、公告展开、全局搜索、ZIP 与独立成员和空结果，共 8 次请求通过。开发机 localhost 首屏材料请求从 7.650 秒／18,601,001 字节降到 1.239 秒／45,290 字节，返回 30 份材料；不含用户网络、浏览器渲染及独立关系请求。TypeScript、修改组件 ESLint 和生产构建通过；`lib/api.ts` 有 5 个既有未使用类型 warning。内置浏览器无登录态且无其他已连接浏览器，未完成登录后的点击验收，HTTP 验证不等同于浏览器验收。证据为 `pagination-http-20261011.json`。

分页专项与 API 验证首轮 16 passed／1 failed，按共享公告的既有搜索语义修正测试期望后，该单项通过；提交门禁 784 passed、2 skipped、6 deselected。按后端规则执行完整 `uv run python -m pytest -q tests`，结果为 **1,081 passed、14 skipped、1 failed**，1,696.28 秒。失败项是既有 `test_keyword_processing_parses_real_sources_and_indexes_direct_relations[5]`，真实隔离 ES 的 `_delete_by_query` 返回错误，两份材料索引失败。保持代码及参数不变单项复跑仍失败，99.53 秒；另一次通过 Python 调试跟踪提取底层异常，确认 HTTP 503／`Service Unavailable`，没有替换生产函数或测试依赖。该路径不调用新增分页接口；具体 ES 503 成因仍待调查，不能视为完整回归通过或仅称偶发波动。日志为后端 `.test-impact/darpa-readiness-20261010/pagination-full-tests.log`、`pagination-failed-test-rerun.log`、`pagination-es-traced-test.log`，状态证据为 `pagination-es-error-detail.json`。

前端提交 `928468d`、未 push，正式前端进程为 `323713`。后端 7 个分页相关文件保留暂存且未提交，因为完整回归存在未解决失败；API 已优雅加载分页改动。测试的 ES 503 与本节固定 80 份正式材料的模型 HTTP／解析错误分别记录，本轮没有修改 ES 处理程序。

**ZIP 建议，尚未实施。** 保留 ZIP 原件供下载，以已登记的成员文档承担解析、索引、摘要和状态。当前 517 个 ZIP 的 1,989 个非空成员都有同公告逐字节一致的独立原件，因此当前批次只需补充“压缩包—成员”关系，复用现有材料 ID。关系记录成员路径和对应材料，允许同一个文档属于多个压缩包；无需把整个知识库改成单一父子目录。页面让 ZIP 可以展开查看每个成员状态与内容，独立材料搜索按材料 ID 去重；归档数量、可检索文档数量分别显示。以后仅收到 ZIP 的通用导入应使用标准解压库，在项目内工作目录受控展开并逐个登记，保留原件和公告归属，处理嵌套压缩包、重复成员、零字节、不支持格式、加密或损坏文件。路径越界及解压资源限制应在归档入口处理；不能让任意文件覆盖项目内容。本轮没有变更 ZIP 模型或处理程序。

**80 份逐项结果。** 固定检查对象为 10 月 10 日 20:48 的快照，不用之后新增失败替换分母。最终清单保存于开发机 `inspection-20261010/failure-diagnosis-final-20261011.json/.csv`，含每份材料 ID、文件名、公告、历史失败阶段、当前复现结果、覆盖范围及具体响应。

| 分类 | 数量 | 本次诊断结论 |
| --- | ---: | --- |
| embedding，本次复现限流 | 2 | 两份 XLSX 在多批请求成功后收到 HTTP 429、`insufficient_quota`。阿里云官方将该错误解释为 TPS／TPM Token 用量限流。具体历史响应未保存，不能证明历史首次失败也是同一原因。 |
| embedding，本次正文请求成功 | 74 | 当前正文分段全部 HTTP 200。其中 72 份历史图片数为 0；2 份 Word 曾生成图片 OCR／描述，但 embedding 失败发生在 chunk 保存之前，这部分派生文字已无法恢复，本次只覆盖正文。 |
| 图片理解 | 1 | `Sructural Logic DARPA-BAA10-54 Summary Slides (ATTACHMENT 1).ppt` 的 `image-0.png` 为 168×9 像素，HTTP 400／`invalid_parameter_error`，高度不符合模型要求；另两张图片请求成功。 |
| 旧 Word 读取 | 1 | `HR0011-04-R-0001[CDRL-B001].doc` 触发 `anydoc produced no textual content`。正文位于文本框中；LibreOffice 转 PDF 后可提取 3,041 字符，为 DD Form 1423-2 的合同数据要求。 |
| 原文／中文摘要 | 2 | 分别复用 60,632／120,000 字符输入及摘要提示词，当前 HTTP 200。历史请求确实收到上游 HTTP 错误，具体响应未保存。 |

两份限流材料为 `1608e0b5-9f60-450a-8e28-2d651a2fdfa9`（`PROPOSAL_TEMPLATE_-_VOLUME_2_DARPA_Standard_Cost_Proposal_Spreadsheet.xlsx`）和 `162b202b-1b4b-4605-ade4-53aa05be5882`（`Attachment_D_DARPA_Standard_Cost_Proposal_Spreadsheet.xlsx`）。本次分别成功 21／5 批后失败，请求 ID 为 `eb4dc80e-d528-9101-952b-17dfb5117b99`／`b3dd4fec-b197-9502-92c4-99660c27e0cb`。依据：[阿里云错误码说明](https://help.aliyun.com/zh/model-studio/error-code)中的 `429-Throttling.AllocationQuota/insufficient_quota`。当前有正式 5 并发导入和诊断共同使用模型，复测负载与历史时刻不同；不能把这两次响应外推为全部历史错误的原因，也不能直接断言余额耗尽。

图片派生文字未覆盖的两份为 `HMGT_BAA_DRAFT(9.16).docx`（`0a5eda8a-5ccc-4f01-8840-4db168018585`）及 `DARPA-BAA-16-08_Amendment_1.docx`（`12714bbf-40d3-4aa1-b1a6-80e047a6a748`），历史分别生成 1／2 张图片的 OCR 与描述。只读查询确认二者没有保存任何 chunk。摘要两份为前节列出的 Baseline Model 与 TASS IDIQ RFP；本次没有保存新生成的摘要。

下一步修复方向为：模型调用保存安全的 HTTP 状态、供应商错误码、请求 ID 和解析器具体原因；embedding 按供应商 Token 额度限速，对明确的临时限流做有上限退避；小图在送 VLM 前处理尺寸，保留有用内容；旧 DOC 使用已经验证的 LibreOffice 转 PDF 路径。以上为诊断建议，本轮未修改正式解析、重试或错误持久化逻辑。

复现证据为 `failure-reproduction-embedding-1.json`、`failure-reproduction-embedding-1-75.json`、`failure-reproduction-other.json` 与 `empty-doc-diagnosis.json`。旧 DOC 转换原件与产物保留后端 `.test-impact/darpa-readiness-20261010/empty-doc-1z0sqi09/`。DOCX XML 的文本框节点和图形节点可能含替代表示，不能将节点数当作可见文本框／图片数。

10 月 11 日 00:18:38 最新只读状态为 3,657 completed、517 archived、101 failed、7 postprocess_failed、3 processing、2 postprocess_pending、10,152 unprocessed。当前失败／部分失败合计 108 份；本次 80 份诊断不覆盖后来新增的 28 份。证据为 `production-status-20261010T161838Z.json`，正式任务继续运行。

### 20:48—20:52 只读诊断：加载、ZIP 关系与失败材料

本人要求排查页面等待、ZIP 多文档展示和处理失败，明确暂不重跑。本次没有修改应用代码、重启服务或重试材料；原有 5 并发进程继续运行。以下失败数量固定于 20:48 快照。

**页面加载。** 后端 `management/repository.py:list_documents` 已有数据库 cursor 分页，单页最多 100 条。前端 `knowledge-bases-manager.tsx:261` 的 `refreshDocuments` 连续请求所有页，结束后才调用 `setDocuments`；`knowledge-materials.tsx` 每页 30 条仅控制已加载数据的显示。管理页每 5 秒重新调用全量加载，没有等待上一轮结束。开发机经正式前端 7000 接口实测：首批 100 条 0.125 秒，全部 14,439 条共 145 次请求、7.650 秒、18,601,001 字节；关系接口另需 0.640 秒、734,695 字节。这是开发机本机耗时，不包含用户网络与浏览器渲染。证据为开发机检查目录 `ui-loading-diagnosis-20261010.json`。修复应让全部材料按服务端分页请求，项目／公告按分组分页并按展开加载材料；总数与搜索由服务端提供，刷新限定当前可见范围并防止重叠请求。

**ZIP 与成员。** 实读 517 个 ZIP 的目录，322 个包含多个文件。成员共 1,991 个，扩展名计数为 PDF 768、TXT 33、DOC 364、DOCX 416、XLSX 142、PPTX 223、PPT 23、XLS 20、ZIP 1、IFM 1。全包原有逐字节核验已证明 1,989 个非空成员均有同公告的独立登记文件；2 个零字节成员继续按已记录问题处理。例 `20050426134942.zip` 内有 3 份 DOC、2 份 PPT、1 份 XLS。成员可以独立进入各自格式的处理流程，IFM 仍保留未支持问题。

当前 UI 在同公告的“公告附件”中平铺 ZIP 与独立成员，ZIP 显示“已归档”，各成员显示自己的处理状态；目录代码只建项目、公告、分组和文档节点，没有 ZIP—成员的从属关系或可展开 ZIP 节点。当前材料数包含归档 ZIP，因此不能当作可检索文档数。用户提出的“解压后按多个文档处理”在这批交付数据中已经由交付方完成；导入器本身遇到 `delivery_archive` 会跳过处理，不具备自动解压并补登记遗漏成员的通用能力。后续展示宜提供可展开的压缩包、成员数量及成员各自状态，复用现有成员文档，不重复入库。

**失败材料。** 20:48:05（Asia/Shanghai）读取数据库全部失败文档并关联 stage 与当前 CLI traceback，共 80 份：

| 失败阶段 | 数量 | 已证实的原因及影响 |
| --- | ---: | --- |
| embedding | 76 | 文件读取、分段已通过，调用 embedding 上游收到非 2xx HTTP 响应，未完成后续索引。 |
| 图片理解 | 1 | `Sructural Logic DARPA-BAA10-54 Summary Slides (ATTACHMENT 1).ppt`，读取与分段成功，VLM 请求收到非 2xx HTTP 响应。 |
| 原文摘要 | 1 | `Baseline_Model-_Contract__Large_Business__Dec_2024.pdf`，正文索引完成，摘要上游 HTTP 失败。 |
| 中文摘要 | 1 | `HR001123R0001 (TASS IDIQ RFP).pdf`，正文索引与原文摘要完成，中文摘要上游 HTTP 失败。 |
| 文件读取 | 1 | `HR0011-04-R-0001[CDRL-B001].doc`，AnyDoc 抛出 `DocumentParseError`。 |

文件读取失败材料 ID 为 `146cdac1-e76e-4452-a315-3e033eaca523`，公告 `sam:0d1033c131f40430998432a7b6e13c9c`。`file` 只读识别为 Composite Document File V2／Microsoft Word 10.0，大小 122,880 字节，元数据称 1 页、Security 0；这些信息不足以证明文档内容完整或排除所有加密情形。没有重新运行解析器或尝试转换。

发现两个妨碍定位的日志缺陷：`model_transport.py:151` 将上游 HTTP 状态放入异常 `body.details.status`，但持久化失败时只存异常类型和 `str(error)`，数据库 `error_detail` 均为空，CLI traceback 同样没有实际状态码；`parsers.py:239` 捕获解析器异常后只保存类型，再在循环外抛出统一错误，底层异常信息与链路丢失。因此 79 份模型 HTTP 错误目前不能进一步认定为限流、鉴权、输入限制或服务异常；DOC 的具体底层原因也无法从现存记录恢复。后续应先保存结构化业务错误码、安全的 HTTP 状态和解析器具体原因，再针对失败阶段处理；当前没有凭错误通用文案宣称文件损坏。

开发机完整诊断及 80 份文件清单：`inspection-20261010/failure-diagnosis-20261010T124805Z.json` 与同名 CSV，含材料 ID、文件名、阶段、公告归属，JSON 另含全部 stage 及 traceback。CSV 中 `other` 两项分别为上述图片理解与 DOC 文件读取。20:42:43 的前一快照为 1,326 completed、517 archived、78 failed、1 postprocess_failed、5 processing、12,512 unprocessed；随后新增中文摘要失败，所以与 20:48 的 80 份总数不同。后台仍在运行，后续必须重新查询当前状态。

前端材料页现按实际已收录材料去重显示项目数和公告数，搜索命中材料数独立展示；关系加载期间不显示未完整取得的实体数量。真实前端 HTTP 分页读取 14,439 份文档及 `material-relations` 后，React 服务端渲染验证为 **825 个项目、4,899 个公告**。交付清单有 4,909 条公告，其中 10 条没有已收录材料，因此不进入材料页计数。

前端正式构建和 TypeScript 检查通过，服务已重新启动于 7000 端口。提交为 `bd2424c`（未 push）；验证脚本为全项目 `.test-impact/verify-material-counts.mjs`，原始 HTTP 结果仅保留开发机后端 `.test-impact/material-counts-http.json`。本次使用真实 HTTP 和组件渲染验收，未声称完成浏览器交互验收。

前端另以 `88ad225` 修正 ZIP 归档展示：`delivery_archive` 原件显示“已归档”，提示“保留压缩包原件，包内已登记文件单独解析”，不显示取消排队按钮。使用正式 HTTP 数据中的 `20030305155208.zip` 验证组件文字及按钮，ESLint、生产构建与 TypeScript 通过，服务已重新启动；未 push。

## 2026-10-10 官网正文补采

按本人“补采一下”要求，从 SAM 官网重新取得下文列出的 6 条实质正文，逐条确认响应和正文记录的公告 ID 一致，转换为 UTF-8 Markdown。将 Markdown 渲染后与官网正文逐字比较，忽略空白后的文字完全一致；原文编号保留，来源 HTML 没有独立超链接元素。

补齐后的接收材料位于开发机后端 `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-20261010/`。新增 6 个 UUIDv4 材料 ID、6 份正文文件和 6 条材料—公告关系；材料合计 14,439 份，公告正文 4,712 份，材料—公告关系 15,896 条。825 份项目正文及其关系保留，不重复登记。

接收目录 `issues/公告正文缺失.csv` 中对应 6 条已改为 `resolved`，处理人为 Jarvis，记录官网 URL、材料 ID、文件路径及证据位置；该表为 49 条 resolved、197 条 accepted。检查目录的 `followup-issues.csv` 同步改为 6 条 resolved、14 条 open，原交付归档保留。`notices.csv.award_description` 已同步此次官网正文。

2026-10-10 16:58（北京时间），按本人“帮我放进去吧”授权，已将这 6 条正文回写开发机配置连接的 `DARPA` 数据库 `sam_opportunity.award_description`。按 `sam_unique_id` 精确匹配，写前确认全部为 NULL；单个事务锁定并补齐 6 行，按现有模型更新 `update_time`，其余字段逐项核对未变。提交后独立回读，6 条均与已留存官网原文及接收 CSV 完全一致。写前记录、提交结果和回读结果分别保存在补采证据目录的 `database-before.json`、`database-commit.json`、`database-verification.json`，官网来源及采集时间沿用 `fetch-manifest.json`。该次数据库回写不包含知识库导入，后续整包导入见前节。

整包接收校验已通过：14,439 份材料、零错误、4,164 条提醒；新增 6 份正文的文件内容与采集结果一致。DARPA test 库的真实 CLI 导入预演退出码 0，14,439 份新增、0 份复用，六张业务表计数均符合更新后的清单。采集响应、时间、文件映射、正文完整性检查以及 `validation.json`、`plan.json` 统一保存在 `inspection-20261010/supplement-20261010/`。以下原件数量和首次预演结果描述收到的 14,433 份交付材料；当前接收目录以本节为准。

## 保存位置

开发机：`fayu-dev-tsk`。

- 原压缩包原位于 `/home/tsk/downloads/darpa-20261010/DARPA实际数据交付_2026-10-09.7z`，3,267,913,026 字节。2026-10-23 17:15，按汤少坤“压缩包是可以删除的”的明确授权删除本机副本；解压目录、接收材料和检查证据保留，清理后核实解压目录仍存在。未新建该压缩包的恢复副本，详细结果见[开发机清理记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)。
- 解压目录：`/home/tsk/projects/darpa_fullstack/darpa_backend/data/knowledge/deliveries/2026-10-09-fanhaoliang/DARPA实际数据交付_2026-10-09/`。
- 本次报告和检查证据：上述交付批次父目录的 `inspection-20261010/`。
- 检查工作目录：后端 `.test-impact/darpa-delivery-audit-20261010/`，其中 `contract-view/` 仅用于按原约定校验，原件通过硬链接复用。
- 本次完整接收预演目录：后端 `.test-impact/darpa-readiness-20261010/package/`，业务表保留宽表原值，原件通过硬链接复用；两张 warnings 根据现有关系刷新。审计、来源快照、兼容表等 226 个辅助文件留在原始归档中。

选择 `data/knowledge/deliveries/`，因为交付原件需要长期保留、重试和追溯；该位置由现有 `data/knowledge/` Git 忽略规则覆盖。解压保留完整目录和扩展字段，原始交付文件保持不变；后续授权的 6 条数据库正文补齐见上节。本轮代码改动涉及 CSV 兼容读取、URL 规范化、AnyDoc 格式参数、对应测试与接入文档。原件和检查证据均保存在开发机，LifeKernel 只保存本文与任务状态。

## 对照的交付约定

沿用 2026-09-30 的[准备说明](s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa)和[后端接入要求](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)。现有后端 `docs/darpa-delivery-ingestion.md` 及 `app/modules/knowledge/ingestion/package.py` 实现固定六张业务 CSV、三张 issues CSV、两张 warnings CSV、项目／公告原件目录的只读校验。

| 文件 | 原约定列数 | 本次根目录列数 | 实际行数 |
| --- | ---: | ---: | ---: |
| programs.csv | 4 | 31 | 825 |
| notices.csv | 5 | 60 | 4,909 |
| documents.csv | 4 | 21 | 14,433 |
| program_notice_links.csv | 2 | 9 | 2,276 |
| document_program_links.csv | 2 | 7 | 825 |
| document_notice_links.csv | 2 | 13 | 15,890 |

根目录使用扩展字段表，并带有 `audit/`、`db_source/`、`schema_reference/`。`schema_reference/` 的六张表符合原表头，已按记录完整多重集合逐表比对，与根目录相应核心字段全部一致。

本人明确要求 CSV 只读取需要的列，额外列输出 warning 日志，不阻止接收。开发机后端提交 `4462b14`、未 push，已按列名读取，允许调整顺序；额外列只进入 `ignored_columns` 提醒和 warning 日志，缺列、重名、空列名及行列数错误仍拒绝。专项 97 passed；提交门禁 769 passed、2 skipped、6 deselected。完整回归 `uv run python -m pytest -q tests` 为 1,046 passed、14 skipped、17 warnings，耗时 1,408.56 秒，退出码 0。测试后其他任务在远端 management／router 等文件形成新改动，本次没有整理或提交这些内容。

六张业务表全部完整读取，对六份表各生成一条额外列提醒。正式预演目录已将 `audit/`、来源快照、兼容表等辅助材料与清单材料分开保留；URL 空格使用标准库规范编码。最终校验错误为 0，没有重复 ID、重复关系、悬空引用、缺原件、零字节原件、目录归属或正文格式错误。

## 原件与关系核对

| 内容 | 核对结果 |
| --- | --- |
| 项目介绍 | 825 份 |
| 公告正文 | 4,706 份 |
| 公告附件 | 8,902 份 |
| 原件合计 | 14,433 份，4,388,432,746 字节；与清单、`relative_path`、`file_bytes` 一一对应 |
| 包内全部普通文件 | 14,671 份；其余为说明、兼容表、来源快照和审计证据 |
| 同时关联多个公告的材料 | 2,260 份；保留一份原件与多条关系 |
| 项目直接关联 | 825 条，全部为项目介绍；公告及附件没有直接项目关系 |

825 份项目正文的文件文本与交付 `content` 完全一致；4,689 份公告正文完全一致，17 份由 HTML 转为 Markdown。项目和公告正文的 `content` 均与对应主表的 `body`／`award_description` 一致。转换文件已抽读，未逐段人工证明全部格式语义无损。

项目范围检索需要关注最后一项：现有向量范围取材料直接关系。按 `program_nids` 查询只能覆盖这些项目介绍；要查询相关公告和附件，应先经项目—公告关系取得公告范围。不能把公告关联的全部项目未经核定地复制到每份附件。

## 需要处理的问题

**1. 来源 URL：1,072 条含空格，接收时已规范编码。**

全部发生在材料来源链接中，域名均为 `darpa.oss-cn-beijing.aliyuncs.com`。2026-10-10 只读查询现有 `sam_opportunity` 表的 `file_urls`、`attachments_json`，1,072 条 URL 全部能找到原样记录；空格已存在于源数据库，交付没有新引入这批空格。开发机后端提交 `fcfb7bf` 使用 Python `urllib.parse.urlsplit/quote/urlunsplit` 规范路径、查询和片段，保留已有百分号编码及参数分隔符，原 CSV 保持不变；主机名空白、控制空白与非绝对 HTTP(S) 地址仍拒绝。每条改动有 `normalized_url` warning，可追溯原值。

例如材料 `18f8a88a-6557-4f12-bb68-3c8d5245b3bf` 的路径包含 `Living Foundries`、`2 Sept 11`。HTTPX 将路径中的空格编码为 `%20` 后，真实 HEAD 请求返回 HTTP 200、`application/pdf`、215,851 字节，与交付文件大小一致。本次仅对这一条做可达性检查，不能外推全部链接当前在线。URL 专项 111 passed；提交门禁 783 passed、2 skipped、6 deselected；完整回归 1,068 passed、14 skipped、17 warnings，984.15 秒。原问题明细保存于 `core-validation.json` 和 `invalid-urls.csv`，最终预演结果见 `readiness-20261010/`。

**2. 两张 warnings 表各有一条过期提醒。**

- 未关联公告的项目应为 101 个，表内列出 102 个；多余项目为 `5469`。
- 未关联项目的公告应为 2,635 条，表内列出 2,636 条；多余公告为 `sam:4aebea40da4b41dd9d2a99b6b998ed69`。

这两条对应同一组对象：Surgical 项目（5469）与 `DARPA Surgical Competition (DSC) Industry Day` 公告。关系表已有 `mapping_id=10494`，创建于 2026-10-09 16:31:24；原两张提醒表仍分别写“项目没有公告”和“公告没有项目”。独立接收目录已按当前关系刷新为 101／2,635 条，原始归档保持不变。没有漏列的未关联对象，独立项目和公告本身符合原约定。

**3. 正文覆盖有明确缺口。**

原交付的 4,909 条公告中，203 条没有正文，对应 issues 标为 `accepted`；本次已从官网补齐其中 6 条，其余 197 条仍保留缺口。另有 11 份已登记正文的内容仅为 `*` 或 `No Description Provided`，无法提供有效公告全文检索。项目来源 URL 缺失 41 个、公告编号缺失 45 个，均为描述字段提醒。正文问题表原有 43 条 `resolved`，加上本次 6 条共 49 条，均有对应材料；关系问题表为 16 条 `resolved`、2 条 `accepted`，原始问题表没有 `open`。

issues 三表保留历史问题与处理结论，字段为 `entity_type,entity_id,status,details,owner`。`resolved` 表示记录声称问题已处理；`accepted` 表示缺口继续存在、接受其影响；`open` 表示尚未取得处理结论。没有 open 不代表资料完整。

关系问题的具体例子：项目 2119 的旧关联指向不存在的 SAM ID `55769cf6bacf8ea5a2d345c4b0a833c5`；提供方说明核查旧页后确认编号 DARPA-BAA-09-68、标题 Enabling Stress Resistance，与现有公告一致，且已有有效关系，所以标为 resolved。两条 accepted 分别涉及 Reefense（3536）和 AutoDIDACTS（4725），旧公告详情无法取得，也不能确认相似现行公告能够替代，因而没有生成该缺失端的关联。

203 条正文 accepted 记录的共同影响是：数据库正文为空，没有交付对应 `notice_page`，保留已有附件，检索不能覆盖缺失的公告正文。抽读记录还包含精确旧公告来源核查依据。包内填写了“少坤”、确认日期及处理理由；部分 details 同时保留“待少坤逐项验收”和“已确认保留空值”两种表述。它们是交付方提供的声明，本次不将其视为已独立核实的本人验收。

**4. 附件的来源覆盖尚不完整。**

对包内逐公告核查表重新计数：4,526 条公告标记官网清单已确认，36 条只有数据库清单线索，347 条清单未知，合计 4,909。资源核查表按公告 ID 与资源 ID 去重后为 76 对：59 对被标记官网已删除、6 对受控、1 对官网无文件、7 对公开活动资源尚未取得合格原件、3 对身份或归属待核定。

以上来源状态来自随包保存的 2026-10-09 核查记录；本次没有访问官网重新验证。它们不等于当前全部缺失文件的数量。交付包自己的 `audit/规范验收汇总.json` 也保留 `publishable=false`。已登记文件齐全与官网附件全量收齐需要分别判断。

## 官网正文与两条关系核查

2026-10-10，使用 SAM 官方 `opps/v2/opportunities/{id}` 详情接口，逐条核对 197 个精确公告 ID 和其正文记录的 ID；其余 6 条按主清单中的 SBIR 来源 URL 访问。原始响应与逐条分类保存在开发机 `readiness-20261010/official/`。

| 203 条缺正文记录的核查结果 | 数量 | 含义 |
| --- | ---: | --- |
| 官网该公告 ID 的正文为空 | 186 | 169 条 description 列表为空，17 条存在正文记录但正文内容为空；没有外推为附件也不存在 |
| 官网存在实质正文 | 6 | 已补入 ready-20261010 接收材料并回写数据库，对应 issues 已 resolved |
| 官网只有简短或占位文字 | 5 | 标题重复、见附件或 No Description Provided，不能视为完整说明 |
| SBIR 原课题页面访问受限 | 6 | 页面均返回 HTTP 403，无法确认正文是否为空 |

6 条已补采实质正文：

| SAM ID | 标题简写 | 提取文字字符数 |
| --- | --- | ---: |
| `14f572c6bfd3638cfbfde24322765691` | Support Services Office Support | 4,665 |
| `1c36e2f55e418b718526a3bf697bc273` | DARPA SSO IT Services and Support | 3,565 |
| `2b551d7e2b45f3bc98f505a0c8ef3f41` | Systems Engineering and Technical Assistance | 1,831 |
| `378a21c8c02f92b406c6dd9366b8ce55` | Command and Control Applications for the Decisive Edge | 1,724 |
| `ba35a9936ef1332dd40c6c559a2ceb6e` | TOC/DOC Seawater Analysis for DARPA MANTRA | 13,282 |
| `d509c817ba6d7ce2a7f2205c46407470` | M-GRIN Phase 2 Proposers Day | 5,126 |

例如 [M-GRIN 官方精确公告](https://sam.gov/api/prod/opps/v2/opportunities/d509c817ba6d7ce2a7f2205c46407470?api_key=null) 返回具体活动安排、项目目标和参加要求。字符数只反映本次文字提取，不表示排版或原附件完整性。

5 条简短／占位内容分别为 `414685c609b40e03bc9c528b447d8a20`（重复标题）、`bfc11f1eb6cba6b22cd0057a09538bfa`、`c7968647352f0276fc1b28817c581d86`、`e95f460e17c15baf94bd072436874951`（要求查看附件）、`f09116813b01a8b37eec37dfddbb547f`（No Description Provided）。

6 条 SBIR 记录为 `sbir-topic-2287` 至 `sbir-topic-2292`，编号 `SB143-001` 至 `SB143-006`，来源为 `https://www.sbir.gov/topics/2287` 等原课题页。官方 Award 页面可检索到部分同编号授予结果，但授予摘要不能替代原征集正文，故仍记为无法确认。

两条关系分别核查旧 ID 和现行候选：

- **Reefense（3536）**：旧 ID `434d3c75cdd2def7eb718764715f9cc4` 的详情接口明确返回 `Record not found`。[现行公告](https://sam.gov/api/prod/opps/v2/opportunities/1161c787cdeb4b179ffcfe2baaabc0f6?api_key=null) 正文明确说明活动为 Reefense 项目计划征集的 Proposers Day；该现行项目关系已在交付中。没有证明旧 ID 与现行 ID 是同一公告，保留旧关系缺口。
- **AutoDIDACTS（4725）**：旧 ID `3aa49963346c6ad5efc3e9f31113dbed` 同样返回 `Record not found`。[现行历史版本](https://sam.gov/api/prod/opps/v2/opportunities/523ff736941442db9d838230044f0132?api_key=null) 与 [现行最新版本](https://sam.gov/api/prod/opps/v2/opportunities/863dfcd57c524d2d86142b5ca49fc4d9?api_key=null) 的正文均明确说明为 AutoDIDACTS 项目 Proposers Day。前者的 latest 链接指向后者，后者的 parent／previous 指向前者。可以独立确认项目与这两个现行版本的关系，但没有证明它们替代原旧 ID；交付中现行记录与项目的关系仍待补充，本次未修改主表。

新增的 `followup-issues.csv` 单独记录 20 条事项：11 条官网存在文字的缺正文记录、6 条 SBIR 访问受限记录、1 份 IFM 和 2 条历史关系问题。其中 6 条实质正文补采后为 resolved，其余 14 条保持 open。接收材料中的对应 issues 同步更新，原交付归档保留，未替用户填写 accepted 或验收人。

2026-10-10 按本人要求补齐 IFM 问题归属：开发机 `inspection-20261010/document-processing-issues.csv` 保存材料 ID、文件名、类型、open 状态、问题原因、公告 ID／编号／标题、直接与经公告关联的项目 ID、原件相对路径、官网来源、证据目录、后续处理、负责人和核查日期。材料属于 WALRUS 公告 PS05-01；现有两张关系表均无其对应项目关系，项目字段留空并注明依据，不从标题推断。`readiness-20261010/` 与 `supplement-20261010/` 的 followup 表中同一 IFM 行指向该明细表，原版本保存为各目录的 `followup-issues.before-ifm-ownership.csv`。回读验证 CSV 字段、原件存在性、材料与公告归属一致，且两份 followup 均仅修改该行，仍为 6 resolved／14 open。明细放在检查目录，当前接收程序只允许三种固定 issues 文件，未将新增文件放入 ready 包，未修改材料归属或导入程序。

## 文件可读性

2026-10-10 对当前 `ready-20261010/documents.csv` 的 14,439 份材料按原件文件名统计，共 13 种扩展名，另有 1 个无后缀文件。这里不把 README、issues 或其他辅助 CSV 计入材料：

| 扩展名 | 数量 |
| --- | ---: |
| .pdf | 4,937 |
| .md | 4,712 |
| .docx | 1,614 |
| .txt | 858 |
| .pptx | 644 |
| .xlsx | 567 |
| .zip | 517 |
| .doc | 511 |
| .ppt | 43 |
| .xls | 27 |
| .rtf | 6 |
| .docm | 1 |
| .ifm | 1 |
| 无后缀（内容为 PDF） | 1 |

本人指定的 `20030305155208.zip` 已实时核对 [SAM 官方附件接口](https://sam.gov/api/prod/opps/v3/opportunities/988add5aa949bc4198361b4a624979c9/resources?api_key=null&excludeDeleted=false&withScanResult=false)：官网 `name`／`uri` 均为该 ZIP 名，`mimeType=.zip`，18,929 字节，公开、未删除，resourceId=`7e8ae2d92d67dc3627eb5c15796016a7`。公告为 `sam:988add5aa949bc4198361b4a624979c9`，ZIP 材料 ID 为 `00533069-e4fa-4df7-9407-8c816db34a2b`。

ZIP 内仅有 `BAA03-17(PIP).doc`，76,800 字节，与同公告已登记材料 `5920815f-814d-4bf4-a18a-a69550fcf490` 逐字节一致。后端真实 AnyDoc 解析得到 28,359 字符 Markdown，内容为 BAA03-17 的 Dynamic Optical Tags 项目 Proposer Information Pamphlet，包含项目目标、申请说明等正文。处理方式为保留 ZIP 下载原件、解析独立 Word；不重复展开登记。官网响应、当前扩展名统计和试读正文分别保存在 `official-20030305155208-resources.json`、`zip-and-extension-audit.json`、`20030305155208-member.md`。该次官网验证限于本人指定 ZIP；下面 517 个 ZIP 的完整性结论来自全包原件检查。

- 4,937 份带 `.pdf` 后缀的文件全部通过 PyMuPDF 打开，共 89,264 页，没有发现密码要求、修复打开或无法打开的文件。另一个无后缀文件经后端内容识别确认为 24 页 PDF，也可打开；可识别 PDF 共 4,938 份。此次没有对全部页面运行 OCR 或图像完整性验收。
- DOCX、PPTX、XLSX 各抽读 3 份成功。文件类型探测存疑的另外 13 份 PPTX 均通过专用库打开。没有把全部 Office 文件的内容质量外推为已通过。
- 使用后端真实 AnyDoc 适配层完成 49 份材料解析：XLS 全部 27 份、RTF 全部 6 份、DOCM 全部 1 份，DOC／DOCX／PPT／PPTX／XLSX 各 3 份。正文非空，解析产生的图片及警告保留在报告中；未逐项人工确认每个单元格、图片位置或版式无损。
- 517 个 ZIP 共 1,991 个文件成员。1,989 个非空成员全部在同公告范围找到逐字节一致的独立登记原件；另外两个成员为零字节，分别是 `HR001119S0019-Amendment-02.pdf` 和 `Penta_Chart_Template.PPT`，包内待处理记录已说明对应精确资源缺失。它们未被伪装成有效独立材料。
- 1 份 `DARPAForm601.ifm` 为专用格式，现有解析器不支持；应保留原件并单独记录处理状态。

无后缀 PDF 的官网文件名已于 2026-10-10 实时核实：[SAM 资源清单接口](https://sam.gov/api/prod/opps/v3/opportunities/95d23533c3487b3eba4fd8b0761e0515/resources?api_key=null&excludeDeleted=false&withScanResult=false) 返回 HTTP 200。对应 resourceId=`d1488940ec968b9ffa1697a611e27fc0`，`name` 与 `uri` 均为 `baa_07_49_high_frequency_integrated_vacuum_electronics__hifive__`，没有 `.pdf`；`mimeType` 为 `.`，大小 152,638 字节，描述为 `DARPA BAA07-49 HiFIVE Amendment 2`。交付 PDF 第一页为同一修订、日期 2007-10-05、共 24 页。此轮验证了官网元信息，没有重新下载官网原件逐字节比较。

IFM 为旧版 Informed／FileNet 电子表单数据，IBM 将 `.ifm` 列为 Informed Data File／Desktop Form Data，见[官方版本说明](https://public.dhe.ibm.com/software/data/cm/filenet/fn2ibm_migration/ProductInfo/Products/FormsManager/ReleaseInformation/FormsManager4_2_0_ReleaseNotes.htm)。本件 4,096 字节，二进制内容可见姓名、出生地、国籍、签证、来访日期等字段，并引用 `DARPA60.itp`；包内没有 `.itp` 模板。支持完整内容读取需要兼容的 Informed／Desktop eForms 软件及适用模板，转换为 PDF 或标准数据后再接入现有解析流程。识别 `.ifm` 扩展名不代表能完整恢复版式和字段；当前没有验证过可用自动转换流程，本轮未新增解析器。

开发机真实运行 LibreOffice 转 PDF，输出 `Error: source file could not be loaded`，没有生成 PDF。[IBM 官方手册第 1-3 页](https://public.dhe.ibm.com/software/data/cm/filenet/fn2ibm_migration/ProductInfo/Products/FormsManager/ProductDocumentation/FormsManager4_1_0/DesignGraphics.pdf) 明确说明 IFM 的版式来自对应模板。当前 [DARPA Form 60 在线入口](https://dtsn.darpa.mil/eform60/) 不能当作本件历史附件的转换结果。保留 IFM 原件与明确的未支持状态；现有批次处理会记录该单份材料失败并继续处理其他材料。

2026-10-10 进一步核查：ASCII 字符串可读出姓名、出生地、国籍、签证状态、永久居民、护照号、来访日期、单位、职务、访问目的等字段名，UTF-16 LE／BE 扫描没有补充文本；未读到具体填写值，但不能据此断言为空表。精确公告 `sam:ae5b791e80e467eb8a48f360ca0a15e1` 为 `A -- WALRUS - GLOBAL REACH AIR VEHICLE`（PS05-01），官方资源接口 HTTP 200，仅列出这份 4,096 字节 IFM，描述为 Form 60、发布日期为 2005-01-28，没有 PDF 或 ITP。精确模板名的本次网络搜索未找到可用模板。IBM 4.2.0 版本说明记录过 Desktop eForms 从打印对话框经 Acrobat 生成 PDF 的修复项，因此原软件配套模板后打印 PDF 有依据，但尚未实测本件成功。

同包另有 `DARPA60.pdf`（材料 `f3e3259c-87ad-41b9-8da7-9c8074cbb66e`，公告 `sam:97491f7fae64e5f36c6ae9c2a3794392`）。开发机现有 AnyDoc 已成功读取，标题为 `U.S. Permanent Resident and Foreign National Visit Request`，表尾明确为 `DARPA Form 60, APR 2013`，含隐私说明、访客资料与访问信息，可见字段与 IFM 相符。它是同类表单的后续版本，不能证明与历史 IFM 内容相同；保留其原公告归属，不替换 IFM、不将 IFM 标为已解析。该 PDF 已在接收清单内，无须重复添加。诊断文本、同类材料清单、PDF 提取文本和官网资源响应保存在开发机 `inspection-20261010/ifm-research-20261010/`。

XLS 使用开发机现有 `firecrawl-anydoc==0.1.9` 原生解析。该库的 Python 参数 `xlsx` 对应通用 Excel 解析器，支持二进制 XLS；`format_from_extension('xls')` 与文件内容检测均返回 `xlsx`，直接传 `xls` 会被参数校验拒绝。后端在 AnyDoc 调用前使用官方格式映射，原始字节保持不变。依据：[v0.1.9 Python 格式映射](https://github.com/firecrawl/anydoc/blob/v0.1.9/python/src/lib.rs#L58)、[Excel 支持范围](https://github.com/firecrawl/anydoc/blob/v0.1.9/src/lib.rs#L45)。开发机提交 `1ca27b1`，未 push；真实上游 XLS 回归测试已验证修复前因错误参数失败、修复后通过，提交门禁 784 passed、2 skipped、6 deselected。

完整回归为 1,069 passed、13 skipped、17 warnings，1 项 error，耗时 1,107.87 秒。错误发生于 `test_wiki_terminal_failure_marks_source_document_failed` 的隔离 PostgreSQL 准备阶段，连接超时、未执行测试正文；保持代码与配置不变单项复跑，数据库准备完成，因缺少实时 Wiki 模型配置而按既有规则跳过，45.52 秒退出码 0。该项业务行为仍未验证，不将首次完整回归描述为全绿；XLS 专项及 27 份交付原件解析均通过。两次日志分别为 `anydoc-full-tests.log`、`anydoc-failed-test-rerun.log`。

## 后续接收建议

独立接收目录已准备完成，保留六张宽表、原件及原 issues，两张 warnings 已刷新。真实 `load_package().validate()` 返回零错误；CLI `plan` 使用开发机 DARPA test 库 `8cc68ae0-616a-4808-9ac8-fa985462b250`、真实管理员 ID 1、名称 `darpa-20261009-readiness`，退出码 0，14,433 份新增、0 份复用。预演只读取现有业务状态，未创建导入任务、材料或 embedding。

提醒共 4,164 条：6 条额外列、1,072 条 URL 规范化、86 条描述字段缺失、264 条原 issues 待复核、2,736 条独立项目／公告。格式检查覆盖全部 14,433 份原件，但实际正文解析只验证上述 49 份 Office；PDF 沿用全部可打开的检查，没有对 89,288 页全文执行 OCR。

后续正式接收仍需保留 IFM 无法解析、其余正文缺口、历史关系及附件来源覆盖等事项。接收校验通过不等于来源覆盖或全文处理验收通过。

本次完成解压、数据检查、URL 和格式参数修复、接收预演、官网核验、6 条正文补采、授权的数据库回写及正式包接收。整包解析已于 2026-10-11 10:00 按本人要求暂停，运行信息见前节；全量检索结果仍需在材料处理完成后验证。

## 可复核证据

证据目录为开发机批次目录下 `inspection-20261010/`。关键文件：

- `extraction.json`：归档大小、条目数和解压完成信息。
- `validation.json`：原目录直接运行现有校验器的输出。
- `core-validation.json`、`invalid-urls.csv`：按原约定字段校验后的实际错误。
- `audit-summary.json`、`original-file-inventory.csv`：表格、类型、身份、关系、原件路径及大小。
- `content-audit.json`：来源正文比对、全部 PDF 打开检查、代表性 Office 试读及覆盖统计。
- `gap-audit.json`：两张 warnings 差异、11 条占位正文、ZIP 成员逐字节匹配。
- `format-candidate-checks.json`：存疑 PPTX、无后缀 PDF、IFM 与导入字段长度检查。
- `readiness-20261010/validation.json`、`plan.json`：修复后的完整接收校验与真实知识库新增计划。
- `readiness-20261010/anydoc-format-diagnosis.json`、`anydoc-verification.json`：真实 XLS 的 API 参数对照、全部 27 XLS 与 9 份现代 Office 的解析结果；其余 Office 样本见 `sample-parsing.json`。
- `readiness-20261010/full-tests.log`、`anydoc-full-tests.log`、`anydoc-failed-test-rerun.log`：URL 与 AnyDoc 修复各自的完整回归，以及数据库准备超时项的单项复跑日志。
- `readiness-20261010/official/`、`followup-issues.csv`：官网逐条响应、203 条正文分类及 20 条问题记录；IFM 转换结果见 `ifm-conversion.json`。
- `supplement-20261010/fetch-manifest.json`、`supplement-result.json`、`markdown-verification.json`：6 条正文的重新采集时间、公告与材料 ID、文件路径和完整文字比对；同目录保存官方响应及补齐后的问题清单，补采前状态保存在 `followup-issues.before.csv`。
- 同目录保留本次检查脚本；运行环境使用后端原 `.venv`，解压单独使用隔离的 py7zr 1.1.3，没有更改项目依赖。
