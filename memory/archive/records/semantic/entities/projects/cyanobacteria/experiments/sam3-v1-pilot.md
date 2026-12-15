---
type: Experiment
title: SAM 3 蓝藻重标注试验
description: 权重已下载；28图文字预标对提示和阈值敏感，用 green algae 提示时，整图产生非空掩膜的比例为5／28至13／28，A01与B02点框辅助效果不同
status: stable
tags: [cyanobacteria, segmentation, annotation, sam3, v1]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:01:16+08:00"
sources:
  - resource: conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720
    author: human:tang-shaokun
    title: 质疑A01与B02标注口径后，要求下载SAM3权重并实际试效果
  - resource: https://github.com/facebookresearch/sam3
    author: Meta
    title: SAM3官方实现、图片文字与交互式提示接口
  - resource: https://modelscope.cn/models/facebook/sam3
    title: 本次实际下载SAM3检查点的公开镜像
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-14-sam3-v1-pilot
    author: agent:jarvis
    title: 独立环境、权重校验、28图预处理对齐和两阶段真实GPU推理
---

# SAM 3 蓝藻重标注试验

2026-11-14，汤少坤在查看[MBAUNet V1对照与标注疑点](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md)后，询问自动化重标注方法，随后明确要求下载SAM3权重并试效果。本轮范围为本地模型试验，原V1标注与分割工作台的人工采纳结果保持原样。

## 权重与环境

实际开发在R740，SSH别名`hhu-lab-3090-tsk`，项目`/home/tsk/projects/cyanobacteria_mae`，主题分支`user/tangshaokun/sam3-v1-pilot`。提交`99d612f7cc64fef2a39b814f55f183286779fbe3`已快进集成该机本地main，新增两个试跑／制图脚本和`docs/sam3-v1-pilot.md`。

任务工作树原为`/home/tsk/projects/worktrees/cyanobacteria_mae/sam3-v1-pilot-20261114`。交付后确认无未提交源码、环境及数据均位于运行根；以R740 root只读检查116个容器及主机进程，无该工作树挂载或占用，已正常回收工作树，主题分支和提交保留。

运行根为`/data1/tsk/cyanobacteria_mae/sam3-v1-pilot-20261114`。权重位于`weights/sam3.pt`，大小3,450,062,241字节。官方Hugging Face入口需要账号访问权限，本次从ModelScope的`facebook/sam3`公开镜像下载；文件大小与官方公开元数据相符，校验和与镜像文件元数据一致，来源与版本保存在`weights/download.json`。镜像文件版本为`f8ee5d16d5c30d0e87b1d22cbd358ce97761df56`。

官方代码保存在运行根`vendor/sam3`，提交`eef6839bcfc3458dd52ea80535dc6bd62aea86b1`。独立环境为运行根`.venv`，Python3.12.12、torch2.7.1+cu126、torchvision0.22.1+cu126，完整依赖见`environment-freeze.txt`。使用物理GPU1、batch1、BF16 autocast、seed42，不编译。项目训练环境继续独立保留torch2.5.1+cu121。

## 输入与试验口径

固定样本为此前展示的24张诊断图，加两张大面积前景和两张旧标注为空的对照图，共28张。对照样本来自不同的既有测试日期。这是有意选择的诊断集合，后续数值描述其表现，不作为完整V1准确率。

每图分别提交整图和原评测视图：先将短边缩到896，RGB用OpenCV线性插值、mask用最近邻，再中心裁剪896。SAM3内部统一缩到1008×1008，输出回到提交视图尺寸。28张裁剪后RGB与mask已对照原Albumentations2.0.8流程逐像素一致；A01和B02前景占比分别为50.97%、8.09%，核验见`preprocessing-verification.json`。

初始文字为`algal bloom`、`algae`、`cyanobacterial bloom`。查看初始失败后，补充探索性文字`green algae`、`floating algae`、`green scum`。两轮均保留概念置信度0.5和0.2，像素概率阈值0.5，对保留实例取并集；A01/B02另用`water`作控制。

A01/B02单独测试视觉示例框，以及人工正负点、人工正负点加框的交互模式。点框由RGB观察选择，未读取旧mask生成提示；交互模式按模型预测的掩膜质量选候选，同时保存全部备选。交互质量分与文字概念置信度分别记录，人工辅助结果不归入自动文字预标。

所有IoU均表示与现有标签的一致度，原标签疑点尚待人工裁决。初轮曾误用原图中心896像素，现场在`native-crop-*`保留，并在`native-crop-notes.json`注明；最终使用`results`与`exploratory`两目录中的对齐重跑结果。

## 结果入口

`driver.json`保存实际命令、源码提交与执行状态；两轮各有`manifest.json`、`per_case.csv`和原视图尺寸mask。`preview/index.html`展示逐图对照，`preview/focus-points.jpg`与`preview/focus-box.jpg`分别展示A01/B02的人工点选与点框结果。工程CPU回归69项通过、4项GPU测试按既有标记排除；新增脚本Ruff通过，实际CUDA推理另行记录。

交付包`sam3-v1-pilot-28-cases.zip`约43.7MB，含112张逐图对照、708张原视图尺寸掩膜、指标、环境与源码说明；权重留在R740，未重复打包。制图与交付源码为`99d612f`，对齐推理源码为`11fc3eb`，分别保存在`delivery.json`和每轮manifest。主控实际查看A01/B02点选、点框及两张浓藻对照图后完成制图验收。本机展示副本位于`/home/Shaokun.Tang/.codex/visualizations/2026/11/13/01a1d551-18d5-71a2-acd9-46a99cf10720/sam3-v1-pilot-20261114/`。

## 实测结果与判断

两轮对齐试跑均完成28张。下面是**整图上产生非空掩膜的图数**，不表示正确标注图数。

| 文字提示 | 概念置信度0.5 | 概念置信度0.2 |
| --- | ---: | ---: |
| `algal bloom` | 0／28 | 0／28 |
| `algae` | 1／28 | 7／28 |
| `cyanobacterial bloom` | 0／28 | 0／28 |
| `green algae` | 5／28 | 13／28 |
| `floating algae` | 7／28 | 14／28 |
| `green scum` | 0／28 | 0／28 |

`green algae`在整图、置信度0.5／0.2下与旧标签的累积像素IoU为13.88%／34.61%；在原评测ROI上为18.73%／36.08%。后加的探索性提示不与初始提示合称预注册评测，置信度降低后增加的候选仍需逐图判断。该诊断集合及未裁决的旧标注不支持把这些数值当作全V1重标准确率。

A01的评测ROI中，`floating algae`圈出几处露出水面的植物；其余多数文字为空。交互点选按模型预测质量选择后覆盖98.33%的水面，预测质量0.9375，但指定为背景的反光点也被纳入。增加框后覆盖17.41%，一个指定的前景点未被纳入。该图的辅助提示执行与前景边界都需要人工检查。

B02的点选与点框分别覆盖4.90%和6.42%，均满足提交的正负点约束；点框结果与旧标签IoU为55.96%。它们提供了靠岸区域的分割候选，薄绿水是否纳入前景仍取决于统一的标注定义。

Jarvis据本次图组的建议：将SAM3用于候选生成和人工交互辅助，先明确稀薄藻、均匀绿水、反光、岸边植物的口径，并逐图审核候选。整批自动采纳还需要更稳定的覆盖与语义判断。本人尚未采纳这些新掩膜，原V1标签与正式模型成绩保持原口径。
