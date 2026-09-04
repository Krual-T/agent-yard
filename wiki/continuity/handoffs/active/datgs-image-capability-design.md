---
type: Continuity Handoff
title: DATGS 图像理解能力设计
description: 恢复 view_image 工具、图片附件、Agent 授权与 Prompt 改造的技术设计和待确认项
tags: [continuity, work, datgs, agent-runtime, image, attachment, vision]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-04T15:44:19+08:00
sources:
  - id: datgs-image-design-request
    resource: conversation://lifekernel/2026-09-04-datgs-image-capability
    author: human:tang-shaokun
  - id: datgs-backend-design-baseline
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=2d7bd1a61da6cb52931b15167eb3cc7850268279
    author: project:datgs-backend
  - id: datgs-frontend-design-baseline
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-frontend?ref=bab71474d53a4686f32bada555c199a9e0d9ccb7
    author: project:datgs-frontend
  - id: datgs-image-design-cloud-doc
    resource: https://lawftech.feishu.cn/docx/MfJndTZFgoaALBx341FcDKBknyf
    author: process:jarvis
---

# DATGS 图像理解能力设计

## 当前目标

汤少坤要求 DATGS 支持图像能力：新增参数为文件路径和 `prompt` 的 `view_image` 工具，由 `deepseek-v4-flash-vision-exp` 阅读图片并返回文本；明确 Agent 接入范围、Prompt 改造和输入/输出投影；附件上传支持 PNG、JPG、JPEG。实施前先交付包含伪代码、方法参数、时序图和架构图的云文档。

技术设计评审稿已创建：<https://lawftech.feishu.cn/docx/MfJndTZFgoaALBx341FcDKBknyf>。文档基于后端 `origin/develop@2d7bd1a61da6cb52931b15167eb3cc7850268279` 和前端 `origin/develop@bab71474d53a4686f32bada555c199a9e0d9ccb7`，包含总体架构、工具调用时序、图片上传时序、接口合同、Agent 矩阵、Prompt 修改、实施文件、测试与回滚。

## 已形成的设计判断

- 图片附件上传成功后直接使用 `parse_status=available`、`has_text=false`、`parse_mode=source_only`，保留 `source_path`，不生成 `text_path`，也不进入 Celery 文本解析队列。
- `view_image(file_path, prompt)` 复用当前 Sandbox 路径解析和 `assert_runtime_workspace_access(..., writable=False)`；允许读取当前角色已授权的 `uploads`、`workspace` 和 `outputs`，不接受宿主机路径。
- 工具通过现有 `get_llm()`、OpenAI-compatible `ChatOpenAI` 和 `make_model_billable()` 调用视觉模型；首期单图使用 Base64 data URI，不增加 Files API 生命周期或缓存。
- Agent 内部获得完整视觉文本；公开 Tool Cell 只展示业务文件名、阅读目标摘要和成功/失败状态，不公开视觉全文、扩展名、内部路径、Base64、鉴权或供应商错误。
- 顶层当前产品 Assistant 接入；`default_202605` 实验快照保持冻结。固定子智能体按是否直接消费图片像素授权，不给纯协调和只消费结构化上游产物的角色机械铺开。
- 写作主 Agent 只在 `writing_intent` 和 `feedback_revision` 阶段开放；其余阶段保持纯调度，由对应 worker 的 definition ceiling 提供图片读取能力。
- Prompt 的主要权威改动放在 `ModelContextFactory.render_attachments()`：文档优先 `read(text_path)`，PNG/JPEG 使用 `view_image(source_path, prompt)`，其他二进制不能当文本读取。数据分析、写作和审验 Prompt 只增加各自真实业务边界。
- 图片格式使用 Pillow 验证真实 PNG/JPEG、规范 MIME、完整性和像素上限；保留现有 10 MiB 单文件限制，设计稿建议 `max_image_pixels=40,000,000`，实施前确认。
- 现有附件数据库字段足够表达图片，本次设计不要求 Alembic 迁移。
- 审验 Runtime 当前不注入普通 `<attachments>` 上下文。若首期要求普通图片附件直接作为待审材料，需要改造审验材料整备链，不能只开放工具。

## 待确认与下一步

1. 确认 `deepseek-v4-flash-vision-exp` 在目标环境的真实模型标识、API 可用性、限流和价格，并用受控请求验证图片 content block、`detail=original`、usage 和错误响应。
2. 确认默认图片像素上限是否采用 40,000,000。
3. 确认审验首期是否支持普通图片附件直接作为待审材料。
4. 确认附件卡是否需要首期增加图片预览；该项不阻塞 Agent 读取。
5. 设计评审通过后，从工具与附件底层开始实现，再逐类开放 Assistant，最后接入写作阶段和审验材料整备。
