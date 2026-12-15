---
type: Research Record
title: "DARPA 真实材料 demo"
description: "研究记录：DARPA 真实材料 demo；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-real-material-demo.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# DARPA 真实材料 demo

2026-10-09，按用户要求在开发机创建独立 test 知识库，以四个真实项目验证交付包接收、解析、索引、摘要和范围检索。

## 知识库与访问

- 名称：`DARPA test 知识库`。
- UUID：`8cc68ae0-616a-4808-9ac8-fa985462b250`。
- 按当前创建服务复制默认配置：父段4096/子段1024字符、重叠200/204；正文 builtin、PDF PaddleOCR-VL、Office AnyDoc；图片 OCR、英文图片描述、摘要、关键词和向量索引开启。Wiki、graph、结构化提取关闭。
- 保持正式库 `3b310c70-d348-4d11-ad19-830b988f7004` 不变，没有 Agent 绑定。
- 私有网络访问：`http://100.92.227.64:15016/login`，使用已有开发账号。当前SSH转发绑定此私有IP。
- 原目录统一启动：`/home/tsk/projects/darpa_fullstack/service/run.sh`。前端生产构建监听7000，后端和Celery由原有app进程管理器启动，后端监听7006。
- 本地 SSH 转发 tmux `darpa-demo-forward` 已转到原目录前端7000；独立目录的5016／6016及demo worker已停止，开发副本作为备份保留。
- 初次demo使用只消费 `knowledge_core,embedding`、并发1的临时worker；当前已使用原目录的统一Celery启动配置。CLI自身串行处理，不依赖worker。
- 原目录已执行 `./service/frontend-build.sh --webpack`，56/56页面通过；`./service/run.sh` 启动成功，7006真实HTTP验收通过。
- 材料管理页面已完成后续改造，见[材料检查界面](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md)：详情、原件与正文对照、分段及图片、处理历史、范围检索和只读配置。前端构建通过；后端全套962 passed／28 skipped，存储目录修复专项11 passed，运行中16份demo真实HTTP验收通过。已重载开发API和worker。

## 材料和来源

| 项目 | program_nid | 公告编号 | 原附件 |
| --- | --- | --- | --- |
| ASIMOV | 3304 | HR001124S0011 | Amendment-02征集书PDF、FAQ v1.3 PDF |
| OPTIMA | 3493 | HR001123S0026 | Amendment-02征集书PDF、2023-03-20 FAQ PDF |
| SPRINT | 3572 | HR001123S0031 | 完整征集DOCX、Program Overview PDF |
| ASSERT | 3763 | HR001123S0047 | 完整征集PDF、FAQ v2 2023-09-05 PDF |

每项目四份：项目介绍、公告正文、两份附件。合计16份，7 PDF共152页、1 DOCX、8份正文。压缩包3,540,063 bytes。

项目字段和正文来自 `darpa_program`；公告字段和全文来自 `sam_opportunity`；项目公告关系来自 `darpa_program_sam_mapping`。原附件按 `attachments_json.files` 精确匹配，从既有 OSS 下载，保留原始字节。材料直接项目归属另结合标题和全文检查。

初次准备未重新从官网下载。随后按用户要求完成[官方来源核对](/episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md)：四项目Summary、四公告Description均一致；从SAM可见官方附件链接重新下载8原件，与demo逐字节一致。确认ASIMOV官网“项目已完成”和四公告Inactive/响应期限未随正文入库；ASIMOV另有日期更晚的第二轮FAQ未选入，不能宣称材料完整或可回答当前申报状态。此次只读核对没有替换材料或更新知识库。

样本为既有历史采集材料，不代表公告全部附件齐全；未将既有摘要或解析文本冒充原件。离线检查0错误/0警告，8附件均可打开，DOCX另用本地AnyDoc试读。ASIMOV部分PDF文本层有字体字符异常，需要以正式Paddle解析结果和原文问答验证质量。

本地材料目录：`tmp/darpa-real-demo-20261009/`，其中保留ZIP、六CSV交付目录、`HANDOFF.md`、`document-inventory.csv`、`source-evidence.json`、`attachment-scope.csv` 和 `demo-questions.md`。原件、源库导出和运行证据均不进入Git。

## 运行入口

SSH：`fayu-dev-tsk`。

后端目录：`/home/tsk/projects/darpa_fullstack/darpa_backend`。用户要求合回原目录后，已接收开发分支全部提交及demo文件。

前端目录：`/home/tsk/projects/darpa_fullstack/frontend`。

后端相对目录：

