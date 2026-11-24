---
type: Research Record
title: "知识库模型内容审核选项"
description: "研究记录：知识库模型内容审核选项；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-knowledge-content-safety.md"
    author: project:lifekernel
---

# 知识库模型内容审核选项

2026-10-13，用户要求知识库模型都配置 `disable_content_safety: true`，并明确配置入口为 `darpa_backend/app/core/model_configs/knowledge_models.yaml`。

## 实现

后端提交 `b7fc58b`，独立工作树 `.test-impact/worktrees/knowledge-content-safety`，分支 `codex/knowledge-content-safety`，基于 `3d41d89`。

- YAML 的 chat、VLM、embedding、rerank 四个 DashScope 模型均显式设置 `disable_content_safety: true`。
- `KnowledgeModelEndpoint` 接受该字段，应用设置保留各角色的配置，模型工厂将值传给 `ModelParameters`。
- `GenericModelAdapter` 为启用此选项的请求添加 `X-DashScope-DataInspection: {"input":"disable","output":"disable"}`；普通 JSON 和流式请求共用此入口。
- 摘要、生成问题、Wiki 等复用 chat 模型的知识库调用继承相同配置。ASR 沿现有模型配置关系继承 chat 选项；当前没有独立 ASR 目录项。
- 应用设置中使用环境变量覆盖为 generic provider 的自定义接口不自动继承 DashScope 专属策略。字段缺省值为 false，当前四个模型通过 YAML 显式开启；配置为 false 时不自动添加请求头。
- 不修改 Agent 模型目录，不改变 embedding identity，也不触发已完成文档重新解析或索引重建。

生产代码涉及 YAML、`app/core/settings.py`、`model_factory/model_schemas.py`、`model_factory/model_runtime.py`。

## 验证

配置回归先在原代码复现 `KnowledgeSettings` 不包含该字段。实现后统一执行 `quality_gate.py commit --staged`：920 passed、3 skipped、6 deselected，196.12秒；包含角色配置传递、true/false、generic接口，以及真实本机HTTP与SSE请求头检查。没有运行全仓回归。

使用正式配置和同一份已失败材料 `A -- Intent to Sole Source`（`8a56c605-d799-48d7-9db7-ea4451bc39d9`）进行真实供应商对照：相同模型、提示词、1,346字符正文和2048输出token预算，唯一改变为此选项。

| 配置 | 结果 |
| --- | --- |
| false | 1.01秒，供应商HTTP400、`data_inspection_failed` |
| true | 2.62秒，生成1,009字符摘要，finish_reason=stop |

同时通过真实接口确认带请求头的 embedding 返回1个1024维向量，rerank 返回2项，VLM 返回114字符，流式chat正常结束。当前四个模型均从正式配置解析出 provider=dashscope、disable_content_safety=true。

这些诊断只读取正式文档和正文，调用结果未写回业务数据库，未改变失败文档状态。对照证明该账户与模型在这份材料上接受该设置并成功完成；没有据此保证所有材料或所有审核规则均会放行。

证据保留在独立工作树 `.test-impact/content-safety-red.log`、`content-safety-gate.log`、`content-safety-live.log`、`content-safety-other-roles.log`，无凭据输出。

## 部署

按用户此前“可以自行判断暂停和重启，但不影响正在执行任务”的授权部署。

- 12:41:20 暂停领取，完成7,974、执行中5、等待5,927、失败16。随后停止worker消费新消息，现有任务继续执行。
- 12:42:33，五份文档全部自然完成；Celery active、reserved、scheduled清空。没有revoke或清理消息。
- 正式分支fast-forward到 `b7fc58b`。原主Prompt、TODOS及暂存区diff与本次部署前副本一致，其他agent的修改保持原样。
- 使用既有 `service/backend-start.sh` 重启服务组，端口保持7006；旧服务 `forced_processes=0`。12:44:54就绪，supervisor3524257、API3524338、Celery3524340、beat3524342。一个prefork worker、五个子进程，Redis继续75／76／77。
- 12:45:34恢复原队列配置；完成7,979、等待5,927、失败16。暂停前7,974份完成文档的parse_status、document_task metadata及原件路径全部一致。
- 12:46:25复查完成7,988、执行中5、等待5,913、失败16，未暂停；恢复后新增9份完成，历史快照仍全部一致。
- 本轮未重提历史失败文档，真实摘要对照结果没有写回。后续通过任务retry入口补做摘要及未完成步骤。

正式后端证据位于 `.test-impact/content-safety-deploy-*.json` 和 `.test-impact/content-safety-deploy-restart.log`。

## 历史摘要失败重新入队

2026-10-13 12:55:01–02，按用户要求，通过正式单文档 retry API 将此前12份 `data_inspection_failed` 摘要失败任务重新入队。逐份返回 `accepted=true, queued=1`，数据库回读12份均为 queued，正文 `parse_status=completed` 保持不变。按原队列顺序等待，后续执行跳过已完成正文，继续摘要及未完成步骤；此次回读只证明重新入队，不代表摘要已完成。

目标为 `198ebbab`、`2c1f5589`、`3ba7a9a5`、`48b04683`、`49380ca3`、`66aeea98`、`6e418138`、`78b3c5d6`、`78bc32f6`、`7ca027ad`、`813214f6`、`8a56c605`。完整ID与精确目标校验保存在正式后端 `.test-impact/darpa-retry-summaries-20261013.py`；该脚本为已经执行的变更脚本，不应重复运行。两份图片参数错误和两份PPT转换失败没有随本次摘要重试入队。
