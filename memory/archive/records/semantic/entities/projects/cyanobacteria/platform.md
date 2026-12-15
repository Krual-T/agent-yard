---
type: Project Profile
title: 蓝藻业务平台与师兄历史交付
description: 3090 已部署 React 工作台、二值与六类 DINO 单模型、MLflow 和鉴权，当前用 Redis，外部 MQ 待联调
tags: [cyanobacteria, delivery, fastapi, taskiq, area-estimation]
status: draft
sources:
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/README.md
    title: 业务平台 README，含当前实现、启动方法和两次真实 CPU 闭环结果
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/docs/architecture.md
    title: 模型目录与专家组、批量处理、MQ 对接结构及实施边界
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/runtime/sqlite/reports/worker-smoke-c77f8d3562b2/report.json
    title: 2026年12月3日最终应用镜像的完整处理报告
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/runtime/sqlite/diagnostics/worker-latency-20261203/
    title: 同日 CPU 与 GPU 的首次加载、预热处理及分段计时，含 mask 数值比较
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/reference/intake-manifest.json
    title: 2026年12月3日两份 ZIP 传输与逐文件解压校验记录
  - resource: https://github.com/HHU-Qi-Lab/cyanobacteria-platform/pull/1
    title: GitHub CI 与 3090 镜像发布
  - resource: https://github.com/HHU-Qi-Lab/cyanobacteria-platform/actions/runs/47771419029
    title: 首轮 GitHub 托管 CI 与业务镜像构建记录
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
---

# 蓝藻业务平台与师兄历史交付

## 2026-12-15 运行版

