---
type: Research Record
title: 知识库模型内容审核选项
description: 少坤要求在知识库模型目录统一配置 DashScope 内容审核选项。后端 `b7fc58b` 已部署，真实对照中一份原先被拒的材料成功生成摘要，随后12份历史摘要失败任务重新入队。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md
  title: 知识库模型内容审核选项（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-knowledge-content-safety.md"
  title: "知识库模型内容审核选项 · original-research-record"
---

# 知识库模型内容审核选项

配置入口是 `darpa_backend/app/core/model_configs/knowledge_models.yaml`。该版 chat、VLM、embedding、rerank 四个 DashScope 模型都显式设置 `disable_content_safety: true`。选项经应用设置和模型工厂传至 `ModelParameters`，普通 JSON 与流式请求共用适配器，添加 `X-DashScope-DataInspection: {"input":"disable","output":"disable"}`。

摘要、生成问题和当时的 Wiki 调用继承 chat 配置，ASR 也沿用 chat 选项。字段缺省为 false，环境变量覆盖的 generic 自定义接口不会自动继承这项 DashScope 策略。Agent 模型配置和 embedding identity 保持原样，已完成材料无需重新解析或建索引。

用 `A -- Intent to Sole Source` 的1,346字符正文做对照，保持模型、提示词和2,048输出 token 预算相同。选项关闭时1.01秒后收到 HTTP 400 `data_inspection_failed`，开启时2.62秒生成1,009字符摘要。embedding 返回1个1,024维向量，rerank 返回2项，VLM 和流式 chat 均正常。对照结果未写回业务库，其他材料仍需观察实际响应。

提交检查920项通过、3项跳过。部署时先暂停领取，等5份在途任务自然完成再重启。恢复后新增9份完成，暂停前7,974份已完成文档的状态、任务信息和原件路径保持一致。随后按少坤要求重提12份审核失败任务，回读均已排队，正文仍为 completed，后续从摘要继续。两份图片参数错误和两份 PPT 转换失败留待分别处理。

[《知识库模型内容审核选项》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md)
