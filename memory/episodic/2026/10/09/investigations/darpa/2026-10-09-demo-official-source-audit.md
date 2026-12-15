---
type: Research Record
title: "DARPA demo 官方来源核对"
description: "研究记录：DARPA demo 官方来源核对；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-demo-official-source-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# DARPA demo 官方来源核对

核对日期：2026-10-09（Asia/Shanghai）。范围为已导入 test 知识库的 ASIMOV、OPTIMA、SPRINT、ASSERT 四项目、四公告及八附件。此次只读核查，没有修改原交付包、业务数据库或知识库。

## 项目介绍

逐段阅读 DARPA 当前项目页面的 Summary，并与 `tmp/darpa-real-demo-20261009/delivery/programs/` 内四份 `overview.txt` 比较。四项目名称、研究目标和正文均对应，未发现实质内容差异；排版空白和段落换行不作为内容差异。这个结论针对 Summary，不等于整张网页信息已完整入库。

| 项目 | 当前官方页面 | 与 demo 比较 |
| --- | --- | --- |
| ASIMOV | [项目页](https://www.darpa.mil/research/programs/autonomy-standards-and-ideals-with-military-operational-values) | Summary一致；页面另有项目完成及停止维护提示，导入正文不包含该提示 |
| OPTIMA | [项目页](https://www.darpa.mil/research/programs/optimum-processing-technology-inside-memory-arrays) | Summary一致，未发现项目介绍对应错误 |
| SPRINT | [项目页](https://www.darpa.mil/research/programs/speed-runway-independent-technologies) | Summary一致；2025年6月Bell获Phase2/3合同的段落已在demo中，不能误报为缺少该更新 |
| ASSERT | [项目页](https://www.darpa.mil/research/programs/assert-alternative-sources) | Summary一致；URL使用alternative-sources而正文全称使用Advanced Sources，官网本身即如此，不能凭URL词语差异判为错项目 |

ASIMOV官方页面明确标注项目已完成、内容仅供参考且不再维护。demo介绍仅导出 `darpa_program.body`，这条状态未进入原文或现有业务metadata。技术目标正文可以继续作为项目介绍，但据此回答“项目当前是否仍在进行”缺乏状态证据。正式材料准备应把官方状态及核验日期和介绍一起保留；本轮未决定新增配置字段或数据库结构。

## 公告正文、状态与修订

通过浏览器实时展开四条 SAM 公告，逐段对比本地 `notice.md`：标题、编号和 Description 全文均对应，忽略排版空白后未发现实质差异。SPRINT 的 `Proporesrs day slides` 拼写也来自官网，不是导出错误。四条均为 Presolicitation (Updated)，这里本地 `PS` 表示预征集，不能解释为 Program Solicitation，也不是官方 API 原始编码。

| 项目 | 当前官方记录 | Updated Published Date（官网时区） | Updated Response Date（EDT） | 当前状态 |
| --- | --- | --- | --- | --- |
| ASIMOV | [HR001124S0011](https://sam.gov/opp/908cbf15b903492f967e67cc80cdbb82/view) | 2024-03-18 16:05 EDT | 2024-03-28 16:00 | Inactive |
| OPTIMA | [HR001123S0026](https://sam.gov/opp/7e6468fd24d14febb209c34e80bf7705/view) | 2023-05-04 11:21 EDT | 2023-05-17 16:00 | Inactive |
| SPRINT | [HR001123S0031](https://sam.gov/opp/353150d1462840ffb0e0f016ad5e0f02/view) | 2023-03-30 13:17 EDT | 2023-05-05 17:00 | Inactive |
| ASSERT | [HR001123S0047](https://sam.gov/opp/196ded92a2d2431685f893249f5922e3/view) | 2023-09-14 07:16 EDT | 2023-09-15 16:00 | Inactive |

每页 History 均将当前 demo 所选 UUID 标为 Current Contract Opportunity，并链接原始及中间历史记录。四条原始 UUID 依次为 `225154ac23a246eeaf2a68205441a78f`、`01d2e1068c984eeb812c89db57dbf8b7`、`e81ed94cab364094bac60af67bd1325d`、`f4f70aefb2ee4586a9cfdd46a78faee1`；与 demo UUID 不同是历史链关系，不是错配。History 的当前条目时间依次为2024-10-05、2023-06-16、2023-12-05、2023-10-15，不能把它们直接当成附件修订日期。

**确定缺口：四份公告正文只导出了 Description，未包含 General Information 中的当前状态和响应期限，现有文档业务 metadata 也没有这些字段。** ASSERT 页面甚至区分原始14:00和更新16:00的截止时间。附件可能含历史期限，不能替代公告页更新后的期限。以上只证明本次材料包和知识库的缺口，不代表源数据库一定缺字段。

## 附件原件

四页附件区域最终均正常加载，分别显示13、10、3、11个文件条目。8份样本都出现在对应官方列表中，公开访问标为 Public。使用页面实际展示的下载链接重新取得8份原件，HTTP均为200，直接比较完整字节，**8/8与demo完全一致**。没有使用哈希、登录凭据或隐藏接口；URL虽含 `/api/`，来源是可见附件链接。

| 项目 | 文件 | 官网 Updated Date | 官方与demo字节数 | 对比 |
| --- | --- | --- | ---: | --- |
| ASIMOV | HR001124S0011-Amendment-02.pdf | 2024-02-09 | 783256 | 完全一致 |
| ASIMOV | ASIMOV_FAQs_Version1.3.pdf | 2024-02-09 | 190324 | 完全一致 |
| OPTIMA | HR001123S0026-Amendment-02.pdf | 2023-05-04 | 700134 | 完全一致 |
| OPTIMA | OPTIMA_FAQ_03.20.2023.pdf | 2023-03-20 | 89591 | 完全一致 |
| SPRINT | SPRINT-_HR001123S0031_Final.docx | 2023-03-13 | 370976 | 完全一致 |
| SPRINT | SPRINT_Program Overview_Final.pdf | 2023-03-30 | 715784 | 完全一致 |
| ASSERT | HR001123S0047.pdf | 2023-07-05 | 784182 | 完全一致 |
| ASSERT | ASSERT_FAQ_Version2_9.5.2023.pdf | 2023-09-05 | 146681 | 完全一致 |

这证明所选原件与当前官方分发的同名文件一致，不等于demo涵盖当前项目全部材料，也不把所有旧修订都判为仍有效。

本地 `attachment-scope.csv` 明确本次每项目只选两个附件。ASIMOV 的 `ASIMOV_FAQ_SecondRound_final.pdf` 已在源登记中，官网列示更新日期2024-03-18，晚于已选FAQ的2024-02-09；SPRINT 的 `SPRINT_Proposers Day and BAA_QA_Final.docx` 官网列示2023-03-30。这两份均未纳入demo。OPTIMA另有2023-03-09的Proposers Day Package，ASSERT另有说明会资料。这证明demo为受控抽样，不证明源数据库丢文件。第二轮FAQ是否替代旧FAQ，尚未阅读该份正文确认，不能仅凭名称和日期下结论。

ASIMOV当前官网资源区另链接 [Proposers Day Slides](https://www.darpa.mil/sites/default/files/attachment/2024-12/program-asimov-presentation.pptx)，也未纳入16份demo材料。该链接由官网实际提供；本轮阅读工具不支持直接展开PPTX，未据文件名推断其内容或版本。

## 方法和证据边界

- 项目官网页面成功通过网页工具读取；本地原文保留在材料包中。
- 本地直连DARPA域名曾发生DNS超时，代理重试TLS失败；随后从浏览器可见SAM官方附件链接直连下载成功，已完成8份原件的完整字节对比。两者是不同来源端点的访问结果。
- 公告网页和附件清单由主线程已连接的浏览器实时读取。子智能体早期仅取得搜索索引，其 `tmp/darpa-official-audit-20261009/sam/audit.md` 中的未核验结论已被本轮后续证据取代，不作为最终结论。
- 官方下载副本和可复现对比脚本保存在 `tmp/darpa-official-audit-20261009/official/`、`compare-official.mjs`；原始demo保持不变。文档metadata核查依据 `tmp/darpa-demo-runtime-20261009/retrieval-results.json`。
- 搜索无结果、网页正文未列出附件、JS页面未展开，都不能证明官方文件不存在。
- 源文件内自带DARPA名称、公告编号或logo，可以支持内容归属检查，不能单独证明来自当前官方分发地址。
- 已通过的解析/embedding/检索测试证明处理流程可用，无法替代来源、状态、版本和完整性核查。

## 对当前demo的判断

材料来源和所选文件对应关系通过此次核对，可继续用于解析、检索与前端体验测试。发现的实质问题是状态/期限未随正文入库，以及样本不覆盖全部相关资料；尚无证据把它们归因于解析器丢字。建议后续材料准备把项目状态、公告状态、响应期限和核验日期写入可检索正文，在前端明确展示“历史公告”和样本范围。此次没有修改配置、数据结构、材料包或知识库，也没有启动增量采集。
