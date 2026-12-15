---
type: Project Profile
title: 蓝藻业务平台与师兄历史交付
description: '蓝藻业务平台在3090的PR #2部署版已接入二值MAE、六类DINO、React工作台和MLflow。少坤要求外部MQ联调成功前保留Redis，面积结果仍需用现场已知面积核验。'
tags:
- cyanobacteria
- delivery
- fastapi
- taskiq
- area-estimation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/platform.md
  title: 蓝藻业务平台与师兄历史交付（重写前全文）
- resource: "/episodic/2026/10/09/cyanobacteria-advisor-report-20261009.md"
  title: "蓝藻分割项目进度汇报"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/README.md"
  title: "业务平台 README，含当前实现、启动方法和两次真实 CPU 闭环结果"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/docs/architecture.md"
  title: "模型目录与专家组、批量处理、MQ 对接结构及实施边界"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/runtime/sqlite/reports/worker-smoke-c77f8d3562b2/report.json"
  title: "2026年12月3日最终应用镜像的完整处理报告"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/runtime/sqlite/diagnostics/worker-latency-20261203/"
  title: "同日 CPU 与 GPU 的首次加载、预热处理及分段计时，含 mask 数值比较"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_platform/reference/intake-manifest.json"
  title: "2026年12月3日两份 ZIP 传输与逐文件解压校验记录"
- resource: "https://github.com/HHU-Qi-Lab/cyanobacteria-platform/pull/1"
  title: "GitHub CI 与 3090 镜像发布"
- resource: "https://github.com/HHU-Qi-Lab/cyanobacteria-platform/actions/runs/47771419029"
  title: "首轮 GitHub 托管 CI 与业务镜像构建记录"
- resource: "https://github.com/HHU-Qi-Lab/cyanobacteria-platform/pull/2"
  title: "蓝藻业务平台与师兄历史交付 · PR 2"
- resource: "https://github.com/HHU-Qi-Lab/cyanobacteria-platform"
  title: "蓝藻业务平台的私有仓库"
- resource: "https://mlflow.org/docs/latest/ml/model-registry/"
  title: "蓝藻业务平台与师兄历史交付 · MLflow Model Registry"
---

# 蓝藻业务平台与师兄历史交付

## 从师兄历史交付到独立平台

3090上的`/home/tsk/projects/cyanobacteria_platform`与研究工程`cyanobacteria_mae`并列。师兄历史交付提供了接口文档和面积算法，包内缺模型权重。少坤要求复用研究成果，重点对齐外部MQ消息，允许重新设计API。一般一批约100张，`img_id`唯一，数量不设固定上限。

PR #2的`9cb0d51`部署时尚未合并。API仅监听`127.0.0.1:18780`，通过SSH转发访问，登录有效期8小时。React与TypeScript工作台支持批量提交、左右对比和下载。FastAPI接收任务，Taskiq与Redis调度GPU 1上的单个worker，SQLite保存结果和待发事件，通知失败可单独补发。MinIO已读回7天过期规则，实际清理尚待验证。

MLflow 3.10.1使用独立SQLite和本地只读制品。`cb-seg-binary-mae`和`cb-seg-sixclass-dino`均为版本1、别名`champion`。设计上每批一次解析完整模型URI，重试沿用精确版本。六类实际采用单个DINOv2 B Teacher step 200四向推理，输出全图像素占比。分类未部署。25项容器测试、浏览器和GPU实图流程通过，六类掩膜与迁移前字节一致。

## 面积和耗时怎样解释

新算法检查外边界四角射线，再逐个投影蓝藻像素四角，消除了旧插值末行末列漏算。M3TD的4032×3024原图在GPU上得到916.56平方米、4.48%。计算假设水面水平，相对起飞点高差暂取0米，现场精度还缺已知面积参照。

早期GPU 0单图对照中，跳过背景投影并把PNG压缩等级从6降到1，预热均值由9.870秒降至3.6275秒，解码像素及面积一致。高覆盖率时收益会缩小。

外部MesaMQ尚待联调，少坤要求保留Redis。v3文档用具名角点和经纬度对象，旧代码用数组。首版建议只推正式二值结果，用有效图和缺EXIF图核对成功、失败及消费确认。六类掩膜和分割模型标识尚缺协议定义。

延伸阅读　[蓝藻业务平台协作启动会（2026-12-07）](/episodic/2026/12/07/cyanobacteria-platform-kickoff-20261207.md) · [蓝藻水华视觉识别项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md) · [蓝藻项目交付与导师汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md) · [汤少坤与导师的开题及蓝藻项目交付沟通](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)

[《蓝藻业务平台与师兄历史交付》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/platform.md)
