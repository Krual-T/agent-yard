# DARPA 文档队列验证与导入

## 验证结果

2026-10-12，用户授权运行测试、构建前端、启动前后端并开始整包导入。

- 完整后端回归执行 1,170 项，首次结果为 1,152 passed、4 failed、13 skipped、1 error，耗时 1,928 秒。
- 4 项失败来自测试仍按同步处理或未区分待办任务类型：配置重处理、文档删除、Wiki ingest 待办和 Wiki 失败转移。修正后文档消费者 2 passed，Wiki 文件 4 passed、9 skipped；未修改生产逻辑。
- 1 项 error 为隔离 PostgreSQL 建连超时；文件复验环境正常，该例按缺少真实 Wiki 模型配置跳过。不能声称真实 Wiki 模型链路全部验收。
- 最终提交门禁 838 passed、2 skipped、6 deselected；governance 通过。
- 专项包括真实 PostgreSQL/Redis 队列 8 项、真实 Celery worker 2 项、类型与目录边界 20 项、导入/恢复/检索 58 项、真实 embedding/CLI 2 项、图片失败与取消 2 项。旧 DOC 转 DOCX、无正文转 PDF、解析与启动相关测试通过。
- 前端 TypeScript 通过；正式构建退出码 0，56/56 页面生成。

远端证据目录：`/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/queue-release-20261012/`。主要日志为 `full-tests.log`、`queue-consumers-final.log`、`wiki-pending-consumers-final.log`、`consumer-commit-gate.log`、`frontend-build.log`。

## 运行与隔离

开发机 `fayu-dev-tsk`，后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`。迁移已应用至 `20261012_0049`；根据已有交付接收历史，正式库与测试库均转换为 `darpa`。

用户指定保留云 Redis，将 broker、结果、缓存分别切到 DB 75、76、77。切换前这三个库均无数据和 Celery worker 注册，DB 75 存在其他机器的读取连接；启动后 DB 75 仅发现本开发机 worker 注册和领取连接。原 DB 70 存在另一台机器的 worker，未清理或修改其数据。逻辑数据库隔离不代表独占 Redis 实例或网络权限隔离。

使用 `service/run.sh` 启动 API 7006、Celery worker、受管 beat、前端 7000。认证后的健康接口返回数据库 connected，任务列表接口成功，前端 `/login` 返回 HTTP 200。

私网访问：`http://100.92.227.64:15016/knowledge-bases`。选择“DARPA 项目与公告知识库”后进入“后台任务”，可按状态、批次和名称筛选，查看阶段、耗时及错误，失败可重新入队，暂停可恢复。

## 正式导入

- 知识库：`3b310c70-d348-4d11-ad19-830b988f7004`。
- 批次：`darpa-20261011-flat`；actor ID 1；并发上限 5。
- 包目录：后端 `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-flat-20261011`。
- 预演：13,922 new、0 reused、0 errors；沿用交付校验的 4,164 warnings。517 份来源 ZIP 仅作归档，不进入解析任务。
- 正式 `import --yes --concurrency 5` 已完成接收与登记：accepted 13,922、queued 13,922。导入日志 `import.log`，退出码文件 `import.exit`。
- 2026-10-12 17:36（北京时间）首批运行快照：completed 3、running 4、queued 13,915，failed/retrying/cancelled/unprocessed 均为 0；队列未暂停，数据库有效领取数 4、并发上限 5。任务仍持续执行，此快照不代表整包处理完成。证据为 `live-import-started.json`。

## 提交

后端：`21fc2f8` 材料目录分页、`4f2d3a7` DARPA 类型与持久文档队列、`f8870be` 队列消费者测试；前端 `7998fa2`。均未推送。其他 Agent 的 `app/modules/knowledge/TODOS.md` 保留原工作区状态。
