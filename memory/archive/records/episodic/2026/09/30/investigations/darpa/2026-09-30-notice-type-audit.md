---
type: Research Record
title: "DARPA 公告导出范围复核"
description: "研究记录：DARPA 公告导出范围复核；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-notice-type-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:33:24+08:00"
---

# DARPA 公告导出范围复核

2026-09-30，用户询问为什么只导出 PS/SOL/SN/SS。通过同一后端配置库执行 REPEATABLE READ 只读查询，按 notice_type 全量计数，并抽查各类 announce_type、标题和页面域名。这次查询时尚未调整已经交付的导出包。

此前四类型过滤沿用了“征集及相关公告、Award 后续处理”的盘点范围，并非公告全量。该范围遗漏 JA 和部分未标类型的公告，也未覆盖 SBIR 课题。先前将四类统称为全部非授予公告不够准确。

| notice_type | 库内记录数 | 其中关联现有项目的记录数 | 当前识别 |
| --- | ---: | ---: | --- |
| PS | 1,746 | 939 | 预征集公告 |
| SOL | 530 | 266 | 正式征集公告 |
| SN | 2,055 | 941 | 特别公告 |
| SS | 158 | 8 | 潜在供应方征询 |
| JA | 111 | 40 | 样本 announce_type 为 Justification and Approval，含单一来源采购意向说明 |
| AWD | 2,332 | 1,056 | 样本 announce_type 为 Award Notice，即授予公告 |
| SBIR_TOPIC | 308 | 79 | 样本 announce_type 为 SBIR Topic，链接域名为 sbir.gov |
| 空值 | 37 | 1 | 样本含 Fair Opportunity / Limited Sources Justification、Modification/Amendment/Cancel 等真实公告，不能仅因 notice_type 空值排除 |
| AWARD | 15,299 | 2,181 | 库内授予类记录，样本标题为受领企业名，不能与 AWD 公告简单混同 |
| OT | 2,902 | 493 | 库内 OT 类记录，样本 announce_type 为 PROTOTYPE、标题为企业或学校名 |
| SUBAWARD | 21,587 | 1,494 | 分包／下级授予类记录 |
| ASSISTANCE_SUBAWARD | 1,002 | 82 | 下级援助授予类记录，样本含合作协议等 |
| REFERENCE_ENTITY | 6 | 0 | 实体参考记录 |
| REFERENCE_ORG | 1 | 0 | 组织参考记录 |
| REFERENCE_CFDA | 1 | 0 | Assistance Listing 参考记录 |

`sam_opportunity` 实际混合保存公告、授予相关记录、SBIR 课题和参考实体。仅凭表名或 solicitation_url 的域名，不能认定每行都是 SAM 公告；本次部分非公告类样本也填有 sam.gov 链接。来源系统与原生 ID 要在扩充导出时核对，尤其不能把 SBIR ID 自动加 sam: 前缀。

已有映射连接上述所有类型时，825 个项目中有 757 个能连接到某条表内记录；仅按四类公告时为 671 个。前一个数字包含授予和参考类型，不能改称“757 个项目都有公告”。两类计数均不证明映射业务正确性。

SAM 官方类型还包括 Combined Synopsis/Solicitation、Justification and Authorization、Award Notice、Sale of Surplus Property、Consolidate/(Substantially) Bundle。官方单字母代码与本库 PS/SOL 等转换值不同，完整类型说明见 [GSA Opportunity Management API](https://open.gsa.gov/api/opportunities-api/)。此次库内没有独立 Combined Synopsis/Solicitation 类型值，不能据此判断从未采集或原始来源没有该类公告。

用户随后明确要求加入 SBIR_TOPIC 和 JA，已完成[六类记录导出](/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)，当前 ZIP 按 PS/SOL/SN/SS/SBIR_TOPIC/JA 筛选。AWD 随合同结果后续补充；AWARD/OT/分包与参考实体留待后续范围。类型为空的 37 条记录仍需回来源核定，已在当前 README 列为待查事项。
