# prod ES 容量与 DARPA 配置切换核对

2026-10-11 22:41（北京时间），从开发机 `fayu-dev-tsk` 只读查询用户提供的 `algorag-prod-6ys` ES Serverless 应用。该应用与 DARPA 原先使用的 `algorag-22m` 独立。本次未修改 `.env`、重启服务、创建索引或导入数据。密码通过关闭回显的交互输入提供，未保存到脚本、报告或配置文件。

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

## 配置切换条件

已读 `/home/tsk/projects/darpa_fullstack/darpa_backend/app/core/settings.py`、`knowledge/integrations/credentials.py`、`knowledge/indexing/elasticsearch_vector_store.py` 及 Celery 初始化代码。知识库使用应用级 ES 配置，没有每库持久化的旧 endpoint 需要迁移。后端根目录 `.env` 中应更新：

- `KNOWLEDGE_ELASTICSEARCH_ENDPOINT`：目标为 `http://algorag-prod-6ys.public.cn-beijing.es-serverless.aliyuncs.com:9200`。
- `KNOWLEDGE_ELASTICSEARCH_USERNAME`、`KNOWLEDGE_ELASTICSEARCH_PASSWORD`：对应目标账号，密码不写入报告。
- `KNOWLEDGE_TRUSTED_VECTOR_STORE_ORIGINS`：当前保存旧 origin，切换时一并改为目标 origin。

索引名继续使用 `darpa_knowledge_chunks`。API 后端及 Celery worker 在启动时读取设置，修改后须重启相关进程；之后启动的导入 CLI 会重新读取配置。需要保证进程环境变量没有覆盖 `.env`。实际写入权限与自动建索引能力尚未验证，当前仅完成只读认证和容量查询。

DARPA 知识库当前为空，后续仍需执行重新导入解析；修改配置不会自行创建已清空的文档和向量。

原始指标保存在开发机 `data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/prod-es-capacity-20261011.json`，仅包含配置中的非敏感定位信息、mapping 和统计指标。
