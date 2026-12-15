---
type: Research Record
title: DATGS / algorag-22m 知识库文档数量与文件体积排名
description: 2026 年 10 月 14 日，DATGS / algorag-22m 后端共有 883 个未删除知识库、17,638 份文档，登记原件总体积 43.372 GB。日本大科学装置的文档最多，欧洲大科学资料的原件总体积最大，全部 PDF 中只有 26.99% 留有有效页数。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-rag-kb-document-ranking.md
  title: DATGS / algorag-22m 知识库文档数量与文件体积排名（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-rag-kb-document-ranking.md"
  title: "DATGS / algorag-22m 知识库文档数量与文件体积排名 · original-research-record"
---

# DATGS / algorag-22m 知识库文档数量与文件体积排名

接着上一轮向量与分段对账，我在北京时间 15:26:23 只读查询了 RAG 元数据库 `fayurag-dev`，统计整个后端的知识库，不限个人账户。知识库和文档都取 `status=1`，按所属库直接数 `document` 行，未用 `doc_num` 累计值。883 个库里，785 个有文档，98 个为空。比 15:07 多了一个库，文档数和总体积没变。当时系统仍在使用，各轮数据库与 ES 查询没有共享同一事务快照。

### 文档最多的库和文件最大的库

17,638 份文档共登记 43,371,943,062 字节，按十进制折合 43.372 GB，平均每份 2.459 MB。按文档数降序排列，数量相同再按总字节数降序、知识库 ID 排序，同名库分开计算。

日本大科学装置有 438 份，数量第一，总体积 876.408 MB，排第六。欧洲大科学资料有 399 份，平均每份 7.217 MB，总计 2,879.592 MB，体积第一。田野调查以 1,864.185 MB 排第二。体积第三的军事社会学只有 70 份，数量排第 61，平均每份达 19.850 MB。另一个同名库有 63 份，共 175.470 MB。

`document.size` 包含上传原件里的文字和图片，未去重，也未逐件核验对象存储中的实际长度。估算计费空间、RAM 或 ES 索引占用都需要另取数据。即使从 ES 磁盘用量中扣掉内部向量文件，`_source` 里仍有向量数组，余量也混有分词等数据。

### 页数要连同覆盖率一起看

14,422 份 PDF 中，3,901 份有预检记录，剔除页数为 0 的 9 份后，3,892 份合计 137,335 页，另有 10,530 份页数未知。日本大科学装置的 433 份 PDF 全有页数，共 7,862 页，欧洲大科学资料的 399 份则全部未知。

我优先取 `parser_config.pdf_preflight_result.pages`，缺失时取 `pdf_parse_route_decision.pages`，只计正整数。两处都有值时未发现冲突。代码显示这两个字段取自整份 PDF 的总页数检测，区别于抽样页数和指定解析范围。这次没有下载原件重新计页，其他格式也没有统一的页数口径。

延伸阅读　[DATGS 与 algorag-22m 文档、分段对账](/episodic/2026/10/14/investigations/darpa/2026-10-14-datgs-rag-count-reconciliation.md)

[《DATGS / algorag-22m 知识库文档数量与文件体积排名》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-rag-kb-document-ranking.md)
