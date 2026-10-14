# DARPA 摘要中的拒答内容诊断

2026-10-15，北京时间 00:05 起，只读核查正式知识库 `3b310c70-d348-4d11-ad19-830b988f7004`、原件存储、Elasticsearch 和开发机后端代码。源码版本为 `0ee7188`，目录为 `/home/tsk/projects/darpa_fullstack/darpa_backend`。本次没有修改业务代码、正式数据、模型配置或服务状态，也没有重新调用模型生成摘要。

## 已确认的生成过程

用户贴出的两条异常属于 `notices[].summary`，其 `summary_source.kind` 均为 `document_summary`。摘要来自对应的 `notice_page`。

| 对象 | notice_page document ID | 存储原件和解析正文的完整内容 |
| --- | --- | --- |
| PERFECT Proposers Day，DARPA-SN-12-27 | `07dcc9c1-ee78-4b47-8ab6-750531338280` | `See the attached DARPA-SN-12-27 document.` |
| N-ZERO Workshop，DARPA-SN-17-35 | `f4cf8dcd-e019-420a-87b9-2c2144be5d69` | `See the DARPA-SN-17-35 document attached.` |

两份存储原件、数据库正文分块均为 41 个字符，历史 `summary_original` 与 `summary_zh` 阶段也都记录 `input_characters=41`、一个来源分块、未截断。解析结果忠实保留了这两份原件的内容。

1. `management/repository.py:1463` 的 `load_document_chunks` 仅选择当前 `knowledge_id` 的 `text`、`image_ocr`、`image_caption`。同公告下的附件是其他 document，不会加入此次摘要输入。
2. `documents/postprocessing_service.py:121` 用通用指令 `Summarize the supplied knowledge source accurately and concisely.` 请求原文摘要，把上述正文直接作为 `user` 消息。调用没有提供附件内容，也没有浏览或读取关联资料的工具。
3. 中文摘要在同文件第 71 行独立请求，系统指令要求根据原始材料写中文摘要，`user` 消息仍是同一份正文。中文摘要直接从正文生成。
4. 已保存的模型输出表明，它把正文里的“看附件”解释成当前对话中的材料请求，随后回答无法看到附件、要求用户粘贴或上传。PERFECT 的英文输出还根据公告编号推测含义；这些内容超出了原件提供的事实。
5. 两条生成路径都只检查 `str(response["content"]).strip()` 是否为空。非空拒答进入摘要保存；中文随后标记为 `completed`。仓储 `set_chinese_summary` 的完成检查也只有内容非空，没有验证摘要语义。

因此，生成异常由“只有附件指引的输入 + 通用对话式摘要请求 + 非空即接受的保存条件”共同造成。现有提示词没有规定仅含链接或附件指引时的输出，也没有明确要求把原文中的指令作为待概括的数据处理。

## 附件与检索传播

对应的 PDF 都已在同一知识库中独立处理完成，具有正常中英文摘要：

| 公告 | PDF document ID | PDF 标题 |
| --- | --- | --- |
| DARPA-SN-12-27 | `8d02908d-8047-472a-81e9-27e373fb364c` | PERFECT Proposers Day Notice_DARPA-SN-12-27_Final For Posting_27Jan2012.pdf |
| DARPA-SN-17-35 | `d37d8e36-f160-4ae1-8c13-54ade2dc4165` | DARPA-SN-17-35_Final_For_Posting_12May2017.pdf |

它们分别与异常页面共享 `sam:7b03f593eda9a6e46cac0eacdc14fff2`、`sam:e3eab051ff138e7258e1f307ee455c79`。当前摘要流程只按 document 处理，未使用这些关系补充输入。

`access/agent_directory_repository.py:163` 将公告卡片关联到 `notice_page`；第 179—188 行优先读取状态为 `completed` 的中文摘要，再使用原文摘要。两条错误中文摘要因此原样出现在检索结果。该过程没有重新调用模型。

两份错误英文摘要分别为 868、294 个字符；历史阶段均记录一个摘要向量已索引。本次 ES 查询也实际读到这两条完整拒答，chunk ID 分别为 `0108db58-50c2-4c01-8c93-41cc2ea92ee6`、`4d4713f6-9fec-4a54-8d67-9b3bb143fe6f`。中文摘要保存在 summary chunk 的 metadata，不单独建立向量。

## 全库范围

00:07:32 的只读一致快照覆盖 13,921 份启用、未删除且具有活动摘要分块的文档。以摘要开头的明确第一人称拒答措辞筛选，例如 `I can't`、`I cannot`、`I don't`、`我无法`、`抱歉，我无法`：

| 项目 | 数量 |
| --- | ---: |
| 原文或中文摘要命中的文档并集 | 399 |
| 原文摘要命中 | 391 |
| 中文摘要命中 | 85 |
| 两种摘要同时命中 | 77 |
| notice_page | 364 |
| notice_attachment | 35 |

399 份全部为 `parse_status=completed`、`summary_status=completed`。按当前正文重建摘要输入，340 份不超过 100 个字符，其余 59 份不超过 384 个字符。典型输入为 `See attachment.`、`No Description Provided`、仅包含 SAM.gov 链接的提示、YouTube 录像链接或查看器提示。

399 是按上述明确措辞识别的下限，不能当作全部摘要质量问题总数。宽范围关键词扫描另取得 449 个候选，但其中含正常表格中的“请提供页码”等内容，不能全部认定为异常。原文与中文独立生成，所以部分文档只有一种摘要出现拒答；399 不表示 399 个中文卡片都显示拒答。

## 正文前缀与摘要拒答的交集

00:20:41 按本人要求取消正文 200 字符上限，重查整个正式知识库中已完成、启用、未删除文档的正文。以 `See the` 开头的文档仍为 105 份，全部是 `notice_page`，全部短于 200 字符；忽略大小写也为 105 份。

同一快照按此前的原文摘要拒答规则重新得到 391 份，其中 103 份正文以 `See the` 开头，288 份使用其他开头。105 份前缀匹配文档中，另有 2 份未命中该原文摘要拒答规则。

其他 288 份的正文包含 `See attachment.`、`See attached ...`、`Please see ...`、修正案指引和仅含链接的提示。因此，正文前缀匹配与摘要拒答匹配覆盖不同集合。只读查询及明细保存在 `tmp/darpa-see-the-overlap-20261015.py` 与同名 `.json`；此前带长度上限的结果保存在 `tmp/darpa-see-the-count-20261015.json`。

## 证据位置

本地忽略目录 `tmp/` 保存本次只读脚本 `darpa-summary-content-audit-20261015.py`，以及三份查询输出：

- `darpa-summary-content-audit-20261015.jsonl`：初次扫描、两个目标的正文、摘要与历史阶段。
- `darpa-summary-content-audit-20261015-detail.jsonl`：扩大措辞覆盖后的全库统计及候选正文。
- `darpa-summary-content-audit-20261015-targets.jsonl`：通过项目实际 storage 接口读取的两份原件，以及 ES 和关联 PDF 查询结果。此文件仅用于目标样本核查。

历史任务的模型标识仅记录为 `application:chat`；本次没有恢复历史完整 HTTP 请求或重新采样。两份原件、正文分块、历史输入长度、持久化输出、ES 内容和当前代码共同支持上述原因。
