---
type: Research Record
title: "DARPA 历史解析问题盘点"
description: "研究记录：DARPA 历史解析问题盘点；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-parsing-issues-inventory.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# DARPA 历史解析问题盘点

2026-10-11，根据[交付包检查和失败诊断](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md)及开发机保存的逐项证据整理。本轮不重跑解析。知识库数据已按本人要求清空，下面的数量全部属于历史快照，不能当作当前待重试队列；原件、补采正文和业务表仍保留。

## 失败数量与证据范围

10 月 11 日 09:49 的 6,043 份失败／部分失败，按保存的错误分类为：

| 类别 | 数量 | 已知原因与仍缺的信息 |
| --- | ---: | --- |
| ES 索引写入拒绝 | 5,886 | 旧共享应用向量内存达到 3.00 GB／3 GB，DARPA 索引被设置为只读。 |
| 模型操作错误 | 134 | 涉及 embedding、图片理解、摘要。历史 HTTP 响应未保留，不能全部归因为限流。 |
| AnyDoc 读取错误 | 12 | 已对原 80 份中的 1 份旧 Word 查明文本框提取问题；其余材料没有完成同等逐项复现。 |
| 模型并发锁获取失败 | 11 | 等待模型并发资源失败；锁等待、实际负载与超时配置的具体关系仍需核查。 |

10:00:47 停止后的末次快照为 4,522 completed、517 archived、6,128 failed、8 postprocess_failed、5 processing、3,259 unprocessed。末次失败／部分失败共 6,136，09:49 的分类不覆盖后来增加的 93 份。停止时另有数据库连接已关闭导致 advisory unlock 异常，留下 5 份 processing；随后数据已清空，无需修改这些旧状态。

最初 80 份失败有独立复现证据：76 份 embedding 中，2 份 XLSX 复现 HTTP 429／`insufficient_quota`，供应商说明为 TPS／TPM Token 限流；74 份本次正文 embedding 成功。其余为 1 份过小图片、1 份旧 DOC 文本框、2 份本次请求成功的摘要。历史响应缺失，因此本次成功不能说明历史首次失败的具体根因；其中 2 份 Word 的历史图片 OCR／描述没有保存，本次只验证正文。

## 仍需要处理的程序问题

| 问题 | 已确认事实 | 处理方向与当前状态 |
| --- | --- | --- |
| ES 满额后持续处理材料 | ES 已不可写，程序仍继续解析、embedding 和提交索引，失败数持续增加。 | 此次切换目标实例；批次遇全局不可写应暂停的程序逻辑尚未修复。 |
| 错误详情丢失 | `_bulk` 只检查 errors，未保存 `items[].error`；模型 HTTP 状态和供应商详情没有持久化；解析器底层异常也被通用错误覆盖。 | 应保留安全的错误类型、HTTP 状态、供应商错误码、请求 ID 和解析器原因。尚未修复。 |
| 模型限流与并发控制 | 2 份 XLSX 复现 Token 限流，另有 11 份并发锁失败。材料并发 5 不代表模型 Token 消耗受控。 | 按供应商额度限制请求，针对明确临时限流做有上限退避，并核查锁等待。尚未修复。 |
| 单图异常阻断处理 | 单图异常经 `asyncio.gather` 传播，阻止后续索引；扫描页可能承担正文，不能统一忽略。 | 已修复小图尺寸拒绝：168×9 请求副本补白为 168×11，真实 OCR 与描述成功，原图不变。其他图片异常仍传播，尚未增加部分完成状态。后端 `f993afc`，完整回归 1,091 passed、14 skipped。 |
| 旧 DOC 文本框读取为空 | `HR0011-04-R-0001[CDRL-B001].doc` 由 AnyDoc 读取为空；LibreOffice 转 PDF 后可提取 3,041 字符。 | 转换路线已验证，正式解析流程尚未接入。不能把诊断成功写成程序已修复。 |
| IFM 无可用解析路径 | 1 份 4,096 字节 FileNet／Informed 表单引用缺失的 `DARPA60.itp`；LibreOffice 不能打开，精确官网公告无 PDF／ITP。 | 保留原件、未支持状态和归属问题表。尚不能完整读取或自动转换；不能用包内 2013 年同类 PDF 替代。 |
| 大文件预演遗漏 | 4 份文件超过默认 50 MiB，最大约 85.3 MB；`plan` 没有检查存储单文件上限，实际接收才失败。 | 当时导入 CLI 使用 `KNOWLEDGE_MAX_UPLOAD_BYTES=104857600` 成功接收；API／worker 默认值未统一调整。重导必须处理此配置，预演检查尚未补齐。 |
| 中断收尾错误 | 停止导入时数据库连接已关闭，advisory unlock 异常并留下处理中状态。 | 取消任务、释放锁和保存终态顺序尚未修复。 |
| 真实 ES 回归仍有 HTTP 503 | 分页完整回归的既有 5 并发测试在 `_delete_by_query` 返回 503，单项复测仍失败。 | 与正式应用满额拒写分别记录；底层原因未查清，后端分页修改仍暂存未提交。 |

