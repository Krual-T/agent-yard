---
type: Project Profile
title: 蓝藻业务平台与师兄历史交付
description: 3090 上的新业务工程、师兄历史交付和 ExifTool 的位置；异步流程 README 草案与后续接入入口
tags: [cyanobacteria, delivery, fastapi, taskiq, area-estimation]
status: draft
sources:
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/README.md
    title: 本人指定技术选型后整理的业务流程与历史交付核对
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/reference/intake-manifest.json
    title: 2026年12月3日两份 ZIP 传输与逐文件解压校验记录
---

# 蓝藻业务平台与师兄历史交付

2026年12月3日，本人提供 ExifTool 和师兄历史交付两个压缩包，要求解压到 3090，与原蓝藻研究项目放在一起，详细阅读其中 PDF 后先写流程 README。新工程暂名 `cyanobacteria_platform`，位于 `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_platform`，默认分支 `main`，与 `cyanobacteria_mae` 并列。

## 当前恢复入口

- **设计正文**：新工程根 `README.md`，包含旧流程对照、拟用架构、配置的 ELI5 解释、面积算法位置和后续验证顺序。
- **师兄历史交付**：`reference/senior_delivery/`，原附件名称为“项目部署.zip”，后续一律称师兄历史交付，避免与新工程部署混淆。
- **图片参数工具**：`reference/exiftool-13.38-windows-x64/`；本次提供的是 Windows x64 版。Linux worker 后续应使用 Linux ExifTool。
- **原压缩包与完整性记录**：`reference/archives/`、`reference/intake-manifest.json`。共解压并核对 860 个文件，其中师兄交付 352 个、ExifTool 508 个；原始资料均不入 Git。

只完成资料接收与方案文档；没有启动 Redis、MinIO、worker、模型或容器。项目路由与挂载名称见 LifeKernel 根 `AGENTS.md` 及 `scripts/devices/mounts.tsv`，项目内规则见新工程 `AGENTS.md`。

## 流程核对与接入状态

按两份 PDF、配套 Markdown 和包内代码核对，旧业务链为 HTTP 提交图片 URL → MySQL 保存任务 → worker 轮询领取 → 模型/面积计算 → 结果文件及 Nginx 下载 → MesaMQ HTTP Proxy 通知业务端。本人拟采用 FastAPI、React + TypeScript、Taskiq/Redis、SQLite/SQLAlchemy 2.x、MinIO 和 Docker，具体边界以远端 README 为准。

面积实现已定位到 `reference/senior_delivery/engines/batch_inference_with_area.py` 的 EXIF、相机投影、像素地面面积与 mask 累加函数；尚未做数值复现。师兄包内没有模型权重，部分构建所需文件缺失；本人确认已有 MAE 模型与代码，模型成果复用原 `cyanobacteria_mae` 研究工程。坐标及错误字段在 PDF 与当前代码之间存在差异，README 已列出兼容草案和联调核对项。

本人随后指定 **MinIO 对象默认保留 7 天，到期清理**。README 的运行配置增加 `storage.object_retention_days = 7`，计划由部署初始化设置任务 bucket 生命周期，覆盖原图、叠加图和 mask；下载签名的有效期独立配置。当前没有实际 MinIO 服务或生命周期规则。

之后接续时，先选定模型与部署元数据、准备完整 EXIF 原图，验证面积口径，再按 README 贯通异步任务与结果通知。研究实验入口仍见[蓝藻项目总览](../cyanobacteria-water-bloom-vision.md)，交付背景见[交付与导师汇报](delivery-and-report.md)。

## 我们自己的既有交付说明

- [项目实施方案](../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/文档/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)：第 3.3.4 节为 MAE 动态选择，第 3.4 节为面积测算，第 3.5 节为集成、接口、部署及测试，第 5 章列交付成果。模型成果包括权重、配置、输入输出规范及版本记录；模块成果包括 MAE、推理、面积程序与接口说明，另有部署和测试材料。原第 3.5 节采用 Vue3/TDesign、MLflow、PostgreSQL；本轮按本人新指定的 React/TS、SQLite、Taskiq/Redis 选型编写 README，原文描述的基础模型回退规则亦需按实际研究版本核对。
- [12 月 2 日导师交付沟通](delivery/proposal-and-delivery-meeting.md)：先取得面积与接口资料，把分割及面积封装为同一 API，复用到外部平台和自己的简版演示系统，之后推进 Docker 联调。导师提到“系统加模型”；纪要仍待本人审阅，正式合同指标需回查原文。
- [10 月 9 日导师进度汇报](delivery/advisor-report-20261009.md)：第 4 节按实施方案梳理研发、交付整理和后续集成事项；是当时进度记录，最新模型结果应回查研究项目页。
