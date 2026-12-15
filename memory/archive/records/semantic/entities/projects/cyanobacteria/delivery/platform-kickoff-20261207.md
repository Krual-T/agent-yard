---
type: Meeting Note
title: 蓝藻业务平台协作启动会（2026-12-07）
description: 汤少坤向孔星雨、杜欣宇同步后端与月底交付目标；先出设计，附接口契约和异步任务分工建议
tags: [cyanobacteria, meeting, delivery, api, taskiq]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: feishu-minutes
    resource: https://ncngunzt7go7.feishu.cn/minutes/obcnn84cc77od6c653ytdkj3
    title: 蓝藻图像识别研究的视频会议，飞书妙记
  - id: feishu-transcript
    resource: 's3://lifekernel/data/wiki/cyanobacteria/platform-meeting-20261207/feishu-transcript.txt?versionId=79e4ed63-077f-4b91-977a-c556e965d818'
    title: 飞书妙记原始逐字稿，按固定版本回读并逐字节核对
  - id: platform-baseline
    resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform
    title: 业务仓库 main（908aca5），核对 API、任务仓储、结果文件及实际架构
---

# 蓝藻业务平台协作启动会（2026-12-07）

2026 年 12 月 7 日 15:59–16:48（北京时间），组织者汤少坤，发言人还有孔星雨、杜欣宇。[飞书妙记](https://ncngunzt7go7.feishu.cn/minutes/obcnn84cc77od6c653ytdkj3)的记录长 48 分 24 秒。下文时间戳相对于录制起点；技术名词按[业务仓库与接入记录](/semantic/entities/projects/cyanobacteria/platform.md)校对，纪要待本人审阅。

## 会上明确的安排

- **先定需求和设计，再写代码。** 少坤会整理代码现状、在 README 补环境说明，再分配任务。先列接口用途和请求、响应结构，再设计数据库和任务执行；会上还没有指定个人分工或设计稿截止日。（03:56、22:32–24:45、47:39–48:07）
- **先把后端做好；前端先做演示和自测用的最小版本。** 后端沿用 uv、FastAPI、SQLAlchemy/SQLite、Taskiq/Redis 和 Docker。React + TypeScript 是既有前端方向，会上也讨论过用 Python 快速做演示；不影响首轮后端设计。（03:56–04:47、22:32、29:19–30:17、33:51–46:17）
- **基地调用 API，后台执行，结果文件和消息分别交付。** 少坤介绍了按场景选专家、推理、面积计算、在 MinIO 保存原图和结果文件、向基地 MesaMQ 发送结果的流程。师兄的 HTTP API 用于参考，外发消息结构按对接文档核对；`img_id` 由对方提供。会上说到在对方服务器部署 Docker 是对接目标，具体环境与访问条件仍要联调确认。（15:43–22:32、24:45–32:10）
- **按 12 月底交付倒排。** 少坤提出约两周开发、留一周提前量。会上同步了 GitHub 组织、从 `main` 开主题分支和分支命名习惯，具体交付日期和命名规则仍按后续通知、仓库规则执行。（01:43–02:52、14:49）

## 设计从哪里接着做

- **已实现：** `backend/app/api/tasks.py` 提供 `/v1/tasks` 批量接收、单任务查询和结果文件访问，`202` 表示接收。当前只接二值分割。`backend/app/repositories/tasks.py` 已实现任务领取与租约、失败重试、终态和待发事件同事务保存。Taskiq 在 Redis 领任务，另一个 Redis Stream 模拟对方接收结果；业务状态在 SQLite，本轮无需另设三个 Redis 端口。
- **目标设计：** `docs/architecture.md` 已定义 `model_ids` 与 MLflow 精确版本、批量查询、MesaMQ 成功与失败格式。原型的 `result_image_url` 指向原图叠加图，`mask_image_url` 指向独立掩膜，原图另有下载入口。基地对结果图含义、坐标结构和结果链接访问的预期仍需核对。现有测面积和结果存储路径继续复用。
- **仍待确定：** 正式交付是否同时包含分类与六类分割、六类结果的加权覆盖率和阈值、二值验收的精确口径、部署位置及鉴权、MesaMQ 测试配置与失败重推顺序。会上提到的分级权重是解释流程用的例子，不作为指标或实现参数。

## 首轮设计分工建议

**孔星雨：《平台 API 与结果契约设计》**。她提到用过 Python、FastAPI、Flask 和 Vue 3（09:33–11:20）。先梳理基地和演示页如何调用：批量提交、查询状态、取结果图，以及基地会收到的 MQ 成功和失败消息。交一张接口表、请求与响应 JSON 样例、MQ 字段对照表。把当前 `/v1/tasks` 和目标契约的差异、`202` 的含义、叠加图/掩膜/原图的区别、面积和覆盖率单位写清；逐项标出坐标、时间、错误码、鉴权及结果链接哪些需要基地确认。演示页只需说明怎么复用 API。

**杜欣宇：《任务状态与异步执行设计》**。他提到接触过 Python 异步服务、线程/进程及 MySQL（13:21–14:09）。沿用现有 Repository 接口、SQLite、Taskiq/Redis 和 worker，画出请求落库、入队、领取、计算、保存图件、发结果消息的顺序；列明需要保留或调整的数据字段、唯一约束和状态。交一张时序图、一份状态/数据表、异常处理及验证清单。重点说明重复提交、任务重试、worker 中断和消息补发；识别成功后只重发消息，不重跑模型。第一轮保留单 worker 的基线。

**共同评审样例**：一批三张图，前两张成功，第三张因缺少飞行 EXIF 信息失败。同批重复提交一次，再模拟其中一条成功消息第一次发不出去。两份文档用同一组 `img_id` 对齐接口返回、任务状态、结果链接和 MQ 消息；把二值分割加面积作为共同示例，分类和六类是否纳入正式交付由少坤确认。建议两个工作日出初稿，评审通过后再编码。少坤提供可分发的 v3 接口资料和样例、确认本次交付的模型版本，与基地对齐未决字段和部署条件。

分工、初稿期限和对接结论均未对外发布。原始逐字稿为 24,630 字节，SHA-256 `8a2ea0e8b73724519eab643af167926cb0d740e735cfa7a1d2de2ef1195e6bad`，保存于上方固定版本；原音视频留在飞书妙记。