[PR 2](https://github.com/HHU-Qi-Lab/cyanobacteria-platform/pull/2) 的 9cb0d51 已部署在 3090，尚未合并。Docker 操作用已有 hhu-lab-3090-root，开发仍用 tsk。API 仅绑定 127.0.0.1:18780，本机 SSH 转发同端口，原 19973 测试环境已关闭。浏览器使用项目私有 .env 中的 CB_API_KEY 登录，有效期 8 小时。React + TypeScript 实现批量提交、左右对比和下载。GPU 1 单 Worker，Redis 调度及结果通知，MinIO 7 天过期已读回，MLflow 3.10.1 独立 SQLite 与本地只读制品。二值 cb-seg-binary-mae 和六类 cb-seg-sixclass-dino 均为 v1，别名 champion。六类使用单个 DINOv2 B Teacher step 200 四向推理，输出全图像素占比。分类未部署。本人要求对方 MQ 尚未跑通时保留 Redis。

25 项容器测试、React 浏览器和真实 GPU 流程通过，二值 916.56 平方米、4.48%，六类掩膜与迁移前字节一致。批次 051167d3-bae2-49c2-ab63-8f1dbaac4ea6，报告 runtime/sqlite/reports/worker-smoke-be3d924ff7d7/report.json。部署说明见服务器项目 README。以下为前期讨论和历史记录。


2026年12月3日，本人提供 ExifTool 和师兄历史交付两个压缩包，要求解压到 3090，与原蓝藻研究项目放在一起，详细阅读其中 PDF 后先写流程 README。新工程 `cyanobacteria_platform` 位于 `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_platform`，默认分支 `main`，与 `cyanobacteria_mae` 并列。本人随后授权先跑通整个 worker，已实现并完成两次真实图片处理，初版代码提交 `34f531c` 已集成到本地 `main`；随后按本人加速请求，GPU 与后处理优化代码 `9a9fa16` 已集成并部署。

## GitHub 协作与发布（2026-12-07）

本人建立了 **HHU Qi Lab** 组织，`Krual-T` 为所有者。[蓝藻业务平台的私有仓库](https://github.com/HHU-Qi-Lab/cyanobacteria-platform)已迁入组织；3090 的 `origin` 已更新并验证可拉取，`main` 仍是 `908aca5`。已核对上库历史，真实原图、模型权重、凭据和原始交付包留在 3090。

[PR #1](https://github.com/HHU-Qi-Lab/cyanobacteria-platform/pull/1) 接入 GitHub 托管 CI 和私有 GHCR 发布。首轮 PR 已通过后端测试、Compose 配置校验和业务镜像构建。合入 `main` 后才会发布镜像；3090 在本地按确认的摘要更新 API 与 worker，模型权重继续只读挂载。合并、私有镜像拉取和 GPU 实图及回滚演练均待进行。组织暂用 GitHub Free，私有 `main` 没有强制 PR 审核。

## 首轮设计协作（2026-12-07）

[协作启动会](/archive/records/semantic/entities/projects/cyanobacteria/delivery/platform-kickoff-20261207.md)明确先梳理需求和后端设计，前端先用于演示和自测，按 12 月底目标倒排。建议孔星雨负责 API 与结果契约、杜欣宇负责任务状态与异步执行；个人分工、初稿时间及对接未决事项仍待少坤确认，详见会议页。河海项目飞书协作使用本机 `hhu-lab` 配置（读取本人资源时显式指定 `--profile hhu-lab --as user`），不切换本机默认的 `fayu` 配置。

## 当前恢复入口

- **实现与运行说明**：新工程根 `README.md`，包含旧流程对照、三层架构、配置的 ELI5 解释、Docker 启动与复跑、面积假设和实测报告。
- **师兄历史交付**：`reference/senior_delivery/`，原附件名称为“项目部署.zip”，后续一律称师兄历史交付，避免与新工程部署混淆。
- **图片参数工具**：`reference/exiftool-13.38-windows-x64/`；本次提供的是 Windows x64 版。当前 Linux worker 使用 Debian ExifTool 12.57，已成功读取实测 M3TD 原图所需字段。
- **原压缩包与完整性记录**：`reference/archives/`、`reference/intake-manifest.json`。共解压并核对 860 个文件，其中师兄交付 352 个、ExifTool 508 个；原始资料均不入 Git。

项目路由与挂载名称见 LifeKernel 根 `AGENTS.md` 及 `scripts/devices/mounts.tsv`，项目内规则见新工程 `AGENTS.md`。Docker Compose 项目为 `cyanobacteria-worker`。12 月 7 日接入 GitHub 时核实 API、GPU worker、Redis、MinIO 都已停止，迁移没有重启服务。上次实测配置为宿主机 GPU 0（由 `.env` 的 `CB_GPU_DEVICE_ID` 指定，默认 0），容器内 `cuda:0`；单任务并发，PyTorch 分配器额度为显卡 25%（3090 约 6 GiB，另有 CUDA 上下文开销）。路由模型在监听队列前加载，专家按 MAE 选择后加载并缓存最近一个。运行时 API 仅监听服务器 `127.0.0.1:18780`，可通过 `/health` 和 `/docs` 检查；Redis、MinIO 没有宿主机端口映射。

## 流程核对与接入状态

按两份 PDF、配套 Markdown 和包内代码核对，旧业务链为 HTTP 提交图片 URL → MySQL 保存任务 → worker 轮询领取 → 模型/面积计算 → 结果文件及 Nginx 下载 → MesaMQ HTTP Proxy 通知业务端。当前后端采用 FastAPI、Taskiq/Redis、SQLite/SQLAlchemy 2.x、MinIO 和 Docker；React + TypeScript 前端待实施，具体边界以远端 README 为准。

面积来源为 `reference/senior_delivery/engines/batch_inference_with_area.py`。新提取实现位于 `backend/app/infrastructure/area.py`，逐个蓝藻像素计算四角投影、每次处理 64 行，整幅图的有效性由四个边界角点验证；取消旧稀疏网格插值，消除了旧代码中末行/末列未填充而保留零值导致的面积低估；正射独立解析式和斜拍外边界投影基准均已通过。师兄包内没有模型权重，部分构建所需文件缺失；本人确认已有 MAE 模型与代码，模型成果复用原 `cyanobacteria_mae` 研究工程。坐标及错误字段在 PDF 与代码之间存在差异，README 与架构设计已记录 MQ 联调核对项。

本人随后指定 **MinIO 对象默认保留 7 天，到期清理**。`backend/config/runtime.toml` 使用 `storage.object_retention_days = 7`；部署初始化已创建私有、未启用版本控制的任务 bucket，写入并读回 MinIO `Expiration.Days = 7`，覆盖原图、叠加图、mask 和烟测输入。签名链接有效期独立配置。七天实际删除尚待时间经过及后台扫描验证。

## 批量、模型目录与 MQ（同日后续澄清）

本人确认一般一批约 100 张，数量不设固定上限，图片 `img_id` 唯一；后端环境使用 **uv + pyproject.toml**。随后明确：**师兄交付用于参考，不要求兼容其 API；重点保持 MQ 消息结构一致。** 新 API 计划提供模型目录，以 `model_ids` 列表选择能力。

- 三套能力分别为严重程度分类 MAE、二值分割 MAE、六类分割 MAE。建议每套 MAE 作为一个公开模型，组内路由器和专家各有内部 ID，发布清单固定权重、专家槽位、预处理与标签。100 张选择三套 MAE 产生 300 个业务任务；每组 hard top-1 选择一位专家，组内执行记录保存在结果中。分类和六类发布权重仍需冻结，平台目前仅接入二值 MAE。
- 师兄 API 已支持批量接收。实际 Compose 中分割逐张原图处理；分类代码具备跨图组批能力，但部署为 batch size 1、等待 0 秒。滑窗 tile batch 和单图复核 probe batch 不等于多张原图组批。
- 重点 PDF 为 `蓝藻识别架构对接文档_v3.pdf`（13 页），第 4—7 节定义 MQ；`项目交接报告.pdf`（20 页）补充流程。v3 分割坐标为 longitude/latitude 对象与具名角点，代码却使用数组；目标按文档写明结构，实际消费版本待联调核对。分类 MQ 结构有 model_id/pred_label，形态标签与我们的五级严重程度不同。v3 未规定六类 mask，也未在分割消息中定义 model_id，这两项不能擅自套用二值消息。
- MesaMQ HTTP Proxy 使用表单 producer/topic/message/keys，keys=img_id；message 为业务 JSON 字符串，MU 头才做 base64。成功值 SUCCESS、UTC+8 时间和结构化整数错误码按文档序列化。真实平台适配尚未实施，当前 Redis 是模拟结果通道。
- uv 环境、uv.lock 和离线 Docker 构建已完成；候选镜像 `cyanobacteria-platform-worker:uv-20261203` 容器内 20 项测试通过，100/1000 张提交 Schema 校验通过，未将这些验证请求投递 GPU。运行服务仍使用先前的 speedup 镜像。模型目录与多模型 API 本轮交付为设计文档。

### 模型命名与版本：直接采用 MLflow 原生机制（同日后续）

本人说明“系列”只是在表达同一模型持续迭代，随后再次强调：**要行业通用的，不要自行创新。** 前一版混合参考 MLflow/Google 字段并提供无前缀引用与裸名称简写的方案已被替代。

当前设计直接选用 [MLflow Model Registry](https://mlflow.org/docs/latest/ml/model-registry/)：由 MLflow 生成数字 version、管理 aliases 和 description；完整精确 URI 为 `models:/cb-seg-binary-mae/1`，跟随正式版的 URI 为 `models:/cb-seg-binary-mae@champion`。champion 沿用官方示例，验证通过后更新指向；中文名称和用途放原生 description，训练运行与时间通过原生 Run/元数据追溯。取消自建注册表、系列字段、日期版本规则、display_name 扩展和裸名称自动补全。业务 model_ids 列表的每项填写完整 MLflow URI；业务任务内部保存已解析的精确 model_uri，MQ 若有 model_id 字段则保留该字段名并填写精确 URI。

每批对每个不同选择项解析一次，全部校验后保存映射，整批图片/worker/重试固定具体版本；不同注册模型通过 SDK 独立查询，各模型的专家清单也固定组件 URI 和摘要。worker 通过官方 download_artifacts() 获取精确 URI 的发布制品，核对清单/权重摘要，并使用其中固定的推理代码与依赖；缺失或不匹配则失败，不回退当前研究目录。二值 MQ 通道不随 champion 自动换绑。目标架构增加 MLflow 注册服务、官方客户端、独立 SQLite 和本地持久化模型制品，仍走 uv/Docker；MinIO 的业务图片/结果保持默认七天过期，模型制品长期保存在 MLflow 的本地制品卷。该项仍是设计文档，尚未安装或部署 MLflow，也未改动研究资产或运行服务。

## Worker 闭环实测（2026-12-03）

已实跑 HTTP API → Taskiq Redis Stream → worker 下载/EXIF/MAE/面积 → MinIO 原图与结果图 → SQLite 结果及待发事件 → 独立 Redis 结果 Stream → 模拟平台消费并 ACK。数据库服务依赖抽象仓储协议，API 和 worker 各自组装依赖；消息发送失败可补发而不重新推理，租约与领取令牌隔离旧 worker。

- 原图：研究工程 `data/蓝藻-分割/v2/dataset/images/DJI_20250901110821_0101_V.jpeg`，M3TD、4032×3024、完整 EXIF，原字节复制到本项目 `runtime/sqlite/input.jpg`。
- 模型：复用研究源码 `77df6a2e74ad5cb5c055ae9521b4e1f92ae051a0`；路由权重 `experiments/router-ties-20261007/router/router.pt`，专家权重 `checkpoints/exp-20261004-v1-mechanism-{专家}/best.pt`。MAE 在三个专家中选择，pooled 不参与路由；本图只执行 `low_contrast`。研究工程通过只读卷挂载，未修改代码、权重或环境。
- 配置：CPU 4 线程，一个 worker 容器/进程、单任务并发，不映射 GPU；Python 3.10.22、PyTorch 2.5.1+cu121、OpenCV 4.11.0。API/worker 各限 4 CPU、8 GiB。
- 两次处理结果一致：面积 **916.665828 m²**、覆盖率 **4.484339%**；首次含模型加载 **43.498 秒**，最终镜像复跑 **39.242 秒**，不含排队。
- 原图下载与存储后字节完全一致；mask 为原尺寸 0/255 PNG，叠加图原尺寸。成功与缺 EXIF 失败（100003）都收到结果消息；重复提交复用任务，实际领取次数 1；消费 ACK 后 pending=0。
- 最终报告：`runtime/sqlite/reports/worker-smoke-c77f8d3562b2/report.json`，同目录有 `mask.png` 和 `overlay.png`；首轮报告为 `worker-smoke-51a38a8b808d/report.json`。7 项自动检查全部通过，含面积基准、过期领取隔离、最后一次中断和通知补发。运行数据与报告保留在服务器，不入 Git/RustFS。

模型仍用原中心 ROI 做路由；专家采用全图按比例短边 896、补齐至 32 倍数、恢复原尺寸 mask 的新接入策略，历史中心 ROI 精度分数不能直接套用。面积使用水平水面与师兄相机参数，水面相对起飞点高差暂设 0 m，实际高度为 EXIF RelativeAltitude 减该高差；现场面积精度需已知面积参考核验。

后续优先验证更多原图及已知面积参考，再接 React 演示页、真实平台 MQ 和鉴权。Redis/MinIO 容器级故障及正式消费端超时回收待验证。研究实验入口见[蓝藻项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)，交付背景见[交付与导师汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md)。

## 耗时原因与 GPU 对照（同日随后核实）

本人追问为什么处理需要 39–43 秒、为什么没有用显卡。前两次均为 CPU 4 线程、worker 重启后首张，包含模型导入与加载；这是先跑流程时选择的配置。随后检查 GPU 0 仍有约 20 GiB 空闲，进行了独立 GPU 对照；GPU 1 上的训练未操作。

对照保持同图、4 CPU/8 GiB 容器限制，直接运行同一 `ProcessingService`，使用独立 SQLite、原私有 MinIO/Redis，逐设备连续两次。GPU 只映射卡 0，PyTorch 分配额度限为该卡 25%（约 6 GiB），计时使用 CUDA synchronize。直接管线对照绕过 Taskiq 调度；总处理计时不含排队与随后结果确认。另一次真实在线 Taskiq warm 任务为 26.506 秒，报告 `runtime/sqlite/reports/worker-smoke-eed8c6524465/report.json`。

| 测量 | CPU | GPU 0 |
| --- | --- | --- |
| 首张完整处理 | 35.382 s | 28.686 s |
| 模型已加载后完整处理 | 20.867 s | 9.585 s |
| 已加载后 MAE 预测，含预处理和恢复 mask | 11.776 s | 0.474 s |
| 已加载后路由与专家前向合计 | 11.202 s | 0.090 s |
| 几何校验加正式面积，两遍投影 | 3.144 s | 3.185 s |
| mask 与叠加 PNG 编码 | 4.455 s | 4.383 s |
| 图片下载及三份文件上传 | 0.666 s | 0.630 s |

首次加载带来导入、构造、读取约 874 MiB 权重及 SHA-256 校验开销。预热后的 CPU 计算较慢；GPU 模型本身很快，后处理占主要时间。输入校验目前用全零 mask 调用 `measure()`，完整投影一次全部像素，正式算面积时再投影一次；叠加图默认 PNG 压缩约 4.3 秒。后续可用边界射线校验替代第一次完整投影、实测 PNG 压缩参数，并配置常驻 GPU worker 与启动预热。

GPU 峰值 allocated 1540.7 MiB、reserved 2102 MiB；两组都只选 low_contrast。GPU 使用路由 BF16/分割 FP16，CPU 使用 FP32；同图 mask 相差 85/12,192,768 像素，前景 IoU 0.9998445，面积差 0.102268 m²（0.01116%）。这次是单图数值与性能对照，现场精度另行核验。

证据保留在服务器 `runtime/sqlite/diagnostics/worker-latency-20261203/`：`cpu-7bba451244/report.json`、`cuda-0-37bbb11ac5/report.json`、`cpu-gpu-mask-comparison.json`、`profile_worker.py`。该轮测试容器已退出；当时常驻服务仍为 CPU 配置。本人随后要求分析加速，已实施下节优化并切换常驻 GPU worker；项目 README 已补充当前实现与复跑方法。

## 后处理加速与 GPU 上线（同日随后实施）

本人要求分析耗时并加速后，已实现并部署：输入校验由全零 mask 的完整面积投影改为检查图像外边界四角射线；面积仅计算蓝藻像素的四角投影；PNG 压缩等级由默认 6 改为 1。射线世界 Z 对像素坐标是仿射函数，四角覆盖其极值，因此即使越过地平线的是没有蓝藻的区域，仍会被拒绝。面积公式保持不变，PNG 仍无损。

同一 M3TD 4032×3024 原图、同 GPU 0/精度、4 CPU/8 GiB 配额，前后各连续三次；预热后两次均值 **9.870 → 3.6275 秒，减少 63.25%，处理速度约为优化前的 2.72 倍**。三组原图字节、mask 和叠加图解码像素、面积与覆盖率均一致。几何校验约 1.67 → 0.0023 秒，正式面积约 1.60 → 0.111 秒，叠加 PNG 编码约 4.26 → 1.40 秒。此图覆盖率约 4.48%；高覆盖率图片跳过背景的收益会更小。

PNG 独立编码实测 4.274 → 1.297 秒，文件从 10,910,818 → 12,508,319 字节，约增加 14.6%；等级 0 虽只用 0.694 秒，但文件达到 36,593,132 字节，未采用。当前 `storage.png_compress_level=1`，`model.device=cuda:0`、`model.cuda_memory_fraction=0.25`，并发仍为 1。20 项自动检查通过，新增稀疏斜拍 mask、非法几何及背景越过地平线等检查。

应用镜像 `cyanobacteria-platform-worker:speedup-20261203` 已上线。路由器在监听队列前加载 **9.228 秒**；之后首张真实 API 任务（仍含专家加载）**10.823 秒**，同 worker 第二张 **3.582 秒**。面积 916.563560 m²、覆盖率 4.483838%，原图字节保留；成功与缺 EXIF 失败消息均 ACK，pending=0，MinIO 七天规则再次读回通过。Redis/MinIO 原容器与数据继续使用，GPU 1 上的训练未操作。

证据位于服务器：

- `runtime/sqlite/diagnostics/worker-speedup-20261203/comparison.json`：分段对照及九项图像字节/像素比较；同目录保留前后报告、脚本和 PNG 参数比较。
- `runtime/sqlite/reports/worker-smoke-2d4988a36c3d/report.json`：新服务首张 API 处理。
- `runtime/sqlite/reports/worker-smoke-48f4a92b878f/report.json`：新服务预热后 API 处理与消息 ACK。

首次启动与首次专家加载成本仍在；切换专家时会重新加载。模型精度、尺寸、路由规则与已有 GPU 混合精度未调整；与 CPU FP32 的少量边界差异见上一节。后续验证更多覆盖率、不同专家和相机原图，再考虑并发与缓存策略。

## 我们自己的既有交付说明

- [项目实施方案](../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/文档/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)：第 3.3.4 节为 MAE 动态选择，第 3.4 节为面积测算，第 3.5 节为集成、接口、部署及测试，第 5 章列交付成果。模型成果包括权重、配置、输入输出规范及版本记录；模块成果包括 MAE、推理、面积程序与接口说明，另有部署和测试材料。原第 3.5 节采用 Vue3/TDesign、MLflow、PostgreSQL；本轮按本人新指定的 React/TS、SQLite、Taskiq/Redis 选型编写 README，原文描述的基础模型回退规则亦需按实际研究版本核对。
- [12 月 2 日导师交付沟通](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)：先取得面积与接口资料，把分割及面积封装为同一 API，复用到外部平台和自己的简版演示系统，之后推进 Docker 联调。导师提到“系统加模型”；纪要仍待本人审阅，正式合同指标需回查原文。
- [10 月 9 日导师进度汇报](/archive/records/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md)：第 4 节按实施方案梳理研发、交付整理和后续集成事项；是当时进度记录，最新模型结果应回查研究项目页。

## 2026-12-15 首版范围建议

[导师会议](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)转写 01:02:26–01:04:53 要求优先封装分割和面积给已有平台，自己留初版系统。01:06:12 起还要求挑好坏样例。以下为建议，协议以项目方联调为准。代码基线为平台 main 908aca5。

独立草案包含提交原图、查任务、下载结果、按掩膜重算面积。对照师兄 task_api.py、前端对接文档和本工程 docs/architecture.md 后，首版删除单独重算（未见人工修图需求），补批次与异步通知。

|目标接口|首版行为|与师兄差异|
|---|---|---|
|POST /api/tasks|一批 img_id、image_url，默认正式二值版本。202 返回 batch_id 和逐图 task_id、创建或复用标记|师兄用 analysis_types，暂不接正射和全景分类。多版本选择沿用既定 model_ids 设计|
|GET /api/batches/{batch_id}|总数、各状态计数和逐项任务引用|保留整批查询，允许部分失败|
|GET /api/tasks/{task_id}|返回 img_id、状态、精确模型版本、结果或错误|师兄按 img_id 查，改为按任务区分同图多个模型|
|GET /api/tasks/{task_id}/artifacts/{kind}|original、mask、overlay，默认七天，过期文件返回 410|显式支持演示下载，师兄通过消息给 URL|
|GET /health|存活检查|暂缓全局及各 worker 状态面板|

当前 backend/app/api/tasks.py 使用 /v1/tasks，已支持列表提交、单任务查询和文件读取。目标路径迁移随调用方一起验证。GET /api/models 待 MLflow 注册完成再开放。重推测试覆盖重复提交、失败后同图重提、旧结果不覆盖新任务。演示页先使用预置未训练样例 URL，展示原图、叠加图、覆盖率、平方米面积和失败原因。

仅正式二值 MAE 向 v3 消息队列发送成功或失败。对接验证用一张有效原图和一张缺 EXIF 图，核对具名角点、经纬度、面积、覆盖率、错误映射、结果链接可达性和消费确认。六类 MAE 冻结后仅 API 展示，清水与背景分开，分级面积待定。分类暂缓。内网部署位置、鉴权、实际坐标格式与合同指标待核对。
