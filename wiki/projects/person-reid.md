---
type: Research Project
title: person-reid 行人重识别项目
description: R740 上使用 uv 管理的行人重识别科研工程，含 CLIP／SigLIP 指导 Mamba 学生的研究 ideas 入口
tags: [person-reid, research, pytorch, uv, hhu-lab-3090]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-08T17:22:50+08:00
verified:
  by: agent:jarvis
  at: 2026-11-08T16:57:01+08:00
sources:
  - id: owner-request
    resource: conversation://codex/01a1ba12-3066-7a40-8224-b6e23e0e6c0e
    author: human:tang-shaokun
  - id: initialization-verification
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08-person-reid-init
    author: agent:jarvis
---

# person-reid 行人重识别项目

2026-11-08，汤少坤要求新建 `person-reid`，采用此前讨论的科研项目目录模板，并明确要求使用 **uv 管理环境**。已在实验室 3090 服务器初始化并交付。

## 研究方向与 ideas

[研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](person-reid/ideas.md)保存本人当前设想、相关论文方法、与已有工作的重合点及首轮实验建议；`persona-reid` 作为该主题的检索别名。工程状态继续在本页维护。

## 开发入口

- 主机：`hhu-lab-3090-tsk`／R740。
- 主仓库：`/home/tsk/projects/person-reid`，本地最终分支 `main`，当前无 Git remote。
- 初始化提交：`400e79d1ce1288a7d137d0817d2693388416966f`，已合入 `main`。
- 开发约定保存在远端项目 `AGENTS.md`；使用独立主题分支与 `/home/tsk/projects/worktrees/person-reid/<task>/` 工作树。

目录参考 Cookiecutter Data Science、Lightning-Hydra-Template 的配置分组，以及 Lightning 官方 Style Guide。此前讨论与模板维护状态见[蓝藻工程审查及科研模板记录](cyanobacteria/pytorch-engineering-review-20261106.md#lightninghydra-模板实施2026-11-06)。

## 当前工程

`src/person_reid/` 下分为 `data/`、`models/`、`training/`、`metrics/`。`configs/` 管理数据、路径、实验组合和 Hydra 运行目录，并预留模型、训练器、日志配置目录。另有 `scripts/`、`notebooks/`、`reports/`、`docs/experiments.md` 和 `tests/`。

依赖和版本由 `pyproject.toml`、`uv.lock` 管理，项目环境为 `.venv`。已安装 Python 3.10.19、PyTorch 2.5.1+cu121、TorchVision 0.20.1+cu121、Lightning 2.5.6、Hydra 1.3.8。通用包使用可直连的阿里云 PyPI 镜像，CUDA 包使用 PyTorch 官方源。

```bash
ssh hhu-lab-3090-tsk
cd /home/tsk/projects/person-reid
uv sync --locked
uv run --locked person-reid-inspect --cfg job --resolve
uv run --locked person-reid-inspect experiment=msmt17_v1
```

服务器非交互 shell 找不到 `uv` 时，使用 `/home/tsk/.local/bin/uv`。数据链接通过 `uv run --locked python scripts/link_data.py` 建立。

`data/market1501`、`data/dukemtmc`、`data/msmt17_v1` 链接到既有原始数据。下载源、实际存储位置和图片数量统一见[3090 数据记录](../infrastructure/devices-and-access.md#3090-上的-reid-项目与数据)。MSMT17 当前仍为 V1。

已通过 Ruff、三套配置组合、实际数据统计与 MSMT17 清单文件检查；从项目外目录调用 uv 入口也通过。正式目录的包路径和 PyTorch／Lightning／Hydra 导入已核对。

当前交付为科研工程骨架和只读数据检查功能；模型基线、损失、训练与检索评测尚未实现，没有训练成绩。