重新整包处理前，优先处理 ES 全局故障暂停与错误详情、模型限流／锁等待及旧 DOC 问题，并保证大文件配置生效。小图尺寸修复已通过真实模型验证。IFM 可以作为明确的未支持材料保留。prod 的应用总配额尚未取得，不能仅凭当前空余估算保证整包容量足够。本人要求服务保持关闭，导入时再启动。

## 已处理并验证的项目

| 问题 | 当前结果 |
| --- | --- |
| 1,072 条 URL 含空格 | 源数据库原本包含空格；接收程序使用 `urllib.parse` 规范编码，保留原值 warning。已验证。 |
| CSV 额外列阻止接收 | 读取识别所需字段，额外列 warning，继续接收。 |
| XLS 调用 AnyDoc 报参数错误 | AnyDoc 的通用 Excel 参数为 `xlsx`，可读取二进制 XLS；改用官方格式映射。27 份 XLS 全部真实解析通过。 |
| 无后缀文件 | 内容检测确认为 24 页 PDF，官网原文件名也没有后缀；可以按 PDF 处理。 |
| 串行导入和首次创建索引的并发问题 | 材料并发已支持 5；创建索引竞争时等待主分片就绪。Paddle／AnyDoc 分别限制 4／2。 |
| 首屏全量加载 | 已改为每层 30 项服务端分页、按展开加载与防止重复刷新。真实 HTTP 首屏由 7.650 秒／18.6 MB 降至 1.239 秒／45 KB。完整回归的独立 ES 503 仍待解决。 |
| 6 条官网实质正文 | 已补入交付接收目录、同步公告业务数据库并将 issues 标为 resolved；本次清空知识库保留业务正文。 |
| 两张 warnings 各多 1 条过期提醒 | 同一组项目与公告已有关系，提醒表未更新；独立接收目录已刷新，原归档保留。 |

## ZIP 与数据覆盖问题

517 个 ZIP 中 322 个包含多个文件，共 1,991 个成员。1,989 个非空成员均已有同公告、逐字节一致的独立材料，另外 2 个成员为空文件。当前批次保留 ZIP 下载原件，分别解析独立成员；**AnyDoc 没有直接解析这些 ZIP**。

新待导入目录 `ready-flat-20261011` 已排除 517 个 ZIP 清单行，保留 13,922 份独立材料；1,987 份成员名称增加包名与 `(zip)`，每份沿用自己的已有 UUID，新包检查 0 errors，dry-run 成功。今后仅有 ZIP 的输入需要为尚未登记的成员逐份生成 UUID。原 ZIP 仍保留在旧准备目录，用户提出的集中归档位置尚未实施；进一步 ZIP 修改及导入暂停。详见[准备结果及边界](/episodic/2026/10/11/investigations/darpa/2026-10-11-image-padding-and-zip-preparation.md)。

来源缺口与程序失败分别统计：

- 原 203 条缺正文已核查：186 条精确官网正文为空、6 条已补齐、5 条只有简短／占位文本、6 条 SBIR 页面访问受限。当前仍缺实质正文 197 条。
- 另有 11 份已登记正文只有 `*` 或 `No Description Provided`；41 个项目缺来源 URL，45 条公告缺编号。
- 2 条旧公告关系尚不能确认等价替代；AutoDIDACTS 的现行公告关系有官网依据，交付关系表尚待补充。
- followup issues 为 20 条，6 resolved、14 open。原 issues 中的 accepted 表示缺口被接受，并不表示问题已解决或本人逐项验收。

## 证据入口

开发机后端 `data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/`：

- `production-status-20261011T014951Z.json`：09:49 分类快照。
- `failure-diagnosis-final-20261011.json/.csv`：最初 80 份逐项诊断。
- `failure-reproduction-embedding-1.json`、`failure-reproduction-embedding-1-75.json`、`failure-reproduction-other.json`：真实隔离复现。
- `es-readonly-diagnosis-20261011.json`：旧应用满额拒写原因。
- `pagination-es-error-detail.json`：独立回归 ES 503。
- `prod-es-switch-20261011.json`：本次目标实例切换验证；配置状态详见[prod ES 报告](/episodic/2026/10/11/investigations/darpa/2026-10-11-prod-es-capacity.md)。
