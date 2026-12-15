---
type: Research Record
title: DARPA 知识库材料检查界面
description: DARPA 材料检查界面把项目与公告的关联浏览、原件与解析结果对照、检索命中定位和处理历史放在同一套界面里。开发机用16份真实材料验证了主要数据链路，浏览器交互和视觉效果仍待验收。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md
  title: DARPA 知识库材料检查界面（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-knowledge-inspection-ui.md"
  title: "DARPA 知识库材料检查界面 · original-research-record"
---

# DARPA 知识库材料检查界面

少坤希望能直接检查知识库收进了哪些材料、解析出了什么、检索为什么命中。开发机上的实现把 `/knowledge-bases` 和单库详情做成独立页面，沿用原有登录和管理员权限。

### 浏览与检索采用不同的范围

材料可切换“全部材料／按项目／按公告”。项目下列自身资料和关联公告，公告下列正文、附件及关联项目。展开关联项目只看直接归属项目且未绑定公告的文件，避免绕回其他公告。关系取自业务库的明确配对，保留 SAM／SBIR 命名空间。目录只列本库材料，未关联文件和没有已收录公告的项目也有入口。每组按文档 ID 去重，顶层和组内每次各取30项，搜索自动展开匹配路径。

内容检索默认混合模式，也可选关键词或语义。项目和公告条件按文档直接归属在 ES 召回前过滤，同时选择取交集。`matched_chunk_ids` 保留真实命中位置，补全的父段另行标识。普通网页上传当时没有项目、公告归属填写入口。

### 从原件检查到索引

详情默认并排展示原件与解析正文，另有分段、材料信息和处理日志。分段按 `parent_chunk_id` 嵌套，字符位置与原件页码分开。原摘要参与检索，中文摘要存入同一分段的 `metadata.summary_zh`，两者分别从正文生成。中文失败可单独补做，无需增加向量。正文完成后摘要仍在生成时显示处理中，摘要失败显示部分失败。日志分批次展示各阶段耗时和异常，正文耗时不含摘要，当前产物数量不随历史批次切换。

SPRINT 的 Word 原件重处理后，四图均回到正文位置，包括两张由 EMF 转出的图片。213个分段中有35个父段、169个正文片段、各4个图片 OCR 和描述、1个双语摘要。正文索引177个向量，原摘要另有1个。其余15份沿用原解析结果。

改动已接回开发机原目录，未推送。16份演示材料通过真实接口检查，另用14,433份交付清单只读验证目录，涉及825个项目和4,893个有材料的公告。生产构建通过，私有站点访问策略阻止了登录后的实际点击、滚动与视觉验收。

[《DARPA 知识库材料检查界面》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md)
