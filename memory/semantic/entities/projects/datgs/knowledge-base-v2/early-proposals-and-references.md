---
type: Note
title: DATGS 知识库 v2：早期提案与外部参考
description: DATGS 知识库早期提案把资料的研究用途、文件格式、管理权限和处理能力分开考虑。WeKnora 提供了统一管理文件、独立维护 Wiki 页面、按需启用数据分析的参考。
tags:
- datgs
- knowledge-base
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/early-proposals-and-references.md
  title: DATGS 知识库 v2：早期提案与外部参考（重写前全文）
---

# DATGS 知识库 v2：早期提案与外部参考

### 一份内容在研究中可以有多种用途

我最初建议按来源资料、知识素材和项目成果理解研究过程。以假设的养老服务空间为例，论文、访谈和统计表供项目选用，单篇导读帮助判断哪些部分值得读。“社区居家养老”主题页可以汇集多份资料，专题综述再比较各地政策和指标口径。项目报告经选择也能成为下一项研究的来源。少坤后来用上传、对话区分知识来源，用文本、数据、Wiki 区分内容形态。早期的用途分类仍可帮助设计编辑模板。

少坤原则上认可一个空间共享一个逻辑库。我的建议是让知识库管理权限、版本、来源和检索，Wiki 负责阅读与编辑，本体约定对象及关系，metadata 保存具体属性。例如“政策由机构发布”是关系规则，某项政策的发布机构是实例信息，原文件提供证据。是否值得建立一种关系，可以看它能否回答“哪些论文用这个方法研究同一问题”。比较相反结论时，要一并保留样本、时间、指标和原文位置。

### 自定义目录与批量调整

我建议把“浙江的政策材料”保存为动态筛选，手工挑选的专题用集合管理。一份资料能进多个集合，移动或改名都保留原件身份。批量修改前固定勾选项或全部筛选结果，预览数量，逐份检查权限、版本和字段值。多值字段区分追加、移除和替换。纯分类变化只需更新查询索引，参与生成或检索文本的字段变化才需要刷新相应产物。独立授权或生命周期确有差异时再考虑拆库。

### WeKnora 提供的参照

所查 `main@d9c1cf65` 的创建界面提供 `document` 和 `faq`，后端另有 `wiki` 类型，文档库可单独开启 Wiki。PDF 和 Excel 都建为 `Knowledge` 的 `file` 条目，格式由 `file_type` 区分。`WikiPage` 通过 `source_refs` 引用资料，支持摘要、实体、概念、索引、综合和对比六类页面。页面链接图与 Neo4j 实体关系图谱分别维护。

后续源码核查还看到 `data_schema` 按 `knowledge_id` 读取 CSV／Excel 结构，`data_analysis` 用 DuckDB 执行只读 SQL。同期 DARPA 未发现对应计算路径。这个差异说明，统一资料身份后，替代 QT 仍需单独安排分析能力。上述工具当时未做运行验证。

延伸阅读　[DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md) · [DATGS 知识库 v2：11月设计讨论与判断依据](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md) · [AI4SS 产品逻辑与白色 UI 使用导览](/semantic/entities/projects/datgs/ai4ss/2026-10-27-product-logic/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《DATGS 知识库 v2：早期提案与外部参考》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/early-proposals-and-references.md)
