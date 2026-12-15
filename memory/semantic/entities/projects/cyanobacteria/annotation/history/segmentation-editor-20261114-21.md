---
type: Note
title: 蓝藻五级分割编辑器开发与上线历史（11月14—21日）
description: 蓝藻五级分割编辑器在正式工作台上线了人工版 v1.2 和 DeepLab 辅助版 v1.2.1，支持独立分区定级、受保护的局部修订和自动保存。聚类优化保留了原尺寸像素结果，默认 5 块的网页等待在固定测试图上从 4.30 秒降至 2.58 秒。
tags:
- cyanobacteria
- segmentation
- annotation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md
  title: 蓝藻五级分割编辑器开发与上线历史（11月14—21日）（重写前全文）
- resource: "/semantic/concepts/computer-vision/interactive-segmentation.md"
  title: "蓝藻分割人工修订：跨领域交互实践与工作台建议"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md"
  title: "蓝藻标注工作台上线与分类复核历史（11月13—22日）"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "/semantic/concepts/computer-vision/water-segmentation.md"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md"
  title: "MBAUNet 的 V1 RGB 迁移实验"
- resource: "/semantic/entities/projects/lifekernel-pre-question-judgments.md"
  title: "提问前判断记录"
---

# 蓝藻五级分割编辑器开发与上线历史（11月14—21日）

## 从湖面范围到水华等级

少坤对 A01、B02 等样本的蓝藻总范围有疑问，希望重新划分区域，再逐区判断水华程度。R740 的 7860 工作台为此上线了五级人工版 v1.2。重置前完整备份了旧库，移除本轮已有的 18 份保存结果，用 SegEarth-OV3 按 `background/water`、阈值 0.3 整图预标 1200 张。1188 张生成初始湖面 A 区，互不相连的水面共用一个编号。另 12 张目视有水，换提示词仍未检出，留空待人工圈选。

初始湖面默认 0，OV3 只预测水域。水面按 0 无水华、1 无明显水华、2 轻度、3 中度、4 重度赋级，岸边等背景单列为 5，训练需六类输出。存疑和忽略导出为 255、`valid=0`。0 与 1 的局部判法仍缺统一样例。

## 保留独立分区，限制修改范围

少坤发现聚类 5 块确认后只剩一行。图 188 的数据里仍有 5 个独立的 0 级分区，前端把同级行合并了。最终只在模型预测转标注格式时按等级归组。编辑器按原编号逐行定级，勾选同时决定显示和操作对象，默认勾选非背景区，多选可合并或删除。图 188 全部取消后，147 万个预览像素全部透明。

DeepLab 辅助版 v1.2.1 可整区改级，也可用多边形、自由圈选和画笔修局部。默认只改所选，修岸线时可切到含背景重画，整区和局部锁定始终有效。浏览不写标签，自动保存即计入进度和导出。少坤确认不再需要 SAM3 后，辅助模型入口只保留 E0。v1.3 自动五类分割另作独立试点。

## 聚类为什么保留 CPU

聚类按 Lab a*b* 分颜色，默认 5 块，可选 2—16 块，轻重由人判断。复用相同 RGB 的分配结果、在导入 NumPy 前关闭大页请求，解决了重复计算和内存整理停顿。GPU 让三张整湖图的后台耗时下降约 18%—28%，但合成图默认 5 块网页中位等待仍为 CPU 4.06 秒、GPU 4.11 秒。正式环境沿用 CPU，改用像素查表、单次绘制、调色板 PNG 和 250 毫秒轮询。4032×3024 合成图经 SSH 转发各测三次，网页中位等待由 4.30 秒降至 2.58 秒。

[对话《少坤反馈确认候选后分区合并，并明确此前等级合并属于模型预测转标注格式的后处理》](conversation://lifekernel/2026-11-21-segmentation-candidate-regions) · [对话《少坤选择自动保存即最终标签，要求右侧分页和底部留白，并在暂停在线标注后确认继续更新》](conversation://codex/01a1ecab-7b7a-7e91-b2f3-252a6ed6099f)

延伸阅读　[DeepLab水面五级有序分割与v1.2.1](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) · [蓝藻自动五类分割试点](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md) · [SAM 3 蓝藻重标注试验](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md) · [蓝藻五级分割区域编辑器](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)

[《蓝藻五级分割编辑器开发与上线历史（11月14—21日）》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md)
