---
type: Note
title: DATGS 南网报告图片访问故障
description: 南网国际能源战略报告的三张图都已生成、发布并插入正文，但链接指向浏览器本机，存储对象又拒绝匿名读取。大段图形说明由写作环节主动加入，图片恢复后仍会保留。
tags:
- work
- datgs
- nanwang
- images
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/report-images.md
  title: DATGS 南网报告图片访问故障（重写前全文）
- resource: "http://39.107.193.134:4520/chat/agent_chat?id=7d060216-87d1-4d9d-ae6e-6b4ab560b47d&assistant_id=policy-research"
  title: "DATGS 南网报告图片访问故障 · affected-thread"
---

# DATGS 南网报告图片访问故障

少坤看到《南方电网近期国际能源战略态势与应对建议》缺图，却有大段图形描述，怀疑图片地址在角色交接时遗漏。我核对了旧测试会话，数据分析专家交付了国际规则时间轴、三组暂停期对比和南网跨境合作里程碑三张 PNG。主智能体通过 `publish_artifact` 发布成功，初稿、终稿、输出文件和最终消息都有三条图片引用。

图片在浏览器端遇到两道障碍。发布链接以 `http://127.0.0.1:9000/nw-smoke/` 开头，前端将原地址直接交给 `<img>`，用户浏览器会访问自己的电脑。即使在测试机上匿名读取，三个地址也全部返回 HTTP 403。经授权读取同一批对象均成功，PNG 文件头正常，大小依次为 372838、212732、278195 字节。

该版 MinIO 在未配置 `custom_domain` 时直接拼接存储端点、桶名和对象路径，生成的地址没有签名。`OSS_CUSTOM_DOMAIN` 能调整地址前缀，私有对象仍需要访问授权。建议复用现有鉴权和文件读取能力，给浏览器提供可访问的入口，并兼容历史报告中已保存的旧地址，保持存储桶私有。

绘图委派要求提供供下游理解的“自足性文字描述”，写作专家又把复述放进了正文。图注可收紧到结论和必要口径。此次只排查了 Markdown 展示，未改部署、权限或历史报告，DOCX 和 PDF 导出尚未验证。

延伸阅读　[DATGS 南网独立开发环境](/semantic/entities/projects/datgs/nanwang/worktree.md)

[《DATGS 南网报告图片访问故障》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/report-images.md)
