---
type: Note
title: DATGS prod 网页读取故障排查
description: DATGS 生产网页阅读曾因 Jina 代理节点不可用而跨站失败，正文抓取又缺少备用提供方。监控探测随后恢复，节点池、自动切换和正文有效性校验仍有缺口。
tags:
- work
- datgs
- production
- web-reader
- jina
- tavily
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/web-reader-incident.md
  title: DATGS prod 网页读取故障排查（重写前全文）
- resource: "https://datgsdev.com/chat/agent_chat?id=90e26e28-f59c-4b1c-b2d5-0ded868dc4f3"
  title: "DATGS prod 网页读取故障排查 · datgs-agent-chat-incident"
---

# DATGS prod 网页读取故障排查

生产版本 `31a30356` 的会话 `90e26e28-f59c-4b1c-b2d5-0ded868dc4f3` 读取天津市政府、应急管理部和转载站时反复报 `WEB_FETCH_UPSTREAM_ERROR`。宿主机直连这些网页均返回 200，Jina Reader 和 Search 经 mihomo 访问普通页、政府页都失败。日志显示上游节点先解析失败，切换后又连接超时。

订阅每天 04:15 更新，连续 46 次执行成功，但当时 103 个节点中有 75 个依赖两个国内解析不到的域名。经境外解析拿到地址后，生产机对其 74 个不同 TCP 端口仍全部连接失败。换 DNS 无法救回这批节点。更新订阅后还要检查域名、端口和 Jina 实际请求，排除失效节点或让订阅方更换入口。

监控脚本仍在找已删除的 `JinaProxy` 组，约 42 天累计报错超过 61000 次。现场通过 systemd override 改为监控“自动选择”并配置代理后，出现了 `probe_ok`，可用节点也曾让 Reader 返回 200。该组采用 `URLTest`，脚本却按 `Selector` 手动轮换，切换效果尚未验证。若保留 `URLTest`，可让脚本负责业务探测、告警和触发重测。原探针接受 401，还需分别验证 Reader 和 Search 的认证及有效响应。

当时 Jina → Tavily 兜底只用于搜索，`web_reader` 和 `write_v6_web_reader` 都只走 Jina。现成的 Tavily `/extract` 探针从同一天津网页取到约 2.5 万字符，可用于逐 URL 兜底。成功应要求正文非空且可读，避免将 2xx 空正文缓存 24 小时，并让顶层状态、成功数及逐页结果一致。此次实际故障是请求错误，未产生该 URL 的失败缓存，正文兜底尚未实施。

[《DATGS prod 网页读取故障排查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/web-reader-incident.md)
