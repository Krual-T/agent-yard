---
type: Research Record
title: DARPA 公告导出范围复核
description: 少坤追问 DARPA 为什么只导出四类公告，复核发现同一张表混存公告、课题、授予和参考记录。随后按他的要求加入 JA 和 SBIR_TOPIC，另有 37 条类型为空的记录待查。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-notice-type-audit.md
  title: DARPA 公告导出范围复核（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-notice-type-audit.md"
  title: "DARPA 公告导出范围复核 · original-research-record"
- resource: "https://open.gsa.gov/api/opportunities-api/"
  title: "DARPA 公告导出范围复核 · GSA Opportunity Management API"
---

# DARPA 公告导出范围复核

最初导出 PS、SOL、SN、SS，沿用了先盘点征集及相关公告、以后再处理授予结果的安排。少坤问起筛选理由后，我重新看了 `sam_opportunity` 的类型分布、标题、`announce_type` 和来源域名，发现四类之外还有真实公告。

漏掉的 JA 有 111 条，样本为 Justification and Approval，包含单一来源采购意向说明。另有 308 条 SBIR_TOPIC 研究课题。37 条 `notice_type` 为空的记录里，抽样就见到有限来源理由说明以及修订、取消类公告，其中 1 条已有项目关联。这批需要回到来源逐条辨认。

表内还有 2,332 条 AWD 授予公告和 15,299 条 AWARD 授予记录，后者样本以受领企业为标题。OT、分包、下级援助授予和参考实体也混在同一张表里。有些非公告记录同样带 `sam.gov` 链接，导出时得核对来源和 ID，尤其要给 SBIR 课题单独区分身份。SAM 官方类型代码与库内转换值也有差异，库里没单列 Combined Synopsis/Solicitation，采集时如何处理还不清楚。

这个区别直接影响项目覆盖数。825 个项目中，671 个能连到最初四类公告，放开所有类型后有 757 个能连到表内记录，增加的关联里包含授予等记录。映射归属还未经业务核实。

少坤随后指定加入 JA 和 SBIR_TOPIC，六类 ZIP 已导出。AWD 留待补充合同结果时处理，AWARD、OT、分包及参考实体也暂未纳入。37 条空类型记录列入 README 待查项。

延伸阅读　[DARPA 六类公告与课题导出](/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)

[《DARPA 公告导出范围复核》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-notice-type-audit.md)
