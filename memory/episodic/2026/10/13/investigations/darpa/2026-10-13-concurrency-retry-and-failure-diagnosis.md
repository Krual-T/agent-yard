---
type: Research Record
title: DARPA 并发等待重试与剩余失败诊断
description: DARPA 批量解析的失败分属并发等待、摘要审核、Office 转换和图片参数四类。五份等待超时、后来十二份摘要及四份正文解析失败文档先后重新入队，两份 PPT 的资源限制已定位并调整，图片参数错误未能复现。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md
  title: DARPA 并发等待重试与剩余失败诊断（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md"
  title: "DARPA 并发等待重试与剩余失败诊断 · original-research-record"
- resource: "https://help.aliyun.com/zh/model-studio/content-security"
  title: "百炼输入输出安全护栏文档"
- resource: "https://help.aliyun.com/en/model-studio/qwen-api-via-openai-chat-completions"
  title: "OpenAI 兼容 API 文档"
- resource: "https://www.alibabacloud.com/help/en/model-studio/data-retention-policy"
  title: "数据留存政策"
---

# DARPA 并发等待重试与剩余失败诊断

批次 `darpa-20261011-flat` 共 13,922 份文档，并发上限为 5。少坤最初要求避免重启，先重试五份等待模型名额超时的文档。10:19 通过正式 retry 接口逐份重提，10:32 五份仍按原顺序等待，失败数由 19 降至 14。

### 等待名额也要有重试预算

旧逻辑首轮耗尽等待预算，后续尝试已无时间可等。独立分支提交 `16f3296` 将 `model.concurrency_timeout` 纳入临时错误，每轮重新获得等待预算。排队与 HTTP 请求合计最多四轮，保留指数退避和总时限 `5*T + max(T,10)`，T 为 120 秒时共 720 秒。`queue_attempts` 与实际 HTTP `attempts` 分开计数。真实 Redis 专项 3 项通过，提交检查 892 项通过。五份重提时正式 worker 仍用旧逻辑。

### 其余失败怎样处理

最初十份摘要失败的 929 个正文块都已入库并索引。七份需补原文摘要及后续步骤，三份只需补中文摘要。复测九份被输入审核拒绝，一份成功但未写回。知识库摘要走独立模型配置，当时未继承 Agent 的 `disable_content_safety` 设置，该账户对相关请求头的实际处理也未验证。随后正式重提的摘要增至十二份。13:02 队列完成 8,099、运行 4、等待 5,815、失败 4。

两份 PPT 的 LibreOffice 返回码都是 0，错误藏在 stderr。Convergence 受 2 GiB 地址空间限制，URSA 的 PDF 达 71.4 MiB，超过原 64 MiB 写入上限。提交 `10b0e28`、`761e4c2` 将转换输出和地址空间分别调至 100 MiB、4 GiB，向量图片输入仍限 64 MiB。新子进程直接加载源码，两份原件分别转出 2 页和 45 页 PDF。

另两份文档共九张 RGB PNG，最大约 0.88 MiB，最短边 26 像素。OCR 和图片描述共 18 次请求全部成功。历史 HTTP 400 `invalid_parameter_error` 缺少具体消息和参数，无法定位哪张图、哪一步出错。14:32 四份正文失败文档均重新入队，领取后从原件重解析，最终完成情况尚缺。

延伸阅读　[DARPA 摘要内容审核失败诊断（2026-10-13）](/episodic/2026/10/13/investigations/darpa/2026-10-13-summary-inspection-diagnosis.md) · [知识库模型内容审核选项](/semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md)

[《DARPA 并发等待重试与剩余失败诊断》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md)

据《DARPA 导入进度与失败分类》，完成12,766份时，六份不足1 MiB的文件在五分钟内集中失败，三份转换超时、三份清理目录报非空，附近采样显示I/O等待63%–83%，串行复测全部成功，支持资源争用的解释。 [DARPA 导入进度与失败分类（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/episodic/2026/10/13/darpa-import.md)
