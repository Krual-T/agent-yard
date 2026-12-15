---
type: Note
title: "DARPA 全域实体与字段来源"
description: "业务实体、资料版本、预算及 Award 链路的建模依据与未决项"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:06:47+08:00"
sources:
  - id: analysis-artifact
    resource: /episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md
    author: system:jarvis
  - id: raw-data-audit
    resource: /episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md
    author: system:jarvis
  - id: relational-dictionary
    resource: /semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 全域实体与字段来源

## 模型与实现边界

[全域关系模型与字段来源字典](/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md)保存项目、组织、公告、资料版本、预算、Award/Transaction/Subaward、成果与新闻的关系、字段含义和来源。本人要求先整体梳理，FAQ 是资料类型，不能预设按单个问题拆分。模型审阅通过只指字典与建议质量，未执行全域 DDL。

正式接入已实现项目／公告／文档归属与检索，见[知识库入口](/semantic/entities/projects/darpa-benchmark-retrieval-model.md)；预算、Award、成果等全域扩展不在该实现范围。[实体与检索审阅](/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md)中的新增模型仍是助手建议，不因已存在部分表就视为已批准实施。

## 持续有用的建模约束

- 项目与公告允许多对多，区分专属征集、活动、适用总纲和阶段再次征集；修订版本单独表达，正文提及某项目不自动建立归属。
- 不同来源版本使用独立文档 UUID，再按资料组关联。发现候选可跨资料检索，确定对象后按 ID 收窄；完整 FAQ／项目清单走枚举分页，技术问题走定向检索和完整证据阅读。
- 复用关系库、文档／chunk 与 ES 召回前过滤。整本预算等混合文档还需要章节／条目范围，仅 document_id 不足以表达精确归属。
- `darpa_program_budget_mapping` 的 PE 级关系不能直接代表条目列支；条目复合键为 `pe_number + project_number + program_acronym + source_doc`。字典建议拆分 PE 候选与已核定条目，尚未实施。
- 9 月 28 日运行库的新闻 `program_id`、项目目标 `target_id` 引用 nid 文本；误用内部 id 会产生项目碰撞。两类 USAspending Transaction 缺 Award native 父键，ORM 与部署库存在差异，不能直接使用声明中的 JOIN。
- Grants 未核实公告主表时，以文档 metadata 保存来源命名空间和公告 ID，不能混用 SAM 外键。成果视图继承上游归属，不是独立的关系证明。

## 2026-09-28 数据审查与历史限制

用户继续询问现有数据是否实际支撑、需要补充爬取哪些资料。通过上述后端既有配置连接数据库，执行受超时约束的只读查询；未修改数据库、应用或远端文件，未查询其他环境及 ES。结果和口径保存在[数据可用性核查](/episodic/2026/09/28/investigations/darpa/2026-09-28-data-readiness-audit.md)。

- 实测 801 个项目、85 个 ERI；ERI 中 67 个有关联非授予公告，37 个有 ERI 章节数据；合并通用 PDF 与 ERI 章节后 66 个关联到某份解析文本，但包含通用公告，不代表 FAQ／指标全部完整。
- 980 个通用 PDF 解析行；PS／SOL 2,272 条中 950 条关联 PDF。附件登记声明的文件项远多于解析记录，需先查已有 OSS，再补抓缺失文件。
- Perrseus nid=5161，PS/SN 关联存在，file_urls 只有 HTML 入口，通用 PDF 无记录；ERI 表实际有正文 28 节。缺口是统一资料入口、FAQ 等附件及版本链路，不能说没有正文。
- SAM、USAspending 映射分数均混用 0–1 与 0–100；Perrseus reviewed 类关联为 1.00，不能统一以 >=90 过滤。SPCE 专属 BAA 被通用解析分类成 office_wide_baa，分类也不能直接用于排除。
- 按 PE+版本+缩写连接预算，有 19 行多候选，ERI 占 13 行；CHIPS、CRAFT 同时在多个 budget Project 出现，需确认真实列支关系而非任选一行。
- 本次配置库有效知识库 0、有效文档 0，8 条文档均软删除；223 条未软删除 chunks 指向这些文档。不能据此判断其他部署环境；该连接库尚无可用知识库链路。

用户进一步明确：不能只看 ERI 或受既有交付加工影响，要从原始来源判断能否重新加工、需要补采什么及现实上限。未授权实施重建。Jarvis 已完成全库与非 ERI 为主体的只读检查、少量 OSS 原件读取及官方来源核验，详见[原始数据重建审查](/episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md)。用户对既有交付动机的怀疑未被当作事实。

- 非 ERI 716 项中，602 项有非授予公告、501 项可连接某份通用 PDF、311 项有预算映射、585 项有 USAspending 映射；这些均不是关系正确率或可回答覆盖率。Current 183 项中只有 113 项能关联通用 PDF。
- SHINE 有 PDF 但只是总纲，专题正文/FAQ 缺失；官网可取得介绍与 FAQ。Smart-RBC 已有专属正文但缺其他公开材料。IMR 的 PS-26-138 已于 2026-09-25 在官网发布，本次库内零记录。新公告、附件、版本均需补采。SHINE 官网与库内 SAM ID 不同，尚未核定版本关系。
- PS/SOL/SN/SS 的 4,485 条记录只有 513 条非空 raw_record；非 ERI 非授予公告映射 1,940 行中 1,816 行为 auto。OSS 抽样有真实可读 PDF/DOCX/ZIP/Markdown，但不能外推全库可用率。
- 预算 6,747 条完整复合键唯一，9,099 条叙述均可连接条目；项目归属、页码/原始文件溯源及早年解析缺口仍需处理。PB 年份标签尚未逐版认证官方原件。
- 非 ERI 本地 Award/Transaction 映射 1,831 行均可按 source_table/source_record_key 唯一回到源记录，原生身份值得复用；项目归属仍待认证。不可只按 0002 等短订单号关联。
- 全库 75,857 篇论文只有 3,365 篇有 >100 字符全文，62,348 篇有致谢；原始成果合同映射 raw_text/context 可用于重新抽取。现有成果视图继承上游项目—Award 关系，不能当独立证据；未证明短订单号已造成错挂。

以上数量和空库状态限定在 9 月 28 日配置库快照；后续正式知识库已创建并导入。它们用于解释建模依据，不能作为当前库状态。SAM 映射分数混用 0–1 与 0–100、预算多候选、文件标签与真实内容不一致等问题，仍需结合原始证据核定，不能用 reviewed、解析成功或索引 ready 替代关系及回答正确性。

Perrseus 当日 FAQs 链接为 FAQ v10，标为 Presentation 的链接实际为 FAQ v5，因此应查阅文件本身，核实材料类型和版本。DTIC 当日公开检索离线只是当日获取边界，不永久外推。[原始审阅](/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md)
