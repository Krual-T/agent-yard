---
type: Meeting Note
title: 蓝藻业务平台协作启动会（2026-12-07）
description: 蓝藻业务平台启动会上，少坤向孔星雨、杜欣宇介绍了后端原型，提出按12月底交付倒排，先确定接口和异步任务设计。具体分工与初稿期限当时尚未敲定。
tags:
- cyanobacteria
- meeting
- delivery
- api
- taskiq
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery/platform-kickoff-20261207.md
  title: 蓝藻业务平台协作启动会（2026-12-07）（重写前全文）
- resource: "https://ncngunzt7go7.feishu.cn/minutes/obcnn84cc77od6c653ytdkj3"
  title: "蓝藻图像识别研究的视频会议，飞书妙记"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/platform-meeting-20261207/feishu-transcript.txt?versionId=79e4ed63-077f-4b91-977a-c556e965d818"
  title: "飞书妙记原始逐字稿，按固定版本回读并逐字节核对"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform"
  title: "业务仓库 main（908aca5），核对 API、任务仓储、结果文件及实际架构"
---

# 蓝藻业务平台协作启动会（2026-12-07）

## 启动会确定的开发顺序

2026年12月7日，少坤提出用约两周开发，预留一周机动时间。他准备先整理代码、补齐 README 环境说明，再分配任务。设计从基地和演示页需要调用的接口入手，写清请求、响应，再确定数据库和任务如何执行。后端优先，前端先满足演示和自测。协作从 GitHub 组织仓库的 `main` 开主题分支。

基地提供 `img_id` 并调用 API，后台选择专家、推理和测面积，把原图及结果文件放入 MinIO，再向基地 MesaMQ 发送结果。目标是在对方服务器部署 Docker，访问条件、鉴权和消息测试配置仍待联调。

## 原型已经做到了哪一步

`main` 的 `908aca5` 版本采用 uv、FastAPI、SQLAlchemy/SQLite、Taskiq/Redis 和 Docker。`/v1/tasks` 支持批量提交、单任务查询和结果文件访问，`202` 表示已接收，当时只接二值分割。SQLite 保存业务状态，任务仓储支持领取、租约和失败重试，终态与待发事件在同一事务中保存。Taskiq 使用 Redis，另用 Redis Stream 模拟结果接收方。

设计文档另列了 `model_ids`、MLflow 精确版本、批量查询及 MesaMQ 成败消息。原型的 `result_image_url` 指叠加图，`mask_image_url` 指独立掩膜，原图另行下载。基地对图件、坐标、链接访问和失败重推的要求还需核对。分类、六类分割是否交付及分级权重、阈值也未确定。

## 我建议的首轮协作

结合两人介绍的经验，我建议孔星雨梳理 API 和消息字段，杜欣宇设计任务状态、执行时序及异常恢复，先保留单 worker。两份设计可用同一批三张图评审，其中两张成功，一张缺飞行 EXIF 失败。重复提交整批，再模拟一条成功消息首次发送失败，检查能否只补发消息、避免重跑模型。两工作日出初稿是我的建议，会上未向两人下达这一安排。

[现场记录《业务仓库 main（908aca5），核对 API、任务仓储、结果文件及实际架构》](ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform)

延伸阅读　[蓝藻业务平台与师兄历史交付](/semantic/entities/projects/cyanobacteria/platform.md)

[《蓝藻业务平台协作启动会（2026-12-07）》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery/platform-kickoff-20261207.md)
