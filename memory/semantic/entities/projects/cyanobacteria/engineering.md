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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/engineering.md
  title: 蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）（重写前全文）
- resource: "conversation://codex/01a1ae7d-96ed-7e62-84b2-5cf3cfd1c87c"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · review-request"
- resource: "conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · review-migration-goal"
- resource: "https://github.com/ashleve/lightning-hydra-template/tree/bddbc24b82ab6ccfa6243e815a49dc5bfe8d4144"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · adopted-template-source"
- resource: "https://github.com/ashleve/lightning-hydra-template/commits/main/"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · template-maintenance-check"
- resource: "https://api.github.com/repos/ashleve/lightning-hydra-template/commits?sha=main&per_page=1"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · template-main-api"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/train_cls_convnextv2_crop.ipynb?versionId=b59401ed-9868-431a-869e-eae2203aa4b3"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · classification-notebook"
- resource: "https://github.com/affaan-m/ECC/blob/b38be6a7f6350964d59328b52f0624e1d1d552d1/skills/pytorch-patterns/SKILL.md"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · pytorch-patterns"
- resource: "https://docs.pytorch.org/docs/2.15/notes/randomness.html"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · pytorch-reproducibility"
- resource: "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · pytorch-checkpoints"
- resource: "https://cookiecutter-data-science.drivendata.org/"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · directory-reference"
- resource: "https://github.com/ashleve/lightning-hydra-template"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · lightning-hydra-template"
- resource: "https://github.com/ashleve/lightning-hydra-template/blob/main/tests/test_train.py"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · template-resume-tests"
- resource: "https://hydra.cc/docs/tutorials/basic/running_your_app/working_directory/"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · hydra-run-output"
- resource: "https://docs.pytorch.org/tutorials/recipes/recipes/amp_recipe.html#saving-resuming"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · pytorch-amp-resume"
- resource: "https://cookiecutter-data-science.drivendata.org/#directory-structure"
  title: "Cookiecutter Data Science 的组织方式"
- resource: "https://docs.pytorch.org/docs/2.15/notes/randomness.html#dataloader"
  title: "PyTorch 可复现性说明"
- resource: "https://github.com/ashleve/lightning-hydra-template#project-structure"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · Lightning-Hydra-Template"
- resource: "https://cookiecutter-data-science.drivendata.org/opinions/"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06） · Cookiecutter Data Science"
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

[《蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/engineering.md)
