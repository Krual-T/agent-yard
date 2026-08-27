---
type: Continuity Handoff
title: DATGS prod 网页读取故障排查
description: 恢复 2026-08-27 prod 网页阅读失败的根因、线上实现缺口和待执行修复
tags: [continuity, work, datgs, production, web-reader, jina, tavily]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T11:25:42+08:00
sources:
  - id: datgs-prod-runtime-inspection
    resource: command://ssh/datgs-backend-prod/2026-08-27-web-reader-incident
    author: system:remote
  - id: datgs-agent-chat-incident
    resource: https://datgsdev.com/chat/agent_chat?id=90e26e28-f59c-4b1c-b2d5-0ded868dc4f3
    author: human:tang-shaokun
---

# DATGS prod 网页读取故障排查

## 当前结论

- 2026-08-27 10:44 左右，agent chat `90e26e28-f59c-4b1c-b2d5-0ded868dc4f3` 多次调用网页阅读，天津市政府、应急管理部和转载站页面均返回 `WEB_FETCH_UPSTREAM_ERROR`。这不是 `gov.cn` 单站兼容问题。
- 直接故障点是 prod 配置的 Jina 代理出口：应用固定通过 `http://127.0.0.1:7890` 访问 `r.jina.ai` 和 `s.jina.ai`，mihomo 同期日志显示自动选择的上游节点先发生域名解析失败，切换节点后仍连接超时。无缓存探针确认 Jina Reader 和 Jina Search 对普通页面、政府页面均返回 request error。
- 目标源站并未宕机。prod 宿主机不经过 mihomo 直连天津市政府、应急管理部、转载站和 `example.com` 均返回 HTTP 200。
- 当前线上正文抓取没有 fallback：`web_reader` 与 `write_v6_web_reader` 最终都只调用 `JinaWebReader`。记忆中的 Jina → Tavily 兜底只存在于网络搜索，不存在于网页正文读取。
- prod 已部署的 Tavily Proxy Manager 支持 `/extract`。只读探针成功从同一个天津市政府 URL 提取约 2.5 万字符正文，证明它可以作为现成的 Reader fallback 候选。

## 代码位置与附带缺陷

- `/root/datgs-backend/server/web_search/service.py`：搜索路径实现 Jina → Tavily fallback；`fetch_web_content` 只调用 `JinaWebReader`。
- `/root/datgs-backend/server/web_search/providers/jina.py`：Jina Reader 使用 mihomo 代理，但只校验请求、状态码和 JSON，不校验正文是否非空可读。
- `/root/datgs-backend/server/agent_runtime/tools/registrants/web_reader_tools.py`：底层零成功时会返回失败对象，但部分处理路径仍可能保留顶层成功语义。
- Jina 返回 2xx 空正文时，当前实现可能把空内容视为成功并缓存 24 小时；这次已确认的是代理 request error，没有形成该 URL 的失败缓存，但该缺陷仍需一并修复。
- 2026-08-27 prod checkout 为 `main` 的 `31a3035601d4a3e5cefd28ded867c0e3eca5887f`，运行进程在 2026-08-24 22:50 左右启动，与 checkout 一致。

## 建议行动

1. 短期恢复：修复或切换 mihomo 可访问 Jina 的出口，并把 Jina 实际 API 探针加入代理健康判断；当前只测通用探测站点，不能证明 Jina 可用。
2. 根治：为正文读取增加逐 URL fallback，优先考虑现有 Tavily `/extract`；以“非空、达到最低可读质量的正文”作为成功条件，而不是只看 HTTP 2xx 或 `status=success`。
3. 缓存和返回语义：空正文与失败结果不得进入成功缓存；顶层 `success`、`success_count` 和各 URL 状态必须一致，保留每个 provider 的失败原因和 fallback 轨迹。
4. 回归测试至少覆盖：Jina request error、403/5xx/timeout、2xx 空正文、部分 URL 成功、Tavily fallback 成功、双上游失败、失败不污染 24 小时缓存、政府网页真实样例。

## 权限与现场

- 本次只进行了 SSH、日志、代码、配置元数据和外部只读探针检查；未修改 prod 配置、未切换代理节点、未重启服务、未修改代码。
- 下一步若要临时切换代理、部署代码或重启服务，需要汤少坤明确授权并确认发布路径。