- 材料：`.test-impact/darpa-real-demo-20261009/`。
- 运行证据：`.test-impact/darpa-real-demo-runtime-20261009/`，包括 `knowledge-base.json`、`import.log`、`api.log`、`web-webpack.log`、`worker.log`、`inspect_demo.py`、`verify_demo.py`。
- 原件及解析产物：`data/knowledge/`，API、CLI和worker使用同一根目录。

已执行 `plan`，确认新增16份、复用0份，无冲突。随后执行 `import --yes`。重试应沿用库UUID、材料UUID与导入名 `darpa-real-demo-20261009`；使用 `process` 继续处理未完成材料，无需重新创建库。

```bash
UV_NO_SYNC=1 TMPDIR="$PWD/.test-impact/tmp" PYTHONPATH="$PWD" \
uv run --no-sync python -m app.modules.knowledge.ingestion \
  --env-file /home/tsk/projects/darpa_fullstack/darpa_backend/.env \
  --scratch-root .test-impact/darpa-real-demo-runtime-20261009/scratch \
  status --knowledge-base-id 8cc68ae0-616a-4808-9ac8-fa985462b250 \
  --name darpa-real-demo-20261009 --actor-user-id 1
```

导入权限复用 `CurrentUser.from_user_account`：真实账户表以 `role=admin` 保存管理员，投影后为 `SUPER_ADMIN`。普通用户和inactive管理员仍应被拒绝。后端提交 `34a8489d529aa44f95588789aae784470fb22e2d`，仅涉及权限判断、对应PostgreSQL测试和行为声明三个文件；工作树干净，未push。

权限针对性测试6 passed；提交门禁治理14 passed，unit/contract为735 passed、3 skipped、6 deselected。完整 `pytest -q tests` 退出码0：952 passed、27 skipped、17 warnings，耗时1515.31秒。跳过项中2项缺可选解析依赖，25项缺对应OCR、VLM、模型、rerank或Wiki配置；ingestion测试无跳过。本次实际demo另外运行了真实Paddle、AnyDoc、图片增强和embedding，不以跳过的测试代替验证。日志在后端工作树 `.test-impact/ingestion-auth-20261009/`。

## 验证状态

16份原件全部完成解析、索引与摘要，`import`退出码0、errors为空；`verify_demo.py`退出码0。

`knowledge_processing_spans`已有64条completed记录：16个文档根记录和各16条docreader/chunking/indexing阶段记录，无running残留。文档处理累计311.897秒，分阶段约157.816/95.719/57.984秒；这些时间不含后续摘要生成，不能当作整个导入墙钟耗时。SPRINT DOCX单文档处理106.446秒。完整状态快照在 `processing-results.json`。

| 产物 | 数量 |
| --- | ---: |
| 父段 parent_text | 155 |
| 正文子段 text | 838 |
| 文档摘要 summary | 16 |
| 图片 OCR image_ocr | 2 |
| 图片描述 image_caption | 2 |

共1013条数据库chunk记录，`index_status=ready`；此数字包含父段，不能当作向量条数。所有chunk的 `document_type/program_nids/notice_ids` 与所属文档一致。每项目4份材料，每公告3份，项目介绍不挂公告。

真实检索调用正式 `search_service.search`、配置中的embedding和ES，11项全部通过，无degradation。五个中文问题的混合检索均命中相应原附件，另分别检查OPTIMA英文问题在keyword/dense/hybrid下召回FAQ，以及ASIMOV项目与OPTIMA公告交集在三种模式下为空。检索完整响应保存在 `retrieval-results.json`，摘要在 `retrieval.log`。

逐项阅读返回的非summary正文，确认以下答案依据确实存在：

- ASIMOV FAQ：项目和单团队预算不公开，不可编造金额。
- OPTIMA FAQ：室温或300K；8位整数MAC及完整8位算术准确性。
- SPRINT DOCX：Phase1A概念设计/CoDR，Phase1B初步设计、风险降低、有限详细设计/PDR。
- SPRINT介绍PDF：42个月首飞目标；征集DOCX另明确以合同授予为时间起点。
- ASSERT FAQ：一份提案聚焦单技术方案，足够不同的方案可分别提交。

这些结果证明所测证据可解析和召回，没有逐页人工验收152页版面、阅读顺序或所有图片。ASIMOV关键预算问答可读，不能由此推断全文OCR无损。后续已实现[材料检查界面](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md)，业务归属和metadata只读展示，尚未新增归属编辑入口。

网页登录页曾成功加载，后续DOM读取被内置浏览器URL安全策略拦截。尚未完成已登录页面的交互验收，未绕过该限制；不能据HTTP200声称文档详情和检索界面均已验收。私有转发下直接访问未登录的业务路径会被middleware重定向到远端端口的localhost地址，应从上述 `/login` 进入。Worker报告ready，但本次16文档经CLI处理，网页上传的实际排队消费尚未独立验收。
