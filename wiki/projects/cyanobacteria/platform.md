---
type: Project Profile
title: 蓝藻业务平台与师兄历史交付
description: 3090 单 worker 闭环已实测；模型与面积结果、Docker 入口、报告和 MinIO 七天生命周期
tags: [cyanobacteria, delivery, fastapi, taskiq, area-estimation]
status: draft
sources:
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/README.md
    title: 业务平台 README，含当前实现、启动方法和两次真实 CPU 闭环结果
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/runtime/sqlite/reports/worker-smoke-c77f8d3562b2/report.json
    title: 2026年12月3日最终应用镜像的完整处理报告
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/reference/intake-manifest.json
    title: 2026年12月3日两份 ZIP 传输与逐文件解压校验记录
---

# 蓝藻业务平台与师兄历史交付

2026年12月3日，本人提供 ExifTool 和师兄历史交付两个压缩包，要求解压到 3090，与原蓝藻研究项目放在一起，详细阅读其中 PDF 后先写流程 README。新工程暂名 `cyanobacteria_platform`，位于 `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_platform`，默认分支 `main`，与 `cyanobacteria_mae` 并列。本人随后授权先跑通整个 worker，已实现并完成两次真实图片处理，代码提交 `34f531c` 已集成到本地 `main`；仓库当前没有远端。

## 当前恢复入口

- **实现与运行说明**：新工程根 `README.md`，包含旧流程对照、三层架构、配置的 ELI5 解释、Docker 启动与复跑、面积假设和实测报告。
- **师兄历史交付**：`reference/senior_delivery/`，原附件名称为“项目部署.zip”，后续一律称师兄历史交付，避免与新工程部署混淆。
- **图片参数工具**：`reference/exiftool-13.38-windows-x64/`；本次提供的是 Windows x64 版。当前 Linux worker 使用 Debian ExifTool 12.57，已成功读取实测 M3TD 原图所需字段。
- **原压缩包与完整性记录**：`reference/archives/`、`reference/intake-manifest.json`。共解压并核对 860 个文件，其中师兄交付 352 个、ExifTool 508 个；原始资料均不入 Git。

项目路由与挂载名称见 LifeKernel 根 `AGENTS.md` 及 `scripts/devices/mounts.tsv`，项目内规则见新工程 `AGENTS.md`。Docker Compose 项目为 `cyanobacteria-worker`；API、worker、Redis、MinIO 已启动，initialize 一次性初始化完成后以 0 退出。API 仅监听服务器 `127.0.0.1:18780`，`/health` 和 `/docs` 可用；Redis、MinIO 没有宿主机端口映射。只操作本项目容器，不影响原研究与标注服务。

## 流程核对与接入状态

按两份 PDF、配套 Markdown 和包内代码核对，旧业务链为 HTTP 提交图片 URL → MySQL 保存任务 → worker 轮询领取 → 模型/面积计算 → 结果文件及 Nginx 下载 → MesaMQ HTTP Proxy 通知业务端。当前后端采用 FastAPI、Taskiq/Redis、SQLite/SQLAlchemy 2.x、MinIO 和 Docker；React + TypeScript 前端待实施，具体边界以远端 README 为准。

面积来源为 `reference/senior_delivery/engines/batch_inference_with_area.py`。新提取实现位于 `backend/app/infrastructure/area.py`，逐像素四角投影、每次 64 行，取消旧稀疏网格插值，消除了旧代码末行/末列未填充零值导致的面积低估；正射独立解析式和斜拍外边界投影基准均已通过。师兄包内没有模型权重，部分构建所需文件缺失；本人确认已有 MAE 模型与代码，模型成果复用原 `cyanobacteria_mae` 研究工程。坐标及错误字段在 PDF 与当前代码之间存在差异，README 已列出兼容草案和联调核对项。

本人随后指定 **MinIO 对象默认保留 7 天，到期清理**。`backend/config/runtime.toml` 使用 `storage.object_retention_days = 7`；部署初始化已创建私有、未启用版本控制的任务 bucket，写入并读回 MinIO `Expiration.Days = 7`，覆盖原图、叠加图、mask 和烟测输入。签名链接有效期独立配置。七天实际删除尚待时间经过及后台扫描验证。

