---
type: Note
title: Fayu 周报：2026-11-02 当周
description: 2026 年 11 月 2 日至 8 日，AI4SS 空间知识库 v2 接通原件分析、成果收藏和 Wiki 维护。DATGS 改为事件驱动接续消息，并解决共享数据库的运行锁冲突及 Elasticsearch 故障。
tags:
- fayu
- weekly-report
- ai4ss
- datgs
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-02.md
  title: Fayu 周报：2026-11-02 当周（重写前全文）
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md"
  title: "AI4SS 文件清理与预览问题"
- resource: "/semantic/entities/projects/datgs/2026-11-02-development-sync.md"
  title: "AI4SS 开发同步（2026年11月2日）"
- resource: "/episodic/2026/11/06/datgs-delivery.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md"
  title: "DATGS Wiki 的生成链路、并发与冲突"
- resource: "https://lawftech.feishu.cn/wiki/GYtKwtNFViHI9hkv5JTc6q93n7c"
  title: "本周公司周报1102🏷️1106，已按本人授权写入汤少坤一行，revision33核对正文、计划及PR链接"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019"
  title: "11月2日至8日箴研与知识库开发小组记录，读取117条且分页完整"
- resource: "https://lawftech.feishu.cn/wiki/GYtKwtNFViHI9hkv5JTc6q93n7c#doxcng2uL9fIicMkawV20K6OiLb"
  title: "Fayu 周报：2026-11-02 当周 · 《1102🏷️1106》"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/992"
  title: "feat(ai4ss): 实现空间知识库 v2 与可追溯分析"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1366"
  title: "feat(ai4ss): 接入空间资料、知识素材与 Wiki 工作台"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1001"
  title: "fix(ai4ss): 直接迁入 DARPA 分层 Wiki 生成器"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1330"
  title: "【Opt】精简AI4SS文件预览工具栏并统一下载菜单"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1327"
  title: "修复 AI4SS 右侧任务列表滚动并固定知识素材"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1328"
  title: "修复 AI4SS 页签过渡并补齐对话管理和创建表单"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1329"
  title: "修复 AI4SS 页签滑动时背景遮挡图标"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1342"
  title: "fix(ai4ss): 修复页签滑动时右侧圆角露白"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344"
  title: "fix(ai4ss): 统一页签悬停轮廓与选中叠层"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1339"
  title: "refactor(ai4ss): 按既有 Page 组件模式统一对话能力"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/973"
  title: "refactor(agent): 按消息和轮次事件接续消息盒子"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/998"
  title: "fix(ai4ss): 支持 Elasticsearch 用户名密码认证"
---

# Fayu 周报：2026-11-02 当周

## 空间里的资料怎样成为可复用成果

同一研究空间的项目共享原件，项目成果和对话选段经主动收藏回到空间。知识库 v2 设计涵盖 14 张表，保留原始格式，由 Celery 异步解析、分块、建关键词与向量索引并生成 Wiki。向量请求按 10 条分批，处理进度和失败任务可恢复。

项目 Agent 按授权在 Sandbox 用 Python 或 R 分析原件。真实任务读取 CSV 和方法说明，生成六行占比，逐行复算一致。收藏保存消息、执行及文件快照，即使同路径文件被覆盖，仍可下载当时的输入、脚本和结果。Wiki 支持编辑、版本冲突处理和历史恢复，后台更新保护人工或受托 Agent 维护的正文。

从 DARPA 迁入的分层生成器先提取实体和概念，再按 slug 归组、摘要、逐页撰写。33 个分块的长文隔离回放调用模型 48 次，得到摘要 1 篇、实体页 15 篇、概念页 26 篇，引用均来自输入，未写入业务库。

## 会话与部署

AI4SS 与旧客户端共用会话状态、事件和历史恢复，保留各自界面与协议。工作区补齐对话管理、创建表单、独立滚动和下载菜单。消息接续由新消息到达和轮次完整结束触发，取代每两秒全库扫描，异常重启后的积压队列仍需显式恢复。

开发和测试共用 PostgreSQL，却用不同 Redis 库协调运行，导致实例争抢。开发环境 broker、result、cache 对齐测试的 31、32、33 库后，跨机互斥验证通过。本机 ES 因磁盘水位无法分配主分片，切到云端 `algorag-22m` 后重试，恢复原上传文档的 33 个可检索分块和 10 个业务 Wiki 页面。

团队后续测试流水线 241、242 成功，尚未复验测试机完整研究流程。公司周报写入 20 项工作，关联 12 个已合入 PR。下周五项计划涵盖真实成果发布与收藏、处理状态和旧任务重试交错、空闲发送反馈、真实语料 Wiki 质量及供应商原生上下文压缩调研。

延伸阅读　[本周对话管理、创建表单、面板滚动和页签修复](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md) · [AI4SS与旧客户端的共享会话、组件和请求服务重构](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md) · [消息到达和轮次结束定向接续的实现与部署](/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md) · [Redis对齐、调度排查和空闲发送展示的待修项](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)

[《Fayu 周报：2026-11-02 当周》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-02.md)
