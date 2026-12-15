---
type: Note
title: DATGS 生产问答残句被标为完成
description: 'DATGS 生产问答连续出现带正常 `stop` 信号的残句，后端照常标记 `completed`。少坤随后限定了百炼模型切换范围，PR #824 已推送，排查结束时尚未合并或部署，残句的生成原因仍未查明。'
tags:
- work
- datgs
- production
- agent-runtime
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/short-answer-stop.md
  title: DATGS 生产问答残句被标为完成（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/824"
  title: "DATGS 生产问答残句被标为完成 · PR #824"
- resource: "https://api-docs.deepseek.com/api/create-chat-completion/"
  title: "DeepSeek 官方接口文档"
---

# DATGS 生产问答残句被标为完成

## 残句怎样进入完成状态

生产线程 `28dddc43-7a39-4b8a-b35e-4d8dd0a943de` 有三次最终模型调用，输入分别为 355240、357238、398008 token，输出只有 16、14、1 token。前两次讲“建设必要性”时分别停在“为”和“主”，最后一次只返回“补”。Langfuse 最终消息与用户看到的内容一致，三次均无工具调用、无错误，`finish_reason=stop`。远端 Codex 核实，其中一轮已完成文件修改与复核，残缺的是交付说明，另一轮只做了搜索，缺少调研结论。

当时的续写中间件只处理 `length`，且只装配给审验助手。默认问答在事件流正常结束、工具及业务阶段收尾后就写入 `completed`，没有检查答案是否完整。

三次调用都走 DeepSeek 官方的 `deepseek/deepseek-flash`，配置关闭了思考。官方定义的过滤信号为 `content_filter`，此次未见。长上下文也只是待验证假设，相邻轮次输入近 42 万 token 仍正常，更早一次达 726095 token。适合用相同输入、压缩上下文和替代模型做隔离对照。若增加恢复逻辑，需要识别合法短答、限制重试，并避免重复执行已经完成的写操作。

## 百炼切换的实际范围

按少坤确定的范围，PR #824 只将非 VIP 的 `default`、`quick-insight` 主入口切到 `dashscope/deepseek-v4-pro`，这两个入口的静态继承角色及动态创建、恢复的继承角色用百炼 Flash。模型在装配时按入口解析，避免共享角色影响 AI4SS。数据分析、绘图保留显式 GLM，VIP 和其他领域入口保持原配置。

修正提交 `0adfd722` 已推送到目标为 `develop` 的 PR。单 worker 推送门禁通过 1812 项，按原策略排除 209 项。四 worker 曾在内存占用约 28/30 GB 时反复异常退出，资源紧张时宜用 `--workers 1`。测试核实了百炼客户端发送关闭输入、输出检查的请求头，未实测供应商行为或生成质量。

[《DATGS 生产问答残句被标为完成》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/short-answer-stop.md)
