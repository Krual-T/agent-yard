---
type: Note
title: DATGS RAG 部署与 MinerU 解析链路
description: DATGS 生产与测试曾共用一套 RAG 基础设施。生产复查时知识库已从 MinerU 迁到 PaddleOCR，智能审验走独立队列，普通聊天附件仍在本地解析。
tags:
- datgs
- rag
- mineru
- deployment
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/rag-mineru-deployment.md
  title: DATGS RAG 部署与 MinerU 解析链路（重写前全文）
- resource: "conversation://lifekernel/2026-10-04-datgs-rag-mineru"
  title: "DATGS RAG 部署与 MinerU 解析链路 · owner-investigation-request"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_026bd1bb129658d27e4eb811b12132a8&position=2855"
  title: "DATGS RAG 部署与 MinerU 解析链路 · server-address-message"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_e87987c66ffb4464369f1495192d254a&position=3901"
  title: "DATGS RAG 部署与 MinerU 解析链路 · worker-address-message"
---

# DATGS RAG 部署与 MinerU 解析链路

## 从业务入口找解析器

少坤让我核对 DATGS 实际调用的服务。生产和测试后端的根配置都指向 `api.algoragdev.cn`，由 `60.205.255.95` 的 Nginx 转到本机 `6006`。RAG Server 与 AutoDL Worker 共用 Redis DB 31 和 PostgreSQL `fayurag-dev`。Worker 入口为 `connect.westx.seetacloud.com:22482`，两端运行目录均为 `/root/ragservice`。改动共用服务可能同时影响两套环境，业务数据隔离情况另需核实。

- **知识库**在 `2c69898` 版本确有 MinerU 调用。生产复查时两端已到 `37b751c`，新库默认 PaddleOCR，旧的 MinerU、DeepDOC 配置也归一到 PaddleOCR。AutoDL 上 5 个 `task_executor` 按文件选择本地解析或 OCR。新进程日志已有 Paddle 成功记录，旧 MinerU 服务仍在运行。判断实际路由要对照代码、进程启动时间和对应 PID 的日志。
- **智能审验**沿用 `/api/v1/parser/mineru/tasks`，独立队列 `raw_paddle_review_local` 有 12 个活跃消费者，Server、Worker、Fayu 开发机各 4 个。前两处确认使用独立 AutoDL 上的 Paddle 服务，开发机 4 个进程的下游地址未核实。
- **普通聊天附件**用本地库解析。PDF 由 PyMuPDF 提取文字，缺文字层时只告警，无 OCR 回退。

知识库执行器还负责分块、向量化、写索引、状态与重试。审验消费者负责恢复任务、转换坐标、裁图和保存结果。曾讨论把消费者迁到 Server，容量未核验，也未迁移。

## 原件与向量分开算

对账时 883 个未删除库中 785 个有文档。文档和父库均未删除的 17,638 份原件登记共 43.372 GB，平均 2.459 MB。14,422 份 PDF 中仅 3,892 份有有效页数，合计 137,335 页，其余未知。

`algorag-22m` 的 2,683,228 条有效向量包括正常非图谱 2,478,582 条、图谱 181,138 条、已删除对象残留 23,508 条。主分片现存向量估算约 2.932 GB，计入待合并删除项约 3.052 GB。16,759 份有非图谱记录的有效文档中，2,068 份计数不符，查现存向量应直接统计 ES，避开累计 `chunk_num`。

延伸阅读　[DATGS / algorag-22m 知识库文档数量与文件体积排名](/episodic/2026/10/14/investigations/darpa/2026-10-14-rag-kb-document-ranking.md) · [DATGS 与 algorag-22m 文档、分段对账](/episodic/2026/10/14/investigations/darpa/2026-10-14-datgs-rag-count-reconciliation.md) · [algorag-22m 知识库文档数与向量内存排名](/episodic/2026/10/14/investigations/darpa/2026-10-14-rag-kb-memory-ranking.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《DATGS RAG 部署与 MinerU 解析链路》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/rag-mineru-deployment.md)
