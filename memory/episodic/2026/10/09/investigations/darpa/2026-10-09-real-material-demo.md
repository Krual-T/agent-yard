---
type: Research Record
title: DARPA 真实材料 demo
description: 我在开发机独立建立 DARPA test 知识库，用四个真实项目的16份材料跑通导入、解析、索引、摘要和范围检索，11项检索检查全部通过。登录后界面交互、网页上传队列和全部 PDF 版面仍缺少完整验证。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md
  title: DARPA 真实材料 demo（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-real-material-demo.md"
  title: "DARPA 真实材料 demo · original-research-record"
---

# DARPA 真实材料 demo

少坤想用真实材料看清 DARPA 系统从接收交付包到查找答案的全过程。我在开发机新建 `DARPA test 知识库`，保留正式库原状，没有绑定 Agent。

## 选了哪些材料

ASIMOV、OPTIMA、SPRINT、ASSERT 各取项目介绍、公告正文和两份原附件，共8份正文、7份合计152页的 PDF、1份 DOCX。项目和公告从业务表导出，关系取自 `darpa_program_sam_mapping`，附件按登记信息从既有 OSS 提取原始文件。后来与官网核对，正文相符，八份附件逐字节一致。项目完成提示、公告失效状态和响应期限没有随正文入库，这组样本适合试检索，回答申报时效还缺信息。

## 实际跑通了什么

知识库沿用创建服务默认配置，正文用 builtin，PDF 用 PaddleOCR-VL，Office 用 AnyDoc，开启图片 OCR、英文图片描述、摘要、关键词和向量索引。导入时我修正了管理员权限判断，复用账户投影逻辑识别 `SUPER_ADMIN`，普通用户和停用管理员仍被拒绝。

CLI 串行处理完16份材料，64条处理记录全部完成。文档处理累计311.897秒，另计摘要生成；SPRINT 的 DOCX 单份占106.446秒。数据库里有155个父段、838个正文子段、16份摘要、图片 OCR 和描述各2条，共1,013条，含父段。项目介绍只挂项目，每个公告关联正文和两份附件。

实际调用检索服务、embedding 和 ES，11项检查均通过。五个中文问题都找到了原附件。OPTIMA 英文问题在关键词、向量、混合三种模式下都能找到 FAQ，ASIMOV 项目与 OPTIMA 公告取交集则都为空。我还读了命中正文，确认 ASIMOV 未公开预算、OPTIMA 要求完整8位算术准确性、SPRINT 首飞目标从合同授予起算42个月等关键信息。

## 接续开发时要留意

服务已合回开发机原项目，前后端分别用7000、7006端口，API、CLI 和 worker 共用 `data/knowledge/`。续处理可沿用导入名 `darpa-real-demo-20261009` 和原库，使用 `process`。材料详情、原件对照、处理历史和范围检索已通过构建及真实 HTTP 检查。浏览器在登录页后阻止了进一步读取，尚未完成登录后点击验收。网页上传队列也需单测。ASIMOV 部分 PDF 文本层有异常字符，152页版面与阅读顺序尚未逐页核验。

延伸阅读　[DARPA demo 官方来源核对](/episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md) · [DARPA 知识库材料检查界面](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md)

[《DARPA 真实材料 demo》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md)
