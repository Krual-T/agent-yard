---
type: Note
title: DATGS 南网报告图片访问故障
description: 恢复南网测试会话缺图的只读取证结果、MinIO 地址与权限问题及待修复边界
tags: [work, datgs, nanwang, images]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T19:34:50+08:00"
sources:
  - id: affected-thread
    resource: http://39.107.193.134:4520/chat/agent_chat?id=7d060216-87d1-4d9d-ae6e-6b4ab560b47d&assistant_id=policy-research
    author: project:datgs-backend
---

# DATGS 南网报告图片访问故障

2026-09-29，汤少坤要求排查南网测试会话中的缺图问题：报告缺图，却出现描述图形的大段文字，怀疑图片地址没有交接。本轮完成只读调查，未修改测试部署、对象权限、会话或报告。

## 已核实的链路

- 前端容器 `southnet-frontend-evaluation` 的 `BACKEND_PROXY_TARGET` 为 `http://127.0.0.1:16042`，对应 `southnet-datgs-v7-package-check`。
- 会话文件位于测试机 `/srv/nanwang-qa-datgs/runtime/sandboxes/7d060216-87d1-4d9d-ae6e-6b4ab560b47d/`。`workspace/报告/南方电网国际能源战略态势_20260928/图片/` 下三张 PNG 均存在。
- 达梦公开消息与工具记录证明：数据分析专家返回图片；主智能体调用 `publish_artifact` 成功发布三张图，然后交给写作。`workspace/子任务/数据分析专家_4b02af9f-b53a-5a18-a3de-b72dfc39cffb.md` 保留了交付记录。
- 初稿、终稿、`outputs/南方电网近期国际能源战略态势与应对建议.md` 和最终助手消息都含三条 Markdown 图片引用。图片交接和插入没有遗漏。
- 三条最终引用使用 `http://127.0.0.1:9000/nw-smoke/deliverables/agent-chat/images/7d060216-87d1-4d9d-ae6e-6b4ab560b47d/` 前缀，文件分别为 `e0020e586171c956-图1_国际规则关键节点时间轴.png`、`640f3f9edc00f603-图2_三组暂停期时间区间对比.png`、`e8c1f19214b81419-图3_南网跨境合作里程碑.png`。
- 在测试机直接匿名 GET 三个最终 URL，全部返回 HTTP 403；使用开发机现有存储凭据读取同一对象全部成功，PNG 文件头正确，大小分别为 372838、212732、278195 字节。查询 bucket policy 返回 `NoSuchBucketPolicy`。
- 测试前端 `src/components/agent-chat/Chat/task-drawer/TaskMarkdown.tsx:182` 调用 `createImageComponent` 未传 `processSrc`；`src/components/Image/EnlargeableImage.tsx` 直接把 URL 放入 `<img src>`。该报告展示链没有后端代取图片。

## 当前判断与修复方向

缺图存在两层确定问题：发布 URL 暴露服务端 loopback 地址，用户浏览器会访问自己的 127.0.0.1；即使解决地址可达性，对象匿名访问仍返回 403。仅改公网 IP 或补一次 Markdown 图片引用均不足以修复。

后端 `server/application/settings.py` 的 `ObjectStorageSettings.public_url()` 在 MinIO 未设 `custom_domain` 时直接拼接 endpoint、bucket 和 key，`MinioObjectStorage.public_url()` 不签名。环境参数 `OSS_CUSTOM_DOMAIN` 可指定公开地址前缀，但不能单独解决私有对象访问权限。

截图中的长段图形说明原本就在正文，不是前端失败回退。绘图委派要求编写供下游角色理解的“自足性文字描述”，写作专家交付摘要明确提到在插图处附加文字复述。修复图片加载后，图注仍宜收紧为结论和必要口径，避免把供角色交接的详细描述搬进成文；这属于另一项写作质量调整。

后续建议沿现有鉴权和文件访问能力提供浏览器可用的图片读取入口，并兼容本次已保存的旧 URL；具体实现前核实可复用接口。不要把整个 bucket 改为公开，也不要只改新链接而遗漏历史报告。本轮未生成 DOCX/PDF，未验证导出链；正式 Markdown 缺图已足以由上述访问故障解释。用户当前只要求排查，部署与历史数据修复尚未获本轮授权。

开发环境、SSH 和依赖关系见[南网独立开发环境](/semantic/entities/projects/datgs/nanwang/worktree.md)。
