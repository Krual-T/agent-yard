---
type: Note
title: DARPA 10月19日发布前检查快照
description: DARPA test 发布预检确认开发机与测试机按设计共用 PostgreSQL，三组服务配置已写入，尚未部署新版或重启进程。切换仍需处理 Elasticsearch 白名单、Redis 编号、知识文件路径、Celery 向 Taskiq 的交接及来源不明的 Nginx 规则。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/deployment/preflight-2026-10-19.md
  title: DARPA 10月19日发布前检查快照（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/darpa/test-deployment-preflight.md"
  title: "DARPA 10月19日发布前检查快照 · original-record-1"
- resource: "conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115"
  title: "会话"
- resource: "https://help.aliyun.com/en/redis/support/what-is-the-size-of-each-database-on-an-apsaradb-for-redis-instance-and-how-can-i-choose-databases"
  title: "官方说明"
---

# DARPA 10月19日发布前检查快照

在 DARPA test 从 Celery 切换到 Taskiq 的发布准备中，我先只读核查了机器和共享服务。少坤确认两端共用 PostgreSQL，授权同步 Elasticsearch、PaddleOCR 和 Langfuse 共 12 项配置。配置已写入旧 release 的 `.env` 并读回验证，旧版能正常加载。PaddleOCR 健康检查通过，复用开发机 Langfuse 4.59.0 的 DARPA 项目，环境名为 `test`，项目认证通过。进程未重启，尚未验证解析和轨迹采集。Elasticsearch 请求仍因 test 公网 IP 未进白名单返回 403。

## 共享资源与文件

共用的 PostgreSQL 16.10 约 15 GB，迁移已到 `20261018_0058`。回退旧代码无法还原数据库，发布前还缺可恢复备份的确认。

Redis 同实例、端口 6379。按 broker、结果、缓存排列，test 用 73／74／75，开发机用 75／76／77，75 用途重叠。实例只支持 DB0–255，少坤提出的 5000–5002 均越界。另查的 70 有 14 个 Celery 绑定集合，71 为空，72 有 17 个沙箱状态键，归属未明。我建议用当时为空且无连接的 80／81／82，尚未定案。切换要同步 `.env` 和会覆盖它的 `production.env`。

旧 release 的 `data_base/knowledge_objects` 约 8.7 GiB，56,381 条未删除资源中最新 50 条均找到同大小文件。新版默认读 `data/knowledge/objects`。数据库保存相对路径，指定 `KNOWLEDGE_ROOT_PATH` 和 `KNOWLEDGE_LOCAL_STORAGE_SUBDIR` 指向现有文件即可复用。若仍依赖旧目录，清理 release 时须保留数据。

## 进程切换

测试机 4 核、可用内存约 3.1 GiB，同机还有其他业务。正式前端、demo、后端沿用 5000／51888／6006，7006 已被占用。旧队列抽查未见积压，生产者仍在运行。切换前须暂停投递、确认排空并停止 Celery 和 beat，再统一启动 API、业务与维护 worker、scheduler。Nginx 另有来源未明的外部代理规则，当时未核清。新版发布、负载和业务验收均未执行。

延伸阅读　[Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md) · [DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md) · [DARPA 知识库配置、归属与材料界面](/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md) · [DARPA 开发环境历史与提交映射](/semantic/entities/projects/darpa/development-history.md)

[《DARPA 10月19日发布前检查快照》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/deployment/preflight-2026-10-19.md)
