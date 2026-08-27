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
- 订阅自动更新正常。`mihomo-subscription-update.timer` 每天 04:15 运行；2026-08-27 04:17 下载、语法验证、配置生效和 mihomo 重启均成功。7 月 16 日以来 systemd 记录的 46 次执行均为成功，当前配置不是长期滞留的旧订阅。
- 当前订阅有 103 个节点、5 个节点服务器域名；prod 系统 DNS 能解析其中 3 个，75 个节点依赖的另外 2 个域名解析失败。国内直连 AliDNS、DNSPod、360 和 mihomo 自身 DNS 对这两个域名均返回无 A/AAAA 记录；经当前可用代理访问 Cloudflare/Google 公共 DoH，或向 AliDNS 携带境外 ECS 子网时能得到 A 记录，但这些地址对应订阅中的 74 个不同 Trojan TCP 端口从 prod 测试全部无法建立连接。因此这批节点在当前订阅中实际不可用，不是简单替换 DNS 服务器就能恢复；DNS 配置只能硬化解析链路，真正恢复需要订阅源替换入口或在生成配置时排除不可用节点。
- Jina watchdog 曾因配置漂移失效约 42 天：脚本默认查找 `JinaProxy`，当前 mixin/runtime 已删除该组并把 Jina 交给通用 `自动选择`，此前累计产生超过 61,000 次 `mihomo group missing: JinaProxy`。2026-08-27 11:56 新增 systemd override，把监控组改为 `自动选择` 并设置 mihomo HTTP/HTTPS 代理；12:07 已出现真实 `probe_ok`，说明探测链路恢复。状态文件仍显示旧的 `last_error`，是成功路径没有清理历史错误。当前剩余缺口是 `自动选择` 为 `URLTest`，而 watchdog 的故障恢复按 `Selector` 语义调用控制器 `PUT` 手动轮换；该轮换路径尚未验证，且两个 no-auth 探针把 401 视为健康，只能证明 API 主机可达，不能证明带生产凭据的 Reader/Search 业务结果有效。
- 2026-08-27 11:47 的实时探针中，当前 `自动选择` 恰好切到可解析节点，经 mihomo 访问 Jina Reader 返回 HTTP 200；直连 Jina 仍超时。当前出口暂时恢复不代表节点池恢复，后续仍可能重新选中无法解析或无法访问 Jina 的节点。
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

1. 短期恢复：不强制新增独立 `JinaProxy`；可以让 watchdog 直接管理现有 `自动选择`，但必须统一控制模型。若由 watchdog 负责轮换，就把目标组改成可手动选择的 `Selector` 并验证候选切换；若保留 `URLTest`，就删除 watchdog 的手动轮换职责，只保留业务探测、告警或触发 URLTest 重测。Reader 与 Search 应分别用真实接口探测，并按需要验证认证和有效响应内容。
2. 硬化节点域名解析：`proxy-server-nameserver` 只保留 prod 直连可达的 DoH，避免 UDP 解析污染和响应竞争，但不能据此认定当前 75 个节点已经恢复。订阅更新后校验全部节点域名、节点端口和一条 Jina 业务探针；排除无法解析或无法连接的节点，或要求订阅源替换失效入口。
3. 根治：为正文读取增加逐 URL fallback，优先考虑现有 Tavily `/extract`；以“非空、达到最低可读质量的正文”作为成功条件，而不是只看 HTTP 2xx 或 `status=success`。
4. 缓存和返回语义：空正文与失败结果不得进入成功缓存；顶层 `success`、`success_count` 和各 URL 状态必须一致，保留每个 provider 的失败原因和 fallback 轨迹。
5. 回归测试至少覆盖：Jina request error、403/5xx/timeout、2xx 空正文、部分 URL 成功、Tavily fallback 成功、双上游失败、失败不污染 24 小时缓存、政府网页真实样例。

## 权限与现场

- 本次只进行了 SSH、日志、代码、配置元数据和外部只读探针检查；未修改 prod 配置、未切换代理节点、未重启服务、未修改代码。
- 下一步若要临时切换代理、部署代码或重启服务，需要汤少坤明确授权并确认发布路径。
