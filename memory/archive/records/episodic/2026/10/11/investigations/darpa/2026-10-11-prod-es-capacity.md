---
type: Research Record
title: "prod ES 容量与 DARPA 配置切换核对"
description: "研究记录：prod ES 容量与 DARPA 配置切换核对；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-prod-es-capacity.md"
    author: project:lifekernel
---

# prod ES 容量与 DARPA 配置切换核对

2026-10-11 22:59（北京时间），按本人“切换一下，然后盘点之前解析问题”的要求，开发机 DARPA 已从 `algorag-22m` 切换到独立的 `algorag-prod-6ys`，API 和 Celery 已重启，应用连接、建索引、写入、读取和删除验证通过。整包解析保持暂停，正式库与测试库均为 0 份文档。历史问题见[解析问题盘点](/episodic/2026/10/11/investigations/darpa/2026-10-11-parsing-issues-inventory.md)。

22:41 的前轮检查从开发机 `fayu-dev-tsk` 只读查询该应用，当时未修改配置。下面的容量数字为该轮快照；22:59 新建 DARPA 空索引后，物理索引数量增加 1。密码通过关闭回显的交互输入提供，本轮仅写入开发机后端 `.env`，未进入脚本、报告或 Git。

## 当前容量

`/_all/_stats` 返回 228 个分片全部查询成功；以下以主分片口径为主：

| 项目 | 返回值 |
| --- | ---: |
| 物理索引 | 77 |
| 活跃 ES 文档记录 | 212,287 |
| 已标记删除、待合并的 ES 记录 | 14,123 |
| dense_vector.value_count | 224,869 |
| 向量 estimated_memory_usage_in_bytes | 245,556,948 字节，约 0.246 GB／234.18 MiB |
| 含副本的向量内存估算 | 491,113,896 字节，约 0.491 GB／468.36 MiB |
| 索引磁盘存储，不含副本 | 5,793,230,163 字节，约 5.79 GB |
| 索引磁盘存储，含副本 | 11,586,460,326 字节，约 11.59 GB |

77 个向量 mapping 均为 `q_1024_vec`、1024 维、`int8_hnsw`、`m=16`。向量 `value_count` 包含未合并删除项，不能将它当作当前有效检索记录数或原始文件数量。内存数据为 ES 返回的估算字段；未取得阿里云控制台计费内存或应用向量内存上限，不将旧应用的 3 GB 套用到 prod。

完整索引 settings 回读均为 `index.blocks.read_only_allow_delete=false`；可见索引级内存限制为 1 或 2 GB，不能将其作为整个应用的配额。初次按 flat settings 名称过滤的请求返回空对象，后续通过无过滤查询确认真实设置。

`/_nodes/stats` 返回 `mock-node-*`、示例时间戳与占位 JVM 数值，未将其计入真实内存。应用级资源监控和计费配额分别见[阿里云监控说明](https://help.aliyun.com/zh/es/user-guide/view-monitoring-center-of-search-enhanced-applications)和[配额说明](https://help.aliyun.com/zh/es/user-guide/adjust-service-quota)。当前估算明显小于原共享应用的数据规模，但尚不能保证 DARPA 整包重新解析后的容量足够。

## 配置切换与验证

已读 `/home/tsk/projects/darpa_fullstack/darpa_backend/app/core/settings.py`、`knowledge/integrations/credentials.py`、`knowledge/indexing/elasticsearch_vector_store.py` 及 Celery 初始化代码。知识库使用应用级 ES 配置，没有每库持久化的旧 endpoint 需要迁移。后端根目录 `.env` 已精确更新以下四项，使用 dotenv 库编辑并确认其他字段值及文件权限保持原样：

- `KNOWLEDGE_ELASTICSEARCH_ENDPOINT`：目标为 `http://algorag-prod-6ys.public.cn-beijing.es-serverless.aliyuncs.com:9200`。
- `KNOWLEDGE_ELASTICSEARCH_USERNAME`、`KNOWLEDGE_ELASTICSEARCH_PASSWORD`：对应目标账号，密码不写入报告。
- `KNOWLEDGE_TRUSTED_VECTOR_STORE_ORIGINS`：已改为目标 origin。

索引名继续使用 `darpa_knowledge_chunks`。重启前 Celery active／reserved 均为空。使用项目既有 `service/backend-start.sh start` 完成原进程优雅退出及服务重启，保留其他服务与 Docker；新 supervisor PID 为 3119586、Gunicorn 为 3119617、Celery 为 3119619。API 后端及 Celery worker 在启动时重新读取设置，重启前后相关进程均无上述四项环境覆盖。后续新启动的导入 CLI 同样读取新配置。

使用应用实际的 `configured_vector_store()`、`CredentialCipher`、`SafeParserHTTPTransport` 及 `ensure_index()` 完成验证：

- 目标认证成功，ES 8.17.0。
- 创建 DARPA 专属索引成功，主分片 1、副本 1，索引健康 green。
- 向量字段为 1024 维、cosine、`int8_hnsw`、m=16。
- 写入 1 条明确标记的临时配置验证记录，读回成功，然后精确删除该记录，回读 ES 文档数为 0；未写入模型向量或重跑全文解析。
- 只读回查数据库，四条知识库定义仍保留，全部文档数为 0；正式库与测试库保持 active，历史两库原删除状态不变。

上述验证确认配置、认证、映射及实际写入权限；未验证整包处理后的容量、模型调用或全文检索质量。没有改动 `algorag_*` 索引，也没有恢复已停止的导入 CLI。

DARPA 知识库当前为空，后续仍需执行重新导入解析；修改配置不会自行创建已清空的文档和向量。

原始指标保存在开发机 `data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/prod-es-capacity-20261011.json`，仅包含配置中的非敏感定位信息、mapping 和统计指标。

切换验证回执保存在同目录 `prod-es-switch-20261011.json`，临时操作脚本在后端 `.test-impact/darpa-readiness-20261010/switch_prod_es.py`；脚本不含凭据。远端 `.env` 未加入版本控制，既有 7 个后端分页文件的暂存状态保持原样。
