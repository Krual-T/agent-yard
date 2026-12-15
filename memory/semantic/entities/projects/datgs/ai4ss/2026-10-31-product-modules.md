---
type: Product Proposal
title: AI4SS 围绕研究工作的功能模块建议
description: 少坤计划让 AI4SS 各类研究任务拥有专属交互。我建议项目统一管理研究说明、资料和成果，各任务保存自己的操作状态，先用文献综述衔接研究设计来验证这套方案。
tags:
- work
- datgs
- ai4ss
- product
- information-architecture
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/2026-10-31-product-modules.md
  title: AI4SS 围绕研究工作的功能模块建议（重写前全文）
- resource: "conversation://codex/01a18ccd-d974-7992-92dc-613b14f19444"
  title: "2026-10-31 要求用第一性原理分析功能模块，随后明确每个任务计划采用独特交互，不局限于对话"
- resource: "https://lawftech.feishu.cn/docx/C8rVdVggLo6A4YxVGIRcc7rRngg"
  title: "AI4SS MVP revision 693，第4.5节确认信息与材料版本，第4.6节项目共享文件空间"
- resource: "https://lawftech.feishu.cn/docx/Y070dfZuWoTpisxvOJIcnM5bnYf"
  title: "AI4SS 页面字段 revision 1154，知识回流V1/V2为备选探索，收藏保留文件来源关系"
- resource: "https://www.nngroup.com/articles/mental-models/"
  title: "NN/g Mental Models，界面帮助用户预测系统行为"
- resource: "https://www.zotero.org/support/collections_and_tags"
  title: "Zotero Collections and Tags，同一条目可属于多个集合并保持单一条目"
- resource: "https://www.omg.org/cmmn/index.htm"
  title: "OMG CMMN，围绕持续更新的信息开展可灵活安排的知识工作"
- resource: "https://www.cs.umd.edu/~ben/papers/Shneiderman1997Direct.pdf"
  title: "Ben Shneiderman，直接操作以可见对象、动作及及时反馈组织交互"
---

# AI4SS 围绕研究工作的功能模块建议

少坤提出，各类研究任务应有各自的交互方式，可以超出对话。沿着这个要求，我建议从研究者需要操作的对象、需要作出的判断和操作后应看到的变化来设计工作台。具体模块和实施顺序当时仍待讨论。

### 项目保存共同依据，任务保存各自进度

空间管理长期方向、项目列表和共享资料。进入项目后，研究者主要在研究任务、资料、成果三个模块间工作。项目研究说明汇集目标、已确认判断、采用的材料版本、方法选择和待解决问题，区分 AI 推测与用户确认。项目共享 Sandbox 提供文件和执行环境，每个任务还要单独保存筛选、编辑、参数和运行状态。

| 工作台 | 研究者直接操作什么 |
| --- | --- |
| 问题发现 | 比较候选问题及正反证据，调整范围，留下选择理由 |
| 文献综述 | 筛选文献、标注原文，用证据矩阵整理主题和引用 |
| 研究设计 | 在方案画布上比较方法，检查假设、样本及材料缺口 |
| 知识加工 | 对照原文或表格制定编码规则，批量处理后抽样复核 |
| 模拟仿真 | 配置规则和参数，控制运行，比较不同情景的结果 |
| 后续撰写与审验 | 编辑段落、检查证据、处理批注，保留修订记录 |

### 让用户能预测资料去向

我建议项目上传默认留在项目，空间上传供各项目检索。项目引用一份资料后，本次研究实际采用哪个版本仍要单独记录。阶段成果自动保存，连同来源一起供用户查看、比较、修改和导出。星标只方便找回，质量确认和共享另有动作。用户选择共享到空间后，其他项目才可引用。即使去掉手动创建和授权独立知识库的流程，系统仍需提供解析、检索和来源管理。

最值得先试的是两次采用不同纳入标准的综述能否各自恢复，以及研究设计能否准确引用其中一版。综述更新时，设计工作台提示来源变化，由用户决定是否换版。再让第二个项目检索已共享成果并追到原件。知识网络、跨文件自动提炼和复杂多智能体展示，可等有具体查找或研究需求后再做。

[AI4SS MVP revision 693，第4.5节确认信息与材料版本，第4.6节项目共享文件空间](https://lawftech.feishu.cn/docx/C8rVdVggLo6A4YxVGIRcc7rRngg) · [Ben Shneiderman，直接操作以可见对象、动作及及时反馈组织交互](https://www.cs.umd.edu/~ben/papers/Shneiderman1997Direct.pdf)

延伸阅读　[已核对的研究空间、项目、非串行研究与共享 Sandbox 会议依据；10月30日补查收藏及知识回流](/semantic/entities/projects/datgs/ai4ss/2026-10-27-product-logic/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [AI4SS 开发进展与历史入口](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/datgs/ai4ss-development-plan.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)

[《AI4SS 围绕研究工作的功能模块建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/2026-10-31-product-modules.md)