## Worker 闭环实测（2026-12-03）

已实跑 HTTP API → Taskiq Redis Stream → worker 下载/EXIF/MAE/面积 → MinIO 原图与结果图 → SQLite 结果及待发事件 → 独立 Redis 结果 Stream → 模拟平台消费并 ACK。数据库服务依赖抽象仓储协议，API 和 worker 各自组装依赖；消息发送失败可补发而不重新推理，租约与领取令牌隔离旧 worker。

- 原图：研究工程 `data/蓝藻-分割/v2/dataset/images/DJI_20250901110821_0101_V.jpeg`，M3TD、4032×3024、完整 EXIF，原字节复制到本项目 `runtime/sqlite/input.jpg`。
- 模型：复用研究源码 `77df6a2e74ad5cb5c055ae9521b4e1f92ae051a0`；路由权重 `experiments/router-ties-20261007/router/router.pt`，专家权重 `checkpoints/exp-20261004-v1-mechanism-{专家}/best.pt`。MAE 在三个专家中选择，pooled 不参与路由；本图只执行 `low_contrast`。研究工程通过只读卷挂载，未修改代码、权重或环境。
- 配置：CPU 4 线程，一个 worker 容器/进程、单任务并发，不映射 GPU；Python 3.10.22、PyTorch 2.5.1+cu121、OpenCV 4.11.0。API/worker 各限 4 CPU、8 GiB。
- 两次处理结果一致：面积 **916.665828 m²**、覆盖率 **4.484339%**；首次含模型加载 **43.498 秒**，最终镜像复跑 **39.242 秒**，不含排队。
- 原图下载与存储后字节完全一致；mask 为原尺寸 0/255 PNG，叠加图原尺寸。成功与缺 EXIF 失败（100003）都收到结果消息；重复提交复用任务，实际领取次数 1；消费 ACK 后 pending=0。
- 最终报告：`runtime/sqlite/reports/worker-smoke-c77f8d3562b2/report.json`，同目录有 `mask.png` 和 `overlay.png`；首轮报告为 `worker-smoke-51a38a8b808d/report.json`。7 项自动检查全部通过，含面积基准、过期领取隔离、最后一次中断和通知补发。运行数据与报告保留在服务器，不入 Git/RustFS。

模型仍用原中心 ROI 做路由；专家采用全图按比例短边 896、补齐至 32 倍数、恢复原尺寸 mask 的新接入策略，历史中心 ROI 精度分数不能直接套用。面积使用水平水面与师兄相机参数，水面相对起飞点高差暂设 0 m，实际高度为 EXIF RelativeAltitude 减该高差；现场面积精度需已知面积参考核验。

后续优先验证更多原图及已知面积参考，再接 React 演示页、真实平台 MQ 和鉴权。GPU 性能、Redis/MinIO 容器级故障及正式消费端超时回收待验证。研究实验入口见[蓝藻项目总览](../cyanobacteria-water-bloom-vision.md)，交付背景见[交付与导师汇报](delivery-and-report.md)。

## 我们自己的既有交付说明

- [项目实施方案](../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/文档/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)：第 3.3.4 节为 MAE 动态选择，第 3.4 节为面积测算，第 3.5 节为集成、接口、部署及测试，第 5 章列交付成果。模型成果包括权重、配置、输入输出规范及版本记录；模块成果包括 MAE、推理、面积程序与接口说明，另有部署和测试材料。原第 3.5 节采用 Vue3/TDesign、MLflow、PostgreSQL；本轮按本人新指定的 React/TS、SQLite、Taskiq/Redis 选型编写 README，原文描述的基础模型回退规则亦需按实际研究版本核对。
- [12 月 2 日导师交付沟通](delivery/proposal-and-delivery-meeting.md)：先取得面积与接口资料，把分割及面积封装为同一 API，复用到外部平台和自己的简版演示系统，之后推进 Docker 联调。导师提到“系统加模型”；纪要仍待本人审阅，正式合同指标需回查原文。
- [10 月 9 日导师进度汇报](delivery/advisor-report-20261009.md)：第 4 节按实施方案梳理研发、交付整理和后续集成事项；是当时进度记录，最新模型结果应回查研究项目页。
