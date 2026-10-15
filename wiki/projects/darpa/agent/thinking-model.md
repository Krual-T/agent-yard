---
type: Note
title: "DARPA DeepSeek 思考模型与展示"
description: "思考字段回传、持久化与前端默认丢弃的独立边界"
status: stable
generated:
  by: process:codex
sources:
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA DeepSeek 思考模型与展示

截至 2026-10-14，对标镜鉴 `benchmarking/default` 已切换为 `deepseek/deepseek-v4-pro-thinking` 并部署；前端按本人要求默认不接收和展示思考内容，后端仍保存并向模型回传。

汤少坤报告 DeepSeek 在 LangChain 中出现 400，要求比较 `langchain-deepseek` 与所提供文章的自定义修复，并适配 DARPA Agent 展示层。代码核查发现，原公开投影只读取正文；既有回传只覆盖工具调用消息，没有覆盖带工具请求中的全部历史助手消息。

Jarvis 选择 `langchain-deepseek 1.1.1`，由库处理流式、非流式响应和 DeepSeek 消息格式，补充一个只负责回传全部助手 `reasoning_content` 的客户端子类。隔离实验确认单独使用该版本仍会丢失请求中的思考字段。公开消息增加独立思考字段与增量类型，复用现有 JSON payload、事件流和前端折叠组件；复制、下载使用正文，旧记录缺少字段时按空值读取。没有数据库迁移，也无法补回历史上已经丢失的思考文本。实现说明在后端 `docs/experience/deepseek-thinking.md`。

汤少坤随后明确要求前后端合入 `develop`、将对标镜鉴切换为思考模型并重启。`benchmarking/default` 当前使用 `deepseek/deepseek-v4-pro-thinking`。checkpoint 快照和增量写入完整保留 `additional_kwargs.reasoning_content` 字符串，包括超过默认 1 MiB 外置阈值的思考；普通附加大文本继续使用外置存储。新增真实 PostgreSQL 测试先复现字段变成引用对象，再验证修复后的完整文本恢复。最终增量门禁通过 44 项治理测试、324 项业务测试，排除 4 项 external。另用真实 DeepSeek API 验证旧普通模型答复可继续进入 thinking 工具调用，结果与思考字段均正确。

2026-10-14 21:05 左右，本地 `projects/fayu/benchmarking-work/darpa_fullstack` 和开发机 `/home/tsk/projects/darpa_fullstack` 的前后端 `develop` 已同步：前端 `d18676a`，后端 `1894d47`。开发机执行锁定依赖同步、`service/frontend-build.sh` 生产构建及 `service/run.sh` 重启完成。7000 前端登录页、7006 后端文档与 OpenAPI 均返回 200，运行 API 的消息 Schema 已含 `reasoning_content`；未执行浏览器交互验收。工作区干净，没有推送远程 Git，也没有执行正式业务数据库迁移。后端提交检查日志为隔离后端 `.test-impact/benchmark-thinking-commit.log`，发布日志为默认 fullstack 的 `service/.run/deepseek-frontend-build.log` 和 `service/.run/deepseek-restart.log`。

同日，汤少坤明确要求前端以一个参数控制思考过程显示，暂时固定为不显示，不增加控制按钮，并要求隐藏时丢弃前端的思考内容。`useAgentChat` 的 `showReasoning` 默认设为 `false`，同一个值传入 API 接收层和 `MessageList`。历史消息逐页去除 `reasoning_content` 后再汇总，SSE 完整消息去除该字段，纯思考增量不调用消息回调，不进入 React 状态更新；SSE 游标仍正常推进。正文、工具记录、结束状态与处理中提示继续更新；参数设为 `true` 可恢复思考接收和展示。后端思考保存与模型请求回传继续保留。

前端提交 `5833c13` 已同步到本地和开发机 `develop`，17 项 Agent 测试、TypeScript、改动文件 ESLint 与生产构建通过。开发机通过 `service/frontend-start.sh` 启动前端后，7000 登录页和7006 后端文档均返回200，既有后端进程正常；此次仅重启前端，检查时后端仓库 HEAD 为 `d584d30`。构建日志为 `service/.run/reasoning-filter-build.log`。

真实 DeepSeek 流式、非流式两轮工具调用及 checkpoint 恢复通过，真实 PostgreSQL／Redis 保存与回读通过；前端测试、类型检查、ESLint 与构建通过，未进行浏览器交互验收。实现细节与完整证据位于开发机后端 `docs/experience/deepseek-thinking.md`。历史提交号按[环境页](../../darpa-dev-environment.md)的映射解释。
