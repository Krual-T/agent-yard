---
type: Code Review
title: 蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）
description: 少坤选择 Lightning/Hydra 重构蓝藻训练工程，最关心代码架构、代码风格和训练日志。主分割、V1三专家及独立 pooled 已迁移并通过恢复与评测回归，历史路由和分类独立训练仍沿用旧实现。
tags:
- cyanobacteria
- pytorch
- lightning
- hydra
- engineering
- code-review
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/engineering.md
  title: 蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）（重写前全文）
---

# 蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）

少坤希望蓝藻实验工作更规范，具体落在代码架构、代码风格和训练日志上。复盘时他还没看过新架构和日志，实际使用体验尚待了解。

## 为什么要把每次实验分开

旧主训练器在检查续训条件前就覆盖样本名单和配置，换了数据划分或选模指标也可能沿用旧最好成绩。恢复后首轮若未改善，缺失的 `best_metrics` 会让 `last.pt` 保存失败。重启还会重放首轮采样顺序，Ctrl+C 则会被记成成功，影响正式评测对训练状态的判断。

迁移后，每次新实验在 `logs/<task>/runs/<time>/` 独立保存实际配置、源码提交、环境、样本名单、日志和权重。续训先核对配置与真实名单，通过后才写入，CSV 和 TensorBoard 另开版本。旧 `.pt` 用于新实验初始化，同一次运行从 `.ckpt` 恢复完整优化、随机、最好成绩和早停状态。恢复点限定在完整 epoch 结束处，采样和增强按 epoch 与样本重建。中断记 `interrupted`，异常记 `failed`。

## 已迁移的训练入口

R740 的 `/home/tsk/projects/cyanobacteria_mae` 本地 `main` 已合入 `a625068f` 和 `5c208978`，当时未配置 Git remote。保留 `uv` 和 PyTorch 2.5.1+cu121，锁定 Lightning 2.5.6、Hydra 1.3.2。`configs/` 组合实验参数，`src/cyanobacteria_mae/train.py` 统一启动，`scripts/train_scene_experts.sh` 编排双卡独立任务，取代运行时替换全局函数的做法。

V1三专家共享 E0 初值及821张训练掩码算出的类别权重，crop896、batch2×累积4、最多60轮、预热1轮、早停耐心12轮，按前景 IoU 选模。pooled 单独作对照。

22项 CPU、4项 GPU 测试通过，覆盖同环境连续训练与恢复逐值一致、AMP 溢出、中断、旧权重评测等，ONNX 导出也通过动态 batch 检查。未跑正式长训练。模板主分支当时已逾三年未更新，后续兼容性靠项目回归维护。分类 notebook 仍可能在关闭自动续训后导出旧目录的 `best.pt`，新实验需隔离目录。

延伸阅读　[PyTorch 训练工程：社区实践与 Skill 选型](/semantic/concepts/ml/pytorch-engineering.md) · [蓝藻分类源码恢复与数据盘点](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md) · [蓝藻水华视觉识别项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)

[《蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/engineering.md)
